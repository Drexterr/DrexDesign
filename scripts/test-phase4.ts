import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { CampaignEngine } from '../packages/server/src/campaign-engine.js';
import { CriticEngine } from '../packages/critic/src/critic-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testPhase4() {
  console.log('================================================================');
  console.log('  TESTING ATELIER PHASE 4 MULTI-FORMAT CAMPAIGN DERIVATION     ');
  console.log('================================================================\n');

  const outputDir = path.resolve(process.cwd(), 'output', 'renders');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const renderer = new PlaywrightRenderer();
  await renderer.init();

  try {
    // 1. Build Master 4:5 Document
    console.log('1️⃣ Creating Master Campaign Document (4:5 Instagram Feed)...');
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Campaign Master - Eco Bottle');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const heroSecId = toolServer.createSection(rootId, {
      name: 'Hero Section',
      height: 720,
      width: '100%',
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSecId, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1080&q=80', {
      name: 'Hero Image',
      fit: 'cover',
      height: 720
    });

    const contentSecId = toolServer.createSection(rootId, {
      name: 'Content Section',
      direction: 'column',
      gap: 24,
      padding: { top: 32, right: 64, bottom: 48, left: 64 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSecId, {
      name: 'Headline Group',
      direction: 'column',
      gap: 16
    });

    toolServer.createText(textGroup, 'Hydration, elevated and pure.', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 54,
      fontWeight: 800,
      color: '#111827'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, 'Crafted from surgical-grade recycled steel.', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 24,
      fontWeight: 400,
      color: '#4B5563'
    }, { name: 'Subhead Text' });

    const ctaShape = toolServer.createShape(contentSecId, 'pill', {
      name: 'CTA Button',
      fill: '#1E3A8A',
      height: 68,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, 'Shop Sustainable', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 700,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    const masterDoc = toolServer.getDocument();
    console.log('   ✓ Master Document created successfully.');

    // 2. Derive 4 Multi-Channel Platform Formats (Re-Layout Not Resize)
    console.log('\n2️⃣ Deriving 4 Multi-Channel Campaign Formats (Re-Layout, Not Resize)...');
    const derivedFormats = CampaignEngine.deriveAllFormats(masterDoc, 'atelier_calm');
    console.log(`   ✓ Derived ${derivedFormats.length} Channel Formats:`);

    for (let i = 0; i < derivedFormats.length; i++) {
      const f = derivedFormats[i];
      const renderPath = path.join(outputDir, `phase4_${f.formatId}.png`);
      const renderRes = await renderer.renderToPng(f.document, renderPath, { scale: 1 });
      const rubric = await CriticEngine.evaluate(f.document, 'atelier_calm');

      console.log(`     - [${f.spec.name}]`);
      console.log(`       Resolution: ${f.spec.width}×${f.spec.height} (${f.spec.aspectRatio})`);
      console.log(`       Archetype: ${f.spec.layoutArchetype}`);
      console.log(`       Critic Score: ${rubric.overallScore}/100 | Render: ${renderRes.durationMs}ms`);
      console.log(`       Saved: ${renderPath}`);
    }

    console.log('\n================================================================');
    console.log('  PHASE 4 MULTI-FORMAT CAMPAIGN TESTS PASSED SUCCESSFULLY!      ');
    console.log('================================================================\n');
  } finally {
    await renderer.close();
  }
}

testPhase4().catch(err => {
  console.error('Phase 4 test failed:', err);
  process.exit(1);
});
