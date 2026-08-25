import { DesignDocument, CriticIssue } from '../../scene-graph/src/types.js';
import { RenderedRect } from '../../renderer/src/playwright-renderer.js';

const TOLERANCE_PX = 3; // sub-pixel/rounding slack, not a meaningful discrepancy

/**
 * Compares the document's DECLARED layout against what the renderer
 * ACTUALLY produced (real Playwright-measured bounding boxes, not
 * assumption). Every other check in this codebase reasons purely about the
 * document's own properties and trusts the renderer honored them — which is
 * exactly how a real bug got past every existing check: a text node
 * declared `textAlign: "center"` was silently rendering flush-left because
 * its box had shrink-wrapped to content instead of taking its declared
 * width, and nothing was verifying render output against declared intent.
 * This closes that hole. Fully deterministic — no LLM/API key involved, so
 * it runs the same for every agent regardless of what's configured.
 *
 * These issues intentionally carry no `suggestedAction` — they're renderer
 * bugs, not something a design-mutation tool (move_layer, set_color, ...)
 * can fix. The critique-and-repair loop skips issues with no suggestedAction
 * when applying automatic fixes, so these surface for a human/developer to
 * investigate rather than being silently swallowed or wrongly "auto-repaired".
 */
export function checkLayoutFidelity(doc: DesignDocument, layoutRects: Record<string, RenderedRect>): CriticIssue[] {
  const issues: CriticIssue[] = [];
  const { width: canvasWidth, height: canvasHeight } = doc.format;

  for (const node of Object.values(doc.nodes)) {
    if (node.id === doc.rootFrameId) continue;
    const rect = layoutRects[node.id];
    if (!rect) continue; // node wasn't rendered (e.g. visible: false) — nothing to verify

    // 1. Alignment fidelity: a centered/right-aligned text box that isn't
    // actually taking its declared width can't visually center/right-align
    // anything — this is the exact defect class found in Gemini's designs.
    if (node.type === 'text' && node.style.textAlign && node.style.textAlign !== 'left' && node.maxWidth && node.width === undefined) {
      const declaredWidth = typeof node.maxWidth === 'number' ? node.maxWidth : undefined;
      if (declaredWidth && rect.width < declaredWidth - TOLERANCE_PX) {
        issues.push({
          id: `issue_fidelity_${node.id}_width`,
          category: 'alignment',
          severity: 'error',
          message: `"${node.name}" declares textAlign: ${node.style.textAlign} with maxWidth ${declaredWidth}px, but rendered at only ${Math.round(rect.width)}px wide — its box shrank to content instead of taking the declared width, so the alignment cannot be visually correct. This is a renderer defect, not something a tool call can repair — needs a code fix in html-builder.ts.`,
          nodeId: node.id,
          currentValue: Math.round(rect.width),
          recommendedValue: declaredWidth
        });
      }
    }

    // 2. Off-canvas overflow: content extending past the frame is either a
    // real bug (mispositioned) or content that will be invisibly clipped —
    // either way, worth a human's attention, not silent.
    if (rect.x < -TOLERANCE_PX || rect.y < -TOLERANCE_PX || rect.x + rect.width > canvasWidth + TOLERANCE_PX || rect.y + rect.height > canvasHeight + TOLERANCE_PX) {
      issues.push({
        id: `issue_fidelity_${node.id}_overflow`,
        category: 'alignment',
        severity: 'warning',
        message: `"${node.name}" renders outside the ${canvasWidth}x${canvasHeight} canvas bounds (at x=${Math.round(rect.x)}, y=${Math.round(rect.y)}, ${Math.round(rect.width)}x${Math.round(rect.height)}) — it will be clipped or invisible.`,
        nodeId: node.id
      });
    }
  }

  return issues;
}
