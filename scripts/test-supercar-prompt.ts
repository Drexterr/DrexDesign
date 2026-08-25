import { ArchetypeClassifier } from '../packages/orchestrator/src/archetype-classifier.js';
import { CopywriterAgent } from '../packages/orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../packages/orchestrator/src/image-director-agent.js';
import { ArchetypeEngine } from '../packages/server/src/archetype-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testSupercarPrompt() {
  const customPrompt = 'Futuristic electric supercar speeding through neon Tokyo rain. Next-generation carbon chassis. CTA: Pre-Order Cyber GT.';
  console.log(`Prompt: "${customPrompt}"`);

  const copy = await CopywriterAgent.generateCopy(customPrompt);
  const archetype = ArchetypeClassifier.classifyBrief(customPrompt);
  const imageCandidate = await ImageDirectorAgent.selectAndScoreImage(
    customPrompt,
    { visualMetaphor: '', avoidList: [] }
  );

  console.log('Copy:', copy);
  console.log('Image:', imageCandidate.url);
  console.log('Archetype:', archetype);

  const doc = ArchetypeEngine.buildDocumentForArchetype(
    archetype,
    {
      headline: copy.headline,
      subhead: copy.subhead,
      ctaText: copy.ctaText,
      brandTagline: 'CYBER GT',
      heroImageUrl: imageCandidate.url.startsWith('/')
        ? path.resolve(process.cwd(), 'output', imageCandidate.url.replace('/renders/', 'renders/'))
        : imageCandidate.url
    },
    'noir_luxury'
  );

  const renderer = new PlaywrightRenderer();
  await renderer.init();
  const outputPath = path.resolve(process.cwd(), 'output', 'renders', 'custom_supercar_test.png');
  await renderer.renderToPng(doc, outputPath, { scale: 1 });
  await renderer.close();

  const artifactPath = path.join('C:\\Users\\bharat.jain\\.gemini\\antigravity\\brain\\676741e6-e184-423d-a100-6c8d1df19d58', 'custom_supercar_test.png');
  fs.copyFileSync(outputPath, artifactPath);

  console.log(`✓ Rendered custom supercar ad: ${outputPath}`);
}

testSupercarPrompt().catch(err => {
  console.error(err);
  process.exit(1);
});
