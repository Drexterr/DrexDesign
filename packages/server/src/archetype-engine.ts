import { DesignDocument } from '../../scene-graph/src/types.js';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { BrandKitService } from './brand-kit-service.js';
import { DesignArchetype } from '../../orchestrator/src/archetype-classifier.js';

export interface SemanticInput {
  headline: string;
  subhead: string;
  ctaText: string;
  brandTagline: string;
  heroImageUrl: string;
}

export class ArchetypeEngine {
  public static buildDocumentForArchetype(
    archetype: DesignArchetype,
    content: SemanticInput,
    brandKitId = 'atelier_calm'
  ): DesignDocument {
    switch (archetype) {
      case 'cyber_brutalist_tech':
        return this.buildCyberBrutalistLayout(content, brandKitId);
      case 'organic_botanical_arch':
        return this.buildOrganicBotanicalLayout(content, brandKitId);
      case 'kinetic_streetwear_drop':
        return this.buildKineticStreetwearLayout(content, brandKitId);
      case 'glassmorphism_glow':
        return this.buildGlassmorphismLayout(content, brandKitId);
      case 'swiss_split_grid':
        return this.buildSwissSplitGridLayout(content, brandKitId);
      case 'magazine_editorial':
      default:
        return this.buildMagazineEditorialLayout(content, brandKitId);
    }
  }

  // 1. Haute Magazine Editorial
  private static buildMagazineEditorialLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Haute Editorial - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Magazine Inset Container',
      direction: 'column',
      padding: { top: 36, right: 36, bottom: 36, left: 36 },
      gap: 18,
      flex: 1,
      justifyContent: 'space-between'
    });

    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Editorial Masthead Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 4, right: 12, bottom: 4, left: 12 }
    });

    toolServer.createText(topBar, `✦  HAUTE ÉDITION  •  ${c.brandTagline || 'ATELIER'}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 4,
      color: '#D4AF37',
      textTransform: 'uppercase'
    }, { name: 'Kicker Badge' });

    toolServer.createText(topBar, 'ISSUE N° 26', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: 2,
      color: '#94A3B8',
      textTransform: 'uppercase'
    }, { name: 'Issue Tag' });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Hero Photography Card',
      height: 640,
      width: '100%',
      borderRadius: 20,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 640,
      borderRadius: 20
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Content Section',
      direction: 'column',
      gap: 18,
      padding: { top: 20, right: 28, bottom: 8, left: 28 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Headline Group',
      direction: 'column',
      gap: 12
    });

    toolServer.createText(textGroup, c.headline, {
      fontFamily: 'Playfair Display',
      fontSize: 58,
      fontWeight: 700,
      lineHeight: 1.08,
      letterSpacing: -1.2,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 22,
      fontWeight: 400,
      lineHeight: 1.45,
      color: '#64748B'
    }, { name: 'Subhead Text' });

    const ctaBar = toolServer.createSection(contentSec, {
      name: 'CTA Bar Section',
      direction: 'row',
      gap: 24,
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 8, right: 0, bottom: 4, left: 0 }
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${c.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'PARIS  •  MILAN  •  NEW YORK', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2.5,
      color: '#94A3B8',
      textTransform: 'uppercase'
    }, { name: 'Brand Logo Text' });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    return finalDoc;
  }

  // 2. Cyber Brutalist Tech
  private static buildCyberBrutalistLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Cyber Brutalist - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Cyber Frame Container',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    // Technical Coordinate Bar
    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Technical Coordinate Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 8, bottom: 0, left: 8 }
    });

    toolServer.createText(topBar, `[LOC: 45.4642° N, 9.1900° E] // ${c.brandTagline || 'SYS.TECH'}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 2,
      color: '#38BDF8', // Cyan Neon
      textTransform: 'uppercase'
    }, { name: 'Coordinate Kicker' });

    toolServer.createText(topBar, '[STATUS: ACTIVE_SPEC]', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 1.5,
      color: '#4ADE80', // Green Neon
      textTransform: 'uppercase'
    }, { name: 'Status Tag' });

    // Floating Hero Hardware Card
    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Hardware Visual Card',
      height: 600,
      width: '100%',
      borderRadius: 16,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Hardware Image',
      fit: 'cover',
      height: 600,
      borderRadius: 16
    });

    // Brutalist High-Contrast Content Section
    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Cyber Content Section',
      direction: 'column',
      gap: 18,
      padding: { top: 16, right: 16, bottom: 8, left: 16 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Cyber Headline Group',
      direction: 'column',
      gap: 12
    });

    toolServer.createText(textGroup, c.headline.toUpperCase(), {
      fontFamily: 'Syne',
      fontSize: 54,
      fontWeight: 800,
      lineHeight: 1.05,
      letterSpacing: -1.5,
      color: '#FFFFFF'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.4,
      color: '#94A3B8'
    }, { name: 'Subhead Text' });

    // Sharp Geometric CTA Bar
    const ctaBar = toolServer.createSection(contentSec, {
      name: 'Cyber CTA Bar',
      direction: 'row',
      gap: 20,
      alignItems: 'center',
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#38BDF8', // Cyan Pop
      height: 64,
      borderRadius: 12
    });

    toolServer.createText(ctaShape, `[ ${c.ctaText.toUpperCase()}  → ]`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 16,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#09090B'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'SPEC // 0048.9', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#64748B'
    }, { name: 'Spec Number' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#09090C';
    return finalDoc;
  }

  // 3. Organic Botanical Arch (Wellness / Skincare / Match / Tea)
  private static buildOrganicBotanicalLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Botanical Arch - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Botanical Inset Container',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Botanical Top Kicker Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 12, bottom: 0, left: 12 }
    });

    toolServer.createText(topBar, `🌿  BOTANICAL HARVEST  •  ${c.brandTagline || 'PURE'}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: 3,
      color: '#064E3B',
      textTransform: 'uppercase'
    }, { name: 'Kicker Badge' });

    toolServer.createText(topBar, '★ 100% RECYCLED & ZERO WASTE', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 1.5,
      color: '#D97706',
      textTransform: 'uppercase'
    }, { name: 'Eco Badge' });

    // Arched Hero Photography Frame
    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Arched Hero Frame',
      height: 620,
      width: '100%',
      borderRadius: 36,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 620,
      borderRadius: 36
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Botanical Content Section',
      direction: 'column',
      gap: 16,
      padding: { top: 16, right: 24, bottom: 8, left: 24 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Botanical Headline Group',
      direction: 'column',
      gap: 10
    });

    toolServer.createText(textGroup, c.headline, {
      fontFamily: 'Cormorant Garamond',
      fontSize: 60,
      fontWeight: 700,
      lineHeight: 1.05,
      letterSpacing: -0.5,
      color: '#064E3B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.45,
      color: '#475569'
    }, { name: 'Subhead Text' });

    const ctaBar = toolServer.createSection(contentSec, {
      name: 'Botanical CTA Bar',
      direction: 'row',
      gap: 20,
      alignItems: 'center',
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#064E3B',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${c.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'NATURE  •  WELLNESS', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2.5,
      color: '#064E3B'
    }, { name: 'Brand Tag' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#F7F5F0';
    return finalDoc;
  }

  // 4. Kinetic Streetwear Drop (Sneakers / Drops / Limited Edition)
  private static buildKineticStreetwearLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Streetwear Drop - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Streetwear Container',
      direction: 'column',
      padding: { top: 40, right: 36, bottom: 40, left: 36 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    // Urgency Drop Banner
    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Drop Urgency Banner',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 8, bottom: 0, left: 8 }
    });

    toolServer.createText(topBar, '⚡ LIMITED DROP  •  001 / 500 PIECES', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 13,
      fontWeight: 800,
      letterSpacing: 2.5,
      color: '#FACC15', // Gold Volt Pop
      textTransform: 'uppercase'
    }, { name: 'Drop Badge' });

    toolServer.createText(topBar, 'GLOBAL RELEASE', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#FFFFFF',
      textTransform: 'uppercase'
    }, { name: 'Release Tag' });

    // Floating Sneaker / Product Card
    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Product Hero Card',
      height: 600,
      width: '100%',
      borderRadius: 24,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Product Image',
      fit: 'cover',
      height: 600,
      borderRadius: 24
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Streetwear Content Section',
      direction: 'column',
      gap: 16,
      padding: { top: 16, right: 16, bottom: 8, left: 16 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Streetwear Headline Group',
      direction: 'column',
      gap: 10
    });

    toolServer.createText(textGroup, c.headline.toUpperCase(), {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 56,
      fontWeight: 800,
      lineHeight: 1.05,
      letterSpacing: -1.8,
      color: '#FFFFFF'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 500,
      lineHeight: 1.4,
      color: '#A1A1AA'
    }, { name: 'Subhead Text' });

    const ctaShape = toolServer.createShape(contentSec, 'pill', {
      name: 'CTA Button',
      fill: '#FACC15', // High-energy volt yellow
      height: 68,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${c.ctaText.toUpperCase()}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 18,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#000000'
    }, { name: 'CTA Label' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#050505';
    return finalDoc;
  }

  // 5. Luminous Glassmorphism (SaaS / AI / Audio Electronics)
  private static buildGlassmorphismLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Luminous Glass - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Glassmorphism Container',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Luminous Kicker Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 8, bottom: 0, left: 8 }
    });

    toolServer.createText(topBar, `✦  NEXT-GEN PLATFORM  •  ${c.brandTagline || 'STUDIO'}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 3,
      color: '#A855F7', // Neon Purple
      textTransform: 'uppercase'
    }, { name: 'Kicker Badge' });

    toolServer.createText(topBar, 'AI POWERED', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#38BDF8',
      textTransform: 'uppercase'
    }, { name: 'AI Badge' });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Luminous Hero Card',
      height: 600,
      width: '100%',
      borderRadius: 24,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 600,
      borderRadius: 24
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Glass Content Section',
      direction: 'column',
      gap: 16,
      padding: { top: 16, right: 20, bottom: 8, left: 20 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Headline Group',
      direction: 'column',
      gap: 10
    });

    toolServer.createText(textGroup, c.headline, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 54,
      fontWeight: 800,
      lineHeight: 1.08,
      letterSpacing: -1.5,
      color: '#FFFFFF'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.4,
      color: '#C084FC'
    }, { name: 'Subhead Text' });

    const ctaBar = toolServer.createSection(contentSec, {
      name: 'Luminous CTA Bar',
      direction: 'row',
      gap: 20,
      alignItems: 'center',
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#8B5CF6',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${c.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'INTELLIGENCE  •  SPEED', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#94A3B8'
    }, { name: 'Meta Tag' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#0B0B14';
    return finalDoc;
  }

  // 6. Swiss Minimalist Split Grid (Architecture / Studio / Furniture)
  private static buildSwissSplitGridLayout(c: SemanticInput, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument(`Swiss Grid - ${c.headline}`);
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Swiss Inset Frame',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Swiss Index Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 8, bottom: 0, left: 8 }
    });

    toolServer.createText(topBar, '01 / DESIGN FORM & FUNCTION', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 3,
      color: '#09090B'
    }, { name: 'Index Text' });

    toolServer.createText(topBar, 'SWISS EDITION', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#64748B'
    }, { name: 'Edition Tag' });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Studio Photo Section',
      height: 600,
      width: '100%',
      borderRadius: 12,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, c.heroImageUrl, {
      name: 'Studio Photo',
      fit: 'cover',
      height: 600,
      borderRadius: 12
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Swiss Content Stack',
      direction: 'column',
      gap: 16,
      padding: { top: 16, right: 16, bottom: 8, left: 16 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Swiss Headline Group',
      direction: 'column',
      gap: 10
    });

    toolServer.createText(textGroup, c.headline, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 54,
      fontWeight: 800,
      lineHeight: 1.08,
      letterSpacing: -1.6,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, c.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.45,
      color: '#475569'
    }, { name: 'Subhead Text' });

    const ctaBar = toolServer.createSection(contentSec, {
      name: 'Swiss CTA Bar',
      direction: 'row',
      gap: 20,
      alignItems: 'center',
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#09090B',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${c.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'ZÜRICH  •  BERLIN', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2,
      color: '#94A3B8'
    }, { name: 'Location Tag' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#F8FAFC';
    return finalDoc;
  }
}
