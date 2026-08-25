/**
 * Registers a real "ode" brand kit from the actual colors/fonts Gemini used
 * across its three designs (poster_2 = dark, poster_3 = light, both in the
 * DB already) — not guessed, read directly from the documents themselves.
 * One-off script; safe to delete after running, or keep as a reference for
 * how to backfill a brand kit from existing design sessions.
 */
import { BrandGuidelinesParser } from '../packages/server/src/brand-guidelines-parser.js';

BrandGuidelinesParser.saveGuidelines({
  brandId: 'ode',
  name: 'Ode',
  genreDescription: 'A private, spoken-voice journaling app — calm, grounded, human, non-clinical. Product line extracted from designs built by Gemini via the DrexDesign MCP connection.',
  voiceKeywords: ['Calm', 'Grounded', 'Private', 'Human', 'Quiet', 'Non-clinical'],
  themes: {
    light: {
      primary: '#A06F35',
      secondary: '#786E60',
      accent: '#A06F35',
      background: '#FAF6EE',
      surface: '#FFFFFF',
      textPrimary: '#2A2318',
      textMuted: '#8C8072'
    },
    dark: {
      primary: '#C8955A',
      secondary: '#A4998E',
      accent: '#D4A870',
      background: '#1A1610',
      surface: '#272118',
      textPrimary: '#E8DDD0',
      textMuted: '#8E8478'
    }
  },
  typography: {
    displayFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    headlineScale: 56,
    subheadScale: 22
  },
  logoText: 'ODE',
  dos: [
    'Pair Cormorant Garamond display type with Plus Jakarta Sans body copy',
    'Keep the wordmark ("ode") lowercase and quiet — it is not a shouting brand',
    'Use the warm gold/tan accent sparingly, for the primary CTA and small marks only'
  ],
  donts: [
    'Do not use clinical or cold blues/greens — this is a warm, human palette',
    'Do not make the CTA loud relative to the rest of the composition'
  ],
  rules: []
});

console.log('✓ Saved brand kit "ode" (light + dark themes, from actual Gemini-designed colors).');
