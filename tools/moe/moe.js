#!/usr/bin/env node
/* ============================================================
   moe — المكتبةُ الإلكترونيّةُ لوزارة التربية الكويتيّة، محلّيًّا
   ============================================================
   شغّلْه:  node tools/moe/moe.js <أمر>
   أو:      npm --prefix tools run moe -- <أمر>

   الأوامر:
     doctor                       فحصُ البيئة (بايثون، pymupdf، OCR، sqlite)
     discover [--base URL]        دراسةُ الموقع وبناءُ ملفِّ المصدر
              [--html FILE]       تحليلُ صفحةٍ محفوظةٍ بلا شبكة
     search "نص" [--grade "الحادي عشر" --subject "قواعد النحو" --semester 1]
              [--type "التعليم العام"] [--for student|teacher] [--local]
              [--exams]   أوراقُ المراجعة وأوراقُ العمل بدل الكتب
     download <id> | --grade 11 --subject "…" [--yes] [--force]
     bulk --grade 11 --subject "…" [--yes]           تنزيلُ منهجٍ كاملٍ بعد تأكيدك
     add <file.pdf> --year 2026-2027 --grade 11 --subject "…" --semester 1 [--system general|paths]
     sources list | probe [--only id,id] [--year 2026-2027]     فحصُ المصادر الرسميّة
     lookups build [--max 600] | show [--level grade] | stats     مسحُ شجرة التصنيف
     inventory build --match "عربي|نحو" [--for student|teacher]  جردُ كلِّ ما في المصدر
             resolve --grade "الحادي عشر" --subject "النحو"        اسمٌ عربيٌّ ← معرِّف
     curriculum fetch [--stage الثانوية] [--yes]     وثائقُ المعايير الوطنيّة
                import <id>|--file <md> --year … | list | stats
     link auto --year 2026-2027 | list | verify                 وصلُ المنهج بالكتاب بدليل
     report --year 2026-2027                                    تقريرُ الاكتشاف
     process <id> | --all [--ocr auto|force|never] [--pages 1-40] [--force]
     ocr detect | bench --file <pdf> [--pages 30,31]
     index build|rebuild|stats
     knowledge build | search "نص" [--book id]
     list
     restore [--only id,id] [--match "عربي|نحو"] [--no-process]
              إعادةُ بناءِ المكتبةِ في حاويةٍ جديدةٍ من السجلِّ الملتزَم
     update [--yes]
     menu                          الوضعُ التفاعليّ

   والكتبُ كلُّها تبقى في `knowledge/moe/` على جهازك.
   ============================================================ */
/* `node:sqlite` تجريبيٌّ في نود ٢٢ فيطبع تحذيرًا في كلِّ تشغيل — يُكتَم
   وحدَه دون سائر التحذيرات. */
process.removeAllListeners('warning');
process.on('warning', (w) => {
  if (w.name === 'ExperimentalWarning' && /SQLite/i.test(w.message)) return;
  console.warn(w.name + ': ' + w.message);
});
const fs = require('fs'), path = require('path'), readline = require('readline');
const { P, S, ensureDirs } = require('./lib/config');
const log = require('./lib/log');
const util = require('./lib/util');
const catalog = require('./lib/catalog');
const profileLib = require('./lib/profile');
const { Connector } = require('./lib/connector');
const searchindex = require('./lib/searchindex');
const knowledge = require('./lib/knowledge');
const fetchbook = require('./lib/fetchbook');

function parseArgs(argv) {
  const out = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) out.flags[a.slice(2, eq)] = a.slice(eq + 1);
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out.flags[a.slice(2)] = argv[++i];
      else out.flags[a.slice(2)] = true;
    } else out._.push(a);
  }
  return out;
}

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, ans => { rl.close(); resolve(ans.trim()); });
  });
}
async function confirm(msg, flags) {
  if (flags.yes || flags.y) return true;
  const a = await ask(msg + ' [y/N] ');
  return /^(y|yes|ن|نعم)$/i.test(a);
}

function table(rows, cols) {
  if (!rows.length) { log.plain('  (لا نتائج)'); return; }
  const widths = cols.map(c => Math.max(c.label.length, ...rows.map(r => String(r[c.key] ?? '').length)));
  const line = (cells) => '  ' + cells.map((c, i) => String(c ?? '').padEnd(widths[i])).join('  ');
  log.plain(line(cols.map(c => c.label)));
  log.plain('  ' + widths.map(w => '─'.repeat(w)).join('  '));
  for (const r of rows) log.plain(line(cols.map(c => r[c.key])));
}

function bookRows(books) {
  return books.map((b, i) => ({
    n: util.toArabicDigits(i + 1),
    id: b.id || b.key || '',
    title: (b.title || '').slice(0, 46),
    stage: b.stage || '',
    grade: b.grade || '',
    subject: (b.subject || '').slice(0, 20),
    semester: b.semester || '',
    year: b.academicYear || '',
    state: b.markdown_file && fs.existsSync(b.markdown_file) ? '✅ معالَج'
      : (b.local_file && fs.existsSync(b.local_file) ? '⬇️ منزَّل' : '· بعيد'),
  }));
}
const BOOK_COLS = [
  { key: 'n', label: '#' }, { key: 'id', label: 'المعرِّف' }, { key: 'title', label: 'الكتاب' },
  { key: 'stage', label: 'المرحلة' }, { key: 'grade', label: 'الصف' }, { key: 'subject', label: 'المادة' },
  { key: 'semester', label: 'الفصل' }, { key: 'year', label: 'العام' }, { key: 'state', label: 'الحالة' },
];

/* ---------------------------------------------------------- */

async function cmdDoctor() {
  const pdf = require('./lib/pdf');
  const ocr = require('./lib/ocr');
  log.step('فحصُ البيئة');
  const rows = [];
  rows.push({ k: 'node', v: process.version });
  rows.push({ k: 'python', v: (() => { try { return require('child_process').execFileSync(pdf.PY, ['-V'], { encoding: 'utf8' }).trim(); } catch { return '✗ غيرُ موجود'; } })() });
  rows.push({ k: 'pymupdf', v: pdf.available() ? '✅' : '✗ (python3 -m pip install pymupdf)' });
  const engines = ocr.detectAll();
  rows.push({ k: 'OCR', v: engines.length ? engines.map(e => e.id + (e.arabic ? ' (ara ✅)' : ' (بلا عربيّة ⚠️)')).join(' · ') : '✗ لا محرّك (apt install tesseract-ocr tesseract-ocr-ara)' });
  rows.push({ k: 'sqlite', v: (() => { try { require('node:sqlite'); return '✅ node:sqlite (FTS5)'; } catch { return '↩︎ بديلُ JSON'; } })() });
  rows.push({ k: 'الجذر', v: P.home });
  let prof = null;
  try { prof = profileLib.load(); } catch { /* لا ملفَّ بعد */ }
  rows.push({ k: 'ملفُّ المصدر', v: prof ? (prof._local ? 'محلّيٌّ ' : 'مُرسَلٌ ') + (prof.verified ? '✅ محقَّق' : '⚠️ غيرُ محقَّق — شغِّلْ discover') : '✗ لا شيء' });
  const st = searchindex.stats();
  rows.push({ k: 'الفهرس', v: st.engine + ' · قطع: ' + (st.chunks || 0) + ' · كتب: ' + (st.books || 0) });
  rows.push({ k: 'الكتب', v: String(catalog.all().length) });
  table(rows, [{ key: 'k', label: 'العنصر' }, { key: 'v', label: 'الحال' }]);
}

async function cmdDiscover(a) {
  const { discover } = require('./lib/discover');
  await discover({
    base: a.flags.base, html: a.flags.html, profile: a.flags.profile,
    query: a.flags.query ? { q: a.flags.query } : undefined,
  });
}

/* الأسماءُ العربيّةُ تُترجَم معرِّفاتٍ من شجرةِ اللوكاب قبل السؤال:
   الواجهةُ لا تفهم «الحادي عشر» بل ٢٨، ومعرِّفُ المادّة يختلف باختلاف
   الصفّ. وما التبس يُقال ملتبسًا ولا يُختار أحدُه بالهوى. */
function resolveQueryIds(prof, query, flags) {
  if (!prof.lookups) return { vars: {}, stamp: {} };
  const lookups = require('./lib/lookups');
  const tree = lookups.load();
  if (!tree) throw new Error('لم تُمسَحْ شجرةُ التصنيف بعد — شغِّلْ مرّةً واحدة: `moe lookups build`');
  const want = {
    educationType: flags.type || 'التعليم العام',   // الغالبُ، ويُبدَّل بـ--type
    stage: query.stage, grade: query.grade, subject: query.subject,
  };
  const r = lookups.resolve(want, tree);
  for (const am of r.ambiguous) {
    log.warn('«' + am.needle + '» يحتمل ' + util.toArabicDigits(am.matches.length) + ' في «' + am.level + '»'
      + (am.hint ? ' — ' + am.hint : ''));
    for (const m of am.matches.slice(0, 8)) log.plain('      ' + m.value + ' — ' + m.text);
  }
  if (r.ambiguous.length) throw new Error('لا يُسأل بمعرِّفٍ ملتبس — قيِّدِ الاستعلامَ ثمّ أعِدْ.');
  if (r.missing.length) throw new Error('لم يُطابَقْ في الشجرة: ' + r.missing.join(' · '));
  /* الواجهةُ تشترط الحقولَ الخمسةَ كلَّها، فما لم يُسألْ عنه يُؤخَذ ممّا
     تعيَّن بالضرورة في المساراتِ الباقية (`implied`) لا بتخمين. */
  const idOf = (k) => (r.ids[k] !== undefined ? r.ids[k] : r.implied[k]);
  const textOf = (k) => r.texts[k] || r.impliedTexts[k] || '';
  const num = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v));
  const vars = {
    typeId: num(idOf('educationType')), stageId: num(idOf('stage')),
    gradeId: num(idOf('grade')), subjectId: num(idOf('subject')),
    semester: num(query.semester),
    booksFor: flags.for === 'teacher' ? 2 : 1,
  };
  const short = ['typeId', 'stageId', 'gradeId', 'subjectId'].filter(k => vars[k] === undefined);
  if (short.length) throw new Error('لم تتعيَّنْ معرِّفاتٌ لازمة (' + short.join(' · ') + ') — زِدْ في تقييد الاستعلام');
  if (vars.semester === undefined) throw new Error('لا بدَّ من --semester (١ أو ٢): الواجهةُ تشترط الفصل');
  return {
    vars,
    stamp: {
      grade: textOf('grade') || query.grade || '',
      subject: textOf('subject') || query.subject || '',
      stage: textOf('stage'),
    },
  };
}

async function remoteSearch(query, flags) {
  const prof = profileLib.requireVerified(profileLib.load(flags.profile || S.profile));
  const { vars, stamp } = resolveQueryIds(prof, query, flags);
  const c = new Connector(prof);
  const only = flags.exams ? 'librarysearch-exams' : (flags.via || '');
  const res = await c.search({ ...query, ...vars }, { maxPages: +(flags.pages || 3), only });
  /* الواجهةُ تردُّ المعرِّفاتِ ولا تردُّ أسماءَها (كلُّ `libraryEducation*`
     فارغة)، فتُختَم السجلّاتُ بالأسماء التي تُرجمت منها. */
  for (const b of res.books) for (const [k, v] of Object.entries(stamp)) if (v && !b[k]) b[k] = v;
  if (!res.books.length && res.errors) for (const e of res.errors) log.warn(e);
  return { conn: c, ...res };
}

async function cmdSearch(a) {
  const query = {
    q: a._[0] || a.flags.q || '', grade: a.flags.grade, subject: a.flags.subject,
    semester: a.flags.semester, stage: a.flags.stage,
  };
  if (a.flags.local) {
    const books = catalog.all().filter(b => catalog.matches(b, query));
    table(bookRows(books), BOOK_COLS);
    return books;
  }
  const { books, via } = await remoteSearch(query, a.flags);
  if (via) log.info('عبر: ' + via);
  table(bookRows(books), BOOK_COLS);
  // تُحفَظ نتائجُ البحث ليُنزَّل منها بالرقم
  util.writeJSON(path.join(P.cache, 'last-search.json'), books);
  return books;
}

function totalSizeOf(books) {
  const known = books.filter(b => +b.size);
  return { bytes: known.reduce((s, b) => s + (+b.size || 0), 0), known: known.length };
}

async function cmdDownload(a) {
  const ids = a._.filter(Boolean);
  let books = [];
  if (ids.length) {
    const last = util.readJSON(path.join(P.cache, 'last-search.json'), []);
    for (const id of ids) {
      const fromCat = catalog.get(id);
      const fromLast = last.find(b => b.key === id || String(last.indexOf(b) + 1) === id);
      const b = fromCat ? { ...fromCat, id } : fromLast;
      if (!b) throw new Error('لا كتابَ بالمعرِّف «' + id + '» — ابحثْ أوّلًا.');
      books.push(b);
    }
  } else {
    const found = await cmdSearch(a);
    books = found;
  }
  await downloadMany(books, a.flags);
}

async function downloadMany(books, flags = {}) {
  if (!books.length) { log.warn('لا شيءَ للتنزيل.'); return; }
  const { bytes, known } = totalSizeOf(books);
  log.plain('');
  log.info('عددُ الكتب: ' + books.length + (known ? ' · الحجمُ المعلوم: ' + util.human(bytes) : ' · الحجمُ غيرُ معلومٍ مسبقًا'));
  if (books.length > 1 && !(await confirm('أنزّلها كلَّها؟', flags))) { log.warn('أُلغي.'); return; }

  let conn = null;
  try { conn = new Connector(profileLib.load(flags.profile || S.profile)); } catch { /* عملٌ بلا شبكة */ }
  const done = [];
  for (const b of books) {
    try {
      const r = await fetchbook.downloadBook(b, { force: !!flags.force, connector: conn });
      done.push(r);
      if (flags.process) require('./lib/process').processBook(r.id, { ocr: flags.ocr });
    } catch (e) { log.err((b.title || b.key) + ': ' + e.message); }
  }
  knowledge.build();
  log.ok('انتهى التنزيل: ' + done.length + '/' + books.length);
}

async function cmdBulk(a) {
  if (!a.flags.grade && !a.flags.subject) throw new Error('حدِّدْ على الأقلّ --grade أو --subject');
  const { books } = await remoteSearch({ grade: a.flags.grade, subject: a.flags.subject, semester: a.flags.semester, stage: a.flags.stage, q: a.flags.subject || '' }, a.flags);
  table(bookRows(books), BOOK_COLS);
  if (!books.length) return;
  const { bytes, known } = totalSizeOf(books);
  log.info('المجموع: ' + books.length + ' كتابًا' + (known ? ' · ' + util.human(bytes) : ''));
  if (!(await confirm('أُنزّل المنهجَ كلَّه؟', a.flags))) { log.warn('أُلغي.'); return; }
  await downloadMany(books, { ...a.flags, yes: true });
}

async function cmdAdd(a) {
  const file = a._[0];
  if (!file) throw new Error('الاستعمال: moe add <file.pdf> --grade 11 --subject "اللغة العربية" --semester 1');
  const r = fetchbook.addLocal(file, {
    title: a.flags.title, grade: a.flags.grade, subject: a.flags.subject,
    semester: a.flags.semester, stage: a.flags.stage, academicYear: a.flags.year,
    educationSystem: a.flags.system || '', path: a.flags.path || '',
    curriculumVersion: a.flags['curriculum-version'] || '',
    author: a.flags.author, publisher: a.flags.publisher, source_url: a.flags['source-url'],
    officialSource: a.flags['official-source'] || '',
  });
  if (a.flags.process !== 'false') {
    require('./lib/process').processBook(r.id, { ocr: a.flags.ocr, pages: a.flags.pages });
    searchindex.buildIndex(catalog.all());
  }
  knowledge.build();
}

async function cmdProcess(a) {
  const proc = require('./lib/process');
  const targets = a.flags.all ? catalog.all().map(b => b.id) : a._;
  if (!targets.length) throw new Error('حدِّدْ معرِّفَ كتابٍ أو --all');
  for (const id of targets) {
    try { proc.processBook(id, { ocr: a.flags.ocr, pages: a.flags.pages, force: !!a.flags.force, reocr: !!a.flags.reocr, images: a.flags.images !== 'false' }); }
    catch (e) { log.err(id + ': ' + e.message); }
  }
  searchindex.buildIndex(catalog.all());
  knowledge.build();
}

async function cmdIndex(a) {
  const sub = a._[0] || 'build';
  if (sub === 'stats') { log.plain(JSON.stringify(searchindex.stats(), null, 2)); return; }
  const r = searchindex.buildIndex(catalog.all(), { rebuild: sub === 'rebuild' });
  log.ok('الفهرس (' + r.engine + '): أُضيفت ' + r.added + ' قطعة');
  knowledge.build();
}

async function cmdKnowledge(a) {
  const sub = a._[0] || 'build';
  if (sub === 'build') { const r = knowledge.build(); log.ok('المانيفست: ' + r.manifest); log.ok('الفهرسُ المقروء: ' + r.indexMd); return; }
  if (sub === 'search') {
    const q = a._.slice(1).join(' ') || a.flags.q;
    if (!q) throw new Error('الاستعمال: moe knowledge search "المفعول به"');
    const hits = searchindex.search(q, { limit: +(a.flags.limit || 12), book: a.flags.book || null });
    if (!hits.length) { log.warn('لا نتائج.'); return; }
    for (const h of hits) {
      const where = [h.title || h.book, h.unit, h.lesson].filter(Boolean).join(' › ');
      log.plain('');
      log.plain('  ▸ ' + where + (h.page ? '  — صفحة ' + util.toArabicDigits(h.page) : ''));
      log.plain('    ' + String(h.snip || h.text).replace(/\s+/g, ' ').slice(0, 300));
      log.plain('    [' + h.book + ']');
    }
    log.plain('');
    log.info('النتائج: ' + hits.length);
    return hits;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

/* ---------------------------------------------------------- */

async function cmdInventory(a) {
  const inventory = require('./lib/inventory');
  const sub = a._[0] || 'stats';
  const tag = a.flags.tag || a.flags.match || 'عربي';

  if (sub === 'build') {
    const prof = profileLib.requireVerified(profileLib.load(a.flags.profile || S.profile));
    const out = await inventory.build(prof, {
      match: a.flags.match || 'عربي|النحو|الصرف|بلاغة|الأدب|النقد|إملاء|لغتي|نصوص',
      tag,
      terms: String(a.flags.terms || '1,2').split(',').map(Number).filter(Boolean),
      audiences: a.flags.for === 'student' ? [1] : a.flags.for === 'teacher' ? [2] : [1, 2],
      limit: +(a.flags.limit || 0),
    });
    printInventory(out);
    return;
  }
  if (sub === 'stats' || sub === 'show') {
    const out = inventory.load(tag);
    if (!out) { log.warn('لا جردَ بهذا الوسم — `moe inventory build --match "…"`'); return; }
    printInventory(out);
    return;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

function printInventory(out) {
  const s = out.summary;
  log.info('مسارات: ' + util.toArabicDigits(out.paths) + ' · طلبات: ' + util.toArabicDigits(out.requests));
  table([
    { k: 'كتب', n: util.toArabicDigits(s.byKind.books) },
    { k: 'مراجعاتٌ وأوراقُ عمل', n: util.toArabicDigits(s.byKind.exams) },
    { k: 'مرئيّات', n: util.toArabicDigits(s.byKind.videos) },
  ], [{ key: 'k', label: 'الصنف' }, { key: 'n', label: 'العدد' }]);
  const rows = (obj) => Object.entries(obj).sort((x, y) => y[1] - x[1])
    .map(([k, n]) => ({ k, n: util.toArabicDigits(n) }));
  log.plain('');
  log.info('بالمرحلة:');
  table(rows(s.byStage), [{ key: 'k', label: 'المرحلة' }, { key: 'n', label: 'العدد' }]);
  log.info('بالعام (مستنبَطًا من تاريخ الرفع):');
  table(rows(s.byYear), [{ key: 'k', label: 'العام' }, { key: 'n', label: 'العدد' }]);
  log.info('للطالب/للمعلّم: ' + Object.entries(s.byAudience).map(([k, n]) => k + ' ' + util.toArabicDigits(n)).join(' · '));
  log.info('أوراقٌ: ' + Object.entries(s.examTypes).map(([k, n]) => k + ' ' + util.toArabicDigits(n)).join(' · '));
}

async function cmdLookups(a) {
  const lookups = require('./lib/lookups');
  const sub = a._[0] || 'stats';

  if (sub === 'build') {
    const prof = profileLib.load(a.flags.profile || S.profile);
    const tree = await lookups.build(prof, { max: a.flags.max });
    table(tree.levels.map(l => ({ level: l.label, n: util.toArabicDigits(tree.counts[l.key] || 0) })),
      [{ key: 'level', label: 'المستوى' }, { key: 'n', label: 'عقدًا' }]);
    log.info('مساراتٌ تامّة: ' + util.toArabicDigits(tree.leaves.filter(l => !l.emptyAt).length)
      + ' · فروعٌ عقيمة: ' + util.toArabicDigits(tree.leaves.filter(l => l.emptyAt).length)
      + ' · طلبات: ' + util.toArabicDigits(tree.requests));
    return;
  }

  if (sub === 'show') {
    const tree = lookups.load();
    if (!tree) throw new Error('لم تُمسَحِ الشجرةُ بعد — شغِّلْ `moe lookups build`');
    const level = a.flags.level || 'grade';
    const rows = lookups.nodesOf(level, tree).map(n => ({
      value: n.value, text: n.text,
      parents: (n.parents || []).map(p => p.level + ':' + p.value).join(' · '),
    }));
    if (!rows.length) log.warn('لا عقدَ في المستوى «' + level + '» — المستوياتُ: ' + tree.levels.map(l => l.key).join(' · '));
    table(rows, [{ key: 'value', label: 'المعرّف' }, { key: 'text', label: 'الاسم' }, { key: 'parents', label: 'تحت' }]);
    return;
  }

  if (sub === 'resolve') {
    const q = {};
    for (const k of ['educationType', 'stage', 'grade', 'subject']) if (a.flags[k]) q[k] = a.flags[k];
    if (a.flags.type) q.educationType = a.flags.type;
    if (!Object.keys(q).length) throw new Error('لا شيءَ يُترجَم — مثالٌ: lookups resolve --grade "الحادي عشر" --subject "النحو"');
    const r = lookups.resolve(q);
    if (r.error) throw new Error(r.error);
    for (const [k, v] of Object.entries(r.ids)) log.plain('  ' + k + ' = ' + v + '   (' + r.texts[k] + ')');
    for (const am of r.ambiguous) {
      log.warn('«' + am.needle + '» يحتمل ' + util.toArabicDigits(am.matches.length) + ' في «' + am.level + '» — ولا يُختار أحدُها بالهوى'
        + (am.hint ? ' (' + am.hint + ')' : '') + ':');
      for (const m of am.matches.slice(0, 12)) {
        log.plain('      ' + m.value + ' — ' + m.text);
      }
      if (am.matches.length > 12) log.plain('      … و' + util.toArabicDigits(am.matches.length - 12) + ' غيرُها');
    }
    for (const m of r.missing) log.warn('لم يُطابَقْ شيءٌ في المستوى «' + m + '»');
    if (r.ids.grade || r.ids.subject) {
      const ps = lookups.paths(r.ids);
      log.info('مساراتٌ تامّةٌ مطابقة: ' + util.toArabicDigits(ps.length));
    }
    return;
  }

  if (sub === 'stats') {
    const st = lookups.stats();
    if (!st) { log.warn('لم تُمسَحِ الشجرةُ بعد — `moe lookups build`'); return; }
    log.plain(JSON.stringify(st, null, 2));
    return;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

async function cmdSources(a) {
  const sources = require('./lib/sources');
  const sub = a._[0] || 'list';
  if (sub === 'list') {
    const reg = sources.loadRegistry();
    table(reg.seeds.map(x => ({ id: x.id, url: x.url, kind: x.kind, origin: x.origin || '' })),
      [{ key: 'id', label: 'المعرّف' }, { key: 'url', label: 'الرابط' }, { key: 'kind', label: 'النوع' }, { key: 'origin', label: 'من أين' }]);
    log.info('هؤلاء **مرشَّحون للفحص** لا مصادرُ مثبتة. `moe sources probe` يفحصهم.');
    return;
  }
  if (sub === 'probe') {
    const only = a.flags.only ? String(a.flags.only).split(',').map(s2 => s2.trim()) : null;
    const out = await sources.probeAll({ only, deep: a.flags.shallow ? false : true });
    table(out.seeds.map(r => ({
      id: r.id, status: r.blockedByRobots ? 'robots' : (r.error ? '✗' : r.status),
      files: r.files.length, years: r.years.join(','), hosts: r.hosts.length,
    })), [{ key: 'id', label: 'المصدر' }, { key: 'status', label: 'الحال' }, { key: 'files', label: 'ملفّات' },
      { key: 'years', label: 'أعوام' }, { key: 'hosts', label: 'نطاقات' }]);
    const ys = sources.yearStatus(a.flags.year || '2026-2027', out);
    const mark = { found: '✅ وُجد إصدارُه', mentioned: '🟡 ذُكر ولم يُوجَدْ إصدارُه', not_found: '⚠️ لم يُوجَدْ', not_discovered: '⛔ لم يُفحَصْ' }[ys.status];
    log.info('العام ' + ys.year + ': ' + mark + ' — ' + ys.reason);
    return;
  }
  if (sub === 'status') {
    const ys = sources.yearStatus(a.flags.year || '2026-2027');
    log.plain(JSON.stringify(ys, null, 2));
    return;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

async function cmdCurriculum(a) {
  const curriculum = require('./lib/curriculum');
  const sub = a._[0] || 'list';
  if (sub === 'import') {
    const id = a._[1] || a.flags.book;
    const b = id ? catalog.get(id) : null;
    const file = a.flags.file || (b && b.markdown_file);
    if (!file || !fs.existsSync(file)) throw new Error('الاستعمال: moe curriculum import <معرِّفُ وثيقةٍ معالَجة> — أو --file <md>');
    const year = a.flags.year || (b && b.academicYear);
    if (!year) throw new Error('لا بدَّ من --year (العامُ الدراسيُّ جزءٌ من هُويّة كلِّ سجلّ)');
    const nodes = curriculum.importFromMarkdown(file, {
      academicYear: year, educationSystem: a.flags.system || (b && b.educationSystem) || '',
      path: a.flags.path || '', curriculumVersion: a.flags['curriculum-version'] || '',
      grade: a.flags.grade || (b && b.grade) || '', subject: a.flags.subject || (b && b.subject) || '',
      semester: a.flags.semester || (b && b.semester) || '', sourceUrl: (b && b.source_url) || a.flags['source-url'] || '',
    }, { method: a.flags.method || (b && b.pdf_kind === 'text' ? 'text' : 'ocr') });
    log.ok('عقدٌ: ' + nodes.length);
    return;
  }
  if (sub === 'fetch' || sub === 'standards') {
    const prof = profileLib.requireVerified(profileLib.load(a.flags.profile || S.profile));
    const all = await curriculum.listStandards(prof);
    const sum = curriculum.standardsSummary(all);
    log.info('وثائقُ المعايير في المصدر: ' + util.toArabicDigits(sum.total)
      + ' — ' + Object.entries(sum.byStage).map(([k, n]) => (sum.labels[k] || k) + ' ' + util.toArabicDigits(n)).join(' · '));
    const picked = curriculum.filterStandards(all, { stage: a.flags.stage, q: a.flags.q });
    table(picked.map(r => ({ id: r.id, stage: r.stageAr, title: r.title.slice(0, 52) })),
      [{ key: 'id', label: 'المعرّف' }, { key: 'stage', label: 'المرحلة' }, { key: 'title', label: 'الوثيقة' }]);
    if (sub === 'standards') return;            // عرضٌ بلا تنزيل
    if (!picked.length) { log.warn('لا وثيقةَ مطابقة — لا شيءَ يُنزَّل'); return; }
    if (!await confirm('تنزيلُ ' + util.toArabicDigits(picked.length) + ' وثيقةً إلى ' + P.books + '؟', a.flags)) return;
    const ids = [];
    for (const r of picked) {
      try {
        const res = await fetchbook.downloadBook({
          key: 'ns-' + r.id,                       // هُويّةٌ ثابتةٌ لكلِّ وثيقةٍ على حدة
          title: r.title, stage: r.stage, subject: r.title,
          grade: '', semester: '',
          download_url: r.download_url, source_url: r.source_url,
          officialSource: 'NationalStandards', provenance: 'official',
        });
        ids.push(res.id);
      } catch (e) { log.err(r.id + ' — ' + r.title + ': ' + e.message); }
    }
    log.ok('نُزِّلت ' + util.toArabicDigits(ids.length) + ' وثيقةً من ' + util.toArabicDigits(picked.length));
    if (ids.length && a.flags.process !== 'false') {
      const proc = require('./lib/process');
      for (const id of ids) {
        try { proc.processBook(id, { ocr: a.flags.ocr, pages: a.flags.pages }); }
        catch (e) { log.err(id + ': ' + e.message); }
      }
      searchindex.buildIndex(catalog.all());
      knowledge.build();
    }
    log.info('ثمّ: moe curriculum import <المعرِّف> --year 2026-2027 --grade … --subject …');
    return;
  }
  if (sub === 'stats') { table(curriculum.stats(), [{ key: 'year', label: 'العام' }, { key: 'nodes', label: 'عقد' }, { key: 'grades', label: 'صفوف' }, { key: 'subjects', label: 'موادّ' }, { key: 'withStandards', label: 'بمعايير' }, { key: 'uncertain', label: 'غيرُ يقينيّ' }]); return; }
  if (sub === 'list') {
    const rows = curriculum.list({ year: a.flags.year, grade: a.flags.grade, subject: a.flags.subject })
      .map(n => ({ id: n.id, year: n.academicYear, grade: n.grade, subject: n.subject, unit: (n.unit || '').slice(0, 28), lesson: (n.lesson || '').slice(0, 30), st: n.standards.length, per: n.periods || '' }));
    table(rows, [{ key: 'id', label: 'المعرّف' }, { key: 'year', label: 'العام' }, { key: 'grade', label: 'الصف' },
      { key: 'subject', label: 'المادة' }, { key: 'unit', label: 'الوحدة' }, { key: 'lesson', label: 'الدرس' },
      { key: 'st', label: 'معايير' }, { key: 'per', label: 'حصص' }]);
    return;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

async function cmdLink(a) {
  const linkLib = require('./lib/link');
  const sub = a._[0] || 'list';
  if (sub === 'auto') {
    if (!a.flags.year) throw new Error('حدِّدْ --year');
    const r = linkLib.autoLink({ year: a.flags.year, grade: a.flags.grade, subject: a.flags.subject });
    log.info('موصول: ' + r.linked + ' · بلا وصل: ' + r.unmatched);
    return;
  }
  if (sub === 'list') {
    const rows = linkLib.list({ year: a.flags.year }).map(l => ({
      lesson: ((l.node && (l.node.lesson || l.node.unit)) || l.curriculumId).slice(0, 40),
      book: l.bookId, page: l.evidence.page, method: l.evidence.method, conf: l.confidence,
    }));
    table(rows, [{ key: 'lesson', label: 'الدرس' }, { key: 'book', label: 'الكتاب' }, { key: 'page', label: 'صفحة' },
      { key: 'method', label: 'الطريقة' }, { key: 'conf', label: 'الثقة' }]);
    return;
  }
  if (sub === 'verify') { const v = linkLib.verify(); log.info('سليم: ' + v.ok + ' · منقطع: ' + v.broken.length); for (const b of v.broken.slice(0, 20)) log.warn(b.curriculumId + ' → ' + b.bookId); return; }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

async function cmdReport(a) {
  const report = require('./lib/report');
  const r = report.build(a.flags.year || '2026-2027');
  log.ok('التقرير: ' + r.file);
  log.info('العام ' + r.year + ' · كتب ' + r.books + ' · عقدُ منهج ' + r.nodes + ' · وصل ' + r.links + ' · بلا وصل ' + r.unmatched);
}

async function cmdOcr(a) {
  const ocr = require('./lib/ocr');
  const sub = a._[0] || 'detect';
  if (sub === 'detect') {
    const found = ocr.detectAll();
    if (!found.length) { log.warn('لا محرِّكَ OCR محلّيًّا. للعربيّة: sudo apt install tesseract-ocr tesseract-ocr-ara'); return; }
    table(found.map(f => ({ id: f.id, ar: f.arabic === false ? '✗' : '✅', langs: (f.langs || []).join(',') })),
      [{ key: 'id', label: 'المحرّك' }, { key: 'ar', label: 'العربيّة' }, { key: 'langs', label: 'اللغات' }]);
    return;
  }
  if (sub === 'bench') {
    const id = a.flags.book || a._[1];
    const b = id ? catalog.get(id) : null;
    const file = a.flags.file || (b && b.local_file);
    if (!file) throw new Error('الاستعمال: moe ocr bench --file <pdf> [--pages 30,31] — أو --book <معرِّف>');
    const pages = String(a.flags.pages || '30').split(',').map(n => +n).filter(Boolean);
    log.info('قياسٌ على صفحاتٍ حقيقيّة: ' + pages.join(', '));
    const rows = ocr.bench(file, pages, { dpi: +(a.flags.dpi || 0) || undefined });
    table(rows.map(r => ({ ...r, arabicRatio: r.error ? '—' : r.arabicRatio })),
      [{ key: 'engine', label: 'المحرّك' }, { key: 'ms', label: 'مللي' }, { key: 'chars', label: 'حروف' },
       { key: 'words', label: 'كلمات' }, { key: 'arabicRatio', label: 'نسبةُ العربيّة' }, { key: 'error', label: 'خطأ' }]);
    log.info('القياسُ دلالةٌ لا حكمٌ قاطعٌ: النسبةُ العاليةُ مع كثافةِ كلماتٍ معقولةٍ أقربُ إلى الصواب. وللحكم الحقّ عايِنِ الناتجَ بعينك.');
    return;
  }
  throw new Error('أمرٌ فرعيٌّ مجهول: ' + sub);
}

async function cmdList() {
  table(bookRows(catalog.all()), BOOK_COLS);
}

/* ============================================================
   restore — المكتبةُ تعودُ في حاويةٍ جديدةٍ بلا اكتشافٍ من الصفر
   ============================================================
   ⚠️ **العلّةُ**: `knowledge/moe/books/` مُتجاهَلٌ في git (٧٠٩ م.ب لا
   تُلتزَم)، فكلُّ حاويةٍ جديدةٍ تجدُ السجلَّ ولا تجدُ الملفّات. وكانت
   كلُّ محادثةٍ تُعيدُ الاكتشافَ والبحثَ والتنزيلَ من الصفر.

   ✅ **والمُلتزَمُ هو الطبقةُ الخفيفة** (`catalog.json` وأخواتُها ≈١٫٣
   م.ب): معرِّفٌ وعنوانٌ ورابطُ تنزيلٍ و`sha256` لكلِّ كتاب. فهذا الأمرُ
   يقرؤها ويُنزِّلُ **الناقصَ وحدَه**، ويتحقَّقُ من البصمةِ بعدَ كلِّ
   تنزيل — فما طابقَ فهو الكتابُ نفسُه الذي بُنِيَ عليه العملُ السابق.

   ⛔ ولا يمسُّ ما هو موجودٌ سليم، ولا يُنزِّلُ من الشبكةِ سطرًا واحدًا
   إن كانتِ المكتبةُ تامّة.
   ============================================================ */
async function cmdRestore(a) {
  log.step('استرجاعُ المكتبةِ من السجلِّ الملتزَم');
  const only = (a.flags.only || '').split(',').map(x => x.trim()).filter(Boolean);
  const match = a.flags.match ? new RegExp(a.flags.match) : null;

  let books = catalog.all();
  if (!books.length) { log.warn('لا سجلَّ كتبٍ — شغِّلْ `moe discover` ثمّ `moe search`.'); return; }
  if (only.length) books = books.filter(b => only.includes(b.id));
  if (match) books = books.filter(b => match.test(b.id) || match.test(b.title || '') || match.test(b.subject || ''));

  const missing = [], sound = [];
  let broken = 0;
  for (const b of books) {
    const p = catalog.paths(b.id);
    if (!fs.existsSync(p.pdf)) { missing.push(b); continue; }
    /* البصمةُ هي الحَكَم: ملفٌّ موجودٌ مبتورٌ أسوأُ من ملفٍّ غائب */
    if (b.sha256 && util.sha256File(p.pdf) !== b.sha256) { broken++; missing.push(b); }
    else sound.push(b);
  }
  log.info('في السجلّ: ' + books.length + ' · سليمٌ محلّيًّا: ' + sound.length +
           ' · ناقصٌ: ' + (missing.length - broken) + ' · بصمتُه لا تطابق: ' + broken);
  if (!missing.length) { log.ok('المكتبةُ تامّةٌ — لا تنزيل.'); return; }

  let done = 0, failed = 0;
  for (const b of missing) {
    try {
      await fetchbook.downloadBook(b, { force: true });
      const p = catalog.paths(b.id);
      if (b.sha256 && util.sha256File(p.pdf) !== b.sha256) {
        /* ⚠️ لا يُكتَم: بصمةٌ مختلفةٌ تعني أنّ الوزارةَ بدَّلتِ الملفَّ،
           فالعملُ المبنيُّ على صفحاتِه بأرقامِها يحتاج مراجعة. */
        log.warn(b.id + ': نُزِّل، لكنّ بصمتَه تخالف المسجَّلة — بُدِّل عند المصدر، فراجِعْ ما بُنِيَ على صفحاتِه.');
      }
      done++;
    } catch (e) { failed++; log.err(b.id + ': ' + e.message); }
  }
  if (done && !a.flags['no-process']) {
    for (const b of missing) {
      const p = catalog.paths(b.id);
      if (fs.existsSync(p.pdf) && !fs.existsSync(p.md)) {
        try { require('./lib/process').processBook(b.id, {}); } catch (e) { log.err(b.id + ': ' + e.message); }
      }
    }
    searchindex.buildIndex(catalog.all());
    knowledge.build();
  }
  log[failed ? 'warn' : 'ok']('استُرجِع: ' + done + (failed ? ' · أخفقَ: ' + failed : ''));
}

async function cmdUpdate(a) {
  log.step('تحديثُ المكتبة');
  let prof = null;
  try { prof = profileLib.requireVerified(profileLib.load(a.flags.profile || S.profile)); }
  catch (e) { log.warn(e.message); }
  if (prof) {
    const c = new Connector(prof);
    const seen = catalog.all();
    const queries = [...new Set(seen.map(b => JSON.stringify({ grade: b.grade, subject: b.subject })))].map(s => JSON.parse(s));
    if (!queries.length) queries.push({ q: a.flags.q || '' });
    const fresh = [];
    for (const q of queries) {
      const r = await c.search(q, { maxPages: 2 }).catch(() => ({ books: [] }));
      fresh.push(...r.books);
    }
    log.info('من الشبكة: ' + fresh.length + ' نتيجة');
    for (const b of fresh) {
      const known = seen.find(k => k.download_url === b.download_url || k.key === b.key);
      if (!known) { log.info('جديد: ' + b.title); catalog.upsert(b); continue; }
      const meta = await require('./lib/http').head(b.download_url).catch(() => null);
      if (meta && known.etag && meta.etag && meta.etag !== known.etag) {
        log.info('تغيّر على الخادم: ' + (b.title || known.id));
        await fetchbook.downloadBook({ ...known, ...b }, { force: true, connector: c });
        require('./lib/process').processBook(known.id, { force: true });
      }
    }
  }
  // ما نُزِّل ولم يُعالَج
  for (const b of catalog.all()) {
    if (b.local_file && fs.existsSync(b.local_file) && (!b.markdown_file || !fs.existsSync(b.markdown_file))) {
      try { require('./lib/process').processBook(b.id, {}); } catch (e) { log.err(b.id + ': ' + e.message); }
    }
  }
  searchindex.buildIndex(catalog.all());
  knowledge.build();
  log.ok('اكتمل التحديث.');
}

async function cmdMenu() {
  for (;;) {
    log.plain('');
    log.plain('  ══ مكتبةُ وزارة التربية الكويتيّة ══');
    log.plain('   ١) البحثُ عن كتاب (شبكة)      ٥) معالجةُ PDF إلى Markdown');
    log.plain('   ٢) تصفُّحُ المحمَّل محلّيًّا       ٦) تحديثُ المكتبة');
    log.plain('   ٣) تنزيلُ كتاب                ٧) البحثُ في المعرفة');
    log.plain('   ٤) تنزيلُ منهجٍ كامل           ٨) فحصُ البيئة');
    log.plain('   ٩) دراسةُ الموقع (discover)   ٠) خروج');
    const c = await ask('  اختر: ');
    try {
      if (c === '0' || c === '٠' || c === 'q') return;
      if (c === '1' || c === '١') { const q = await ask('  نصُّ البحث: '); await cmdSearch({ _: [q], flags: {} }); }
      else if (c === '2' || c === '٢') await cmdList();
      else if (c === '3' || c === '٣') { const id = await ask('  المعرِّفُ أو رقمُ النتيجة: '); await cmdDownload({ _: [id], flags: { yes: true } }); }
      else if (c === '4' || c === '٤') { const g = await ask('  الصف: '); const s = await ask('  المادة: '); await cmdBulk({ _: [], flags: { grade: g, subject: s } }); }
      else if (c === '5' || c === '٥') { const id = await ask('  المعرِّف (أو all): '); await cmdProcess({ _: id === 'all' ? [] : [id], flags: id === 'all' ? { all: true } : {} }); }
      else if (c === '6' || c === '٦') await cmdUpdate({ _: [], flags: { yes: true } });
      else if (c === '7' || c === '٧') { const q = await ask('  ابحث عن: '); await cmdKnowledge({ _: ['search', q], flags: {} }); }
      else if (c === '8' || c === '٨') await cmdDoctor();
      else if (c === '9' || c === '٩') await cmdDiscover({ _: [], flags: {} });
    } catch (e) { log.err(e.message); }
  }
}

const HELP = fs.readFileSync(__filename, 'utf8').split('/* ====')[1].split('==== */')[0];

async function main() {
  ensureDirs();
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const a = parseArgs(argv.slice(1));
  const commands = {
    doctor: cmdDoctor, status: cmdDoctor,
    discover: cmdDiscover,
    search: cmdSearch,
    download: cmdDownload,
    bulk: cmdBulk,
    add: cmdAdd,
    process: cmdProcess,
    index: cmdIndex,
    knowledge: cmdKnowledge,
    sources: cmdSources,
    lookups: cmdLookups,
    inventory: cmdInventory,
    curriculum: cmdCurriculum,
    link: cmdLink,
    report: cmdReport,
    ocr: cmdOcr,
    list: cmdList,
    restore: cmdRestore,
    update: cmdUpdate,
    menu: cmdMenu,
  };
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { log.plain(HELP); return; }
  const fn = commands[cmd];
  if (!fn) { log.err('أمرٌ مجهول: ' + cmd); log.plain(HELP); process.exitCode = 2; return; }
  await fn(a);
}

if (require.main === module) {
  main().catch(e => { log.err(e.message); if (process.env.MOE_DEBUG) console.error(e); process.exitCode = 1; });
}

module.exports = { main, parseArgs };
