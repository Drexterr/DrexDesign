import { ArchetypeClassifier } from '../packages/orchestrator/src/archetype-classifier.js';
import { CopywriterAgent } from '../packages/orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../packages/orchestrator/src/image-director-agent.js';
import { ArchetypeEngine } from '../packages/server/src/archetype-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testCustomUserPrompt() {
  console.log('================================================================');
  console.log('  TESTING FULLY CUSTOM USER PROMPT WITH DYNAMIC AI IMAGERY     ');
  console.log('================================================================\n');

  const customPrompt = 'Create a luxury ad for a matte black titanium mechanical chronograph watch with sapphire glass. Target: horology collectors. CTA: Reserve Timepiece.';
  console.log(`User Custom Prompt: "${customPrompt}"\n`);

  // 1. Copywriting extraction
  const copy = await CopywriterAgent.generateCopy(customPrompt);
  console.log('1️⃣ Dynamically Synthesized Copy:');
  console.log(`   Headline: "${copy.headline}"`);
  console.log(`   Subhead:  "${copy.subhead}"`);
  console.log(`   CTA:      "${copy.ctaText}"`);
  console.log(`   Brand:    "${copy.brandTagline}"\n`);

  // 2. Archetype classification
  const archetype = ArchetypeClassifier.classifyBrief(customPrompt);
  console.log(`2️⃣ Classified Archetype: [${archetype}]\n`);

  // 3. Dynamic Image synthesis
  console.log('3️⃣ Synthesizing custom AI photography...');
  const imageCandidate = await ImageDirectorAgent.selectAndScoreImage(
    customPrompt,
    { visualMetaphor: '', avoidList: [] }
  );
  console.log(`   ✓ Image URL: ${imageCandidate.url}`);
  console.log(`   ✓ Model: ${imageCandidate.model}`);
  console.log(`   ✓ Prompt: "${imageCandidate.prompt}"\n`);

  // 4. Build document
  const doc = ArchetypeEngine.buildDocumentForArchetype(
    archetype,
    {
      headline: copy.headline,
      subhead: copy.subhead,
      ctaText: copy.ctaText,
      brandTagline: copy.brandTagline || 'CHRONO',
      heroImageUrl: imageCandidate.url.startsWith('/')
        ? path.resolve(process.cwd(), 'output', imageCandidate.url.replace('/renders/', 'renders/'))
        : imageCandidate.url
    },
    'noir_luxury'
  );

  // 5. Render
  const renderer = new PlaywrightRenderer();
  await renderer.init();
  const outputPath = path.resolve(process.cwd(), 'output', 'renders', 'custom_watch_test.png');
  await renderer.renderToPng(doc, outputPath, { scale: 1 });
  await renderer.close();

  const artifactPath = path.join('C:\\Users\\bharat.jain\\.gemini\\antigravity\\brain\\676741e6-e184-423d-a100-6c8d1df19d58', 'custom_watch_test.png');
  fs.copyFileSync(outputPath, artifactPath);

  console.log(`4️⃣ Rendered Final Ad Asset: ${outputPath}`);
  console.log('\n================================================================');
  console.log('  CUSTOM USER PROMPT GENERATION TEST PASSED!                     ');
  console.log('================================================================\n');
}

testCustomUserPrompt().catch(err => {
  console.error(err);
  process.exit(1);
});
