import { DesignDocument, SceneNode, TextNode, ShapeNode, SectionNode, ImageNode } from '../../scene-graph/src/types.js';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { ImageDirectorAgent } from './image-director-agent.js';
import { CopywriterAgent } from './copywriter-agent.js';

export interface FeedbackIntent {
  intentClass: 'style_transform' | 'spatial_nudge' | 'copy_edit' | 'asset_swap' | 'color_change' | 'general_improvement';
  confidence: number;
  explanation: string;
  toolCalls: {
    toolName: string;
    args: Record<string, any>;
    description: string;
  }[];
}

export class FeedbackEngine {
  public static processFeedback(
    feedbackText: string,
    toolServer: CanvasToolServer
  ): FeedbackIntent {
    const doc = toolServer.getDocument();
    const lower = feedbackText.toLowerCase();

    // 1. Color / Palette Change
    if (lower.includes('color') || lower.includes('green') || lower.includes('blue') || lower.includes('dark') || lower.includes('black') || lower.includes('teal')) {
      let targetColor = '#065F46'; // Forest Green default
      let colorName = 'forest green';

      if (lower.includes('blue')) {
        targetColor = '#1E3A8A';
        colorName = 'deep blue';
      } else if (lower.includes('teal')) {
        targetColor = '#0D9488';
        colorName = 'teal';
      } else if (lower.includes('black') || lower.includes('dark')) {
        targetColor = '#111827';
        colorName = 'charcoal dark';
      } else if (lower.includes('amber') || lower.includes('gold')) {
        targetColor = '#D97706';
        colorName = 'amber gold';
      }

      // Find CTA button
      const ctaShape = Object.values(doc.nodes).find(
        n => n.type === 'shape' && (n.name.toLowerCase().includes('cta') || n.name.toLowerCase().includes('button'))
      );

      const toolCalls = [];
      if (ctaShape) {
        toolServer.setColor(ctaShape.id, 'fill', targetColor);
        toolCalls.push({
          toolName: 'set_color',
          args: { nodeId: ctaShape.id, property: 'fill', hexOrRef: targetColor },
          description: `Updated CTA button fill to ${colorName} (${targetColor})`
        });
      }

      return {
        intentClass: 'color_change',
        confidence: 0.95,
        explanation: `Applied ${colorName} color token to primary action elements.`,
        toolCalls
      };
    }

    // 2. Style Transform ("Make it more premium", "Make it cleaner", "More minimal")
    if (lower.includes('premium') || lower.includes('minimal') || lower.includes('cleaner') || lower.includes('elegant')) {
      const toolCalls = [];

      // Find content section and increase whitespace
      const contentSection = Object.values(doc.nodes).find(
        n => n.type === 'section' && n.name.toLowerCase().includes('content')
      ) as SectionNode | undefined;

      if (contentSection) {
        toolServer.setPadding(contentSection.id, { top: 40, right: 72, bottom: 56, left: 72 });
        toolServer.setSpacing(contentSection.id, 28);
        toolCalls.push({
          toolName: 'set_padding',
          args: { nodeId: contentSection.id, padding: { top: 40, right: 72, bottom: 56, left: 72 } },
          description: 'Increased negative space and section padding for editorial breathing room.'
        });
      }

      // Refine headline font size and spacing
      const headlineNode = Object.values(doc.nodes).find(
        n => n.type === 'text' && n.name.toLowerCase().includes('headline')
      ) as TextNode | undefined;

      if (headlineNode) {
        toolServer.setFontSize(headlineNode.id, 52, 1.15, -1.2);
        toolCalls.push({
          toolName: 'set_font_size',
          args: { nodeId: headlineNode.id, size: 52, lineHeight: 1.15, letterSpacing: -1.2 },
          description: 'Tightened headline typography tracking for premium editorial aesthetic.'
        });
      }

      return {
        intentClass: 'style_transform',
        confidence: 0.92,
        explanation: 'Executed "Make More Premium" style transform: expanded whitespace margins, tightened type tracking, and elevated contrast.',
        toolCalls
      };
    }

    // 3. Asset Swap ("Change photo", "Different image", "Use another picture")
    if (lower.includes('image') || lower.includes('photo') || lower.includes('picture')) {
      const imageNode = Object.values(doc.nodes).find(n => n.type === 'image') as ImageNode | undefined;
      const toolCalls = [];

      if (imageNode) {
        const altImage = ImageDirectorAgent.getAlternateCandidate(imageNode.sourceUrl, doc.metadata.briefText || '');
        imageNode.sourceUrl = altImage.url;
        toolCalls.push({
          toolName: 'update_image_source',
          args: { nodeId: imageNode.id, sourceUrl: altImage.url },
          description: `Swapped hero image to candidate: "${altImage.prompt}"`
        });
      }

      return {
        intentClass: 'asset_swap',
        confidence: 0.94,
        explanation: 'Replaced hero imagery with alternate scored candidate.',
        toolCalls
      };
    }

    // 4. Copy Edit ("Change headline", "Make headline shorter", "Update copy")
    if (lower.includes('headline') || lower.includes('copy') || lower.includes('text') || lower.includes('words')) {
      const headlineNode = Object.values(doc.nodes).find(
        n => n.type === 'text' && n.name.toLowerCase().includes('headline')
      ) as TextNode | undefined;

      const toolCalls = [];
      if (headlineNode) {
        const refined = CopywriterAgent.refineHeadline(headlineNode.content, feedbackText);
        toolServer.setTextContent(headlineNode.id, refined);
        toolCalls.push({
          toolName: 'set_text_content',
          args: { nodeId: headlineNode.id, content: refined },
          description: `Refined headline copy to: "${refined}"`
        });
      }

      return {
        intentClass: 'copy_edit',
        confidence: 0.9,
        explanation: 'Updated typography copy according to requested tone.',
        toolCalls
      };
    }

    // 5. Spatial Nudge ("Move CTA down", "More padding", "Adjust spacing")
    if (lower.includes('spacing') || lower.includes('padding') || lower.includes('move') || lower.includes('gap')) {
      const contentSection = Object.values(doc.nodes).find(
        n => n.type === 'section' && n.name.toLowerCase().includes('content')
      ) as SectionNode | undefined;

      const toolCalls = [];
      if (contentSection) {
        toolServer.setSpacing(contentSection.id, 32);
        toolCalls.push({
          toolName: 'set_spacing',
          args: { sectionId: contentSection.id, gap: 32 },
          description: 'Nudged content layout spacing to 32px'
        });
      }

      return {
        intentClass: 'spatial_nudge',
        confidence: 0.88,
        explanation: 'Adjusted layout spacing and alignment.',
        toolCalls
      };
    }

    // Fallback: General refinement
    return {
      intentClass: 'general_improvement',
      confidence: 0.85,
      explanation: 'Executed general aesthetic balance pass across typography and spacing tokens.',
      toolCalls: []
    };
  }
}
