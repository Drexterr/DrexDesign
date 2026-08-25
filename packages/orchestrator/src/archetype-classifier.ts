export type DesignArchetype =
  | 'magazine_editorial'
  | 'cyber_brutalist_tech'
  | 'organic_botanical_arch'
  | 'kinetic_streetwear_drop'
  | 'glassmorphism_glow'
  | 'swiss_split_grid';

export interface ArchetypeMeta {
  id: DesignArchetype;
  name: string;
  description: string;
  vibe: string;
  displayFont: string;
  bodyFont: string;
  defaultTheme: 'light' | 'dark' | 'warm';
}

export const ARCHETYPES: Record<DesignArchetype, ArchetypeMeta> = {
  magazine_editorial: {
    id: 'magazine_editorial',
    name: 'Haute Magazine Editorial',
    description: 'High-fashion editorial layout with oversized serif masthead, fine inset borders, and micro-issue tags.',
    vibe: 'Vogue / Kinfolk / Luxury Fashion',
    displayFont: 'Playfair Display',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'light'
  },
  cyber_brutalist_tech: {
    id: 'cyber_brutalist_tech',
    name: 'Cyber Brutalist Tech',
    description: 'Deep obsidian aesthetic with technical coordinate markings, bold display typography, and sharp geometry.',
    vibe: 'Teenage Engineering / Balenciaga / High-Tech Hardware',
    displayFont: 'Syne',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'dark'
  },
  organic_botanical_arch: {
    id: 'organic_botanical_arch',
    name: 'Organic Botanical Arch',
    description: 'Warm oat and terracotta tones with arched hero framing, circular stamp badges, and botanical serif rhythm.',
    vibe: 'Aesop / Le Labo / Mindful Wellness',
    displayFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'warm'
  },
  kinetic_streetwear_drop: {
    id: 'kinetic_streetwear_drop',
    name: 'Kinetic Streetwear Drop',
    description: 'High-energy typography with bold drop badges, urgency stickers, and magnetic high-contrast contrast.',
    vibe: 'Kith / Supreme / Nike Lab / Limited Drop',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'dark'
  },
  glassmorphism_glow: {
    id: 'glassmorphism_glow',
    name: 'Luminous Glassmorphism',
    description: 'Ambient mesh glow background with floating frosted-glass cards, gradient borders, and glowing CTA accents.',
    vibe: 'Apple Vision Pro / Modern SaaS / High-End Electronics',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'dark'
  },
  swiss_split_grid: {
    id: 'swiss_split_grid',
    name: 'Swiss Minimalist Grid',
    description: 'Asymmetric split columns with numerical indexes, clean divider lines, and studio photography.',
    vibe: 'Dieter Rams / Vitra / Swiss Style',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    defaultTheme: 'light'
  }
};

export class ArchetypeClassifier {
  public static classifyBrief(briefText: string, requestedArchetype?: string): DesignArchetype {
    if (requestedArchetype && ARCHETYPES[requestedArchetype as DesignArchetype]) {
      return requestedArchetype as DesignArchetype;
    }

    const text = briefText.toLowerCase();

    // 1. Streetwear / Drop / Sneakers / Fashion Drop
    if (text.includes('streetwear') || text.includes('sneaker') || text.includes('drop') || text.includes('limited') || text.includes('kicks') || text.includes('hoodie') || text.includes('urban')) {
      return 'kinetic_streetwear_drop';
    }

    // 2. Tech / Cyber / Hardware / Audio / Code
    if (text.includes('cyber') || text.includes('hardware') || text.includes('tech') || text.includes('terminal') || text.includes('developer') || text.includes('gadget') || text.includes('engineering')) {
      return 'cyber_brutalist_tech';
    }

    // 3. Wellness / Organic / Matcha / Botanical / Herb / Coffee / Natural
    if (text.includes('organic') || text.includes('botanical') || text.includes('wellness') || text.includes('matcha') || text.includes('tea') || text.includes('coffee') || text.includes('skincare') || text.includes('serum') || text.includes('herbal') || text.includes('sustainable')) {
      return 'organic_botanical_arch';
    }

    // 4. AI / SaaS / Software / Audio / Cloud / Glass
    if (text.includes('saas') || text.includes('software') || text.includes('ai') || text.includes('cloud') || text.includes('glow') || text.includes('app') || text.includes('audio') || text.includes('headphones')) {
      return 'glassmorphism_glow';
    }

    // 5. Architecture / Furniture / Single Origin / Swiss
    if (text.includes('architect') || text.includes('furniture') || text.includes('interior') || text.includes('swiss') || text.includes('minimalist') || text.includes('grid')) {
      return 'swiss_split_grid';
    }

    // Default to Haute Magazine Editorial
    return 'magazine_editorial';
  }
}
