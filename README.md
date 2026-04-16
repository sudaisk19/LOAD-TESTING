# Restful Booker k6 Load Testing Project

This project provides a complete k6-based load testing setup for the Restful Booker API endpoint:

- `GET https://restful-booker.herokuapp.com/booking`

It includes three test profiles (load, stress, spike), JSON result outputs, and HTML report generation using `k6-html-reporter`.

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (for npm scripts and report generation)
- [k6](https://k6.io/docs/get-started/installation/) installed and available in your PATH

## Setup

Install project dependencies:

```bash
npm install
```

## Project Structure

```text
.
├── tests
│   ├── load-test.js
│   ├── stress-test.js
│   └── spike-test.js
├── results
│   └── .gitkeep
├── reports
│   └── .gitkeep
├── generate-report.js
├── package.json
└── README.md
```

## Test Scenarios

### Load Test

- 10 virtual users
- 30 seconds steady duration
- Thresholds:
  - 95% of requests under 500ms (`http_req_duration: p(95)<500`)
  - Error rate under 1% (`http_req_failed: rate<0.01`)

Run:

```bash
npm run load
```

Output:

- `results/load-result.json`

### Stress Test

- Ramp from 0 to 100 virtual users over 60 seconds
- Thresholds:
  - 95% of requests under 500ms (`http_req_duration: p(95)<500`)
  - Error rate under 1% (`http_req_failed: rate<0.01`)

Run:

```bash
npm run stress
```

Output:

- `results/stress-result.json`

### Spike Test

- Start at 5 users
- Spike instantly to 100 users
- Drop back to 5 users
- Thresholds:
  - 95% of requests under 500ms (`http_req_duration: p(95)<500`)
  - Error rate under 1% (`http_req_failed: rate<0.01`)

Run:

```bash
npm run spike
```

Output:

- `results/spike-result.json`

## Report Generation

Generate HTML reports from JSON results:

```bash
npm run report
```

Generated files:

- `reports/load-report.html`
- `reports/stress-report.html`
- `reports/spike-report.html`

## Run Everything in Sequence

Run all tests and then generate reports:

```bash
npm run test:all
```

This command executes:

1. `npm run load`
2. `npm run stress`
3. `npm run spike`
4. `npm run report`

## NPM Scripts

- `npm run load` - run load test and save JSON output
- `npm run stress` - run stress test and save JSON output
- `npm run spike` - run spike test and save JSON output
- `npm run report` - generate HTML reports from JSON files
- `npm run test:all` - run all tests and generate reports

## Results Table

Use this table to track your latest test outcomes:

| Test Type | Requests | Avg Duration (ms) | P95 Duration (ms) | Error Rate (%) | Threshold Status |
|---|---:|---:|---:|---:|---|
| Load |  |  |  |  |  |
| Stress |  |  |  |  |  |
| Spike |  |  |  |  |  |
