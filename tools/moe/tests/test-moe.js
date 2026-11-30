/* ============================================================
   حارسُ وحدة `moe` (شغّله: node tools/moe/tests/test-moe.js)
   ============================================================
   يختبر السلسلةَ كلَّها **بالتشغيل الفعليّ** لا بقراءة المصدر:

     • robots.txt: يُطاع، والممنوعُ يُرفَض رفضًا صريحًا.
     • الشبكةُ: مهلةٌ، وإعادةُ محاولة، و**استكمالُ تنزيلٍ منقطع**،
       وبصمةُ SHA-256، وكشفُ «ردَّ صفحةَ دخولٍ بدل الملفّ».
     • الكشفُ (discover) على خادمٍ محلّيٍّ يحاكي مكتبةً: يجد الواجهةَ
       من ملفِّ JS، ويجرّبها، ويكتب ملفَّ مصدرٍ محقَّقًا.
     • الواصلُ: استراتيجيّةُ JSON واستراتيجيّةُ HTML وترقيمُ الصفحات.
     • الـPDF: تصنيفُ نصّيٍّ/مصوَّرٍ/معطوبِ الترميز.
     • التنظيفُ: الترويسةُ والتذييلُ وأرقامُ الصفحات، **وحفظُ التشكيل**.
     • البنيةُ: الوحداتُ والدروسُ والتمارين.
     • Markdown: العناوينُ ومراسي الصفحات والجداول.
     • الفهرسُ: البحثُ بلا تشكيلٍ يجد المشكولَ، ويعيد الصفحةَ والدرس.
     • المعرفةُ: `MOE_INDEX.md` و`manifest.json`.
     • التزايُديّة: ما لم يتغيّرْ لا يُعاد.
     • وعلى **كتبٍ حقيقيّةٍ** من `books/` إن وُجدت (تصنيفٌ وOCR عربيّ).

   ولا يمسُّ هذا الحارسُ شبكةً خارجيّةً ألبتّة: خادمُه على 127.0.0.1.
   ============================================================ */
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-test-'));
process.env.MOE_HOME = HOME;
process.env.MOE_QUIET = '1';
process.env.MOE_RATE_MS = '0';
process.env.MOE_RETRIES = '1';
process.env.MOE_PROFILE = 'test-fake';

const { P } = require('../lib/config');
const util = require('../lib/util');
const robotsLib = require('../lib/robots');
const httpLib = require('../lib/http');
const clean = require('../lib/clean');
const structure = require('../lib/structure');
const markdown = require('../lib/markdown');
const pdfLib = require('../lib/pdf');
const ocrLib = require('../lib/ocr');
const catalog = require('../lib/catalog');
const fetchbook = require('../lib/fetchbook');
const proc = require('../lib/process');
const searchindex = require('../lib/searchindex');
const knowledge = require('../lib/knowledge');
const profileLib = require('../lib/profile');
const { Connector } = require('../lib/connector');
const { discover } = require('../lib/discover');

let pass = 0, fail = 0, skip = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } };
const skipped = (msg) => { skip++; console.log('  ⊘ تُخطّى: ' + msg); };
const section = (t) => console.log('\n▶ ' + t);

/* ---------- ملفّاتُ الاختبار ---------- */
const FX = path.join(HOME, 'fx');
function makeFixtures() {
  try {
    const out = execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FX], { encoding: 'utf8' });
    const lines = out.trim().split('\n');
    return { text: lines[0], scanned: lines[1] };
  } catch (e) { return null; }
}

/* ---------- خادمٌ محلّيٌّ يحاكي مكتبةً إلكترونيّة ---------- */
function makeServer(pdfBytes) {
  const books = [
    { Id: 'b11-ar-1', Title: 'اللغة العربية — الصف الحادي عشر — الفصل الأول', Grade: '11', Subject: 'اللغة العربية', Term: '1', Stage: 'الثانوية', Year: '2026/2027', FileUrl: '/files/b11-ar-1.pdf' },
    { Id: 'b11-ar-2', Title: 'اللغة العربية — الصف الحادي عشر — الفصل الثاني', Grade: '11', Subject: 'اللغة العربية', Term: '2', Stage: 'الثانوية', Year: '2026/2027', FileUrl: '/files/b11-ar-2.pdf' },
    { Id: 'b10-math-1', Title: 'الرياضيات — الصف العاشر — الفصل الأول', Grade: '10', Subject: 'الرياضيات', Term: '1', Stage: 'الثانوية', Year: '2026/2027', FileUrl: '/files/b10-math-1.pdf' },
  ];
  const stats = { ranges: 0, hits: {} };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    stats.hits[u.pathname] = (stats.hits[u.pathname] || 0) + 1;
    if (u.pathname === '/robots.txt') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      return res.end('User-agent: *\nDisallow: /private\nAllow: /private/public\nCrawl-delay: 0\n');
    }
    if (u.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(`<!doctype html><html dir="rtl"><head><title>المكتبة الإلكترونية - الرئيسية</title>
        <script src="/app.js"></script></head><body>
        <form action="/Search" method="GET"><input name="q" type="text"><input name="grade" type="text"></form>
        <select name="ddlGrade"><option value="10">الصف العاشر</option><option value="11">الصف الحادي عشر</option></select>
        <select name="ddlSubject"><option value="ar">اللغة العربية</option><option value="ma">الرياضيات</option></select>
        <a href="/files/b11-ar-1.pdf">تحميل</a></body></html>`);
    }
    if (u.pathname === '/app.js') {
      res.writeHead(200, { 'content-type': 'application/javascript' });
      return res.end(`var api="/api/books?q=&grade=&page=";function load(){fetch("/api/books?q="+q)}`);
    }
    if (u.pathname === '/api/books') {
      const q = u.searchParams.get('q') || '', g = u.searchParams.get('grade') || '';
      const page = +(u.searchParams.get('page') || 1);
      let items = books.filter(b => (!q || (b.Title + b.Subject).includes(q)) && (!g || b.Grade === g));
      if (page > 1) items = [];
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ status: 'ok', data: { total: items.length, items } }));
    }
    /* شجرةُ اللوكاب — أربعُ واجهاتٍ متعاقبةٌ كما في المكتبة الحقيقيّة */
    if (u.pathname === '/api/lk/types') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ data: [{ value: 8, text: 'التعليم  العام' }, { value: 9, text: 'التعليم الديني' }] }));
    }
    if (u.pathname.startsWith('/api/lk/stages/')) {
      const t = u.pathname.split('/').pop();
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ data: t === '8' ? [{ value: 17, text: 'الثانوية' }, { value: 15, text: 'المتوسط ' }] : [] }));
    }
    if (u.pathname.startsWith('/api/lk/grades/')) {
      const st = u.pathname.split('/').pop();
      const map = { 17: [{ value: 28, text: 'الحادي عشر ' }, { value: 27, text: 'العاشر ' }], 15: [{ value: 23, text: 'التاسع' }] };
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ data: map[st] || [] }));
    }
    if (u.pathname.startsWith('/api/lk/subjects/')) {
      const g = u.pathname.split('/').pop();
      const map = {
        28: [{ value: 61, text: 'قواعد النحو و الصرف' }, { value: 62, text: 'فنون البلاغة' }],
        27: [{ value: 49, text: 'قواعد النحو و الصرف' }],
        23: [],
      };
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ data: map[g] || [] }));
    }
    /* بحثٌ بـPOST: يردُّ الكتبَ بحقل `createdDate` ووسمِ عامٍ إداريٍّ جامد */
    if (u.pathname === '/api/NationalStandards') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify([
        { id: 59, uploadedFileName: 'a.pdf', description: 'القرآن الكريم', educationStage: 'المرحلة الابتدائية' },
        { id: 61, uploadedFileName: 'b.pdf', description: 'القرآن الكريم', educationStage: 'المرحلة الثانوية' },
        { id: 85, uploadedFileName: 'c.pdf', description: 'اللغة العربية', educationStage: 'المرحلة الابتدائية' },
      ]));
    }
    if (u.pathname.startsWith('/api/File/download/nationalstandard/')) {
      res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': String(pdfBytes.length),
        'last-modified': 'Mon, 31 Aug 2026 08:27:14 GMT' });
      return res.end(pdfBytes);
    }
    if (u.pathname === '/api/librarysearch' && req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; });
      return req.on('end', () => {
        let q = {};
        try { q = JSON.parse(body); } catch { /* جسمٌ معطوب */ }
        stats.lastPost = q;
        const hit = q.EducationGradeID === 28 && q.EducationSubjectID === 61;
        const items = hit
          ? [{ bookFileID: 3578, fileDescription: 'قواعد النحو والصرف ', moeYear: 2023, createdDate: '2026-08-31T08:27:14.826', term: 1 }]
          : [];
        const exams = hit
          ? [{ educationExamFileID: 362, fileDescription: 'المفعول فيه', examFileType: 1, createdDate: '2023-12-11T09:08:31', term: 1 },
             { educationExamFileID: 363, fileDescription: 'ورقة عمل الحال', examFileType: 2, createdDate: '2025-10-02T09:08:31', term: 1 }]
          : [];
        const vids = hit
          ? [{ educationVideoID: 9, videoDescription: 'شرح الحال', createdDate: '2026-09-01T00:00:00', term: 1 }]
          : [];
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ books: items, videos: vids, examFiles: exams }));
      });
    }
    if (u.pathname === '/list') {
      const page = +(u.searchParams.get('page') || 1);
      const rows = (page === 1 ? books : []).map(b =>
        `<div class="book"><h3>${b.Title}</h3><span class="grade">${b.Grade}</span><a href="${b.FileUrl}">PDF</a></div>`).join('');
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(`<html><body>${rows}${page === 1 ? '<a rel="next" href="/list?page=2">التالي</a>' : ''}</body></html>`);
    }
    if (u.pathname === '/NationalStandards') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(`<html dir="rtl"><head><title>مصفوفات المدى والتتابع</title></head><body>
        <p>العام الدراسي 2026/2027 — وثائق سابقة 2025/2026</p>
        <p>هاتف 22024-2008 · مرجع 2025-2001 · مدى 2020-2030</p>
        <a href="/api/File/download/nationalstandard/ar-11.pdf">توصيف منهج اللغة العربية — الصف الحادي عشر 2026/2027</a>
        <a href="/files/plan.xlsx">خطة توزيع المنهج</a>
        <a href="https://hasob.moe.edu.kw/books/it-10.pdf">كتاب تقنية المعلومات</a>
        <a href="/about.html">عن المكتبة</a></body></html>`);
    }
    if (u.pathname === '/api/File/download/nationalstandard/ar-11.pdf' || u.pathname === '/files/plan.xlsx') {
      res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': String(pdfBytes.length) });
      return res.end(pdfBytes);
    }
    if (u.pathname === '/news') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end('<html><body><p>تبدأ الدراسة للعام 2027/2028 قريبًا</p></body></html>');
    }
    if (u.pathname === '/private/secret.pdf') { res.writeHead(200); return res.end('nope'); }
    if (u.pathname === '/login.pdf') {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end('<html><body>Please sign in to continue — تسجيل الدخول</body></html>');
    }
    if (u.pathname.startsWith('/files/')) {
      const range = req.headers.range;
      if (range) {
        stats.ranges++;
        const m = /bytes=(\d+)-/.exec(range);
        const start = m ? +m[1] : 0;
        const slice = pdfBytes.subarray(start);
        res.writeHead(206, {
          'content-type': 'application/pdf',
          'content-length': String(slice.length),
          'content-range': `bytes ${start}-${pdfBytes.length - 1}/${pdfBytes.length}`,
          'accept-ranges': 'bytes', etag: '"v1"',
        });
        return res.end(slice);
      }
      res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': String(pdfBytes.length), 'accept-ranges': 'bytes', etag: '"v1"' });
      return res.end(pdfBytes);
    }
    res.writeHead(404); res.end('no');
  });
  return { srv, stats, books };
}

function listen(srv) {
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r('http://127.0.0.1:' + srv.address().port + '/')));
}

/* ============================================================ */
async function main() {
  console.log('حارسُ moe — الجذرُ المؤقّت: ' + HOME);

  /* ---------- robots ---------- */
  section('robots.txt');
  const rp = robotsLib.parse('User-agent: *\nDisallow: /private\nAllow: /private/public\n\nUser-agent: Bad\nDisallow: /\n');
  ok(robotsLib.check(rp, 'anything', 'http://x/public/a').allowed, 'المسموحُ يُسمَح');
  ok(!robotsLib.check(rp, 'anything', 'http://x/private/a').allowed, 'الممنوعُ يُمنَع');
  ok(robotsLib.check(rp, 'anything', 'http://x/private/public/a').allowed, 'أطولُ مطابقةٍ (Allow) تغلب');
  ok(!robotsLib.check(rp, 'Bad/1.0', 'http://x/anything').allowed, 'مجموعةُ الوكيل الخاصّ تُقدَّم');

  /* ---------- ملفّاتُ الاختبار ---------- */
  section('ملفّاتُ الاختبار');
  const fx = makeFixtures();
  if (!fx) { skipped('تعذّر بناءُ ملفّات الاختبار (خطٌّ عربيٌّ مفقود؟) — تُخطّى تبعاتُها'); }
  else {
    ok(fs.existsSync(fx.text) && fs.existsSync(fx.scanned), 'بُني الكتابُ النصّيُّ والمصوَّر');
  }
  const pdfBytes = fx ? fs.readFileSync(fx.text) : Buffer.from('%PDF-1.4\n% اختبار\n');

  /* ---------- الخادمُ المحلّيّ ---------- */
  section('الشبكةُ والتنزيل');
  const { srv, stats } = makeServer(pdfBytes);
  const base = await listen(srv);

  let blocked = null;
  try { await httpLib.getText(base + 'private/secret.pdf'); }
  catch (e) { blocked = e; }
  ok(blocked && blocked.name === 'BlockedByRobots', 'الطلبُ الممنوعُ في robots يُرفَض ولا يُنفَّذ');
  ok(!stats.hits['/private/secret.pdf'], 'ولم يُرسَل إلى الخادم أصلًا');

  const api = await httpLib.getJSON(base + 'api/books?q=' + encodeURIComponent('اللغة العربية'));
  ok(api.data.items.length === 2, 'واجهةُ JSON ترجع كتابَي العربيّة');

  const dst = path.join(HOME, 'dl', 'a.pdf');
  const r1 = await httpLib.download(base + 'files/x.pdf', dst);
  ok(fs.existsSync(dst) && fs.statSync(dst).size === pdfBytes.length, 'التنزيلُ الكاملُ يطابق الحجم');
  ok(util.sha256File(dst) === util.sha256(pdfBytes), 'بصمةُ SHA-256 تطابق الأصل');

  // استكمالُ منقطع: نكتب نصفَ الملفّ في .part ثمّ نُنزّل
  const dst2 = path.join(HOME, 'dl', 'b.pdf');
  fs.mkdirSync(path.dirname(dst2), { recursive: true });
  fs.writeFileSync(dst2 + '.part', pdfBytes.subarray(0, Math.floor(pdfBytes.length / 2)));
  const r2 = await httpLib.download(base + 'files/x.pdf', dst2);
  ok(r2.resumedFrom > 0, 'استُكمل التنزيلُ من حيث انقطع (Range)');
  ok(util.sha256File(dst2) === util.sha256(pdfBytes), 'والملفُّ المستكمَلُ سليمُ البصمة');
  ok(stats.ranges >= 1, 'وأُرسل رأسُ Range فعلًا');

  const h = await httpLib.head(base + 'files/x.pdf');
  ok(h.size === pdfBytes.length && h.acceptRanges, 'HEAD يعطي الحجمَ ودعمَ الاستكمال');

  /* ---------- الكشف ---------- */
  section('الكشفُ (discover)');
  const draft = await discover({ base, profile: 'test-fake', query: { q: 'اللغة العربية' } });
  ok(draft.access.some(a => a.kind === 'json'), 'اكتُشفت واجهةُ JSON من ملفِّ app.js');
  ok(draft.access[0].url.includes('{q}'), 'وقُولب عنوانُها بمعاملاتٍ ({q})');
  ok(draft.verified === true, 'ووُسم الملفُّ محقَّقًا بعد اختبارٍ ذاتيٍّ ناجح');
  ok(Object.keys(draft.site.facets).length >= 2, 'قُرئت القوائمُ المنسدلة (الصف/المادة)');
  ok(draft.site.forms.length === 1, 'وقُرئ نموذجُ البحث');
  ok(fs.existsSync(P.report), 'كُتب تقريرُ الكشف');

  /* ---------- الواصل ---------- */
  section('الواصلُ (connector)');
  const prof = profileLib.load('test-fake');
  const conn = new Connector(prof);
  const found = await conn.search({ q: 'اللغة العربية' });
  ok(found.books.length === 2, 'بحثُ JSON يرجع كتابَين');
  ok(found.books[0].title.includes('الحادي عشر'), 'والعنوانُ مُسنَدٌ من حقلِ العنوان');
  ok(found.books[0].download_url.endsWith('.pdf'), 'ورابطُ التنزيل مطلَقٌ لا نسبيّ');
  ok(found.books[0].grade === '11', 'والصفُّ مقروءٌ من الحقل');

  const htmlProf = { id: 'html-test', base, verified: true, access: [{
    kind: 'html', name: 'listing', url: '{base}list?page=1',
    item: '<div class="book">[\\s\\S]*?</div>',
    fields: { title: '<h3>(.*?)</h3>', grade: '<span class="grade">(.*?)</span>', download_url: 'href="([^"]+\\.pdf)"' },
    next: 'rel="next" href="([^"]+)"',
  }] };
  const htmlRes = await new Connector(htmlProf).search({}, { maxPages: 2 });
  ok(htmlRes.books.length === 3, 'استراتيجيّةُ HTML تقرأ الكتبَ الثلاثة');
  ok(htmlRes.books[0].download_url.startsWith('http'), 'وتُطلِق الروابطَ النسبيّة');
  ok(stats.hits['/list'] === 2, 'وتتبع صفحةَ «التالي» مرّةً واحدة');

  /* ---------- التنزيلُ إلى السجلّ ---------- */
  section('سجلُّ الكتب');
  const dl = await fetchbook.downloadBook(found.books[0], { connector: conn });
  ok(fs.existsSync(dl.path), 'نُزِّل الكتابُ إلى مجلَّده');
  ok(catalog.get(dl.id).sha256 === util.sha256(pdfBytes), 'وسُجّلت بصمتُه');
  const again = await fetchbook.downloadBook({ ...catalog.get(dl.id), id: dl.id }, { connector: conn });
  ok(again.skipped === true, 'ولا يُعاد تنزيلُ ما لم يتغيّرْ (ETag)');

  let loginErr = null;
  try { await fetchbook.downloadBook({ title: 'محميّ', download_url: base + 'login.pdf' }, {}); }
  catch (e) { loginErr = e; }
  ok(loginErr && /دخول|PDF/.test(loginErr.message), 'صفحةُ الدخولِ تُكشَف ولا تُحفَظ كأنّها كتاب');
  ok(loginErr && /لا نتجاوز/.test(loginErr.message), 'ويُصرَّح بأنّنا لا نتجاوز الحمايةَ بل نحيل إلى المتصفّح');

  srv.close();

  /* ---------- الـPDF والمعالجة ---------- */
  if (fx) {
    section('تصنيفُ الـPDF');
    const pt = pdfLib.probe(fx.text), ps = pdfLib.probe(fx.scanned);
    ok(pt.kind === 'text', 'الكتابُ النصّيُّ يُصنَّف نصّيًّا');
    ok(pt.needsOcrPages.length === 0, 'ولا يُطلَب له OCR');
    ok(ps.kind === 'scanned', 'والمصوَّرُ يُصنَّف مصوَّرًا');
    ok(ps.needsOcrPages.length === ps.pages, 'وتُطلَب له كلُّ صفحاته');

    section('المعالجةُ إلى Markdown (كتابٌ نصّيّ)');
    const add = fetchbook.addLocal(fx.text, { title: 'اللغة العربية — الحادي عشر — ف١', grade: '11', subject: 'اللغة العربية', semester: '1', academicYear: '2026/2027', source_url: 'local://fixture' });
    const res = proc.processBook(add.id, {});
    const md = fs.readFileSync(res.markdown, 'utf8');
    ok(/^---[\s\S]*grade: 11[\s\S]*^---/m.test(md), 'رأسُ الـMarkdown فيه بياناتُ الكتاب');
    ok(md.includes('## الوحدة الأولى'), 'الوحدةُ الأولى عنوانٌ من المستوى الثاني');
    ok(md.includes('### الدرس الأول'), 'والدرسُ من الثالث');
    ok(md.includes('#### تمرينات') || md.includes('### تمرينات'), 'والتمريناتُ عنوانٌ أيضًا');
    ok(md.includes('<!-- page:'), 'ومراسي الصفحاتِ موضوعة');
    ok(!md.includes('وزارة التربية — دولة الكويت'), 'الترويسةُ المتكرّرةُ أُسقطت');
    ok(!/\n\s*٣\s*\n/.test(md), 'وأسطرُ أرقام الصفحات أُسقطت');
    ok(/المفعولُ به/.test(md), 'والتشكيلُ محفوظٌ في المتن');
    ok(/قِفا نَبكِ/.test(md), 'وبيتُ الشعر باقٍ بحركاته');

    section('التزايُديّة');
    const second = proc.processBook(add.id, {});
    ok(second.skipped === true, 'لا يُعاد ما لم يتغيّرْ');
    const forced = proc.processBook(add.id, { force: true });
    ok(!forced.skipped, 'و--force يُعيد فعلًا');

    section('الفهرسُ والبحث');
    const built = searchindex.buildIndex(catalog.all(), { rebuild: true });
    ok(built.added > 0, 'بُني الفهرسُ (' + built.engine + ')');
    const hits = searchindex.search('المفعول به');
    ok(hits.length > 0, 'البحثُ بلا تشكيلٍ يجد النصَّ المشكول');
    ok(hits[0].page > 0, 'وتُعاد الصفحةُ مع النتيجة');
    ok(/الدرس الأول/.test(hits[0].lesson + hits[0].unit), 'ويُعاد موضعُه (الوحدة/الدرس)');
    ok(searchindex.search('حرف لا وجود له بتة').length === 0, 'وما لا وجودَ له لا يُختلَق');
    const stats2 = searchindex.stats();
    ok(stats2.chunks === built.added, 'وإحصاءُ الفهرس مطابق');

    section('طبقةُ المعرفة');
    const kb = knowledge.build();
    const idx = fs.readFileSync(kb.indexMd, 'utf8');
    ok(idx.includes('الصف الحادي عشر'), 'MOE_INDEX يذكر الصفَّ باسمه');
    ok(idx.includes('اللغة العربية'), 'ويذكر المادّة');
    ok(idx.includes('markdown/book.md'), 'ويحيل إلى ملفِّ الـMarkdown');
    const man = JSON.parse(fs.readFileSync(P.manifest, 'utf8'));
    ok(man.books.length >= 1 && man.books[0].sha256, 'والمانيفست فيه البصمةُ والمصدر');

    section('OCR (كتابٌ مصوَّر)');
    const engines = ocrLib.detectAll();
    if (!engines.length) skipped('لا محرِّكَ OCR في هذه البيئة');
    else {
      const add2 = fetchbook.addLocal(fx.scanned, { title: 'مصوَّرٌ للاختبار', grade: '11', subject: 'اللغة العربية', semester: '2' });
      const r = proc.processBook(add2.id, { pages: '2-2' });
      const md2 = fs.readFileSync(r.markdown, 'utf8');
      const arabic = (md2.match(/[؀-ۿ]/g) || []).length;
      ok(r.ocrPages === 1, 'صفحةٌ واحدةٌ أُرسلت إلى الـOCR');
      ok(arabic > 80, 'وناتجُ الـOCR عربيٌّ ذو متن (' + arabic + ' حرفًا)');
      ok(/مفعول|الدرس|منصوب/.test(md2), 'وفيه كلماتُ الصفحة الأصليّة');
      const rawFiles = fs.readdirSync(catalog.paths(add2.id).rawOcr);
      ok(rawFiles.length >= 1, 'والخامُ محفوظٌ في raw/ocr');
    }
  }

  /* ---------- نموذجُ البيانات ---------- */
  section('نموذجُ البيانات (هُويّةُ السجلّ)');
  const model = require('../lib/model');
  ok(model.normalizeYear('2026/2027') === '2026-2027', 'صيغةُ العام تُوحَّد');
  ok(model.normalizeYear('٢٠٢٦/٢٠٢٧') === '2026-2027', 'والأرقامُ العربيّةُ كذلك');
  ok(model.normalizeYear('2026/27') === '2026-2027', 'والمختصرةُ تُفَكّ');
  ok(!model.yearsMatch('2026-2027', '2025-2026'), 'ولا يُعَدُّ عامٌ بديلًا عن عام');
  ok(model.stageOfGrade(11) === 'secondary' && model.stageOfGrade(3) === 'primary', 'المرحلةُ تُشتَقُّ من الصف');
  ok(model.identityOf({ academicYear: '2026/2027', educationSystem: 'paths', grade: 10, path: 'أدبي', subject: 'ع' })
     !== model.identityOf({ academicYear: '2026/2027', educationSystem: 'general', grade: 10, subject: 'ع' }),
     'ونظامُ المسارات هُويّةٌ مغايرةٌ لا وسمٌ زائد');
  ok(model.validateBook({ title: 'x', download_url: 'u' }).warns.length === 1, 'الكتابُ بلا عامٍ يُنبَّه عليه');
  ok(model.validateLink({ curriculumId: 'a', bookId: 'b', evidence: {} }).errs.length === 1, 'ووصلٌ بلا دليلٍ يُرفَض');

  /* ---------- المصادرُ الرسميّة ---------- */
  /* ---------- شجرةُ اللوكاب والعامُ من تاريخ الرفع ---------- */
  section('شجرةُ اللوكاب');
  const lookups = require('../lib/lookups');
  const curriculumLib = require('../lib/curriculum');
  const { srv: srvLk, stats: stLk } = makeServer(pdfBytes);
  const baseLk = await listen(srvLk);
  const lkProf = {
    id: 'lk-test', base: baseLk, verified: true, access: [],
    lookups: {
      levels: [
        { key: 'educationType', label: 'نوعُ التعليم', url: '{base}api/lk/types', path: 'data' },
        { key: 'stage', label: 'المرحلة', url: '{base}api/lk/stages/{educationType}', path: 'data' },
        { key: 'grade', label: 'الصفّ', url: '{base}api/lk/grades/{stage}', path: 'data' },
        { key: 'subject', label: 'المادّة', url: '{base}api/lk/subjects/{grade}', path: 'data' },
      ],
      item: { value: 'value', text: 'text' },
    },
  };
  const tree = await lookups.build(lkProf, { max: 50 });
  ok(tree.counts.educationType === 2 && tree.counts.stage === 2, 'المسحُ ينزل مستوًى بعد مستوًى');
  ok(tree.counts.grade === 3 && tree.counts.subject === 3, 'ويجمع الصفوفَ والموادَّ كلَّها');
  ok(tree.leaves.filter(l => !l.emptyAt).length === 3, 'ويبني المساراتِ التامّة (نوع·مرحلة·صفّ·مادّة)');
  ok(tree.leaves.some(l => l.emptyAt === 'subject'), '**والفرعُ العقيمُ يُسجَّل عقيمًا** ولا يُصمَت عنه');
  ok(tree.leaves.some(l => l.emptyAt === 'stage'), 'ونوعُ التعليم الذي لا مراحلَ له كذلك');
  ok(tree.errors.length === 0, 'ولا خطأَ في مسحٍ سليم');
  ok(tree.requests === 8, 'ولا يُعاد طلبٌ طُلب — ثمانيةُ طلباتٍ لا أكثر (' + tree.requests + ')');
  ok(lookups.find('grade', 'الحادي عشر', tree).found.value === 28, 'والاسمُ العربيُّ يُترجَم معرِّفًا');
  ok(lookups.find('grade', 'الحادى عشر', tree).found.value === 28, 'ويتسامح في الألف والياء');
  ok(lookups.find('grade', '28', tree).found.value === 28, 'والمعرِّفُ الصريحُ يُقبَل كما هو');
  const amb = lookups.resolve({ subject: 'قواعد النحو و الصرف' }, tree);
  ok(!amb.ids.subject && amb.ambiguous.length === 1,
     '**والمتعدِّدُ يُردُّ متعدِّدًا** — معرِّفُ المادّة يختلف باختلاف الصفّ فلا يُختار أحدُهما بالهوى');
  const res2 = lookups.resolve({ grade: 'الحادي عشر', subject: 'البلاغة' }, tree);
  ok(res2.ids.grade === 28 && res2.ids.subject === 62, 'وما تفرَّد يُترجَم');
  const chained = lookups.resolve({ stage: 'الثانوية', grade: 'الحادي عشر', subject: 'قواعد النحو و الصرف' }, tree);
  ok(chained.ids.subject === 61 && !chained.ambiguous.length,
     '**وقيدُ الأب يفكُّ الالتباس**: المادّةُ نفسُها معرِّفُها ٤٩ تحت العاشر و٦١ تحت الحادي عشر');
  ok(lookups.find('subject', 'قواعد النحو و الصرف', tree, { level: 'grade', value: 27 }).found.value === 49,
     'والبحثُ المقيَّدُ بأبٍ آخرَ يعطي معرِّفَه هو');
  ok(lookups.resolve({ grade: 'الصف الخامس عشر' }, tree).missing.includes('grade'), 'وما لم يُوجَدْ يُقال «لم يُوجَدْ»');
  ok(lookups.paths({ grade: 28 }, tree).length === 2, 'والمساراتُ تُرشَّح بالمعرِّفات');
  let capped = null;
  try { await lookups.build(lkProf, { max: 3 }); } catch (e) { capped = e.message; }
  ok(capped && /سقفُ الطلبات/.test(capped), 'وسقفُ الطلبات يمنع مسحًا لا ينتهي');

  section('العامُ الدراسيُّ من تاريخ الرفع');
  ok(model.academicYearOfDate('2026-08-31T08:27:14.826') === '2026-2027',
     'ما رُفع في أغسطس فهو للعام الذي يبدأ به');
  ok(model.academicYearOfDate('2026-07-31') === '2025-2026', 'وما قبلَه للعام السابق');
  ok(model.academicYearOfDate('2027-05-02') === '2026-2027', 'وما رُفع في منتصف العام يبقى فيه');
  ok(model.academicYearOfDate('') === '' && model.academicYearOfDate('كلام') === '',
     '**وما لا تاريخَ له يبقى فارغًا** ولا يُخترَع له عام');
  ok(model.resolveAcademicYear({ academicYear: '2025/2026', uploadedAt: '2026-08-31' }).academicYear === '2025-2026',
     'وتصريحُ المصدر مقدَّمٌ على الاستنباط');
  const inf = model.resolveAcademicYear({ uploadedAt: '2026-08-31T08:27:14' });
  ok(inf.academicYear === '2026-2027' && inf.academicYearSource === 'uploadedAt',
     '**والمستنبَطُ يُوسَم بمصدره** فلا يُحسَب نصَّ مصدرٍ');

  const postProf = { id: 'post-test', base: baseLk, verified: true, access: [{
    kind: 'json', name: 'librarysearch', method: 'POST', url: '{base}api/librarysearch', resultPath: 'books',
    body: { BooksFor: 1, EducationGradeID: '{grade}', EducationSubjectID: '{subject}', Term: '{semester}' },
    fields: { id: 'bookFileID', title: 'fileDescription', uploadedAt: 'createdDate', semester: 'term' },
    constants: { download_url: '' },
  }] };
  const posted = await new Connector(postProf).search({ grade: 28, subject: 61, semester: 1 });
  ok(posted.books.length === 1, 'واستراتيجيّةُ POST تُرسِل جسمَها فتردُّ الكتاب');
  ok(stLk.lastPost && stLk.lastPost.EducationGradeID === 28,
     'والرقمُ يبقى رقمًا في الجسم فلا يردُّه الخادمُ بخطأ تحقُّق');
  ok(posted.books[0].academicYear === '2026-2027' && posted.books[0].academicYearSource === 'uploadedAt',
     '**والعامُ يُستنبَط من `createdDate`** لا من وسم `MoeYear` الجامد');

  section('الأصنافُ الثلاثةُ ووثائقُ المعايير');
  /* استراتيجيّةٌ تُختار باسمها: الاستجابةُ الواحدةُ تحمل كتبًا وأوراقًا ومرئيّات */
  const multiProf = {
    id: 'multi-test', base: baseLk, verified: true,
    access: [
      { kind: 'json', name: 'librarysearch', method: 'POST', url: '{base}api/librarysearch', resultPath: 'books',
        body: { EducationGradeID: '{grade}', EducationSubjectID: '{subject}', Term: '{semester}' },
        fields: { id: 'bookFileID', title: 'fileDescription', uploadedAt: 'createdDate' },
        derive: { download_url: '{base}api/File/preview/book/{id}' } },
      { kind: 'json', name: 'librarysearch-exams', method: 'POST', url: '{base}api/librarysearch', resultPath: 'examFiles',
        body: { EducationGradeID: '{grade}', EducationSubjectID: '{subject}', Term: '{semester}' },
        fields: { id: 'educationExamFileID', title: 'fileDescription', uploadedAt: 'createdDate' },
        derive: { download_url: '{base}api/File/download/examfile/{id}' } },
    ],
    standards: {
      list: { url: '{base}api/NationalStandards', path: '' },
      fields: { id: 'id', title: 'description', stage: 'educationStage' },
      derive: { download_url: '{base}api/File/download/nationalstandard/{id}', source_url: '{base}NationalStandards' },
    },
  };
  const mc = new Connector(multiProf);
  const q = { grade: 28, subject: 61, semester: 1 };
  const gotBooks = await mc.search(q, { only: 'librarysearch' });
  const gotExams = await mc.search(q, { only: 'librarysearch-exams' });
  ok(gotBooks.books.length === 1 && gotBooks.books[0].id === '3578', 'الاستراتيجيّةُ تُختار باسمها فتعطي الكتب');
  ok(gotExams.books.length === 2, '**والاستجابةُ نفسُها تعطي أوراقَ المراجعة** حين تُختار استراتيجيّتُها');
  ok(gotExams.books[0].download_url.endsWith('/api/File/download/examfile/362'),
     'و`derive` يبني الرابطَ من معرِّفِ السجلّ — والواجهةُ لا تردُّ رابطًا');
  ok(gotBooks.books[0].download_url.endsWith('/api/File/preview/book/3578'), 'ولكلِّ صنفٍ قالبُ رابطه');
  let onlyErr = null;
  try { await mc.search(q, { only: 'لا-وجودَ-لها' }); } catch (e) { onlyErr = e.message; }
  ok(onlyErr && /لا استراتيجيّةَ باسم/.test(onlyErr), 'واسمٌ لا وجودَ له يُردُّ خطأً لا صمتًا');

  const stdList = await curriculumLib.listStandards(multiProf);
  ok(stdList.length === 3, 'وثائقُ المعايير تُقرأ من واجهتها');
  ok(stdList[1].stage === 'secondary' && stdList[0].stage === 'primary',
     'واسمُ المرحلة العربيُّ يُطبَّع رمزًا');
  ok(stdList[0].download_url.endsWith('/nationalstandard/59'), 'ورابطُ التنزيل يُبنى من المعرِّف');
  ok(curriculumLib.filterStandards(stdList, { stage: 'الثانوية' }).length === 1, 'وتُرشَّح بالمرحلة بالاسم العربيّ');
  ok(curriculumLib.standardsSummary(stdList).byStage.primary === 2, 'ويُلخَّص عددُها بالمراحل');

  section('هُويّةُ السجلّ لا تنهار بصفحةِ فهرسٍ مشتركة');
  /* العلّةُ التي وقعنا فيها: ثلاثون وثيقةً تشترك في `source_url` واحدٍ
     (صفحةُ الفهرس)، فطابقها `upsert` سجلًّا واحدًا داس بعضُه بعضًا. */
  const shared = 'https://x.test/NationalStandards';
  const u1 = catalog.upsert({ key: 'ns-59', title: 'وثيقةٌ أولى', subject: 'أ', source_url: shared, download_url: 'https://x.test/f/59' });
  const u2 = catalog.upsert({ key: 'ns-61', title: 'وثيقةٌ ثانية', subject: 'ب', source_url: shared, download_url: 'https://x.test/f/61' });
  ok(u1.id !== u2.id, '**وثيقتان تشتركان في صفحةِ الفهرس سجلّان لا سجلٌّ واحد**');
  const reAdd = catalog.upsert({ key: 'ns-59', title: 'وثيقةٌ أولى', subject: 'أ', source_url: shared, download_url: 'https://x.test/f/59' });
  ok(reAdd.id === u1.id, 'والمعرِّفُ الثابتُ يجمع السجلَّ نفسَه ولا يكرِّره');

  section('الجرد (inventory)');
  const inventory = require('../lib/inventory');
  const invTree = {
    levels: [{ key: 'educationType' }, { key: 'stage' }, { key: 'grade' }, { key: 'subject' }],
    nodes: [], leaves: [
      { educationType: 8, stage: 17, grade: 28, subject: 61, texts: { educationType: 'عامّ', stage: 'الثانوية', grade: 'الحادي عشر', subject: 'قواعد النحو و الصرف' } },
      { educationType: 8, stage: 17, grade: 27, subject: 49, texts: { educationType: 'عامّ', stage: 'الثانوية', grade: 'العاشر', subject: 'قواعد النحو و الصرف' } },
      { educationType: 8, stage: 17, grade: 28, subject: 99, texts: { educationType: 'عامّ', stage: 'الثانوية', grade: 'الحادي عشر', subject: 'الرياضيات' } },
    ],
  };
  /* ⚠️ قالبُ الجسم ههنا بمفاتيحِ الجرد (`gradeId`…) لا بمفاتيح البحث —
     وهو عقدُ ملفِّ المصدر: الجردُ يمدُّ typeId · stageId · gradeId ·
     subjectId · semester · booksFor. */
  const invBody = { EducationGradeID: '{gradeId}', EducationSubjectID: '{subjectId}', Term: '{semester}' };
  const invProf = {
    ...multiProf, id: 'inv-test',
    access: [
      { ...multiProf.access[0], body: invBody },
      { ...multiProf.access[1], body: invBody },
      { kind: 'json', name: 'librarysearch-videos', method: 'POST', url: '{base}api/librarysearch', resultPath: 'videos',
        body: invBody, fields: { id: 'educationVideoID', title: 'videoDescription', uploadedAt: 'createdDate' } },
    ],
  };
  const inv = await inventory.build(invProf, { match: 'النحو', tag: 'اختبار', tree: invTree, terms: [1], audiences: [1, 2] });
  ok(inv.paths === 2, 'الجردُ يمشي على المساراتِ المطابقةِ للنمط وحدَها (الرياضياتُ تسقط)');
  ok(inv.requests === 4, '**وطلبٌ واحدٌ لكلِّ استعلامٍ لا ثلاثة** — الأصنافُ الثلاثةُ من استجابةٍ واحدة');
  ok(inv.counts.books === 1 && inv.counts.exams === 2 && inv.counts.videos === 1,
     'والمكرَّرُ يُوحَّد بمعرِّفه فلا يُعَدُّ مرّتين لطالبٍ ومعلّم');
  ok(inv.summary.examTypes['مراجعات'] === 1 && inv.summary.examTypes['أوراق عمل'] === 1, 'ويُفرَّق بين المراجعة وورقة العمل');
  ok(inv.summary.byYear['2026-2027'] === 2, 'والعامُ في الجرد مستنبَطٌ من تاريخ الرفع');
  ok(inventory.matchPaths(/الرياضيات/, invTree).length === 1, 'والنمطُ يُطابَق على اسم المادّة');
  /* صفرٌ بلا خطأٍ يخدع، فيُنبَّه عليه: قالبٌ بمفاتيحَ لا يمدُّها الجرد */
  const invBad = await inventory.build(
    { ...invProf, access: invProf.access.map(a => ({ ...a, body: { EducationGradeID: '{grade}' } })) },
    { match: 'النحو', tag: 'اختبار-خاطئ', tree: invTree, terms: [1], audiences: [1] });
  ok(invBad.requests === 2 && invBad.counts.books === 0 && !invBad.errors.length,
     'وقالبٌ بمفاتيحَ لا يمدُّها الجردُ يردُّ فارغًا بلا خطأ — وهي الحالُ التي تخدع');
  srvLk.close();


  section('فحصُ المصادر الرسميّة');
  const { srv: srv2, stats: st2 } = makeServer(pdfBytes);
  const base2 = await listen(srv2);
  const regFile = path.join(HOME, 'sources-test.json');
  fs.writeFileSync(regFile, JSON.stringify({
    seeds: [
      { id: 'home', url: base2, kind: 'home', origin: 'اختبار' },
      { id: 'standards', url: base2 + 'NationalStandards', kind: 'curriculum', origin: 'اختبار' },
      { id: 'news', url: base2 + 'news', kind: 'portal', origin: 'اختبار' },
      { id: 'blocked', url: base2 + 'private/secret.pdf', kind: 'files', origin: 'اختبار' },
    ],
  }));
  process.env.MOE_SOURCES = regFile;
  delete require.cache[require.resolve('../lib/sources')];
  const sources = require('../lib/sources');
  const disc = await sources.probeAll({ deep: false });
  const stand = disc.seeds.find(s => s.id === 'standards');
  ok(stand.status === 200, 'قسمُ التوصيف يُبلَغ');
  ok(stand.years.includes('2026-2027') && stand.years.includes('2025-2026'), 'وتُقرأ الأعوامُ المذكورةُ فيه');
  ok(disc.files.curriculum.some(f => /nationalstandard/.test(f.href)), 'وملفُّ التوصيف يُصنَّف منهجًا');
  ok(disc.files.books.some(f => /hasob/.test(f.href)), 'ورابطُ الكتاب يُصنَّف كتابًا');
  ok(disc.hosts.some(h => h.host.includes('hasob')), 'والنطاقُ الفرعيُّ يُسجَّل لأنّه ظهر في صفحةٍ لا لأنّه ذُكر في بحث');
  ok(disc.seeds.find(s => s.id === 'blocked').blockedByRobots, 'وما منعه robots يُسجَّل ممنوعًا لا يُجرَّب تجاوزُه');
  ok(!stand.years.includes('2024-2008') && !stand.years.includes('2025-2001'),
     'أرقامُ الهواتف والمراجع لا تُقرَأ أعوامًا دراسيّة');
  ok(!stand.years.includes('2020-2030'), 'ولا المدى غيرُ المتعاقب');
  ok(sources.yearsIn('12026/2027').length === 0, 'ولا رقمٌ أطولُ يبتلع العامَ في داخله');
  ok(sources.yearsIn('2026-27')[0] === '2026-2027', 'والمختصرةُ المتعاقبةُ تُقبَل');

  const ys1 = sources.yearStatus('2026/2027', disc);
  ok(ys1.status === 'found', 'العامُ الذي وُجد له ملفٌّ موسومٌ به: found');
  ok((ys1.evidence || []).length >= 1, 'ويُذكَر دليلُه (الملفُّ ورابطُه)');
  const ys3 = sources.yearStatus('2027-2028', disc);
  ok(ys3.status === 'mentioned', '**والعامُ الذي ذُكر في صفحةٍ بلا ملفٍّ: mentioned لا found**');
  ok(/الذكرُ ليس إصدارًا/.test(ys3.reason), 'ويُصرَّح بأنّ الذكرَ ليس إصدارًا');
  ok((ys3.mentionedIn || []).includes('news'), 'ويُسمَّى الموضعُ الذي ذُكر فيه');
  const ys2 = sources.yearStatus('2030-2031', disc);
  ok(ys2.status === 'not_found' && ys2.seenInstead.length, 'وما لم يُوجَدْ يُقال «لم يُوجَدْ» وتُذكَر الأعوامُ الأخرى بلا إبدال');
  srv2.close();

  /* ---------- المنهجُ المطبَّع والوصل ---------- */
  if (fx) {
    section('المنهجُ المطبَّع');
    const curriculum = require('../lib/curriculum');
    const bookId = catalog.all().find(b => b.markdown_file && fs.existsSync(b.markdown_file)).id;
    const bk = catalog.get(bookId);
    const nodes = curriculum.importFromMarkdown(bk.markdown_file, {
      academicYear: '2026/2027', educationSystem: 'general', grade: '11',
      subject: 'اللغة العربية', semester: '1', sourceUrl: 'local://fixture',
    }, { method: 'text' });
    ok(nodes.length >= 2, 'استُوردت عقدُ المنهج من الوثيقة (' + nodes.length + ')');
    ok(nodes.every(n => n.academicYear === '2026-2027'), 'وكلُّها موسومةٌ بالعام');
    ok(nodes.some(n => /الدرس الأول/.test(n.lesson)), 'والدروسُ عقدٌ مستقلّة');
    ok(nodes.some(n => n.source.page), 'وكلُّ عقدةٍ تحمل صفحتَها');
    ok(curriculum.list({ year: '2026-2027' }).length === nodes.length, 'والسجلُّ منفصلٌ بالعام');
    ok(curriculum.list({ year: '2025-2026' }).length === 0, 'ولا يتسرّب إلى عامٍ آخر');

    section('الوصلُ منهجٌ ↔ كتاب');
    const linkLib = require('../lib/link');
    const r = linkLib.autoLink({ year: '2026-2027' });
    ok(r.linked > 0, 'وُصلت دروسٌ بأدلّةٍ من الكتاب (' + r.linked + ')');
    const links = linkLib.list({ year: '2026-2027' });
    ok(links.every(l => l.evidence.page && l.evidence.snippet), 'وكلُّ وصلٍ يحمل صفحتَه ونصَّ دليله');
    ok(links.every(l => ['text', 'ocr', 'manual'].includes(l.evidence.method)), 'وطريقةَ استخراجه');
    let badLink = null;
    try { linkLib.add({ curriculumId: 'x', bookId: bookId, evidence: {} }); } catch (e) { badLink = e; }
    ok(!!badLink, 'ولا يُقبَل وصلٌ بلا دليل');
    const ghost = curriculum.add({
      academicYear: '2026/2027', grade: '11', subject: 'اللغة العربية', semester: '1',
      unit: 'وحدةٌ لا وجودَ لها', lesson: 'الدرس التاسع: علمُ الفلك البابليّ', standards: ['أن يتعرّف'],
      source: { file: 'test', method: 'manual' },
    });
    const r2 = linkLib.autoLink({ year: '2026-2027' });
    ok(!linkLib.list({ year: '2026-2027' }).some(l => l.curriculumId === ghost.id), 'ودرسٌ لا أثرَ له في الكتاب لا يُنسَب إلى صفحة');
    ok(r2.unmatched >= 1, 'بل يُسجَّل «بلا وصل» صراحةً');

    section('تقريرُ الاكتشاف');
    const report = require('../lib/report');
    const rep = report.build('2026-2027');
    const txt = fs.readFileSync(rep.file, 'utf8');
    ok(/discovery-report-2026-2027\.md$/.test(rep.file), 'التقريرُ باسم العام');
    ok(/## ١ — حالُ العام المطلوب/.test(txt), 'وفيه حالُ العام');
    ok(/بلا وصل/.test(txt), 'وما لم يُوصَلْ مذكورٌ فيه');
    const rep2 = report.build('2030-2031');
    ok(/لم يُوجَدِ العام|لم يُشغَّلْ/.test(fs.readFileSync(rep2.file, 'utf8')), 'وعامٌ لم يُكتشَفْ يُقال فيه ذلك صراحةً');
    const rep3 = report.build('2027-2028');
    const t3 = fs.readFileSync(rep3.file, 'utf8');
    ok(/ذُكر العام 2027-2028 ولم يُوجَدْ له إصدار/.test(t3), 'والتقريرُ يفرّق الذكرَ من الإصدار');
    ok(!/✅ \*\*وُجد إصدارُ العام 2027-2028/.test(t3), 'ولا يرفع الذكرَ إلى إشارةٍ خضراء');
  }

  /* ---------- التنظيفُ والبنيةُ وحدَهما ---------- */
  section('التنظيفُ (وحدات)');
  ok(clean.normalizeChars('ﺍﻟﻜﺘﺎﺏ').includes('الكتاب'), 'الأشكالُ العرضيّةُ تعود حروفًا');
  ok(clean.normalizeChars('قَرَأَ') === 'قَرَأَ', 'والتشكيلُ لا يُمَسّ');
  ok(clean.normalizeForSearch('الْمَفْعُولُ بِهِ') === 'المفعول به', 'والتطبيعُ للبحث يجرّد التشكيل');
  ok(clean.normalizeForSearch('إلى') === 'الي', 'ويوحّد الهمزةَ والألفَ المقصورة');
  ok(clean.isPageNumberLine('١٢') && clean.isPageNumberLine('- 12 -'), 'سطرُ رقمِ الصفحة يُعرَف');
  ok(!clean.isPageNumberLine('١٢ درسًا'), 'ولا يُخلَط بسطرٍ فيه رقم');
  const cp = clean.cleanPages(Array.from({ length: 6 }, (_, i) => ({ n: i + 1, text: 'ترويسةٌ ثابتة\nمتنُ الصفحة ' + (i + 1) + '\n' + (i + 1) })));
  ok(cp.dropped.headers === 6, 'الترويسةُ المتكرّرةُ تُسقَط من كلِّ الصفحات');
  ok(cp.dropped.footers === 6, 'والتذييلُ المتكرّرُ (رقمُ الصفحة أسفلَها) كذلك');
  ok(cp.pages.every(p => !/^[٠-٩0-9]+$/m.test(p.text)), 'فلا يبقى سطرٌ رقمُه وحدَه');
  ok(cp.pages[0].text.includes('متنُ الصفحة'), 'والمتنُ يبقى');
  const cpn = clean.cleanPages(Array.from({ length: 6 }, (_, i) => ({ n: i + 1, text: 'مقدّمةٌ ' + (i + 1) + '\n' + (i + 1) + '\nخاتمةُ الصفحةِ ' + (i + 1) })));
  ok(cpn.dropped.pageNumbers === 6, 'ورقمُ الصفحةِ في وسطِ الصفحةِ يُسقَط أيضًا');
  const susp = clean.cleanPages([{ n: 1, text: 'كلمةٌ عربيةٌ mixed latin text هنا' }]);
  ok(susp.suspects.length >= 1, 'المشتبهُ فيه يُوسَم');
  ok(susp.pages[0].text.includes('mixed latin'), 'ولا يُحذَف ولا يُخمَّن');

  section('البنية');
  ok(structure.headingOf('الوحدة الأولى: النحو').level === 1, 'الوحدةُ مستوًى أوّل');
  ok(structure.headingOf('الدرس الثاني: الحال').level === 2, 'والدرسُ ثانٍ');
  ok(structure.headingOf('تمرينات').level === 3, 'والتمريناتُ ثالث');
  ok(!structure.headingOf('وقد جاء زيدٌ ضاحكًا وهو يمشي في الطريق الطويل جدًّا مسرعًا'), 'والمتنُ ليس عنوانًا');
  ok(structure.headingOf('المجال الثالث') && structure.headingOf('الباب الأول'), 'المجالُ والبابُ عنوانان');

  section('Markdown');
  const t = markdown.tableToMd([['الكلمة', 'إعرابها'], ['الدرسَ', 'مفعولٌ به']]);
  ok(t.split('\n').length === 3 && t.includes('---') && t.includes('مفعولٌ به'), 'الجدولُ يخرج جدولَ Markdown (رأسٌ وفاصلٌ وصفّ)');
  ok(markdown.frontMatter({ title: 'أ', grade: '11' }).includes('grade: 11'), 'والرأسُ يحمل الحقول');

  /* ---------- كتبٌ حقيقيّةٌ من المستودَع ---------- */
  section('كتبٌ حقيقيّة (إن وُجدت)');
  const real = [
    { f: path.join(ROOT, 'books', 'Mutawal.pdf'), expect: 'garbled', why: 'طبقةُ نصٍّ معطوبةُ الترميز' },
    { f: path.join(ROOT, 'books', 'شرح قطر الندى وبل الصدى ابن هشام الأنصاري.pdf'), expect: 'scanned', why: 'مصوَّرٌ خالص' },
  ].filter(x => fs.existsSync(x.f));
  if (!real.length) skipped('لا كتبَ في books/');
  for (const x of real) {
    const pr = pdfLib.probe(x.f);
    ok(pr.kind === x.expect, path.basename(x.f) + ' يُصنَّف «' + x.expect + '» (' + x.why + ') — جاء: ' + pr.kind);
  }
  if (real.length && ocrLib.detectAll().length) {
    const page = ocrLib.ocrPage(real[real.length - 1].f, 30, path.join(HOME, 'realocr'), { force: true });
    const ar = (page.text.match(/[؀-ۿ]/g) || []).length;
    ok(ar > 200, 'OCR على صفحةٍ عربيّةٍ حقيقيّةٍ يعطي متنًا (' + ar + ' حرفًا)');
  } else if (real.length) skipped('OCR على كتابٍ حقيقيّ (لا محرّك)');

  /* ---------- تنظيف ---------- */
  try { fs.rmSync(path.join(P.profiles, 'test-fake.local.json'), { force: true }); } catch { /* لا شيء */ }
  try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { /* لا شيء */ }

  console.log('\n' + (fail ? '✗' : '✅') + ' نجح ' + pass + ' · أخفق ' + fail + (skip ? ' · تُخطّي ' + skip : ''));
  process.exit(fail ? 1 : 0);
}

main().catch(e => { console.error('انهيارٌ في الحارس:', e); process.exit(1); });
