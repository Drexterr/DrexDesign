import { chromium } from 'playwright';
import * as path from 'path';

async function testEditorUI() {
  console.log('🚀 Starting browser verification of Atelier AI Creative Editor...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const artifactsDir = 'C:\\Users\\bharat.jain\\.gemini\\antigravity\\brain\\676741e6-e184-423d-a100-6c8d1df19d58';

  try {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 15000 });
    console.log('✓ Page loaded');

    // 1. Initial State Screenshot
    const initialShot = path.join(artifactsDir, 'phase5_editor_initial.png');
    await page.screenshot({ path: initialShot });
    console.log(`✓ Saved initial screenshot: ${initialShot}`);

    // 2. Click "Operate Editor with Claude"
    console.log('🤖 Triggering Claude Agent session...');
    await page.click('button:has-text("Operate Editor with Claude")');

    // Wait for generation to complete (render image to appear)
    await page.waitForSelector('img[alt="Atelier Render"]', { timeout: 60000 });
    console.log('✓ Canvas rendered successfully with Claude agent layers');

    // Wait a brief moment for state to settle
    await page.waitForTimeout(2000);

    const generatedShot = path.join(artifactsDir, 'phase5_editor_generated.png');
    await page.screenshot({ path: generatedShot });
    console.log(`✓ Saved generated canvas screenshot: ${generatedShot}`);

    // 3. Click on a Layer in the Layer Tree to test selection & inspector
    console.log('🔍 Testing layer selection & inspector...');
    const firstLayer = await page.waitForSelector('text=Primary Headline', { timeout: 5000 });
    await firstLayer.click();
    await page.waitForTimeout(1000);

    // Switch to Inspector tab
    await page.click('button:has-text("Inspect")');
    await page.waitForTimeout(1000);

    const inspectorShot = path.join(artifactsDir, 'phase5_editor_inspector.png');
    await page.screenshot({ path: inspectorShot });
    console.log(`✓ Saved inspector screenshot: ${inspectorShot}`);

    // 4. Click on Agent Stream tab
    console.log('⚡ Testing Agent Stream visualizer...');
    await page.click('button:has-text("Stream")');
    await page.waitForTimeout(1000);

    const streamShot = path.join(artifactsDir, 'phase5_editor_agent_stream.png');
    await page.screenshot({ path: streamShot });
    console.log(`✓ Saved agent stream screenshot: ${streamShot}`);

    // 5. Click on Assets tab
    console.log('🖼 Testing Asset Library drawer...');
    await page.click('button:has-text("Assets")');
    await page.waitForTimeout(1000);

    const assetsShot = path.join(artifactsDir, 'phase5_editor_assets.png');
    await page.screenshot({ path: assetsShot });
    console.log(`✓ Saved asset library screenshot: ${assetsShot}`);

    console.log('\n🎉 ALL PHASE 5 BROWSER TESTS PASSED PERFECTLY!');
  } catch (err) {
    console.error('Browser test failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

testEditorUI();
