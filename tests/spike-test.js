/**
 * ============================================================================
 *  SPIKE TEST — Restful Booker API
 * ============================================================================
 *
 *  GOAL
 *  ----
 *  Simulate a SUDDEN explosion of traffic — like a viral tweet, a flash
 *  sale, or a news article hitting the app — and see:
 *
 *     1. Does the API crash instantly?
 *     2. Does it recover after the spike is over?
 *     3. How long does recovery take?
 *
 *  SCENARIO (visualised)
 *  ---------------------
 *     VUs
 *     100 ┤           ┌────────────┐
 *         │           │            │
 *       5 ┤───────────┘            └──────────
 *         └─────────── time ─────────────────►
 *
 *  PASS / FAIL RULES (thresholds)
 *  ------------------------------
 *     - 95% of requests must complete in less than 500 milliseconds.
 *     - Less than 1% of requests are allowed to fail.
 *
 *  HOW TO RUN
 *  ----------
 *     npm run spike
 *     (which runs:  k6 run tests/spike-test.js)
 *
 *  WHAT GETS WRITTEN
 *  -----------------
 *     results/spike-summary.json   ← produced by the handleSummary() hook below.
 * ============================================================================
 */

import http from 'k6/http';
import { check } from 'k6';

// ---------------------------------------------------------------------------
// OPTIONS — multiple stages chained together produce the spike shape.
// ---------------------------------------------------------------------------
export const options = {
  stages: [
    { duration: '10s', target: 5 },   // warm-up with 5 steady users
    { duration: '1s',  target: 100 }, // THE SPIKE: 5 → 100 in 1 second
    { duration: '10s', target: 100 }, // hold the spike for 10 seconds
    { duration: '1s',  target: 5 },   // drop back to 5 instantly
    { duration: '10s', target: 5 },   // recovery window
  ],

  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

// ---------------------------------------------------------------------------
// DEFAULT FUNCTION — run by each VU every iteration.
// ---------------------------------------------------------------------------
export default function () {
  const response = http.get('https://restful-booker.herokuapp.com/booking');

  check(response, {
    'status is 200': (r) => r.status === 200,
  });
}

// ---------------------------------------------------------------------------
// handleSummary — called once at the end of the test to emit the summary
// JSON that the HTML reporter consumes.
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  return {
    'results/spike-summary.json': JSON.stringify(data, null, 2),
  };
}
