/* ============================================================
   الفهرسُ المحلّيُّ — SQLite FTS5 (وبديلٌ نقيٌّ إن غاب)
   ============================================================
   لا قاعدةَ سحابيّةَ ولا خدمةَ متّجهات: `node:sqlite` مضمَّنٌ في نود ١٨+،
   وجدولُ FTS5 يكفي البحثَ في المتن. وتُخزَّن نسختان من كلِّ قطعة:
     `text` كما هي (للعرض)، و`norm` مطبَّعةً (للبحث) — فلا يضيع
     التشكيلُ من الكتاب لأجل البحث، ولا يحتاج الباحثُ أن يشكّل.
   وإن تعذّر `node:sqlite` سقط الفهرسُ إلى ملفٍّ JSON مقلوبٍ بسيط.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const { normalizeForSearch } = require('./clean');
const { readJSON, writeJSON } = require('./util');
const log = require('./log');

function sqlite() {
  try { return require('node:sqlite'); } catch { return null; }
}

/* تقطيعُ Markdown إلى قطعٍ يحمل كلٌّ منها موضعَه في الكتاب */
function chunksOf(mdText, bookId, bookTitle, { maxChars = 900 } = {}) {
  const lines = String(mdText).split('\n');
  let unit = '', lesson = '', page = null, h1 = bookTitle;
  const out = [];
  let buf = [];
  const flush = () => {
    const text = buf.join('\n').trim();
    buf = [];
    if (text.length < 12) return;
    out.push({ book: bookId, title: h1, unit, lesson, page, text, norm: normalizeForSearch(text) });
  };
  for (const line of lines) {
    const anchor = /^<!--\s*page:(\d+)\s*-->/.exec(line);
    if (anchor) { flush(); page = +anchor[1]; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      const level = h[1].length, title = h[2].trim();
      if (level === 1) h1 = title;
      else if (level === 2) { unit = title; lesson = ''; }
      else if (level === 3) lesson = title;
      else lesson = lesson ? lesson + ' › ' + title : title;
      continue;
    }
    if (/^---$/.test(line)) continue;
    buf.push(line);
    if (buf.join('\n').length >= maxChars && /^\s*$/.test(line)) flush();
  }
  flush();
  return out;
}

function openDb(create = true) {
  const mod = sqlite();
  if (!mod) return null;
  if (!create && !fs.existsSync(P.db)) return null;   // لا يُنشَأ ملفُّ قاعدةٍ لمجرّد القراءة
  fs.mkdirSync(path.dirname(P.db), { recursive: true });
  const db = new mod.DatabaseSync(P.db);
  if (create) {
    db.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS chunks USING fts5(
      book UNINDEXED, title UNINDEXED, unit, lesson, page UNINDEXED,
      text UNINDEXED, norm, tokenize='unicode61 remove_diacritics 2')`);
    db.exec('CREATE TABLE IF NOT EXISTS books (id TEXT PRIMARY KEY, title TEXT, grade TEXT, subject TEXT, semester TEXT, md TEXT, updated TEXT)');
  }
  return db;
}

/* بناءُ الفهرس — تزايُديٌّ: يُحذَف كتابٌ ويُعاد إدخالُه إن تغيّر فقط */
function buildIndex(books, { rebuild = false } = {}) {
  const db = openDb(true);
  if (!db) return buildJsonIndex(books, { rebuild });
  if (rebuild) { db.exec('DELETE FROM chunks'); db.exec('DELETE FROM books'); }
  let added = 0, skipped = 0;
  const seen = db.prepare('SELECT id, updated FROM books').all().reduce((m, r) => (m[r.id] = r.updated, m), {});
  const del = db.prepare('DELETE FROM chunks WHERE book = ?');
  const delBook = db.prepare('DELETE FROM books WHERE id = ?');
  const ins = db.prepare('INSERT INTO chunks (book,title,unit,lesson,page,text,norm) VALUES (?,?,?,?,?,?,?)');
  const insBook = db.prepare('INSERT INTO books (id,title,grade,subject,semester,md,updated) VALUES (?,?,?,?,?,?,?)');
  for (const b of books) {
    if (!b.markdown_file || !fs.existsSync(b.markdown_file)) continue;
    const stamp = String(fs.statSync(b.markdown_file).mtimeMs);
    if (!rebuild && seen[b.id] === stamp) { skipped++; continue; }
    del.run(b.id); delBook.run(b.id);
    const md = fs.readFileSync(b.markdown_file, 'utf8');
    for (const c of chunksOf(md, b.id, b.title || b.id)) {
      ins.run(c.book, c.title, c.unit, c.lesson, c.page === null ? '' : String(c.page), c.text, c.norm);
      added++;
    }
    insBook.run(b.id, b.title || '', String(b.grade || ''), b.subject || '', String(b.semester || ''), b.markdown_file, stamp);
  }
  db.close();
  return { engine: 'sqlite-fts5', added, skippedBooks: skipped };
}

function quote(q) {
  const terms = normalizeForSearch(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return '';
  // عبارةٌ كاملةٌ إن كُتب بين علامتَي اقتباس، وإلّا كلُّ الكلمات (AND)
  if (/^".*"$/.test(q.trim())) return '"' + terms.join(' ') + '"';
  return terms.map(t => '"' + t + '"').join(' AND ');
}

function search(query, { limit = 20, book = null } = {}) {
  const db = openDb(false);
  if (!db) return searchJson(query, { limit, book });
  const m = quote(query);
  if (!m) return [];
  const sql = `SELECT book, title, unit, lesson, page, text,
      snippet(chunks, 6, '«', '»', ' … ', 14) AS snip, rank
    FROM chunks WHERE norm MATCH ? ${book ? 'AND book = ?' : ''}
    ORDER BY rank LIMIT ?`;
  const args = book ? [m, book, limit] : [m, limit];
  let rows = [];
  try { rows = db.prepare(sql).all(...args); }
  catch (e) { log.warn('استعلامٌ غيرُ صالح: ' + e.message); }
  db.close();
  return rows.map(r => ({ ...r, page: r.page ? +r.page : null }));
}

/* ---- البديلُ: فهرسٌ مقلوبٌ في JSON (إن غاب node:sqlite) ---- */
function buildJsonIndex(books, { rebuild = false } = {}) {
  const idx = rebuild ? { chunks: [], books: {} } : (readJSON(P.jsonIndex, { chunks: [], books: {} }));
  let added = 0;
  for (const b of books) {
    if (!b.markdown_file || !fs.existsSync(b.markdown_file)) continue;
    const stamp = String(fs.statSync(b.markdown_file).mtimeMs);
    if (idx.books[b.id] === stamp) continue;
    idx.chunks = idx.chunks.filter(c => c.book !== b.id);
    const md = fs.readFileSync(b.markdown_file, 'utf8');
    for (const c of chunksOf(md, b.id, b.title || b.id)) { idx.chunks.push(c); added++; }
    idx.books[b.id] = stamp;
  }
  writeJSON(P.jsonIndex, idx);
  return { engine: 'json', added };
}

function searchJson(query, { limit = 20, book = null } = {}) {
  const idx = readJSON(P.jsonIndex, { chunks: [] });
  const terms = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hits = [];
  for (const c of idx.chunks) {
    if (book && c.book !== book) continue;
    let score = 0;
    for (const t of terms) { const n = (c.norm.match(new RegExp('(^| )' + escapeRe(t), 'g')) || []).length; if (!n) { score = 0; break; } score += n; }
    if (score) hits.push({ ...c, snip: excerpt(c.text, terms[0]), rank: -score });
  }
  hits.sort((a, b) => a.rank - b.rank);
  return hits.slice(0, limit);
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function excerpt(text, term) {
  const norm = normalizeForSearch(text);
  const i = norm.indexOf(term);
  if (i < 0) return text.slice(0, 160);
  const start = Math.max(0, i - 60);
  return (start ? '… ' : '') + text.slice(start, start + 200) + ' …';
}

function stats() {
  const db = openDb(false);
  if (!db) {
    const idx = readJSON(P.jsonIndex, null);
    if (idx) return { engine: 'json', chunks: idx.chunks.length, books: Object.keys(idx.books).length };
    return { engine: sqlite() ? 'sqlite-fts5' : 'json', chunks: 0, books: 0, empty: true };
  }
  try {
    const c = db.prepare('SELECT count(*) AS n FROM chunks').get();
    const b = db.prepare('SELECT count(*) AS n FROM books').get();
    return { engine: 'sqlite-fts5', chunks: c.n, books: b.n };
  } catch {
    return { engine: 'sqlite-fts5', chunks: 0, books: 0, empty: true };   // قاعدةٌ بلا جداولَ بعد
  } finally { db.close(); }
}

module.exports = { buildIndex, search, chunksOf, stats, openDb };
