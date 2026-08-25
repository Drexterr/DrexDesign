import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { McpServer, McpExecutionResult } from '../../server/src/mcp-server.js';
import { CopywriterAgent } from './copywriter-agent.js';
import { ImageDirectorAgent } from './image-director-agent.js';
import { ArchetypeClassifier } from './archetype-classifier.js';
import { BrandGuidelinesParser, ParsedBrandGuidelines } from '../../server/src/brand-guidelines-parser.js';

/**
 * The seven specialized roles are implemented as skills/prompts inside this
 * one orchestrator, not as separate agents or services — per the
 * architectural call in the PRD ("initially represented as skills/prompts/
 * configurations rather than separate backend services; avoid unnecessary
 * microservices"). Each step below is commented with which role it plays:
 *
 *  - Creative Director   → interprets the brief, decides the archetype/plan
 *  - Brand Designer      → resolves colors/typography/voice (this file's
 *                           connection to the persistent brand kit store)
 *  - Art Director         → visual direction / composition decisions
 *  - Asset Designer       → sources the hero image
 *  - Typography Designer  → headline/subhead type treatment
 *  - Layout Designer       → positioning, spacing, the CTA composition
 *  - Design Critic         → deliberately NOT in this file — see
 *                           critique-loop.ts / critic-engine.ts, which run
 *                           as an isolated pass against the rendered image
 *                           rather than the same reasoning trajectory that
 *                           built the design (see llm-provider.ts's
 *                           critiqueDesign, and the PRD's reasoning for why
 *                           adversarial isolation matters here specifically).
 */
export interface AgentActionLog {
  timestamp: string;
  agentRole: 'creative_director' | 'brand_designer' | 'art_director' | 'asset_designer' | 'typography_designer' | 'layout_designer';
  action: string;
  toolName?: string;
  args?: Record<string, any>;
  result?: any;
}

export interface AgentExecutionPlan {
  brief: string;
  strategy: string;
  archetype: string;
  brandKitId: string;
  /** True if brandKitId resolved to a real saved kit; false if it was
   *  unknown and a default was used instead — surfaced honestly rather than
   *  silently substituting. */
  brandKitResolved: boolean;
  plannedTools: Array<{ toolName: string; args: Record<string, any>; reason: string }>;
  /** Whether the headline/subhead/CTA came from a real LLM call or the
   *  deterministic template fallback — see copywriter-agent.ts. */
  copySource: 'llm' | 'template-fallback';
}

/**
 * Orchestrates a design session strictly through atomic MCP tool calls —
 * not model-specific despite the historical name of the file/class; any
 * tool-calling agent (Claude, GPT, Gemini, ...) drives the same MCP surface
 * this class exercises. Named generically for that reason.
 */
export class AgentRunner {
  /**
   * Executes an autonomous, structured design creation workflow
   * strictly through atomic MCP tool calls.
   */
  public static async runDesignSession(
    brief: string,
    brandKitId = 'atelier_calm',
    customImageUrl?: string
  ): Promise<{
    toolService: DesignToolService;
    logs: AgentActionLog[];
    plan: AgentExecutionPlan;
  }> {
    const logs: AgentActionLog[] = [];
    const toolService = new DesignToolService();

    // --- Brand Designer: resolve the real brand kit for this session -----
    // Previously this whole function scattered `brandKitId === 'noir_luxury'`
    // ternaries through every step, which meant any *other* brand kit —
    // including every one a user actually saves now — was silently ignored.
    // Resolve once, for real, from the persistent store.
    const brandKitResolved = BrandGuidelinesParser.hasGuidelines(brandKitId);
    const brand: ParsedBrandGuidelines = BrandGuidelinesParser.getGuidelines(brandKitId);
    const theme = brand.themes.light;

    // --- Creative Director: analyze brief & formulate plan ---------------
    const archetype = ArchetypeClassifier.classifyBrief(brief);
    const copy = await CopywriterAgent.generateCopy(brief);
    const heroImage = await ImageDirectorAgent.selectAndScoreImage(
      brief,
      { visualMetaphor: archetype, avoidList: [] },
      customImageUrl
    );

    const plan: AgentExecutionPlan = {
      brief,
      strategy: `${brand.name} identity applied to "${copy.headline}" using ${archetype} composition.`,
      archetype,
      brandKitId,
      brandKitResolved,
      plannedTools: [],
      copySource: copy.source
    };

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'creative_director',
      action: copy.source === 'llm'
        ? `Formulated creative strategy for: "${copy.headline}"`
        : `⚠ No LLM configured — used template-fallback copy (not a real creative decision): "${copy.headline}"`
    });

    if (!brandKitResolved) {
      logs.push({
        timestamp: new Date().toISOString(),
        agentRole: 'brand_designer',
        action: `⚠ No saved brand kit for "${brandKitId}" — used the default (${brand.name}) instead. Call save_brand_kit to create a real one for this brand.`
      });
    } else {
      logs.push({
        timestamp: new Date().toISOString(),
        agentRole: 'brand_designer',
        action: `Applied saved brand kit "${brand.name}"${brand.genreDescription ? ` (${brand.genreDescription})` : ''}.`
      });
    }

    // --- Creative Director: initialize canvas -----------------------------
    const canvasRes = await McpServer.executeTool(toolService, 'create_canvas', {
      name: `Design - ${copy.headline.substring(0, 30)}`,
      width: 1080,
      height: 1350,
      background: theme.background
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'creative_director',
      action: 'Initialized 1080x1350 Canvas Frame',
      toolName: 'create_canvas',
      args: { width: 1080, height: 1350 }
    });

    const rootId = canvasRes.document.rootFrameId;

    // --- Art Director: brand kicker / masthead -----------------------------
    const kickerRes = await McpServer.executeTool(toolService, 'create_text', {
      parentId: rootId,
      content: copy.brandTagline ? `★  ${copy.brandTagline}` : `★  ${brand.logoText || brand.name.toUpperCase()}`,
      fontSize: 14,
      fontWeight: '800',
      color: theme.accent,
      letterSpacing: 2,
      textTransform: 'uppercase',
      x: 72,
      y: 72,
      name: 'Brand Kicker Tag'
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'art_director',
      action: 'Placed brand kicker and collection badge',
      toolName: 'create_text',
      args: { content: copy.brandTagline }
    });

    // --- Asset Designer: hero image ----------------------------------------
    const imageRes = await McpServer.executeTool(toolService, 'create_image', {
      parentId: rootId,
      sourceUrl: heroImage.url,
      x: 72,
      y: 120,
      width: 936,
      height: 640,
      borderRadius: 24,
      fit: 'cover',
      name: 'Hero Product Photography'
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'asset_designer',
      action: `Inserted hero photography asset (${heroImage.model})`,
      toolName: 'create_image',
      args: { width: 936, height: 640, fit: 'cover' }
    });

    // --- Typography Designer: headline -------------------------------------
    const headlineRes = await McpServer.executeTool(toolService, 'create_text', {
      parentId: rootId,
      content: copy.headline,
      fontFamily: brand.typography.displayFont,
      fontSize: brand.typography.headlineScale,
      fontWeight: '700',
      color: theme.textPrimary,
      lineHeight: 1.15,
      letterSpacing: -0.5,
      x: 72,
      y: 800,
      maxWidth: 936,
      name: 'Primary Headline'
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'typography_designer',
      action: `Rendered headline in ${brand.typography.displayFont} at ${brand.typography.headlineScale}px`,
      toolName: 'create_text',
      args: { fontSize: brand.typography.headlineScale, content: copy.headline }
    });

    // --- Typography Designer: subhead ---------------------------------------
    const subheadRes = await McpServer.executeTool(toolService, 'create_text', {
      parentId: rootId,
      content: copy.subhead,
      fontFamily: brand.typography.bodyFont,
      fontSize: brand.typography.subheadScale,
      fontWeight: '400',
      color: theme.textMuted,
      lineHeight: 1.4,
      x: 72,
      y: 950,
      maxWidth: 880,
      name: 'Supporting Subhead'
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'typography_designer',
      action: 'Placed supporting body copy and value proposition',
      toolName: 'create_text',
      args: { fontSize: brand.typography.subheadScale }
    });

    // --- Layout Designer: CTA composition -----------------------------------
    const ctaShapeRes = await McpServer.executeTool(toolService, 'create_shape', {
      parentId: rootId,
      kind: 'pill',
      x: 72,
      y: 1140,
      width: 280,
      height: 64,
      fill: theme.primary,
      borderRadius: 9999,
      name: 'CTA Button Background'
    });

    // Contrast-safe label color: prefer the theme's own background token
    // (usually near-white or near-black) over a hardcoded literal so this
    // works for a brand kit whose primary is light instead of dark too.
    const ctaLabelColor = theme.background;
    await McpServer.executeTool(toolService, 'create_text', {
      parentId: ctaShapeRes.data,
      content: `${copy.ctaText} →`,
      fontFamily: brand.typography.bodyFont,
      fontSize: 18,
      fontWeight: '700',
      color: ctaLabelColor,
      name: 'CTA Label'
    });

    logs.push({
      timestamp: new Date().toISOString(),
      agentRole: 'layout_designer',
      action: 'Constructed high-contrast CTA button pill',
      toolName: 'create_shape',
      args: { kind: 'pill', width: 280, height: 64 }
    });

    return {
      toolService,
      logs,
      plan
    };
  }
}
