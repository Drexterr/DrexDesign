import { DesignDocument } from '../../scene-graph/src/types.js';
import { FigmaBridge, FigmaDocument } from '../../tools/src/figma-bridge.js';
import { HtmlBuilder } from '../../renderer/src/html-builder.js';
import { PlaywrightRenderer } from '../../renderer/src/playwright-renderer.js';
import * as path from 'path';
import * as fs from 'fs';

export interface ExportResult {
  format: 'json' | 'figma' | 'html' | 'png_2x' | 'png_3x';
  filename: string;
  contentType: string;
  data?: any;
  downloadUrl?: string;
  fileSizeBytes?: number;
}

export class ProductionExportEngine {
  private static renderer = new PlaywrightRenderer();

  /**
   * Exports raw structured Scene Graph JSON
   */
  public static exportJson(doc: DesignDocument): ExportResult {
    const jsonStr = JSON.stringify(doc, null, 2);
    return {
      format: 'json',
      filename: `${doc.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_scenegraph.json`,
      contentType: 'application/json',
      data: doc,
      fileSizeBytes: Buffer.byteLength(jsonStr, 'utf8')
    };
  }

  /**
   * Exports Figma REST schema JSON representation
   */
  public static exportFigma(doc: DesignDocument): ExportResult {
    const figmaDoc = FigmaBridge.exportToFigma(doc);
    const jsonStr = JSON.stringify(figmaDoc, null, 2);
    return {
      format: 'figma',
      filename: `${doc.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_figma.json`,
      contentType: 'application/json',
      data: figmaDoc,
      fileSizeBytes: Buffer.byteLength(jsonStr, 'utf8')
    };
  }

  /**
   * Exports self-contained, production-ready standalone HTML/CSS
   */
  public static exportHtml(doc: DesignDocument): ExportResult {
    const htmlContent = HtmlBuilder.buildHtml(doc);
    return {
      format: 'html',
      filename: `${doc.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.html`,
      contentType: 'text/html',
      data: htmlContent,
      fileSizeBytes: Buffer.byteLength(htmlContent, 'utf8')
    };
  }

  /**
   * Renders and exports high-definition 2x or 3x retina PNG
   */
  public static async exportHighResPng(
    doc: DesignDocument,
    scale: 2 | 3 = 2
  ): Promise<ExportResult> {
    const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
    if (!fs.existsSync(rendersDir)) {
      fs.mkdirSync(rendersDir, { recursive: true });
    }

    const filename = `${doc.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${scale}x.png`;
    const outputPath = path.join(rendersDir, filename);

    await this.renderer.renderToPng(doc, outputPath, { scale });
    const stat = fs.statSync(outputPath);

    return {
      format: scale === 2 ? 'png_2x' : 'png_3x',
      filename,
      contentType: 'image/png',
      downloadUrl: `/renders/${filename}`,
      fileSizeBytes: stat.size
    };
  }
}
