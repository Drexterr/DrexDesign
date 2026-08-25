import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { AutonomousCritiqueLoop } from './critique-loop.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';
import { BrandGuidelinesParser } from '../../server/src/brand-guidelines-parser.js';
import { getContrastRatio } from '../../tools/src/color-utils.js';

async function runCritiqueLoopTests() {
  console.log('================================================================');
  console.log('  TESTING AUTONOMOUS CRITIQUE & SELF-REPAIR LOOP                ');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  // 1. Construct a document with intentional defects
  const toolService = new DesignToolService();
  const initRes = toolService.getCanvas();
  const rootId = initRes.document.rootFrameId;

  // Intentional defect 1: Subhead is too large (38px instead of 20-24px)
  const subheadRes = toolService.createText(rootId, 'This subhead is intentionally way too big for visual hierarchy.', {
    fontSize: 38,
    color: '#4B5563'
  }, { name: 'Supporting Subhead' });
  const subheadId = subheadRes.data!;

  // Intentional defect 2: CTA Button has low contrast (white text on light pastel fill)
  const ctaShapeRes = toolService.createShape(rootId, 'pill', {
    name: 'CTA Button',
    fill: '#E0E7FF', // very light blue
    width: 260,
    height: 60
  });
  const ctaShapeId = ctaShapeRes.data!;

  const ctaTextRes = toolService.createText(ctaShapeId, 'Click Here', {
    color: '#FFFFFF' // white on light blue = contrast ratio ~1.3:1
  });

  // Intentional defect 3: Section gap off 8px rhythm
  const sectionRes = toolService.createSection(rootId, {
    name: 'Content Section',
    gap: 19 // violates 8px rhythm
  });

  const docBeforeRepair = toolService.getDocument();
  const initialRubric = await CriticEngine.evaluate(docBeforeRepair);
  console.log(`1️⃣ Initial Flawed Score: ${initialRubric.overallScore}/100 with ${initialRubric.issues.length} detected issues.`);
  assert(initialRubric.issues.length >= 2, '1. Critic successfully detects injected defects (contrast, typography, spacing)');

  // 2. Run Autonomous Critique & Self-Repair Loop
  console.log('\n2️⃣ Running Autonomous Critique Loop...');
  const loopResult = await AutonomousCritiqueLoop.runCritiqueAndRepair(toolService, 'atelier_calm', 3);

  console.log(`\n3️⃣ Loop Result Summary:`);
  console.log(`   Initial Score:   ${loopResult.initialScore}/100`);
  console.log(`   Final Score:     ${loopResult.finalScore}/100`);
  console.log(`   Rounds Executed: ${loopResult.roundsExecuted}`);
  console.log(`   Repairs Applied: ${loopResult.repairLogs.length}`);

  assert(loopResult.repairLogs.length >= 2, '2. Critique Loop executed corrective tool calls for detected defects');
  assert(loopResult.finalScore > loopResult.initialScore, '3. Final score improved monotonically over initial score');
  assert(loopResult.passed, '4. Final document passed rubric threshold (>= 80/100)');

  // 3. Inspect repaired node states
  const repairedSubhead = toolService.inspectLayer(subheadId).data as any;
  assert(repairedSubhead.style.fontSize <= 24, '5. Subhead font size repaired to <= 24px');

  const repairedCtaShape = toolService.inspectLayer(ctaShapeId).data as any;
  const brandPrimary = BrandGuidelinesParser.getGuidelines('atelier_calm').themes.light.primary;
  assert(repairedCtaShape.fill !== '#E0E7FF', '6a. CTA button fill was actually changed from the low-contrast original');
  assert(repairedCtaShape.fill === brandPrimary, `6b. CTA button fill repaired using the active brand kit's own primary color (${brandPrimary}), not a hardcoded literal`);
  assert(getContrastRatio('#FFFFFF', repairedCtaShape.fill) >= 4.5, '6c. Repaired CTA fill actually clears WCAG AA contrast against its white label text');

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED                 `);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runCritiqueLoopTests().catch(err => {
  console.error(err);
  process.exit(1);
});
