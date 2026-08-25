import { DesignDocument, ShapeNode, TextNode, FrameNode } from '../../scene-graph/src/types.js';
import { BrandGuidelinesParser, ParsedBrandGuidelines } from './brand-guidelines-parser.js';

export interface BrandKit {
  id: string;
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    textPrimary: string;
    textSecondary: string;
  };
  typography: {
    fontDisplay: string;
    fontBody: string;
  };
  logoUrl?: string;
  logoText: string;
}

function toBrandKit(guide: ParsedBrandGuidelines): BrandKit {
  return {
    id: guide.brandId,
    name: guide.name,
    colors: {
      primary: guide.themes.light.primary,
      secondary: guide.themes.light.secondary,
      accent: guide.themes.light.accent,
      background: guide.themes.light.background,
      textPrimary: guide.themes.light.textPrimary,
      textSecondary: guide.themes.light.textMuted
    },
    typography: {
      fontDisplay: guide.typography.displayFont,
      fontBody: guide.typography.bodyFont
    },
    logoText: guide.logoText || guide.name.toUpperCase()
  };
}

/**
 * Thin adapter over BrandGuidelinesParser's persistent store (the real,
 * SQLite-backed brand kit data). This class used to hold its own separate
 * hardcoded Record of brand kits — a second, parallel, never-persisted
 * brand system living alongside BrandGuidelinesParser's. Consolidated: both
 * now read/write the same underlying store, just in the two different
 * shapes their respective callers expect (this one for painting a document,
 * BrandGuidelinesParser's richer shape for critique/interpretation).
 */
export class BrandKitService {
  public static listBrandKits(): BrandKit[] {
    return BrandGuidelinesParser.listGuidelines().map(g => toBrandKit(BrandGuidelinesParser.getGuidelines(g.brandId)));
  }

  public static getBrandKit(id: string): BrandKit {
    return toBrandKit(BrandGuidelinesParser.getGuidelines(id));
  }

  public static applyBrandKitToDoc(doc: DesignDocument, kitId: string): DesignDocument {
    const kit = this.getBrandKit(kitId);
    doc.variables.colors.primary = kit.colors.primary;
    doc.variables.colors.secondary = kit.colors.secondary;
    doc.variables.colors.background = kit.colors.background;
    doc.variables.colors.textPrimary = kit.colors.textPrimary;
    doc.variables.colors.textSecondary = kit.colors.textSecondary;
    doc.variables.typography.fontDisplay = kit.typography.fontDisplay;
    doc.variables.typography.fontBody = kit.typography.fontBody;

    const root = doc.nodes[doc.rootFrameId] as FrameNode | undefined;
    if (root) {
      root.background = kit.colors.background;
    }

    for (const node of Object.values(doc.nodes)) {
      if (node.type === 'shape' && (node.name.toLowerCase().includes('cta') || node.name.toLowerCase().includes('button'))) {
        (node as ShapeNode).fill = kit.colors.primary;
      }
      if (node.type === 'text') {
        const textNode = node as TextNode;
        textNode.style.fontFamily = kit.typography.fontBody;
        if (textNode.name.toLowerCase().includes('headline')) {
          textNode.style.color = kit.colors.textPrimary;
          textNode.style.fontFamily = kit.typography.fontDisplay;
        } else if (textNode.name.toLowerCase().includes('subhead')) {
          textNode.style.color = kit.colors.textSecondary;
        } else if (textNode.name.toLowerCase().includes('kicker') || textNode.name.toLowerCase().includes('badge')) {
          textNode.style.color = kit.colors.accent || kit.colors.primary;
        } else if (textNode.name.toLowerCase().includes('logo') && kit.logoText) {
          textNode.content = kit.logoText;
          textNode.style.fontFamily = kit.typography.fontDisplay;
        }
      }
    }

    doc.version += 1;
    doc.metadata.updatedAt = new Date().toISOString();
    return doc;
  }
}
