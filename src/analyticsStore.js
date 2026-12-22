import fs from 'node:fs';
import path from 'node:path';
import { QUESTIONS, PRODUCTS, getActiveQuestions, mapAnswersToProducts } from './quizEngine.js';

export const VALID_EVENT_TYPES = new Set([
  'quiz_started',
  'question_viewed',
  'question_answered',
  'question_abandoned',
  'quiz_completed',
  'cta_clicked',
]);

export class AnalyticsStore {
  constructor(dataFilePath) {
    this.dataFilePath = dataFilePath;
    this.events = [];
    this.load();
  }

  load() {
    if (!this.dataFilePath) return;
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const raw = fs.readFileSync(this.dataFilePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.events = parsed;
        }
      }
    } catch {
      this.events = [];
    }
  }

  save() {
    if (!this.dataFilePath) return;
    const dir = path.dirname(this.dataFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.dataFilePath, JSON.stringify(this.events, null, 2), 'utf8');
  }

  recordEvent(event) {
    if (!event || typeof event !== 'object') {
      throw new Error('Event payload must be an object');
    }
    if (!VALID_EVENT_TYPES.has(event.type)) {
      throw new Error(`Invalid event type: ${event.type}`);
    }
    if (!event.sessionId || typeof event.sessionId !== 'string') {
      throw new Error('sessionId is required');
    }

    const normalized = {
      ...event,
      timestamp: typeof event.timestamp === 'number' ? event.timestamp : Date.now(),
    };

    this.events.push(normalized);
    this.save();
    return normalized;
  }

  reset() {
    this.events = [];
    this.save();
  }

  getMetrics({ deviceFilter = 'all' } = {}) {
    return computeFunnelMetrics(this.events, { deviceFilter });
  }

  async syncFromRemote() {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) return;
    try {
      const res = await fetch(`${url}/get/amrutveni_quiz_events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.result) {
        const parsed = JSON.parse(data.result);
        if (Array.isArray(parsed)) this.events = parsed;
      }
    } catch {
      // Fallback to local/tmp events
    }
  }

  async persistToRemote() {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) return;
    try {
      await fetch(`${url}/set/amrutveni_quiz_events`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(this.events),
      });
    } catch {
      // Non-blocking remote persistence
    }
  }

  simulateSessions(count = 40) {
    const now = Date.now();
    const dropRates = {
      audience: 0.07,
      junior_need: 0.11,
      concern: 0.15,
      scalp_condition: 0.12,
      pack_preference: 0.13,
      budget: 0.24,
    };

    for (let i = 0; i < count; i++) {
      const sessionId = `sim_${now}_${i}_${Math.random().toString(36).slice(2, 7)}`;
      let cursorTs = now - (count - i) * 180_000;
      const startTs = cursorTs;

      this.events.push({
        type: 'quiz_started',
        sessionId,
        deviceType: Math.random() < 0.82 ? 'mobile' : 'desktop',
        timestamp: cursorTs,
      });

      const answers = {};
      let abandoned = false;

      // Walk conditional questions dynamically
      let current = getActiveQuestions(answers)[0];
      let stepIndex = 0;

      while (current) {
        cursorTs += 600;
        this.events.push({
          type: 'question_viewed',
          sessionId,
          questionId: current.id,
          stepIndex,
          timestamp: cursorTs,
        });

        const dropProb = dropRates[current.id] ?? 0.1;
        if (Math.random() < dropProb) {
          cursorTs += 3200 + Math.floor(Math.random() * 6000);
          this.events.push({
            type: 'question_abandoned',
            sessionId,
            questionId: current.id,
            timestamp: cursorTs,
          });
          abandoned = true;
          break;
        }

        const chosen = current.options[Math.floor(Math.random() * current.options.length)];
        const timeSpentMs = 2200 + Math.floor(Math.random() * 7500);
        cursorTs += timeSpentMs;
        answers[current.id] = chosen.value;

        this.events.push({
          type: 'question_answered',
          sessionId,
          questionId: current.id,
          answerValue: chosen.value,
          timeSpentMs,
          timestamp: cursorTs,
        });

        const active = getActiveQuestions(answers);
        const idx = active.findIndex((q) => q.id === current.id);
        current = idx + 1 < active.length ? active[idx + 1] : null;
        stepIndex++;
      }

      if (!abandoned) {
        const rec = mapAnswersToProducts(answers);
        this.events.push({
          type: 'quiz_completed',
          sessionId,
          heroProductId: rec.heroProduct?.id ?? null,
          productIds: rec.products.map((p) => p.id),
          totalDurationMs: cursorTs - startTs,
          timestamp: cursorTs + 300,
        });

        if (Math.random() < 0.46) {
          this.events.push({
            type: 'cta_clicked',
            sessionId,
            heroProductId: rec.heroProduct?.id ?? null,
            bundlePrice: rec.bundlePrice,
            timestamp: cursorTs + 5500,
          });
        }
      }
    }

    this.save();
    return this.getMetrics();
  }
}

/**
 * Compute per-question drop-off rates, branch splits, and conversion KPIs.
 */
export function computeFunnelMetrics(events = [], { deviceFilter = 'all' } = {}) {
  const sessionDevices = new Map();
  const deviceCounts = { mobile: 0, desktop: 0 };

  for (const ev of events) {
    if (ev?.type === 'quiz_started' && ev.sessionId && !sessionDevices.has(ev.sessionId)) {
      const dev = ev.deviceType === 'mobile' ? 'mobile' : 'desktop';
      sessionDevices.set(ev.sessionId, dev);
      deviceCounts[dev]++;
    }
  }

  const filteredEvents =
    deviceFilter === 'mobile' || deviceFilter === 'desktop'
      ? events.filter((ev) => sessionDevices.get(ev?.sessionId) === deviceFilter)
      : events;

  const startedSessions = new Set();
  const completedSessions = new Set();
  const ctaSessions = new Set();
  const completionDurations = [];

  // Per-question tracking using unique session Sets
  const questionStats = {};
  for (const q of QUESTIONS) {
    questionStats[q.id] = {
      questionId: q.id,
      stepLabel: q.stepLabel,
      title: q.title,
      isConditional: typeof q.condition === 'function',
      viewedSessions: new Set(),
      answeredSessions: new Set(),
      abandonedSessions: new Set(),
      timeSamples: [],
      answerCounts: Object.fromEntries(q.options.map((o) => [o.value, 0])),
    };
  }

  const sessionLatestAnswers = new Map();
  const productRecCounts = new Map();
  const branchCounts = { adult_teen: 0, junior: 0 };

  for (const ev of filteredEvents) {
    if (!ev || !ev.sessionId) continue;

    if (ev.type === 'quiz_started') {
      startedSessions.add(ev.sessionId);
    } else if (ev.type === 'question_viewed') {
      startedSessions.add(ev.sessionId);
      const stat = questionStats[ev.questionId];
      if (stat) stat.viewedSessions.add(ev.sessionId);
    } else if (ev.type === 'question_answered') {
      startedSessions.add(ev.sessionId);
      const stat = questionStats[ev.questionId];
      if (stat) {
        stat.viewedSessions.add(ev.sessionId);
        stat.answeredSessions.add(ev.sessionId);
        if (typeof ev.timeSpentMs === 'number' && ev.timeSpentMs >= 0) {
          stat.timeSamples.push(ev.timeSpentMs);
        }
      }
      if (!sessionLatestAnswers.has(ev.sessionId)) {
        sessionLatestAnswers.set(ev.sessionId, {});
      }
      sessionLatestAnswers.get(ev.sessionId)[ev.questionId] = ev.answerValue;
    } else if (ev.type === 'question_abandoned') {
      const stat = questionStats[ev.questionId];
      if (stat) {
        stat.viewedSessions.add(ev.sessionId);
        stat.abandonedSessions.add(ev.sessionId);
      }
    } else if (ev.type === 'quiz_completed') {
      if (!completedSessions.has(ev.sessionId)) {
        completedSessions.add(ev.sessionId);
        if (typeof ev.totalDurationMs === 'number' && ev.totalDurationMs > 0) {
          completionDurations.push(ev.totalDurationMs);
        }
        if (ev.heroProductId) {
          productRecCounts.set(ev.heroProductId, (productRecCounts.get(ev.heroProductId) ?? 0) + 1);
        }
      }
    } else if (ev.type === 'cta_clicked') {
      ctaSessions.add(ev.sessionId);
    }
  }

  // Tally final answers per session (avoids double-counting if user went Back)
  for (const [, ansMap] of sessionLatestAnswers.entries()) {
    if (ansMap.audience === 'junior') branchCounts.junior++;
    else if (ansMap.audience) branchCounts.adult_teen++;

    for (const [qId, val] of Object.entries(ansMap)) {
      const stat = questionStats[qId];
      if (stat && val in stat.answerCounts) {
        stat.answerCounts[val]++;
      }
    }
  }

  const questions = QUESTIONS.map((q) => {
    const s = questionStats[q.id];
    const reached = s.viewedSessions.size;
    const answered = s.answeredSessions.size;
    const droppedOff = Math.max(0, reached - answered);
    const dropOffRate = reached > 0 ? Number(((droppedOff / reached) * 100).toFixed(1)) : 0;
    const avgTimeMs = s.timeSamples.length
      ? Math.round(s.timeSamples.reduce((a, b) => a + b, 0) / s.timeSamples.length)
      : 0;

    return {
      questionId: s.questionId,
      stepLabel: s.stepLabel,
      title: s.title,
      isConditional: s.isConditional,
      reached,
      answered,
      droppedOff,
      dropOffRate,
      explicitAbandons: s.abandonedSessions.size,
      avgTimeMs,
      answerCounts: s.answerCounts,
    };
  });

  const totalSessions = startedSessions.size;
  const completedCount = completedSessions.size;
  const ctaClicks = ctaSessions.size;

  const overallCompletionRate =
    totalSessions > 0 ? Number(((completedCount / totalSessions) * 100).toFixed(1)) : 0;
  const ctaConversionRate =
    completedCount > 0 ? Number(((ctaClicks / completedCount) * 100).toFixed(1)) : 0;
  const avgCompletionTimeMs = completionDurations.length
    ? Math.round(completionDurations.reduce((a, b) => a + b, 0) / completionDurations.length)
    : 0;

  const highestDropOffQuestion =
    questions
      .filter((q) => q.reached > 0)
      .sort((a, b) => b.dropOffRate - a.dropOffRate)[0] ?? null;

  const topProducts = Array.from(productRecCounts.entries())
    .map(([productId, count]) => {
      const prod = PRODUCTS.find((p) => p.id === productId);
      return {
        productId,
        name: prod ? prod.name : productId,
        track: prod?.track ?? 'skin',
        count,
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    summary: {
      totalSessions,
      completedSessions: completedCount,
      overallCompletionRate,
      ctaClicks,
      ctaConversionRate,
      avgCompletionTimeMs,
      highestDropOffQuestion: highestDropOffQuestion
        ? {
            questionId: highestDropOffQuestion.questionId,
            stepLabel: highestDropOffQuestion.stepLabel,
            dropOffRate: highestDropOffQuestion.dropOffRate,
          }
        : null,
      deviceCounts,
      branchCounts,
    },
    questions,
    topProducts,
    totalEvents: events.length,
  };
}
