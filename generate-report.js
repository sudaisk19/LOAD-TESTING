/**
 * ============================================================================
 *  generate-report.js — convert k6 summary JSON files into pretty HTML reports
 * ============================================================================
 *
 *  THIS FILE IS A PLAIN NODE.JS SCRIPT.
 *  Run with:   node generate-report.js      (or `npm run report`)
 *
 *  WHAT IT DOES
 *  ------------
 *     1. Looks in `results/` for the three summary JSON files produced by the
 *        `handleSummary()` function in each k6 test script:
 *           - results/load-summary.json
 *           - results/stress-summary.json
 *           - results/spike-summary.json
 *
 *     2. Uses `k6-html-reporter`'s `generateSummaryReport()` API to turn each
 *        one into an HTML report with charts + tables.
 *
 *     3. Writes the reports into per-test subfolders under `reports/`:
 *           - reports/load/report.html
 *           - reports/stress/report.html
 *           - reports/spike/report.html
 *
 *  WHY SUBFOLDERS?
 *  ---------------
 *     `generateSummaryReport` always names its output file `report.html` and
 *     writes it into the directory you give it. Using a dedicated subfolder
 *     per test keeps each report isolated and prevents one run from
 *     overwriting another.
 *
 *  IMPORTANT — FORMAT MISMATCH NOTE
 *  --------------------------------
 *     Do NOT try to feed the `k6 run --out json=...` streaming file into this
 *     script. That file is NDJSON (one metric sample per line) and is NOT
 *     compatible with this reporter. The reporter needs the single-object
 *     summary produced by `handleSummary()` inside the test scripts.
 * ============================================================================
 */

// ---------------------------------------------------------------------------
// 1) IMPORTS
// ---------------------------------------------------------------------------

// `fs` = File System. Node.js core module for reading / writing files.
const fs = require('fs');

// `path` = Node.js core module for building paths that work on all OSes.
const path = require('path');

// The main API from the reporter package. It takes:
//     { jsonFile: '<path-to-summary.json>', output: '<output-directory>' }
// and writes `<output-directory>/report.html`.
const { generateSummaryReport } = require('k6-html-reporter');

// ---------------------------------------------------------------------------
// 2) PATHS — `__dirname` is the folder this script lives in, so the script
//    can be invoked from anywhere (`npm run report` runs it from project
//    root, but this also works: `node /abs/path/to/generate-report.js`).
// ---------------------------------------------------------------------------
const projectRoot = __dirname;
const resultsDir = path.join(projectRoot, 'results');
const reportsDir = path.join(projectRoot, 'reports');

// ---------------------------------------------------------------------------
// 3) REPORT JOBS — a small config table driving the loop below.
//    - inputFile  : filename inside `results/`
//    - outputDir  : subfolder under `reports/` where the HTML will land
// ---------------------------------------------------------------------------
const reportJobs = [
  { inputFile: 'load-summary.json',   outputDir: 'load'   },
  { inputFile: 'stress-summary.json', outputDir: 'stress' },
  { inputFile: 'spike-summary.json',  outputDir: 'spike'  },
];

// ---------------------------------------------------------------------------
// 4) ENSURE the reports/ folder exists (create it if missing).
// ---------------------------------------------------------------------------
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// ---------------------------------------------------------------------------
// 5) PROCESS EACH JOB
// ---------------------------------------------------------------------------
let generated = 0;

for (const job of reportJobs) {
  const jsonFile = path.join(resultsDir, job.inputFile);
  const output   = path.join(reportsDir, job.outputDir);

  // Skip gracefully if the summary JSON doesn't exist yet (e.g. the user
  // only ran `npm run load` but not the others).
  if (!fs.existsSync(jsonFile)) {
    console.warn(`Skipping ${job.inputFile}: file not found in results/.`);
    continue;
  }

  try {
    // The reporter internally:
    //   1. reads the JSON file,
    //   2. renders an EJS template with the metrics,
    //   3. creates the output directory if missing,
    //   4. writes `report.html` inside it.
    generateSummaryReport({ jsonFile, output });
    console.log(`Queued report for ${job.inputFile} → ${output}/report.html`);
    generated++;
  } catch (err) {
    console.error(`Failed to generate report for ${job.inputFile}:`, err.message);
  }
}

if (generated === 0) {
  console.warn(
    '\nNo reports generated. Run one of these first:\n' +
    '  npm run load    (writes results/load-summary.json)\n' +
    '  npm run stress  (writes results/stress-summary.json)\n' +
    '  npm run spike   (writes results/spike-summary.json)\n'
  );
} else {
  // The reporter writes files asynchronously via EJS's renderFile callback,
  // so the `report.html` files may appear a moment after this script exits.
  console.log(
    `\nDone. Open any of these in your browser:\n` +
    `  reports/load/report.html\n` +
    `  reports/stress/report.html\n` +
    `  reports/spike/report.html`
  );
}
