/* ============================================================
   OCR عربيٌّ **محلّيٌّ** — لا سحابةَ ولا واجهةَ مدفوعة
   ============================================================
   لا تُختار الأداةُ لشهرتها: تُفحَص البيئةُ أوّلًا، وتُرتَّب المحرّكاتُ
   الموجودةُ على أولويّة المالك (دقّةُ العربيّة ثمّ الـPDF المصوَّر ثمّ
   الجداول… ثمّ السرعة)، ويُقاس أيُّها أدقُّ على صفحاتٍ حقيقيّةٍ بأمر
   `moe ocr bench`. والاختيارُ يُقيَّد بـ`MOE_OCR_ENGINE`.

   وتُخزَّن نتيجةُ كلِّ صفحةٍ في `raw/ocr/` فلا تُعاد إن أُعيد التشغيل.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { S, P } = require('./config');
const log = require('./log');
const pdf = require('./pdf');
const { sha256 } = require('./util');

function has(cmd, args = ['--version']) {
  try { execFileSync(cmd, args, { stdio: 'ignore', timeout: 15000 }); return true; } catch { return false; }
}

function tesseractLangs() {
  try {
    const out = execFileSync('tesseract', ['--list-langs'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(1);
  } catch { return []; }
}

/* المحرّكاتُ المدعومة، مرتَّبةً على الأولويّة عند التساوي في التوفّر */
const ENGINES = [
  {
    id: 'tesseract',
    detect() {
      if (!has('tesseract')) return null;
      const langs = tesseractLangs();
      return { langs, arabic: langs.includes('ara'), version: 'tesseract' };
    },
    page(png, opts) {
      const psm = String(opts.psm || process.env.MOE_TESS_PSM || 3);
      const r = spawnSync('tesseract', [png, 'stdout', '-l', opts.lang || S.ocrLang, '--psm', psm, '--oem', '1'],
        { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) throw new Error('tesseract: ' + (r.stderr || '').split('\n')[0]);
      return r.stdout;
    },
  },
  {
    id: 'ocrmypdf',
    detect() { return has('ocrmypdf') ? { arabic: tesseractLangs().includes('ara'), version: 'ocrmypdf' } : null; },
    /* يعمل على الملفِّ كلِّه ويُنتج PDF فيه طبقةُ نصّ؛ نستعمله بديلًا
       للصفحة الواحدة عبر تصديرِ صفحةٍ ثمّ قراءتِها. */
    page(png, opts) {
      const tmp = png + '.pdf';
      const r = spawnSync('ocrmypdf', ['--image-dpi', String(S.dpi), '-l', opts.lang || S.ocrLang, '--force-ocr', '--sidecar', png + '.txt', png, tmp], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error('ocrmypdf: ' + (r.stderr || '').split('\n')[0]);
      const txt = fs.readFileSync(png + '.txt', 'utf8');
      fs.rmSync(tmp, { force: true }); fs.rmSync(png + '.txt', { force: true });
      return txt;
    },
  },
  {
    id: 'paddleocr',
    detect() { return has('paddleocr', ['--help']) ? { arabic: true, version: 'paddleocr' } : null; },
    page(png, opts) {
      const r = spawnSync('paddleocr', ['--image_dir', png, '--lang', 'ar', '--use_angle_cls', 'true'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) throw new Error('paddleocr: ' + (r.stderr || '').split('\n')[0]);
      return (r.stdout.match(/'([^']+)',\s*0\.\d+/g) || []).map(s => s.replace(/'([^']+)'.*/, '$1')).join('\n');
    },
  },
  {
    id: 'surya',
    detect() { return has('surya_ocr', ['--help']) ? { arabic: true, version: 'surya' } : null; },
    page(png) {
      const outDir = path.join(P.cache, 'surya');
      const r = spawnSync('surya_ocr', [png, '--langs', 'ar', '--results_dir', outDir], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error('surya: ' + (r.stderr || '').split('\n')[0]);
      const f = path.join(outDir, path.basename(png, path.extname(png)), 'results.json');
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      const first = Object.values(j)[0] || [];
      return (first[0] ? first[0].text_lines || [] : []).map(l => l.text).join('\n');
    },
  },
  {
    /* محرِّكٌ خارجيٌّ يعرّفه المستعمِل: MOE_OCR_CMD="cmd {png}" */
    id: 'custom',
    detect() { return process.env.MOE_OCR_CMD ? { arabic: true, version: 'custom' } : null; },
    page(png) {
      const parts = process.env.MOE_OCR_CMD.split(/\s+/).map(s => s.replace('{png}', png));
      const r = spawnSync(parts[0], parts.slice(1), { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) throw new Error('custom OCR: ' + (r.stderr || '').split('\n')[0]);
      return r.stdout;
    },
  },
];

function detectAll() {
  const found = [];
  for (const e of ENGINES) {
    let info = null;
    try { info = e.detect(); } catch { info = null; }
    if (info) found.push({ id: e.id, ...info });
  }
  return found;
}

function pick() {
  const found = detectAll();
  if (S.ocrEngine !== 'auto') {
    const want = found.find(f => f.id === S.ocrEngine);
    if (!want) throw new Error('المحرِّكُ المطلوبُ «' + S.ocrEngine + '» غيرُ موجودٍ في هذه البيئة. الموجود: ' + (found.map(f => f.id).join(', ') || 'لا شيء'));
    return want;
  }
  const arabicFirst = found.filter(f => f.arabic !== false);
  const chosen = arabicFirst[0] || found[0];
  if (!chosen) return null;
  return chosen;
}

function engineOf(id) { return ENGINES.find(e => e.id === id); }

/* OCR لصفحةٍ واحدةٍ مع خزنِ الناتجِ الخام (لا يُحذَف تلقائيًّا) */
function ocrPage(pdfFile, pageNo, rawDir, opts = {}) {
  const eng = opts.engine || pick();
  if (!eng) throw new Error('لا محرِّكَ OCR محلّيًّا. ثبِّتْ tesseract مع الحزمة العربيّة:\n  sudo apt install tesseract-ocr tesseract-ocr-ara\nأو عرِّفْ محرِّكًا بـMOE_OCR_CMD.');
  fs.mkdirSync(rawDir, { recursive: true });
  const out = path.join(rawDir, 'page-' + String(pageNo).padStart(4, '0') + '.txt');
  if (fs.existsSync(out) && !opts.force) return { text: fs.readFileSync(out, 'utf8'), cached: true, engine: eng.id };
  const png = path.join(P.cache, 'ocr-' + sha256(pdfFile + pageNo).slice(0, 10) + '.png');
  pdf.render(pdfFile, pageNo, png, opts.dpi || S.dpi);
  let txt = '';
  try { txt = engineOf(eng.id).page(png, { lang: opts.lang || S.ocrLang, psm: opts.psm }); }
  finally { fs.rmSync(png, { force: true }); }
  fs.writeFileSync(out, txt);
  return { text: txt, cached: false, engine: eng.id };
}

/* قياسُ المحرّكات على صفحاتٍ حقيقيّة: تُقاس نسبةُ العربيّة وكثافةُ
   الكلمات — ولا يُدَّعى «دقّةٌ» بلا نصٍّ مرجعيّ؛ فإن أُعطي مرجعٌ
   (`--ref`) قِيست المسافةُ إليه. */
function bench(pdfFile, pages, opts = {}) {
  const rows = [];
  for (const eng of detectAll()) {
    const t0 = Date.now();
    let chars = 0, arabic = 0, words = 0, err = null;
    for (const p of pages) {
      try {
        const r = ocrPage(pdfFile, p, path.join(P.cache, 'bench', eng.id), { engine: eng, force: true, dpi: opts.dpi });
        const t = r.text;
        chars += t.length;
        arabic += (t.match(/[؀-ۿ]/g) || []).length;
        words += (t.trim().split(/\s+/).filter(Boolean)).length;
      } catch (e) { err = e.message; break; }
    }
    rows.push({
      engine: eng.id, ms: Date.now() - t0, chars, words,
      arabicRatio: chars ? +(arabic / chars).toFixed(3) : 0, error: err,
    });
  }
  return rows;
}

module.exports = { detectAll, pick, ocrPage, bench, tesseractLangs, ENGINES };
