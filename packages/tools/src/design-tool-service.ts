import {
  DesignDocument,
  FrameNode,
  SectionNode,
  TextNode,
  ImageNode,
  ShapeNode,
  SvgNode,
  GroupNode,
  SceneNode,
  TextStyle,
  Padding,
  DesignVariables,
  FlexDirection,
  FlexAlign,
  FlexJustify,
  NodeType
} from '../../scene-graph/src/types.js';
import { getContrastRatio } from './color-utils.js';

export interface ToolResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  document: DesignDocument;
  version: number;
}

export class DesignToolService {
  private document: DesignDocument;
  private undoStack: DesignDocument[] = [];
  private redoStack: DesignDocument[] = [];
  private maxHistory = 50;

  constructor(initialDoc?: DesignDocument) {
    this.document = initialDoc || this.createDefaultCanvas();
  }

  public createEmptyDocument(name = 'Untitled Design'): DesignDocument {
    return this.createDefaultCanvas(name);
  }

  public createDefaultCanvas(name = 'Untitled Design', width = 1080, height = 1350, bg = '#FAF7F2'): DesignDocument {
    const rootFrameId = 'frame_root';
    const defaultVariables: DesignVariables = {
      colors: {
        primary: '#1E3A8A',
        secondary: '#0D9488',
        accent: '#F59E0B',
        background: bg,
        surface: '#FFFFFF',
        textPrimary: '#111827',
        textSecondary: '#4B5563',
        textMuted: '#9CA3AF'
      },
      typography: {
        fontDisplay: 'Plus Jakarta Sans',
        fontBody: 'Plus Jakarta Sans',
        scale: {
          hero: 64,
          h1: 48,
          h2: 36,
          h3: 28,
          body: 18,
          caption: 14,
          button: 18
        }
      },
      spacing: {
        unit: 8,
        xs: 8,
        sm: 16,
        md: 24,
        lg: 32,
        xl: 48,
        xxl: 64
      },
      radii: {
        none: 0,
        sm: 8,
        md: 16,
        lg: 24,
        full: 9999
      }
    };

    const rootFrame: FrameNode = {
      id: rootFrameId,
      name: 'Canvas Frame',
      type: 'frame',
      width,
      height,
      background: bg,
      visible: true,
      locked: false,
      opacity: 1,
      children: []
    };

    this.document = {
      id: `doc_${Date.now()}`,
      name,
      version: 1,
      format: {
        name: `${width}x${height}`,
        width,
        height
      },
      rootFrameId,
      nodes: {
        [rootFrameId]: rootFrame
      },
      variables: defaultVariables,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    };

    this.undoStack = [];
    this.redoStack = [];
    return this.getDocument();
  }

  public getDocument(): DesignDocument {
    return JSON.parse(JSON.stringify(this.document));
  }

  public getCanvas(): ToolResult<DesignDocument> {
    return {
      success: true,
      data: this.getDocument(),
      document: this.getDocument(),
      version: this.document.version
    };
  }

  public inspectLayer(layerId: string): ToolResult<SceneNode> {
    const node = this.document.nodes[layerId];
    if (!node) {
      return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    }
    return { success: true, data: JSON.parse(JSON.stringify(node)), document: this.getDocument(), version: this.document.version };
  }

  public setCanvasDimensions(width: number, height: number): ToolResult {
    this.pushHistory();
    const root = this.document.nodes[this.document.rootFrameId] as FrameNode;
    if (root) {
      root.width = width;
      root.height = height;
    }
    this.document.format.width = width;
    this.document.format.height = height;
    this.document.format.name = `${width}x${height}`;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setCanvasBackground(bg: string): ToolResult {
    this.pushHistory();
    const root = this.document.nodes[this.document.rootFrameId] as FrameNode;
    if (root) {
      root.background = this.resolveColor(bg);
    }
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 2. LAYER CREATION & UPDATE OPERATIONS
  // ============================================================================

  public createText(
    parentId: string,
    content: string,
    style: Partial<TextStyle> = {},
    options: {
      id?: string;
      name?: string;
      x?: number;
      y?: number;
      width?: number | string;
      height?: number | string;
      rotation?: number;
      opacity?: number;
      zIndex?: number;
      visible?: boolean;
      locked?: boolean;
      maxWidth?: number | string;
    } = {}
  ): ToolResult<string> {
    this.pushHistory();
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const textId = options.id || `text_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const textStyle: TextStyle = {
      fontFamily: style.fontFamily || this.document.variables.typography.fontBody,
      fontSize: style.fontSize || this.document.variables.typography.scale.body,
      fontWeight: style.fontWeight || 400,
      lineHeight: style.lineHeight || 1.4,
      letterSpacing: style.letterSpacing || 0,
      color: this.resolveColor(style.color || this.document.variables.colors.textPrimary),
      textAlign: style.textAlign || 'left',
      textTransform: style.textTransform || 'none'
    };

    const textNode: TextNode = {
      id: textId,
      name: options.name || 'Text Layer',
      type: 'text',
      parentId,
      content,
      style: textStyle,
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      rotation: options.rotation || 0,
      opacity: options.opacity ?? 1,
      zIndex: options.zIndex,
      visible: options.visible ?? true,
      locked: options.locked ?? false,
      maxWidth: options.maxWidth
    };

    this.document.nodes[textId] = textNode;
    this.addChildToParent(parent, textId);
    this.touch();

    return { success: true, data: textId, document: this.getDocument(), version: this.document.version };
  }

  public updateText(layerId: string, updates: { content?: string; style?: Partial<TextStyle>; maxWidth?: number | string }): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node || node.type !== 'text') {
      return { success: false, error: `Text layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    if (updates.content !== undefined) node.content = updates.content;
    if (updates.maxWidth !== undefined) node.maxWidth = updates.maxWidth;
    if (updates.style) {
      node.style = {
        ...node.style,
        ...updates.style,
        color: updates.style.color ? this.resolveColor(updates.style.color) : node.style.color
      };
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public createImage(
    parentId: string,
    sourceUrl: string,
    options: {
      id?: string;
      name?: string;
      x?: number;
      y?: number;
      width?: number | string;
      height?: number | string;
      rotation?: number;
      opacity?: number;
      zIndex?: number;
      visible?: boolean;
      locked?: boolean;
      fit?: 'cover' | 'contain' | 'fill';
      borderRadius?: number;
      overlay?: { color: string; opacity: number };
    } = {}
  ): ToolResult<string> {
    this.pushHistory();
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const imageId = options.id || `image_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const imageNode: ImageNode = {
      id: imageId,
      name: options.name || 'Image Layer',
      type: 'image',
      parentId,
      sourceUrl,
      fit: options.fit || 'cover',
      x: options.x,
      y: options.y,
      width: options.width ?? '100%',
      height: options.height ?? '100%',
      rotation: options.rotation || 0,
      opacity: options.opacity ?? 1,
      zIndex: options.zIndex,
      visible: options.visible ?? true,
      locked: options.locked ?? false,
      borderRadius: options.borderRadius,
      overlay: options.overlay
    };

    this.document.nodes[imageId] = imageNode;
    this.addChildToParent(parent, imageId);
    this.touch();

    return { success: true, data: imageId, document: this.getDocument(), version: this.document.version };
  }

  public updateImage(layerId: string, updates: Partial<ImageNode>): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node || node.type !== 'image') {
      return { success: false, error: `Image layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    Object.assign(node, updates);
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public createShape(
    parentId: string,
    kind: 'rectangle' | 'ellipse' | 'pill' | 'line',
    options: {
      id?: string;
      name?: string;
      x?: number;
      y?: number;
      width?: number | string;
      height?: number | string;
      rotation?: number;
      opacity?: number;
      zIndex?: number;
      visible?: boolean;
      locked?: boolean;
      fill?: string;
      stroke?: { color: string; width: number };
      borderRadius?: number;
    } = {}
  ): ToolResult<string> {
    this.pushHistory();
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const shapeId = options.id || `shape_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const shapeNode: ShapeNode = {
      id: shapeId,
      name: options.name || `${kind.charAt(0).toUpperCase() + kind.slice(1)} Layer`,
      type: 'shape',
      parentId,
      kind,
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      rotation: options.rotation || 0,
      opacity: options.opacity ?? 1,
      zIndex: options.zIndex,
      visible: options.visible ?? true,
      locked: options.locked ?? false,
      fill: options.fill ? this.resolveColor(options.fill) : this.document.variables.colors.primary,
      stroke: options.stroke ? { ...options.stroke, color: this.resolveColor(options.stroke.color) } : undefined,
      borderRadius: options.borderRadius ?? (kind === 'pill' ? 9999 : 0),
      children: []
    };

    this.document.nodes[shapeId] = shapeNode;
    this.addChildToParent(parent, shapeId);
    this.touch();

    return { success: true, data: shapeId, document: this.getDocument(), version: this.document.version };
  }

  public createSvg(
    parentId: string,
    svgContent: string,
    options: {
      id?: string;
      name?: string;
      x?: number;
      y?: number;
      width?: number | string;
      height?: number | string;
      rotation?: number;
      opacity?: number;
      zIndex?: number;
      visible?: boolean;
      locked?: boolean;
      viewBox?: string;
      fill?: string;
      stroke?: { color: string; width: number };
    } = {}
  ): ToolResult<string> {
    this.pushHistory();
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const svgId = options.id || `svg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const svgNode: SvgNode = {
      id: svgId,
      name: options.name || 'SVG Vector',
      type: 'svg',
      parentId,
      svgContent,
      viewBox: options.viewBox || '0 0 24 24',
      x: options.x,
      y: options.y,
      width: options.width || 24,
      height: options.height || 24,
      rotation: options.rotation || 0,
      opacity: options.opacity ?? 1,
      zIndex: options.zIndex,
      visible: options.visible ?? true,
      locked: options.locked ?? false,
      fill: options.fill ? this.resolveColor(options.fill) : undefined,
      stroke: options.stroke ? { ...options.stroke, color: this.resolveColor(options.stroke.color) } : undefined
    };

    this.document.nodes[svgId] = svgNode;
    this.addChildToParent(parent, svgId);
    this.touch();

    return { success: true, data: svgId, document: this.getDocument(), version: this.document.version };
  }

  public createSection(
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
      x?: number;
      y?: number;
      background?: string;
      borderRadius?: number;
      opacity?: number;
      visible?: boolean;
      locked?: boolean;
    } = {}
  ): ToolResult<string> {
    this.pushHistory();
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const sectionId = options.id || `section_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const fullPadding: Padding = {
      top: options.padding?.top ?? 0,
      right: options.padding?.right ?? 0,
      bottom: options.padding?.bottom ?? 0,
      left: options.padding?.left ?? 0
    };

    const sectionNode: SectionNode = {
      id: sectionId,
      name: options.name || 'Layout Section',
      type: 'section',
      parentId,
      direction: options.direction || 'column',
      gap: options.gap ?? 16,
      padding: fullPadding,
      alignItems: options.alignItems || 'flex-start',
      justifyContent: options.justifyContent || 'flex-start',
      flex: options.flex,
      width: options.width,
      height: options.height,
      x: options.x,
      y: options.y,
      background: options.background ? this.resolveColor(options.background) : undefined,
      borderRadius: options.borderRadius,
      opacity: options.opacity ?? 1,
      visible: options.visible ?? true,
      locked: options.locked ?? false,
      children: []
    };

    this.document.nodes[sectionId] = sectionNode;
    this.addChildToParent(parent, sectionId);
    this.touch();

    return { success: true, data: sectionId, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 3. LAYER MANIPULATION & TRANSFORMS
  // ============================================================================

  public moveLayer(layerId: string, x: number, y: number): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    if (node.locked) return { success: false, error: `Layer "${layerId}" is locked`, document: this.getDocument(), version: this.document.version };

    node.x = x;
    node.y = y;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public resizeLayer(layerId: string, width: number | string, height: number | string): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    if (node.locked) return { success: false, error: `Layer "${layerId}" is locked`, document: this.getDocument(), version: this.document.version };

    node.width = width;
    node.height = height;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public rotateLayer(layerId: string, rotation: number): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    if (node.locked) return { success: false, error: `Layer "${layerId}" is locked`, document: this.getDocument(), version: this.document.version };

    node.rotation = (rotation % 360 + 360) % 360;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setOpacity(layerId: string, opacity: number): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };

    node.opacity = Math.max(0, Math.min(1, opacity));
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setVisibility(layerId: string, visible: boolean): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };

    node.visible = visible;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setLocked(layerId: string, locked: boolean): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };

    node.locked = locked;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public deleteLayer(layerId: string): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    if (layerId === this.document.rootFrameId) {
      return { success: false, error: `Cannot delete root canvas frame`, document: this.getDocument(), version: this.document.version };
    }

    // Remove from parent's children list
    if (node.parentId && this.document.nodes[node.parentId]) {
      const parent = this.document.nodes[node.parentId];
      if ('children' in parent && Array.isArray(parent.children)) {
        parent.children = parent.children.filter(id => id !== layerId);
      }
    }

    // Recursively delete all children
    this.deleteNodeRecursive(layerId);
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public duplicateLayer(layerId: string, targetParentId?: string): ToolResult<string> {
    this.pushHistory();
    const original = this.document.nodes[layerId];
    if (!original) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };

    const parentId = targetParentId || original.parentId || this.document.rootFrameId;
    const parent = this.document.nodes[parentId];
    if (!parent) return { success: false, error: `Target parent "${parentId}" not found`, document: this.getDocument(), version: this.document.version };

    const clonedId = this.cloneNodeRecursive(layerId, parentId);
    // Slightly offset coordinate if absolute
    const clonedNode = this.document.nodes[clonedId];
    if (clonedNode && typeof clonedNode.x === 'number' && typeof clonedNode.y === 'number') {
      clonedNode.x += 20;
      clonedNode.y += 20;
    }

    this.touch();
    return { success: true, data: clonedId, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 4. HIERARCHY & REORDERING
  // ============================================================================

  public reorderLayer(
    layerId: string,
    action: 'bring_to_front' | 'send_to_back' | 'move_up' | 'move_down' | 'set_index',
    targetIndex?: number
  ): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node || !node.parentId) return { success: false, error: `Layer "${layerId}" has no valid parent`, document: this.getDocument(), version: this.document.version };

    const parent = this.document.nodes[node.parentId];
    if (!parent || !('children' in parent) || !Array.isArray(parent.children)) {
      return { success: false, error: `Parent "${node.parentId}" cannot hold ordered children`, document: this.getDocument(), version: this.document.version };
    }

    const idx = parent.children.indexOf(layerId);
    if (idx === -1) return { success: false, error: `Layer not found in parent children`, document: this.getDocument(), version: this.document.version };

    parent.children.splice(idx, 1);

    switch (action) {
      case 'bring_to_front':
        parent.children.push(layerId);
        break;
      case 'send_to_back':
        parent.children.unshift(layerId);
        break;
      case 'move_up':
        parent.children.splice(Math.min(parent.children.length, idx + 1), 0, layerId);
        break;
      case 'move_down':
        parent.children.splice(Math.max(0, idx - 1), 0, layerId);
        break;
      case 'set_index':
        const target = typeof targetIndex === 'number' ? Math.max(0, Math.min(parent.children.length, targetIndex)) : idx;
        parent.children.splice(target, 0, layerId);
        break;
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public groupLayers(layerIds: string[], groupName = 'Group'): ToolResult<string> {
    if (!layerIds || layerIds.length < 2) {
      return { success: false, error: `Grouping requires at least 2 layers`, document: this.getDocument(), version: this.document.version };
    }

    this.pushHistory();
    const firstNode = this.document.nodes[layerIds[0]];
    if (!firstNode || !firstNode.parentId) {
      return { success: false, error: `First layer has no parent`, document: this.getDocument(), version: this.document.version };
    }

    const parentId = firstNode.parentId;
    const parent = this.document.nodes[parentId];
    if (!parent || !('children' in parent)) {
      return { success: false, error: `Parent not found`, document: this.getDocument(), version: this.document.version };
    }

    const groupId = `group_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const groupNode: GroupNode = {
      id: groupId,
      name: groupName,
      type: 'group',
      parentId,
      visible: true,
      locked: false,
      opacity: 1,
      children: [...layerIds]
    };

    this.document.nodes[groupId] = groupNode;

    // Remove layerIds from parent and insert groupId
    const firstIdx = parent.children.indexOf(layerIds[0]);
    parent.children = parent.children.filter(id => !layerIds.includes(id));
    parent.children.splice(firstIdx >= 0 ? firstIdx : parent.children.length, 0, groupId);

    // Update parentId on children
    for (const lid of layerIds) {
      const child = this.document.nodes[lid];
      if (child) child.parentId = groupId;
    }

    this.touch();
    return { success: true, data: groupId, document: this.getDocument(), version: this.document.version };
  }

  public ungroupLayers(groupId: string): ToolResult {
    this.pushHistory();
    const group = this.document.nodes[groupId];
    if (!group || group.type !== 'group') {
      return { success: false, error: `Group layer "${groupId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    const parentId = group.parentId || this.document.rootFrameId;
    const parent = this.document.nodes[parentId];
    if (!parent || !('children' in parent)) {
      return { success: false, error: `Parent not found`, document: this.getDocument(), version: this.document.version };
    }

    const groupIdx = parent.children.indexOf(groupId);
    parent.children.splice(groupIdx, 1, ...group.children);

    for (const childId of group.children) {
      const child = this.document.nodes[childId];
      if (child) child.parentId = parentId;
    }

    delete this.document.nodes[groupId];
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 5. ALIGNMENT & SPACING OPERATIONS
  // ============================================================================

  public alignLayers(layerIds: string[], alignment: 'left' | 'center_h' | 'right' | 'top' | 'center_v' | 'bottom'): ToolResult {
    if (layerIds.length === 0) return { success: false, error: 'No layers specified', document: this.getDocument(), version: this.document.version };

    this.pushHistory();
    const nodes = layerIds.map(id => this.document.nodes[id]).filter(Boolean) as SceneNode[];
    if (nodes.length === 0) return { success: false, error: 'Layers not found', document: this.getDocument(), version: this.document.version };

    const bounds = nodes.map(n => ({
      node: n,
      x: typeof n.x === 'number' ? n.x : 0,
      y: typeof n.y === 'number' ? n.y : 0,
      w: typeof n.width === 'number' ? n.width : 100,
      h: typeof n.height === 'number' ? n.height : 100
    }));

    const minX = Math.min(...bounds.map(b => b.x));
    const maxX = Math.max(...bounds.map(b => b.x + b.w));
    const minY = Math.min(...bounds.map(b => b.y));
    const maxY = Math.max(...bounds.map(b => b.y + b.h));
    const centerH = (minX + maxX) / 2;
    const centerV = (minY + maxY) / 2;

    for (const b of bounds) {
      if (alignment === 'left') b.node.x = minX;
      else if (alignment === 'right') b.node.x = maxX - b.w;
      else if (alignment === 'center_h') b.node.x = centerH - b.w / 2;
      else if (alignment === 'top') b.node.y = minY;
      else if (alignment === 'bottom') b.node.y = maxY - b.h;
      else if (alignment === 'center_v') b.node.y = centerV - b.h / 2;
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public distributeLayers(layerIds: string[], axis: 'horizontal' | 'vertical'): ToolResult {
    if (layerIds.length < 3) {
      return { success: false, error: 'Distribution requires at least 3 layers', document: this.getDocument(), version: this.document.version };
    }

    this.pushHistory();
    const nodes = layerIds.map(id => this.document.nodes[id]).filter(Boolean) as SceneNode[];

    if (axis === 'horizontal') {
      nodes.sort((a, b) => (typeof a.x === 'number' ? a.x : 0) - (typeof b.x === 'number' ? b.x : 0));
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const startX = typeof first.x === 'number' ? first.x : 0;
      const endX = typeof last.x === 'number' ? last.x : 0;
      const step = (endX - startX) / (nodes.length - 1);

      nodes.forEach((n, idx) => {
        n.x = Math.round(startX + idx * step);
      });
    } else {
      nodes.sort((a, b) => (typeof a.y === 'number' ? a.y : 0) - (typeof b.y === 'number' ? b.y : 0));
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const startY = typeof first.y === 'number' ? first.y : 0;
      const endY = typeof last.y === 'number' ? last.y : 0;
      const step = (endY - startY) / (nodes.length - 1);

      nodes.forEach((n, idx) => {
        n.y = Math.round(startY + idx * step);
      });
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 6. STYLING & BRAND TOKENS
  // ============================================================================

  public setColor(layerId: string, property: 'color' | 'background' | 'fill', hexOrToken: string): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node) return { success: false, error: `Layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };

    const resolved = this.resolveColor(hexOrToken);

    if (node.type === 'text' && property === 'color') {
      node.style.color = resolved;
    } else if (node.type === 'frame' && property === 'background') {
      node.background = resolved;
    } else if (node.type === 'section' && property === 'background') {
      node.background = resolved;
    } else if (node.type === 'shape' && (property === 'fill' || property === 'background')) {
      node.fill = resolved;
    } else if (node.type === 'svg' && (property === 'fill' || property === 'color')) {
      node.fill = resolved;
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setStyle(layerId: string, styles: Partial<TextStyle>): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[layerId];
    if (!node || node.type !== 'text') {
      return { success: false, error: `Text layer "${layerId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    node.style = {
      ...node.style,
      ...styles,
      color: styles.color ? this.resolveColor(styles.color) : node.style.color
    };

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setSpacing(sectionId: string, gap: number): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[sectionId];
    if (!node || node.type !== 'section') {
      return { success: false, error: `Section "${sectionId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    node.gap = gap;
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public setPadding(nodeId: string, padding: Partial<Padding>): ToolResult {
    this.pushHistory();
    const node = this.document.nodes[nodeId];
    if (!node || node.type !== 'section') {
      return { success: false, error: `Section "${nodeId}" not found`, document: this.getDocument(), version: this.document.version };
    }

    node.padding = {
      top: padding.top ?? node.padding.top,
      right: padding.right ?? node.padding.right,
      bottom: padding.bottom ?? node.padding.bottom,
      left: padding.left ?? node.padding.left
    };
    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public applyBrandStyle(variables: Partial<DesignVariables>): ToolResult {
    this.pushHistory();
    if (variables.colors) {
      this.document.variables.colors = { ...this.document.variables.colors, ...variables.colors };
    }
    if (variables.typography) {
      this.document.variables.typography = { ...this.document.variables.typography, ...variables.typography };
    }
    if (variables.spacing) {
      this.document.variables.spacing = { ...this.document.variables.spacing, ...variables.spacing };
    }
    if (variables.radii) {
      this.document.variables.radii = { ...this.document.variables.radii, ...variables.radii };
    }

    this.touch();
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // 7. UNDO / REDO HISTORY
  // ============================================================================

  public undo(): ToolResult {
    if (this.undoStack.length === 0) {
      return { success: false, error: 'No undo history available', document: this.getDocument(), version: this.document.version };
    }

    this.redoStack.push(this.getDocument());
    this.document = this.undoStack.pop()!;
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  public redo(): ToolResult {
    if (this.redoStack.length === 0) {
      return { success: false, error: 'No redo history available', document: this.getDocument(), version: this.document.version };
    }

    this.undoStack.push(this.getDocument());
    this.document = this.redoStack.pop()!;
    return { success: true, document: this.getDocument(), version: this.document.version };
  }

  // ============================================================================
  // INTERNAL HELPERS
  // ============================================================================

  public resolveColor(color: string): string {
    if (color.startsWith('var:')) {
      const token = color.replace('var:', '');
      return this.document.variables.colors[token] || '#000000';
    }
    return color;
  }

  private pushHistory(): void {
    this.undoStack.push(this.getDocument());
    if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    this.redoStack = [];
  }

  private touch(): void {
    this.document.version += 1;
    this.document.metadata.updatedAt = new Date().toISOString();
  }

  private addChildToParent(parent: SceneNode, childId: string): void {
    if ('children' in parent && Array.isArray(parent.children)) {
      parent.children.push(childId);
    }
  }

  private deleteNodeRecursive(nodeId: string): void {
    const node = this.document.nodes[nodeId];
    if (!node) return;

    if ('children' in node && Array.isArray(node.children)) {
      for (const childId of [...node.children]) {
        this.deleteNodeRecursive(childId);
      }
    }
    delete this.document.nodes[nodeId];
  }

  private cloneNodeRecursive(nodeId: string, newParentId: string): string {
    const original = this.document.nodes[nodeId];
    if (!original) return '';

    const newId = `${original.type}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const cloned = JSON.parse(JSON.stringify(original)) as SceneNode;
    cloned.id = newId;
    cloned.name = `${original.name} (Copy)`;
    cloned.parentId = newParentId;

    this.document.nodes[newId] = cloned;

    const parent = this.document.nodes[newParentId];
    if (parent && 'children' in parent && Array.isArray(parent.children)) {
      parent.children.push(newId);
    }

    if ('children' in cloned && Array.isArray(cloned.children)) {
      const originalChildren = [...cloned.children];
      cloned.children = [];
      for (const childId of originalChildren) {
        this.cloneNodeRecursive(childId, newId);
      }
    }

    return newId;
  }
}
