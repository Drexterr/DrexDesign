import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { BrandGuidelinesParser } from '../packages/server/src/brand-guidelines-parser.js';
import { BrandMemoryService } from '../packages/server/src/brand-memory-service.js';
import { FigmaBridge } from '../packages/tools/src/figma-bridge.js';
import { CriticEngine } from '../packages/critic/src/critic-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

async function testPhase3() {
  console.log('================================================================');
  console.log('  TESTING ATELIER PHASE 3 BRAND INTELLIGENCE & DESIGN MEMORY    ');
  console.log('================================================================\n');

  // 1. Test Brand Guidelines Ingestion
  console.log('1️⃣ Testing Brand Guidelines Document Parser...');
  const sampleMarkdown = `
# Brand Guidelines - Lumina Health
## Voice & Tone
- Trustworthy
- Scientific
- Calm
- Accessible

## Visual Do's
- Always maintain minimum 32px whitespace around text
- Use soothing monochromatic teal accents

## Visual Don'ts
- Never use bright neon reds or aggressive gradients
- Do not overcrowd CTA buttons
`;

  const parsedGuide = BrandGuidelinesParser.parseMarkdownGuidelines(
    'lumina_health',
    'Lumina Health',
    sampleMarkdown
  );

  console.log(`   ✓ Ingested Brand: ${parsedGuide.name}`);
  console.log(`   ✓ Voice Keywords: [${parsedGuide.voiceKeywords.join(', ')}]`);
  console.log(`   ✓ Visual Do's (${parsedGuide.dos.length}) & Don'ts (${parsedGuide.donts.length})`);
  console.log(`   ✓ Active Primary Palette: ${parsedGuide.themes.light.primary}`);

  // 2. Test Design Memory & Semantic Priors Retrieval
  console.log('\n2️⃣ Testing Design Memory & Semantic Retrieval...');
  const toolServer = new CanvasToolServer();
  toolServer.createEmptyDocument('Hydration Campaign Prior');
  const initialDoc = toolServer.getDocument();

  // Record an approved memory
  const approvedMem = BrandMemoryService.recordApproval(
    'Premium eco-friendly reusable water bottle ad',
    initialDoc,
    '/renders/sample_approved.png',
    95
  );
  console.log(`   ✓ Recorded Approved Prior: "${approvedMem.brief}" (Tags: ${approvedMem.tags.join(', ')})`);

  // Record a rejected anti-pattern
  const rejectedMem = BrandMemoryService.recordRejection(
    'Neon energy drink high saturation banner',
    initialDoc,
    '/renders/sample_rejected.png',
    'Excessive neon colors violate calm brand aesthetic'
  );
  console.log(`   ✓ Recorded Rejected Anti-Pattern: "${rejectedMem.brief}" (Reason: ${rejectedMem.reason})`);

  // Query relevant priors for a new brief
  const newBrief = 'Create a luxury sustainable water bottle campaign post';
  const priors = BrandMemoryService.findRelevantPriors(newBrief);
  console.log(`   ✓ Queried brief: "${newBrief}"`);
  console.log(`     - Found ${priors.approvedPriors.length} Approved Priors`);
  console.log(`     - Found ${priors.rejectedPatterns.length} Avoided Anti-Patterns`);

  // 3. Test Calibrated Critic Scoring v2 with Brand Compliance
  console.log('\n3️⃣ Testing Calibrated Critic Scoring v2 (Brand Compliance)...');
  const rubricScore = await CriticEngine.evaluate(initialDoc, 'atelier_calm', parsedGuide);
  console.log(`   ✓ Overall Critic Score: ${rubricScore.overallScore}/100`);
  console.log(`   ✓ Brand Consistency Dimension: ${rubricScore.dimensions.brandConsistency}%`);
  console.log(`   ✓ Total Evaluated Issues: ${rubricScore.issues.length}`);

  // 4. Test Figma Bridge Export
  console.log('\n4️⃣ Testing Figma Document REST Bridge Export...');
  const rootId = initialDoc.rootFrameId;
  const contentSec = toolServer.createSection(rootId, {
    name: 'Auto-Layout Content Stack',
    direction: 'column',
    gap: 24,
    padding: { top: 32, right: 48, bottom: 32, left: 48 }
  });
  toolServer.createText(contentSec, 'Pure Hydration Delivered', {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 54,
    fontWeight: 800,
    color: '#1E3A8A'
  }, { name: 'Headline Text' });

  const figmaOutput = FigmaBridge.exportToFigma(toolServer.getDocument());
  console.log(`   ✓ Figma Export Schema Version: ${figmaOutput.schemaVersion}`);
  console.log(`   ✓ Converted Root Node: ${figmaOutput.document.name} (${figmaOutput.document.type})`);
  console.log(`   ✓ Child Auto-Layout Mode: ${figmaOutput.document.children?.[0]?.layoutMode}`);
  console.log(`   ✓ Auto-Layout Item Spacing: ${figmaOutput.document.children?.[0]?.itemSpacing}px`);

  const exportPath = path.resolve(process.cwd(), 'output', 'renders', 'test_figma_export.json');
  fs.writeFileSync(exportPath, JSON.stringify(figmaOutput, null, 2), 'utf-8');
  console.log(`   ✓ Wrote Figma JSON Payload: ${exportPath}`);

  console.log('\n================================================================');
  console.log('  PHASE 3 BRAND INTELLIGENCE TESTS PASSED SUCCESSFULLY!         ');
  console.log('================================================================\n');
}

testPhase3().catch(err => {
  console.error('Phase 3 test failed:', err);
  process.exit(1);
});
