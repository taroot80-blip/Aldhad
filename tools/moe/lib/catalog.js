/* ============================================================
   سجلُّ الكتب — `knowledge/moe/catalog.json`
   ============================================================
   لكلِّ كتابٍ مجلَّدُه:
     knowledge/moe/books/<id>/
       book.pdf            الأصلُ كما نُزِّل (لا يُعدَّل)
       metadata.json       المخطَّطُ الذي طلبه المالك
       raw/text/page-*.txt نصُّ الطبقة النصّيّة كما هو
       raw/ocr/page-*.txt  ناتجُ الـOCR الخام (لا يُحذَف تلقائيًّا)
       markdown/book.md    النسخةُ المنقّاة
       images/             الصورُ والرسوم
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const { readJSON, writeJSON, slug, nowISO } = require('./util');
const { emptyBook } = require('./connector');

function load() { return readJSON(P.catalog, { version: 1, updated: '', books: {} }); }
function save(cat) { cat.updated = nowISO(); writeJSON(P.catalog, cat); return cat; }

/* معرِّفٌ مقروءٌ يجمع الصفَّ والمادّةَ والفصل، وإلّا فالعنوان */
function makeId(book, taken = new Set()) {
  const parts = [book.grade && ('ص' + book.grade), book.subject, book.semester && ('ف' + book.semester)].filter(Boolean);
  let base = slug(parts.length ? parts.join('-') : (book.title || 'كتاب'));
  if (!base) base = 'كتاب';
  let id = base, i = 2;
  while (taken.has(id)) id = base + '-' + (i++);
  return id;
}

function dirOf(id) { return path.join(P.books, id); }
const paths = (id) => ({
  dir: dirOf(id),
  pdf: path.join(dirOf(id), 'book.pdf'),
  meta: path.join(dirOf(id), 'metadata.json'),
  rawText: path.join(dirOf(id), 'raw', 'text'),
  rawOcr: path.join(dirOf(id), 'raw', 'ocr'),
  md: path.join(dirOf(id), 'markdown', 'book.md'),
  images: path.join(dirOf(id), 'images'),
  probe: path.join(dirOf(id), 'raw', 'probe.json'),
});

function upsert(book) {
  const cat = load();
  /* ⚠️ `source_url` وحدَه لا يُثبت الهُويّة: صفحةُ فهرسٍ واحدةٍ قد تكون
     مصدرَ ثلاثين وثيقة، فمطابقتُها كانت تجعلها كلَّها سجلًّا واحدًا
     يدوس بعضُه بعضًا. فلا يُطابَق بها إلّا حين لا رابطَ تنزيلٍ للطرفَين. */
  const existingId = Object.keys(cat.books).find(id => {
    const b = cat.books[id];
    if (book.key && b.key) return b.key === book.key;
    if (book.download_url && b.download_url) return b.download_url === book.download_url;
    if (book.download_url || b.download_url) return false;
    return !!(book.source_url && b.source_url && b.source_url === book.source_url);
  });
  const id = existingId || makeId(book, new Set(Object.keys(cat.books)));
  const merged = { ...emptyBook(), ...(cat.books[id] || {}), ...clean(book), id_local: id };
  cat.books[id] = merged;
  save(cat);
  return { id, book: merged };
}

/* لا تُمسَح قيمةٌ موجودةٌ بقيمةٍ فارغةٍ جاءت من مصدرٍ ناقص */
function clean(b) {
  const o = {};
  for (const [k, v] of Object.entries(b)) if (v !== '' && v !== null && v !== undefined) o[k] = v;
  return o;
}

function get(id) { return load().books[id] || null; }
function all() { const c = load(); return Object.entries(c.books).map(([id, b]) => ({ id, ...b })); }
function set(id, patch) {
  const cat = load();
  cat.books[id] = { ...(cat.books[id] || emptyBook()), ...clean(patch) };
  save(cat);
  return cat.books[id];
}
function writeMeta(id) {
  const b = get(id);
  if (!b) return null;
  const p = paths(id);
  fs.mkdirSync(p.dir, { recursive: true });
  writeJSON(p.meta, b);
  return p.meta;
}
/* مطابقةٌ تسامحيّة على الصف/المادة/الفصل */
function matches(b, q) {
  const norm = (s) => String(s == null ? '' : s).toLowerCase();
  const hit = (field, want) => !want || norm(b[field]).includes(norm(want)) || norm(b.title).includes(norm(want));
  return hit('grade', q.grade) && hit('subject', q.subject) && hit('semester', q.semester) && hit('stage', q.stage)
    && (!q.q || norm(b.title + ' ' + b.subject + ' ' + b.grade).includes(norm(q.q)));
}

module.exports = { load, save, upsert, get, set, all, paths, dirOf, makeId, writeMeta, matches };
