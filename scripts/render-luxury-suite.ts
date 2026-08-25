import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { CopywriterAgent } from '../packages/orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../packages/orchestrator/src/image-director-agent.js';
import { BrandKitService } from '../packages/server/src/brand-kit-service.js';
import { CampaignEngine } from '../packages/server/src/campaign-engine.js';
import { BranchingEngine } from '../packages/server/src/branching-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function generateLuxurySuite() {
  console.log('================================================================');
  console.log('  GENERATING HAUTE LUXURY EDITORIAL DESIGNS                     ');
  console.log('================================================================\n');

  const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
  const artifactsDir = 'C:\\Users\\bharat.jain\\.gemini\\antigravity\\brain\\676741e6-e184-423d-a100-6c8d1df19d58';

  const renderer = new PlaywrightRenderer();
  await renderer.init();

  try {
    const brief = 'Create a luxury haute editorial 4:5 Instagram ad for our artisan titanium reusable water bottle. Target: design-conscious high-net-worth professionals. Tone: quiet luxury, architectural, timeless. CTA: Discover Edition.';

    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Haute Campaign - Pure Hydration');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    // 1. Inset Luxury Container
    const mainWrapperId = toolServer.createSection(rootId, {
      name: 'Haute Inset Container',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    // 2. Top Kicker
    const topBarId = toolServer.createSection(mainWrapperId, {
      name: 'Top Kicker Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 4, right: 12, bottom: 4, left: 12 }
    });

    toolServer.createText(
      topBarId,
      '✦  HAUTE ÉDITION  •  ATELIER',
      {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: 4,
        color: '#D4AF37',
        textTransform: 'uppercase'
      },
      { name: 'Kicker Badge Text' }
    );

    toolServer.createText(
      topBarId,
      'COLLECTION 2026',
      {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 2,
        color: '#94A3B8',
        textTransform: 'uppercase'
      },
      { name: 'Collection Tag Text' }
    );

    // 3. Hero Image Card
    const heroSectionId = toolServer.createSection(mainWrapperId, {
      name: 'Hero Image Section',
      height: 640,
      width: '100%',
      borderRadius: 20,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSectionId, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1080&q=80', {
      name: 'Hero Image',
      fit: 'cover',
      height: 640,
      borderRadius: 20
    });

    // 4. Content Section
    const contentSectionId = toolServer.createSection(mainWrapperId, {
      name: 'Content Section',
      direction: 'column',
      gap: 20,
      padding: { top: 20, right: 28, bottom: 8, left: 28 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroupId = toolServer.createSection(contentSectionId, {
      name: 'Headline Group',
      direction: 'column',
      gap: 12,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createText(
      textGroupId,
      'Hydration, elevated and timeless.',
      {
        fontFamily: 'Playfair Display',
        fontSize: 58,
        fontWeight: 700,
        lineHeight: 1.08,
        letterSpacing: -1.2,
        color: '#09090B'
      },
      { name: 'Headline Text' }
    );

    toolServer.createText(
      textGroupId,
      'Sculpted from aerospace-grade recycled titanium. Designed for a lifetime of mindful movement.',
      {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 22,
        fontWeight: 400,
        lineHeight: 1.45,
        color: '#64748B'
      },
      { name: 'Subhead Text' }
    );

    // 5. Sleek Luxury CTA
    const ctaBarId = toolServer.createSection(contentSectionId, {
      name: 'CTA Bar Section',
      direction: 'row',
      gap: 24,
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 8, right: 0, bottom: 4, left: 0 }
    });

    const ctaShapeId = toolServer.createShape(ctaBarId, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(
      ctaShapeId,
      'Discover Edition  →',
      {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 17,
        fontWeight: 700,
        letterSpacing: 1.5,
        color: '#FFFFFF'
      },
      { name: 'CTA Label' }
    );

    toolServer.createText(
      ctaBarId,
      'PARIS  •  MILAN  •  NEW YORK',
      {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: 2.5,
        color: '#94A3B8',
        textTransform: 'uppercase'
      },
      { name: 'Brand Logo Text' }
    );

    let masterDoc = toolServer.getDocument();
    masterDoc = BrandKitService.applyBrandKitToDoc(masterDoc, 'atelier_calm');

    // Render Master
    const masterPath = path.join(rendersDir, 'luxury_master_v1.png');
    await renderer.renderToPng(masterDoc, masterPath, { scale: 1 });
    fs.copyFileSync(masterPath, path.join(artifactsDir, 'luxury_master_v1.png'));
    console.log(`✓ Rendered Luxury Master: ${masterPath}`);

    // Render 3 Alternatives
    const alternatives = BranchingEngine.generateAlternatives(masterDoc, 'atelier_calm');
    for (let i = 0; i < alternatives.length; i++) {
      const alt = alternatives[i];
      const altPath = path.join(rendersDir, `luxury_branch_${i + 1}.png`);
      await renderer.renderToPng(alt.document, altPath, { scale: 1 });
      fs.copyFileSync(altPath, path.join(artifactsDir, `luxury_branch_${i + 1}.png`));
      console.log(`✓ Rendered Luxury Branch [${alt.name}]: ${altPath}`);
    }

    // Render 4 Campaign Formats
    const formats = CampaignEngine.deriveAllFormats(masterDoc, 'atelier_calm');
    for (const f of formats) {
      const fPath = path.join(rendersDir, `luxury_format_${f.formatId}.png`);
      await renderer.renderToPng(f.document, fPath, { scale: 1 });
      fs.copyFileSync(fPath, path.join(artifactsDir, `luxury_format_${f.formatId}.png`));
      console.log(`✓ Rendered Luxury Format [${f.spec.name}]: ${fPath}`);
    }

    console.log('\n================================================================');
    console.log('  HAUTE LUXURY SUITE GENERATED SUCCESSFULLY!                    ');
    console.log('================================================================\n');
  } finally {
    await renderer.close();
  }
}

generateLuxurySuite().catch(err => {
  console.error(err);
  process.exit(1);
});
