import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { CopywriterAgent } from '../packages/orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../packages/orchestrator/src/image-director-agent.js';
import { FeedbackEngine } from '../packages/orchestrator/src/feedback-engine.js';
import { CriticEngine } from '../packages/critic/src/critic-engine.js';
import { BrandKitService } from '../packages/server/src/brand-kit-service.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testPhase1() {
  console.log('================================================================');
  console.log('  TESTING ATELIER PHASE 1 MVP PIPELINE & ENDPOINTS              ');
  console.log('================================================================\n');

  const outputDir = path.resolve(process.cwd(), 'output', 'renders');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const renderer = new PlaywrightRenderer();
  await renderer.init();

  try {
    // 1. Test Copywriter & Image Director
    console.log('1️⃣ Testing Specialist Agents (Copywriter & Image Director)...');
    const brief = 'Create a premium 4:5 Instagram ad for our luxury eco-friendly reusable water bottle. Target: mindful young professionals. CTA: Shop Sustainable.';
    const copy = await CopywriterAgent.generateCopy(brief);
    console.log(`   ✓ Headline: "${copy.headline}"`);
    console.log(`   ✓ Subhead:  "${copy.subhead}"`);
    console.log(`   ✓ CTA Text: "${copy.ctaText}"`);

    const image = await ImageDirectorAgent.selectAndScoreImage(brief, {
      visualMetaphor: 'Travertine stone in studio lighting',
      avoidList: []
    });
    console.log(`   ✓ Selected Image: ${image.url} (Model: ${image.model}, Score: ${image.score})`);

    // 2. Test Scene Graph Construction
    console.log('\n2️⃣ Testing Canvas Tool Server & Scene Graph Construction...');
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Eco Bottle Ad');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const heroSec = toolServer.createSection(rootId, { height: 720, width: '100%' });
    toolServer.createImage(heroSec, image.url, { fit: 'cover', height: 720 });

    const contentSec = toolServer.createSection(rootId, {
      direction: 'column',
      gap: 24,
      padding: { top: 32, right: 64, bottom: 48, left: 64 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGrp = toolServer.createSection(contentSec, { gap: 16, direction: 'column' });
    const headlineId = toolServer.createText(textGrp, copy.headline, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 52,
      fontWeight: 800,
      color: '#064E3B'
    });
    toolServer.createText(textGrp, copy.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 22,
      fontWeight: 400,
      color: '#374151'
    });

    const ctaBar = toolServer.createSection(contentSec, {
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 16 }
    });

    const ctaId = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#065F46',
      height: 64
    });
    toolServer.createText(ctaId, copy.ctaText, {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: 700
    });

    toolServer.createText(ctaBar, 'EARTH FIRST', {
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 2,
      color: '#9CA3AF'
    });

    let generatedDoc = toolServer.getDocument();

    // 3. Test Brand Kit Application
    console.log('\n3️⃣ Testing Brand Kit Engine...');
    generatedDoc = BrandKitService.applyBrandKitToDoc(generatedDoc, 'forest_eco');
    console.log(`   ✓ Applied Brand Kit: "Verdant Eco Luxury" (Primary: ${generatedDoc.variables.colors.primary})`);

    // 4. Test Playwright High-Resolution Rendering
    console.log('\n4️⃣ Testing Playwright 2x Retina Export...');
    const renderPath = path.join(outputDir, 'phase1_eco_bottle_2x.png');
    const renderResult = await renderer.renderToPng(generatedDoc, renderPath, { scale: 2 });
    console.log(`   ✓ Rendered 2x Retina PNG: ${renderPath} (${renderResult.durationMs}ms)`);

    // 5. Test Critic Engine
    console.log('\n5️⃣ Testing Adversarial Critic Rubric...');
    const rubric = await CriticEngine.evaluate(generatedDoc);
    console.log(`   ✓ Critic Score: ${rubric.overallScore}/100 [Passed: ${rubric.passed}]`);
    console.log(`   ✓ Contrast: ${rubric.dimensions.contrast}% | Alignment: ${rubric.dimensions.alignmentSpacing}%`);

    // 6. Test Feedback Scoping Engine
    console.log('\n6️⃣ Testing Scoped Natural Language Feedback...');
    const feedback = 'Make it feel more minimal and change CTA color to amber gold';
    const feedbackIntent = FeedbackEngine.processFeedback(feedback, toolServer);
    console.log(`   ✓ Classified Intent: "${feedbackIntent.intentClass}" (Confidence: ${feedbackIntent.confidence})`);
    console.log(`   ✓ Applied Tool Calls: ${feedbackIntent.toolCalls.length}`);
    for (const tc of feedbackIntent.toolCalls) {
      console.log(`     - ${tc.description}`);
    }

    const revisedPath = path.join(outputDir, 'phase1_eco_bottle_revised.png');
    const revisedDoc = toolServer.getDocument();
    await renderer.renderToPng(revisedDoc, revisedPath, { scale: 1 });
    console.log(`   ✓ Rendered Revised PNG: ${revisedPath}`);

    console.log('\n================================================================');
    console.log('  PHASE 1 INTEGRATION TEST COMPLETED SUCCESSFULLY!              ');
    console.log('================================================================\n');
  } finally {
    await renderer.close();
  }
}

testPhase1().catch(err => {
  console.error('Phase 1 test failed:', err);
  process.exit(1);
});
