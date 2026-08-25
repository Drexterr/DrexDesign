import { BrandKitStore } from './db.js';

export interface BrandGuidelineRule {
  rule: string;
  category: 'color' | 'typography' | 'imagery' | 'logo' | 'layout';
  severity: 'strict' | 'recommended';
}

export interface BrandThemePalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  textPrimary: string;
  textMuted: string;
}

export interface ParsedBrandGuidelines {
  brandId: string;
  name: string;
  /** What the brand/product actually is, in the user's own words — the
   *  input a "Brand Designer" reasoning step interprets into the fields
   *  below. Kept even after interpretation so it can be re-derived or shown
   *  back to the user ("here's what I understood about your brand"). */
  genreDescription?: string;
  voiceKeywords: string[];
  themes: {
    light: BrandThemePalette;
    dark: BrandThemePalette;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    headlineScale: number;
    subheadScale: number;
  };
  logoText?: string;
  dos: string[];
  donts: string[];
  rules: BrandGuidelineRule[];
}

const SEED_GUIDELINES: Record<string, ParsedBrandGuidelines> = {
  atelier_calm: {
    brandId: 'atelier_calm',
    name: 'Atelier Haute Editorial',
    voiceKeywords: ['Mindful', 'Refined', 'Sustainable', 'Pure', 'Haute'],
    themes: {
      light: {
        primary: '#0B0F19',
        secondary: '#334155',
        accent: '#D4AF37',
        background: '#FAF9F6',
        surface: '#FFFFFF',
        textPrimary: '#09090B',
        textMuted: '#64748B'
      },
      dark: {
        primary: '#FFFFFF',
        secondary: '#CBD5E1',
        accent: '#F59E0B',
        background: '#08080A',
        surface: '#121216',
        textPrimary: '#F8FAFC',
        textMuted: '#94A3B8'
      }
    },
    typography: { displayFont: 'Playfair Display', bodyFont: 'Plus Jakarta Sans', headlineScale: 58, subheadScale: 22 },
    logoText: 'ATELIER HAUTE',
    dos: [
      'Use generous whitespace (>36px clearance around content)',
      'Ensure text contrast meets WCAG AAA standards (>7:1)',
      'Use editorial serif typography paired with clean modern sans-serif body'
    ],
    donts: [
      'Do not use high-saturation neon gradients',
      'Do not clutter text over busy focal areas of imagery',
      'Avoid playful whimsical script fonts'
    ],
    rules: [
      { rule: 'All primary buttons must use Brand Primary fill', category: 'color', severity: 'strict' },
      { rule: 'Headlines must maintain high-contrast editorial hierarchy', category: 'typography', severity: 'recommended' },
      { rule: 'Minimum logo letter spacing must be 2px', category: 'logo', severity: 'strict' }
    ]
  },
  noir_luxury: {
    brandId: 'noir_luxury',
    name: 'Onyx Noir Luxe',
    voiceKeywords: ['Authoritative', 'Obsidian', 'Engineered', 'Modern', 'Direct'],
    themes: {
      light: {
        primary: '#0F172A',
        secondary: '#475569',
        accent: '#F59E0B',
        background: '#F8FAFC',
        surface: '#FFFFFF',
        textPrimary: '#020617',
        textMuted: '#64748B'
      },
      dark: {
        primary: '#FFFFFF',
        secondary: '#CBD5E1',
        accent: '#F59E0B',
        background: '#08080A',
        surface: '#121216',
        textPrimary: '#F8FAFC',
        textMuted: '#94A3B8'
      }
    },
    typography: { displayFont: 'Syne', bodyFont: 'Plus Jakarta Sans', headlineScale: 60, subheadScale: 24 },
    logoText: 'NOIR ÉDITION',
    dos: [
      'Monochromatic high-contrast architectural structure',
      'Bold display typography with tight letter-spacing (-1.5px)',
      'Minimalist floating pill geometry'
    ],
    donts: ['Avoid low-contrast pastel backgrounds', 'Do not use multi-color rainbow gradients'],
    rules: [
      { rule: 'Strict uppercase brand tagline', category: 'typography', severity: 'strict' },
      { rule: 'High contrast ratio >= 9:1', category: 'color', severity: 'strict' }
    ]
  }
};

let seeded = false;
function ensureSeeded() {
  if (seeded) return;
  seeded = true;
  for (const [id, guide] of Object.entries(SEED_GUIDELINES)) {
    if (!BrandKitStore.has(id)) {
      BrandKitStore.save(id, guide, 'seed');
    }
  }
}

export class BrandGuidelinesParser {
  /** Lists every stored brand kit — seed defaults and real user-created
   *  ones alike — for discovery ("is there already a kit for this?"). */
  public static listGuidelines(): { brandId: string; name: string; source: 'seed' | 'user'; voiceKeywords: string[] }[] {
    ensureSeeded();
    return BrandKitStore.list<ParsedBrandGuidelines>().map(r => ({
      brandId: r.data.brandId,
      name: r.data.name,
      source: r.source,
      voiceKeywords: r.data.voiceKeywords
    }));
  }

  public static hasGuidelines(brandId: string): boolean {
    ensureSeeded();
    return BrandKitStore.has(brandId);
  }

  public static getGuidelines(brandId: string): ParsedBrandGuidelines {
    ensureSeeded();
    const record = BrandKitStore.get<ParsedBrandGuidelines>(brandId);
    if (record) return record.data;
    return SEED_GUIDELINES['atelier_calm'];
  }

  /** Persists a brand kit — whether hand-specified field-by-field or
   *  produced by LLMProvider.interpretBrandBrief(). Always tagged 'user' so
   *  discovery can distinguish it from the two seed defaults. */
  public static saveGuidelines(guide: ParsedBrandGuidelines): ParsedBrandGuidelines {
    ensureSeeded();
    BrandKitStore.save(guide.brandId, guide, 'user');
    return guide;
  }

  public static parseMarkdownGuidelines(brandId: string, name: string, markdownContent: string): ParsedBrandGuidelines {
    ensureSeeded();
    const dos: string[] = [];
    const donts: string[] = [];
    const keywords: string[] = [];
    const lines = markdownContent.split('\n');

    let currentSection = '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('#') || trimmed.startsWith('##')) {
        const lower = trimmed.toLowerCase();
        if (lower.includes('do') && !lower.includes("don't")) currentSection = 'dos';
        else if (lower.includes("don't") || lower.includes('avoid')) currentSection = 'donts';
        else if (lower.includes('voice') || lower.includes('tone')) currentSection = 'voice';
        else currentSection = '';
      } else if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        const text = trimmed.replace(/^[-*]\s*/, '').trim();
        if (currentSection === 'dos') dos.push(text);
        if (currentSection === 'donts') donts.push(text);
        if (currentSection === 'voice') keywords.push(text);
      }
    }

    const defaultGuide = SEED_GUIDELINES['atelier_calm'];
    const customGuide: ParsedBrandGuidelines = {
      brandId,
      name,
      voiceKeywords: keywords.length > 0 ? keywords : defaultGuide.voiceKeywords,
      themes: defaultGuide.themes,
      typography: defaultGuide.typography,
      logoText: name.toUpperCase(),
      dos: dos.length > 0 ? dos : defaultGuide.dos,
      donts: donts.length > 0 ? donts : defaultGuide.donts,
      rules: defaultGuide.rules
    };

    this.saveGuidelines(customGuide);
    return customGuide;
  }
}
