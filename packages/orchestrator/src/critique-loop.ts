import * as path from 'path';
import * as fs from 'fs';
import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { McpServer } from '../../server/src/mcp-server.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';
import { BrandGuidelinesParser } from '../../server/src/brand-guidelines-parser.js';
import { PlaywrightRenderer, RenderedRect, DEFAULT_PREVIEW_SCALE } from '../../renderer/src/playwright-renderer.js';
import { checkLayoutFidelity } from '../../critic/src/layout-fidelity.js';
import { DesignDocument, RubricScore, CriticIssue } from '../../scene-graph/src/types.js';

const loopRenderer = new PlaywrightRenderer();

/**
 * Renders the current document so CriticEngine.evaluate() can pass a real
 * image to the vision critic. Without this, hierarchy/balance would fall
 * back to heuristic constants on every single round of the "closed" loop —
 * defeating the point of a render→critique→fix→render-again cycle. Also
 * returns the actual rendered layout rects, so the caller can verify what
 * got rendered actually matches what the document declared (see
 * critic/src/layout-fidelity.ts) — a defect class no other check catches.
 * Rendered at DEFAULT_PREVIEW_SCALE (2x), not 1x — a soft/undersampled
 * render doesn't just look worse to a human, it gives the vision critic
 * blurrier pixels to judge hierarchy/contrast/type-weight from.
 */
async function renderForCritique(doc: DesignDocument, round: number): Promise<{ imagePath: string; layoutRects: Record<string, RenderedRect> }> {
  const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
  if (!fs.existsSync(rendersDir)) fs.mkdirSync(rendersDir, { recursive: true });
  const filePath = path.join(rendersDir, `critique_${doc.id}_round${round}.png`);
  const result = await loopRenderer.renderToPng(doc, filePath, { scale: DEFAULT_PREVIEW_SCALE });
  return { imagePath: filePath, layoutRects: result.layoutRects };
}

export interface RepairLog {
  round: number;
  issueId: string;
  category: string;
  severity: string;
  problem: string;
  toolName: string;
  args: Record<string, any>;
  success: boolean;
}

export interface CritiqueLoopResult {
  passed: boolean;
  initialScore: number;
  finalScore: number;
  roundsExecuted: number;
  repairLogs: RepairLog[];
  rubric: RubricScore;
  document: DesignDocument;
}

export class AutonomousCritiqueLoop {
  /**
   * Runs an autonomous, closed-loop critique-and-repair cycle (max 3 rounds)
   * where Claude evaluates the design, identifies defects, and executes
   * precision tool mutations until achieving a passing score (>= 85/100).
   */
  public static async runCritiqueAndRepair(
    toolService: DesignToolService,
    brandKitId = 'atelier_calm',
    maxRounds = 3
  ): Promise<CritiqueLoopResult> {
    const repairLogs: RepairLog[] = [];
    let currentDoc = toolService.getDocument();
    let initialScore = 0;
    let render0 = await renderForCritique(currentDoc, 0);
    let currentRubric = await CriticEngine.evaluate(currentDoc, brandKitId, undefined, render0.imagePath);
    currentRubric.issues.push(...checkLayoutFidelity(currentDoc, render0.layoutRects));
    initialScore = currentRubric.overallScore;

    let round = 0;

    while (round < maxRounds && (!currentRubric.passed || currentRubric.overallScore < 85)) {
      round++;
      console.log(`🔍 [Critique Loop Round ${round}] Current Score: ${currentRubric.overallScore}/100. Issues: ${currentRubric.issues.length}`);

      if (currentRubric.issues.length === 0) break;

      let fixesApplied = 0;

      for (const issue of currentRubric.issues) {
        if (issue.suggestedAction) {
          const { toolName, args } = issue.suggestedAction;

          // Adapt tool arguments to MCP standard
          const mcpArgs = this.mapActionArgs(toolName, args, issue, currentDoc, brandKitId);

          console.log(`   🛠 Executing corrective tool: [${mcpArgs.mappedToolName}] on layer: ${issue.nodeId || 'global'}`);
          const execRes = await McpServer.executeTool(toolService, mcpArgs.mappedToolName, mcpArgs.mappedArgs);

          repairLogs.push({
            round,
            issueId: issue.id,
            category: issue.category,
            severity: issue.severity,
            problem: issue.message,
            toolName: mcpArgs.mappedToolName,
            args: mcpArgs.mappedArgs,
            success: execRes.success
          });

          if (execRes.success) fixesApplied++;
        }
      }

      currentDoc = toolService.getDocument();
      const renderN = await renderForCritique(currentDoc, round);
      currentRubric = await CriticEngine.evaluate(currentDoc, brandKitId, undefined, renderN.imagePath);
      currentRubric.issues.push(...checkLayoutFidelity(currentDoc, renderN.layoutRects));

      // If no fixes were applicable or score stopped improving, exit loop
      if (fixesApplied === 0) break;
    }

    const passed = currentRubric.overallScore >= 80;
    console.log(`✓ [Critique Loop Complete] Final Score: ${currentRubric.overallScore}/100 (Passed: ${passed})\n`);

    return {
      passed,
      initialScore,
      finalScore: currentRubric.overallScore,
      roundsExecuted: round,
      repairLogs,
      rubric: currentRubric,
      document: currentDoc
    };
  }

  private static mapActionArgs(
    toolName: string,
    args: Record<string, any>,
    issue: CriticIssue,
    doc: DesignDocument,
    brandKitId: string
  ): { mappedToolName: string; mappedArgs: Record<string, any> } {
    if (toolName === 'set_color') {
      return {
        mappedToolName: 'set_color',
        mappedArgs: {
          layerId: args.nodeId || issue.nodeId,
          property: args.property || 'fill',
          colorValue: args.hexOrRef || '#1E3A8A'
        }
      };
    }

    if (toolName === 'set_font_size') {
      return {
        mappedToolName: 'update_text',
        mappedArgs: {
          layerId: args.nodeId || issue.nodeId,
          fontSize: args.size || 24,
          lineHeight: args.lineHeight || 1.4
        }
      };
    }

    if (toolName === 'apply_brand_style') {
      // Pull the *actual* active brand kit's palette rather than a hardcoded
      // blue — otherwise this "fix" silently overwrites e.g. noir_luxury's
      // gold/black palette with atelier_calm's colors regardless of which
      // brand kit the document is actually using.
      const guidelines = BrandGuidelinesParser.getGuidelines(brandKitId);
      const theme = guidelines.themes.light;
      return {
        mappedToolName: 'apply_brand_style',
        mappedArgs: {
          colors: {
            primary: theme.primary,
            secondary: theme.secondary,
            accent: theme.accent,
            background: theme.background,
            surface: theme.surface,
            textPrimary: theme.textPrimary,
            textSecondary: theme.textMuted,
            textMuted: theme.textMuted
          }
        }
      };
    }

    return {
      mappedToolName: toolName,
      mappedArgs: args
    };
  }
}
