import { DesignDocument, RubricScore, CriticIssue } from '../../scene-graph/src/types.js';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';
import { PlaywrightRenderer } from '../../renderer/src/playwright-renderer.js';

export interface SpikeRunResult {
  brief: string;
  round1: {
    document: DesignDocument;
    imagePath: string;
    rubric: RubricScore;
    renderTimeMs: number;
  };
  remediation: {
    appliedFixes: {
      toolName: string;
      args: Record<string, any>;
      reason: string;
    }[];
  };
  round2: {
    document: DesignDocument;
    imagePath: string;
    rubric: RubricScore;
    renderTimeMs: number;
  };
  finalPassed: boolean;
  totalDurationMs: number;
}

export class DesignDirector {
  private toolServer: CanvasToolServer;
  private renderer: PlaywrightRenderer;

  constructor() {
    this.toolServer = new CanvasToolServer();
    this.renderer = new PlaywrightRenderer();
  }

  public async runScenario(briefText: string, outputDir: string): Promise<SpikeRunResult> {
    const startTime = Date.now();
    await this.renderer.init();

    try {
      console.log('🚀 [Director] Step 1: Parsing Brief & Creative Strategy...');
      console.log(`   Brief: "${briefText}"`);

      // Initialize Empty Canvas Document
      this.toolServer.createEmptyDocument('AI Journaling App - 4:5 Instagram Feed Ad');
      const doc = this.toolServer.getDocument();
      const rootId = doc.rootFrameId;

      console.log('📐 [Director] Step 2: Constructing Initial Scene Graph via Canvas Tools...');

      // 1. Hero Image Section
      // Using an aesthetic high-resolution editorial photo of a calm sunlit desk with a journal
      const heroImageSectionId = this.toolServer.createSection(rootId, {
        name: 'Hero Image Section',
        height: 720,
        width: '100%',
        padding: { top: 0, right: 0, bottom: 0, left: 0 }
      });

      this.toolServer.createImage(
        heroImageSectionId,
        'https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1080&auto=format&fit=crop',
        {
          name: 'Hero Editorial Image',
          fit: 'cover',
          height: 720
        }
      );

      // 2. Content Section (Auto-Layout Vertical Stack)
      // Intentionally setting top padding slightly tight (16px) to test Critic spacing detection
      const contentSectionId = this.toolServer.createSection(rootId, {
        name: 'Content Section',
        direction: 'column',
        gap: 20, // non-standard 8px rhythm to test Critic
        padding: { top: 16, right: 64, bottom: 48, left: 64 },
        flex: 1,
        justifyContent: 'space-between'
      });

      // Text Group Sub-section
      const textGroupId = this.toolServer.createSection(contentSectionId, {
        name: 'Headline Group',
        direction: 'column',
        gap: 12,
        padding: { top: 0, right: 0, bottom: 0, left: 0 }
      });

      // Headline
      this.toolServer.createText(
        textGroupId,
        'Your calm, five minutes a day.',
        {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 54,
          fontWeight: 800,
          lineHeight: 1.15,
          letterSpacing: -1,
          color: '#111827'
        },
        { name: 'Headline Text' }
      );

      // Subhead (Intentionally setting font size to 30px to test hierarchy check)
      const subheadId = this.toolServer.createText(
        textGroupId,
        'AI-guided reflection built for high-performing, busy minds.',
        {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 30,
          fontWeight: 400,
          lineHeight: 1.35,
          color: '#4B5563'
        },
        { name: 'Subhead Text' }
      );

      // 3. CTA Action Bar Section
      const ctaBarId = this.toolServer.createSection(contentSectionId, {
        name: 'CTA Bar Section',
        direction: 'row',
        gap: 24,
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: { top: 16, right: 0, bottom: 0, left: 0 }
      });

      // CTA Button Pill Shape
      // Intentionally setting light blue fill with white text (Low contrast 1.8:1) to test WCAG Critic
      const ctaShapeId = this.toolServer.createShape(
        ctaBarId,
        'pill',
        {
          name: 'CTA Button',
          fill: '#93C5FD', // Light Blue (Low contrast with white text)
          padding: { top: 18, right: 40, bottom: 18, left: 40 } as any,
          height: 68,
          borderRadius: 9999
        }
      );

      // CTA Text
      this.toolServer.createText(
        ctaShapeId,
        'Start Journaling →',
        {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 20,
          fontWeight: 700,
          color: '#FFFFFF' // Contrast ratio on #93C5FD is ~1.7:1 (FAILS WCAG)
        },
        { name: 'CTA Label' }
      );

      // Brand Logo Lockup Text
      this.toolServer.createText(
        ctaBarId,
        'ATELIER JOURNAL',
        {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: 2,
          color: '#9CA3AF',
          textTransform: 'uppercase'
        },
        { name: 'Brand Logo Text' }
      );

      const round1Doc = this.toolServer.getDocument();

      // Step 3: Render Round 1 Snapshot
      console.log('🎨 [Playwright] Step 3: Rendering Round 1 Snapshot to PNG...');
      const round1ImagePath = `${outputDir}/round1_initial.png`;
      const render1Result = await this.renderer.renderToPng(round1Doc, round1ImagePath, { scale: 1 });
      console.log(`   Rendered: ${round1ImagePath} (${render1Result.durationMs}ms)`);

      // Step 4: Adversarial Critic Pass
      console.log('🔍 [Critic] Step 4: Running Isolated Critic Rubric Evaluation...');
      const round1Rubric = await CriticEngine.evaluate(round1Doc, undefined, undefined, round1ImagePath);
      console.log(`   Score: ${round1Rubric.overallScore}/100 [Passed: ${round1Rubric.passed}]`);
      console.log(`   Issues Detected (${round1Rubric.issues.length}):`);
      for (const issue of round1Rubric.issues) {
        console.log(`     - [${issue.severity.toUpperCase()}] ${issue.category}: ${issue.message}`);
      }

      // Step 5: Autonomous Scoped Remediation via Tools
      console.log('🛠️ [Director] Step 5: Dispatching Targeted Deterministic Tool Calls...');
      const appliedFixes: { toolName: string; args: Record<string, any>; reason: string }[] = [];

      for (const issue of round1Rubric.issues) {
        if (issue.suggestedAction) {
          const { toolName, args } = issue.suggestedAction;
          if (toolName === 'set_color') {
            this.toolServer.setColor(args.nodeId, args.property, args.hexOrRef);
            appliedFixes.push({ toolName, args, reason: issue.message });
            console.log(`     ✓ Executed set_color on ${args.nodeId} -> ${args.hexOrRef}`);
          } else if (toolName === 'set_padding') {
            this.toolServer.setPadding(args.nodeId, args.padding);
            appliedFixes.push({ toolName, args, reason: issue.message });
            console.log(`     ✓ Executed set_padding on ${args.nodeId} -> top: ${args.padding.top}px`);
          } else if (toolName === 'set_font_size') {
            this.toolServer.setFontSize(args.nodeId, args.size, args.lineHeight);
            appliedFixes.push({ toolName, args, reason: issue.message });
            console.log(`     ✓ Executed set_font_size on ${args.nodeId} -> ${args.size}px`);
          } else if (toolName === 'set_spacing') {
            this.toolServer.setSpacing(args.sectionId, args.gap);
            appliedFixes.push({ toolName, args, reason: issue.message });
            console.log(`     ✓ Executed set_spacing on ${args.sectionId} -> ${args.gap}px`);
          }
        }
      }

      // Ensure spacing on content section conforms to 24px
      this.toolServer.setSpacing(contentSectionId, 24);

      const round2Doc = this.toolServer.getDocument();

      // Step 6: Re-render Round 2 Snapshot
      console.log('🎨 [Playwright] Step 6: Re-rendering Round 2 Snapshot to PNG...');
      const round2ImagePath = `${outputDir}/round2_revised.png`;
      const render2Result = await this.renderer.renderToPng(round2Doc, round2ImagePath, { scale: 1 });
      console.log(`   Rendered: ${round2ImagePath} (${render2Result.durationMs}ms)`);

      // Step 7: Second Critic Pass
      console.log('🔍 [Critic] Step 7: Re-evaluating Revised Design...');
      const round2Rubric = await CriticEngine.evaluate(round2Doc, undefined, undefined, round2ImagePath);
      console.log(`   Score: ${round2Rubric.overallScore}/100 [Passed: ${round2Rubric.passed}]`);
      console.log(`   Issues Remaining: ${round2Rubric.issues.length}`);

      const totalDurationMs = Date.now() - startTime;
      console.log(`✨ [Director] Phase 0 Spike Completed in ${totalDurationMs}ms! Final Pass: ${round2Rubric.passed}`);

      return {
        brief: briefText,
        round1: {
          document: round1Doc,
          imagePath: round1ImagePath,
          rubric: round1Rubric,
          renderTimeMs: render1Result.durationMs
        },
        remediation: {
          appliedFixes
        },
        round2: {
          document: round2Doc,
          imagePath: round2ImagePath,
          rubric: round2Rubric,
          renderTimeMs: render2Result.durationMs
        },
        finalPassed: round2Rubric.passed,
        totalDurationMs
      };
    } finally {
      await this.renderer.close();
    }
  }
}
