import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

export interface ImageCandidate {
  id: string;
  url: string;
  prompt: string;
  /**
   * Honest provenance label. 'pollinations-flux-proxy' = the free
   * image.pollinations.ai endpoint with model=flux — a public proxy, not a
   * direct Flux Pro API relationship with Black Forest Labs; no auth, no
   * SLA, and the backend model it actually serves can change without
   * notice. 'ideogram'/'gemini-image'/'recraft' are listed as the target
   * multi-provider abstraction (see AssetGenerationService) but nothing
   * currently produces them — don't treat their presence in this union as
   * evidence they're implemented. 'curated-stock' = a hardcoded Unsplash
   * URL keyed by a keyword match, not a generation at all.
   */
  model: 'pollinations-flux-proxy' | 'ideogram' | 'gemini-image' | 'recraft' | 'curated-stock' | 'user-supplied';
  score: number; // 0-100
  tags: string[];
}

export class ImageDirectorAgent {
  public static async selectAndScoreImage(
    brief: string,
    strategy: { visualMetaphor: string; avoidList: string[] },
    customImageUrl?: string
  ): Promise<ImageCandidate> {
    // 1. If user provided a direct custom image URL, use it immediately
    if (customImageUrl && customImageUrl.trim().startsWith('http')) {
      return {
        id: `img_user_custom_${Date.now()}`,
        url: customImageUrl.trim(),
        prompt: brief,
        model: 'user-supplied',
        score: 100,
        tags: ['user-custom', 'direct-asset']
      };
    }

    // 2. Dynamically synthesize a custom AI image prompt from the user's brief
    const cleanSubject = this.extractSubjectFromBrief(brief);
    const enhancedPrompt = `${cleanSubject}, professional commercial product photography, 8k resolution, cinematic studio lighting, masterpiece, clean background, ultra-sharp focus`;

    const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
    if (!fs.existsSync(rendersDir)) {
      fs.mkdirSync(rendersDir, { recursive: true });
    }

    const aiFileName = `ai_img_${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`;
    const aiFilePath = path.join(rendersDir, aiFileName);

    try {
      console.log(`🤖 [AI Image Director] Requesting image from pollinations.ai (flux proxy, not a paid Flux Pro API) for: "${cleanSubject}"...`);
      await this.downloadFluxImage(enhancedPrompt, aiFilePath);
      console.log(`✓ [AI Image Director] Generated custom image: ${aiFilePath}`);

      return {
        id: `img_ai_${Date.now()}`,
        url: `/renders/${aiFileName}`,
        prompt: enhancedPrompt,
        model: 'pollinations-flux-proxy',
        score: 98,
        tags: ['ai-generated', 'pollinations-flux-proxy', 'custom-prompt', 'high-res']
      };
    } catch (err: any) {
      console.warn(`[AI Image Director] Dynamic generation warning (${err.message}), falling back to curated studio stock.`);
      return this.fallbackCuratedStock(brief);
    }
  }

  private static extractSubjectFromBrief(brief: string): string {
    return brief
      .replace(/^(?:create|make|design|generate)\s+(?:an?\s+)?(?:ad|poster|campaign|creative|instagram post)\s+(?:for\s+)?/i, '')
      .replace(/cta\s*:.*/i, '')
      .replace(/target\s*:.*/i, '')
      .replace(/tone\s*:.*/i, '')
      .replace(/headline\s*:.*/i, '')
      .replace(/subhead\s*:.*/i, '')
      .trim();
  }

  private static async downloadFluxImage(prompt: string, outputPath: string): Promise<void> {
    const encoded = encodeURIComponent(prompt.substring(0, 300));
    const url = `https://image.pollinations.ai/prompt/${encoded}?width=1080&height=1350&nologo=true&model=flux&seed=${Math.floor(Math.random() * 100000)}`;

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('AI image generation timed out (8s limit)'));
      }, 8000);

      const request = https.get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          const redirectUrl = res.headers.location;
          if (!redirectUrl) {
            clearTimeout(timeout);
            return reject(new Error('Redirect without location'));
          }
          https.get(redirectUrl, (res2) => {
            const file = fs.createWriteStream(outputPath);
            res2.pipe(file);
            file.on('finish', () => {
              clearTimeout(timeout);
              file.close();
              resolve();
            });
          }).on('error', (err) => {
            clearTimeout(timeout);
            reject(err);
          });
        } else if (res.statusCode === 200) {
          const file = fs.createWriteStream(outputPath);
          res.pipe(file);
          file.on('finish', () => {
            clearTimeout(timeout);
            file.close();
            resolve();
          });
        } else {
          clearTimeout(timeout);
          reject(new Error(`HTTP status ${res.statusCode}`));
        }
      });

      request.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  private static fallbackCuratedStock(brief: string): ImageCandidate {
    const lower = brief.toLowerCase();

    if (lower.includes('car') || lower.includes('auto') || lower.includes('vehicle') || lower.includes('drive')) {
      return {
        id: 'img_car_01',
        url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Luxury supercar in rain with neon reflections',
        model: 'curated-stock',
        score: 95,
        tags: ['automotive', 'luxury', 'cinematic']
      };
    } else if (lower.includes('sneaker') || lower.includes('streetwear') || lower.includes('shoes')) {
      return {
        id: 'img_sneaker_01',
        url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Futuristic sculptural designer sneaker floating in studio spotlight',
        model: 'curated-stock',
        score: 97,
        tags: ['streetwear', 'sneaker', 'dramatic-light']
      };
    } else if (lower.includes('perfume') || lower.includes('fragrance') || lower.includes('serum') || lower.includes('skincare')) {
      return {
        id: 'img_perfume_01',
        url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Luxury fragrance bottle with caustic reflections',
        model: 'curated-stock',
        score: 98,
        tags: ['fragrance', 'luxury-glass', 'beauty']
      };
    } else if (lower.includes('audio') || lower.includes('headphone') || lower.includes('hardware')) {
      return {
        id: 'img_audio_01',
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Matte black premium wireless headphones on pedestal',
        model: 'curated-stock',
        score: 96,
        tags: ['hardware', 'headphones', 'ambient-glow']
      };
    } else if (lower.includes('coffee') || lower.includes('matcha') || lower.includes('tea')) {
      return {
        id: 'img_coffee_01',
        url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Artisanal single origin beverage on dark wood',
        model: 'curated-stock',
        score: 95,
        tags: ['coffee', 'single-origin', 'warm']
      };
    } else if (lower.includes('bottle') || lower.includes('flask') || lower.includes('water')) {
      return {
        id: 'img_bottle_01',
        url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?q=80&w=1080&auto=format&fit=crop',
        prompt: 'Minimalist luxury reusable water bottle on travertine stone',
        model: 'curated-stock',
        score: 95,
        tags: ['bottle', 'minimalist', 'luxury']
      };
    }

    return {
      id: 'img_default_custom',
      url: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?q=80&w=1080&auto=format&fit=crop',
      prompt: 'Abstract architectural shapes in warm beige',
      model: 'curated-stock',
      score: 92,
      tags: ['abstract', 'neutral']
    };
  }
}
