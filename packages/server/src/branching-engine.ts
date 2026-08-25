import { DesignDocument, SceneNode, TextNode, ImageNode, ShapeNode, SectionNode } from '../../scene-graph/src/types.js';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { BrandKitService } from './brand-kit-service.js';

export interface LayoutAlternative {
  branchId: string;
  name: string;
  description: string;
  document: DesignDocument;
}

export interface DesignDiff {
  changedNodeIds: string[];
  addedNodes: string[];
  removedNodes: string[];
  propertyChanges: Array<{
    nodeId: string;
    nodeName: string;
    property: string;
    oldValue: any;
    newValue: any;
  }>;
  plainLanguageSummary: string[];
}

export class BranchingEngine {
  public static generateAlternatives(baseDoc: DesignDocument, brandKitId = 'atelier_calm'): LayoutAlternative[] {
    const semanticContent = this.extractSemanticContent(baseDoc);
    const alternatives: LayoutAlternative[] = [];

    // Alternative 1: Haute Editorial Inset (Playfair Display + Champagne Gold Accent)
    alternatives.push({
      branchId: 'branch_haute_editorial',
      name: 'Haute Editorial Inset',
      description: 'Luxury editorial serif typography with champagne gold micro-kicker and floating card.',
      document: this.buildHauteEditorialLayout(semanticContent, brandKitId)
    });

    // Alternative 2: Onyx Noir Luxe (Deep Obsidian + Bold Contrast)
    alternatives.push({
      branchId: 'branch_onyx_noir',
      name: 'Onyx Noir Luxe',
      description: 'Deep obsidian luxury dark aesthetic with high-contrast monochrome and gold pop.',
      document: this.buildOnyxNoirLayout(semanticContent, brandKitId)
    });

    // Alternative 3: Minimalist Asymmetric Studio (Offset Hero + Clean Micro-Rhythm)
    alternatives.push({
      branchId: 'branch_asymmetric_studio',
      name: 'Minimalist Studio Balance',
      description: 'Asymmetric white space with high-end editorial rhythm and prominent hero visual.',
      document: this.buildAsymmetricStudioLayout(semanticContent, brandKitId)
    });

    return alternatives;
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

  // Branch 1: Haute Editorial Inset
  private static buildHauteEditorialLayout(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Haute Editorial Inset');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Editorial Inset Frame',
      direction: 'column',
      padding: { top: 40, right: 40, bottom: 40, left: 40 },
      gap: 20,
      flex: 1,
      justifyContent: 'space-between'
    });

    const topBar = toolServer.createSection(mainWrapper, {
      name: 'Editorial Top Bar',
      direction: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: { top: 0, right: 12, bottom: 0, left: 12 }
    });

    toolServer.createText(topBar, `✦  HAUTE ÉDITION  •  ${content.brandTagline}`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 4,
      color: '#D4AF37',
      textTransform: 'uppercase'
    }, { name: 'Kicker Badge' });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Hero Section',
      height: 640,
      width: '100%',
      borderRadius: 20,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 640,
      borderRadius: 20
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Content Section',
      direction: 'column',
      gap: 20,
      padding: { top: 20, right: 24, bottom: 8, left: 24 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Headline Group',
      direction: 'column',
      gap: 12
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Playfair Display',
      fontSize: 58,
      fontWeight: 700,
      lineHeight: 1.08,
      letterSpacing: -1.2,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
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
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'PARIS  •  NEW YORK', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 3,
      color: '#94A3B8'
    }, { name: 'Brand Logo Text' });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    return finalDoc;
  }

  // Branch 2: Onyx Noir Luxe
  private static buildOnyxNoirLayout(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Onyx Noir Luxe');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Onyx Container',
      direction: 'column',
      padding: { top: 44, right: 44, bottom: 44, left: 44 },
      gap: 24,
      flex: 1,
      justifyContent: 'space-between'
    });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Hero Section',
      height: 620,
      width: '100%',
      borderRadius: 24,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 620,
      borderRadius: 24
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Content Section',
      direction: 'column',
      gap: 20,
      padding: { top: 16, right: 20, bottom: 8, left: 20 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Headline Group',
      direction: 'column',
      gap: 12
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Syne',
      fontSize: 54,
      fontWeight: 800,
      lineHeight: 1.08,
      letterSpacing: -1.5,
      color: '#FFFFFF'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 22,
      fontWeight: 400,
      lineHeight: 1.45,
      color: '#94A3B8'
    }, { name: 'Subhead Text' });

    const ctaBar = toolServer.createSection(contentSec, {
      name: 'CTA Bar Section',
      direction: 'row',
      gap: 24,
      alignItems: 'center',
      justifyContent: 'space-between'
    });

    const ctaShape = toolServer.createShape(ctaBar, 'pill', {
      name: 'CTA Button',
      fill: '#FFFFFF',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 800,
      letterSpacing: 1.5,
      color: '#08080A'
    }, { name: 'CTA Label' });

    toolServer.createText(ctaBar, 'NOIR  ÉDITION', {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 12,
      fontWeight: 800,
      letterSpacing: 3,
      color: '#64748B'
    }, { name: 'Brand Logo Text' });

    let finalDoc = toolServer.getDocument();
    finalDoc.nodes[rootId].background = '#08080A';
    return finalDoc;
  }

  // Branch 3: Minimalist Asymmetric Studio
  private static buildAsymmetricStudioLayout(content: any, brandKitId: string): DesignDocument {
    const toolServer = new CanvasToolServer();
    toolServer.createEmptyDocument('Minimalist Studio Balance');
    const doc = toolServer.getDocument();
    const rootId = doc.rootFrameId;

    const mainWrapper = toolServer.createSection(rootId, {
      name: 'Studio Container',
      direction: 'column',
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
      gap: 28,
      flex: 1,
      justifyContent: 'space-between'
    });

    const heroSec = toolServer.createSection(mainWrapper, {
      name: 'Hero Section',
      height: 600,
      width: '100%',
      borderRadius: 20,
      padding: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    toolServer.createImage(heroSec, content.heroImageUrl, {
      name: 'Hero Image',
      fit: 'cover',
      height: 600,
      borderRadius: 20
    });

    const contentSec = toolServer.createSection(mainWrapper, {
      name: 'Content Section',
      direction: 'column',
      gap: 24,
      padding: { top: 12, right: 16, bottom: 8, left: 16 },
      flex: 1,
      justifyContent: 'space-between'
    });

    const textGroup = toolServer.createSection(contentSec, {
      name: 'Headline Group',
      direction: 'column',
      gap: 14
    });

    toolServer.createText(textGroup, content.headline, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 56,
      fontWeight: 800,
      lineHeight: 1.08,
      letterSpacing: -1.8,
      color: '#09090B'
    }, { name: 'Headline Text' });

    toolServer.createText(textGroup, content.subhead, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 22,
      fontWeight: 400,
      lineHeight: 1.45,
      color: '#64748B'
    }, { name: 'Subhead Text' });

    const ctaShape = toolServer.createShape(contentSec, 'pill', {
      name: 'CTA Button',
      fill: '#0B0F19',
      height: 64,
      borderRadius: 9999
    });

    toolServer.createText(ctaShape, `${content.ctaText}  →`, {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 1.5,
      color: '#FFFFFF'
    }, { name: 'CTA Label' });

    let finalDoc = toolServer.getDocument();
    finalDoc = BrandKitService.applyBrandKitToDoc(finalDoc, brandKitId);
    return finalDoc;
  }

  public static computeDesignDiff(docA: DesignDocument, docB: DesignDocument): DesignDiff {
    const changedNodeIds: string[] = [];
    const addedNodes: string[] = [];
    const removedNodes: string[] = [];
    const propertyChanges: Array<{
      nodeId: string;
      nodeName: string;
      property: string;
      oldValue: any;
      newValue: any;
    }> = [];
    const plainLanguageSummary: string[] = [];

    const nodesA = docA.nodes;
    const nodesB = docB.nodes;

    for (const [idB, nodeB] of Object.entries(nodesB)) {
      if (!nodesA[idB]) {
        addedNodes.push(nodeB.name);
        plainLanguageSummary.push(`Added element: "${nodeB.name}" (${nodeB.type})`);
      } else {
        const nodeA = nodesA[idB];
        let hasChanged = false;

        if (nodeA.name !== nodeB.name) {
          hasChanged = true;
          propertyChanges.push({ nodeId: idB, nodeName: nodeB.name, property: 'name', oldValue: nodeA.name, newValue: nodeB.name });
        }

        if (nodeA.type === 'text' && nodeB.type === 'text') {
          const tA = nodeA as TextNode;
          const tB = nodeB as TextNode;
          if (tA.content !== tB.content) {
            hasChanged = true;
            propertyChanges.push({ nodeId: idB, nodeName: nodeB.name, property: 'content', oldValue: tA.content, newValue: tB.content });
            plainLanguageSummary.push(`Updated text on "${nodeB.name}"`);
          }
          if (tA.style.fontSize !== tB.style.fontSize) {
            hasChanged = true;
            propertyChanges.push({ nodeId: idB, nodeName: nodeB.name, property: 'fontSize', oldValue: `${tA.style.fontSize}px`, newValue: `${tB.style.fontSize}px` });
            plainLanguageSummary.push(`Adjusted font size on "${nodeB.name}" from ${tA.style.fontSize}px to ${tB.style.fontSize}px`);
          }
          if (tA.style.color !== tB.style.color) {
            hasChanged = true;
            propertyChanges.push({ nodeId: idB, nodeName: nodeB.name, property: 'color', oldValue: tA.style.color, newValue: tB.style.color });
            plainLanguageSummary.push(`Changed text color on "${nodeB.name}"`);
          }
        }

        if (nodeA.type === 'shape' && nodeB.type === 'shape') {
          const sA = nodeA as ShapeNode;
          const sB = nodeB as ShapeNode;
          if (sA.fill !== sB.fill) {
            hasChanged = true;
            propertyChanges.push({ nodeId: idB, nodeName: nodeB.name, property: 'fill', oldValue: sA.fill, newValue: sB.fill });
            plainLanguageSummary.push(`Updated shape fill color on "${nodeB.name}"`);
          }
        }

        if (hasChanged) {
          changedNodeIds.push(idB);
        }
      }
    }

    for (const [idA, nodeA] of Object.entries(nodesA)) {
      if (!nodesB[idA]) {
        removedNodes.push(nodeA.name);
        plainLanguageSummary.push(`Removed element: "${nodeA.name}"`);
      }
    }

    if (plainLanguageSummary.length === 0) {
      plainLanguageSummary.push('No visual or structural differences detected between these two versions.');
    }

    return {
      changedNodeIds,
      addedNodes,
      removedNodes,
      propertyChanges,
      plainLanguageSummary
    };
  }
}
