import { chromium, Browser, Page } from 'playwright';
import { DesignDocument } from '../../scene-graph/src/types.js';
import { HtmlBuilder } from './html-builder.js';
import * as fs from 'fs';
import * as path from 'path';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

/**
 * Playwright's page.setContent() loads HTML at whatever origin the page
 * happens to be at, and a fresh page starts at about:blank — so a relative
 * image URL like "/renders/x.jpg" (server-relative, meant to be served by
 * the Express app) never resolves, and the image silently fails to load in
 * the render. Rather than depend on an actual HTTP server being reachable
 * at render time (fragile — renderer is also used standalone, e.g. in
 * export-engine's tests, with no server running), resolve local render
 * output directly off disk and inline it as a data: URI. This makes the
 * renderer correct independent of whether any server is running.
 */
function inlineLocalImages(doc: DesignDocument): DesignDocument {
  const cloned: DesignDocument = JSON.parse(JSON.stringify(doc));
  const rendersDir = path.resolve(process.cwd(), 'output', 'renders');

  for (const node of Object.values(cloned.nodes)) {
    if (node.type !== 'image') continue;
    const src = node.sourceUrl;
    if (!src || !src.startsWith('/renders/')) continue; // leave http(s)/data URLs alone

    const filePath = path.join(rendersDir, src.replace(/^\/renders\//, ''));
    try {
      const bytes = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
      node.sourceUrl = `data:${mime};base64,${bytes.toString('base64')}`;
    } catch {
      // File genuinely missing (e.g. generation failed) — leave the
      // original URL; the <img> will show broken, which is honest and
      // debuggable rather than silently substituting something else.
    }
  }

  return cloned;
}

export interface RenderedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Default device-scale-factor for every render that a human or an agent
 * actually looks at (interactive previews, the self-critique vision pass).
 * Without this, `renderToPng`'s own default is 1x — genuinely soft/blurry
 * on modern (2x+) displays, and text edges in particular look noticeably
 * worse than the crisp 2x/3x output `export_design` already produces for
 * the final deliverable. Using the same 2x factor for in-progress previews
 * closes that gap: what you review while iterating now matches, in
 * sharpness, what actually ships. Defined once here so render_preview,
 * assess_image_opportunity, and the critique loop can't drift out of sync
 * with each other the way scale silently did before this constant existed.
 * export_design's png_3x remains available as an even-higher print-grade
 * option on top of this baseline.
 */
export const DEFAULT_PREVIEW_SCALE = 2;

export class PlaywrightRenderer {
  private browser: Browser | null = null;

  public async init(): Promise<void> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
  }

  public async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  public async renderToPng(
    doc: DesignDocument,
    outputPath: string,
    options?: { scale?: number }
  ): Promise<{ durationMs: number; outputPath: string; layoutRects: Record<string, RenderedRect> }> {
    const startTime = Date.now();
    await this.init();

    if (!this.browser) {
      throw new Error('Failed to initialize Playwright browser');
    }

    const { width, height } = doc.format;
    const scale = options?.scale || 1;

    const page: Page = await this.browser.newPage({
      viewport: {
        width,
        height
      },
      deviceScaleFactor: scale
    });

    try {
      const resolvedDoc = inlineLocalImages(doc);
      const html = HtmlBuilder.buildHtml(resolvedDoc);

      // Set content and wait for load & fonts
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluate(async () => {
        // Wait for web fonts to load
        await (document as any).fonts.ready;
      });
      // Wait for every <img> to finish loading (or fail) before screenshotting,
      // so a slow/generated image doesn't get captured mid-load as blank.
      await page.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(
          imgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((resolve) => {
                  img.addEventListener('load', () => resolve(), { once: true });
                  img.addEventListener('error', () => resolve(), { once: true });
                })
          )
        );
      });

      // Ensure target directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Screenshot the canvas container element exactly
      const canvasElement = page.locator('.canvas-container');
      await canvasElement.screenshot({
        path: outputPath,
        type: 'png'
      });

      // Capture the ACTUAL rendered position/size of every node, relative
      // to the canvas — not what the document declared, what the browser's
      // real layout engine produced. This is what let a bug like "declared
      // textAlign: center, rendered flush-left" go undetected before: every
      // check in this codebase reasoned about the document's own properties
      // and trusted the renderer to have honored them faithfully. Comparing
      // this against the document (see critic/src/layout-fidelity.ts) is
      // how that class of bug gets caught automatically going forward.
      const layoutRects = await page.evaluate(() => {
        const containerRect = document.querySelector('.canvas-container')!.getBoundingClientRect();
        const rects: Record<string, { x: number; y: number; width: number; height: number }> = {};
        document.querySelectorAll('[id]').forEach((el) => {
          const r = el.getBoundingClientRect();
          rects[el.id] = {
            x: r.x - containerRect.x,
            y: r.y - containerRect.y,
            width: r.width,
            height: r.height
          };
        });
        return rects;
      });

      const durationMs = Date.now() - startTime;
      return { durationMs, outputPath, layoutRects };
    } finally {
      await page.close();
    }
  }
}
