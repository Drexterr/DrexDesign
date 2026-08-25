import { DesignDocument, SceneNode } from './types.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates the structural integrity of a DesignDocument scene graph.
 */
export function validateSceneGraph(doc: DesignDocument): ValidationResult {
  const errors: string[] = [];

  if (!doc.id) errors.push('Design document missing ID');
  if (!doc.format || !doc.format.width || !doc.format.height) {
    errors.push('Design document missing valid format dimensions');
  }
  if (!doc.rootFrameId || !doc.nodes[doc.rootFrameId]) {
    errors.push(`Root frame ${doc.rootFrameId} not found in node collection`);
  }

  // Verify all node references and relationships
  const rootFrame = doc.nodes[doc.rootFrameId];
  if (rootFrame && rootFrame.type !== 'frame') {
    errors.push('Root node must be of type "frame"');
  }

  for (const [nodeId, node] of Object.entries(doc.nodes)) {
    if (node.id !== nodeId) {
      errors.push(`Node key mismatch: map key "${nodeId}" vs node.id "${node.id}"`);
    }

    // Check children existence
    if ('children' in node && Array.isArray(node.children)) {
      for (const childId of node.children) {
        const child = doc.nodes[childId];
        if (!child) {
          errors.push(`Node "${nodeId}" references nonexistent child "${childId}"`);
        } else if (child.parentId !== nodeId) {
          errors.push(`Child "${childId}" has parentId "${child.parentId}", expected "${nodeId}"`);
        }
      }
    }

    // Check parent existence
    if (node.parentId && !doc.nodes[node.parentId]) {
      errors.push(`Node "${nodeId}" has nonexistent parentId "${node.parentId}"`);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
