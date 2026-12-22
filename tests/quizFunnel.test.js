import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {
  getActiveQuestions,
  getNextQuestion,
  getPreviousQuestion,
  mapAnswersToProducts,
} from '../src/quizEngine.js';
import { computeFunnelMetrics } from '../src/analyticsStore.js';
import { createAppServer } from '../src/localServer.js';

describe('Amrutveni Conditional Quiz Engine', () => {
  it('routes adult/teen hair_fall to scalp_condition and skips junior_need', () => {
    const answers = { audience: 'women', concern: 'hair_fall' };
    const activeIds = getActiveQuestions(answers).map((q) => q.id);
    assert.deepEqual(activeIds, ['audience', 'concern', 'scalp_condition', 'pack_preference', 'budget']);
    assert.equal(getNextQuestion('audience', answers)?.id, 'concern');
    assert.equal(getNextQuestion('concern', answers)?.id, 'scalp_condition');
    assert.equal(getPreviousQuestion('pack_preference', answers)?.id, 'scalp_condition');

    const dandruffOnly = { audience: 'women', concern: 'dandruff' };
    assert.deepEqual(
      getActiveQuestions(dandruffOnly).map((q) => q.id),
      ['audience', 'concern', 'pack_preference', 'budget']
    );
  });

  it('routes junior audience to junior_need and skips concern', () => {
    const answers = { audience: 'junior' };
    const activeIds = getActiveQuestions(answers).map((q) => q.id);
    assert.deepEqual(activeIds, ['audience', 'junior_need', 'pack_preference', 'budget']);
    assert.equal(getNextQuestion('audience', answers)?.id, 'junior_need');
    assert.equal(getPreviousQuestion('pack_preference', answers)?.id, 'junior_need');
  });

  it('maps answers to exact Amrutveni SKUs and INR prices', () => {
    const womenKit = mapAnswersToProducts({
      audience: 'women',
      concern: 'hair_fall',
      pack_preference: 'starter_kit',
      budget: '400_to_1100',
    });
    assert.equal(womenKit.heroProduct.id, 'AMR-KIT-WOM-001');
    assert.equal(womenKit.bundlePrice, 1030);

    const menTrial = mapAnswersToProducts({
      audience: 'men',
      concern: 'hair_fall',
      pack_preference: 'trial',
      budget: 'under_400',
    });
    assert.equal(menTrial.heroProduct.id, 'AMR-ELX-M-050');
    assert.equal(menTrial.bundlePrice, 395);

    const juniorLice = mapAnswersToProducts({
      audience: 'junior',
      junior_need: 'lice',
      pack_preference: 'starter_kit',
      budget: '400_to_1100',
    });
    assert.equal(juniorLice.heroProduct.id, 'AMR-KIT-KID-LQITNCTR');
    assert.equal(juniorLice.bundlePrice, 425);

    const flakyHairFall = mapAnswersToProducts({
      audience: 'women',
      concern: 'hair_fall',
      scalp_condition: 'flaky_dandruff',
      pack_preference: 'starter_kit',
      budget: '400_to_1100',
    });
    assert.ok(flakyHairFall.products.some((p) => p.id === 'AMR-TRT-DQIT-050'));
  });
});

describe('Drop-Off Rate Tracking', () => {
  it('computes accurate per-question drop-off rates without double-counting revisits', () => {
    const events = [
      // Session 1: completes women hair_fall path (revisits Q1 once)
      { type: 'quiz_started', sessionId: 's1', deviceType: 'mobile', timestamp: 1000 },
      { type: 'question_viewed', sessionId: 's1', questionId: 'audience', timestamp: 1100 },
      { type: 'question_answered', sessionId: 's1', questionId: 'audience', answerValue: 'men', timeSpentMs: 2000, timestamp: 3100 },
      { type: 'question_viewed', sessionId: 's1', questionId: 'concern', timestamp: 3200 },
      // User goes back to Q1 and switches to women
      { type: 'question_viewed', sessionId: 's1', questionId: 'audience', timestamp: 3500 },
      { type: 'question_answered', sessionId: 's1', questionId: 'audience', answerValue: 'women', timeSpentMs: 1500, timestamp: 5000 },
      { type: 'question_answered', sessionId: 's1', questionId: 'concern', answerValue: 'hair_fall', timeSpentMs: 3000, timestamp: 8000 },
      { type: 'question_viewed', sessionId: 's1', questionId: 'pack_preference', timestamp: 8100 },
      { type: 'question_answered', sessionId: 's1', questionId: 'pack_preference', answerValue: 'starter_kit', timeSpentMs: 2000, timestamp: 10100 },
      { type: 'question_viewed', sessionId: 's1', questionId: 'budget', timestamp: 10200 },
      { type: 'question_answered', sessionId: 's1', questionId: 'budget', answerValue: '400_to_1100', timeSpentMs: 2000, timestamp: 12200 },
      { type: 'quiz_completed', sessionId: 's1', heroProductId: 'AMR-KIT-WOM-001', totalDurationMs: 11200, timestamp: 12500 },
      { type: 'cta_clicked', sessionId: 's1', heroProductId: 'AMR-KIT-WOM-001', bundlePrice: 1030, timestamp: 14000 },

      // Session 2: drops off at concern
      { type: 'quiz_started', sessionId: 's2', deviceType: 'mobile', timestamp: 20000 },
      { type: 'question_viewed', sessionId: 's2', questionId: 'audience', timestamp: 20100 },
      { type: 'question_answered', sessionId: 's2', questionId: 'audience', answerValue: 'men', timeSpentMs: 2500, timestamp: 22600 },
      { type: 'question_viewed', sessionId: 's2', questionId: 'concern', timestamp: 22700 },
      { type: 'question_abandoned', sessionId: 's2', questionId: 'concern', timestamp: 26000 },
    ];

    const metrics = computeFunnelMetrics(events);
    assert.equal(metrics.summary.totalSessions, 2);
    assert.equal(metrics.summary.completedSessions, 1);
    assert.equal(metrics.summary.overallCompletionRate, 50);
    assert.equal(metrics.summary.ctaConversionRate, 100);

    const qAudience = metrics.questions.find((q) => q.questionId === 'audience');
    assert.equal(qAudience.reached, 2);
    assert.equal(qAudience.answered, 2);
    assert.equal(qAudience.dropOffRate, 0);

    const qConcern = metrics.questions.find((q) => q.questionId === 'concern');
    assert.equal(qConcern.reached, 2);
    assert.equal(qConcern.answered, 1);
    assert.equal(qConcern.droppedOff, 1);
    assert.equal(qConcern.dropOffRate, 50);
    assert.equal(qConcern.explicitAbandons, 1);

    assert.equal(metrics.summary.highestDropOffQuestion.questionId, 'concern');

    const desktopOnly = computeFunnelMetrics(events, { deviceFilter: 'desktop' });
    assert.equal(desktopOnly.summary.totalSessions, 0);
    assert.equal(desktopOnly.summary.deviceCounts.mobile, 2);
  });
});

describe('HTTP Server & Persistence Integration', () => {
  it('handles event ingestion, analytics retrieval, recommendation, and static assets', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-funnel-test-'));
    const dataFile = path.join(tmpDir, 'events.json');
    const { server } = createAppServer({ dataFilePath: dataFile });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const htmlRes = await fetch(`${baseUrl}/`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.ok(html.includes('Amrutveni'));

      const evRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'quiz_started',
          sessionId: 'http_sess_1',
          deviceType: 'mobile',
        }),
      });
      assert.equal(evRes.status, 201);

      const simRes = await fetch(`${baseUrl}/api/analytics/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: 10 }),
      });
      assert.equal(simRes.status, 200);

      const analyticsRes = await fetch(`${baseUrl}/api/analytics`);
      const analytics = await analyticsRes.json();
      assert.equal(analytics.summary.totalSessions, 11);

      const recRes = await fetch(`${baseUrl}/api/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: { audience: 'couple', concern: 'hair_fall', pack_preference: 'starter_kit', budget: '1100_plus' },
        }),
      });
      const rec = await recRes.json();
      assert.equal(rec.heroProduct.id, 'AMR-KIT-COUP');
      assert.equal(rec.bundlePrice, 1810);

      const resetRes = await fetch(`${baseUrl}/api/analytics/reset`, { method: 'POST' });
      const resetData = await resetRes.json();
      assert.equal(resetData.metrics.summary.totalSessions, 0);
    } finally {
      server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
