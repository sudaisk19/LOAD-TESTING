/**
 * ============================================================================
 *  STRESS TEST — Restful Booker API
 * ============================================================================
 *
 *  GOAL
 *  ----
 *  Find the API's BREAKING POINT — the moment it starts returning errors
 *  or its response times climb above our SLA. We do this by slowly turning
 *  up the pressure until something cracks.
 *
 *  SCENARIO
 *  --------
 *     Ramp Virtual Users from 0 → 100 LINEARLY over 60 seconds.
 *
 *  PASS / FAIL RULES (thresholds)
 *  ------------------------------
 *     - 95% of requests must complete in less than 500 milliseconds.
 *     - Less than 1% of requests are allowed to fail.
 *
 *  HOW TO RUN
 *  ----------
 *     npm run stress
 *     (which runs:  k6 run tests/stress-test.js)
 *
 *  WHAT GETS WRITTEN
 *  -----------------
 *     results/stress-summary.json   ← produced by the handleSummary() hook below.
 * ============================================================================
 */

import http from 'k6/http';
import { check } from 'k6';

// ---------------------------------------------------------------------------
// OPTIONS — stages replace fixed vus + duration for ramping scenarios.
// Each stage has its own duration and a target VU count that k6 will reach
// by interpolating LINEARLY from the current VU count.
// ---------------------------------------------------------------------------
export const options = {
  stages: [
    { duration: '60s', target: 100 }, // 0 → 100 VUs over 60 seconds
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
    'results/stress-summary.json': JSON.stringify(data, null, 2),
  };
}
