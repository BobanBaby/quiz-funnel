# Amrutveni Hair Care — Mobile-First Quiz Funnel

A mobile-first quiz funnel for **Amrutveni Hair Care** featuring conditional question branching, INR SKU product mapping, and live per-question drop-off rate tracking.

## Features

- **Mobile-First Quiz UI**: Centered mobile viewport (`max-width: 460px` on desktop, full-bleed on mobile) with large touch targets, animated progress bar, and back navigation.
- **Conditional Branching**:
  - `audience` (*Women 18+*, *Men 18+*, *Teenagers 13–19*, *Children 3–12*, *Couple / Shared Home*)
  - Branches conditionally to `junior_need` for *Children (3–12 yrs)* or `concern` (*Hair Fall*, *Dandruff*, *Lice & Nit Removal*, *Gentle Daily Cleansing*) for all other audiences
  - `pack_preference` (*Complete AM/PM Kit*, *Full-Size 100 ml Regimen*, *Trial / Travel Pack 50 ml*)
  - `budget` (*Under ₹400*, *₹400 – ₹1,100*, *₹1,100+*)
- **Amrutveni SKU & Protocol Mapping**: Maps answers to Amrutveni Hair Care SKUs (`SKU-AMR-001` through `SKU-AMR-018`) with exact INR MRPs, bioactive tags, and usage protocols.
- **Per-Question Drop-Off Tracking**:
  - Captures `quiz_started`, `question_viewed`, `question_answered`, `question_abandoned` (via `navigator.sendBeacon` on `pagehide`), `quiz_completed`, and `cta_clicked`.
  - Computes unique-session **Reached**, **Answered**, **Dropped Off**, **Drop-Off Rate %**, average time per question, bottleneck alerts, and **Adult/Teen vs. Junior** branch splits in the **Drop-Offs** tab.
  - Includes a **+40 Sim** button to generate sample funnel sessions and a **Reset** button.

## Project Structure

```text
quiz-funnel/
├── public/
│   ├── index.html          # Mobile-first Quiz & Drop-Offs UI
│   ├── styles.css          # Responsive mobile-first styles
│   └── app.js              # Quiz state, telemetry, and analytics dashboard
├── src/
│   ├── quizEngine.js       # Conditional branching & Amrutveni SKU mapping
│   ├── analyticsStore.js   # Event persistence & per-question drop-off metrics
│   └── server.js           # Node.js HTTP server & REST API
├── tests/
│   └── quizFunnel.test.js  # Unit & integration tests (node --test)
└── package.json
```

## Getting Started

Requires **Node.js >= 20** (no external npm packages required).

```bash
# Start the server (default port 3456)
npm start
```

Open `http://localhost:3456` in your browser.

## Running Tests

```bash
npm test
```

## API Endpoints

- `POST /api/events` — Record a funnel event (`quiz_started`, `question_viewed`, `question_answered`, `question_abandoned`, `quiz_completed`, `cta_clicked`)
- `GET /api/analytics` — Retrieve aggregated funnel KPIs and per-question drop-off metrics
- `POST /api/analytics/simulate` — Generate simulated sessions (`{ "count": 40 }`)
- `POST /api/analytics/reset` — Clear all stored funnel events
- `POST /api/recommend` — Compute Amrutveni SKU recommendations for `{ "answers": { ... } }`
