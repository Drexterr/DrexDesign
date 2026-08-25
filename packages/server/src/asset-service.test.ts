import { AssetGenerationService } from './asset-service.js';
import { AssetLibraryStore } from './asset-library-store.js';
import { McpServer } from './mcp-server.js';
import { DesignToolService } from '../../tools/src/design-tool-service.js';

async function runAssetTests() {
  console.log('================================================================');
  console.log('  TESTING ASSET GENERATION SERVICE & ASSET LIBRARY STORE        ');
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

  // 1. Test Asset Library Listing
  const allAssets = AssetLibraryStore.listAssets();
  assert(allAssets.length >= 6, `1. AssetLibraryStore initialized with ${allAssets.length} seed assets`);

  // 2. Test Asset Search
  const watchResults = AssetLibraryStore.searchAssets('watch');
  assert(watchResults.length > 0 && watchResults[0].tags.includes('watch'), '2. Asset search returns matching watch assets');

  const vectorResults = AssetLibraryStore.searchAssets('badge', 'badge');
  assert(vectorResults.length > 0 && vectorResults[0].type === 'badge', '3. Asset type filtering returns matching badge vectors');

  // 3. Test Vector Asset Generation
  const badgeAsset = AssetGenerationService.generateVectorAsset('badge', 'TOP RATED 2026', { fill: '#D4AF37' });
  assert(badgeAsset.type === 'badge' && badgeAsset.url.startsWith('data:image/svg'), '4. Generate Vector Badge Asset');

  AssetLibraryStore.saveAsset(badgeAsset);
  const retrievedBadge = AssetLibraryStore.getAsset(badgeAsset.id);
  assert(!!retrievedBadge && retrievedBadge.id === badgeAsset.id, '5. Asset persistence in AssetLibraryStore');

  // 4. Test MCP Asset Tools (search_assets & place_asset)
  const toolService = new DesignToolService();
  const initRes = await McpServer.executeTool(toolService, 'create_canvas', { width: 1080, height: 1350 });
  const rootId = initRes.document.rootFrameId;

  const mcpSearch = await McpServer.executeTool(toolService, 'search_assets', { query: 'watch' });
  assert(mcpSearch.success && mcpSearch.data.length > 0, '6. MCP search_assets returns catalog results');

  const targetAssetId = mcpSearch.data[0].id;
  const mcpPlace = await McpServer.executeTool(toolService, 'place_asset', {
    assetId: targetAssetId,
    parentId: rootId,
    x: 72,
    y: 120,
    width: 936,
    height: 600
  });
  assert(mcpPlace.success && typeof mcpPlace.data === 'string', '7. MCP place_asset creates editable layer on canvas');

  const placedLayer = toolService.inspectLayer(mcpPlace.data).data as any;
  assert(placedLayer.type === 'image' && placedLayer.x === 72 && placedLayer.y === 120, '8. Placed asset preserves coordinate geometry');

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED                 `);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runAssetTests().catch(err => {
  console.error(err);
  process.exit(1);
});
