/* ============================================================
   الجردُ — كلُّ ما في المصدر لمادّةٍ أو نمطِ موادّ، بلا تنزيل
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩): «أيُّ شيءٍ تجده في مواقع الوزارة خاصٌّ باللغة
   العربيّة، اغتنمه في خدمة الطالب وخدمة المعلّم». والاغتنامُ يبدأ
   **بالجرد**: أن نعلم ما هناك قبل أن ننزّل شيئًا.

   وهذا الملفُّ يمشي على مساراتِ شجرةِ اللوكاب المطابقةِ لنمطٍ من أسماء
   الموادّ، ويسأل الواجهةَ عن كلِّ (مسار × فصل × جمهور)، فيكتب في
   `knowledge/moe/inventory-<الوسم>.json` كلَّ ما وجد بأصنافه.

   ▸ **طلبٌ واحدٌ لا ثلاثة**: الاستجابةُ الواحدةُ تحمل `books`
     و`examFiles` و`videos` معًا، فتُقسَم عندنا ولا تُطلَب ثلاثَ مرّات.
   ▸ **ولا تنزيلَ ههنا**: الجردُ سجلٌّ لا محتوى؛ والتنزيلُ أمرٌ لاحقٌ
     يقرّره المالك بعد أن يرى ما هناك.
   ▸ والعامُ في كلِّ سجلٍّ من `createdDate` موسومًا بمصدره (§`model.js`).
   ============================================================ */
const path = require('path');
const http = require('./http');
const log = require('./log');
const { P } = require('./config');
const { readJSON, writeJSON, nowISO, slug } = require('./util');
const { Connector, dig } = require('./connector');
const lookups = require('./lookups');

const OUT = (tag) => path.join(P.home, 'inventory-' + slug(tag || 'all') + '.json');

/* أصنافُ الاستجابة الثلاثة، وكلٌّ يُقرأ باستراتيجيّةٍ من ملفِّ المصدر */
const SECTIONS = [
  { key: 'books', resultPath: 'books', strategy: 'librarysearch', label: 'كتب' },
  { key: 'exams', resultPath: 'examFiles', strategy: 'librarysearch-exams', label: 'مراجعاتٌ وأوراقُ عمل' },
  { key: 'videos', resultPath: 'videos', strategy: 'librarysearch-videos', label: 'مرئيّات' },
];

function strategyOf(profile, name) {
  return (profile.access || []).find(a => (a.name || a.kind) === name) || null;
}

/* المساراتُ المطابقةُ لنمطِ أسماء الموادّ — من الشجرة الممسوحة لا من الشبكة */
function matchPaths(re, tree = lookups.load()) {
  if (!tree) throw new Error('لم تُمسَحْ شجرةُ التصنيف بعد — `moe lookups build`');
  return (tree.leaves || []).filter(l => !l.emptyAt && re.test((l.texts && l.texts.subject) || ''));
}

async function build(profile, opts = {}) {
  const {
    match = 'عربي', tag = match, terms = [1, 2], audiences = [1, 2],
    tree = lookups.load(), limit = 0,
  } = opts;
  const re = match instanceof RegExp ? match : new RegExp(match);
  let paths = matchPaths(re, tree);
  if (limit) paths = paths.slice(0, limit);

  const conn = new Connector(profile);
  const st = {};
  for (const sec of SECTIONS) st[sec.key] = strategyOf(profile, sec.strategy);
  const books = strategyOf(profile, 'librarysearch');
  if (!books) throw new Error('لا استراتيجيّةَ «librarysearch» في ملفِّ المصدر');

  const AUD = { 1: 'student', 2: 'teacher' };
  const items = { books: [], exams: [], videos: [] };
  const errors = [];
  let requests = 0;

  log.step('جردُ «' + match + '» — ' + paths.length + ' مسارًا × ' + terms.length + ' فصلًا × ' + audiences.length + ' جمهورًا');

  for (const p of paths) {
    for (const term of terms) {
      for (const aud of audiences) {
        const vars = {
          typeId: p.educationType, stageId: p.stage, gradeId: p.grade, subjectId: p.subject,
          semester: term, booksFor: aud,
        };
        let body = null;
        requests++;
        try {
          body = await conn.postJSON(
            String(books.url).replace('{base}', profile.base), books, vars);
        } catch (e) {
          errors.push({ path: p, term, audience: AUD[aud], error: e.message });
          continue;
        }
        for (const sec of SECTIONS) {
          const strat = st[sec.key] || books;
          const arr = dig(body, sec.resultPath);
          if (!Array.isArray(arr)) continue;
          for (const it of arr) {
            const rec = conn.mapFields(it, strat, (v) => dig(it, v));
            items[sec.key].push({
              ...rec,
              kind: sec.key,
              audience: AUD[aud],
              examFileType: it.examFileType || null,
              educationType: p.educationType, educationTypeAr: p.texts.educationType,
              stageId: p.stage, stageAr: p.texts.stage,
              gradeId: p.grade, gradeAr: p.texts.grade,
              subjectId: p.subject, subjectAr: p.texts.subject,
              term,
            });
          }
        }
      }
    }
  }

  /* الملفُّ الواحدُ قد يظهر في أكثرِ من استعلام — يُوحَّد بمعرِّفه وصنفه */
  for (const k of Object.keys(items)) {
    const seen = new Map();
    for (const r of items[k]) {
      const key = k + ':' + (r.id || r.download_url || r.title);
      if (!seen.has(key)) seen.set(key, r);
    }
    items[k] = [...seen.values()];
  }

  const out = {
    generated: nowISO(), profile: profile.id || '', base: profile.base,
    match: String(match), paths: paths.length, requests, errors,
    counts: Object.fromEntries(Object.entries(items).map(([k, v]) => [k, v.length])),
    summary: summarize(items),
    items,
  };
  writeJSON(OUT(tag), out);
  /* صفرٌ بلا خطأٍ يخدع: الطلبُ نجح والجوابُ فارغ. وأغلبُ سببه أنّ
     مفاتيحَ قالبِ الجسم في ملفِّ المصدر لا تطابق ما يُمَدُّ به الجردُ
     (`typeId` · `stageId` · `gradeId` · `subjectId` · `semester`). */
  const found = out.counts.books + out.counts.exams + out.counts.videos;
  if (requests && !found && !errors.length) {
    log.warn('نجحت ' + requests + ' استعلاماتٍ وردَّت كلُّها فارغةً — راجعْ مفاتيحَ `body`'
      + ' في استراتيجيّة «librarysearch»: يمدُّها الجردُ بـ'
      + 'typeId · stageId · gradeId · subjectId · semester · booksFor');
  }
  log.ok('الجرد: ' + OUT(tag) + ' — كتب ' + out.counts.books
    + ' · مراجعاتٌ وأوراق ' + out.counts.exams + ' · مرئيّات ' + out.counts.videos
    + ' (' + requests + ' طلبًا)');
  if (errors.length) log.warn('أخفق ' + errors.length + ' استعلامًا — مسجَّلةٌ في `errors`');
  return out;
}

function summarize(items) {
  const all = [...items.books, ...items.exams, ...items.videos];
  const by = (f) => {
    const m = {};
    for (const r of all) { const k = r[f] || '—'; m[k] = (m[k] || 0) + 1; }
    return m;
  };
  const years = {};
  for (const r of all) { const y = r.academicYear || '—'; years[y] = (years[y] || 0) + 1; }
  return {
    byKind: { books: items.books.length, exams: items.exams.length, videos: items.videos.length },
    byAudience: by('audience'),
    byStage: by('stageAr'),
    byGrade: by('gradeAr'),
    bySubject: by('subjectAr'),
    byYear: years,
    examTypes: {
      مراجعات: items.exams.filter(r => r.examFileType === 1).length,
      'أوراق عمل': items.exams.filter(r => r.examFileType === 2).length,
    },
  };
}

function load(tag) { return readJSON(OUT(tag), null); }

module.exports = { build, load, matchPaths, summarize, SECTIONS, OUT };
