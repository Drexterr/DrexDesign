import { GeneratedAsset } from './asset-service.js';

export class AssetLibraryStore {
  private static assets: Map<string, GeneratedAsset> = new Map();
  private static initialized = false;

  public static initialize(): void {
    if (this.initialized) return;

    // Seed with curated, high-res commercial photography, logos, and vector assets
    const seedAssets: GeneratedAsset[] = [
      {
        id: 'asset_watch_titanium_01',
        name: 'Matte Titanium Chronograph Watch',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['watch', 'horology', 'luxury', 'matte-black', 'chronograph']
      },
      {
        id: 'asset_skincare_botanical_01',
        name: 'Organic Chamomile & Jade Serum',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['skincare', 'botanical', 'serum', 'wellness', 'organic']
      },
      {
        id: 'asset_sneaker_cyber_01',
        name: 'Kinetic Volt Sneaker',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['sneaker', 'streetwear', 'drop', 'kith', 'volt']
      },
      {
        id: 'asset_headphones_hardware_01',
        name: 'Studio Audiophile Matte Headphones',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['headphones', 'audio', 'hardware', 'cyber', 'matte-black']
      },
      {
        id: 'asset_coffee_craft_01',
        name: 'Single Origin Artisanal Coffee',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['coffee', 'craft', 'artisanal', 'roast', 'warm']
      },
      {
        id: 'asset_bottle_titanium_01',
        name: 'Artisan Titanium Water Bottle',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?q=80&w=1080&auto=format&fit=crop',
        provider: 'unsplash-curated',
        width: 1080,
        height: 1350,
        tags: ['bottle', 'titanium', 'sustainable', 'minimalist']
      },
      {
        id: 'asset_badge_star_gold',
        name: 'Gold Star Quality Badge',
        type: 'badge',
        url: 'data:image/svg+xml;utf8,<svg viewBox="0 0 100 100" fill="%23D4AF37" xmlns="http://www.w3.org/2000/svg"><polygon points="50,5 61,38 95,38 67,59 78,92 50,71 22,92 33,59 5,38 39,38" /></svg>',
        provider: 'svg-library',
        width: 100,
        height: 100,
        tags: ['badge', 'star', 'gold', 'quality', 'vector']
      },
      {
        id: 'asset_logo_atelier_noir',
        name: 'Atelier Signature Wordmark',
        type: 'logo',
        url: 'data:image/svg+xml;utf8,<svg viewBox="0 0 140 40" fill="%23111827" xmlns="http://www.w3.org/2000/svg"><rect width="140" height="40" rx="8" /><text x="70" y="25" fill="%23FFFFFF" font-family="Plus Jakarta Sans" font-size="14" font-weight="800" letter-spacing="2" text-anchor="middle">ATELIER</text></svg>',
        provider: 'svg-library',
        width: 140,
        height: 40,
        tags: ['logo', 'brand', 'wordmark', 'vector']
      }
    ];

    for (const a of seedAssets) {
      this.assets.set(a.id, a);
    }
    this.initialized = true;
  }

  public static listAssets(type?: string): GeneratedAsset[] {
    this.initialize();
    const all = Array.from(this.assets.values());
    if (type) {
      return all.filter(a => a.type === type);
    }
    return all;
  }

  public static searchAssets(query: string, type?: string): GeneratedAsset[] {
    this.initialize();
    const lower = query.toLowerCase().trim();
    const all = this.listAssets(type);

    if (!lower) return all;

    return all.filter(a => {
      const matchName = a.name.toLowerCase().includes(lower);
      const matchTag = a.tags.some(t => t.toLowerCase().includes(lower));
      const matchPrompt = a.metadata?.prompt?.toLowerCase().includes(lower);
      return matchName || matchTag || matchPrompt;
    });
  }

  public static getAsset(id: string): GeneratedAsset | undefined {
    this.initialize();
    return this.assets.get(id);
  }

  public static saveAsset(asset: GeneratedAsset): GeneratedAsset {
    this.initialize();
    this.assets.set(asset.id, asset);
    return asset;
  }
}
