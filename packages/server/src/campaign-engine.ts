import { DesignDocument, TextNode, ImageNode, ShapeNode, SectionNode } from '../../scene-graph/src/types.js';
import { FORMAT_PRESETS, FormatSpec } from '../../scene-graph/src/format-specs.js';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { BrandKitService } from './brand-kit-service.js';

export interface DerivedCampaignFormat {
  formatId: string;
  spec: FormatSpec;
  document: DesignDocument;
}

export class CampaignEngine {
  public static deriveAllFormats(masterDoc: DesignDocument, brandKitId = 'atelier_calm'): DerivedCampaignFormat[] {
    const semanticContent = this.extractSemanticContent(masterDoc);
    const results: DerivedCampaignFormat[] = [];

    // 1. Instagram Feed (4:5) - Master Standard
    results.push({
      formatId: 'instagram_4_5',
      spec: FORMAT_PRESETS.instagram_4_5,
      document: JSON.parse(JSON.stringify(masterDoc))
    });

    // 2. Story / Reels (9:16 Vertical Safe Zones)
    results.push({
      formatId: 'story_9_16',
      spec: FORMAT_PRESETS.story_9_16,
      document: this.buildStoryFormat(semanticContent, brandKitId)
    });

    // 3. Square Feed (1:1 Compact)
    results.push({
      formatId: 'square_1_1',
      spec: FORMAT_PRESETS.square_1_1,
      document: this.buildSquareFormat(semanticContent, brandKitId)
    });

    // 4. LinkedIn / X Landscape (1.91:1 Horizontal Split)
    results.push({
      formatId: 'linkedin_1_91_1',
      spec: FORMAT_PRESETS.linkedin_1_91_1,
      document: this.buildLandscapeFormat(semanticContent, brandKitId)
    });

    return results;
  }

  private static extractSemanticContent(doc: DesignDocument) {
    let headline = 'Hydration, elevated and pure.';
    let subhead = 'Crafted from surgical-grade recycled steel.';
    let ctaText = 'Shop Sustainable';
    let brandTagline = 'ATELIER';
    let heroImageUrl = 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1080&q=80';

    for (const node of Object.values(doc.nodes)) {
      if (node.type === 'text') {
        const name = node.name.toLowerCase();
        if (name.includes('headline')) headline = node.content;
        else if (name.includes('subhead')) subhead = node.content;
        else if (name.includes('cta')) ctaText = node.content;
        else if (name.includes('brand') || name.includes('logo')) brandTagline = node.content;
      } else if (node.type === 'image') {
        heroImageUrl = (node as ImageNode).sourceUrl;
      }
    }

    return { headline, subhead, ctaText, brandTagline, heroImageUrl };
  }

  // 9:16 Story Format (Luxury Editorial with Top Kicker, Hero and Floating Card)
  private static buildStoryFormat(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    const doc = toolServer.createDefaultCanvas('Campaign - 9:16 Story', 1080, 1920);
    const rootId = doc.rootFrameId;

    // Top Safe Zone Bar (260px offset)
    const topBarId = toolServer.createSection(rootId, {
      name: 'Story Top Safe Zone Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 260, right: 64, bottom: 20, left: 64 }
    });

    toolServer.createText(topBarId, `✦  HAUTE STORY  •  ${content.brandTagline}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 13,
      fontWeight: 800,
      letterSpacing: 4,
      color: '#D4AF37',
      textTransform: 'uppercase'
    }, { name: 'Brand Tagline Text' });

    // Floating Hero Image Card (960px height)
    const heroSecId = toolServer.createSection(rootId, {
      name: 'Story Hero Image Section',
      height: 960,
      width: '100%',
      padding: { top: 12, right: 48, bottom: 12, left: 48 }
    });

    toolServer.createImage(heroSecId, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 960,
      borderRadius: 24
    });

    // Bottom Content Stack (Inside bottom safe zone)
    const bottomContentSec = toolServer.createSection(rootId, {
      name: 'Story Bottom Content Section',
      direction: 'column',
      gap: 20,
      padding: { top: 32, right: 64, bottom: 260, left: 64 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(bottomContentSec, {
      name: 'Story Headline Group',
      direction: 'column',
      gap: 12,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Playfair Display',
      fontSize: 60,
      fontWeight: 700,
      lineHeight: 1.08,
      letterSpacing: -1,
      color: '#FFFFFF'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 24,
      fontWeight: 400,
      lineHeight: 1.4,
      color: '#CBD5E1'
    }, { name: 'Subhead Text' });

    const ctaShape = toolServer.createShape(bottomContentSec, 'pill', {
      name: 'CTA Button',
      fill: '#FFFFFF',
      height: 74,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 800,
      letterSpacing: 1.5,
      color: '#09090B'
    }, { name: 'CTA Label' });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    finalDoc.nodes[rootId].background = '#08080A';
    return finalDoc;
  }

  // 1:1 Square Feed Format (Compact luxury balance)
  private static buildSquareFormat(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    const doc = toolServer.createDefaultCanvas('Campaign - 1:1 Square', 1080, 1080);
    const rootId = doc.rootFrameId;

    const mainWrapperId = toolServer.createSection(rootId, {
      name: 'Square Inset Container',
      direction: 'column',
      padding: { top: 28, right: 28, bottom: 28, left: 28 },
      gap: 16,
      flex: 1,
      justifyContent: 'space-between'
    });

    const heroSecId = toolServer.createSection(mainWrapperId, {
      name: 'Square Hero Image Section',
      height: 480,
      width: '100%',
      borderRadius: 18,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSecId, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 480,
      borderRadius: 18
    });

    const contentSecId = toolServer.createSection(mainWrapperId, {
      name: 'Square Content Section',
      direction: 'column',
      gap: 14,
      padding: { top: 16, right: 24, bottom: 8, left: 24 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSecId, {
      name: 'Headline Group',
      direction: 'column',
      gap: 8,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Playfair Display',
      fontSize: 48,
      fontWeight: 700,
      lineHeight: 1.1,
      letterSpacing: -1,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.35,
      color: '#64748B'
    }, { name: 'Subhead Text' });

    const ctaBarId = toolServer.createSection(contentSecId, {
      name: 'CTA Bar Section',
      direction: 'row',
      gap: 20,
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 8, right: 0, bottom: 0, left: 0 }
    });

    const ctaShape = toolServer.createShape(ctaBarId, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 58,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBarId, 'ATELIER  •  ÉDITION', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 2.5,
      color: '#94A3B8'
    }, { name: 'Brand Logo Text' });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    return finalDoc;
  }

  // 1.91:1 LinkedIn / Landscape Format (Editorial Horizontal Split)
  private static buildLandscapeFormat(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    const doc = toolServer.createDefaultCanvas('Campaign - 1.91:1 Landscape', 1200, 628);
    const rootId = doc.rootFrameId;

    const splitRowId = toolServer.createSection(rootId, {
      name: 'Landscape Split Row',
      direction: 'row',
      gap: 0,
      height: 628,
      width: '100%',
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    // Left Column: Editorial Typography & CTA
    const leftColId = toolServer.createSection(splitRowId, {
      name: 'Landscape Left Column',
      direction: 'column',
      width: 580,
      height: 628,
      gap: 20,
      padding: { top: 60, right: 48, bottom: 60, left: 60 },
      justifyContent: 'space-between'
    });

    toolServer.createText(leftColId, `✦  HAUTE ÉDITION  •  ${content.brandTagline}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 3.5,
      color: '#D4AF37'
    }, { name: 'Brand Tagline Text' });

    const textGroup = toolServer.createSection(leftColId, {
      name: 'Headline Group',
      direction: 'column',
      gap: 12,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Playfair Display',
      fontSize: 46,
      fontWeight: 700,
      lineHeight: 1.1,
      letterSpacing: -1,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.4,
      color: '#64748B'
    }, { name: 'Subhead Text' });

    const ctaShape = toolServer.createShape(leftColId, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 56,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    // Right Column: Full-Bleed Image
    const rightColId = toolServer.createSection(splitRowId, {
      name: 'Landscape Right Column',
      width: 620,
      height: 628,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(rightColId, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 628,
      width: 620
    });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    return finalDoc;
  }
}
