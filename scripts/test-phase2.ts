import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { ComponentRegistry } from '../packages/tools/src/component-registry.js';
import { BranchingEngine } from '../packages/server/src/branching-engine.js';
import { CriticEngine } from '../packages/critic/src/critic-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testPhase2() {
  console.log('================================================================');
  console.log('  TESTING ATELIER PHASE 2 AGENTIC DESIGN SYSTEM & BRANCHING     ');
  console.log('================================================================\n');

  const outputDir = path.resolve(process.cwd(), 'output', 'renders');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const renderer = new PlaywrightRenderer();
  await renderer.init();

  try {
    // 1. Test Reusable Component Insertion
    console.log('1️⃣ Testing Reusable Component Registry...');
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Component Test');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const contentSec = toolServer.createSection(rootId, { name: 'Content Section', direction: 'column', gap: 16 });
    toolServer.createText(contentSec, 'Hydration, elevated and pure.', { fontSize: 48, fontWeight: 800 }, { name: 'Headline Text' });

    const insertedId = ComponentRegistry.insertComponent(toolServer, 'social_proof_rating');
    const updatedDoc = toolServer.getDocument();
    console.log(`   ✓ Inserted Social Proof Component (Node ID: ${insertedId})`);
    console.log(`   ✓ Total Document Nodes: ${Object.keys(updatedDoc.nodes).length}`);

    // 2. Test 3-Way Layout Branching
    console.log('\n2️⃣ Testing 3-Way Layout Branching Engine...');
    const alternatives = BranchingEngine.generateAlternatives(updatedDoc, 'atelier_calm');
    console.log(`   ✓ Generated ${alternatives.length} Layout Variations:`);

    for (let i = 0; i < alternatives.length; i++) {
      const alt = alternatives[i];
      const renderPath = path.join(outputDir, `phase2_branch_${i + 1}.png`);
      const renderRes = await renderer.renderToPng(alt.document, renderPath, { scale: 1 });
      const rubric = await CriticEngine.evaluate(alt.document);

      console.log(`     - [Branch ${i + 1}] ${alt.name}`);
      console.log(`       Score: ${rubric.overallScore}/100 | Render: ${renderRes.durationMs}ms`);
      console.log(`       Saved: ${renderPath}`);
    }

    // 3. Test Structural & Visual Diff Computation
    console.log('\n3️⃣ Testing Visual & Plain-Language Diff Computation...');
    const diff = BranchingEngine.computeDesignDiff(alternatives[0].document, alternatives[1].document);
    console.log(`   ✓ Detected ${diff.modifiedNodes.length} modified nodes between Branch A and Branch B`);
    console.log('   ✓ Plain Language Summary:');
    for (const item of diff.plainLanguageSummary) {
      console.log(`     • ${item}`);
    }

    console.log('\n================================================================');
    console.log('  PHASE 2 AGENTIC SYSTEM TESTS PASSED SUCCESSFULLY!             ');
    console.log('================================================================\n');
  } finally {
    await renderer.close();
  }
}

testPhase2().catch(err => {
  console.error('Phase 2 test failed:', err);
  process.exit(1);
});
