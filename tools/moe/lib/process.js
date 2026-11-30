/* ============================================================
   خطُّ المعالجة: PDF ← نصٌّ/OCR ← تنظيفٌ ← بنيةٌ ← Markdown
   ============================================================
   • لا يُعاد عملُ صفحةٍ فيها نصٌّ سليم (شرطُ المالك: «لا تستخدم OCR
     للصفحات التي تحتوي أصلًا على نصٍّ جيّد»).
   • ويُكشَف **النصُّ المعطوبُ الترميز** فيُعامَل معاملةَ المصوَّر —
     وُجد فعلًا في كتابٍ من كتب المستودَع (`arabic ratio` في probe).
   • الخامُ يبقى في `raw/` ولا يُحذَف.
   • وإعادةُ التشغيل لا تُعيد ما لم يتغيّر (بصمةُ الملفّ + خيارات).
   ============================================================ */
const fs = require('fs'), path = require('path');
const pdf = require('./pdf');
const ocr = require('./ocr');
const clean = require('./clean');
const structure = require('./structure');
const markdown = require('./markdown');
const catalog = require('./catalog');
const log = require('./log');
const { S } = require('./config');
const { sha256File, writeText, writeJSON, readJSON, nowISO } = require('./util');

function pagesSpec(list) {
  if (!list || !list.length) return null;
  return list.join(',');
}

function processBook(id, opts = {}) {
  const b = catalog.get(id);
  if (!b) throw new Error('لا كتابَ بهذا المعرِّف: ' + id);
  const p = catalog.paths(id);
  if (!fs.existsSync(p.pdf)) throw new Error('ملفُّ الكتابِ غيرُ موجود: ' + p.pdf);

  const digest = sha256File(p.pdf);
  const fingerprint = [digest, S.dpi, S.ocrLang, opts.ocr || 'auto', opts.pages || 'all', '4'].join(':');
  const stamp = readJSON(path.join(p.dir, 'raw', 'stamp.json'), null);
  if (!opts.force && stamp && stamp.fingerprint === fingerprint && fs.existsSync(p.md)) {
    log.info('لم يتغيّر — تُخطّى المعالجة: ' + id);
    return { id, skipped: true, markdown: p.md };
  }

  log.step('معالجةُ «' + (b.title || id) + '»');
  const probe = pdf.probe(p.pdf);
  writeJSON(p.probe, probe);
  log.info('نوعُ الملفّ: ' + probe.kind + ' · صفحات: ' + probe.pages + ' · تحتاج OCR: ' + probe.needsOcrPages.length);
  if (probe.encrypted) log.warn('الملفُّ مُعمًّى — إن منع الاستخراجَ فلا يُتحايل عليه (شرطُ الحماية).');

  const wanted = opts.pages
    ? parsePages(opts.pages, probe.pages)
    : Array.from({ length: probe.pages }, (_, i) => i + 1);

  const needOcr = new Set(probe.needsOcrPages);
  const ocrMode = opts.ocr || 'auto';   // auto | force | never
  const textPages = wanted.filter(n => ocrMode === 'force' ? false : !needOcr.has(n));
  const ocrPages = ocrMode === 'never' ? [] : wanted.filter(n => !textPages.includes(n));

  /* ١) الطبقةُ النصّيّة */
  let extracted = { pages: [] };
  if (textPages.length) extracted = pdf.text(p.pdf, pagesSpec(textPages));
  fs.mkdirSync(p.rawText, { recursive: true });
  for (const pg of extracted.pages) {
    writeText(path.join(p.rawText, 'page-' + String(pg.n).padStart(4, '0') + '.txt'), pg.raw || '');
  }

  /* ٢) الـOCR لما لا نصَّ فيه (أو نصُّه معطوب) */
  let engineUsed = '';
  const ocrOut = [];
  if (ocrPages.length) {
    const eng = ocr.pick();
    if (!eng) {
      log.warn('لا محرِّكَ OCR — ' + ocrPages.length + ' صفحةً ستبقى بلا نصّ. ثبِّتْ tesseract-ocr-ara.');
    } else {
      engineUsed = eng.id;
      log.info('OCR بـ' + eng.id + ' على ' + ocrPages.length + ' صفحة');
      let i = 0;
      for (const n of ocrPages) {
        const r = ocr.ocrPage(p.pdf, n, p.rawOcr, { engine: eng, force: opts.force && opts.reocr });
        ocrOut.push({ n, text: r.text });
        log.progress(++i, ocrPages.length, 'OCR');
      }
      log.progressEnd();
    }
  }

  /* ٣) جمعُ الصفحات بترتيبها */
  const byPage = new Map();
  for (const pg of extracted.pages) byPage.set(pg.n, pg.raw || '');
  for (const pg of ocrOut) byPage.set(pg.n, pg.text || '');
  const pagesIn = wanted.map(n => ({ n, text: byPage.get(n) || '' }));

  /* ٤) التنظيف */
  const cleaned = clean.cleanPages(pagesIn);
  log.info('أُسقط: ترويسة ' + cleaned.dropped.headers + ' · تذييل ' + cleaned.dropped.footers
    + ' · أرقامُ صفحات ' + cleaned.dropped.pageNumbers + ' · مشتبهٌ فيه ' + cleaned.suspects.length);
  writeJSON(path.join(p.dir, 'raw', 'suspects.json'), cleaned.suspects);

  /* ٥) البنية */
  const sizeHints = extracted.pages.length ? structure.headingsBySize(extracted.pages) : new Map();
  const outline = structure.buildOutline(cleaned.pages, { sizeHints, toc: probe.toc });
  const sections = structure.sectionize(cleaned.pages, outline);
  log.info('عناوينُ مكتشفة: ' + outline.length);

  /* ٦) الجداولُ والصور (للنصّيّة؛ والمصوَّرةُ لا تُستخرَج منها جداولُ نصّيّة) */
  let tables = [];
  if (textPages.length && opts.tables !== false) {
    try { tables = pdf.tables(p.pdf, pagesSpec(textPages.slice(0, 400))).tables || []; }
    catch (e) { log.warn('كشفُ الجداول أخفق: ' + e.message); }
  }
  let images = [];
  if (opts.images !== false) {
    try { images = pdf.images(p.pdf, p.images, { pages: pagesSpec(wanted), min: opts.minImageBytes || 40000 }).images || []; }
    catch (e) { log.warn('استخراجُ الصور أخفق: ' + e.message); }
  }

  /* ٧) Markdown */
  const meta = {
    ...b,
    pdf_kind: probe.kind,
    pages: probe.pages,
    ocr_required: ocrPages.length > 0,
    ocr_engine: engineUsed,
    processed_at: nowISO(),
    sha256: digest,
  };
  const md = outline.length
    ? markdown.build(meta, sections, { tables, images })
    : markdown.buildByPages(meta, cleaned.pages, { tables, images });
  writeText(p.md, md);

  catalog.set(id, {
    ...meta,
    local_file: path.relative(catalog.paths(id).dir, p.pdf) === 'book.pdf' ? p.pdf : p.pdf,
    markdown_file: p.md,
    headings: outline.length,
    suspects: cleaned.suspects.length,
  });
  catalog.writeMeta(id);
  writeJSON(path.join(p.dir, 'raw', 'stamp.json'), { fingerprint, at: nowISO() });

  log.ok('Markdown: ' + p.md + ' (' + md.length + ' حرفًا)');
  return { id, markdown: p.md, probe, outline: outline.length, suspects: cleaned.suspects.length, tables: tables.length, images: images.length, ocrPages: ocrPages.length, engine: engineUsed };
}

function parsePages(spec, max) {
  const out = [];
  for (const part of String(spec).split(',')) {
    const m = /^(\d+)?\s*-\s*(\d+)?$/.exec(part.trim());
    if (m) {
      const a = +(m[1] || 1), b = +(m[2] || max);
      for (let i = a; i <= Math.min(b, max); i++) out.push(i);
    } else if (part.trim()) out.push(+part.trim());
  }
  return [...new Set(out)].filter(n => n >= 1 && n <= max).sort((a, b) => a - b);
}

module.exports = { processBook, parsePages };
