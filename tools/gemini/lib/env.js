/* قراءةُ .env من جذر المشروع — بلا اعتماديّات */
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');

function loadEnv() {
  const p = path.join(ROOT, '.env');
  if (!fs.existsSync(p)) return {};
  const out = {};
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.+)/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

function getKey() {
  const env = { ...loadEnv(), ...process.env };
  return env.GEMINI_API_KEY || null;
}

module.exports = { loadEnv, getKey, ROOT };
