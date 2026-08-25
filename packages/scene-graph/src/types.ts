/**
 * Atelier Scene Graph Document Model v2.0 (AI-Native Creative Editor)
 *
 * Encodes structured design documents representing canvas frames, sections,
 * text nodes, image nodes, vector shapes, SVGs, groups, design variables, and metadata.
 */

export type NodeType = 'frame' | 'section' | 'text' | 'image' | 'shape' | 'svg' | 'group' | 'component_instance';

export interface BaseNode {
  id: string;
  name: string;
  type: NodeType;
  parentId?: string;

  // Spatial Coordinate & Transform Properties
  x?: number; // Absolute X relative to parent or canvas (px)
  y?: number; // Absolute Y relative to parent or canvas (px)
  width?: number | string; // px or '%' or 'auto'
  height?: number | string; // px or '%' or 'auto'
  rotation?: number; // degrees (0-360)
  opacity?: number; // 0.0 to 1.0 (default 1.0)
  zIndex?: number; // stacking order index
  visible?: boolean; // layer visibility (default true)
  locked?: boolean; // layer lock against edits (default false)
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';

  metadata?: {
    createdBy?: string;
    lastModifiedBy?: string;
    designRole?: string;
    semanticTag?: string;
    customPrompt?: string;
  };
}

export type FlexDirection = 'row' | 'column';
export type FlexAlign = 'flex-start' | 'center' | 'flex-end' | 'stretch';
export type FlexJustify = 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FrameNode extends BaseNode {
  type: 'frame';
  width: number;
  height: number;
  background: string; // Hex or Variable Ref
  borderRadius?: number;
  children: string[]; // Ordered list of top-level child node IDs
}

export interface SectionNode extends BaseNode {
  type: 'section';
  direction: FlexDirection;
  gap: number;
  padding: Padding;
  alignItems: FlexAlign;
  justifyContent: FlexJustify;
  flex?: number | string; // e.g. 1 or 'auto'
  background?: string;
  borderRadius?: number;
  children: string[];
}

export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type TextTransform = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number | string; // e.g. 400, 600, 700, 800
  lineHeight: number; // multiplier, e.g. 1.1 or 1.4
  letterSpacing?: number; // px, e.g. -0.5
  color: string; // Hex or Variable Ref
  textAlign?: TextAlign;
  textTransform?: TextTransform;
}

export interface TextNode extends BaseNode {
  type: 'text';
  content: string;
  style: TextStyle;
  maxWidth?: number | string;
}

export interface ImageNode extends BaseNode {
  type: 'image';
  sourceUrl: string;
  fit: 'cover' | 'contain' | 'fill';
  aspectRatio?: string; // e.g. "16:9", "1:1"
  borderRadius?: number;
  alt?: string;
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  overlay?: {
    color: string;
    opacity: number;
  };
}

export interface ShapeNode extends BaseNode {
  type: 'shape';
  kind: 'rectangle' | 'ellipse' | 'pill' | 'line';
  fill?: string;
  stroke?: {
    color: string;
    width: number;
    dashArray?: number[];
  };
  borderRadius?: number;
  children?: string[]; // for composite button-like containers
}

export interface SvgNode extends BaseNode {
  type: 'svg';
  svgContent: string; // raw SVG markup or path string
  viewBox?: string;
  fill?: string;
  stroke?: {
    color: string;
    width: number;
  };
}

export interface GroupNode extends BaseNode {
  type: 'group';
  children: string[];
  layoutMode?: 'absolute' | 'flex';
}

export type SceneNode = FrameNode | SectionNode | TextNode | ImageNode | ShapeNode | SvgNode | GroupNode;

export interface DesignVariables {
  colors: {
    primary: string;
    secondary: string;
    accent?: string;
    background: string;
    surface: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    [key: string]: string | undefined;
  };
  typography: {
    fontDisplay: string;
    fontBody: string;
    scale: {
      hero: number;
      h1: number;
      h2: number;
      h3: number;
      body: number;
      caption: number;
      button: number;
    };
  };
  spacing: {
    unit: number; // e.g. 8px
    xs: number; // 8
    sm: number; // 16
    md: number; // 24
    lg: number; // 32
    xl: number; // 48
    xxl: number; // 64
  };
  radii: {
    none: number;
    sm: number;
    md: number;
    lg: number;
    full: number;
  };
}

export interface DesignDocument {
  id: string;
  name: string;
  version: number;
  format: {
    name: string; // e.g. "Instagram Feed 4:5"
    width: number; // 1080
    height: number; // 1350
  };
  rootFrameId: string;
  nodes: Record<string, SceneNode>;
  variables: DesignVariables;
  metadata: {
    briefText?: string;
    targetAudience?: string;
    tone?: string[];
    createdAt: string;
    updatedAt: string;
  };
}

export interface CriticIssue {
  id: string;
  category: 'contrast' | 'alignment' | 'spacing' | 'typography' | 'hierarchy' | 'brand' | 'cta' | 'platform';
  severity: 'error' | 'warning' | 'info';
  message: string;
  nodeId?: string;
  currentValue?: any;
  recommendedValue?: any;
  suggestedAction?: {
    toolName: string;
    args: Record<string, any>;
  };
}

export interface RubricScore {
  overallScore: number; // 0-100
  dimensions: {
    hierarchy: number; // 0-100 (20%)
    alignmentSpacing: number; // 0-100 (15%)
    contrast: number; // 0-100 (10%)
    typography: number; // 0-100 (15%)
    balanceWhitespace: number; // 0-100 (10%)
    brandConsistency: number; // 0-100 (15%)
    ctaProminence: number; // 0-100 (10%)
    platformFit: number; // 0-100 (5%)
  };
  issues: CriticIssue[];
  passed: boolean;
  /** Whether hierarchy/balance came from a real vision-model look at the
   *  rendered image, or from a fixed heuristic because no LLM provider was
   *  configured or no rendered image was supplied to evaluate(). */
  visionSource: 'llm' | 'heuristic-fallback';
}
