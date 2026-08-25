/**
 * LLM provider abstraction for creative reasoning.
 *
 * Deliberately provider-agnostic: nothing in this interface is Claude- or
 * Anthropic-specific, so a second implementation (OpenAI, Gemini, a local
 * model) can be added behind the same contract without touching any caller.
 * The concrete AnthropicProvider below is the only implementation today
 * because that's the key available in this environment — not because the
 * architecture assumes Claude.
 */
import Anthropic from '@anthropic-ai/sdk';

export interface CreativeCopyResult {
  headline: string;
  subhead: string;
  ctaText: string;
  brandTagline?: string;
  reasoning: string;
}

export interface VisionCritiqueIssue {
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface VisionCritiqueResult {
  /** 0-100: does the eye land on headline, then CTA, in that order — a
   *  genuinely visual judgment no deterministic check can make. */
  hierarchyScore: number;
  /** 0-100: overall balance/whitespace/composition quality. */
  balanceScore: number;
  issues: VisionCritiqueIssue[];
}

export interface InterpretedBrand {
  name: string;
  genreSummary: string;
  voiceKeywords: string[];
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    textPrimary: string;
    textMuted: string;
  };
  /** Must be one of FONT_ALLOWLIST — the model is constrained to these
   *  because they're the only ones actually loaded by the renderer; any
   *  other name would silently fall back to a generic system font. */
  displayFont: string;
  bodyFont: string;
  dos: string[];
  donts: string[];
}

/** The only fonts html-builder.ts actually loads (see its Google Fonts
 *  <link>). A brand interpretation naming anything else would silently
 *  fail to render as intended, so the prompt is constrained to this list
 *  rather than letting the model invent a plausible-sounding font name. */
export const FONT_ALLOWLIST = ['Plus Jakarta Sans', 'Playfair Display', 'Cormorant Garamond', 'Bodoni Moda', 'Syne', 'Inter'];

export interface ImageOpportunityJudgment {
  needsImage: boolean;
  reason: string;
  /** What the image should show, specific to this brief/composition —
   *  empty when needsImage is false. Written to be handed straight to the
   *  operator as "here's what I'd suggest", not a raw model prompt. */
  suggestedDescription: string;
}

export interface LLMProvider {
  readonly name: string;
  generateCreativeCopy(
    brief: string,
    context?: { toneHints?: string[]; existingCta?: string; brandVoice?: string }
  ): Promise<CreativeCopyResult>;
  critiqueDesign(imagePngBase64: string, context?: { briefText?: string }): Promise<VisionCritiqueResult>;
  interpretBrandBrief(description: string): Promise<InterpretedBrand>;
  assessImageOpportunity(imagePngBase64: string, context?: { briefText?: string }): Promise<ImageOpportunityJudgment>;
}

let cachedProvider: LLMProvider | null | undefined;

/**
 * Returns the active LLM provider, or null if none is configured. Cached
 * after the first call — set the relevant env var before the process starts
 * if you want it picked up.
 */
export function getLLMProvider(): LLMProvider | null {
  if (cachedProvider !== undefined) return cachedProvider;

  if (process.env.ANTHROPIC_API_KEY) {
    cachedProvider = new AnthropicProvider();
  } else {
    cachedProvider = null;
  }
  return cachedProvider;
}

class AnthropicProvider implements LLMProvider {
  public readonly name = 'anthropic';
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }

  /** Sends one text (or text+image) prompt and parses a JSON object out of
   *  the reply. Shared by every method below so the "find the text block,
   *  extract the {...}, JSON.parse it" plumbing exists in exactly one place. */
  private async callForJson(prompt: string, maxTokens: number, imagePngBase64?: string): Promise<any> {
    const content: Anthropic.MessageParam['content'] = imagePngBase64
      ? [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: imagePngBase64 } }, { type: 'text', text: prompt }]
      : prompt;

    const response = await this.client.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: maxTokens,
      messages: [{ role: 'user', content }]
    });

    const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text');
    if (!textBlock) {
      throw new Error('Anthropic response contained no text block');
    }

    const raw = textBlock.text.trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`Could not find JSON in model response: ${raw.substring(0, 200)}`);
    }
    return JSON.parse(jsonMatch[0]);
  }

  public async generateCreativeCopy(
    brief: string,
    context?: { toneHints?: string[]; existingCta?: string; brandVoice?: string }
  ): Promise<CreativeCopyResult> {
    const constraints: string[] = [];
    if (context?.existingCta) constraints.push(`The CTA must be exactly: "${context.existingCta}"`);
    if (context?.toneHints?.length) constraints.push(`Tone: ${context.toneHints.join(', ')}`);
    if (context?.brandVoice) constraints.push(`Brand voice: ${context.brandVoice}`);

    const prompt = `You are a professional advertising copywriter. Write ad copy for the following creative brief.

Brief: "${brief}"
${constraints.length ? '\nConstraints:\n' + constraints.map(c => `- ${c}`).join('\n') : ''}

Write a headline (under 60 characters, no literal restatement of the brief itself), a supporting subhead (under 110 characters), and — unless the CTA is already constrained above — a short call-to-action label (2-4 words).

Respond with ONLY a JSON object, no other text, no markdown fences:
{"headline": "...", "subhead": "...", "ctaText": "...", "brandTagline": "...", "reasoning": "one sentence on the angle you chose"}`;

    const parsed = await this.callForJson(prompt, 500);
    if (!parsed.headline || !parsed.subhead || !parsed.ctaText) {
      throw new Error(`Model response missing required copy fields: ${JSON.stringify(parsed).substring(0, 200)}`);
    }

    return {
      headline: parsed.headline,
      subhead: parsed.subhead,
      ctaText: context?.existingCta || parsed.ctaText,
      brandTagline: parsed.brandTagline,
      reasoning: parsed.reasoning || 'Generated by Claude.'
    };
  }

  public async critiqueDesign(
    imagePngBase64: string,
    context?: { briefText?: string }
  ): Promise<VisionCritiqueResult> {
    const prompt = `You are an adversarial design critic reviewing a marketing graphic. Be honest and specific — this design was NOT made by you, so you have no reason to be generous.
${context?.briefText ? `\nThe brief it was made for: "${context.briefText}"` : ''}

Look at the attached image and judge two things a human eye can tell but a computer measuring pixels cannot:
1. Visual hierarchy — does the eye land on the headline first, then a clear next focal point (CTA/image), in a sensible order? Is anything competing for attention that shouldn't be?
2. Balance/composition — does the layout feel intentional and well-composed, or awkward/cluttered/lopsided? Is whitespace used well?

Respond with ONLY a JSON object, no other text, no markdown fences:
{"hierarchyScore": <0-100>, "balanceScore": <0-100>, "issues": [{"severity": "error"|"warning"|"info", "message": "specific, actionable observation"}]}`;

    const parsed = await this.callForJson(prompt, 700, imagePngBase64);
    if (typeof parsed.hierarchyScore !== 'number' || typeof parsed.balanceScore !== 'number') {
      throw new Error(`Vision critique response missing required score fields: ${JSON.stringify(parsed).substring(0, 200)}`);
    }

    return {
      hierarchyScore: Math.max(0, Math.min(100, parsed.hierarchyScore)),
      balanceScore: Math.max(0, Math.min(100, parsed.balanceScore)),
      issues: Array.isArray(parsed.issues) ? parsed.issues : []
    };
  }

  public async interpretBrandBrief(description: string): Promise<InterpretedBrand> {
    const prompt = `You are a senior brand designer. A client has described their brand/product in their own words. Read it, figure out what kind of brand this genuinely is (industry, audience, emotional register), and propose a concrete, wearable visual identity for it — not a generic default, something that actually resonates with what they described.

Client's description: "${description}"

Rules:
- displayFont and bodyFont MUST be chosen from exactly this list (nothing else will render correctly): ${FONT_ALLOWLIST.join(', ')}. They may be the same font for both roles if that suits the brand.
- All colors must be hex codes, and background vs. textPrimary must be readable together (do not propose a pastel-on-pastel or dark-on-dark palette).
- genreSummary should be one sentence stating what you understood the brand to be, in plain language — the client should be able to read it back and go "yes, that's us" or correct you.
- dos/donts should be specific to THIS brand's genre, not generic design advice.

Respond with ONLY a JSON object, no other text, no markdown fences:
{
  "name": "a short brand name derived from the description, or a sensible placeholder if none was given",
  "genreSummary": "...",
  "voiceKeywords": ["...", "...", "..."],
  "colors": {"primary": "#...", "secondary": "#...", "accent": "#...", "background": "#...", "surface": "#...", "textPrimary": "#...", "textMuted": "#..."},
  "displayFont": "...",
  "bodyFont": "...",
  "dos": ["...", "..."],
  "donts": ["...", "..."]
}`;

    const parsed = await this.callForJson(prompt, 900);
    if (!parsed.colors || !parsed.displayFont || !parsed.bodyFont) {
      throw new Error(`Brand interpretation response missing required fields: ${JSON.stringify(parsed).substring(0, 200)}`);
    }
    if (!FONT_ALLOWLIST.includes(parsed.displayFont)) parsed.displayFont = 'Plus Jakarta Sans';
    if (!FONT_ALLOWLIST.includes(parsed.bodyFont)) parsed.bodyFont = 'Plus Jakarta Sans';

    return parsed as InterpretedBrand;
  }

  public async assessImageOpportunity(
    imagePngBase64: string,
    context?: { briefText?: string }
  ): Promise<ImageOpportunityJudgment> {
    const prompt = `You are an art director reviewing a marketing design that currently has no photo or illustration in it — just typography, color, and shapes.
${context?.briefText ? `\nThe brief it was made for: "${context.briefText}"` : ''}

Look at the attached image and make a real judgment call: would this SPECIFIC design genuinely be stronger with a supporting image, or does it already work well as pure typography/composition? Plenty of good designs — quote cards, announcements, stat callouts — are intentionally photo-free; don't default to "yes" just because there's no image. Only say yes if there's a real compositional gap (dead empty space, or the concept genuinely needs a visual subject) an image would fill.

Respond with ONLY a JSON object, no other text, no markdown fences:
{"needsImage": true|false, "reason": "one sentence, specific to what you actually see", "suggestedDescription": "if needsImage is true: one concrete, specific sentence describing what the image should show, ready to hand to whoever will provide it. If false: empty string."}`;

    const parsed = await this.callForJson(prompt, 400, imagePngBase64);
    if (typeof parsed.needsImage !== 'boolean') {
      throw new Error(`Image opportunity response missing required field: ${JSON.stringify(parsed).substring(0, 200)}`);
    }

    return {
      needsImage: parsed.needsImage,
      reason: parsed.reason || '',
      suggestedDescription: parsed.needsImage ? (parsed.suggestedDescription || '') : ''
    };
  }
}
