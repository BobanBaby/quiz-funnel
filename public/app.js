import {
  getActiveQuestions,
  getNextQuestion,
  getPreviousQuestion,
  mapAnswersToProducts,
} from '/quizEngine.js';

const state = {
  sessionId: createSessionId(),
  answers: {},
  currentQuestionId: 'audience',
  quizStartMs: Date.now(),
  questionStartMs: Date.now(),
  completed: false,
  ctaClicked: false,
  viewedQuestions: new Set(),
  deviceFilter: 'all',
  latestMetrics: null,
};

const el = {
  tabQuiz: document.getElementById('tab-quiz'),
  tabAnalytics: document.getElementById('tab-analytics'),
  quizView: document.getElementById('quiz-view'),
  analyticsView: document.getElementById('analytics-view'),
  progressWrap: document.getElementById('quiz-progress-wrap'),
  stepCounter: document.getElementById('step-counter'),
  trackPill: document.getElementById('track-pill'),
  progressFill: document.getElementById('progress-fill'),
  btnBack: document.getElementById('btn-back'),
  questionStage: document.getElementById('question-stage'),
  resultsStage: document.getElementById('results-stage'),
  btnSimulate: document.getElementById('btn-simulate'),
  btnReset: document.getElementById('btn-reset'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  filterPills: document.querySelectorAll('.filter-pill'),
  kpiGrid: document.getElementById('kpi-grid'),
  bottleneckBanner: document.getElementById('bottleneck-banner'),
  dropoffList: document.getElementById('dropoff-list'),
  totalEventsBadge: document.getElementById('total-events-badge'),
  branchSummary: document.getElementById('branch-summary'),
  topProductsList: document.getElementById('top-products-list'),
};

function createSessionId() {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getDeviceType() {
  return window.innerWidth <= 600 ? 'mobile' : 'desktop';
}

async function trackEvent(payload, { beacon = false } = {}) {
  const body = JSON.stringify({
    sessionId: state.sessionId,
    timestamp: Date.now(),
    ...payload,
  });

  if (beacon && navigator.sendBeacon) {
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon('/api/events', blob);
    return;
  }

  try {
    await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: beacon,
    });
  } catch {
    // Non-blocking telemetry
  }
}

function startNewQuizSession() {
  state.sessionId = createSessionId();
  state.answers = {};
  state.currentQuestionId = 'audience';
  state.quizStartMs = Date.now();
  state.questionStartMs = Date.now();
  state.completed = false;
  state.ctaClicked = false;
  state.viewedQuestions.clear();

  if (window.location.search) {
    window.history.replaceState({}, '', window.location.pathname);
  }

  trackEvent({
    type: 'quiz_started',
    deviceType: getDeviceType(),
  });

  renderQuiz();
}

function renderQuiz() {
  el.progressWrap.hidden = false;
  el.questionStage.hidden = false;
  el.resultsStage.hidden = true;

  const active = getActiveQuestions(state.answers);
  const idx = active.findIndex((q) => q.id === state.currentQuestionId);
  const question = active[idx] ?? active[0];
  state.currentQuestionId = question.id;

  const totalSteps = active.length;
  const stepNum = Math.max(1, idx + 1);
  const pct = Math.round((stepNum / totalSteps) * 100);

  el.stepCounter.textContent = `Step ${stepNum} of ${totalSteps}`;
  el.progressFill.style.width = `${pct}%`;
  el.progressWrap.querySelector('.progress-track').setAttribute('aria-valuenow', String(pct));
  el.btnBack.hidden = idx <= 0;

  if (state.answers.audience) {
    el.trackPill.hidden = false;
    el.trackPill.textContent =
      state.answers.audience === 'junior' ? 'Junior Track (3–12 yrs)' : 'Amrutveni Hair Care';
  } else {
    el.trackPill.hidden = true;
  }

  state.questionStartMs = Date.now();
  if (!state.viewedQuestions.has(question.id)) {
    state.viewedQuestions.add(question.id);
    trackEvent({
      type: 'question_viewed',
      questionId: question.id,
      stepIndex: idx,
    });
  }

  const selectedVal = state.answers[question.id];
  const conditionalHtml =
    typeof question.condition === 'function'
      ? `<div class="conditional-tag">Conditional Branch · ${question.stepLabel}</div>`
      : '';

  el.questionStage.innerHTML = `
    ${conditionalHtml}
    <h1 class="q-title">${escapeHtml(question.title)}</h1>
    <p class="q-subtitle">${escapeHtml(question.subtitle)}</p>
    <div class="options-list">
      ${question.options
        .map(
          (opt) => `
          <button
            type="button"
            class="option-card ${selectedVal === opt.value ? 'selected' : ''}"
            data-value="${escapeHtml(opt.value)}"
          >
            <div>
              <div class="option-label">${escapeHtml(opt.label)}</div>
              <div class="option-desc">${escapeHtml(opt.description)}</div>
            </div>
            ${opt.badge ? `<span class="option-badge">${escapeHtml(opt.badge)}</span>` : ''}
          </button>
        `
        )
        .join('')}
    </div>
  `;

  el.questionStage.querySelectorAll('.option-card').forEach((btn) => {
    btn.addEventListener('click', () => handleAnswer(question.id, btn.dataset.value));
  });
}

async function handleAnswer(questionId, value) {
  const timeSpentMs = Math.max(0, Date.now() - state.questionStartMs);

  // Clear downstream conditional answers if user switched branch
  if (questionId === 'audience') {
    if (value === 'junior') {
      delete state.answers.concern;
      delete state.answers.scalp_condition;
    } else {
      delete state.answers.junior_need;
    }
  } else if (questionId === 'concern' && value !== 'hair_fall') {
    delete state.answers.scalp_condition;
  }

  state.answers[questionId] = value;

  await trackEvent({
    type: 'question_answered',
    questionId,
    answerValue: value,
    timeSpentMs,
  });

  const nextQ = getNextQuestion(questionId, state.answers);
  if (nextQ) {
    state.currentQuestionId = nextQ.id;
    renderQuiz();
  } else {
    renderResults();
  }
}

function renderResults({ skipTracking = false } = {}) {
  state.completed = true;
  el.progressWrap.hidden = true;
  el.questionStage.hidden = true;
  el.resultsStage.hidden = false;

  const rec = mapAnswersToProducts(state.answers);

  // Persist shareable URL params
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(state.answers)) {
    if (v) params.set(k, v);
  }
  const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  window.history.replaceState({}, '', `?${params.toString()}`);

  if (!skipTracking) {
    trackEvent({
      type: 'quiz_completed',
      heroProductId: rec.heroProduct?.id ?? null,
      productIds: rec.products.map((p) => p.id),
      totalDurationMs: Date.now() - state.quizStartMs,
    });
  }

  el.resultsStage.innerHTML = `
    <div class="results-hero">
      <div class="match-badge">${rec.matchScore}% Personalized Match</div>
      <h1>Your Amrutveni Hair Care Regimen</h1>
      <p>Conditionally mapped from your ${rec.profileSummary.length} answers using real Amrutveni SKUs.</p>
    </div>

    <div class="profile-chips">
      ${rec.profileSummary
        .map((s) => `<span class="profile-chip">${escapeHtml(s.stepLabel)}: ${escapeHtml(s.label)}</span>`)
        .join('')}
    </div>

    ${rec.products
      .map(
        (prod, idx) => `
        <article class="product-card ${idx === 0 ? 'is-hero' : ''}">
          <div class="product-top">
            <div>
              <div class="product-role">${idx === 0 ? '★ Primary Amrutveni Match' : `Step ${idx + 1} · Companion`} · ${escapeHtml(prod.sku)} (${escapeHtml(prod.variantSize)})</div>
              <div class="product-name">${escapeHtml(prod.name)}</div>
            </div>
            <div class="product-price">${formatInr(prod.price)}</div>
          </div>
          <p class="product-tagline">${escapeHtml(prod.protocol)}</p>
          <div class="reason-tags">
            ${(prod.reasons.length ? prod.reasons : prod.bioactives)
              .slice(0, 3)
              .map((r) => `<span class="reason-tag">${escapeHtml(r)}</span>`)
              .join('')}
          </div>
        </article>
      `
      )
      .join('')}

    <div class="sticky-cta-bar">
      <div class="cta-price-row">
        <span>Total MRP (${rec.routineSize} ${rec.routineSize === 1 ? 'item' : 'items'})</span>
        <div>
          <strong>${formatInr(rec.bundlePrice)}</strong>
        </div>
      </div>
      <button id="btn-claim-bundle" class="btn-primary" type="button">
        Order Amrutveni Regimen · ${formatInr(rec.bundlePrice)}
      </button>
      <div class="retake-wrap">
        <button id="btn-share-link" class="btn-ghost" type="button">Copy Regimen Link</button>
        <button id="btn-retake" class="btn-ghost" type="button">Retake Quiz</button>
      </div>
    </div>
  `;

  const shareBtn = document.getElementById('btn-share-link');
  shareBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      shareBtn.textContent = 'Link Copied ✓';
    } catch {
      shareBtn.textContent = 'Copy URL from Address Bar';
    }
  });

  const claimBtn = document.getElementById('btn-claim-bundle');
  claimBtn.addEventListener('click', () => {
    if (!state.ctaClicked) {
      state.ctaClicked = true;
      trackEvent({
        type: 'cta_clicked',
        heroProductId: rec.heroProduct?.id ?? null,
        bundlePrice: rec.bundlePrice,
      });
    }
    claimBtn.disabled = true;
    claimBtn.textContent = 'Added to Bag ✓ (Conversion Tracked)';
  });

  document.getElementById('btn-retake').addEventListener('click', () => {
    startNewQuizSession();
  });
}

async function loadAnalytics() {
  const res = await fetch(`/api/analytics?device=${encodeURIComponent(state.deviceFilter)}`);
  const data = await res.json();
  renderAnalytics(data);
}

function renderAnalytics(data) {
  state.latestMetrics = data;
  const { summary, questions, topProducts, totalEvents } = data;
  el.totalEventsBadge.textContent = `${totalEvents} events`;

  const avgSec = summary.avgCompletionTimeMs
    ? `${(summary.avgCompletionTimeMs / 1000).toFixed(1)}s`
    : '—';

  el.kpiGrid.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Sessions</div>
      <div class="kpi-value">${summary.totalSessions}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Completion Rate</div>
      <div class="kpi-value">${summary.overallCompletionRate}%</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Avg. Quiz Time</div>
      <div class="kpi-value">${avgSec}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">CTA Conversion</div>
      <div class="kpi-value">${summary.ctaConversionRate}%</div>
    </div>
  `;

  if (summary.highestDropOffQuestion && summary.highestDropOffQuestion.dropOffRate > 0) {
    el.bottleneckBanner.hidden = false;
    el.bottleneckBanner.textContent = `Biggest Bottleneck: "${summary.highestDropOffQuestion.stepLabel}" has a ${summary.highestDropOffQuestion.dropOffRate}% drop-off rate.`;
  } else {
    el.bottleneckBanner.hidden = true;
  }

  if (summary.totalSessions === 0) {
    el.dropoffList.innerHTML = `<div class="empty-state">No funnel sessions yet. Complete or abandon the quiz, or tap "+40 Sim" above.</div>`;
  } else {
    el.dropoffList.innerHTML = questions
      .map((q) => {
        const rateClass =
          q.dropOffRate >= 20 ? 'rate-danger' : q.dropOffRate >= 12 ? 'rate-warn' : 'rate-ok';
        const barColor =
          q.dropOffRate >= 20 ? 'var(--danger)' : q.dropOffRate >= 12 ? 'var(--warn)' : 'var(--ok)';
        const sec = q.avgTimeMs ? `${(q.avgTimeMs / 1000).toFixed(1)}s avg` : '—';

        return `
          <div class="dropoff-item">
            <div class="dropoff-top">
              <div class="dropoff-name">
                ${escapeHtml(q.stepLabel)}
                ${q.isConditional ? '<span class="muted-badge">Conditional</span>' : ''}
              </div>
              <span class="rate-pill ${rateClass}">${q.dropOffRate}% drop-off</span>
            </div>
            <div class="bar-bg">
              <div class="bar-fill" style="width: ${Math.min(100, q.dropOffRate)}%; background: ${barColor}"></div>
            </div>
            <div class="dropoff-meta">
              <span>Reached: <strong>${q.reached}</strong> · Answered: <strong>${q.answered}</strong> · Dropped: <strong>${q.droppedOff}</strong></span>
              <span>${sec}</span>
            </div>
            ${renderAnswerDistribution(q.answerCounts, q.answered)}
          </div>
        `;
      })
      .join('');
  }

  el.branchSummary.innerHTML = `
    <div class="branch-chip">Adult / Teen: <strong>${summary.branchCounts.adult_teen}</strong> · Junior: <strong>${summary.branchCounts.junior}</strong></div>
    <div class="branch-chip">Mobile: <strong>${summary.deviceCounts.mobile}</strong> · Desktop: <strong>${summary.deviceCounts.desktop}</strong></div>
  `;

  if (!topProducts.length) {
    el.topProductsList.innerHTML = `<div class="empty-state">No completed product mappings yet.</div>`;
  } else {
    el.topProductsList.innerHTML = topProducts
      .slice(0, 5)
      .map(
        (p) => `
        <div class="top-prod-row">
          <span>${escapeHtml(p.name)}</span>
          <strong>${p.count}×</strong>
        </div>
      `
      )
      .join('');
  }
}

function switchTab(tab) {
  const isQuiz = tab === 'quiz';
  el.tabQuiz.classList.toggle('active', isQuiz);
  el.tabAnalytics.classList.toggle('active', !isQuiz);
  el.tabQuiz.setAttribute('aria-selected', String(isQuiz));
  el.tabAnalytics.setAttribute('aria-selected', String(!isQuiz));

  el.quizView.classList.toggle('active', isQuiz);
  el.quizView.hidden = !isQuiz;
  el.analyticsView.classList.toggle('active', !isQuiz);
  el.analyticsView.hidden = isQuiz;

  if (!isQuiz) {
    loadAnalytics();
  }
}

function renderAnswerDistribution(answerCounts = {}, totalAnswered = 0) {
  const entries = Object.entries(answerCounts).filter(([, count]) => count > 0);
  if (!entries.length || totalAnswered === 0) return '';
  return `
    <div class="option-dist">
      ${entries
        .map(([val, count]) => {
          const pct = Math.round((count / totalAnswered) * 100);
          return `<span class="option-dist-chip">${escapeHtml(val)}: <strong>${count}</strong> (${pct}%)</span>`;
        })
        .join('')}
    </div>
  `;
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Event Listeners
el.tabQuiz.addEventListener('click', () => switchTab('quiz'));
el.tabAnalytics.addEventListener('click', () => switchTab('analytics'));

el.btnBack.addEventListener('click', () => {
  const prev = getPreviousQuestion(state.currentQuestionId, state.answers);
  if (prev) {
    state.currentQuestionId = prev.id;
    renderQuiz();
  }
});

el.btnSimulate.addEventListener('click', async () => {
  el.btnSimulate.disabled = true;
  const res = await fetch('/api/analytics/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count: 40 }),
  });
  const data = await res.json();
  if (data?.metrics) renderAnalytics(data.metrics);
  else await loadAnalytics();
  el.btnSimulate.disabled = false;
});

el.btnReset.addEventListener('click', async () => {
  const res = await fetch('/api/analytics/reset', { method: 'POST' });
  const data = await res.json();
  if (data?.metrics) renderAnalytics(data.metrics);
  else await loadAnalytics();
});

el.filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    state.deviceFilter = pill.dataset.device || 'all';
    el.filterPills.forEach((p) => p.classList.toggle('active', p === pill));
    loadAnalytics();
  });
});

el.btnExportCsv.addEventListener('click', () => {
  const metrics = state.latestMetrics;
  if (!metrics?.questions?.length) return;
  const header = ['QuestionID', 'StepLabel', 'Conditional', 'Reached', 'Answered', 'DroppedOff', 'DropOffRatePct', 'AvgTimeSec'];
  const rows = metrics.questions.map((q) => [
    q.questionId,
    `"${q.stepLabel.replaceAll('"', '""')}"`,
    q.isConditional ? 'Yes' : 'No',
    q.reached,
    q.answered,
    q.droppedOff,
    q.dropOffRate,
    q.avgTimeMs ? (q.avgTimeMs / 1000).toFixed(1) : '0',
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `amrutveni-dropoff-${state.deviceFilter}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
});

// Track abandonment when user leaves mid-quiz
window.addEventListener('pagehide', () => {
  if (!state.completed && state.currentQuestionId) {
    trackEvent(
      {
        type: 'question_abandoned',
        questionId: state.currentQuestionId,
      },
      { beacon: true }
    );
  }
});

// Boot: restore shareable results if query params present, otherwise start new session
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('audience') && urlParams.get('budget')) {
  for (const [k, v] of urlParams.entries()) {
    state.answers[k] = v;
  }
  renderResults({ skipTracking: true });
} else {
  startNewQuizSession();
}
