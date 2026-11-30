/* ============================================================
   بناءُ Markdown من الأقسام — مع مراسي الصفحات والصور والجداول
   ============================================================
   الهيكلُ يتبع الكتابَ نفسَه لا قالبًا مفروضًا: ما وُسم `level:1`
   يصير `##`، و`2` يصير `###`، و`3` يصير `####`. وإن لم يُكشَف عنوانٌ
   أصلًا خرج الكتابُ صفحاتٍ مرقَّمةً (`## صفحة ١٢`) — أصدقُ من
   بنيةٍ مخترَعة.

   ومرساةُ كلِّ صفحةٍ تعليقٌ خفيّ: <!-- page:23 --> — به يرجع الفهرسُ
   إلى رقم الصفحة، ويرجع القارئُ إلى الأصل.
   ============================================================ */
const { rebuildParagraphs } = require('./clean');
const { isHeadingLine } = require('./structure');
const { toArabicDigits } = require('./util');

function tableToMd(rows) {
  if (!rows || !rows.length) return '';
  const width = Math.max(...rows.map(r => r.length));
  const pad = (r) => { const c = r.slice(); while (c.length < width) c.push(''); return c; };
  const esc = (c) => String(c).replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim();
  const head = pad(rows[0]).map(esc);
  const body = rows.slice(1).map(r => pad(r).map(esc));
  return [
    '| ' + head.join(' | ') + ' |',
    '| ' + head.map(() => '---').join(' | ') + ' |',
    ...body.map(r => '| ' + r.join(' | ') + ' |'),
  ].join('\n');
}

/* تقسيمُ أسطرِ القسم إلى دفعاتٍ متتاليةٍ بحسب الصفحة، ليُوضَع لكلٍّ
   مرساتُها. ويقبل السطرُ الصيغتَين: نصًّا مجرَّدًا أو `{ t, p }`. */
function pageRuns(lines, fallbackPage) {
  const runs = [];
  for (const raw of lines || []) {
    const t = typeof raw === 'string' ? raw : raw.t;
    const p = typeof raw === 'string' ? fallbackPage : raw.p;
    const last = runs[runs.length - 1];
    if (last && last.page === p) last.lines.push(t);
    else runs.push({ page: p, lines: [t] });
  }
  return runs;
}

/* سطرٌ من المتن قد يبدأ بـ`#` أو `|` أو `---` من خطأِ OCR فيُقرأ عنوانًا
   أو جدولًا في Markdown — فيُهرَّب أوّلُه ولا يُحذَف منه حرف. */
function escapeLine(line) {
  return String(line).replace(/^(\s*)(#{1,6}|-{3,}|={3,}|\|)/, '$1\\$2');
}

function frontMatter(meta) {
  const keys = ['title', 'subject', 'grade', 'stage', 'semester', 'academicYear', 'author', 'publisher', 'source_url', 'sha256', 'processed_at', 'ocr_required', 'pdf_kind', 'ocr_engine'];
  const lines = ['---'];
  for (const k of keys) {
    const v = meta[k];
    if (v === '' || v === undefined || v === null) continue;
    lines.push(k + ': ' + (typeof v === 'string' && /[:#]/.test(v) ? JSON.stringify(v) : v));
  }
  lines.push('---');
  return lines.join('\n');
}

/* sections: من `structure.sectionize`؛ tables/images: مفهرسةٌ بالصفحة */
function build(meta, sections, { tables = [], images = [], includeFrontMatter = true } = {}) {
  const out = [];
  if (includeFrontMatter) out.push(frontMatter(meta), '');
  out.push('# ' + (meta.title || 'كتابٌ بلا عنوان'), '');

  const tablesByPage = new Map();
  for (const t of tables) { if (!tablesByPage.has(t.page)) tablesByPage.set(t.page, []); tablesByPage.get(t.page).push(t); }
  const imagesByPage = new Map();
  for (const im of images) { if (!imagesByPage.has(im.page)) imagesByPage.set(im.page, []); imagesByPage.get(im.page).push(im); }

  const emittedPages = new Set();
  const emitExtras = (pageNos) => {
    for (const n of pageNos) {
      if (emittedPages.has(n)) continue;
      emittedPages.add(n);
      for (const t of tablesByPage.get(n) || []) { const md = tableToMd(t.rows); if (md) out.push('', md, ''); }
      for (const im of imagesByPage.get(n) || []) out.push('', '![صورةٌ من صفحة ' + toArabicDigits(n) + '](images/' + im.file + ')', '');
    }
  };

  for (const s of sections) {
    if (s.title) out.push('', '#'.repeat(Math.min(6, s.level + 1)) + ' ' + s.title, '');
    for (const run of pageRuns(s.lines, s.page)) {
      out.push('', '<!-- page:' + run.page + ' -->');
      const body = rebuildParagraphs(run.lines.map(escapeLine), { isHeading: isHeadingLine });
      if (body.trim()) out.push('', body, '');
      emitExtras([run.page]);
    }
    emitExtras(s.pages && s.pages.length ? s.pages : [s.page]);
  }

  // ما بقي من جداولَ وصورٍ في صفحاتٍ لم تُذكَر
  emitExtras([...new Set([...tablesByPage.keys(), ...imagesByPage.keys()])]);

  return out.join('\n').replace(/\n{4,}/g, '\n\n\n').trim() + '\n';
}

/* كتابٌ بلا عناوينَ مكشوفة: صفحاتٌ مرقَّمة */
function buildByPages(meta, cleanPages, opts = {}) {
  const sections = cleanPages.map(p => ({ level: 1, title: 'صفحة ' + toArabicDigits(p.n), page: p.n, pages: [p.n], lines: p.lines.map(t => ({ t, p: p.n })) }));
  return build(meta, sections, opts);
}

module.exports = { build, buildByPages, tableToMd, frontMatter, escapeLine, pageRuns };
