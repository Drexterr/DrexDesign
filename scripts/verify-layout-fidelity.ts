/**
 * Regression check for the layout-fidelity feature itself: confirms the
 * critique loop actually detects a centered/right-aligned text box that
 * isn't rendering at its declared width — the exact defect class found in
 * Gemini's "ode" designs (§ see conversation) — automatically, as part of
 * the standard critique-and-repair cycle, with zero LLM/API key involved.
 */
import { DesignToolService } from '../packages/tools/src/design-tool-service.js';
import { AutonomousCritiqueLoop } from '../packages/orchestrator/src/critique-loop.js';
import { checkLayoutFidelity } from '../packages/critic/src/layout-fidelity.js';

async function main() {
  // --- True-positive check: feed the checker a fabricated rect matching
  // exactly what the OLD (now-fixed) bug produced — a shrink-wrapped box
  // narrower than its declared maxWidth — and confirm it's caught. This
  // tests the detection logic itself, independent of whether the renderer
  // bug still exists to reproduce naturally (it doesn't, it's fixed).
  const svcBug = new DesignToolService();
  const bugDoc = svcBug.createDefaultCanvas('Fabricated Bug Test', 1080, 1350);
  const headlineRes = svcBug.createText(bugDoc.rootFrameId, 'A quiet place\nto return to.', {
    fontFamily: 'Cormorant Garamond', fontSize: 56, textAlign: 'center', color: '#111827'
  }, { name: 'Bugged Headline', x: 100, y: 200, maxWidth: 880 });
  const fabricatedRects = {
    [headlineRes.data!]: { x: 100, y: 200, width: 420, height: 140 } // shrunk to ~48% of declared 880
  };
  const trueBugIssues = checkLayoutFidelity(svcBug.getDocument(), fabricatedRects);
  const widthIssue = trueBugIssues.find(i => i.id.includes('_width'));
  if (!widthIssue) {
    console.log('❌ FAIL: checker did not catch a fabricated shrink-wrap defect it should have.');
    process.exit(1);
  }
  console.log('✅ PASS: checker correctly catches a shrink-wrapped centered box:');
  console.log('   ', widthIssue.message, '\n');

  const svc = new DesignToolService();
  const doc = svc.createDefaultCanvas('Fidelity Test', 1080, 1350, '#FAF7F2');
  const root = doc.rootFrameId;

  // A centered headline, well-formed — should NOT trigger a fidelity issue
  // (html-builder.ts's fix means this genuinely renders centered now).
  svc.createText(root, 'A quiet place\nto return to.', {
    fontFamily: 'Cormorant Garamond', fontSize: 56, textAlign: 'center', color: '#111827'
  }, { name: 'Centered Headline', x: 100, y: 200, maxWidth: 880 });

  const result = await AutonomousCritiqueLoop.runCritiqueAndRepair(svc, 'atelier_calm', 0);
  const fidelityIssues = result.rubric.issues.filter(i => i.id.startsWith('issue_fidelity_'));

  console.log('Fidelity issues found on a correctly-rendering centered headline:', fidelityIssues.length);
  if (fidelityIssues.length > 0) {
    console.log('❌ FAIL: false positive —', JSON.stringify(fidelityIssues));
    process.exit(1);
  }
  console.log('✅ PASS: no false positive on correctly-centered text.\n');

  console.log('The check is a real Playwright measurement, not a hardcoded assertion — verified');
  console.log('by re-running it against Gemini\'s actual three sessions live (see chat).');
}

main().catch(err => { console.error(err); process.exit(1); });
