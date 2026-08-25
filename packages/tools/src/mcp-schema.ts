/**
 * Standard MCP Tool Definitions & JSON Schemas for Creative Editor
 *
 * Defines the structured tool schemas exposed to Claude and Claude Code
 * via Model Context Protocol (MCP) to operate the creative editor.
 */

export interface McpToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export const MCP_DESIGN_TOOLS: McpToolDefinition[] = [
  {
    name: 'create_canvas',
    description: 'Initializes a new blank creative design canvas with specified dimensions and background.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Name of the design project' },
        width: { type: 'number', description: 'Canvas width in pixels (e.g. 1080 for Instagram)' },
        height: { type: 'number', description: 'Canvas height in pixels (e.g. 1350 for 4:5 post)' },
        background: { type: 'string', description: 'Background hex color or variable reference (e.g. #FAF7F2)' }
      },
      required: ['width', 'height']
    }
  },
  {
    name: 'get_canvas',
    description: 'Returns the full structured JSON scene graph of the current canvas, including all layers and variables.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'inspect_layer',
    description: 'Returns detailed spatial and styling properties for a specific layer ID.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'The unique ID of the layer to inspect' }
      },
      required: ['layerId']
    }
  },
  {
    name: 'set_canvas_dimensions',
    description: 'Resizes the canvas dimensions (e.g. when adapting between format aspect ratios).',
    parameters: {
      type: 'object',
      properties: {
        width: { type: 'number', description: 'Target width in pixels' },
        height: { type: 'number', description: 'Target height in pixels' }
      },
      required: ['width', 'height']
    }
  },
  {
    name: 'set_canvas_background',
    description: 'Updates the background color of the root canvas frame.',
    parameters: {
      type: 'object',
      properties: {
        background: { type: 'string', description: 'Hex color or token reference (e.g. #09090C or var:background)' }
      },
      required: ['background']
    }
  },
  {
    name: 'create_text',
    description: 'Creates an editable text layer on the canvas or within a parent section/group.',
    parameters: {
      type: 'object',
      properties: {
        parentId: { type: 'string', description: 'Parent node ID (root frame, section, or group)' },
        content: { type: 'string', description: 'Text string content to display' },
        fontFamily: { type: 'string', description: 'Font family (e.g. "Playfair Display", "Plus Jakarta Sans", "Syne")' },
        fontSize: { type: 'number', description: 'Font size in pixels' },
        fontWeight: { type: 'string', description: 'Font weight (e.g. 400, 600, 700, 800)' },
        color: { type: 'string', description: 'Hex color or token (e.g. #FFFFFF or var:textPrimary)' },
        lineHeight: { type: 'number', description: 'Line height multiplier (e.g. 1.2 or 1.4)' },
        letterSpacing: { type: 'number', description: 'Letter spacing in pixels (e.g. -0.5 or 1)' },
        textAlign: { type: 'string', enum: ['left', 'center', 'right', 'justify'], description: 'Text alignment' },
        textTransform: { type: 'string', enum: ['none', 'uppercase', 'lowercase', 'capitalize'], description: 'Text capitalization' },
        x: { type: 'number', description: 'Absolute X position in pixels' },
        y: { type: 'number', description: 'Absolute Y position in pixels' },
        maxWidth: { type: 'number', description: 'Maximum text wrap width in pixels' },
        name: { type: 'string', description: 'Layer name in layer tree' }
      },
      required: ['parentId', 'content']
    }
  },
  {
    name: 'update_text',
    description: 'Updates text content, typography, font size, or styling of an existing text layer.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Text layer ID to update' },
        content: { type: 'string', description: 'New text content' },
        fontSize: { type: 'number', description: 'New font size in pixels' },
        color: { type: 'string', description: 'New text color' },
        fontFamily: { type: 'string', description: 'New font family' },
        fontWeight: { type: 'string', description: 'New font weight' },
        lineHeight: { type: 'number', description: 'New line height' },
        textAlign: { type: 'string', enum: ['left', 'center', 'right', 'justify'] }
      },
      required: ['layerId']
    }
  },
  {
    name: 'create_image',
    description: 'Places an image layer on the canvas from an asset URL or generated image.',
    parameters: {
      type: 'object',
      properties: {
        parentId: { type: 'string', description: 'Parent node ID' },
        sourceUrl: { type: 'string', description: 'Asset image URL or path' },
        x: { type: 'number', description: 'Absolute X position in pixels' },
        y: { type: 'number', description: 'Absolute Y position in pixels' },
        width: { type: 'number', description: 'Width in pixels' },
        height: { type: 'number', description: 'Height in pixels' },
        fit: { type: 'string', enum: ['cover', 'contain', 'fill'], description: 'Object fit mode' },
        borderRadius: { type: 'number', description: 'Corner border radius in pixels' },
        name: { type: 'string', description: 'Layer name' }
      },
      required: ['parentId', 'sourceUrl']
    }
  },
  {
    name: 'create_shape',
    description: 'Creates a vector geometric shape layer (rectangle, ellipse, pill, line).',
    parameters: {
      type: 'object',
      properties: {
        parentId: { type: 'string', description: 'Parent node ID' },
        kind: { type: 'string', enum: ['rectangle', 'ellipse', 'pill', 'line'], description: 'Shape geometry' },
        x: { type: 'number', description: 'Absolute X position in pixels' },
        y: { type: 'number', description: 'Absolute Y position in pixels' },
        width: { type: 'number', description: 'Width in pixels' },
        height: { type: 'number', description: 'Height in pixels' },
        fill: { type: 'string', description: 'Fill hex color or token' },
        strokeColor: { type: 'string', description: 'Stroke border color' },
        strokeWidth: { type: 'number', description: 'Stroke border width in pixels' },
        borderRadius: { type: 'number', description: 'Border radius' },
        name: { type: 'string', description: 'Layer name' }
      },
      required: ['parentId', 'kind']
    }
  },
  {
    name: 'create_svg',
    description: 'Creates an SVG vector graphic layer from raw SVG markup or path string.',
    parameters: {
      type: 'object',
      properties: {
        parentId: { type: 'string', description: 'Parent node ID' },
        svgContent: { type: 'string', description: 'Raw SVG markup or SVG path string' },
        viewBox: { type: 'string', description: 'SVG viewBox (e.g. "0 0 24 24")' },
        x: { type: 'number', description: 'Absolute X position' },
        y: { type: 'number', description: 'Absolute Y position' },
        width: { type: 'number', description: 'Width in pixels' },
        height: { type: 'number', description: 'Height in pixels' },
        fill: { type: 'string', description: 'Fill color' },
        name: { type: 'string', description: 'Layer name' }
      },
      required: ['parentId', 'svgContent']
    }
  },
  {
    name: 'move_layer',
    description: 'Moves a layer to specific X and Y coordinates on the canvas.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'ID of the layer to move' },
        x: { type: 'number', description: 'New X position in pixels' },
        y: { type: 'number', description: 'New Y position in pixels' }
      },
      required: ['layerId', 'x', 'y']
    }
  },
  {
    name: 'resize_layer',
    description: 'Resizes a layer to specific width and height dimensions.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'ID of the layer to resize' },
        width: { type: 'number', description: 'New width in pixels' },
        height: { type: 'number', description: 'New height in pixels' }
      },
      required: ['layerId', 'width', 'height']
    }
  },
  {
    name: 'rotate_layer',
    description: 'Rotates a layer by a specified angle in degrees.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'ID of the layer to rotate' },
        rotation: { type: 'number', description: 'Rotation angle in degrees (0 to 360)' }
      },
      required: ['layerId', 'rotation']
    }
  },
  {
    name: 'set_opacity',
    description: 'Sets the opacity of a layer (0.0 fully transparent to 1.0 fully opaque).',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID' },
        opacity: { type: 'number', description: 'Opacity from 0.0 to 1.0' }
      },
      required: ['layerId', 'opacity']
    }
  },
  {
    name: 'set_visibility',
    description: 'Toggles layer visibility on or off.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID' },
        visible: { type: 'boolean', description: 'True to show, false to hide' }
      },
      required: ['layerId', 'visible']
    }
  },
  {
    name: 'set_locked',
    description: 'Locks or unlocks a layer to protect it against accidental edits.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID' },
        locked: { type: 'boolean', description: 'True to lock, false to unlock' }
      },
      required: ['layerId', 'locked']
    }
  },
  {
    name: 'reorder_layer',
    description: 'Changes the stacking z-index order of a layer within its parent.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID to reorder' },
        action: {
          type: 'string',
          enum: ['bring_to_front', 'send_to_back', 'move_up', 'move_down', 'set_index'],
          description: 'Reordering action'
        },
        targetIndex: { type: 'number', description: 'Target index if action is set_index' }
      },
      required: ['layerId', 'action']
    }
  },
  {
    name: 'group_layers',
    description: 'Groups multiple layers together into a composite Group container.',
    parameters: {
      type: 'object',
      properties: {
        layerIds: { type: 'array', items: { type: 'string' }, description: 'List of layer IDs to group' },
        groupName: { type: 'string', description: 'Name of the created group' }
      },
      required: ['layerIds']
    }
  },
  {
    name: 'ungroup_layers',
    description: 'Dissolves a group and moves all child layers back to the parent container.',
    parameters: {
      type: 'object',
      properties: {
        groupId: { type: 'string', description: 'Group layer ID to dissolve' }
      },
      required: ['groupId']
    }
  },
  {
    name: 'align_layers',
    description: 'Aligns multiple selected layers relative to their combined bounding box.',
    parameters: {
      type: 'object',
      properties: {
        layerIds: { type: 'array', items: { type: 'string' }, description: 'List of layer IDs to align' },
        alignment: {
          type: 'string',
          enum: ['left', 'center_h', 'right', 'top', 'center_v', 'bottom'],
          description: 'Alignment edge or axis'
        }
      },
      required: ['layerIds', 'alignment']
    }
  },
  {
    name: 'distribute_layers',
    description: 'Evenly distributes spacing between 3 or more layers along an axis.',
    parameters: {
      type: 'object',
      properties: {
        layerIds: { type: 'array', items: { type: 'string' }, description: 'List of layer IDs (minimum 3)' },
        axis: { type: 'string', enum: ['horizontal', 'vertical'], description: 'Distribution axis' }
      },
      required: ['layerIds', 'axis']
    }
  },
  {
    name: 'set_color',
    description: 'Applies a color or token reference to a layer property (color, background, or fill).',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID' },
        property: { type: 'string', enum: ['color', 'background', 'fill'], description: 'Color property to set' },
        colorValue: { type: 'string', description: 'Hex color or token (e.g. "#1E3A8A" or "var:primary")' }
      },
      required: ['layerId', 'property', 'colorValue']
    }
  },
  {
    name: 'set_spacing',
    description: 'Sets the gap (spacing between children) of a layout section, e.g. to conform to an 8px rhythm.',
    parameters: {
      type: 'object',
      properties: {
        sectionId: { type: 'string', description: 'Section layer ID' },
        gap: { type: 'number', description: 'Gap in pixels between children' }
      },
      required: ['sectionId', 'gap']
    }
  },
  {
    name: 'set_padding',
    description: 'Sets the internal padding (top/right/bottom/left) of a layout section.',
    parameters: {
      type: 'object',
      properties: {
        nodeId: { type: 'string', description: 'Section layer ID' },
        padding: {
          type: 'object',
          description: 'Padding overrides — any subset of top/right/bottom/left in pixels',
          properties: {
            top: { type: 'number' },
            right: { type: 'number' },
            bottom: { type: 'number' },
            left: { type: 'number' }
          }
        }
      },
      required: ['nodeId', 'padding']
    }
  },
  {
    name: 'apply_brand_style',
    description: 'Applies brand variables (colors, typography scales, spacing, radii) to the canvas. Pass brandId to pull a saved brand kit (see list_brand_kits/get_brand_kit) rather than specifying colors/typography by hand.',
    parameters: {
      type: 'object',
      properties: {
        brandId: { type: 'string', description: 'ID of a saved brand kit to apply — looked up via list_brand_kits/get_brand_kit. Takes precedence over inline colors/typography if both given.' },
        colors: { type: 'object', description: 'Brand color token overrides (used only if brandId is omitted)' },
        typography: { type: 'object', description: 'Brand font families and scale overrides (used only if brandId is omitted)' }
      }
    }
  },
  {
    name: 'list_brand_kits',
    description: 'Lists every saved brand kit (both the two built-in starting presets and any real ones a user has described/saved) so you can check whether one already exists before asking the operator to describe their brand or designing without one.',
    parameters: { type: 'object', properties: {} }
  },
  {
    name: 'get_brand_kit',
    description: 'Fetches the full detail of one saved brand kit — colors, fonts, tone/voice keywords, do/don\'t rules, and (if it was AI-interpreted) the genre summary of what the brand is.',
    parameters: {
      type: 'object',
      properties: { brandId: { type: 'string', description: 'Brand kit ID, from list_brand_kits' } },
      required: ['brandId']
    }
  },
  {
    name: 'save_brand_kit',
    description: 'Saves a brand kit for reuse in every future design for this brand. Two ways to call it: (1) pass `description` — free text describing what the brand/product actually is (industry, audience, feel) — and this interprets it into a full color/typography/voice identity using a real LLM, the way a brand designer would read a client brief; requires an LLM provider to be configured, and fails clearly if none is available rather than guessing. (2) pass explicit `colors`/`displayFont`/`bodyFont`/etc. yourself if the operator already told you exactly what they want. Either way, the result is persisted under brandId and shows up in list_brand_kits from then on.',
    parameters: {
      type: 'object',
      properties: {
        brandId: { type: 'string', description: 'Slug to save this kit under, e.g. "acme_journaling_app"' },
        name: { type: 'string', description: 'Human-readable brand name' },
        description: { type: 'string', description: 'Free-text brand description to interpret via LLM (industry, audience, tone) — omit if supplying explicit fields instead' },
        colors: {
          type: 'object',
          description: 'Explicit palette (only used if description is omitted): primary, secondary, accent, background, surface, textPrimary, textMuted, all hex'
        },
        displayFont: { type: 'string', enum: ['Plus Jakarta Sans', 'Playfair Display', 'Cormorant Garamond', 'Bodoni Moda', 'Syne', 'Inter'], description: 'Explicit heading font (only used if description is omitted)' },
        bodyFont: { type: 'string', enum: ['Plus Jakarta Sans', 'Playfair Display', 'Cormorant Garamond', 'Bodoni Moda', 'Syne', 'Inter'], description: 'Explicit body font (only used if description is omitted)' },
        voiceKeywords: { type: 'array', items: { type: 'string' }, description: 'Tone/voice words (only used if description is omitted)' }
      },
      required: ['brandId']
    }
  },
  {
    name: 'duplicate_layer',
    description: 'Duplicates an existing layer and all its nested children.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID to duplicate' },
        targetParentId: { type: 'string', description: 'Optional target parent ID' }
      },
      required: ['layerId']
    }
  },
  {
    name: 'delete_layer',
    description: 'Removes a layer and its children from the canvas.',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'Layer ID to delete' }
      },
      required: ['layerId']
    }
  },
  {
    name: 'search_assets',
    description: 'Searches the asset library for photography, logos, icons, badges, and textures.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search term (e.g. "watch", "logo", "serum", "badge")' },
        type: { type: 'string', enum: ['image', 'vector', 'logo', 'icon', 'badge', 'texture'], description: 'Asset type filter' }
      },
      required: ['query']
    }
  },
  {
    name: 'upload_asset',
    description: 'PREFERRED way to bring imagery into a design. Registers an image the calling agent has already generated — using its own image capability (a skill, a connected tool, or the operator\'s own Claude/Gemini/ChatGPT subscription used directly) — as a reusable asset. DrexDesign never calls an image-provider API or holds an image-provider API key itself; the agent generates the pixels and hands them here as base64. Follow with place_asset to put it on the canvas.',
    parameters: {
      type: 'object',
      properties: {
        imageBase64: { type: 'string', description: 'Raw image bytes, base64-encoded (a data: URI prefix is also accepted and stripped)' },
        mimeType: { type: 'string', enum: ['image/png', 'image/jpeg', 'image/webp'], description: 'Defaults to image/png' },
        name: { type: 'string', description: 'Human-readable asset name' },
        prompt: { type: 'string', description: 'What was asked for, for provenance/search' },
        width: { type: 'number', description: 'Image width in pixels, if known' },
        height: { type: 'number', description: 'Image height in pixels, if known' },
        type: { type: 'string', enum: ['image', 'vector', 'logo', 'icon', 'badge', 'texture'], description: 'Asset category, defaults to image' }
      },
      required: ['imageBase64']
    }
  },
  {
    name: 'generate_asset',
    description: 'Headless fallback ONLY — generates via a free public proxy (image.pollinations.ai), used when no interactive agent is available to generate the image itself (e.g. an automated/webhook-triggered campaign). In an interactive session, generate the image yourself and call upload_asset instead; that path uses the operator\'s own subscription/capability rather than this proxy.',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Visual asset prompt description' },
        type: { type: 'string', enum: ['image', 'badge', 'icon', 'logo'], description: 'Asset type to generate' },
        aspectRatio: { type: 'string', enum: ['1:1', '4:5', '16:9', '9:16'], description: 'Aspect ratio for images' }
      },
      required: ['prompt']
    }
  },
  {
    name: 'place_asset',
    description: 'Places an asset from the asset library directly onto the canvas as an editable layer.',
    parameters: {
      type: 'object',
      properties: {
        assetId: { type: 'string', description: 'Unique asset ID from the asset library' },
        parentId: { type: 'string', description: 'Parent node ID' },
        x: { type: 'number', description: 'X position in pixels' },
        y: { type: 'number', description: 'Y position in pixels' },
        width: { type: 'number', description: 'Width in pixels' },
        height: { type: 'number', description: 'Height in pixels' }
      },
      required: ['assetId', 'parentId']
    }
  },
  {
    name: 'render_preview',
    description: 'Renders the current canvas state to a PNG and returns its URL, without mutating the document. Use this to look at the design before deciding on the next edit. Renders at 2x device scale by default (crisp/HD, matching what export_design ships) — pass scale:1 only if you specifically need a smaller/faster render.',
    parameters: {
      type: 'object',
      properties: {
        scale: { type: 'number', description: 'Render scale factor (default 2 — HD). Pass 1 for a faster, lower-fidelity render, or 3 to match export_design\'s png_3x print-grade output.' }
      }
    }
  },
  {
    name: 'assess_image_opportunity',
    description: 'Judges whether the CURRENT design (as it stands right now, no image on it) would genuinely be stronger with a supporting photo/illustration, or already works as pure typography/composition — an actual compositional call, not "does it have an image yet". Use this before deciding whether to bother the operator with an image request. With an LLM configured it renders the design and makes a real visual judgment; without one it falls back to an honest structural heuristic (rough canvas-coverage estimate) and says so via `source`. Returns a ready-to-use suggestedDescription you can put directly in front of the operator if needsImage is true — never insert an image without asking first.',
    parameters: {
      type: 'object',
      properties: {
        briefText: { type: 'string', description: 'The original creative brief, if available — sharpens the judgment' }
      }
    }
  },
  {
    name: 'export_design',
    description: 'Exports the current design as a finished deliverable — structured JSON, a Figma-shaped JSON document, standalone HTML, or a high-resolution PNG (2x/3x). Use this for the final handoff, not for in-progress preview (use render_preview for that).',
    parameters: {
      type: 'object',
      properties: {
        format: { type: 'string', enum: ['json', 'figma', 'html', 'png_2x', 'png_3x'], description: 'Export format, defaults to png_2x' }
      }
    }
  },
  {
    name: 'undo',
    description: 'Reverts the canvas to the previous document state in history.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'redo',
    description: 'Re-applies the next undone mutation in history.',
    parameters: {
      type: 'object',
      properties: {}
    }
  }
];
