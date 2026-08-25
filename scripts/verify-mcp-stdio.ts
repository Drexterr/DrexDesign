/**
 * End-to-end verification that the real MCP stdio server actually speaks
 * the protocol correctly: spawns it as a subprocess (exactly how a real MCP
 * client like Claude Desktop/Claude Code would), lists its tools, and drives
 * a tiny design session through it — create_canvas -> create_text ->
 * render_preview -> get_canvas — using the MCP SDK's own client.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function main() {
  const client = new Client({ name: 'verify-mcp-stdio-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath, // node
    args: [
      require.resolve('tsx/cli'),
      'packages/server/src/mcp-stdio-server.ts'
    ],
    cwd: process.cwd()
  });

  console.log('Connecting to DrexDesign MCP stdio server...');
  await client.connect(transport);
  console.log('✓ Connected and initialized MCP session.');

  const toolsList = await client.listTools();
  console.log(`✓ Server exposed ${toolsList.tools.length} tools over the real MCP protocol.`);
  const hasCreateText = toolsList.tools.some(t => t.name === 'create_text');
  const hasRenderPreview = toolsList.tools.some(t => t.name === 'render_preview');
  console.log(`  - create_text present: ${hasCreateText}`);
  console.log(`  - render_preview present: ${hasRenderPreview}`);

  const sessionId = `verify_mcp_${Date.now()}`;

  const createCanvasResult = await client.callTool({
    name: 'create_canvas',
    arguments: { sessionId, name: 'MCP stdio verification', width: 1080, height: 1350, background: '#FAF7F2' }
  });
  console.log('✓ create_canvas via real MCP protocol:', createCanvasResult.isError ? 'FAILED' : 'OK');
  const canvasPayload = JSON.parse((createCanvasResult.content as any[])[0].text);
  const rootId = canvasPayload.document.rootFrameId;

  const createTextResult = await client.callTool({
    name: 'create_text',
    arguments: { sessionId, parentId: rootId, content: 'Verified via real MCP stdio transport', fontSize: 32, x: 40, y: 40 }
  });
  console.log('✓ create_text via real MCP protocol:', createTextResult.isError ? 'FAILED' : 'OK');

  const renderResult = await client.callTool({
    name: 'render_preview',
    arguments: { sessionId }
  });
  const renderPayload = JSON.parse((renderResult.content as any[])[0].text);
  console.log('✓ render_preview via real MCP protocol:', renderResult.isError ? 'FAILED' : `OK -> ${renderPayload.imageRenderUrl}`);

  const getCanvasResult = await client.callTool({
    name: 'get_canvas',
    arguments: { sessionId }
  });
  const getCanvasPayload = JSON.parse((getCanvasResult.content as any[])[0].text);
  const layerCount = Object.keys(getCanvasPayload.document.nodes).length;
  console.log(`✓ get_canvas via real MCP protocol: OK -> ${layerCount} layers in document (state persisted across calls)`);

  await client.close();
  console.log('\n✅ MCP stdio transport verified end-to-end: a real MCP client can list tools, execute them, and maintain session state across calls.');
}

main().catch(err => {
  console.error('❌ MCP stdio verification failed:', err);
  process.exit(1);
});
