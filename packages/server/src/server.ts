import express from 'express';
import cors from 'cors';
import * as path from 'path';
import * as fs from 'fs';
import { CanvasToolServer } from '../../tools/src/canvas-tools.js';
import { CriticEngine } from '../../critic/src/critic-engine.js';
import { PlaywrightRenderer, DEFAULT_PREVIEW_SCALE } from '../../renderer/src/playwright-renderer.js';
import { CopywriterAgent } from '../../orchestrator/src/copywriter-agent.js';
import { ImageDirectorAgent } from '../../orchestrator/src/image-director-agent.js';
import { FeedbackEngine } from '../../orchestrator/src/feedback-engine.js';
import { BrandKitService } from './brand-kit-service.js';
import { DocumentDatabase } from './db.js';
import { BranchingEngine } from './branching-engine.js';
import { ComponentRegistry } from '../../tools/src/component-registry.js';
import { BrandGuidelinesParser } from './brand-guidelines-parser.js';
import { BrandMemoryService } from './brand-memory-service.js';
import { FigmaBridge } from '../../tools/src/figma-bridge.js';
import { CampaignEngine, DerivedCampaignFormat } from './campaign-engine.js';
import { EnterpriseGovernanceService, UserRole } from './enterprise-governance.js';
import { AdPerformanceEngine } from './ad-performance-engine.js';
import { HeadlessApiController } from './headless-api.js';
import { ArchetypeClassifier, ARCHETYPES, DesignArchetype } from '../../orchestrator/src/archetype-classifier.js';
import { ArchetypeEngine } from './archetype-engine.js';
import { McpServer, READ_ONLY_TOOLS } from './mcp-server.js';
import { AgentRunner } from '../../orchestrator/src/agent-runner.js';
import { AutonomousCritiqueLoop } from '../../orchestrator/src/critique-loop.js';
import { DesignToolService } from '../../tools/src/design-tool-service.js';
import { AssetGenerationService } from './asset-service.js';
import { AssetLibraryStore } from './asset-library-store.js';
import { ProductionExportEngine } from './export-engine.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const rendersDir = path.resolve(process.cwd(), 'output', 'renders');
if (!fs.existsSync(rendersDir)) {
  fs.mkdirSync(rendersDir, { recursive: true });
}

app.use('/renders', express.static(rendersDir));

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}
app.use(express.static(publicDir));

const renderer = new PlaywrightRenderer();
const campaignCache: Record<string, any[]> = {};

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'DrexDesign — AI-Native Structured Creative Editor', version: '7.0.0-MCP' });
});

// 2. Available Archetypes
app.get('/api/archetypes', (req, res) => {
  res.json({ archetypes: Object.values(ARCHETYPES) });
});

// 3. Headless Public & Partner API
app.post('/api/v1/generate-campaign', HeadlessApiController.handleGenerateCampaign);

// 4. Ad Performance Telemetry & Conversion Prediction
app.post('/api/v1/ad-metrics', (req, res) => {
  try {
    const entry = AdPerformanceEngine.recordMetrics(req.body);
    res.json({ success: true, metric: entry, totalRecords: AdPerformanceEngine.listHistoricalMetrics().length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/ad-metrics', (req, res) => {
  res.json({ metrics: AdPerformanceEngine.listHistoricalMetrics() });
});

app.post('/api/ad-performance/predict', (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const prediction = AdPerformanceEngine.predictPerformance(session.currentDoc);
    res.json({ prediction });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Enterprise Governance & RBAC
app.get('/api/governance/guardrails', (req, res) => {
  res.json({ guardrails: EnterpriseGovernanceService.getGuardrails() });
});

app.post('/api/governance/guardrails', (req, res) => {
  const updated = EnterpriseGovernanceService.setGuardrails(req.body);
  res.json({ guardrails: updated });
});

app.get('/api/governance/audit-logs', (req, res) => {
  res.json({ auditLogs: EnterpriseGovernanceService.getAuditLogs() });
});

// 6. List Brand Kits
app.get('/api/brand-kits', (req, res) => {
  res.json({ brandKits: BrandKitService.listBrandKits() });
});

// 7. Get Brand Guidelines
app.get('/api/brand-kits/:id/guidelines', (req, res) => {
  const brandId = req.params.id || 'atelier_calm';
  const guidelines = BrandGuidelinesParser.getGuidelines(brandId);
  res.json({ guidelines });
});

// 8. Ingest Custom Brand Guidelines Markdown
app.post('/api/brand-kits/guidelines', (req, res) => {
  try {
    const { brandId, name, markdownContent } = req.body;
    if (!brandId || !markdownContent) {
      return res.status(400).json({ error: 'brandId and markdownContent are required' });
    }

    const parsed = BrandGuidelinesParser.parseMarkdownGuidelines(brandId, name || brandId, markdownContent);
    res.json({ guidelines: parsed });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. List Reusable Components
app.get('/api/components', (req, res) => {
  res.json({ components: ComponentRegistry.listComponents() });
});

// --- ASSET LIBRARY & GENERATION ENDPOINTS ---
// GET /api/assets/list
app.get('/api/assets/list', (req, res) => {
  const type = req.query.type as string | undefined;
  res.json({ assets: AssetLibraryStore.listAssets(type) });
});

// GET /api/assets/search
app.get('/api/assets/search', (req, res) => {
  const q = (req.query.q as string) || '';
  const type = req.query.type as string | undefined;
  res.json({ assets: AssetLibraryStore.searchAssets(q, type) });
});

// POST /api/assets/generate
app.post('/api/assets/generate', async (req, res) => {
  try {
    const { prompt, type = 'image', aspectRatio = '4:5' } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    let asset;
    if (type === 'image') {
      asset = await AssetGenerationService.generatePhotorealisticAsset(prompt, { aspectRatio });
    } else {
      asset = AssetGenerationService.generateVectorAsset(type, prompt);
    }

    AssetLibraryStore.saveAsset(asset);
    res.json({ asset });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- MCP PROTOCOL & CLAUDE AGENT ENDPOINTS ---
// GET /api/mcp/tools - Returns standard MCP tool definitions for Claude
app.get('/api/mcp/tools', (req, res) => {
  res.json({ tools: McpServer.getToolDefinitions() });
});

// POST /api/mcp/execute - Executes an atomic MCP tool mutation
app.post('/api/mcp/execute', async (req, res) => {
  try {
    const { sessionId, toolName, args } = req.body;
    if (!sessionId || !toolName) {
      return res.status(400).json({ error: 'sessionId and toolName are required' });
    }

    let currentDoc = DocumentDatabase.getDocument(sessionId);
    if (!currentDoc) {
      // Unknown sessionId is only a bootstrap request, not an error, if the
      // very first call for it is create_canvas — matches the stdio MCP
      // transport's behavior (mcp-stdio-server.ts), so a brand-new session
      // can be started the same way over either transport.
      if (toolName !== 'create_canvas') {
        return res.status(404).json({ error: `Session ${sessionId} not found` });
      }
      const bootstrapDoc = new DesignToolService().getDocument();
      DocumentDatabase.createSession(sessionId, '(started via MCP)', bootstrapDoc);
      currentDoc = bootstrapDoc;
    }

    const toolService = new DesignToolService(currentDoc);
    const result = await McpServer.executeTool(toolService, toolName, args || {});

    if (!result.success) {
      return res.status(400).json({ error: result.error, toolName });
    }

    // Read-only tools (see McpServer.READ_ONLY_TOOLS) don't mutate the
    // document, so don't create a new version entry or re-render again.
    if (READ_ONLY_TOOLS.has(toolName)) {
      return res.json({
        success: true,
        toolName,
        data: result.data,
        document: result.document,
        imageRenderUrl: result.imageRenderUrl,
        version: result.version
      });
    }

    const updatedDoc = toolService.getDocument();
    DocumentDatabase.saveVersion(sessionId, updatedDoc, `MCP Tool: ${toolName}`, 'claude_agent');

    const renderFileName = `${sessionId}_v${updatedDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(updatedDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(updatedDoc, undefined, undefined, renderFilePath);

    res.json({
      success: true,
      toolName,
      data: result.data,
      document: updatedDoc,
      imageRenderUrl: `/renders/${renderFileName}`,
      rubric,
      version: updatedDoc.version
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agent/run - Runs autonomous multi-turn Claude agent design session
app.post('/api/agent/run', async (req, res) => {
  try {
    const { brief, brandKitId = 'atelier_calm', customImageUrl } = req.body;
    if (!brief) {
      return res.status(400).json({ error: 'Brief is required' });
    }

    const sessionId = `session_agent_${Date.now()}`;
    const agentSession = await AgentRunner.runDesignSession(brief, brandKitId, customImageUrl);
    const doc = agentSession.toolService.getDocument();

    DocumentDatabase.createSession(sessionId, brief, doc, brandKitId);

    const renderFileName = `${sessionId}_v1.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(doc, renderFilePath, { scale: DEFAULT_PREVIEW_SCALE });
    const rubric = await CriticEngine.evaluate(doc, brandKitId, undefined, renderFilePath);

    res.json({
      sessionId,
      document: doc,
      imageRenderUrl: `/renders/${renderFileName}`,
      rubric,
      logs: agentSession.logs,
      plan: agentSession.plan,
      strategy: agentSession.plan.strategy
    });
  } catch (err: any) {
    console.error('[API Agent Run Error]:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agent/critique-and-repair - Runs autonomous closed-loop self-correction
app.post('/api/agent/critique-and-repair', async (req, res) => {
  try {
    const { sessionId, brandKitId = 'atelier_calm', maxRounds = 3 } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    const currentDoc = DocumentDatabase.getDocument(sessionId);
    if (!currentDoc) {
      return res.status(404).json({ error: `Session ${sessionId} not found` });
    }

    const toolService = new DesignToolService(currentDoc);
    const critiqueResult = await AutonomousCritiqueLoop.runCritiqueAndRepair(toolService, brandKitId, maxRounds);

    const finalDoc = critiqueResult.document;
    DocumentDatabase.saveVersion(sessionId, finalDoc, `Autonomous Critique & Repair (${critiqueResult.roundsExecuted} rounds)`, 'critic_agent');

    const renderFileName = `${sessionId}_v${finalDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(finalDoc, renderFilePath, { scale: DEFAULT_PREVIEW_SCALE });

    res.json({
      sessionId,
      document: finalDoc,
      imageRenderUrl: `/renders/${renderFileName}`,
      initialScore: critiqueResult.initialScore,
      finalScore: critiqueResult.finalScore,
      roundsExecuted: critiqueResult.roundsExecuted,
      repairLogs: critiqueResult.repairLogs,
      rubric: critiqueResult.rubric,
      passed: critiqueResult.passed
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Generate Master Design with Dynamic Reve-Style Generative Archetype
app.post('/api/generate', async (req, res) => {
  try {
    const { brief, brandKitId = 'atelier_calm', archetype: requestedArchetype, customImageUrl } = req.body;
    if (!brief) {
      return res.status(400).json({ error: 'Brief is required' });
    }

    const sessionId = `session_${Date.now()}`;
    const selectedArchetype = ArchetypeClassifier.classifyBrief(brief, requestedArchetype);
    const archetypeMeta = ARCHETYPES[selectedArchetype];

    const { approvedPriors, rejectedPatterns } = BrandMemoryService.findRelevantPriors(brief);
    const guidelines = BrandGuidelinesParser.getGuidelines(brandKitId);

    const strategy = {
      visualMetaphor: `${archetypeMeta.name} composition with ${archetypeMeta.vibe}`,
      archetype: selectedArchetype,
      avoidList: [
        'Generic corporate card layouts',
        'Repetitive visual monotony',
        ...rejectedPatterns.map(r => r.reason || 'Previously rejected layout pattern')
      ],
      memoryPriorsApplied: approvedPriors.length
    };

    const copy = await CopywriterAgent.generateCopy(brief);
    const heroImage = await ImageDirectorAgent.selectAndScoreImage(brief, strategy, customImageUrl);

    const initialDoc = ArchetypeEngine.buildDocumentForArchetype(
      selectedArchetype,
      {
        headline: copy.headline,
        subhead: copy.subhead,
        ctaText: copy.ctaText,
        brandTagline: copy.brandTagline,
        heroImageUrl: heroImage.url
      },
      brandKitId
    );

    initialDoc.metadata.briefText = brief;

    const renderFileName = `${sessionId}_v1.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(initialDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(initialDoc, brandKitId, undefined, renderFilePath);
    const prediction = AdPerformanceEngine.predictPerformance(initialDoc);
    const imagePath = `/renders/${renderFileName}`;

    DocumentDatabase.createSession(sessionId, brief, initialDoc, brandKitId, imagePath);

    res.json({
      sessionId,
      archetype: selectedArchetype,
      archetypeMeta,
      document: initialDoc,
      rubric,
      prediction,
      imageRenderUrl: imagePath,
      copyCandidate: copy,
      imageCandidate: heroImage,
      strategy,
      guidelines
    });
  } catch (err: any) {
    console.error('Error generating design:', err);
    res.status(500).json({ error: err.message });
  }
});

// 11. Multi-Format Campaign Derivation
app.post('/api/campaign/derive', async (req, res) => {
  try {
    const { sessionId, brandKitId = 'atelier_calm' } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const formats = CampaignEngine.deriveAllFormats(session.currentDoc, brandKitId);
    const renderedFormats = [];

    for (let i = 0; i < formats.length; i++) {
      const f = formats[i];
      const fileName = `${sessionId}_campaign_${f.formatId}.png`;
      const filePath = path.join(rendersDir, fileName);
      await renderer.renderToPng(f.document, filePath, { scale: 1 });
      const rubric = await CriticEngine.evaluate(f.document, brandKitId, undefined, filePath);
      const prediction = AdPerformanceEngine.predictPerformance(f.document);
      const imagePath = `/renders/${fileName}`;

      renderedFormats.push({
        formatId: f.formatId,
        spec: f.spec,
        document: f.document,
        imageRenderUrl: imagePath,
        rubric,
        prediction
      });
    }

    campaignCache[sessionId] = renderedFormats;

    res.json({
      sessionId,
      campaignFormats: renderedFormats
    });
  } catch (err: any) {
    console.error('Error deriving campaign formats:', err);
    res.status(500).json({ error: err.message });
  }
});

// 12. Generate 3 Layout Alternatives / Branches
app.post('/api/branch', async (req, res) => {
  try {
    const { sessionId, brandKitId = 'atelier_calm' } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const alternatives = BranchingEngine.generateAlternatives(session.currentDoc, brandKitId);
    const renderedAlternatives = [];

    for (let i = 0; i < alternatives.length; i++) {
      const alt = alternatives[i];
      const altFileName = `${sessionId}_alt_${i + 1}.png`;
      const altFilePath = path.join(rendersDir, altFileName);
      await renderer.renderToPng(alt.document, altFilePath, { scale: 1 });
      const rubric = await CriticEngine.evaluate(alt.document, brandKitId, undefined, altFilePath);
      const imagePath = `/renders/${altFileName}`;

      DocumentDatabase.saveVersion(sessionId, alt.document, `Branch: ${alt.name}`, 'ai', imagePath);

      renderedAlternatives.push({
        branchId: alt.branchId,
        name: alt.name,
        description: alt.description,
        document: alt.document,
        imageRenderUrl: imagePath,
        rubric
      });
    }

    res.json({
      sessionId,
      alternatives: renderedAlternatives
    });
  } catch (err: any) {
    console.error('Error branching layout:', err);
    res.status(500).json({ error: err.message });
  }
});

// 13. Compare Two Versions
app.post('/api/diff', async (req, res) => {
  try {
    const { sessionId, versionA, versionB } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    let recA = session.versions.find(v => v.version === Number(versionA)) || session.versions[0];
    let recB = session.versions.find(v => v.version === Number(versionB)) || session.versions[session.versions.length - 1];

    const docA = recA ? recA.doc : session.versions[0].doc;
    const docB = recB ? recB.doc : session.currentDoc;

    const diff = BranchingEngine.computeDesignDiff(docA, docB);

    const imageA = recA?.imagePath || session.versions[0]?.imagePath || `/renders/${sessionId}_v1.png`;
    const imageB = recB?.imagePath || session.versions[session.versions.length - 1]?.imagePath || `/renders/${sessionId}_v${session.currentDoc.version}.png`;

    res.json({
      versionA: {
        version: recA ? recA.version : 1,
        imagePath: imageA,
        summary: recA ? recA.changeSummary : 'Original Version'
      },
      versionB: {
        version: recB ? recB.version : session.currentDoc.version,
        imagePath: imageB,
        summary: recB ? recB.changeSummary : 'Current Version'
      },
      diff,
      availableVersions: session.versions.map(v => ({
        version: v.version,
        summary: v.changeSummary,
        imagePath: v.imagePath
      }))
    });
  } catch (err: any) {
    console.error('Error computing diff:', err);
    res.status(500).json({ error: err.message });
  }
});

// 14. Insert Reusable Component
app.post('/api/components/insert', async (req, res) => {
  try {
    const { sessionId, componentId, customText } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const toolServer = new CanvasToolServer(session.currentDoc);
    const insertedId = ComponentRegistry.insertComponent(toolServer, componentId, undefined, customText);
    const updatedDoc = toolServer.getDocument();

    const renderFileName = `${sessionId}_v${updatedDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(updatedDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(updatedDoc, session.brandKitId, undefined, renderFilePath);
    const imagePath = `/renders/${renderFileName}`;

    DocumentDatabase.saveVersion(
      sessionId,
      updatedDoc,
      `Inserted Component: ${componentId}`,
      'user',
      imagePath
    );

    res.json({
      sessionId,
      document: updatedDoc,
      rubric,
      imageRenderUrl: imagePath,
      insertedNodeId: insertedId,
      versions: session.versions
    });
  } catch (err: any) {
    console.error('Error inserting component:', err);
    res.status(500).json({ error: err.message });
  }
});

// 15. Design Memory
app.post('/api/memory/approve', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const currentVersion = session.versions[session.versions.length - 1];
    const record = BrandMemoryService.recordApproval(
      session.brief,
      session.currentDoc,
      currentVersion.imagePath || `/renders/${sessionId}_v${session.currentDoc.version}.png`
    );

    res.json({ success: true, memory: record, totalMemories: BrandMemoryService.listMemories().length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/memory/reject', async (req, res) => {
  try {
    const { sessionId, reason } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const currentVersion = session.versions[session.versions.length - 1];
    const record = BrandMemoryService.recordRejection(
      session.brief,
      session.currentDoc,
      currentVersion.imagePath || `/renders/${sessionId}_v${session.currentDoc.version}.png`,
      reason
    );

    res.json({ success: true, memory: record, totalMemories: BrandMemoryService.listMemories().length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/memory/list', (req, res) => {
  res.json({ memories: BrandMemoryService.listMemories() });
});

// 16. Light / Dark Theme Palette Toggle
app.post('/api/theme/toggle', async (req, res) => {
  try {
    const { sessionId, theme = 'dark' } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const guidelines = BrandGuidelinesParser.getGuidelines(session.brandKitId);
    const targetPalette = theme === 'dark' ? guidelines.themes.dark : guidelines.themes.light;

    const toolServer = new CanvasToolServer(session.currentDoc);
    const doc = toolServer.getDocument();

    const rootFrame = doc.nodes[doc.rootFrameId];
    if (rootFrame) {
      toolServer.setColor(doc.rootFrameId, 'background', targetPalette.background);
    }

    for (const node of Object.values(doc.nodes)) {
      if (node.type === 'text') {
        if (node.name.toLowerCase().includes('headline')) {
          toolServer.setColor(node.id, 'color', targetPalette.textPrimary);
        } else if (node.name.toLowerCase().includes('subhead')) {
          toolServer.setColor(node.id, 'color', targetPalette.textMuted);
        }
      }
      if (node.type === 'shape' && node.name.toLowerCase().includes('cta')) {
        toolServer.setColor(node.id, 'fill', targetPalette.primary);
      }
    }

    const updatedDoc = toolServer.getDocument();
    const renderFileName = `${sessionId}_v${updatedDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(updatedDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(updatedDoc, session.brandKitId, undefined, renderFilePath);
    const imagePath = `/renders/${renderFileName}`;
    DocumentDatabase.saveVersion(sessionId, updatedDoc, `Switched Theme to ${theme.toUpperCase()}`, 'user', imagePath);

    res.json({
      sessionId,
      document: updatedDoc,
      rubric,
      imageRenderUrl: imagePath,
      versions: session.versions
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 17. Export to Figma REST JSON Format
app.post('/api/export/figma', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const figmaPayload = FigmaBridge.exportToFigma(session.currentDoc);
    const figmaFileName = `figma_export_${sessionId}.json`;
    const figmaFilePath = path.join(rendersDir, figmaFileName);
    fs.writeFileSync(figmaFilePath, JSON.stringify(figmaPayload, null, 2), 'utf-8');

    res.json({
      success: true,
      downloadUrl: `/renders/${figmaFileName}`,
      fileName: figmaFileName,
      figmaPayload
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 18. Batch Export All Campaign Formats
app.post('/api/campaign/export-all', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const formats = campaignCache[sessionId];
    if (!formats || formats.length === 0) {
      return res.status(400).json({ error: 'No derived campaign formats found. Please derive campaign first.' });
    }

    const manifest = {
      campaignSessionId: sessionId,
      generatedAt: new Date().toISOString(),
      formats: formats.map(f => ({
        formatId: f.formatId,
        name: f.spec.name,
        dimensions: `${f.spec.width}x${f.spec.height}`,
        imageRenderUrl: f.imageRenderUrl,
        criticScore: f.rubric.overallScore,
        predictedCtr: f.prediction?.predictedCtr
      }))
    };

    const manifestFileName = `campaign_manifest_${sessionId}.json`;
    const manifestFilePath = path.join(rendersDir, manifestFileName);
    fs.writeFileSync(manifestFilePath, JSON.stringify(manifest, null, 2), 'utf-8');

    res.json({
      success: true,
      manifestUrl: `/renders/${manifestFileName}`,
      manifest
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Production Export Endpoint (JSON, Figma, HTML, PNG 2x/3x)
app.post('/api/export', async (req, res) => {
  try {
    const { sessionId, format = 'json', scale = 2 } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: `Session ${sessionId} not found` });

    const doc = session.currentDoc;
    let result;

    switch (format) {
      case 'json':
        result = ProductionExportEngine.exportJson(doc);
        break;
      case 'figma':
        result = ProductionExportEngine.exportFigma(doc);
        break;
      case 'html':
        result = ProductionExportEngine.exportHtml(doc);
        break;
      case 'png_2x':
        result = await ProductionExportEngine.exportHighResPng(doc, 2);
        break;
      case 'png_3x':
        result = await ProductionExportEngine.exportHighResPng(doc, 3);
        break;
      default:
        return res.status(400).json({ error: `Unsupported export format: ${format}` });
    }

    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 19. Natural Language Feedback
app.post('/api/feedback', async (req, res) => {
  try {
    const { sessionId, feedback, role = 'admin' } = req.body;
    if (!sessionId || !feedback) {
      return res.status(400).json({ error: 'sessionId and feedback are required' });
    }

    if (role === 'viewer') {
      return res.status(403).json({ error: 'Viewers have read-only access. Cannot execute feedback modifications.' });
    }

    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const toolServer = new CanvasToolServer(session.currentDoc);
    const feedbackIntent = FeedbackEngine.processFeedback(feedback, toolServer);
    const updatedDoc = toolServer.getDocument();

    const renderFileName = `${sessionId}_v${updatedDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(updatedDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(updatedDoc, session.brandKitId, undefined, renderFilePath);
    const imagePath = `/renders/${renderFileName}`;

    DocumentDatabase.saveVersion(
      sessionId,
      updatedDoc,
      `Feedback: "${feedback}" (${feedbackIntent.intentClass})`,
      role,
      imagePath
    );

    EnterpriseGovernanceService.logAction('user_studio', role as UserRole, 'feedback_mutation', { feedback, intent: feedbackIntent.intentClass }, true);

    res.json({
      sessionId,
      document: updatedDoc,
      rubric,
      imageRenderUrl: imagePath,
      feedbackIntent,
      versions: session.versions
    });
  } catch (err: any) {
    console.error('Error processing feedback:', err);
    res.status(500).json({ error: err.message });
  }
});

// 20. Direct Manual Node Mutation
app.post('/api/mutate', async (req, res) => {
  try {
    const { sessionId, nodeId, mutations, role = 'admin' } = req.body;
    if (!sessionId || !nodeId || !mutations) {
      return res.status(400).json({ error: 'sessionId, nodeId, and mutations are required' });
    }

    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const toolServer = new CanvasToolServer(session.currentDoc);
    const node = toolServer.getDocument().nodes[nodeId];
    if (!node) {
      return res.status(404).json({ error: `Node ${nodeId} not found` });
    }

    let mutationCategory: 'content' | 'fontSize' | 'color' | 'fill' | 'layout' | 'brandToken' = 'layout';
    if (mutations.content !== undefined) mutationCategory = 'content';
    else if (mutations.fontSize !== undefined) mutationCategory = 'fontSize';
    else if (mutations.color !== undefined) mutationCategory = 'color';
    else if (mutations.fill !== undefined) mutationCategory = 'fill';

    const check = EnterpriseGovernanceService.validateMutationPermission(role as UserRole, mutationCategory, node.name);
    if (!check.allowed) {
      EnterpriseGovernanceService.logAction('user_studio', role as UserRole, 'mutation_denied', { nodeId, mutations, reason: check.reason }, false);
      return res.status(403).json({ error: check.reason, guardrailViolation: true });
    }

    if (mutations.content !== undefined && node.type === 'text') {
      toolServer.setTextContent(nodeId, mutations.content);
    }
    if (mutations.fontSize !== undefined && node.type === 'text') {
      toolServer.setFontSize(nodeId, mutations.fontSize, mutations.lineHeight);
    }
    if (mutations.color !== undefined && node.type === 'text') {
      toolServer.setColor(nodeId, 'color', mutations.color);
    }
    if (mutations.fill !== undefined && (node.type === 'shape' || node.type === 'section')) {
      toolServer.setColor(nodeId, 'fill', mutations.fill);
    }
    if (mutations.padding !== undefined && node.type === 'section') {
      toolServer.setPadding(nodeId, mutations.padding);
    }
    if (mutations.gap !== undefined && node.type === 'section') {
      toolServer.setSpacing(nodeId, mutations.gap);
    }

    const updatedDoc = toolServer.getDocument();

    const renderFileName = `${sessionId}_v${updatedDoc.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(updatedDoc, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(updatedDoc, session.brandKitId, undefined, renderFilePath);
    const imagePath = `/renders/${renderFileName}`;
    DocumentDatabase.saveVersion(sessionId, updatedDoc, `Manual edit on node "${node.name}"`, role, imagePath);

    EnterpriseGovernanceService.logAction('user_studio', role as UserRole, 'node_mutation', { nodeId, nodeName: node.name }, true);

    res.json({
      sessionId,
      document: updatedDoc,
      rubric,
      imageRenderUrl: imagePath,
      versions: session.versions
    });
  } catch (err: any) {
    console.error('Error mutating node:', err);
    res.status(500).json({ error: err.message });
  }
});

// 21. Switch Active Document to Alternative Branch
app.post('/api/branch/select', async (req, res) => {
  try {
    const { sessionId, document, branchName } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    session.currentDoc = JSON.parse(JSON.stringify(document));
    const renderFileName = `${sessionId}_v${document.version}.png`;
    const renderFilePath = path.join(rendersDir, renderFileName);
    await renderer.renderToPng(document, renderFilePath, { scale: 1 });

    const rubric = await CriticEngine.evaluate(document, session.brandKitId, undefined, renderFilePath);
    const imagePath = `/renders/${renderFileName}`;
    DocumentDatabase.saveVersion(sessionId, document, `Switched to ${branchName}`, 'user', imagePath);

    res.json({
      sessionId,
      document,
      rubric,
      imageRenderUrl: imagePath,
      versions: session.versions
    });
  } catch (err: any) {
    console.error('Error selecting branch:', err);
    res.status(500).json({ error: err.message });
  }
});

// 22. Export Design
app.post('/api/export', async (req, res) => {
  try {
    const { sessionId, format = 'png', scale = 2 } = req.body;
    const session = DocumentDatabase.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (format === 'json') {
      return res.json({ document: session.currentDoc });
    }

    const exportFileName = `export_${sessionId}_${scale}x.png`;
    const exportFilePath = path.join(rendersDir, exportFileName);
    await renderer.renderToPng(session.currentDoc, exportFilePath, { scale });

    res.json({
      downloadUrl: `/renders/${exportFileName}`,
      fileName: exportFileName,
      dimensions: {
        width: session.currentDoc.format.width * scale,
        height: session.currentDoc.format.height * scale
      }
    });
  } catch (err: any) {
    console.error('Error exporting design:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✨ [DrexDesign Server] Running on http://localhost:${PORT}`);
});
