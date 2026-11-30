/* سجلٌّ موجز — **لا يُكتَب فيه شيءٌ من متن الكتب** (شرطُ الخصوصيّة):
   العناوينُ والمساراتُ والأحجامُ والأخطاءُ فقط. */
const fs = require('fs'), path = require('path');
const { P } = require('./config');

const QUIET = !!process.env.MOE_QUIET;
let stream = null;
function file() {
  if (!stream) {
    fs.mkdirSync(P.logs, { recursive: true });
    stream = fs.createWriteStream(path.join(P.logs, 'moe.log'), { flags: 'a' });
  }
  return stream;
}
function w(level, msg) {
  try { file().write(new Date().toISOString() + ' ' + level + ' ' + msg + '\n'); } catch { /* السجلُّ ترفٌ لا شرط */ }
}
const out = (s) => { if (!QUIET) process.stdout.write(s + '\n'); };

module.exports = {
  info: (m) => { w('INFO', m); out('  ' + m); },
  step: (m) => { w('STEP', m); out('\n▶ ' + m); },
  ok: (m) => { w('OK', m); out('  ✅ ' + m); },
  warn: (m) => { w('WARN', m); out('  ⚠️  ' + m); },
  err: (m) => { w('ERR', m); out('  ✗ ' + m); },
  plain: out,
  progress(done, total, label) {
    if (QUIET || !process.stdout.isTTY) return;
    const pct = total ? Math.min(100, Math.round(done * 100 / total)) : 0;
    const bar = '█'.repeat(Math.round(pct / 4)).padEnd(25, '·');
    process.stdout.write('\r  ' + label + ' ' + bar + ' ' + pct + '%   ');
  },
  progressEnd() { if (!QUIET && process.stdout.isTTY) process.stdout.write('\n'); },
};
