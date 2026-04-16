const fs = require('fs');
const path = require('path');
const { htmlReport } = require('k6-html-reporter');

const projectRoot = __dirname;
const resultsDir = path.join(projectRoot, 'results');
const reportsDir = path.join(projectRoot, 'reports');

const reportJobs = [
  { input: 'load-result.json', output: 'load-report.html', title: 'Restful Booker Load Test Report' },
  { input: 'stress-result.json', output: 'stress-report.html', title: 'Restful Booker Stress Test Report' },
  { input: 'spike-result.json', output: 'spike-report.html', title: 'Restful Booker Spike Test Report' },
];

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

for (const job of reportJobs) {
  const inputPath = path.join(resultsDir, job.input);
  const outputPath = path.join(reportsDir, job.output);

  if (!fs.existsSync(inputPath)) {
    console.warn(`Skipping ${job.input}: file not found in results directory.`);
    continue;
  }

  const raw = fs.readFileSync(inputPath, 'utf8').trim();
  if (!raw) {
    console.warn(`Skipping ${job.input}: file is empty.`);
    continue;
  }

  const metrics = JSON.parse(raw);
  const report = htmlReport(metrics, { title: job.title });
  fs.writeFileSync(outputPath, report);
  console.log(`Generated ${outputPath}`);
}
