import {
  DesignDocument,
  SceneNode,
  FrameNode,
  SectionNode,
  TextNode,
  ImageNode,
  ShapeNode
} from '../../scene-graph/src/types.js';

export interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface FigmaNode {
  id: string;
  name: string;
  type: 'FRAME' | 'TEXT' | 'RECTANGLE' | 'COMPONENT';
  children?: FigmaNode[];
  layoutMode?: 'VERTICAL' | 'HORIZONTAL' | 'NONE';
  primaryAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  counterAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX';
  itemSpacing?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  cornerRadius?: number;
  fills?: Array<{ type: 'SOLID' | 'IMAGE'; color?: FigmaColor; imageRef?: string }>;
  characters?: string;
  style?: {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    letterSpacing?: number;
    lineHeightPx?: number;
    textAlignHorizontal?: 'LEFT' | 'CENTER' | 'RIGHT';
  };
  absoluteBoundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export class FigmaBridge {
  public static exportToFigma(doc: DesignDocument): { schemaVersion: string; document: FigmaNode } {
    const rootNode = this.convertNode(doc, doc.rootFrameId);
    return {
      schemaVersion: 'Figma-REST-v1.0-Atelier',
      document: rootNode
    };
  }

  private static convertNode(doc: DesignDocument, nodeId: string): FigmaNode {
    const node = doc.nodes[nodeId];
    if (!node) {
      return { id: nodeId, name: 'Unknown', type: 'FRAME' };
    }

    switch (node.type) {
      case 'frame': {
        const frame = node as FrameNode;
        const children = (frame.children || []).map(childId => this.convertNode(doc, childId));
        return {
          id: frame.id,
          name: frame.name,
          type: 'FRAME',
          layoutMode: 'VERTICAL',
          fills: [{ type: 'SOLID', color: this.hexToFigmaColor(frame.background || '#FFFFFF') }],
          absoluteBoundingBox: { x: 0, y: 0, width: doc.format.width, height: doc.format.height },
          children
        };
      }

      case 'section': {
        const sec = node as SectionNode;
        const children = (sec.children || []).map(childId => this.convertNode(doc, childId));
        const fills: any[] = [];
        if (sec.background) {
          fills.push({ type: 'SOLID', color: this.hexToFigmaColor(sec.background) });
        }

        return {
          id: sec.id,
          name: sec.name,
          type: 'FRAME',
          layoutMode: sec.direction === 'row' ? 'HORIZONTAL' : 'VERTICAL',
          itemSpacing: sec.gap || 0,
          paddingTop: sec.padding?.top || 0,
          paddingRight: sec.padding?.right || 0,
          paddingBottom: sec.padding?.bottom || 0,
          paddingLeft: sec.padding?.left || 0,
          cornerRadius: sec.borderRadius || 0,
          primaryAxisAlignItems: sec.justifyContent === 'space-between' ? 'SPACE_BETWEEN' : sec.justifyContent === 'center' ? 'CENTER' : 'MIN',
          counterAxisAlignItems: sec.alignItems === 'center' ? 'CENTER' : 'MIN',
          fills,
          children
        };
      }

      case 'text': {
        const text = node as TextNode;
        return {
          id: text.id,
          name: text.name,
          type: 'TEXT',
          characters: text.content,
          fills: [{ type: 'SOLID', color: this.hexToFigmaColor(text.style.color || '#000000') }],
          style: {
            fontFamily: text.style.fontFamily,
            fontSize: text.style.fontSize,
            fontWeight: text.style.fontWeight,
            letterSpacing: text.style.letterSpacing,
            textAlignHorizontal: text.style.textAlign === 'center' ? 'CENTER' : 'LEFT'
          }
        };
      }

      case 'image': {
        const img = node as ImageNode;
        return {
          id: img.id,
          name: img.name,
          type: 'RECTANGLE',
          cornerRadius: img.borderRadius || 0,
          fills: [{ type: 'IMAGE', imageRef: img.sourceUrl }]
        };
      }

      case 'shape': {
        const shape = node as ShapeNode;
        const children = (shape.children || []).map(childId => this.convertNode(doc, childId));
        return {
          id: shape.id,
          name: shape.name,
          type: 'RECTANGLE',
          cornerRadius: shape.borderRadius || (shape.shapeType === 'pill' ? 9999 : 0),
          fills: [{ type: 'SOLID', color: this.hexToFigmaColor(shape.fill || '#1E3A8A') }],
          layoutMode: 'HORIZONTAL',
          primaryAxisAlignItems: 'CENTER',
          counterAxisAlignItems: 'CENTER',
          children
        };
      }

      default:
        return { id: nodeId, name: 'Node', type: 'FRAME' };
    }
  }

  private static hexToFigmaColor(hex: string): FigmaColor {
    let cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
      cleanHex = cleanHex.split('').map(c => c + c).join('');
    }
    const num = parseInt(cleanHex, 16);
    return {
      r: ((num >> 16) & 255) / 255,
      g: ((num >> 8) & 255) / 255,
      b: (num & 255) / 255,
      a: 1
    };
  }
}
