import { DesignDirector } from '../packages/orchestrator/src/director.js';
import * as fs from 'fs';
import * as path from 'path';

async function main() {
  console.log('================================================================');
  console.log('  ATELIER AI DESIGNER PLATFORM — PHASE 0 FEASIBILITY SPIKE      ');
  console.log('================================================================\n');

  const outputDir = path.resolve(process.cwd(), 'output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const brief = 'Create a premium 4:5 Instagram ad for my AI journaling app. Target audience: 20–35 year old professionals. Tone: trustworthy, modern, calm. CTA: Start Journaling.';

  const director = new DesignDirector();
  const result = await director.runScenario(brief, outputDir);

  // Write scene graphs and report
  fs.writeFileSync(
    path.join(outputDir, 'round1_doc.json'),
    JSON.stringify(result.round1.document, null, 2)
  );

  fs.writeFileSync(
    path.join(outputDir, 'round2_doc.json'),
    JSON.stringify(result.round2.document, null, 2)
  );

  fs.writeFileSync(
    path.join(outputDir, 'spike_report.json'),
    JSON.stringify(
      {
        brief: result.brief,
        round1: {
          score: result.round1.rubric.overallScore,
          passed: result.round1.rubric.passed,
          dimensions: result.round1.rubric.dimensions,
          issuesCount: result.round1.rubric.issues.length,
          renderTimeMs: result.round1.renderTimeMs,
          imagePath: result.round1.imagePath
        },
        remediation: {
          appliedFixes: result.remediation.appliedFixes
        },
        round2: {
          score: result.round2.rubric.overallScore,
          passed: result.round2.rubric.passed,
          dimensions: result.round2.rubric.dimensions,
          issuesCount: result.round2.rubric.issues.length,
          renderTimeMs: result.round2.renderTimeMs,
          imagePath: result.round2.imagePath
        },
        finalPassed: result.finalPassed,
        totalDurationMs: result.totalDurationMs
      },
      null,
      2
    )
  );

  console.log('\n================================================================');
  console.log('  SPIKE EXECUTION SUMMARY REPORT                                ');
  console.log('================================================================');
  console.log(`  Initial Round 1 Score:  ${result.round1.rubric.overallScore}/100 [Passed: ${result.round1.rubric.passed}]`);
  console.log(`  Initial Render Speed:   ${result.round1.renderTimeMs}ms`);
  console.log(`  Issues Detected:        ${result.round1.rubric.issues.length}`);
  console.log(`  Applied Remediations:   ${result.remediation.appliedFixes.length} targeted tool mutations`);
  console.log(`  Revised Round 2 Score:  ${result.round2.rubric.overallScore}/100 [Passed: ${result.round2.rubric.passed}]`);
  console.log(`  Revised Render Speed:   ${result.round2.renderTimeMs}ms`);
  console.log(`  Total Pipeline Time:    ${result.totalDurationMs}ms`);
  console.log('================================================================\n');
  console.log(`  Generated artifacts:`);
  console.log(`  1. Initial Render:  ${result.round1.imagePath}`);
  console.log(`  2. Revised Render:  ${result.round2.imagePath}`);
  console.log(`  3. Scene Graph R1:  ${path.join(outputDir, 'round1_doc.json')}`);
  console.log(`  4. Scene Graph R2:  ${path.join(outputDir, 'round2_doc.json')}`);
  console.log(`  5. Spike Report:    ${path.join(outputDir, 'spike_report.json')}\n`);
}

main().catch(err => {
  console.error('Spike execution error:', err);
  process.exit(1);
});
