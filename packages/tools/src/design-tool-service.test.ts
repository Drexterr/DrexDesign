import { DesignToolService } from './design-tool-service.js';
import { validateSceneGraph } from '../../scene-graph/src/validator.js';

function runTests() {
  console.log('================================================================');
  console.log('  RUNNING DESIGN TOOL SERVICE COMPREHENSIVE TEST SUITE          ');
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

  // 1. Test Canvas Creation
  const service = new DesignToolService();
  const canvasRes = service.getCanvas();
  assert(canvasRes.success && canvasRes.document.format.width === 1080, '1. Default canvas initialized correctly');

  const rootId = canvasRes.document.rootFrameId;

  // 2. Test Layer Creation (Text, Image, Shape, SVG, Section)
  const textRes = service.createText(rootId, 'Luxury Minimalist Watch', { fontSize: 48, fontWeight: 700 }, { x: 50, y: 100 });
  assert(textRes.success && typeof textRes.data === 'string', '2. Create Text Layer with absolute coordinates');
  const textId = textRes.data!;

  const imageRes = service.createImage(rootId, 'https://example.com/watch.jpg', { x: 50, y: 200, width: 400, height: 400 });
  assert(imageRes.success && typeof imageRes.data === 'string', '3. Create Image Layer');
  const imageId = imageRes.data!;

  const shapeRes = service.createShape(rootId, 'pill', { x: 50, y: 650, width: 200, height: 50, fill: '#0D9488' });
  assert(shapeRes.success && typeof shapeRes.data === 'string', '4. Create Shape (Pill) Layer');
  const shapeId = shapeRes.data!;

  const svgRes = service.createSvg(rootId, '<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>', { x: 50, y: 50, width: 32, height: 32 });
  assert(svgRes.success && typeof svgRes.data === 'string', '5. Create SVG Vector Layer');
  const svgId = svgRes.data!;

  const sectionRes = service.createSection(rootId, { direction: 'row', gap: 12 });
  assert(sectionRes.success && typeof sectionRes.data === 'string', '6. Create Section Auto-Layout Layer');

  // 3. Test Layer Updates & Transforms
  const moveRes = service.moveLayer(textId, 100, 150);
  const inspectText = service.inspectLayer(textId);
  assert(moveRes.success && inspectText.data?.x === 100 && inspectText.data?.y === 150, '7. Move Layer updates coordinates');

  const resizeRes = service.resizeLayer(imageId, 500, 500);
  const inspectImage = service.inspectLayer(imageId);
  assert(resizeRes.success && inspectImage.data?.width === 500, '8. Resize Layer updates dimensions');

  const rotateRes = service.rotateLayer(svgId, 45);
  const inspectSvg = service.inspectLayer(svgId);
  assert(rotateRes.success && inspectSvg.data?.rotation === 45, '9. Rotate Layer updates rotation');

  const opacityRes = service.setOpacity(shapeId, 0.8);
  const inspectShape = service.inspectLayer(shapeId);
  assert(opacityRes.success && inspectShape.data?.opacity === 0.8, '10. Set Opacity updates layer opacity');

  // 4. Test Text Content and Styling
  const updateTextRes = service.updateText(textId, { content: 'Updated Headline Title', style: { fontSize: 56, color: '#1E3A8A' } });
  const inspectUpdatedText = service.inspectLayer(textId);
  assert(updateTextRes.success && (inspectUpdatedText.data as any)?.content === 'Updated Headline Title', '11. Update Text content and typography');

  // 5. Test Alignment & Distribution
  const alignRes = service.alignLayers([textId, imageId, shapeId], 'left');
  assert(alignRes.success, '12. Align Layers to left edge');

  // 6. Test Grouping & Ungrouping
  const groupRes = service.groupLayers([textId, imageId], 'Watch Card Group');
  assert(groupRes.success && typeof groupRes.data === 'string', '13. Group Layers into GroupNode');
  const groupId = groupRes.data!;

  const ungroupRes = service.ungroupLayers(groupId);
  assert(ungroupRes.success, '14. Ungroup GroupNode restores layers to parent');

  // 7. Test Layer Reordering
  const reorderRes = service.reorderLayer(shapeId, 'bring_to_front');
  const docAfterReorder = service.getDocument();
  const rootChildren = (docAfterReorder.nodes[rootId] as any).children;
  assert(reorderRes.success && rootChildren[rootChildren.length - 1] === shapeId, '15. Reorder Layer (bring_to_front)');

  // 8. Test Layer Duplication
  const dupRes = service.duplicateLayer(shapeId);
  assert(dupRes.success && typeof dupRes.data === 'string' && dupRes.data !== shapeId, '16. Duplicate Layer clones object with unique ID');

  // 9. Test Layer Deletion
  const deleteRes = service.deleteLayer(dupRes.data!);
  assert(deleteRes.success && !service.getDocument().nodes[dupRes.data!], '17. Delete Layer removes node from scene graph');

  // 10. Test Brand Style Application
  const brandRes = service.applyBrandStyle({
    colors: { primary: '#4338CA', secondary: '#059669' }
  });
  assert(brandRes.success && service.getDocument().variables.colors.primary === '#4338CA', '18. Apply Brand Style updates variables');

  // 11. Test Undo / Redo Stack
  const verBeforeUndo = service.getDocument().version;
  const undoRes = service.undo();
  assert(undoRes.success && undoRes.document.variables.colors.primary !== '#4338CA', '19. Undo reverts to previous document state');

  const redoRes = service.redo();
  assert(redoRes.success && redoRes.document.variables.colors.primary === '#4338CA', '20. Redo re-applies undone mutation');

  // 12. Validate Entire Scene Graph
  const valResult = validateSceneGraph(service.getDocument());
  assert(valResult.valid, '21. Final Scene Graph passes strict validation with 0 errors');

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED                 `);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runTests();
