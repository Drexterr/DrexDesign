import * as fs from 'fs';
import { DesignDocument, RubricScore, CriticIssue, TextNode } from '../../scene-graph/src/types.js';
import { DeterministicEvaluator } from './deterministic-evaluator.js';
import { BrandGuidelinesParser, ParsedBrandGuidelines } from '../../server/src/brand-guidelines-parser.js';
import { getLLMProvider } from '../../orchestrator/src/llm-provider.js';

export class CriticEngine {
  /**
   * Evaluates the design document against the weighted PRD Section 11 rubric.
   * Calibrated Critic Scoring v2 with Brand Compliance and Memory Alignment.
   * Target pass threshold: >= 80/100.
   *
   * `renderedImagePath` is optional: pass the on-disk PNG this document was
   * just rendered to, and — if an LLM provider is configured — hierarchy and
   * balance get a real vision-model judgment instead of fixed heuristic
   * scores. Without an image or a provider, those two dimensions fall back
   * to heuristic constants, and `visionSource` says so honestly rather than
   * presenting a heuristic guess as a measurement.
   */
  public static async evaluate(
    doc: DesignDocument,
    brandId = 'atelier_calm',
    customGuidelines?: ParsedBrandGuidelines,
    renderedImagePath?: string
  ): Promise<RubricScore> {
    const guidelines = customGuidelines || BrandGuidelinesParser.getGuidelines(brandId);
    const deterministic = DeterministicEvaluator.evaluate(doc, guidelines);
    const issues: CriticIssue[] = [...deterministic.issues];

    // Typography and brand-token compliance stay heuristic/deterministic —
    // only hierarchy and balance get a real vision pass, since those two are
    // the ones that are genuinely unmeasurable without looking at the image.
    let typographyScore = 92;
    let hierarchyScore = 94;
    let balanceScore = 90;
    let brandScore = 95;
    let visionSource: 'llm' | 'heuristic-fallback' = 'heuristic-fallback';

    const provider = getLLMProvider();
    if (provider && renderedImagePath) {
      try {
        const imageBuffer = fs.readFileSync(renderedImagePath);
        const visionResult = await provider.critiqueDesign(imageBuffer.toString('base64'), {
          briefText: doc.metadata.briefText
        });
        hierarchyScore = visionResult.hierarchyScore;
        balanceScore = visionResult.balanceScore;
        visionSource = 'llm';
        for (const vi of visionResult.issues) {
          issues.push({
            id: `issue_vision_${Date.now()}_${issues.length}`,
            category: 'hierarchy',
            severity: vi.severity,
            message: vi.message
          });
        }
      } catch (err: any) {
        console.warn(`[CriticEngine] Vision critique via "${provider.name}" failed (${err.message}) — falling back to heuristic hierarchy/balance scores.`);
        // visionSource stays 'heuristic-fallback', scores stay at the constants above
      }
    }

    // 1. Check typography readability: subhead font size vs line height
    const subheadNode = Object.values(doc.nodes).find(
      n => n.type === 'text' && (n.name.toLowerCase().includes('subhead') || n.name.toLowerCase().includes('body'))
    ) as TextNode | undefined;

    if (subheadNode) {
      if (subheadNode.style.fontSize > 28) {
        typographyScore -= 15;
        issues.push({
          id: `issue_typo_${subheadNode.id}`,
          category: 'typography',
          severity: 'warning',
          message: `Subhead font size (${subheadNode.style.fontSize}px) is too large relative to headline hierarchy.`,
          nodeId: subheadNode.id,
          currentValue: subheadNode.style.fontSize,
          recommendedValue: 24,
          suggestedAction: {
            toolName: 'set_font_size',
            args: {
              nodeId: subheadNode.id,
              size: 24,
              lineHeight: 1.4
            }
          }
        });
      }
    }

    // 2. Check Brand Token Compliance (Calibrated v2)
    const validColors = new Set([
      guidelines.themes.light.primary.toLowerCase(),
      guidelines.themes.light.secondary.toLowerCase(),
      guidelines.themes.light.accent.toLowerCase(),
      guidelines.themes.light.textPrimary.toLowerCase(),
      guidelines.themes.light.textMuted.toLowerCase(),
      guidelines.themes.dark.primary.toLowerCase(),
      guidelines.themes.dark.surface.toLowerCase(),
      '#ffffff',
      '#000000',
      '#fef3c7',
      '#92400e',
      '#e0f2fe',
      '#0369a1',
      '#fee2e2',
      '#b91c1c'
    ]);

    let nonBrandColorsCount = 0;
    for (const node of Object.values(doc.nodes)) {
      if (node.type === 'text' && node.style.color) {
        if (!validColors.has(node.style.color.toLowerCase())) {
          nonBrandColorsCount++;
        }
      }
      if (node.type === 'shape' && node.fill) {
        if (!validColors.has(node.fill.toLowerCase())) {
          nonBrandColorsCount++;
        }
      }
    }

    if (nonBrandColorsCount > 0) {
      brandScore = Math.max(70, brandScore - nonBrandColorsCount * 8);
      issues.push({
        id: 'issue_brand_color_compliance',
        category: 'brand',
        severity: 'info',
        message: `${nonBrandColorsCount} element(s) use unmapped brand color tokens.`,
        suggestedAction: {
          toolName: 'apply_brand_style',
          args: { brandKitId: brandId }
        }
      });
    }

    // Weighted composite calculation per PRD Section 11.3:
    const dimensions = {
      hierarchy: hierarchyScore,
      alignmentSpacing: deterministic.alignmentSpacingScore,
      contrast: deterministic.contrastScore,
      typography: typographyScore,
      balanceWhitespace: balanceScore,
      brandConsistency: brandScore,
      ctaProminence: deterministic.ctaProminenceScore,
      platformFit: deterministic.platformFitScore
    };

    const overallScore = Math.round(
      0.20 * dimensions.hierarchy +
      0.15 * dimensions.alignmentSpacing +
      0.10 * dimensions.contrast +
      0.15 * dimensions.typography +
      0.10 * dimensions.balanceWhitespace +
      0.15 * dimensions.brandConsistency +
      0.10 * dimensions.ctaProminence +
      0.05 * dimensions.platformFit
    );

    return {
      overallScore,
      dimensions,
      issues,
      passed: overallScore >= 80,
      visionSource
    };
  }
}
