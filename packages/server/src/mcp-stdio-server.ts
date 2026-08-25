/**
 * Real MCP stdio transport for DrexDesign.
 *
 * This is the actual Model Context Protocol server — a stdio/JSON-RPC
 * process any MCP-capable client (Claude Desktop, Claude Code, or any other
 * MCP client) can launch and talk to directly, as opposed to the
 * `/api/mcp/*` HTTP endpoints in server.ts, which are a same-shaped but
 * separate transport for browser/HTTP callers. Both sit on top of the exact
 * same DesignToolService + McpServer.executeTool dispatcher and the exact
 * same SQLite-backed DocumentDatabase, so a session created via one
 * transport is visible from the other — there is one tool layer here, not
 * two competing implementations.
 *
 * Run standalone: `npm run mcp`
 * Point an MCP client at it as a stdio server with that command.
 */
import { McpServer as SdkMcpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z, ZodRawShape } from 'zod';
import { MCP_DESIGN_TOOLS, McpToolDefinition } from '../../tools/src/mcp-schema.js';
import { McpServer as DesignMcpDispatcher, READ_ONLY_TOOLS } from './mcp-server.js';
import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { DocumentDatabase } from './db.js';

const DEFAULT_SESSION_ID = 'mcp-stdio-default';

/** Converts one of our JSON-Schema-shaped property defs into a Zod schema. */
function jsonSchemaPropToZod(prop: any): z.ZodTypeAny {
  let schema: z.ZodTypeAny;
  switch (prop.type) {
    case 'string':
      schema = prop.enum ? z.enum(prop.enum as [string, ...string[]]) : z.string();
      break;
    case 'number':
      schema = z.number();
      break;
    case 'boolean':
      schema = z.boolean();
      break;
    case 'array':
      schema = z.array(prop.items ? jsonSchemaPropToZod(prop.items) : z.any());
      break;
    case 'object':
      schema = z.record(z.string(), z.any());
      break;
    default:
      schema = z.any();
  }
  if (prop.description) schema = schema.describe(prop.description);
  return schema;
}

/** Converts one of our McpToolDefinition parameter schemas into a Zod raw shape for registerTool(). */
function toZodShape(def: McpToolDefinition): ZodRawShape {
  const shape: Record<string, z.ZodTypeAny> = {};
  const required = new Set(def.parameters.required || []);

  for (const [key, prop] of Object.entries(def.parameters.properties || {})) {
    const zodType = jsonSchemaPropToZod(prop);
    shape[key] = required.has(key) ? zodType : zodType.optional();
  }

  // Every tool also accepts an optional sessionId so a client can maintain
  // multiple concurrent design sessions over one MCP connection. Falls back
  // to a fixed default session if omitted, which is enough for a single
  // interactive agent driving one design at a time.
  shape.sessionId = z.string().optional().describe(
    'Which design session to operate on. Omit to use a single default session for this connection.'
  );

  return shape as ZodRawShape;
}

async function resolveToolService(sessionId: string): Promise<DesignToolService> {
  const existingDoc = DocumentDatabase.getDocument(sessionId);
  if (existingDoc) {
    return new DesignToolService(existingDoc);
  }
  // First use of this session: start a fresh default canvas and persist it,
  // exactly like the HTTP /api/generate flow does when starting a session.
  const service = new DesignToolService();
  DocumentDatabase.createSession(sessionId, '(started via MCP)', service.getDocument());
  return service;
}

async function main() {
  const server = new SdkMcpServer({ name: 'drexdesign', version: '1.0.0' });

  for (const toolDef of MCP_DESIGN_TOOLS) {
    server.registerTool(
      toolDef.name,
      {
        description: toolDef.description,
        inputSchema: toZodShape(toolDef)
      },
      async (args: Record<string, any>) => {
        const sessionId = args.sessionId || DEFAULT_SESSION_ID;
        const { sessionId: _omit, ...toolArgs } = args;

        try {
          const toolService = await resolveToolService(sessionId);
          const result = await DesignMcpDispatcher.executeTool(toolService, toolDef.name, toolArgs);

          if (!result.success) {
            return {
              isError: true,
              content: [{ type: 'text' as const, text: `Tool "${toolDef.name}" failed: ${result.error}` }]
            };
          }

          // Persist unless this was a read-only call — see McpServer.READ_ONLY_TOOLS.
          if (!READ_ONLY_TOOLS.has(toolDef.name) && result.document) {
            DocumentDatabase.saveVersion(sessionId, result.document, `MCP tool: ${toolDef.name}`, 'ai');
          }

          const summary = {
            sessionId,
            data: result.data,
            imageRenderUrl: (result as any).imageRenderUrl,
            version: result.version,
            document: result.document
          };

          return {
            content: [{ type: 'text' as const, text: JSON.stringify(summary, null, 2) }]
          };
        } catch (err: any) {
          return {
            isError: true,
            content: [{ type: 'text' as const, text: `Tool "${toolDef.name}" threw: ${err.message}` }]
          };
        }
      }
    );
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[DrexDesign MCP] ${MCP_DESIGN_TOOLS.length} tools registered, listening on stdio.`);
}

main().catch((err) => {
  console.error('[DrexDesign MCP] Fatal startup error:', err);
  process.exit(1);
});
