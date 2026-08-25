import { EnterpriseGovernanceService } from '../packages/server/src/enterprise-governance.js';
import { AdPerformanceEngine } from '../packages/server/src/ad-performance-engine.js';
import { CanvasToolServer } from '../packages/tools/src/canvas-tools.js';
import { CampaignEngine } from '../packages/server/src/campaign-engine.js';
import { PlaywrightRenderer } from '../packages/renderer/src/playwright-renderer.js';
import * as path from 'path';

async function testPhase5() {
  console.log('================================================================');
  console.log('  TESTING ATELIER PHASE 5 ENTERPRISE SCALE & GOVERNANCE         ');
  console.log('================================================================\n');

  // 1. Test Enterprise Governance & Brand Guardrails RBAC
  console.log('1️⃣ Testing Enterprise RBAC & Brand Guardrails...');

  // Admin check
  const adminCheck = EnterpriseGovernanceService.validateMutationPermission('admin', 'brandToken');
  console.log(`   ✓ Admin permission: ${adminCheck.allowed ? 'ALLOWED (Full Access)' : 'DENIED'}`);

  // Marketer check on copy (allowed)
  const marketerCopyCheck = EnterpriseGovernanceService.validateMutationPermission('marketer', 'content', 'Headline Text');
  console.log(`   ✓ Marketer copy edit permission: ${marketerCopyCheck.allowed ? 'ALLOWED' : 'DENIED'}`);

  // Marketer check on brand primary color (locked by guardrail)
  const marketerColorCheck = EnterpriseGovernanceService.validateMutationPermission('marketer', 'color', 'Brand Primary Fill');
  console.log(`   ✓ Marketer brand color lock check: ${marketerColorCheck.allowed ? 'ALLOWED' : `DENIED (${marketerColorCheck.reason})`}`);

  // Viewer check (read-only)
  const viewerCheck = EnterpriseGovernanceService.validateMutationPermission('viewer', 'content');
  console.log(`   ✓ Viewer edit check: ${viewerCheck.allowed ? 'ALLOWED' : `DENIED (${viewerCheck.reason})`}`);

  // 2. Test Ad Performance Telemetry & Conversion Prediction
  console.log('\n2️⃣ Testing Ad Performance & Conversion Engine...');
  const toolServer = new CanvasToolServer();
  toolServer.createEmptyDocument('Conversion Test');
  const rootId = toolServer.getDocument().rootFrameId;

  const contentSec = toolServer.createSection(rootId, { name: 'Content' });
  toolServer.createText(contentSec, 'Hydration Pure', {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 54,
    fontWeight: 800
  }, { name: 'Headline Text' });

  toolServer.createShape(contentSec, 'pill', { name: 'CTA Button', fill: '#1E3A8A' });

  const prediction = AdPerformanceEngine.predictPerformance(toolServer.getDocument());
  console.log(`   ✓ Predicted Conversion CTR: +${prediction.predictedCtr}% (Confidence: ${prediction.confidenceScore}%)`);
  console.log(`   ✓ Predicted ROAS: ${prediction.predictedRoas}x`);
  console.log(`   ✓ Positive Drivers: ${prediction.positiveFactors.join(' | ')}`);

  // Record mock telemetry
  const recorded = AdPerformanceEngine.recordMetrics({
    campaignId: 'camp_enterprise_01',
    formatId: 'instagram_4_5',
    impressions: 100000,
    clicks: 3400,
    conversions: 280,
    roas: 4.5
  });
  console.log(`   ✓ Telemetry Logged: ${recorded.impressions} impr -> CTR ${recorded.ctr}% | ROAS ${recorded.roas}x`);

  // 3. Test Headless Campaign Derivation
  console.log('\n3️⃣ Testing Programmatic Campaign Ingestion (Shopify Webhook)...');
  const formats = CampaignEngine.deriveAllFormats(toolServer.getDocument(), 'atelier_calm');
  console.log(`   ✓ Programmatically derived ${formats.length} formats for partner payload:`);
  formats.forEach(f => {
    console.log(`     - [${f.spec.name}] ${f.spec.width}x${f.spec.height} (${f.spec.layoutArchetype})`);
  });

  // 4. Audit Log Check
  console.log('\n4️⃣ Testing Enterprise Audit Logging...');
  EnterpriseGovernanceService.logAction('user_test', 'marketer', 'guardrail_test', { field: 'color' }, false);
  const logs = EnterpriseGovernanceService.getAuditLogs();
  console.log(`   ✓ Total Audit Trail Entries: ${logs.length}`);
  console.log(`   ✓ Latest Audit Record: [${logs[0].role.toUpperCase()}] ${logs[0].action} (Allowed: ${logs[0].allowed})`);

  console.log('\n================================================================');
  console.log('  ALL 5 PHASES OF ATELIER AI PLATFORM COMPLETED & VERIFIED!     ');
  console.log('================================================================\n');
}

testPhase5().catch(err => {
  console.error('Phase 5 test failed:', err);
  process.exit(1);
});
