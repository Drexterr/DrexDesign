export * from './design-tool-service.js';
export * from './color-utils.js';
export * from './component-registry.js';
export * from './figma-bridge.js';

import { DesignToolService } from './design-tool-service.js';
import {
  DesignDocument,
  TextStyle,
  Padding,
  FlexDirection,
  FlexAlign,
  FlexJustify
} from '../../scene-graph/src/types.js';

/**
 * Backward compatibility wrapper for CanvasToolServer
 */
export class CanvasToolServer extends DesignToolService {
  constructor(initialDoc?: DesignDocument) {
    super(initialDoc);
  }

  public override createSection(
    parentId: string,
    options: {
      id?: string;
      name?: string;
      direction?: FlexDirection;
      gap?: number;
      padding?: Partial<Padding>;
      alignItems?: FlexAlign;
      justifyContent?: FlexJustify;
      flex?: number | string;
      width?: number | string;
      height?: number | string;
      background?: string;
      borderRadius?: number;
    } = {}
  ): any {
    const res = super.createSection(parentId, options);
    return res.data || res;
  }

  public override createText(
    parentId: string,
    content: string,
    style: Partial<TextStyle> = {},
    options: { id?: string; name?: string; maxWidth?: number | string } = {}
  ): any {
    const res = super.createText(parentId, content, style, options);
    return res.data || res;
  }

  public override createShape(
    parentId: string,
    kind: 'rectangle' | 'ellipse' | 'pill' | 'line',
    options: {
      id?: string;
      name?: string;
      width?: number | string;
      height?: number | string;
      fill?: string;
      stroke?: { color: string; width: number };
      borderRadius?: number;
    } = {}
  ): any {
    const res = super.createShape(parentId, kind, options);
    return res.data || res;
  }

  public override createImage(
    parentId: string,
    sourceUrl: string,
    options: {
      id?: string;
      name?: string;
      fit?: 'cover' | 'contain' | 'fill';
      width?: number | string;
      height?: number | string;
      borderRadius?: number;
      overlay?: { color: string; opacity: number };
    } = {}
  ): any {
    const res = super.createImage(parentId, sourceUrl, options);
    return res.data || res;
  }

  public setFontSize(nodeId: string, size: number, lineHeight?: number, letterSpacing?: number): void {
    const node = this.getDocument().nodes[nodeId];
    if (node && node.type === 'text') {
      super.updateText(nodeId, {
        style: { fontSize: size, lineHeight, letterSpacing }
      });
    }
  }

  public setTextContent(nodeId: string, content: string): void {
    super.updateText(nodeId, { content });
  }

  public setPadding(nodeId: string, padding: Partial<Padding>): void {
    const node = this.getDocument().nodes[nodeId];
    if (node && node.type === 'section') {
      node.padding = {
        top: padding.top ?? node.padding.top,
        right: padding.right ?? node.padding.right,
        bottom: padding.bottom ?? node.padding.bottom,
        left: padding.left ?? node.padding.left
      };
    }
  }

  public setSpacing(sectionId: string, gap: number): void {
    const node = this.getDocument().nodes[sectionId];
    if (node && node.type === 'section') {
      node.gap = gap;
    }
  }

  public computeContrastRatio(hex1: string, hex2: string): number {
    const c1 = this.resolveColor(hex1);
    const c2 = this.resolveColor(hex2);
    return getContrastRatio(c1, c2);
  }
}
