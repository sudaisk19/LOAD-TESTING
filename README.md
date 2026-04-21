# Restful Booker — k6 Load Testing Project

A complete performance testing project built with [k6](https://k6.io) that runs
**Load**, **Stress**, and **Spike** tests against the public
[Restful Booker API](https://restful-booker.herokuapp.com/) and generates
beautiful HTML reports for each run.

This README is written as a **study document** — code snippets, explanations,
and JavaScript basics are included so you can revisit the project later and
re-understand everything from scratch.

---

## Table of Contents

0. [Quick Start (TL;DR)](#0-quick-start-tldr)
1. [What Is This Project?](#1-what-is-this-project)
2. [Why These Tools?](#2-why-these-tools)
3. [Architecture](#3-architecture)
4. [The 3 Types of Tests](#4-the-3-types-of-tests)
5. [Thresholds Explained](#5-thresholds-explained)
6. [Project Structure](#6-project-structure)
7. [Setup](#7-setup)
8. [How to Run](#8-how-to-run)
9. [Code Walkthrough (detailed)](#9-code-walkthrough-detailed)
10. [JavaScript Basics Used Here](#10-javascript-basics-used-here)
11. [Applying This to Your Own Project Later](#11-applying-this-to-your-own-project-later)
12. [Results Table](#12-results-table)

---

## 0. Quick Start (TL;DR)

Copy-paste these commands in order to get from zero to an HTML report:

```bash
# 1. Install k6 (one-time, OS-dependent)
#    Linux (Debian/Ubuntu):
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
  | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

#    macOS:            brew install k6
#    Windows (choco):  choco install k6

# 2. Install Node.js 18+ from https://nodejs.org  (needed for the HTML reporter)

# 3. Install project dependencies
npm install

# 4. Run everything (all 3 tests + generate HTML reports)
npm run test:all

# 5. Open the reports in your browser (each test gets its own subfolder)
xdg-open reports/load/report.html       # Linux
open      reports/load/report.html      # macOS
start     reports\load\report.html      # Windows
```

That's it. You now have `reports/load/report.html`,
`reports/stress/report.html`, and `reports/spike/report.html` to browse.

> Need to run just one test? Use `npm run load`, `npm run stress`, or
> `npm run spike`, then `npm run report` at the end to build the HTML.

---

## 1. What Is This Project?

You are testing how well an API performs **under pressure** — not whether it
works correctly (that's _functional_ testing), but whether it **holds up when
many users hit it at the same time**.

This is called **Performance Testing**, which falls under
**Non-Functional Testing** in SQA.

The API under test is **Restful Booker**, a free public hotel booking API built
specifically for QA practice. It exposes real endpoints like create booking,
get booking, update, and delete — just like a real production API.

In this project we focus on the simplest read endpoint:

```http
GET https://restful-booker.herokuapp.com/booking
```

---

## 2. Why These Tools?

### k6

- Written in **Go** → very fast, can simulate thousands of virtual users.
- Test scripts are written in **JavaScript** (the language you already know).
- Runs entirely from your **terminal** — no browser, no UI, just raw HTTP.
- Built-in metrics: response time, errors, throughput, status codes.

### k6-html-reporter

- A Node.js package that turns k6's raw JSON output into a
  **readable HTML report** with charts and tables.
- Lets you share test results with your team without them needing k6.

---

## 3. Architecture

### 3.1 High-Level (rendered)

The diagram below is the same architecture stored in
[`arch.drawio`](./arch.drawio) (open that file in
[draw.io](https://app.diagrams.net/) or the VS Code Draw.io extension for
an editable version).

```mermaid
flowchart LR
    classDef user       fill:#DAE8FC,stroke:#6C8EBF,color:#000,stroke-width:1px;
    classDef engine     fill:#FFE6CC,stroke:#D79B00,color:#000,stroke-width:1px;
    classDef vu         fill:#D5E8D4,stroke:#82B366,color:#000,stroke-width:1px;
    classDef api        fill:#F8CECC,stroke:#B85450,color:#000,stroke-width:1px;
    classDef metric     fill:#E1D5E7,stroke:#9673A6,color:#000,stroke-width:1px;
    classDef threshold  fill:#FFF2CC,stroke:#D6B656,color:#000,stroke-width:1px;
    classDef store      fill:#D5E8D4,stroke:#82B366,color:#000,stroke-width:1px;
    classDef script     fill:#DAE8FC,stroke:#6C8EBF,color:#000,stroke-width:1px;
    classDef output     fill:#FFE6CC,stroke:#D79B00,color:#000,stroke-width:1px;

    DEV["💻 Developer Machine<br/><i>npm run load / stress / spike</i>"]:::user
    K6["⬢ k6 Engine<br/>(Go binary)<br/><i>reads options · spawns VUs</i>"]:::engine

    subgraph VUS["🧑‍🤝‍🧑 Virtual Users Pool"]
        direction LR
        VU1["VU 1"]:::vu
        VU2["VU 2"]:::vu
        VUN["VU N"]:::vu
    end

    API["☁ Restful Booker API<br/>restful-booker.herokuapp.com<br/><i>GET /booking</i>"]:::api
    METRICS["📊 Metrics Collector<br/>http_req_duration · http_req_failed<br/>http_reqs · vus · iterations"]:::metric
    THRESH{{"🎯 Thresholds<br/>p(95)&lt;500ms · error&lt;1%"}}:::threshold
    RES[("🗂 results/*.json<br/>load · stress · spike")]:::store
    GEN["🛠 generate-report.js<br/>(Node.js)"]:::script
    PKG["📦 k6-html-reporter<br/>(npm package)"]:::script
    REP[("📑 reports/*.html<br/>load · stress · spike")]:::output
    BROW["🌐 Browser<br/>(charts &amp; tables)"]:::user

    DEV -->|executes| K6
    K6 -->|spawns| VUS
    VUS -->|HTTP GET /booking| API
    API -.->|HTTP response| VUS
    VUS -->|records per request| METRICS
    METRICS -->|evaluates| THRESH
    METRICS -->|--out json=...| RES
    RES -->|reads JSON| GEN
    PKG -. imported by .-> GEN
    GEN -->|writes HTML| REP
    REP -->|opened in| BROW
```

If the diagram above does not render in your Markdown viewer (plain text
editors may not support Mermaid), you can still read the same flow as an
ASCII diagram:

```text
Developer Machine
        │ executes
        ▼
     k6 Engine ───────── spawns ─────────► Virtual Users Pool
        │                                         │  HTTP GET /booking
        │                                         ▼
        │                                  Restful Booker API
        │                                         │  response
        │                                         ▼
        │                                  Metrics Collector ──► Thresholds (pass/fail)
        │                                         │
        │                                         ▼
        │                                    results/*.json
        │                                         │  read
        │                                         ▼
        │                                 generate-report.js ◄── k6-html-reporter (npm)
        │                                         │  write
        │                                         ▼
        │                                    reports/*.html ──► Browser
```

### 3.2 Low-Level (what happens inside each test)

```text
k6 starts
    │
    ├── Reads `options` (VUs, duration, thresholds)
    │
    ├── Spawns N virtual user threads simultaneously
    │        │
    │        └── Each VU runs `default function()` in a loop:
    │                 │
    │                 ├── Makes HTTP GET /booking
    │                 ├── Waits for response
    │                 ├── Records: response time, status code,
    │                 │           bytes received, success/fail
    │                 └── (Optionally sleeps — "think time") then repeats
    │
    ├── After duration ends → stops all VUs
    │
    ├── Evaluates thresholds against collected data
    │
    └── Outputs JSON to results/ file
```

### Metrics k6 collects automatically

| Metric | Meaning |
|---|---|
| `http_req_duration` | How long each request took |
| `http_req_failed` | Which requests errored (rate) |
| `http_reqs` | Total requests made |
| `vus` | Virtual users active at each moment |
| `iterations` | How many times the default function ran |

---

## 4. The 3 Types of Tests

### 4.1 Load Test — "Does the API perform under normal traffic?"

- **10 users → steady for 30 seconds → stop**
- Think of it as a normal working day.
- Establishes a **baseline** for everything else to be compared against.

```js
export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

### 4.2 Stress Test — "At what point does the API start breaking?"

- **0 users → gradually ramp to 100 users over 60 seconds → stop**
- Like slowly turning up the heat until something cracks.
- Finds the **breaking point**: when p95 crosses 500ms or errors appear.

```js
export const options = {
  stages: [
    { duration: '60s', target: 100 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

### 4.3 Spike Test — "What happens when traffic explodes suddenly?"

- **5 users → instantly 100 users → instantly back to 5**
- Simulates flash sales, viral tweets, a news article hitting your app.
- Checks whether the API **crashes instantly** and **how fast it recovers**.

```js
export const options = {
  stages: [
    { duration: '10s', target: 5 },   // warm up
    { duration: '1s',  target: 100 }, // sudden spike
    { duration: '10s', target: 100 }, // hold the spike
    { duration: '1s',  target: 5 },   // drop back
    { duration: '10s', target: 5 },   // recovery
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

---

## 5. Thresholds Explained

Thresholds are **pass / fail conditions** you define _before_ running tests.

```js
thresholds: {
  http_req_duration: ['p(95)<500'], // 95% of requests must finish under 500ms
  http_req_failed:   ['rate<0.01'], // less than 1% of requests can fail
}
```

- If the API **breaks** them → the test **FAILS** (red in the report).
- If the API **stays within** them → the test **PASSES** (green).

This is the performance-testing equivalent of `assertions` in functional
testing.

---

## 6. Project Structure

```text
LOAD-TESTING/
├── tests/
│   ├── load-test.js        # 10 VUs, 30s steady
│   ├── stress-test.js      # Ramp 0 → 100 VUs in 60s
│   └── spike-test.js       # 5 → 100 → 5 VUs
├── results/
│   └── .gitkeep            # placeholder (JSON outputs land here, gitignored)
├── reports/
│   └── .gitkeep            # placeholder (HTML reports land here, gitignored)
├── generate-report.js      # converts JSON → HTML using k6-html-reporter
├── arch.drawio             # editable architecture diagram
├── package.json            # npm scripts and dependencies
├── .gitignore
└── README.md
```

---

## 7. Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [k6](https://k6.io/docs/get-started/installation/) installed and available
  in your `PATH`

Verify:

```bash
node -v
k6 version
```

### Install npm dependencies

```bash
npm install
```

This installs `k6-html-reporter` (the only runtime dep) into `node_modules/`.

---

## 8. How to Run

| Command | What it does |
|---|---|
| `npm run load` | Runs the load test and writes `results/load-summary.json` |
| `npm run stress` | Runs the stress test and writes `results/stress-summary.json` |
| `npm run spike` | Runs the spike test and writes `results/spike-summary.json` |
| `npm run report` | Reads the summary JSONs and writes HTML into `reports/<test>/report.html` |
| `npm run test:all` | Runs all 3 tests **then** generates reports (uses `;` so a failing threshold in one test doesn't block the others) |

After `npm run test:all`, open the HTML files in `reports/` in any browser:

```text
reports/
├── load/report.html
├── stress/report.html
└── spike/report.html
```

### Why subfolders?

The `k6-html-reporter` package always names its output file `report.html`
and writes it into the directory you give it. Using a dedicated subfolder
per test keeps each report isolated and prevents one run from overwriting
another.

### How the JSON is produced

Each test file has a `handleSummary(data)` function at the bottom:

```js
export function handleSummary(data) {
  return {
    'results/load-summary.json': JSON.stringify(data, null, 2),
  };
}
```

k6 calls this once at the very end of the test. The returned object is a
`{ filename: contents }` map that k6 writes to disk. This is the file the
HTML reporter consumes — **not** the streaming output from `--out json=...`,
which is NDJSON and is not compatible with the reporter.

---

## 9. Code Walkthrough (detailed)

Every file has inline comments explaining what each line does. Below is a
bird's-eye summary so you can navigate the project quickly.

### 9.1 `tests/load-test.js`

```js
import http from 'k6/http';     // k6 HTTP client (not node's)
import { check } from 'k6';     // k6 assertion helper

// `options` tells k6 HOW to run the test.
export const options = {
  vus: 10,             // 10 Virtual Users running in parallel
  duration: '30s',     // keep them running for 30 seconds
  thresholds: {
    http_req_duration: ['p(95)<500'], // SLA: 95th percentile under 500ms
    http_req_failed:   ['rate<0.01'], // less than 1% of requests may fail
  },
};

// `default function` is what EACH Virtual User runs, over and over.
export default function () {
  const response = http.get('https://restful-booker.herokuapp.com/booking');

  check(response, {
    'status is 200': (r) => r.status === 200,
  });
}
```

Key points:
- `export const options` is a **special name** k6 looks for.
- `export default function` is the iteration body — k6 calls it repeatedly.
- `check()` is **not** an assertion that stops the test; it just records
  pass/fail stats for the report.

### 9.2 `tests/stress-test.js`

The difference from load test is `stages` instead of `vus` + `duration`:

```js
stages: [
  { duration: '60s', target: 100 }, // linearly ramp from 0 → 100 users
],
```

- `target` = how many VUs to reach by the end of this stage.
- k6 **linearly interpolates** VUs between stages.
- When no previous stage exists, k6 starts from 0.

### 9.3 `tests/spike-test.js`

Multiple stages chained together produce the spike shape:

```js
stages: [
  { duration: '10s', target: 5 },
  { duration: '1s',  target: 100 }, // instant spike
  { duration: '10s', target: 100 },
  { duration: '1s',  target: 5 },   // instant drop
  { duration: '10s', target: 5 },
],
```

Visually:

```text
VUs
100 ┤         ┌────────┐
    │         │        │
  5 ┤─────────┘        └─────────
    └────────── time ──────────►
```

### 9.4 `generate-report.js`

Plain Node.js script (not a k6 script). It:

1. Reads each JSON file from `results/`.
2. Parses it into a JS object.
3. Calls `htmlReport(data, { title })` from `k6-html-reporter`.
4. Writes the returned HTML string to `reports/*.html`.

```js
const fs = require('fs');                       // file system module (Node core)
const path = require('path');                   // path joiner (cross-platform)
const { htmlReport } = require('k6-html-reporter'); // the reporter library

const raw = fs.readFileSync(inputPath, 'utf8'); // read file as text
const metrics = JSON.parse(raw);                // turn JSON text into JS object
const report = htmlReport(metrics, { title }); // produce HTML string
fs.writeFileSync(outputPath, report);          // save it
```

### 9.5 `package.json` scripts

```json
"scripts": {
  "load":     "k6 run --out json=results/load-result.json tests/load-test.js",
  "stress":   "k6 run --out json=results/stress-result.json tests/stress-test.js",
  "spike":    "k6 run --out json=results/spike-result.json tests/spike-test.js",
  "report":   "node generate-report.js",
  "test:all": "npm run load && npm run stress && npm run spike && npm run report"
}
```

- `k6 run` → executes a k6 test script.
- `--out json=...` → also dump every metric sample as JSON (used by reporter).
- `&&` → run the next command **only if** the previous one succeeded.

---

## 10. JavaScript Basics Used Here

A quick refresher of JS concepts that appear in this project:

### `import` / `export` (ES Modules)

```js
import http from 'k6/http';           // import the default export from 'k6/http'
import { check } from 'k6';           // named import

export const options = { ... };       // named export
export default function () { ... }    // default export (one per file)
```

k6 scripts use **ES Modules** (ESM). Node.js scripts here (`generate-report.js`)
use **CommonJS** (`require` / `module.exports`) because `"type": "commonjs"`
is set in `package.json`.

### Arrow functions

```js
(r) => r.status === 200
```

Short syntax for `function (r) { return r.status === 200; }`.
Used all over k6's `check()` object.

### Object literals

```js
export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
  },
};
```

Nested key/value pairs. `thresholds` value is itself an object whose values
are **arrays of strings** (k6 expression syntax).

### `const` vs `let`

- `const` → value cannot be reassigned (used for imports, options, responses).
- `let` → reassignable (not needed here, but useful in real scripts).

### Template literals

```js
`https://${host}/booking`
```

Backtick strings support `${...}` interpolation — useful later when you
parameterize URLs or inject auth tokens.

### `JSON.parse` and `JSON.stringify`

- `JSON.parse(text)` → turns a JSON string into a JS object.
- `JSON.stringify(obj)` → the reverse.

`generate-report.js` uses `JSON.parse` to load each `results/*.json`.

### Node.js core modules

- `fs` → read/write files (`readFileSync`, `writeFileSync`, `existsSync`).
- `path` → build file paths that work on Windows/Mac/Linux (`path.join`).

---

## 11. Applying This to Your Own Project Later

When you want to load-test a real app (e.g. your Quiz Frenzyy backend):

### Step 1 — Identify critical endpoints

Don't test everything. Focus on:

- Login / auth endpoints (everyone hits them).
- Main data-fetch endpoints (called most often).
- Endpoints doing heavy DB queries, AI calls, or third-party calls.

### Step 2 — Replace the URL

```js
// before
http.get('https://restful-booker.herokuapp.com/booking');

// after
http.get('https://your-app.vercel.app/api/quiz');
```

### Step 3 — Handle authentication

```js
const loginRes = http.post('https://your-app/api/login', JSON.stringify({
  email: 'test@test.com',
  password: '123',
}), { headers: { 'Content-Type': 'application/json' } });

const token = loginRes.json('token');

http.get('https://your-app/api/quiz', {
  headers: { Authorization: `Bearer ${token}` },
});
```

### Step 4 — Choose realistic thresholds

Every app has different acceptable limits:

- Simple read API → `p(95)<200` is realistic.
- Complex AI-integrated endpoint → `p(95)<1000` may be fine.

Set thresholds based on **user experience**, not ego.

---

## 12. Results Table

Fill this in after each run so you have a historical record.

| Test Type | Date | Requests | Avg (ms) | P95 (ms) | Error Rate | Threshold Status |
|---|---|---:|---:|---:|---:|---|
| Load |  |  |  |  |  |  |
| Stress |  |  |  |  |  |  |
| Spike |  |  |  |  |  |  |

---

Happy load testing. When in doubt: **run the load test first, then push it to
breaking point with the stress test, then surprise it with the spike.**
