const fs = require('fs');
const path = require('path');

function searchDir(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      searchDir(fullPath, results);
    } else {
      if (/ai|gemini|assistant|chat|llm|rag/i.test(entry.name)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

const backendFiles = searchDir('backend');
const frontendFiles = searchDir('frontend/src');

console.log('Backend AI files:');
backendFiles.forEach(f => console.log(' -', f));

console.log('\nFrontend AI files:');
frontendFiles.forEach(f => console.log(' -', f));
