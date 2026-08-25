export interface FormatSpec {
  id: string;
  name: string;
  platform: 'instagram' | 'tiktok' | 'linkedin' | 'facebook' | 'youtube';
  aspectRatio: string;
  width: number;
  height: number;
  safeZones?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  layoutArchetype: 'vertical_split' | 'vertical_story' | 'compact_square' | 'horizontal_split';
  headlineScaleMultiplier: number;
  subheadScaleMultiplier: number;
}

export const FORMAT_PRESETS: Record<string, FormatSpec> = {
  instagram_4_5: {
    id: 'instagram_4_5',
    name: 'Instagram Feed (4:5)',
    platform: 'instagram',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    layoutArchetype: 'vertical_split',
    headlineScaleMultiplier: 1.0,
    subheadScaleMultiplier: 1.0
  },
  story_9_16: {
    id: 'story_9_16',
    name: 'Stories & Reels (9:16)',
    platform: 'instagram',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    safeZones: {
      top: 240,
      bottom: 240,
      left: 64,
      right: 64
    },
    layoutArchetype: 'vertical_story',
    headlineScaleMultiplier: 1.15,
    subheadScaleMultiplier: 1.1
  },
  square_1_1: {
    id: 'square_1_1',
    name: 'Square Feed (1:1)',
    platform: 'instagram',
    aspectRatio: '1:1',
    width: 1080,
    height: 1080,
    layoutArchetype: 'compact_square',
    headlineScaleMultiplier: 0.9,
    subheadScaleMultiplier: 0.85
  },
  linkedin_1_91_1: {
    id: 'linkedin_1_91_1',
    name: 'LinkedIn / X Feed (1.91:1)',
    platform: 'linkedin',
    aspectRatio: '1.91:1',
    width: 1200,
    height: 628,
    layoutArchetype: 'horizontal_split',
    headlineScaleMultiplier: 0.85,
    subheadScaleMultiplier: 0.8
  }
};
