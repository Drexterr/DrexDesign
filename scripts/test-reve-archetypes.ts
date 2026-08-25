import { ArchetypeEngine } from '../packages/server/src/archetype-engine.js';
import { ArchetypeClassifier, ARCHETYPES } from '../packages/orchestrator/src/archetype-classifier.js';
import { CopywriterAgent } from '../packages/orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../packages/orchestrator/src/image-director-agent.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testReveArchetypes() {
  console.log('================================================================');
  console.log('  TESTING REVE-STYLE DYNAMIC GENERATIVE ARCHETYPES              ');
  console.log('================================================================\n');

  const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
  const artifactsDir = 'C:\\Users\\bharat.jain\\.gemini\\antigravity\\brain\\676741e6-e184-423d-a100-6c8d1df19d58';

  const testPrompts = [
    {
      archetype: 'kinetic_streetwear_drop' as const,
      brief: 'Create a high-energy limited edition streetwear sneaker drop ad. Bold typography, volt yellow accents. CTA: Get Early Access.',
      label: '01_streetwear_drop'
    },
    {
      archetype: 'organic_botanical_arch' as const,
      brief: 'Create a botanical skincare serum ad with organic chamomile and jade caustics. Calm, earthy wellness. CTA: Explore Ritual.',
      label: '02_botanical_skincare'
    },
    {
      archetype: 'cyber_brutalist_tech' as const,
      brief: 'Create a cyber neo-brutalist hardware ad for high-tech matte black audiophile headphones. Technical coordinates. CTA: Order Hardware.',
      label: '03_cyber_headphones'
    },
    {
      archetype: 'magazine_editorial' as const,
      brief: 'Create a luxury haute editorial magazine ad for our artisan titanium water bottle. Paris fashion aesthetic. CTA: Discover Edition.',
      label: '04_haute_magazine'
    },
    {
      archetype: 'glassmorphism_glow' as const,
      brief: 'Create a luminous glassmorphism ad for next-generation AI creative studio platform. Purple ambient glow. CTA: Launch Studio.',
      label: '05_glassmorphism_ai'
    },
    {
      archetype: 'swiss_split_grid' as const,
      brief: 'Create an architectural Swiss grid ad for single-origin artisanal craft coffee. Clean structure. CTA: Reserve Roast.',
      label: '06_swiss_coffee'
    }
  ];

  const renderer = new PlaywrightRenderer();
  await renderer.init();

  try {
    for (const item of testPrompts) {
      console.log(`🎨 Generating Archetype: [${ARCHETYPES[item.archetype].name}]`);
      console.log(`   Prompt: "${item.brief}"`);

      // 1. Classifier test
      const classified = ArchetypeClassifier.classifyBrief(item.brief);
      console.log(`   ✓ Classifier matched: ${classified}`);

      // 2. Generate Copy & Image
      const copy = await CopywriterAgent.generateCopy(item.brief);
      const heroImage = await ImageDirectorAgent.selectAndScoreImage(item.brief, { visualMetaphor: '', avoidList: [] });

      // 3. Build dynamic layout document
      const doc = ArchetypeEngine.buildDocumentForArchetype(
        item.archetype,
        {
          headline: copy.headline,
          subhead: copy.subhead,
          ctaText: copy.ctaText,
          brandTagline: copy.brandTagline,
          heroImageUrl: heroImage.url
        }
      );

      // 4. Render to PNG
      const fileName = `reve_${item.label}.png`;
      const filePath = path.join(rendersDir, fileName);
      await renderer.renderToPng(doc, filePath, { scale: 1 });

      const artifactPath = path.join(artifactsDir, fileName);
      fs.copyFileSync(filePath, artifactPath);

      console.log(`   ✓ Rendered: ${filePath}\n`);
    }

    console.log('================================================================');
    console.log('  ALL 6 REVE GENERATIVE ARCHETYPES RENDERED SUCCESSFULLY!       ');
    console.log('================================================================\n');
  } finally {
    await renderer.close();
  }
}

testReveArchetypes().catch(err => {
  console.error(err);
  process.exit(1);
});
