const fs = require('fs');
const path = require('path');

function searchFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      searchFiles(fullPath);
    } else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (/FloatingAiChatWidget|askAcademicAssistant|StudentAiAssistant|TeacherAiAssistant|\/api\/ai\//i.test(content)) {
        console.log('Matches in:', fullPath);
        // Find which lines
        const lines = content.split('\n');
        lines.forEach((l, i) => {
          if (/FloatingAiChatWidget|ai-assistant|\/api\/ai\/|aiService|teacherAiService/i.test(l)) {
            console.log(`  L${i+1}: ${l.trim()}`);
          }
        });
      }
    }
  }
}

searchFiles('frontend/src');
