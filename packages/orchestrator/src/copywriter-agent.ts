/**
 * Copywriter Specialist Agent
 *
 * Generates headline, subhead, and CTA copy for a creative brief. Uses a
 * real LLM (via the provider-agnostic llm-provider.ts) when one is
 * configured; otherwise falls back to deterministic template synthesis —
 * and says so honestly via `source`/`reasoning` rather than pretending the
 * fallback is a creative decision. See llm-provider.ts for how to enable
 * the real path (set ANTHROPIC_API_KEY).
 */
import { getLLMProvider } from './llm-provider.js';

export interface CopyCandidate {
  headline: string;
  subhead: string;
  ctaText: string;
  brandTagline?: string;
  reasoning: string;
  /** 'llm' = a real model wrote this copy. 'template-fallback' = deterministic
   *  regex synthesis because no LLM provider was configured or the call failed. */
  source: 'llm' | 'template-fallback';
}

export class CopywriterAgent {
  /**
   * Generates copy for a brief. Explicit user overrides (e.g. "CTA: Shop Now"
   * in the brief text) are always honored verbatim regardless of which path
   * runs — those aren't a creative decision to make, they're an instruction
   * to follow. Everything not explicitly specified goes to the LLM provider
   * if one is configured, else to the template fallback.
   */
  public static async generateCopy(brief: string): Promise<CopyCandidate> {
    const overrides = this.extractExplicitOverrides(brief);
    const provider = getLLMProvider();

    if (provider) {
      try {
        const result = await provider.generateCreativeCopy(brief, {
          existingCta: overrides.ctaText
        });
        return {
          headline: overrides.headline || result.headline,
          subhead: overrides.subhead || result.subhead,
          ctaText: overrides.ctaText || result.ctaText,
          brandTagline: overrides.brandTagline || result.brandTagline || 'DREXDESIGN',
          reasoning: result.reasoning,
          source: 'llm'
        };
      } catch (err: any) {
        console.warn(`[CopywriterAgent] LLM provider "${provider.name}" call failed (${err.message}) — falling back to template synthesis.`);
        // fall through to the template path below
      }
    }

    return this.generateCopyFromTemplate(brief, overrides);
  }

  private static extractExplicitOverrides(brief: string): {
    ctaText?: string;
    headline?: string;
    subhead?: string;
    brandTagline?: string;
  } {
    const overrides: ReturnType<typeof this.extractExplicitOverrides> = {};

    const ctaMatch = brief.match(/cta\s*:\s*([^.\n,]+)/i);
    if (ctaMatch?.[1]) overrides.ctaText = ctaMatch[1].trim().replace(/[→>]$/, '').trim();

    const headlineMatch = brief.match(/headline\s*:\s*([^.\n]+)/i);
    if (headlineMatch?.[1]) overrides.headline = headlineMatch[1].trim();

    const subheadMatch = brief.match(/subhead\s*:\s*([^.\n]+)/i);
    if (subheadMatch?.[1]) overrides.subhead = subheadMatch[1].trim();

    const brandMatch = brief.match(/(?:brand|product|company)\s*:\s*([^.\n,]+)/i);
    if (brandMatch?.[1]) overrides.brandTagline = brandMatch[1].trim().toUpperCase();

    return overrides;
  }

  /**
   * Deterministic fallback: NOT creative reasoning. It extracts literal
   * fragments of the brief text rather than writing new copy — honest about
   * this via `source: 'template-fallback'` and the `reasoning` string, so a
   * caller can detect and surface "this is a placeholder, not a real draft"
   * rather than presenting it as a finished creative decision.
   */
  private static generateCopyFromTemplate(
    brief: string,
    overrides: { ctaText?: string; headline?: string; subhead?: string; brandTagline?: string }
  ): CopyCandidate {
    let headline = overrides.headline || this.synthesizeHeadlineFromPrompt(brief);
    let subhead = overrides.subhead || this.synthesizeSubheadFromPrompt(brief);

    if (!headline.endsWith('.') && !headline.endsWith('!') && !headline.endsWith('?')) {
      headline += '.';
    }
    if (!subhead.endsWith('.') && !subhead.endsWith('!')) {
      subhead += '.';
    }

    return {
      headline,
      subhead,
      ctaText: overrides.ctaText || 'Discover Now',
      brandTagline: overrides.brandTagline || 'DREXDESIGN',
      reasoning: 'Fallback: no LLM provider configured (set ANTHROPIC_API_KEY) — this copy is extracted from literal fragments of the brief text, not written by a model. Treat it as a placeholder, not a finished draft.',
      source: 'template-fallback'
    };
  }

  private static synthesizeHeadlineFromPrompt(brief: string): string {
    let clean = brief
      .replace(/^(?:create|make|design|generate)\s+(?:an?\s+)?(?:luxury\s+)?(?:ad|poster|campaign|creative|instagram post|post)\s+(?:for\s+)?(?:our\s+|a\s+|an\s+|the\s+)?/i, '')
      .replace(/cta\s*:.*/i, '')
      .replace(/target\s*:.*/i, '')
      .replace(/tone\s*:.*/i, '')
      .trim();

    const clauses = clean.split(/[.\n,]|(?:with\s+)|(?:featuring\s+)|—|-/).map(s => s.trim()).filter(Boolean);

    if (clauses.length > 0) {
      let first = clauses[0];
      first = first.replace(/^(?:our|a|an|the)\s+/i, '');
      first = first.charAt(0).toUpperCase() + first.slice(1);
      if (first.length >= 6 && first.length <= 60) {
        return first;
      }
      return first.substring(0, 50).trim();
    }

    return 'Crafted for perfection.';
  }

  private static synthesizeSubheadFromPrompt(brief: string): string {
    let clean = brief
      .replace(/^(?:create|make|design|generate)\s+(?:an?\s+)?(?:ad|poster|campaign|creative|instagram post)\s+(?:for\s+)?/i, '')
      .replace(/cta\s*:.*/i, '')
      .trim();

    const sentences = clean.split(/[.\n]/).map(s => s.trim()).filter(Boolean);

    if (sentences.length > 1) {
      let second = sentences[1];
      second = second.charAt(0).toUpperCase() + second.slice(1);
      if (second.length <= 110) {
        return second;
      }
      return second.substring(0, 100).trim();
    }

    const targetMatch = brief.match(/target\s*:\s*([^.\n]+)/i);
    if (targetMatch?.[1]) {
      return `Exclusively engineered for ${targetMatch[1].trim()}.`;
    }

    return 'Thoughtfully engineered with uncompromising attention to detail and performance.';
  }

  public static refineHeadline(currentHeadline: string, instruction: string): string {
    const lower = instruction.toLowerCase();
    if (lower.includes('short') || lower.includes('punch')) {
      return currentHeadline.split(',')[0] + '.';
    }
    if (lower.includes('calm') || lower.includes('peace')) {
      return 'Breathe deeper, live calmer.';
    }
    if (lower.includes('bold') || lower.includes('strong')) {
      return 'The future of mindful productivity.';
    }
    return currentHeadline;
  }
}
