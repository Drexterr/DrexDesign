import { DesignDocument, SectionNode, TextNode, ShapeNode } from '../../scene-graph/src/types.js';
import { CanvasToolServer } from './canvas-tools.js';

export interface ComponentTemplate {
  id: string;
  name: string;
  description: string;
  category: 'social_proof' | 'feature' | 'promotion' | 'badge';
  defaultText: string;
}

export class ComponentRegistry {
  private static templates: ComponentTemplate[] = [
    {
      id: 'social_proof_rating',
      name: '5-Star Social Proof Badge',
      description: 'Displays 5 golden stars and user rating count',
      category: 'social_proof',
      defaultText: '★ ★ ★ ★ ★  4.9/5 from 10,000+ verified users'
    },
    {
      id: 'feature_callout_pill',
      name: 'Feature Highlight Pill',
      description: 'Compact highlight badge with icon and micro-copy',
      category: 'feature',
      defaultText: '✨ Double-Walled Zero-Waste Insulation'
    },
    {
      id: 'promo_discount_badge',
      name: 'Limited Offer Badge',
      description: 'Eye-catching promotional callout badge',
      category: 'promotion',
      defaultText: '🔥 Limited Launch Offer: Free Worldwide Shipping'
    }
  ];

  public static listComponents(): ComponentTemplate[] {
    return this.templates;
  }

  public static insertComponent(
    toolServer: CanvasToolServer,
    componentId: string,
    targetSectionId?: string,
    customText?: string
  ): string {
    const doc = toolServer.getDocument();

    // 1. Identify target parent section
    let parentSection: SectionNode | undefined;
    if (targetSectionId && doc.nodes[targetSectionId]?.type === 'section') {
      parentSection = doc.nodes[targetSectionId] as SectionNode;
    } else {
      // Find Headline Group or Content Section
      parentSection = (Object.values(doc.nodes).find(
        n => n.type === 'section' && n.name.toLowerCase().includes('headline')
      ) || Object.values(doc.nodes).find(
        n => n.type === 'section' && n.name.toLowerCase().includes('content')
      ) || Object.values(doc.nodes).find(
        n => n.type === 'section'
      )) as SectionNode | undefined;
    }

    const parentId = parentSection ? parentSection.id : doc.rootFrameId;

    let badgeSecId = '';
    if (componentId === 'social_proof_rating') {
      badgeSecId = toolServer.createSection(parentId, {
        name: 'Social Proof Rating Badge',
        direction: 'row',
        gap: 8,
        alignItems: 'center',
        padding: { top: 8, right: 18, bottom: 8, left: 18 },
        background: '#FEF3C7', // Warm Gold
        borderRadius: 9999
      });

      toolServer.createText(badgeSecId, customText || '★ ★ ★ ★ ★  4.9/5 from 10,000+ verified users', {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 14,
        fontWeight: 700,
        color: '#92400E' // Amber 800
      }, { name: 'Social Proof Text' });
    } else if (componentId === 'feature_callout_pill') {
      badgeSecId = toolServer.createSection(parentId, {
        name: 'Feature Callout Pill',
        direction: 'row',
        gap: 6,
        alignItems: 'center',
        padding: { top: 8, right: 16, bottom: 8, left: 16 },
        background: '#E0F2FE', // Sky Blue
        borderRadius: 9999
      });

      toolServer.createText(badgeSecId, customText || '✨ Double-Walled Zero-Waste Insulation', {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 14,
        fontWeight: 700,
        color: '#0369A1'
      }, { name: 'Feature Text' });
    } else if (componentId === 'promo_discount_badge') {
      badgeSecId = toolServer.createSection(parentId, {
        name: 'Promotion Badge',
        direction: 'row',
        gap: 6,
        alignItems: 'center',
        padding: { top: 8, right: 16, bottom: 8, left: 16 },
        background: '#FEE2E2', // Rose Red
        borderRadius: 12
      });

      toolServer.createText(badgeSecId, customText || '🔥 Limited Launch Offer: Free Worldwide Shipping', {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 14,
        fontWeight: 800,
        color: '#B91C1C'
      }, { name: 'Promo Text' });
    } else {
      throw new Error(`Unknown component ID: ${componentId}`);
    }

    // Move badge to the top of the parent section's children so it renders prominently above headline
    const targetParent = doc.nodes[parentId] as SectionNode | undefined;
    if (targetParent && targetParent.children) {
      const idx = targetParent.children.indexOf(badgeSecId);
      if (idx > 0) {
        targetParent.children.splice(idx, 1);
        targetParent.children.unshift(badgeSecId);
      }
    }

    return badgeSecId;
  }
}
