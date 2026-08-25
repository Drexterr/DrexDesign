import { Request, Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { CopywriterAgent } from '../../orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../../orchestrator/src/image-director-agent.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';
import { PlaywrightRenderer } from '../../renderer/src/playwright-renderer.js';
import { BrandKitService } from './brand-kit-service.js';
import { BrandGuidelinesParser } from './brand-guidelines-parser.js';
import { CampaignEngine } from './campaign-engine.js';
import { FigmaBridge } from '../../tools/src/figma-bridge.js';
import { AdPerformanceEngine } from './ad-performance-engine.js';
import { EnterpriseGovernanceService } from './enterprise-governance.js';
import { DocumentDatabase } from './db.js';

const renderer = new PlaywrightRenderer();

export interface ShopifyProductPayload {
  productId?: string;
  sku?: string;
  title: string;
  description: string;
  price?: string;
  imageUrl?: string;
  brandKitId?: string;
  ctaText?: string;
}

export class HeadlessApiController {
  public static async handleGenerateCampaign(req: Request, res: Response) {
    try {
      const payload: ShopifyProductPayload = req.body;
      if (!payload.title && !payload.description) {
        return res.status(400).json({ error: 'Product title or description is required.' });
      }

      const brandKitId = payload.brandKitId || 'atelier_calm';
      const guidelines = BrandGuidelinesParser.getGuidelines(brandKitId);
      const brief = `${payload.title} — ${payload.description}. ${payload.price ? `Price: ${payload.price}.` : ''} Target: High-value consumers. CTA: ${payload.ctaText || 'Shop Now'}.`;

      const campaignId = `camp_${Date.now()}_${payload.sku || 'sku'}`;
      const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
      if (!fs.existsSync(rendersDir)) fs.mkdirSync(rendersDir, { recursive: true });

      // 1. Generate Copy & Select Image
      const copy = await CopywriterAgent.generateCopy(brief);
      if (payload.ctaText) copy.ctaText = payload.ctaText;

      const heroImageUrl = payload.imageUrl || 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1080&q=80';

      // 2. Build Master Document
      const toolServer = new CanvasToolServer();
      toolServer.createEmptyDocument(`Headless Campaign - ${payload.title}`);
      const masterDoc = toolServer.getDocument();
      const rootId = masterDoc.rootFrameId;

      const heroSecId = toolServer.createSection(rootId, {
        name: 'Hero Section',
        height: 720,
        width: '100%',
        padding: { top: 0, right: 0, bottom: 0, left: 0 }
      });

      toolServer.createImage(heroSecId, heroImageUrl, {
        name: 'Hero Image',
        fit: 'cover',
        height: 720
      });

      const contentSecId = toolServer.createSection(rootId, {
        name: 'Content Section',
        direction: 'column',
        gap: 24,
        padding: { top: 32, right: 64, bottom: 48, left: 64 },
        flex: 1,
        justifyContent: 'space-between'
      });

      const textGroup = toolServer.createSection(contentSecId, {
        name: 'Headline Group',
        direction: 'column',
        gap: 16
      });

      toolServer.createText(textGroup, copy.headline, {
        fontFamily: guidelines.typography.displayFont || 'Plus Jakarta Sans',
        fontSize: guidelines.typography.headlineScale || 54,
        fontWeight: 800,
        color: guidelines.themes.light.textPrimary
      }, { name: 'Headline Text' });

      toolServer.createText(textGroup, copy.subhead, {
        fontFamily: guidelines.typography.bodyFont || 'Plus Jakarta Sans',
        fontSize: guidelines.typography.subheadScale || 24,
        fontWeight: 400,
        color: guidelines.themes.light.textMuted
      }, { name: 'Subhead Text' });

      const ctaBar = toolServer.createSection(contentSecId, {
        name: 'CTA Bar Section',
        direction: 'row',
        gap: 24,
        alignItems: 'center',
        justifyContent: 'space-between'
      });

      const ctaShape = toolServer.createShape(ctaBar, 'pill', {
        name: 'CTA Button',
        fill: guidelines.themes.light.primary,
        height: 68,
        borderRadius: 9999
      });

      toolServer.createText(ctaShape, copy.ctaText, {
        fontFamily: guidelines.typography.displayFont || 'Plus Jakarta Sans',
        fontSize: 20,
        fontWeight: 700,
        color: '#FFFFFF'
      }, { name: 'CTA Label' });

      let initialDoc = toolServer.getDocument();
      initialDoc = BrandKitService.applyBrandKitToDoc(initialDoc, brandKitId);

      // Save initial master document session in database
      const masterRenderFileName = `${campaignId}_v1.png`;
      const masterRenderFilePath = path.join(rendersDir, masterRenderFileName);
      await renderer.renderToPng(initialDoc, masterRenderFilePath, { scale: 1 });
      DocumentDatabase.createSession(campaignId, brief, initialDoc, brandKitId, `/renders/${masterRenderFileName}`);

      // 3. Derive 4 Platform Formats Concurrently
      const derived = CampaignEngine.deriveAllFormats(initialDoc, brandKitId);
      const outputFormats = [];

      for (const f of derived) {
        const fileName = `${campaignId}_${f.formatId}.png`;
        const filePath = path.join(rendersDir, fileName);
        await renderer.renderToPng(f.document, filePath, { scale: 1 });

        const rubric = await CriticEngine.evaluate(f.document, brandKitId, undefined, filePath);
        const prediction = AdPerformanceEngine.predictPerformance(f.document);
        const figmaPayload = FigmaBridge.exportToFigma(f.document);

        outputFormats.push({
          formatId: f.formatId,
          platform: f.spec.platform,
          name: f.spec.name,
          dimensions: { width: f.spec.width, height: f.spec.height, aspectRatio: f.spec.aspectRatio },
          imageUrl: `/renders/${fileName}`,
          imageRenderUrl: `/renders/${fileName}`,
          criticScore: rubric.overallScore,
          brandConsistency: rubric.dimensions.brandConsistency,
          document: f.document,
          rubric,
          prediction,
          figma: figmaPayload
        });
      }

      EnterpriseGovernanceService.logAction(
        'api_partner_headless',
        'admin',
        'headless_campaign_generation',
        { productId: payload.productId, sku: payload.sku, formatsGenerated: outputFormats.length },
        true
      );

      res.json({
        status: 'success',
        campaignId,
        sessionId: campaignId,
        product: {
          title: payload.title,
          sku: payload.sku,
          price: payload.price
        },
        copy,
        brandKitId,
        formats: outputFormats,
        document: initialDoc
      });
    } catch (err: any) {
      console.error('Headless API generation error:', err);
      res.status(500).json({ error: err.message });
    }
  }
}
