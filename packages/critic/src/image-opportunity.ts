import { DesignDocument, SceneNode } from '../../scene-graph/src/types.js';

/**
 * Estimates a node's footprint in pixels. Most nodes (shapes, images) carry
 * explicit numeric width/height, but text nodes commonly don't — they're
 * sized by content + optional maxWidth instead, which would otherwise make
 * every text-heavy layout look "empty" to a naive width*height sum even when
 * it's genuinely full of content. Text gets a real (if rough) estimate
 * instead: assumed line width from maxWidth (or a reasonable default), line
 * count from content length wrapped at that width, height from
 * fontSize × lineHeight × estimated lines.
 */
function estimateNodeArea(node: SceneNode): number {
  if (typeof node.width === 'number' && typeof node.height === 'number') {
    return node.width * node.height;
  }
  if (node.type === 'text') {
    const assumedWidth = typeof node.maxWidth === 'number' ? node.maxWidth : typeof node.width === 'number' ? node.width : 400;
    const fontSize = node.style?.fontSize || 16;
    const lineHeight = node.style?.lineHeight || 1.4;
    // Very rough: ~0.55 * fontSize average character width.
    const charsPerLine = Math.max(1, Math.floor(assumedWidth / (fontSize * 0.55)));
    const estimatedLines = Math.max(1, Math.ceil((node.content?.length || 0) / charsPerLine));
    return assumedWidth * (fontSize * lineHeight * estimatedLines);
  }
  return 0;
}

export interface ImageOpportunityAssessment {
  needsImage: boolean;
  reason: string;
  /** What the missing image should show, specific to this design — empty
   *  when needsImage is false. */
  suggestedDescription: string;
  source: 'llm' | 'heuristic';
}

/**
 * Deterministic, always-available signal: does this design already have an
 * image, and if not, is there enough uncovered canvas area that one would
 * plausibly help? This is a genuine structural measurement (rough — it sums
 * node bounding boxes without accounting for overlap or nesting, so treat
 * the percentage as approximate, not exact coverage), not a fabricated
 * design judgment — that's the honest floor this feature has even with no
 * LLM configured. `assessImageOpportunity` in llm-provider.ts sits on top of
 * this when a real vision-capable model is available, for an actual
 * compositional judgment instead of a geometry proxy.
 */
export function assessImageOpportunityHeuristically(doc: DesignDocument): ImageOpportunityAssessment {
  const hasImage = Object.values(doc.nodes).some(n => n.type === 'image');
  if (hasImage) {
    return {
      needsImage: false,
      reason: 'Design already includes an image layer.',
      suggestedDescription: '',
      source: 'heuristic'
    };
  }

  const canvasArea = doc.format.width * doc.format.height;
  let coveredArea = 0;
  for (const node of Object.values(doc.nodes)) {
    if (node.id === doc.rootFrameId) continue; // don't count the canvas against itself
    if (node.type === 'section' || node.type === 'group' || node.type === 'frame') continue; // containers double-count their children's area
    coveredArea += estimateNodeArea(node);
  }
  const coverageRatio = Math.min(1, coveredArea / canvasArea);
  const needsImage = coverageRatio < 0.35;

  return {
    needsImage,
    reason: needsImage
      ? `Only ~${Math.round(coverageRatio * 100)}% of the canvas is covered by content (rough estimate) — a supporting image would likely fill the composition better than adding more text or shapes.`
      : `Content already covers roughly ${Math.round(coverageRatio * 100)}% of the canvas — there may not be enough room left for an image to add much.`,
    suggestedDescription: needsImage ? 'A photo or illustration relevant to the subject of the design.' : '',
    source: 'heuristic'
  };
}
