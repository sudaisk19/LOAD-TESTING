/**
 * ============================================================================
 *  LOAD TEST — Restful Booker API
 * ============================================================================
 *
 *  GOAL
 *  ----
 *  Simulate NORMAL expected traffic and measure whether the API stays healthy.
 *  This is the baseline test — every other result is compared to this one.
 *
 *  SCENARIO
 *  --------
 *     10 virtual users hitting GET /booking continuously for 30 seconds.
 *
 *  PASS / FAIL RULES (thresholds)
 *  ------------------------------
 *     - 95% of requests must complete in less than 500 milliseconds.
 *     - Less than 1% of requests are allowed to fail.
 *
 *  HOW TO RUN
 *  ----------
 *     npm run load
 *     (which runs:  k6 run tests/load-test.js)
 *
 *  WHAT GETS WRITTEN
 *  -----------------
 *     results/load-summary.json   ← produced by the handleSummary() hook below.
 *                                   This is the file generate-report.js reads
 *                                   to build the HTML report.
 * ============================================================================
 */

// ---------------------------------------------------------------------------
// 1) IMPORTS
//
//    k6 scripts use ES-module syntax (import / export), NOT CommonJS (require).
//    These modules are provided by the k6 runtime — they are NOT npm packages.
// ---------------------------------------------------------------------------
import http from 'k6/http';
import { check } from 'k6';

// ---------------------------------------------------------------------------
// 2) OPTIONS — tells k6 HOW to run the test.
//
//    `export const options` is a SPECIAL name. k6 automatically looks for
//    it and applies these settings before starting the test.
// ---------------------------------------------------------------------------
export const options = {
  vus: 10,            // 10 Virtual Users running in parallel
  duration: '30s',    // keep them running for 30 seconds
  thresholds: {
    // p(95)<500  => 95% of requests must finish in under half a second.
    http_req_duration: ['p(95)<500'],
    // rate<0.01  => fewer than 1% of requests may error.
    http_req_failed: ['rate<0.01'],
  },
};

// ---------------------------------------------------------------------------
// 3) DEFAULT FUNCTION — the body each Virtual User runs on every iteration.
// ---------------------------------------------------------------------------
export default function () {
  const response = http.get('https://restful-booker.herokuapp.com/booking');

  check(response, {
    'status is 200': (r) => r.status === 200,
  });
}

// ---------------------------------------------------------------------------
// 4) handleSummary — k6 calls this ONCE at the very end of the test.
//
//    `data` is the end-of-test summary object: metrics, thresholds, groups,
//    checks, etc. Returning a `{ filename: contents }` map tells k6 to write
//    those files to disk.
//
//    The k6-html-reporter library needs this exact file format — NOT the
//    --out json=... streaming NDJSON format.
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  return {
    'results/load-summary.json': JSON.stringify(data, null, 2),
  };
}
