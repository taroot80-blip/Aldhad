/* ============================================================
   الوصلُ بين المنهج والكتاب — **بدليلٍ من الكتاب نفسِه**
   ============================================================
   القاعدةُ الصارمة: لا يُدَّعى أنّ درسًا في صفحةٍ إلّا بإثباتٍ من
   الكتاب. فالوصلُ ههنا لا يُنشَأ إلّا إذا وُجد عنوانُ الدرس (أو الوحدة)
   في متنِ الكتاب المستخرَج، ويُحفَظ معه:

     { page, snippet, method: 'text' | 'ocr', matched }

   وما جاء من OCR يُوسَم `uncertain` فلا يُعامَل معاملةَ اليقين.
   وما لم يُوجَد لا يُوصَل — ويُسجَّل في `unmatched` ليُعرَف الناقص.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const { readJSON, writeJSON, nowISO } = require('./util');
const { emptyLink, validateLink, normalizeYear, yearsMatch } = require('./model');
const { normalizeForSearch } = require('./clean');
const curriculum = require('./curriculum');
const catalog = require('./catalog');
const log = require('./log');

const FILE = () => path.join(P.home, 'links.json');
const load = () => readJSON(FILE(), { updated: '', links: [], unmatched: [] });
const save = (s) => { s.updated = nowISO(); writeJSON(FILE(), s); return s; };

/* طريقةُ استخراج صفحةٍ بعينها من سجلِّ الفحص (probe) */
function methodForPage(bookId, page) {
  const p = catalog.paths(bookId);
  const probe = readJSON(p.probe, null);
  if (!probe) return 'manual';
  return (probe.needsOcrPages || []).includes(page) ? 'ocr' : 'text';
}

/* هل يصلح هذا الكتابُ لهذه العقدة؟ — الهُويّةُ قبل النصّ */
function candidateBooks(node, books) {
  return books.filter(b => {
    if (b.academicYear && node.academicYear && !yearsMatch(b.academicYear, node.academicYear)) return false;
    if (b.grade && node.grade && String(b.grade) !== String(node.grade)) return false;
    if (b.subject && node.subject && !normalizeForSearch(b.subject).includes(normalizeForSearch(node.subject))
      && !normalizeForSearch(node.subject).includes(normalizeForSearch(b.subject))) return false;
    if (b.semester && node.semester && String(b.semester) !== String(node.semester)) return false;
    if (b.educationSystem && node.educationSystem && b.educationSystem !== node.educationSystem) return false;
    return !!b.markdown_file && fs.existsSync(b.markdown_file);
  });
}

/* بحثٌ عن عنوانِ الدرس **في ملفِّ الكتاب نفسِه** لا في الفهرس:
   يُمشَّى الـMarkdown سطرًا سطرًا مع تتبُّع مراسي الصفحات، فيكون
   الدليلُ صفحةً بعينها ونصًّا منها. وهذا أوثقُ من الاعتماد على تقطيع
   الفهرس — إذ عناوينُ الأقسام لا تدخل متنَ القطع. */
function findEvidence(title, bookId) {
  const b = catalog.get(bookId);
  if (!b || !b.markdown_file || !fs.existsSync(b.markdown_file)) return null;
  const key = normalizeForSearch(title);
  if (key.split(' ').filter(Boolean).length < 2) return null;   // كلمةٌ واحدةٌ لا تكفي دليلًا
  const lines = fs.readFileSync(b.markdown_file, 'utf8').split('\n');
  let page = null;
  for (let i = 0; i < lines.length; i++) {
    const anchor = /^<!--\s*page:(\d+)\s*-->/.exec(lines[i]);
    if (anchor) { page = +anchor[1]; continue; }
    const bare = lines[i].replace(/^#{1,6}\s+/, '').trim();
    if (!bare) continue;
    if (!normalizeForSearch(bare).includes(key)) continue;
    if (!page) continue;                        // بلا صفحةٍ لا دليل
    const snippet = lines.slice(i, i + 4).join(' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
    return { page, snippet, method: methodForPage(bookId, page), matched: title };
  }
  return null;
}

function add(link) {
  const l = { ...emptyLink(), ...link, createdAt: nowISO() };
  const { errs } = validateLink(l);
  if (errs.length) throw new Error('وصلٌ مرفوض: ' + errs.join(' · '));
  const store = load();
  const i = store.links.findIndex(x => x.curriculumId === l.curriculumId && x.bookId === l.bookId);
  if (i >= 0) store.links[i] = l; else store.links.push(l);
  save(store);
  return l;
}

/* وصلٌ آليٌّ لعامٍ بعينه — يعرض ما وُصل وما لم يُوصَل، ولا يدّعي شيئًا */
function autoLink({ year, grade = null, subject = null } = {}) {
  const y = normalizeYear(year);
  const nodes = curriculum.list({ year: y, grade, subject });
  const books = catalog.all();
  const store = load();
  store.links = store.links.filter(l => !nodes.some(n => n.id === l.curriculumId));
  store.unmatched = store.unmatched.filter(u => u.year !== y);

  let made = 0;
  for (const node of nodes) {
    const title = node.lesson || node.unit;
    if (!title) continue;
    const cands = candidateBooks(node, books);
    let done = false;
    for (const b of cands) {
      const ev = findEvidence(title, b.id);
      if (!ev) continue;
      const l = {
        curriculumId: node.id, bookId: b.id,
        pages: [ev.page, ev.page],
        evidence: ev,
        confidence: ev.method === 'text' ? 0.9 : 0.6,
        createdAt: nowISO(),
        uncertain: ev.method === 'ocr',
      };
      const { errs } = validateLink(l);
      if (errs.length) { log.warn(errs.join(' · ')); continue; }
      store.links.push(l);
      made++; done = true;
      break;
    }
    if (!done) {
      store.unmatched.push({
        year: y, curriculumId: node.id, title,
        grade: node.grade, subject: node.subject, semester: node.semester,
        reason: cands.length ? 'لم يُوجَدْ عنوانُ الدرس في متن الكتاب' : 'لا كتابَ مطابقَ الهُويّة',
      });
    }
  }
  save(store);
  log.ok('وُصل ' + made + ' درسًا · بلا وصلٍ ' + store.unmatched.filter(u => u.year === y).length);
  return { year: y, linked: made, unmatched: store.unmatched.filter(u => u.year === y).length };
}

/* إعادةُ التحقّق: هل ما زال الدليلُ قائمًا في الكتاب؟ */
function verify() {
  const store = load();
  const out = { ok: 0, broken: [] };
  for (const l of store.links) {
    const ev = findEvidence(l.evidence.matched, l.bookId);
    if (ev && ev.page === l.evidence.page) out.ok++;
    else out.broken.push({ ...l, now: ev ? ev.page : null });
  }
  return out;
}

function list(q = {}) {
  const store = load();
  const nodes = new Map(curriculum.list({ year: q.year }).map(n => [n.id, n]));
  return store.links
    .filter(l => !q.year || nodes.has(l.curriculumId))
    .map(l => ({ ...l, node: nodes.get(l.curriculumId) || null }));
}

module.exports = { autoLink, add, verify, list, load, findEvidence, candidateBooks, methodForPage, FILE };
