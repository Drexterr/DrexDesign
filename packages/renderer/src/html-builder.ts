import {
  DesignDocument,
  SceneNode,
  FrameNode,
  SectionNode,
  TextNode,
  ImageNode,
  ShapeNode,
  SvgNode,
  GroupNode,
  BaseNode
} from '../../scene-graph/src/types.js';

export class HtmlBuilder {
  public static buildHtml(doc: DesignDocument): string {
    const rootFrame = doc.nodes[doc.rootFrameId] as FrameNode;
    if (!rootFrame) {
      throw new Error(`Root frame not found: ${doc.rootFrameId}`);
    }

    const { width, height } = doc.format;
    const bodyContent = this.renderNode(doc, doc.rootFrameId);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${doc.name}</title>
  <!-- Load Ultra-Premium Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;0,6..96,700;1,6..96,400&family=Syne:wght@500;700;800&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
    }

    body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      display: flex;
      justify-content: center;
      align-items: center;
      background-color: #0A0A0C;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .canvas-container {
      width: ${width}px;
      height: ${height}px;
      position: relative;
      overflow: hidden;
      background-color: ${rootFrame.background || '#FAF9F6'};
    }
  </style>
</head>
<body>
  <div class="canvas-container">
    ${bodyContent}
  </div>
</body>
</html>`;
  }

  private static renderNode(doc: DesignDocument, nodeId: string): string {
    const node = doc.nodes[nodeId];
    if (!node) return '';

    if (node.visible === false) return '';

    switch (node.type) {
      case 'frame':
        return this.renderFrame(doc, node);
      case 'section':
        return this.renderSection(doc, node);
      case 'text':
        return this.renderText(node);
      case 'image':
        return this.renderImage(node);
      case 'shape':
        return this.renderShape(doc, node);
      case 'svg':
        return this.renderSvg(node);
      case 'group':
        return this.renderGroup(doc, node);
      default:
        return '';
    }
  }

  private static getBaseStyles(node: BaseNode): string[] {
    const styles: string[] = [];

    if (typeof node.x === 'number' && typeof node.y === 'number') {
      styles.push(`position: absolute`, `left: ${node.x}px`, `top: ${node.y}px`);
    }
    if (typeof node.rotation === 'number' && node.rotation !== 0) {
      styles.push(`transform: rotate(${node.rotation}deg)`, `transform-origin: center center`);
    }
    if (typeof node.opacity === 'number' && node.opacity < 1) {
      styles.push(`opacity: ${node.opacity}`);
    }
    if (typeof node.zIndex === 'number') {
      styles.push(`z-index: ${node.zIndex}`);
    }
    if (node.blendMode && node.blendMode !== 'normal') {
      styles.push(`mix-blend-mode: ${node.blendMode}`);
    }

    return styles;
  }

  private static renderFrame(doc: DesignDocument, node: FrameNode): string {
    const childrenHtml = (node.children || [])
      .map(childId => this.renderNode(doc, childId))
      .join('\n');

    const styles = [
      `width: 100%`,
      `height: 100%`,
      `background-color: ${node.background}`,
      `display: flex`,
      `flex-direction: column`,
      `position: relative`,
      `overflow: hidden`,
      ...this.getBaseStyles(node)
    ];

    return `<div id="${node.id}" class="node-frame" style="${styles.join('; ')}">\n${childrenHtml}\n</div>`;
  }

  private static renderSection(doc: DesignDocument, node: SectionNode): string {
    const childrenHtml = (node.children || [])
      .map(childId => this.renderNode(doc, childId))
      .join('\n');

    const p = node.padding;
    const styles: string[] = [
      `display: flex`,
      `flex-direction: ${node.direction}`,
      `gap: ${node.gap}px`,
      `padding: ${p.top}px ${p.right}px ${p.bottom}px ${p.left}px`,
      `align-items: ${node.alignItems}`,
      `justify-content: ${node.justifyContent}`,
      `box-sizing: border-box`,
      `position: relative`,
      ...this.getBaseStyles(node)
    ];

    if (node.flex !== undefined) styles.push(`flex: ${node.flex}`);
    if (node.width !== undefined) styles.push(`width: ${typeof node.width === 'number' ? `${node.width}px` : node.width}`);
    if (node.height !== undefined) styles.push(`height: ${typeof node.height === 'number' ? `${node.height}px` : node.height}`);
    if (node.background) styles.push(`background-color: ${node.background}`);
    if (node.borderRadius) styles.push(`border-radius: ${node.borderRadius}px`);

    return `<div id="${node.id}" class="node-section" style="${styles.join('; ')}">\n${childrenHtml}\n</div>`;
  }

  private static renderText(node: TextNode): string {
    const s = node.style;
    const styles: string[] = [
      `font-family: '${s.fontFamily}', -apple-system, sans-serif`,
      `font-size: ${s.fontSize}px`,
      `font-weight: ${s.fontWeight}`,
      `line-height: ${s.lineHeight}`,
      `color: ${s.color}`,
      `text-align: ${s.textAlign || 'left'}`,
      `text-transform: ${s.textTransform || 'none'}`,
      // A literal "\n" in content (a deliberate author line break, e.g.
      // "Headline\nSecond line") is otherwise collapsed to a plain space by
      // the CSS default (white-space: normal) — the break only ever
      // "worked" by accident, if the surrounding text happened to naturally
      // word-wrap at roughly the same spot. pre-line honors an explicit
      // break as a real line break while still wrapping normally otherwise.
      `white-space: pre-line`,
      ...this.getBaseStyles(node)
    ];

    if (s.letterSpacing) styles.push(`letter-spacing: ${s.letterSpacing}px`);
    if (node.width !== undefined) {
      styles.push(`width: ${typeof node.width === 'number' ? `${node.width}px` : node.width}`);
    } else if (node.maxWidth !== undefined) {
      // A position:absolute box with only max-width (no width) shrink-wraps
      // to its content's natural size — which means text-align: center/right
      // silently has no visible effect, because there's no extra space left
      // inside the box to shift the text within. Give it maxWidth as a real
      // width so alignment actually works regardless of content length.
      styles.push(`width: ${typeof node.maxWidth === 'number' ? `${node.maxWidth}px` : node.maxWidth}`);
    }
    if (node.maxWidth) styles.push(`max-width: ${typeof node.maxWidth === 'number' ? `${node.maxWidth}px` : node.maxWidth}`);

    return `<div id="${node.id}" class="node-text" style="${styles.join('; ')}">${escapeHtml(node.content)}</div>`;
  }

  private static renderImage(node: ImageNode): string {
    const styles: string[] = [
      `position: relative`,
      `width: ${typeof node.width === 'number' ? `${node.width}px` : node.width || '100%'}`,
      `height: ${typeof node.height === 'number' ? `${node.height}px` : node.height || '100%'}`,
      `overflow: hidden`,
      ...this.getBaseStyles(node)
    ];

    if (node.borderRadius) {
      styles.push(`border-radius: ${node.borderRadius}px`);
    }

    let overlayHtml = '';
    if (node.overlay) {
      overlayHtml = `<div style="position: absolute; inset: 0; background: ${node.overlay.color}; opacity: ${node.overlay.opacity}; pointer-events: none;"></div>`;
    }

    const imgStyle = `width: 100%; height: 100%; object-fit: ${node.fit}; display: block;`;
    return `<div id="${node.id}" class="node-image" style="${styles.join('; ')}">
      <img src="${node.sourceUrl}" alt="${escapeHtml(node.alt || '')}" style="${imgStyle}" />
      ${overlayHtml}
    </div>`;
  }

  private static renderShape(doc: DesignDocument, node: ShapeNode): string {
    const childrenHtml = (node.children || [])
      .map(childId => this.renderNode(doc, childId))
      .join('\n');

    const styles: string[] = [
      `display: flex`,
      `align-items: center`,
      `justify-content: center`,
      `box-sizing: border-box`,
      `background-color: ${node.fill || 'transparent'}`,
      ...this.getBaseStyles(node)
    ];

    if (node.width !== undefined) styles.push(`width: ${typeof node.width === 'number' ? `${node.width}px` : node.width}`);
    if (node.height !== undefined) styles.push(`height: ${typeof node.height === 'number' ? `${node.height}px` : node.height}`);
    // 'ellipse' has no dedicated rendering path otherwise — it fell through
    // to the same rectangle as 'rectangle' whenever borderRadius wasn't
    // explicitly set (which is the default for anything but 'pill'), so
    // every ellipse silently rendered as a square-cornered box.
    if (node.kind === 'ellipse') {
      styles.push(`border-radius: 50%`);
    } else if (node.borderRadius) {
      styles.push(`border-radius: ${node.borderRadius}px`);
    }
    if (node.stroke) styles.push(`border: ${node.stroke.width}px solid ${node.stroke.color}`);

    return `<div id="${node.id}" class="node-shape" style="${styles.join('; ')}">\n${childrenHtml}\n</div>`;
  }

  private static renderSvg(node: SvgNode): string {
    const styles: string[] = [
      `display: flex`,
      `align-items: center`,
      `justify-content: center`,
      `width: ${typeof node.width === 'number' ? `${node.width}px` : node.width || '24px'}`,
      `height: ${typeof node.height === 'number' ? `${node.height}px` : node.height || '24px'}`,
      ...this.getBaseStyles(node)
    ];

    let content = node.svgContent;
    if (!content.startsWith('<svg')) {
      content = `<svg viewBox="${node.viewBox || '0 0 24 24'}" fill="${node.fill || 'currentColor'}" stroke="${node.stroke?.color || 'none'}" stroke-width="${node.stroke?.width || 0}" style="width: 100%; height: 100%;">${node.svgContent}</svg>`;
    }

    return `<div id="${node.id}" class="node-svg" style="${styles.join('; ')}">${content}</div>`;
  }

  private static renderGroup(doc: DesignDocument, node: GroupNode): string {
    const childrenHtml = (node.children || [])
      .map(childId => this.renderNode(doc, childId))
      .join('\n');

    const styles: string[] = [
      `position: relative`,
      `display: block`,
      ...this.getBaseStyles(node)
    ];

    if (node.width !== undefined) styles.push(`width: ${typeof node.width === 'number' ? `${node.width}px` : node.width}`);
    if (node.height !== undefined) styles.push(`height: ${typeof node.height === 'number' ? `${node.height}px` : node.height}`);

    return `<div id="${node.id}" class="node-group" style="${styles.join('; ')}">\n${childrenHtml}\n</div>`;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
