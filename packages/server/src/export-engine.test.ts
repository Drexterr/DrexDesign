import { AgentRunner } from '../../orchestrator/src/agent-runner.js';
import { CampaignEngine } from './campaign-engine.js';
import { ProductionExportEngine } from './export-engine.js';
import { validateSceneGraph } from '../../scene-graph/src/validator.js';

async function runExportTests() {
  console.log('================================================================');
  console.log('  TESTING MULTI-FORMAT CAMPAIGN ENGINE & PRODUCTION EXPORT     ');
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

  // 1. Generate master document
  console.log('🤖 Creating master design with Claude Agent...');
  const agentSession = await AgentRunner.runDesignSession(
    'Artisan titanium water bottle. Haute editorial aesthetic. CTA: Discover Edition.',
    'noir_luxury'
  );
  const masterDoc = agentSession.toolService.getDocument();

  // 2. Test Multi-Format Campaign Derivation
  console.log('\n📐 Deriving 4 campaign aspect ratios...');
  const derivedFormats = CampaignEngine.deriveAllFormats(masterDoc, 'noir_luxury');
  assert(derivedFormats.length === 4, `1. CampaignEngine derived ${derivedFormats.length} platform formats`);

  const story = derivedFormats.find(f => f.formatId === 'story_9_16');
  assert(!!story && story.document.format.width === 1080 && story.document.format.height === 1920, '2. Story format 9:16 (1080x1920)');

  const square = derivedFormats.find(f => f.formatId === 'square_1_1');
  assert(!!square && square.document.format.width === 1080 && square.document.format.height === 1080, '3. Square format 1:1 (1080x1080)');

  const landscape = derivedFormats.find(f => f.formatId === 'linkedin_1_91_1');
  assert(!!landscape && landscape.document.format.width === 1200 && landscape.document.format.height === 628, '4. Landscape format 1.91:1 (1200x628)');

  // Verify all derived documents pass scene graph validation
  let allValid = true;
  for (const f of derivedFormats) {
    const val = validateSceneGraph(f.document);
    if (!val.valid) allValid = false;
  }
  assert(allValid, '5. All 4 derived formats pass strict scene graph validation');

  // 3. Test Production Export Formats
  console.log('\n📦 Testing Production Exports...');
  const jsonExport = ProductionExportEngine.exportJson(masterDoc);
  assert(jsonExport.format === 'json' && !!jsonExport.data && jsonExport.fileSizeBytes! > 500, '6. Export JSON Scene Graph');

  const figmaExport = ProductionExportEngine.exportFigma(masterDoc);
  assert(figmaExport.format === 'figma' && !!figmaExport.data && figmaExport.fileSizeBytes! > 500, '7. Export Figma REST schema format');

  const htmlExport = ProductionExportEngine.exportHtml(masterDoc);
  assert(htmlExport.format === 'html' && typeof htmlExport.data === 'string' && htmlExport.data.includes('<!DOCTYPE html>'), '8. Export Standalone HTML/CSS');

  const pngExport = await ProductionExportEngine.exportHighResPng(masterDoc, 2);
  assert(pngExport.format === 'png_2x' && !!pngExport.downloadUrl && pngExport.fileSizeBytes! > 1000, '9. Export 2x Retina PNG');

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED                 `);
  console.log('================================================================\n');

  // ProductionExportEngine's renderer opens a Playwright/Chromium browser
  // that is never explicitly closed here, so without an explicit exit the
  // process just hangs forever after printing results — this is what was
  // actually happening (not a real test failure): all 9 assertions passed,
  // but nothing terminated the process, so any harness/CI waiting on the
  // exit code would wait indefinitely. Exit explicitly on both paths, same
  // as the existing failure branch already does.
  process.exit(failed > 0 ? 1 : 0);
}

runExportTests().catch(err => {
  console.error(err);
  process.exit(1);
});
