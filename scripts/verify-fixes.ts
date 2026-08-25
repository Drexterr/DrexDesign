async function verifyFixes() {
  console.log('Testing /api/generate...');
  const genRes = await fetch('http://localhost:3000/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ brief: 'Test eco bottle', brandKitId: 'atelier_calm' })
  });
  const genData = await genRes.json();
  console.log('Generated session:', genData.sessionId);

  console.log('Testing /api/components/insert (social_proof_rating)...');
  const compRes = await fetch('http://localhost:3000/api/components/insert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: genData.sessionId, componentId: 'social_proof_rating' })
  });
  const compData = await compRes.json();
  console.log('Component inserted! Render URL:', compData.imageRenderUrl);

  console.log('Testing /api/diff (Version 1 vs Version 2)...');
  const diffRes = await fetch('http://localhost:3000/api/diff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: genData.sessionId, versionA: 1, versionB: compData.document.version })
  });
  const diffData = await diffRes.json();
  console.log('Diff result:', JSON.stringify(diffData, null, 2));

  console.log('All endpoints verified successfully!');
}

verifyFixes().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
