import test from 'node:test';
import assert from 'node:assert';
import { CanvasToolServer } from './canvas-tools.js';
import { getContrastRatio, parseHex } from './color-utils.js';
import { validateSceneGraph } from '../../scene-graph/src/validator.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';

test('Color utils calculates WCAG contrast accurately', () => {
  const whiteOnBlack = getContrastRatio('#FFFFFF', '#000000');
  assert.strictEqual(whiteOnBlack, 21);

  const whiteOnWhite = getContrastRatio('#FFFFFF', '#FFFFFF');
  assert.strictEqual(whiteOnWhite, 1);

  // Deep blue (#1E3A8A) vs White (#FFFFFF)
  const contrast = getContrastRatio('#FFFFFF', '#1E3A8A');
  assert.ok(contrast >= 7.0, `Expected contrast >= 7.0, got ${contrast}`);
});

test('CanvasToolServer creates valid scene graph', () => {
  const toolServer = new CanvasToolServer();
  toolServer.createEmptyDocument('Test Post');
  const doc = toolServer.getDocument();

  const validation = validateSceneGraph(doc);
  assert.strictEqual(validation.valid, true, `Validation failed: ${validation.errors.join(', ')}`);
  assert.strictEqual(doc.format.width, 1080);
  assert.strictEqual(doc.format.height, 1350);
});

test('CriticEngine detects low contrast and evaluates rubric', async () => {
  const toolServer = new CanvasToolServer();
  toolServer.createEmptyDocument('Test Post');
  const doc = toolServer.getDocument();
  const rootId = doc.rootFrameId;

  const sectionId = toolServer.createSection(rootId, { name: 'CTA Section' });
  const shapeId = toolServer.createShape(sectionId, 'pill', {
    name: 'CTA Button',
    fill: '#E0E7FF' // very light blue
  });
  toolServer.createText(shapeId, 'Click Me', {
    color: '#FFFFFF' // white text on light blue = low contrast
  });

  const updatedDoc = toolServer.getDocument();
  const rubric = await CriticEngine.evaluate(updatedDoc);

  assert.ok(rubric.issues.length > 0, 'Critic should detect contrast defect');
  const contrastIssue = rubric.issues.find(i => i.category === 'contrast');
  assert.ok(contrastIssue, 'Expected contrast category issue');
});
