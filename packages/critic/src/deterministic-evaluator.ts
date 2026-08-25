import { DesignDocument, CriticIssue, TextNode, SectionNode, ShapeNode } from '../../scene-graph/src/types.js';
import { getContrastRatio } from '../../tools/src/color-utils.js';
import { ParsedBrandGuidelines } from '../../server/src/brand-guidelines-parser.js';

export interface DeterministicEvaluationResult {
  contrastScore: number;
  alignmentSpacingScore: number;
  platformFitScore: number;
  ctaProminenceScore: number;
  issues: CriticIssue[];
}

export class DeterministicEvaluator {
  public static evaluate(doc: DesignDocument, guidelines?: ParsedBrandGuidelines): DeterministicEvaluationResult {
    const issues: CriticIssue[] = [];

    // 1. Contrast Check on Buttons / CTAs and Text
    let contrastScore = 100;
    let contrastDeductions = 0;

    // Find CTA Shape / Button
    const ctaShape = Object.values(doc.nodes).find(
      n => n.type === 'shape' && (n.name.toLowerCase().includes('cta') || n.name.toLowerCase().includes('button'))
    ) as ShapeNode | undefined;

    if (ctaShape && ctaShape.children && ctaShape.children.length > 0) {
      const ctaTextNode = doc.nodes[ctaShape.children[0]] as TextNode | undefined;
      if (ctaTextNode && ctaTextNode.type === 'text') {
        const bgFill = ctaShape.fill || '#FFFFFF';
        const fgColor = ctaTextNode.style.color || '#000000';
        const ratio = getContrastRatio(fgColor, bgFill);

        if (ratio < 4.5) {
          contrastDeductions += 30;
          // Pick a brand-correct repair color, not a hardcoded literal: prefer
          // the brand's own primary if it already clears 4.5:1 against the
          // existing CTA text color, otherwise fall back to the brand's
          // near-black textPrimary token, which clears WCAG AA against light
          // text in every theme this parser produces. Only fall back to a
          // fixed literal if no brand guidelines were supplied at all.
          const brandPrimary = guidelines?.themes.light.primary;
          const brandTextPrimary = guidelines?.themes.light.textPrimary;
          let repairColor = '#111827';
          if (brandPrimary && getContrastRatio(fgColor, brandPrimary) >= 4.5) {
            repairColor = brandPrimary;
          } else if (brandTextPrimary) {
            repairColor = brandTextPrimary;
          }

          issues.push({
            id: `issue_contrast_${Date.now()}_1`,
            category: 'contrast',
            severity: 'error',
            message: `CTA button contrast ratio is ${ratio}:1 (below WCAG AA target of 4.5:1). CTA button is difficult to read.`,
            nodeId: ctaShape.id,
            currentValue: `${ratio}:1`,
            recommendedValue: '≥ 4.5:1',
            suggestedAction: {
              toolName: 'set_color',
              args: {
                nodeId: ctaShape.id,
                property: 'fill',
                hexOrRef: repairColor
              }
            }
          });
        }
      }
    }

    contrastScore = Math.max(0, contrastScore - contrastDeductions);

    // 2. Alignment & Spacing Adherence (8px spacing rhythm)
    let spacingScore = 100;
    let spacingDeductions = 0;

    const sections = Object.values(doc.nodes).filter(n => n.type === 'section') as SectionNode[];
    for (const section of sections) {
      // Check if gap is on 8px rhythm
      if (section.gap % 8 !== 0) {
        spacingDeductions += 10;
        issues.push({
          id: `issue_spacing_${section.id}_gap`,
          category: 'spacing',
          severity: 'warning',
          message: `Section "${section.name}" gap of ${section.gap}px deviates from the standard 8px spacing rhythm.`,
          nodeId: section.id,
          currentValue: section.gap,
          recommendedValue: Math.round(section.gap / 8) * 8,
          suggestedAction: {
            toolName: 'set_spacing',
            args: {
              sectionId: section.id,
              gap: Math.round(section.gap / 8) * 8
            }
          }
        });
      }

      // Check section top padding clearance
      if (section.name.toLowerCase().includes('content') && section.padding.top < 24) {
        spacingDeductions += 15;
        issues.push({
          id: `issue_spacing_${section.id}_padding_top`,
          category: 'spacing',
          severity: 'warning',
          message: `Content section sits too close to the hero section (${section.padding.top}px clearance, below 24px minimum). Headline feels cramped.`,
          nodeId: section.id,
          currentValue: section.padding.top,
          recommendedValue: 32,
          suggestedAction: {
            toolName: 'set_padding',
            args: {
              nodeId: section.id,
              padding: { top: 32 }
            }
          }
        });
      }
    }
    spacingScore = Math.max(0, spacingScore - spacingDeductions);

    // 3. Platform Fit Check (Instagram 4:5 1080x1350)
    let platformFitScore = 100;
    if (doc.format.width !== 1080 || doc.format.height !== 1350) {
      platformFitScore = 60;
      issues.push({
        id: 'issue_platform_dims',
        category: 'platform',
        severity: 'error',
        message: `Dimensions ${doc.format.width}x${doc.format.height} do not match Instagram 4:5 feed post standard (1080x1350px).`,
        currentValue: `${doc.format.width}x${doc.format.height}`,
        recommendedValue: '1080x1350'
      });
    }

    // 4. CTA Prominence
    let ctaProminenceScore = 90;
    if (!ctaShape) {
      ctaProminenceScore = 40;
      issues.push({
        id: 'issue_cta_missing',
        category: 'cta',
        severity: 'error',
        message: 'No visible CTA button found in the composition.'
      });
    }

    return {
      contrastScore,
      alignmentSpacingScore: spacingScore,
      platformFitScore,
      ctaProminenceScore,
      issues
    };
  }
}
