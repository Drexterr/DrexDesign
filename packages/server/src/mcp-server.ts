import * as path from 'path';
import * as fs from 'fs';
import { MCP_DESIGN_TOOLS, McpToolDefinition } from '../../tools/src/mcp-schema.js';
import { DesignToolService, ToolResult } from '../../tools/src/design-tool-service.js';
import { DocumentDatabase } from './db.js';
import { AssetLibraryStore } from './asset-library-store.js';
import { AssetGenerationService } from './asset-service.js';
import { PlaywrightRenderer, DEFAULT_PREVIEW_SCALE } from '../../renderer/src/playwright-renderer.js';
import { ProductionExportEngine } from './export-engine.js';
import { BrandGuidelinesParser } from './brand-guidelines-parser.js';
import { getLLMProvider } from '../../orchestrator/src/llm-provider.js';
import { assessImageOpportunityHeuristically } from '../../critic/src/image-opportunity.js';

export interface McpExecutionResult {
  success: boolean;
  toolName: string;
  data?: any;
  error?: string;
  document?: any;
  version?: number;
  imageRenderUrl?: string;
}

const previewRenderer = new PlaywrightRenderer();

/** Tools that never mutate the document — callers (server.ts's
 *  /api/mcp/execute, mcp-stdio-server.ts) should skip creating a new version
 *  entry for these. Defined once here so the read-only list can't drift
 *  between the two transports the way it did before this constant existed. */
export const READ_ONLY_TOOLS = new Set(['render_preview', 'export_design', 'assess_image_opportunity']);

export class McpServer {
  public static getToolDefinitions(): McpToolDefinition[] {
    return MCP_DESIGN_TOOLS;
  }

  public static async executeTool(
    toolService: DesignToolService,
    toolName: string,
    args: Record<string, any>
  ): Promise<McpExecutionResult> {
    try {
      let res: ToolResult;

      if (toolName === 'render_preview') {
        const doc = toolService.getDocument();
        const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
        if (!fs.existsSync(rendersDir)) fs.mkdirSync(rendersDir, { recursive: true });
        const fileName = `preview_${doc.id}_v${doc.version}.png`;
        await previewRenderer.renderToPng(doc, path.join(rendersDir, fileName), { scale: args?.scale || DEFAULT_PREVIEW_SCALE });
        return { success: true, toolName, document: doc, version: doc.version, imageRenderUrl: `/renders/${fileName}` };
      }

      if (toolName === 'assess_image_opportunity') {
        const doc = toolService.getDocument();
        const heuristic = assessImageOpportunityHeuristically(doc);
        const provider = getLLMProvider();

        if (!provider) {
          return { success: true, toolName, data: { ...heuristic }, document: doc, version: doc.version };
        }

        try {
          const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
          if (!fs.existsSync(rendersDir)) fs.mkdirSync(rendersDir, { recursive: true });
          const fileName = `opportunity_${doc.id}_v${doc.version}.png`;
          const filePath = path.join(rendersDir, fileName);
          await previewRenderer.renderToPng(doc, filePath, { scale: DEFAULT_PREVIEW_SCALE });
          const imageBuffer = fs.readFileSync(filePath);

          const judgment = await provider.assessImageOpportunity(imageBuffer.toString('base64'), { briefText: args?.briefText || doc.metadata.briefText });
          return {
            success: true,
            toolName,
            data: { ...judgment, source: 'llm' },
            document: doc,
            version: doc.version,
            imageRenderUrl: `/renders/${fileName}`
          };
        } catch (err: any) {
          console.warn(`[McpServer] assess_image_opportunity vision call via "${provider.name}" failed (${err.message}) — falling back to the heuristic.`);
          return { success: true, toolName, data: { ...heuristic }, document: doc, version: doc.version };
        }
      }

      if (toolName === 'export_design') {
        const doc = toolService.getDocument();
        const format = args?.format || 'png_2x';
        let exportResult;
        switch (format) {
          case 'json': exportResult = ProductionExportEngine.exportJson(doc); break;
          case 'figma': exportResult = ProductionExportEngine.exportFigma(doc); break;
          case 'html': exportResult = ProductionExportEngine.exportHtml(doc); break;
          case 'png_3x': exportResult = await ProductionExportEngine.exportHighResPng(doc, 3); break;
          case 'png_2x': default: exportResult = await ProductionExportEngine.exportHighResPng(doc, 2); break;
        }
        return { success: true, toolName, data: exportResult, document: doc, version: doc.version };
      }

      switch (toolName) {
        case 'create_canvas':
          const doc = toolService.createDefaultCanvas(args.name, args.width, args.height, args.background);
          return { success: true, toolName, data: doc.id, document: doc, version: doc.version };

        case 'get_canvas':
          res = toolService.getCanvas();
          break;

        case 'inspect_layer':
          res = toolService.inspectLayer(args.layerId);
          break;

        case 'set_canvas_dimensions':
          res = toolService.setCanvasDimensions(args.width, args.height);
          break;

        case 'set_canvas_background':
          res = toolService.setCanvasBackground(args.background);
          break;

        case 'create_text':
          res = toolService.createText(
            args.parentId,
            args.content,
            {
              fontFamily: args.fontFamily,
              fontSize: args.fontSize,
              fontWeight: args.fontWeight,
              color: args.color,
              lineHeight: args.lineHeight,
              letterSpacing: args.letterSpacing,
              textAlign: args.textAlign,
              textTransform: args.textTransform
            },
            {
              x: args.x,
              y: args.y,
              width: args.width,
              height: args.height,
              maxWidth: args.maxWidth,
              name: args.name,
              rotation: args.rotation,
              opacity: args.opacity
            }
          );
          break;

        case 'update_text':
          res = toolService.updateText(args.layerId, {
            content: args.content,
            maxWidth: args.maxWidth,
            style: {
              fontSize: args.fontSize,
              color: args.color,
              fontFamily: args.fontFamily,
              fontWeight: args.fontWeight,
              lineHeight: args.lineHeight,
              textAlign: args.textAlign
            }
          });
          break;

        case 'create_image':
          res = toolService.createImage(args.parentId, args.sourceUrl, {
            x: args.x,
            y: args.y,
            width: args.width,
            height: args.height,
            fit: args.fit,
            borderRadius: args.borderRadius,
            name: args.name
          });
          break;

        case 'create_shape':
          res = toolService.createShape(args.parentId, args.kind, {
            x: args.x,
            y: args.y,
            width: args.width,
            height: args.height,
            fill: args.fill,
            stroke: args.strokeColor ? { color: args.strokeColor, width: args.strokeWidth || 1 } : undefined,
            borderRadius: args.borderRadius,
            name: args.name
          });
          break;

        case 'create_svg':
          res = toolService.createSvg(args.parentId, args.svgContent, {
            viewBox: args.viewBox,
            x: args.x,
            y: args.y,
            width: args.width,
            height: args.height,
            fill: args.fill,
            name: args.name
          });
          break;

        case 'move_layer':
          res = toolService.moveLayer(args.layerId, args.x, args.y);
          break;

        case 'resize_layer':
          res = toolService.resizeLayer(args.layerId, args.width, args.height);
          break;

        case 'rotate_layer':
          res = toolService.rotateLayer(args.layerId, args.rotation);
          break;

        case 'set_opacity':
          res = toolService.setOpacity(args.layerId, args.opacity);
          break;

        case 'set_visibility':
          res = toolService.setVisibility(args.layerId, args.visible);
          break;

        case 'set_locked':
          res = toolService.setLocked(args.layerId, args.locked);
          break;

        case 'reorder_layer':
          res = toolService.reorderLayer(args.layerId, args.action, args.targetIndex);
          break;

        case 'group_layers':
          res = toolService.groupLayers(args.layerIds, args.groupName);
          break;

        case 'ungroup_layers':
          res = toolService.ungroupLayers(args.groupId);
          break;

        case 'align_layers':
          res = toolService.alignLayers(args.layerIds, args.alignment);
          break;

        case 'distribute_layers':
          res = toolService.distributeLayers(args.layerIds, args.axis);
          break;

        case 'set_color':
          res = toolService.setColor(args.layerId, args.property, args.colorValue);
          break;

        case 'set_spacing':
          res = toolService.setSpacing(args.sectionId ?? args.layerId, args.gap);
          break;

        case 'set_padding':
          res = toolService.setPadding(args.nodeId ?? args.layerId, args.padding);
          break;

        case 'apply_brand_style': {
          let colors = args.colors;
          let typography = args.typography;
          if (args.brandId) {
            const guide = BrandGuidelinesParser.getGuidelines(args.brandId);
            const theme = guide.themes.light;
            colors = {
              primary: theme.primary,
              secondary: theme.secondary,
              accent: theme.accent,
              background: theme.background,
              surface: theme.surface,
              textPrimary: theme.textPrimary,
              textSecondary: theme.textMuted,
              textMuted: theme.textMuted
            };
            typography = { fontDisplay: guide.typography.displayFont, fontBody: guide.typography.bodyFont };
          }
          res = toolService.applyBrandStyle({ colors, typography });
          break;
        }

        case 'list_brand_kits':
          return {
            success: true,
            toolName,
            data: BrandGuidelinesParser.listGuidelines(),
            document: toolService.getDocument(),
            version: toolService.getDocument().version
          };

        case 'get_brand_kit':
          if (!BrandGuidelinesParser.hasGuidelines(args.brandId)) {
            return { success: false, toolName, error: `No brand kit found for "${args.brandId}". Call list_brand_kits to see what exists.` };
          }
          return {
            success: true,
            toolName,
            data: BrandGuidelinesParser.getGuidelines(args.brandId),
            document: toolService.getDocument(),
            version: toolService.getDocument().version
          };

        case 'save_brand_kit': {
          let guide;
          if (args.description) {
            const provider = getLLMProvider();
            if (!provider) {
              return {
                success: false,
                toolName,
                error: 'No LLM provider is configured (set ANTHROPIC_API_KEY), so a free-text brand description can\'t be interpreted. Either provide explicit colors/displayFont/bodyFont yourself, or ask the operator to specify them directly.'
              };
            }
            const interpreted = await provider.interpretBrandBrief(args.description);
            guide = {
              brandId: args.brandId,
              name: args.name || interpreted.name,
              genreDescription: args.description,
              voiceKeywords: interpreted.voiceKeywords,
              themes: {
                light: { ...interpreted.colors },
                // Dark theme not independently interpreted yet — derived by
                // keeping the accent and swapping the light neutrals, which
                // is an honest placeholder, not a claim the model reasoned
                // about a dark variant specifically.
                dark: {
                  primary: '#FFFFFF',
                  secondary: '#CBD5E1',
                  accent: interpreted.colors.accent,
                  background: '#08080A',
                  surface: '#121216',
                  textPrimary: '#F8FAFC',
                  textMuted: '#94A3B8'
                }
              },
              typography: { displayFont: interpreted.displayFont, bodyFont: interpreted.bodyFont, headlineScale: 56, subheadScale: 22 },
              logoText: (args.name || interpreted.name).toUpperCase(),
              dos: interpreted.dos,
              donts: interpreted.donts,
              rules: []
            };
          } else if (args.colors && args.displayFont && args.bodyFont) {
            guide = {
              brandId: args.brandId,
              name: args.name || args.brandId,
              voiceKeywords: args.voiceKeywords || [],
              themes: {
                light: args.colors,
                dark: { primary: '#FFFFFF', secondary: '#CBD5E1', accent: args.colors.accent, background: '#08080A', surface: '#121216', textPrimary: '#F8FAFC', textMuted: '#94A3B8' }
              },
              typography: { displayFont: args.displayFont, bodyFont: args.bodyFont, headlineScale: 56, subheadScale: 22 },
              logoText: (args.name || args.brandId).toUpperCase(),
              dos: [],
              donts: [],
              rules: []
            };
          } else {
            return { success: false, toolName, error: 'Provide either `description` (to interpret via LLM) or explicit `colors`+`displayFont`+`bodyFont`.' };
          }

          const saved = BrandGuidelinesParser.saveGuidelines(guide as any);
          return { success: true, toolName, data: saved, document: toolService.getDocument(), version: toolService.getDocument().version };
        }

        case 'duplicate_layer':
          res = toolService.duplicateLayer(args.layerId, args.targetParentId);
          break;

        case 'delete_layer':
          res = toolService.deleteLayer(args.layerId);
          break;

        case 'search_assets':
          const assets = AssetLibraryStore.searchAssets(args.query, args.type);
          return { success: true, toolName, data: assets, document: toolService.getDocument(), version: toolService.getDocument().version };

        case 'upload_asset': {
          // The calling agent has already generated (or otherwise obtained)
          // an image using its own capability — no image-provider API key
          // is called here. This just registers the bytes as a DrexDesign
          // asset so place_asset can put it on the canvas.
          const registered = AssetGenerationService.registerAgentGeneratedAsset(args.imageBase64, {
            name: args.name,
            prompt: args.prompt,
            mimeType: args.mimeType,
            width: args.width,
            height: args.height,
            type: args.type
          });
          AssetLibraryStore.saveAsset(registered);
          return { success: true, toolName, data: registered, document: toolService.getDocument(), version: toolService.getDocument().version };
        }

        case 'generate_asset': {
          // Headless/no-agent fallback only (see AssetGenerationService doc
          // comment) — an interactive agent should generate the image
          // itself and call upload_asset instead, which is why this isn't
          // the first tool in this file.
          let generated;
          if (args.type === 'badge' || args.type === 'icon' || args.type === 'logo') {
            generated = AssetGenerationService.generateVectorAsset(args.type, args.prompt, {});
          } else {
            generated = await AssetGenerationService.generatePhotorealisticAsset(args.prompt, { aspectRatio: args.aspectRatio });
          }
          AssetLibraryStore.saveAsset(generated);
          return { success: true, toolName, data: generated, document: toolService.getDocument(), version: toolService.getDocument().version };
        }

        case 'place_asset':
          const assetToPlace = AssetLibraryStore.getAsset(args.assetId);
          if (!assetToPlace) {
            return { success: false, toolName, error: `Asset "${args.assetId}" not found in library` };
          }
          if (assetToPlace.url.startsWith('data:image/svg')) {
            const svgContent = decodeURIComponent(assetToPlace.url.replace('data:image/svg+xml;utf8,', ''));
            res = toolService.createSvg(args.parentId, svgContent, {
              x: args.x,
              y: args.y,
              width: args.width || assetToPlace.width,
              height: args.height || assetToPlace.height,
              name: assetToPlace.name
            });
          } else {
            res = toolService.createImage(args.parentId, assetToPlace.url, {
              x: args.x,
              y: args.y,
              width: args.width || assetToPlace.width,
              height: args.height || assetToPlace.height,
              name: assetToPlace.name
            });
          }
          break;

        case 'undo':
          res = toolService.undo();
          break;

        case 'redo':
          res = toolService.redo();
          break;

        default:
          return {
            success: false,
            toolName,
            error: `Unknown MCP tool: "${toolName}"`
          };
      }

      return {
        success: res.success,
        toolName,
        data: res.data,
        error: res.error,
        document: res.document,
        version: res.version
      };
    } catch (err: any) {
      return {
        success: false,
        toolName,
        error: `Tool execution failed: ${err.message}`
      };
    }
  }
}
