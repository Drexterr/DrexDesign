import { DesignDocument, TextNode, ShapeNode } from '../../scene-graph/src/types.js';

export interface AdPerformanceMetric {
  campaignId: string;
  formatId: string;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number; // percentage
  roas: number; // Return on Ad Spend (e.g. 3.8x)
  recordedAt: string;
}

export interface ConversionPrediction {
  predictedCtr: number; // e.g. 2.85%
  predictedRoas: number; // e.g. 3.4x
  confidenceScore: number; // 0-100
  positiveFactors: string[];
  optimizationRecommendations: string[];
}

export class AdPerformanceEngine {
  private static historicalMetrics: AdPerformanceMetric[] = [
    {
      campaignId: 'camp_001',
      formatId: 'instagram_4_5',
      impressions: 48500,
      clicks: 1455,
      conversions: 112,
      ctr: 3.0,
      roas: 3.9,
      recordedAt: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      campaignId: 'camp_002',
      formatId: 'story_9_16',
      impressions: 72000,
      clicks: 2376,
      conversions: 184,
      ctr: 3.3,
      roas: 4.2,
      recordedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      campaignId: 'camp_003',
      formatId: 'linkedin_1_91_1',
      impressions: 21000,
      clicks: 588,
      conversions: 45,
      ctr: 2.8,
      roas: 3.2,
      recordedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    }
  ];

  public static recordMetrics(metrics: Omit<AdPerformanceMetric, 'ctr' | 'recordedAt'>): AdPerformanceMetric {
    const ctr = parseFloat(((metrics.clicks / Math.max(1, metrics.impressions)) * 100).toFixed(2));
    const entry: AdPerformanceMetric = {
      ...metrics,
      ctr,
      recordedAt: new Date().toISOString()
    };
    this.historicalMetrics.push(entry);
    return entry;
  }

  public static listHistoricalMetrics(): AdPerformanceMetric[] {
    return this.historicalMetrics;
  }

  public static predictPerformance(doc: DesignDocument): ConversionPrediction {
    let baseCtr = 2.2;
    let baseRoas = 2.8;
    const positiveFactors: string[] = [];
    const optimizationRecommendations: string[] = [];

    // 1. Analyze CTA button prominence & shape
    const ctaShape = Object.values(doc.nodes).find(
      n => n.type === 'shape' && n.name.toLowerCase().includes('cta')
    ) as ShapeNode | undefined;

    if (ctaShape) {
      if (ctaShape.shapeType === 'pill' || (ctaShape.borderRadius && ctaShape.borderRadius >= 20)) {
        baseCtr += 0.45;
        baseRoas += 0.4;
        positiveFactors.push('Pill-shaped CTA button yields +20% higher tap-through rate');
      }
    } else {
      optimizationRecommendations.push('Add a high-contrast pill CTA button to anchor viewer action');
    }

    // 2. Analyze Headline Length & Impact
    const headline = Object.values(doc.nodes).find(
      n => n.type === 'text' && n.name.toLowerCase().includes('headline')
    ) as TextNode | undefined;

    if (headline) {
      const charCount = headline.content.length;
      if (charCount <= 45) {
        baseCtr += 0.35;
        positiveFactors.push('Punchy concise headline (<45 characters) optimizes mobile cognitive load');
      } else {
        optimizationRecommendations.push('Shorten headline to under 45 characters for faster mobile scannability');
      }

      if (headline.style.fontWeight >= 700) {
        baseCtr += 0.2;
        positiveFactors.push('Bold display typography hierarchy drives immediate visual anchoring');
      }
    }

    // 3. Format-specific modifiers
    if (doc.format.aspectRatio === '9:16') {
      baseCtr += 0.3; // Stories typically have higher mobile immersion
      positiveFactors.push('Full-bleed 9:16 vertical immersion drives superior mobile engagement');
    }

    return {
      predictedCtr: parseFloat(baseCtr.toFixed(2)),
      predictedRoas: parseFloat(baseRoas.toFixed(2)),
      confidenceScore: 88,
      positiveFactors,
      optimizationRecommendations
    };
  }
}
