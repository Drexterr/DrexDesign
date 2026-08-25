import { McpServer } from './mcp-server.js';
import { AgentRunner } from '../../orchestrator/src/agent-runner.js';
import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { validateSceneGraph } from '../../scene-graph/src/validator.js';

async function runMcpTests() {
  console.log('================================================================');
  console.log('  TESTING MCP PROTOCOL & CLAUDE AGENT RUNNER                   ');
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

  // 1. Verify MCP Tool Schema Definitions
  const toolDefs = McpServer.getToolDefinitions();
  assert(toolDefs.length >= 25, `1. McpServer exports ${toolDefs.length} standard tool schemas`);
  const textTool = toolDefs.find(t => t.name === 'create_text');
  assert(!!textTool && textTool.parameters.required?.includes('content'), '2. Tool schema contains validated required parameters');

  // 2. Test Atomic Tool Execution through McpServer
  const toolService = new DesignToolService();
  const initRes = await McpServer.executeTool(toolService, 'create_canvas', {
    name: 'MCP Test Post',
    width: 1080,
    height: 1350,
    background: '#FAF7F2'
  });
  assert(initRes.success && !!initRes.document, '3. McpServer.executeTool(create_canvas)');

  const rootId = initRes.document.rootFrameId;

  const textRes = await McpServer.executeTool(toolService, 'create_text', {
    parentId: rootId,
    content: 'Elevate Your Mind',
    fontSize: 56,
    fontWeight: '700',
    color: '#1E3A8A',
    x: 50,
    y: 80
  });
  assert(textRes.success && typeof textRes.data === 'string', '4. McpServer.executeTool(create_text)');
  const textId = textRes.data;

  const shapeRes = await McpServer.executeTool(toolService, 'create_shape', {
    parentId: rootId,
    kind: 'pill',
    x: 50,
    y: 1100,
    width: 260,
    height: 60,
    fill: '#0D9488'
  });
  assert(shapeRes.success && typeof shapeRes.data === 'string', '5. McpServer.executeTool(create_shape)');

  const moveRes = await McpServer.executeTool(toolService, 'move_layer', {
    layerId: textId,
    x: 72,
    y: 100
  });
  assert(moveRes.success && toolService.inspectLayer(textId).data?.x === 72, '6. McpServer.executeTool(move_layer)');

  const colorRes = await McpServer.executeTool(toolService, 'set_color', {
    layerId: textId,
    property: 'color',
    colorValue: '#4338CA'
  });
  assert(colorRes.success && (toolService.inspectLayer(textId).data as any)?.style.color === '#4338CA', '7. McpServer.executeTool(set_color)');

  // 3. Test Full Autonomous Claude Agent Session
  console.log('\n🤖 Testing AgentRunner autonomous session...');
  const brief = 'Create a premium ad for an AI journaling app. Calm, mindful style. CTA: Start Journaling.';
  const agentSession = await AgentRunner.runDesignSession(brief, 'atelier_calm');

  assert(agentSession.logs.length >= 5, `8. Agent generated ${agentSession.logs.length} structured action logs`);
  assert(!!agentSession.plan.strategy, '9. Creative Director generated plan strategy');

  const finalDoc = agentSession.toolService.getDocument();
  const validation = validateSceneGraph(finalDoc);
  assert(validation.valid, '10. Agent-generated document passes scene graph validation');

  const layerCount = Object.keys(finalDoc.nodes).length;
  assert(layerCount >= 5, `11. Final document has ${layerCount} distinct editable layers (not a flat image)`);

  console.log('\n================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED                 `);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runMcpTests().catch(err => {
  console.error(err);
  process.exit(1);
});
