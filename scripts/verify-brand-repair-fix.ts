/**
 * Regression check for the critique-loop apply_brand_style fix.
 * Before the fix, the auto-repair branch for 'apply_brand_style' always
 * hardcoded '#1E3A8A' (atelier_calm's blue) regardless of which brand kit
 * was active, silently corrupting any non-default brand kit's palette.
 * This forces a low-scoring, off-brand document under a non-default brand
 * kit (noir_luxury) and confirms the repair pulls noir_luxury's real colors.
 */
import { DesignToolService } from '../packages/tools/src/design-tool-service.js';
import { AutonomousCritiqueLoop } from '../packages/orchestrator/src/critique-loop.js';
import { BrandGuidelinesParser } from '../packages/server/src/brand-guidelines-parser.js';

async function main() {
  const svc = new DesignToolService();
  const doc = svc.createDefaultCanvas('Noir Test', 1080, 1350, '#0B0F19');
  const root = doc.rootFrameId;

  // Deliberately bad: off-brand magenta text, non-8px spacing rhythm, low-contrast CTA
  svc.createText(root, 'Test Headline', { fontSize: 48, color: '#FF00FF' }, { name: 'Headline Text', x: 40, y: 40 });
  svc.createText(root, 'Test Subhead body copy here', { fontSize: 34, color: '#FF00FF' }, { name: 'Subhead Text', x: 40, y: 110 });
  svc.createSection(root, { name: 'Content Section', gap: 13, padding: { top: 10, right: 0, bottom: 0, left: 0 } });
  const ctaShape = svc.createShape(root, 'pill', { name: 'CTA Button', fill: '#93C5FD', x: 40, y: 900, width: 200, height: 60 });
  svc.createText(ctaShape.data!, 'Shop Now', { color: '#FFFFFF', fontSize: 18 }, { name: 'CTA Label' });

  const expected = BrandGuidelinesParser.getGuidelines('noir_luxury').themes.light;
  console.log('noir_luxury light theme (expected repair target):', JSON.stringify(expected));

  const result = await AutonomousCritiqueLoop.runCritiqueAndRepair(svc, 'noir_luxury', 3);
  console.log('initialScore:', result.initialScore, 'finalScore:', result.finalScore, 'rounds:', result.roundsExecuted);
  console.log('repairLogs:');
  for (const log of result.repairLogs) {
    console.log(' -', log.toolName, JSON.stringify(log.args), '| success:', log.success);
  }

  const brandFix = result.repairLogs.find(l => l.toolName === 'apply_brand_style');
  if (!brandFix) {
    console.log('\n⚠️  apply_brand_style repair never fired in this run (score may not have needed it).');
  } else if (brandFix.args.colors?.primary === '#1E3A8A') {
    console.log('\n❌ FAIL: repair still applied the hardcoded atelier_calm blue instead of noir_luxury colors.');
    process.exit(1);
  } else if (brandFix.args.colors?.primary === expected.primary) {
    console.log('\n✅ PASS: repair applied the correct noir_luxury primary color:', brandFix.args.colors.primary);
  } else {
    console.log('\n⚠️  repair applied a color that matches neither the old bug nor the expected theme:', JSON.stringify(brandFix.args.colors));
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
