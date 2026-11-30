/* أدواتٌ صغيرةٌ مشتركةٌ لوحدة `moe` */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function sha256File(f) {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(f, 'r'), buf = Buffer.alloc(1 << 20);
  let n;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
  fs.closeSync(fd);
  return h.digest('hex');
}
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function human(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const u = ['ب', 'ك.ب', 'م.ب', 'ق.ب'];
  let i = 0, v = bytes;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return v.toFixed(i ? 1 : 0) + ' ' + u[i];
}

/* معرِّفٌ ثابتٌ للكتاب: صالحٌ اسمًا لمجلَّد، ويحفظ العربيّة كما هي */
function slug(s, fallback = 'book') {
  const t = String(s || '').normalize('NFC')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[\/\\:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return t || fallback;
}

function readJSON(f, dflt = null) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return dflt; }
}
function writeJSON(f, obj) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n');
  fs.renameSync(tmp, f);
}
function writeText(f, s) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, s);
}
const nowISO = () => new Date().toISOString();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArabicDigits = (s) => String(s).replace(/[0-9]/g, d => AR_DIGITS[+d]);
const toLatinDigits = (s) => String(s).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
                                      .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));

module.exports = {
  sha256File, sha256, human, slug, readJSON, writeJSON, writeText,
  nowISO, sleep, toArabicDigits, toLatinDigits,
};
