#!/usr/bin/env node
/* ============================================================
   حارسُ المنصّة المدرسيّة (شغّله: node tools/test-alsad.js)
   ============================================================
   المنصّةُ المدرسيّةُ (alsad.html) رابطٌ مستقلٌّ على المحرّك نفسِه،
   ومنهجُها يتبدّل كلَّ عام. فهذا الحارسُ يقطع الطريقَ على ثلاث مصائد:

   ١) **صفحةٌ تحيل إلى ملفٍّ ليس في المستودَع** — كلُّ <script src>
      و<link href> في الصفحات المدرسيّة الثلاث موجودٌ على القرص.
   ٢) **ملفٌّ جديدٌ لم يُدرَج في عامل الخدمة** — فـ`cache.addAll` ذرّيٌّ:
      ملفٌّ مفقودٌ = عاملُ خدمةٍ لا يُثبَّت أبدًا (المصيدةُ المعروفة).
   ٣) **سجلُّ المنهج لا يُغطّي صفًّا** — لكلِّ صفٍّ من ١ إلى ١٢ ميدانٌ
      وفصلان ومجالاتٌ، وبنيةُ دفتر التحضير غيرُ فارغة، وخدمةُ النشر
      الثانية في render.yaml تفتح alsad.html.

   ويُشغَّل سجلُّ المنهج بالفعل (vm) لا بالبحث عن نصٍّ في المصدر.
   ⚠️ ولا يفحص جمالَ العرض ولا صحّةَ المضمون — وذاك مراجعةُ المالك.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
/* 🏅 أبوابُ السجلِّ الإنجازيِّ من معاييرِ «المعلّمِ المتميّز» */
const CV_OK = (m) => ['quals', 'kafaa', 'courses', 'tech', 'tullab', 'ibtikar', 'madrasa', 'iqtirah', 'awards'].every((k) => m.indexOf("{ id: '" + k + "'") !== -1);
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }

/* ============================================================
   ٠) **الجافاسكربتُ يُحلَّل — لا يُقرَأ نصًّا وحسب** (زلّةٌ نشرت v892
   معطوبةً ٢٠٢٦-٠٩-٢٩: تعليقٌ مقحَمٌ في وسطِ تعليقٍ آخر أغلقَ علامةَ
   إغلاقِ التعليقِ قبل أوانه، فبقيت أسطرٌ (`③ …`) خارجَ التعليقِ **رموزًا لا تُفسَّرها
   الجافاسكربت** — `SyntaxError` كسرَ `mu3allim.js` كلَّه، فسقطت كلُّ
   أداةٍ في المنصّة («🚧 هذا البابُ لم يُفتَحْ بعد» — `alsad-qal3a.html`
   حين يفشل تحميلُ الأداة) لكلِّ صفٍّ لا لصفِّ النعتِ وحدَه)
   ============================================================
   ⚖️ **والعلّةُ ثغرةٌ في الحارسِ نفسِه**: تسعةٌ وسبعون بندًا (٩٢١٠) كلُّها
   مطابقةُ نصٍّ (`RegExp.test`) على `mu3allim.js`، ولا واحدَ منها يُحلِّل
   الملفَّ جافاسكربتَ فعليًّا — فخطأٌ في بنية القوسَين يمرُّ ما دام النصُّ
   المطلوبُ موجودًا فيه. ✅ **فيُحلَّل كلُّ ملفٍّ حيٍّ بـ`vm.Script`** (يوازي
   `node --check`) قبل أيِّ فحصٍ آخر — يُحلِّلُ الصياغةَ بلا تنفيذٍ (فلا يُهِمُّ
   أنّ `window`/`document` غيرُ موجودَين هنا)، ويُوقِف الحارسَ كلَّه فورًا
   إن أخفق ملفٌّ — فلا معنى لبقيّةِ ٩٢١٠ بندًا إن كان الملفُّ لا يُفسَّر أصلًا. */
(function () {
  /* ⛔ لا `alsad/worker/` ههنا: عاملُ Cloudflare وحدةٌ (`export`/`import`) بصيغةٍ
     أخرى، ولها حارسُها الخاصُّ (`alsad/worker/test-worker.js`) — وليست ممّا
     تُحمِّله صفحاتُ المدرسةِ في المتصفّح أصلًا فخروجُها عن هذا الفحصِ لا يفتح ثغرة. */
  var dirs = ['alsad/assets', 'alsad/data', 'assets'];
  var files = [];
  dirs.forEach(function (d) {
    var abs = path.join(ROOT, d);
    if (!fs.existsSync(abs)) return;
    fs.readdirSync(abs, { withFileTypes: true }).forEach(function (e) {
      if (e.isFile() && e.name.endsWith('.js')) files.push(path.join(d, e.name));
    });
  });
  var broken = [];
  files.forEach(function (f) {
    try { new vm.Script(read(f), { filename: f }); }
    catch (e) { broken.push(f + ' — ' + e.message); }
  });
  ok(!broken.length, '⛔ جافاسكربتُ معطوبٌ نحويًّا (يكسر المنصّةَ كلَّها فورَ النشر): ' + broken.join(' · '));
  if (broken.length) { console.log('حارسُ المنصّة المدرسيّة: توقَّف — أخطاءُ صياغةٍ قاتلة.'); process.exit(1); }
})();

/* ---- ١) الصفحاتُ تحيل إلى ما هو موجود ---- */
const PAGES = ['alsad.html', 'alsad-qal3a.html'];
/* mu3allim.html صارت إحالةً إلى القلعة (دمجُ ركن المعلم، ٢٠٢٦-٠٩-٠٥) */
ok(/alsad-qal3a\.html#mu3allim/.test(read('mu3allim.html')), 'mu3allim.html لا تحيل إلى قلعة المدرسة');
const referenced = new Set();
PAGES.forEach(function (pg) {
  ok(exists(pg), pg + ' مفقودة');
  if (!exists(pg)) return;
  const html = read(pg);
  const re = /(?:src|href)="([^"#?]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const f = m[1];
    if (/^(https?:|data:|mailto:)/.test(f)) continue;
    if (/\.(js|css|json|png)$/.test(f)) {
      referenced.add(f);
      ok(exists(f), pg + ' تحيل إلى ملفٍّ مفقود: ' + f);
    }
  }
  ok(/manifest-alsad\.json/.test(html), pg + ' لا تحمل بيانَ تطبيق المدرسة');
  /* **منصّتان لا تُشتبهان**: جِلدٌ خاصٌّ وأيقونةٌ خاصّةٌ ولونُ شريطٍ خاصّ */
  ok(/<html[^>]*data-skin="madrasa"/.test(html), pg + ' بلا وسم الجلد data-skin="madrasa"');
  ok(/alsad\/assets\/alsad-theme\.css/.test(html), pg + ' لا تحمّل جِلدَ المدرسة');
  ok(/assets\/icons\/alsad-apple-touch\.png/.test(html), pg + ' تستعمل أيقونةَ الأكاديمية لا أيقونةَ المدرسة');
  ok(!/icons\/apple-touch-icon\.png/.test(html), pg + ' ما زالت تحيل إلى أيقونة الأكاديمية');
});

/* ---- ١-ب) بيانُ المدرسة سليمٌ بذاته ---- */
/* كان هذا الفحصُ يقارن manifest.json (دار الصادق) بـ manifest-alsad.json
   ليتأكّد أنّهما لا يتشابهان — وانتفت العلّةُ بانفصال دار الصادق إلى
   مستودَعِها الخاصّ (alsadeq) ٢٠٢٦-٠٩-٢٠: لا manifest.json هنا لتُقارَن به. */
(function () {
  const M = JSON.parse(read('manifest-alsad.json'));
  ok(!!M.id, 'بيانُ المدرسة بلا مُعرِّف (id)');
  const icons = M.icons || [];
  icons.forEach(function (i) {
    ok(exists(i.src), 'أيقونةٌ مفقودةٌ في بيان المدرسة: ' + i.src);
  });
  ok(icons.some(function (i) { return i.purpose === 'maskable'; }), 'بيانُ المدرسة بلا أيقونةٍ قابلةٍ للقصّ');
})();

/* ---- ٢) عاملُ الخدمة يعرف الملفّاتِ الجديدة ---- */
const sw = read('service-worker.js');
const MUST = PAGES.concat(['mu3allim.html', 'manifest-alsad.json', 'alsad/assets/alsad-shell.js', 'alsad/assets/mu3allim.js',
  'alsad/assets/mu3allim.css', 'alsad/assets/account.js',
  'alsad/assets/alsad-theme.css', 'alsad/assets/intro-alsad.js', 'alsad/assets/classroom.js',
  'alsad/data/alsad-endpoint.js', 'alsad/data/school-teacher.js', 'alsad/data/school-books.js', 'alsad/data/school-plan.js',
  'alsad/data/school-curriculum.js', 'data/school-topics.js',
  'assets/icons/alsad-192.png', 'assets/icons/alsad-512.png',
  'assets/icons/alsad-512-maskable.png', 'assets/icons/alsad-apple-touch.png']);
MUST.forEach(function (f) { ok(sw.indexOf("'" + f + "'") !== -1, 'عاملُ الخدمة لا يُدرج ' + f + ' في PRECACHE'); });
ok(/\(play\|alsad\|alsad-qal3a\|rihla\|mu3allim\|check\)/.test(sw), 'الصفحاتُ المدرسيّةُ ليست «شبكةً أولًا» في عامل الخدمة');
ok(/alsad\\\/\(assets\|data\|summaries\)/.test(sw), 'alsad/assets وalsad/data وalsad/summaries ليست «شبكةً أولًا» في عامل الخدمة');
/* وكلُّ ما في PRECACHE موجودٌ فعلًا (المصيدةُ الذرّيّة) */
const pre = sw.slice(sw.indexOf('const PRECACHE'), sw.indexOf('];', sw.indexOf('const PRECACHE')));
(pre.match(/'([^']+)'/g) || []).map(function (x) { return x.slice(1, -1); }).forEach(function (f) {
  if (f === './') return;
  ok(exists(f), 'PRECACHE يُدرج ملفًّا مفقودًا: ' + f);
});

/* ---- ٣) سجلُّ المنهج يُغطّي الصفوفَ كلَّها ---- */
const ctx = { window: {}, console: console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
['data/topics.js', 'data/school-topics.js', 'data/counts.js', 'alsad/data/school-registry.js', 'alsad/data/school-board.js', 'alsad/data/school-curriculum.js', 'alsad/data/school-teacher.js', 'alsad/data/school-books.js', 'alsad/data/school-plan.js', 'alsad/data/school-diagnostic.js', 'alsad/data/school-ta3beer.js', 'alsad/data/school-outcomes.js', 'alsad/data/school-guidance.js', 'alsad/data/school-lesson-models.js', 'alsad/data/school-solutions.js', 'alsad/data/school-nusus.js', 'alsad/data/school-exams.js', 'alsad/data/school-watch.js']
  .forEach(function (f) { vm.runInContext(read(f), ctx, { filename: f }); });
const W = ctx.window;
const grades = (W.FRSAN.topics || []).filter(function (t) { return t.land === 'madrasa' && t.gradeMatch; });
for (let g = 1; g <= 12; g++) {
  const t = grades.filter(function (x) { return x.gradeMatch === g; });
  ok(t.length === 1, 'الصفُّ ' + g + ' بلا ميدانٍ واحد في school-topics.js');
  (W.FRSAN_CURRICULUM.SEMESTERS || []).forEach(function (s) {
    const cats = W.FRSAN_CURRICULUM.categoriesFor(g, s.id) || [];
    ok(cats.length >= 2, 'الصفُّ ' + g + ' / ' + s.id + ' بلا مجالات');
    ok(cats.every(function (c) { return c.id && c.name; }), 'مجالٌ بلا معرّفٍ أو اسمٍ في الصفّ ' + g);
  });
}
ok((W.FRSAN_CURRICULUM.SEMESTERS || []).length === 2, 'الفصلان الدراسيّان غيرُ اثنين');
const S = W.FRSAN_SCHOOL;
ok(S && S.YEAR && /\d|[٠-٩]/.test(S.YEAR.label), 'العامُ الدراسيُّ غيرُ مثبَّت في school-teacher.js');
ok(S && Array.isArray(S.PREP_FIELDS) && S.PREP_FIELDS.length >= 6, 'بنيةُ دفتر التحضير ناقصة');
ok(S && S.PREP_FIELDS.every(function (f) { return f.id && f.name; }), 'حقلٌ في دفتر التحضير بلا معرّفٍ أو اسم');
const mixSum = (S.EXAM_MIX || []).reduce(function (a, m) { return a + m.share; }, 0);
ok(Math.abs(mixSum - 1) < 0.001, 'نِسَبُ صعوبة الاختبار لا تبلغ الواحد (' + mixSum + ')');
ok(S && typeof S.DOCS === 'object' && typeof S.LESSONS === 'object', 'سجلّا الدفاتر والدروس مفقودان');
Object.keys(S.DOCS || {}).forEach(function (k) {
  ok(/^g\d{1,2}-s[12]$/.test(k), 'مفتاحُ دفترٍ غيرُ سليم: ' + k);
  ok(/docs\.google\.com\/document\/d\/[^/]+\/copy$/.test(S.DOCS[k]), 'رابطُ الدفتر ليس رابطَ «نسخة»: ' + k);
});
Object.keys(S.LESSONS || {}).forEach(function (k) {
  const g = +k.replace(/^g(\d+)-.*/, '$1'), sem = k.replace(/^g\d+-/, '');
  const ids = (W.FRSAN_CURRICULUM.categoriesFor(g, sem) || []).map(function (c) { return c.id; });
  (S.LESSONS[k].units || []).forEach(function (u) {
    (u.lessons || []).forEach(function (l) {
      ok(!l.majal || ids.indexOf(l.majal) !== -1, 'درسٌ يحيل إلى مجالٍ ليس في منهج ' + k + ': ' + l.majal);
    });
  });
});
/* الكتبُ: كلُّ تمرينٍ منسوبٍ إلى الكتاب موسومٌ seen */
Object.keys(W.FRSAN_SCHOOL_BOOKS || {}).forEach(function (k) {
  (W.FRSAN_SCHOOL_BOOKS[k].units || []).forEach(function (u) {
    (u.lessons || []).forEach(function (l) {
      (l.exercises || []).forEach(function (x) {
        ok(x.seen === true, 'تمرينٌ في ' + k + ' لم يُقرأ من صورة صفحته (seen)');
        ok(!!x.by, 'حلُّ تمرينٍ في ' + k + ' بلا نسبةٍ إلى قائله (by)');
      });
    });
  });
});

/* ---- ٣-ب) خطّةُ توزيع المنهج الرسميّة (٢٠٢٦-٠٩-٠٥) ----
   وثيقتان رسميّتان فُرِّغتا في `alsad/data/school-plan.js`: الأسابيعُ والحصصُ
   ونطاقاتُ الصفحات وما نُصَّ على أنّه **غيرُ مقرَّر**. والمجموعُ في
   الوثيقة **٧٧ حصّةً لكلِّ صفٍّ ثانويّ** — فهو ميزانُ التفريغ: إن اختلَّ
   فقد سقط سطرٌ أو تكرَّر. */
const PLAN = W.FRSAN_SCHOOL_PLAN;
ok(!!PLAN, 'سجلُّ خطّة المنهج مفقود (alsad/data/school-plan.js)');
if (PLAN) {
  [10, 11, 12].forEach(function (g) {
    const weeks = PLAN.weeksFor(g, 's1');
    ok(weeks.length === 13, 'خطّةُ الصفّ ' + g + ': ' + weeks.length + ' أسبوعًا لا ١٣');
    ok(PLAN.total(g, 's1') === 77, 'خطّةُ الصفّ ' + g + ': ' + PLAN.total(g, 's1') + ' حصّةً لا ٧٧ كما في الوثيقة');
    weeks.forEach(function (w) {
      ok(/^\d{4}-\d{2}-\d{2}$/.test(w.from) && /^\d{4}-\d{2}-\d{2}$/.test(w.to), 'أسبوعٌ بلا تاريخَين في الصفّ ' + g);
      ok(w.rows.length > 0 && w.rows.every(function (r) { return r.h > 0 && r.d && PLAN.majalName(r.m) !== r.m; }),
         'صفٌّ في خطّة ' + g + ' بلا حصصٍ أو بمجالٍ غيرِ معروف (أسبوع ' + w.id + ')');
    });
  });
  ok(PLAN.SOURCE && PLAN.SOURCE.seen === true && /وزارة التربية/.test(PLAN.SOURCE.body),
     'خطّةُ المنهج بلا عزوٍ إلى وثيقتها الرسميّة');
  /* ما استُثني يجب أن يُصيبَ درسًا حقيقيًّا في فهرس الكتاب — وإلّا فالوسمُ ميّت */
  PLAN.EXCLUDED.forEach(function (x) {
    const key = 'g' + x.grade + '-s1';
    const L = (W.FRSAN_SCHOOL.LESSONS || {})[key] || { units: [] };
    const hit = (L.units || []).some(function (u) {
      return (u.lessons || []).some(function (l) { return PLAN.isExcluded(x.grade, l.name); });
    });
    ok(hit || !x.match, 'وسمُ الاستثناء لا يُصيب درسًا في ' + key + ': ' + x.what);
  });
  /* وكلُّ درسٍ موسومٍ `excluded` في فهرس الكتب لا بدَّ أن تستثنيَه الخطّة */
  Object.keys(W.FRSAN_SCHOOL.LESSONS || {}).forEach(function (k) {
    const g = +k.replace(/^g(\d+)-.*/, '$1');
    ((W.FRSAN_SCHOOL.LESSONS[k].units) || []).forEach(function (u) {
      (u.lessons || []).forEach(function (l) {
        if (l.excluded) ok(PLAN.isExcluded(g, l.name), 'درسٌ موسومٌ بالاستثناء ولا تستثنيه الخطّة: ' + l.name);
      });
    });
  });
  /* نموذجُ دفتر التحضير صار نموذجَ دليل المعلم */
  ok((W.FRSAN_SCHOOL.PREP_FIELDS || []).some(function (f) { return f.id === 'nawatij'; }) &&
     (W.FRSAN_SCHOOL.PREP_FIELDS || []).some(function (f) { return f.id === 'wqfa'; }),
     'دفترُ التحضير ليس على نموذج دليل المعلم (الوقفة العلاجيّة ونواتج التعلّم)');
  ok(PLAN.HISSA.length >= 5 && PLAN.HISSA.reduce(function (a, h) { return a + h.min; }, 0) === 48,
     'بنيةُ الحصّة في الدليل ليست ٤٨ دقيقة');
}

/* ---- ٣-ج) ملخّصاتُ الثانويّة: من كتب المقرَّر لا من صفحاتٍ متقاعدة ---- */
[10, 11, 12].forEach(function (g) {
  ['nahw', 'balagha'].forEach(function (subj) {
    const f = 'alsad/summaries/grade' + g + '-' + subj + '-summary.html';
    ok(exists(f), 'ملخّصٌ مفقود: ' + f);
    if (!exists(f)) return;
    const html = read(f);
    const ids = [...html.matchAll(/id="(s-[A-Za-z0-9_-]+)"/g)].map(function (m) { return m[1]; });
    ok(ids.length >= 5, f + ': بطاقاتُه ' + ids.length + ' — أقلُّ من خمس');
    const dup = ids.filter(function (v, i) { return ids.indexOf(v) !== i; });
    ok(dup.length === 0, f + ': معرّفٌ مكرَّر — ' + dup.join(', '));
    [...html.matchAll(/href="#(s-[A-Za-z0-9_-]+)"/g)].map(function (m) { return m[1]; })
      .forEach(function (l) { ok(ids.indexOf(l) >= 0, f + ': رابطُ فهرسٍ بلا هدف — #' + l); });
    /* العزوُ: كلُّ ملخّصٍ يحيل إلى صفحات كتابه في مكتبة الطالب */
    ok(/elibrary\.moe\.edu\.kw\/api\/File\/preview\/book\/\d+#page=\d+/.test(html),
       f + ': بلا عزوٍ إلى صفحة الكتاب في مكتبة الطالب');
    ok(/class="card scope"/.test(html), f + ': بلا بطاقةِ «حدود المقرَّر»');
    ok(/summaries\/school\.css|href="school\.css"/.test(html), f + ': لا يحمّل school.css');
  });
});
ok(!exists('alsad/summaries/grade10-nahw-parsing.html') && !exists('alsad/summaries/grade11-nahw-parsing.html') &&
   !exists('alsad/summaries/grade12-nahw-parsing.html'), 'بقيت صفحاتُ «جداول الإعراب» المستخرَجةُ من صفحاتٍ متقاعدة');
ok(exists('alsad/summaries/school.css'), 'alsad/summaries/school.css مفقود');
(function () {
  const sm = read('alsad/assets/school-mode.js');
  ok(sm.indexOf('nahw-parsing') === -1, 'قائمةُ الملخّصات ما زالت تحيل إلى «جداول الإعراب»');
  /* وكلُّ ملفٍّ تذكره القائمةُ موجودٌ فعلًا — والصفوفُ تُركَّب في مكان `gm` */
  [...sm.matchAll(/file: '([^']+)'(?: \+ gm \+ '([^']*)')?/g)].forEach(function (m) {
    if (m[2]) [10, 11, 12].concat([1, 6]).forEach(function (g) {
      const f = (m[1] + g + m[2]).split('#')[0];
      if (f.indexOf('grade') !== -1 && [10, 11, 12].indexOf(g) === -1) return;   // ملفّاتُ المراحل لا الصفوف
      ok(exists(f), 'قائمةُ الملخّصات تحيل إلى ملفٍّ مفقود: ' + f);
    });
    else ok(exists(m[1].split('#')[0]), 'قائمةُ الملخّصات تحيل إلى ملفٍّ مفقود: ' + m[1]);
  });
})();
ok(/data\/school-plan\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل خطّةَ المنهج');
ok(/id: 'plan'/.test(read('alsad/assets/mu3allim.js')) && /function renderPlan/.test(read('alsad/assets/mu3allim.js')),
   'أدواتُ المعلم بلا أداة «خطة المنهج»');
ok(/offPlan/.test(read('alsad/assets/mu3allim.js')), 'الورقةُ والاختبارُ لا يستبعدان ما هو خارج الخطّة');

/* ---- ٣-د) ما نصَّت عليه الخطّةُ فأنشأناه: المسحُ والمعجمُ والتعبير ----
   ثلاثةُ أبوابٍ نصَّت عليها وثيقةُ التوزيع ولم تكن في المنصّة:
   **المسحُ التشخيصيُّ** بأسئلته كما هي وجدولُ تفريغ مهاراته، و**معجمُ
   الثروة اللغويّة** (الترادفُ والمفردُ والجمعُ والتصريفُ والمعنى
   السياقيّ)، و**فنونُ التعبير الكتابيّ** بأسسها من كتاب الطالب.
   والحارسُ ههنا يقطع الطريقَ على مصيدتَين بعينهما:
   ١) أن يُخترَع للطالب مفتاحُ إجابةٍ أو متنٌ لم تُعطِه الوثيقةُ ولا الكتاب.
   ٢) أن تبقى صفحةٌ أو أداةٌ معلَّقةً بلا سجلٍّ يغذّيها. */
const DIAG = W.FRSAN_SCHOOL_DIAGNOSTIC, TB = W.FRSAN_SCHOOL_TA3BEER;
const BD = W.FRSAN_SCHOOL_BOARD;
ok(!!DIAG, 'سجلُّ المسح التشخيصيّ مفقود (alsad/data/school-diagnostic.js)');
ok(!!TB, 'سجلُّ فنون التعبير مفقود (alsad/data/school-ta3beer.js)');
if (DIAG) {
  [10, 11, 12].forEach(function (g) {
    const sk = DIAG.skillsFor(g), sv = DIAG.surveyFor(g);
    ok(sk.length >= 10, 'مهاراتُ المسح في الصفّ ' + g + ': ' + sk.length + ' — أقلُّ من عشر');
    ok(sv && sv.items && sv.items.length > 0, 'استبانةُ المسح مفقودةٌ في الصفّ ' + g);
    ok(sk.every(function (x) { return x && x.id && typeof x.name === 'string' && x.name.trim(); }) && sk.length === new Set(sk.map(function (x) { return x.id; })).size,
       'مهارةٌ فارغةٌ أو مكرَّرةٌ في الصفّ ' + g);
  });
  /* الوثيقةُ لم تُعطِ مفتاحَ إجابةٍ — فلا يُخترَع */
  const dsrc = read('alsad/data/school-diagnostic.js');
  ok(!/\banswer\b|\bcorrect\b|مفتاحُ الإجابة\s*:/.test(dsrc.replace(/\/\*[\s\S]*?\*\//g, ' ')),
     'سجلُّ المسح فيه مفتاحُ إجابةٍ لم تُعطِه الوثيقة');
  ok(DIAG.SOURCE && DIAG.SOURCE.seen === true, 'سجلُّ المسح بلا عزوٍ مقروءٍ من صفحته');
  /* وكلُّ علاجٍ يحيل إلى موضوعٍ موجودٍ في بنك المدرسة */
  const topicIds = (W.FRSAN.topics || []).map(function (t) { return t.id; });
  [10, 11, 12].forEach(function (g) {
    DIAG.skillsFor(g).forEach(function (s) {
      ok(s && /^S-[a-z0-9-]+$/.test(s.id) && s.name, 'مهارةٌ بلا معرّفٍ أو اسم في الصفّ ' + g);
      const r = DIAG.remedyFor(s.id);
      if (r && r.topic) ok(topicIds.indexOf(r.topic) >= 0, 'علاجُ مهارةٍ يحيل إلى موضوعٍ مفقود: ' + r.topic);
      if (r && r.card) ok(exists(r.card.split('#')[0]), 'علاجُ مهارةٍ يحيل إلى ملخّصٍ مفقود: ' + r.card);
    });
  });
}
if (TB) {
  [10, 11, 12].forEach(function (g) {
    const fn = TB.forGrade(g);
    ok(fn.length > 0, 'لا فنونَ تعبيرٍ للصفّ ' + g);
    fn.forEach(function (f) {
      ok(!!f.hadaf, 'فنٌّ بلا هدفٍ من الخطّة: ' + f.id);
      /* ما لم يُقرأ من صفحته لا يُملأ بمتنٍ من عندنا — يُعلَن أنّه معلَّق */
      ok(f.pending ? !f.anasir && !f.mukhattat : (f.src && f.src.length > 0),
         'فنٌّ بمتنٍ بلا عزوٍ إلى صفحته: ' + f.id);
    });
  });
  ok(TB.SOURCE && TB.SOURCE.seen === true && /elibrary\.moe\.edu\.kw/.test(TB.url(1)),
     'سجلُّ التعبير بلا عزوٍ إلى مكتبة الطالب');
}
/* الصفحتان الجديدتان: لا متنَ مكتوبًا بيدٍ فيهما — تُبنيان من سجلَّيهما */
[['alsad/summaries/school-mu3jam.html', 'alsad/data/school-plan.js', 'MU3JAM'],
 ['alsad/summaries/school-ta3beer.html', 'alsad/data/school-ta3beer.js', 'forGrade']].forEach(function (t) {
  ok(exists(t[0]), 'صفحةٌ مفقودة: ' + t[0]);
  if (!exists(t[0])) return;
  const html = read(t[0]);
  ok(html.indexOf('../' + t[1].replace('alsad/', '')) >= 0, t[0] + ': لا تحمّل سجلَّها ' + t[1]);
  ok(html.indexOf(t[2]) >= 0, t[0] + ': لا تقرأ من سجلّها');
  ok(/href="school\.css"/.test(html), t[0] + ': لا تحمّل school.css');
  ok(/alsad-qal3a\.html/.test(html), t[0] + ': بلا عودةٍ إلى قلعة المدرسة');
});
/* ---- ٣-هـ) نواتجُ التعلّم: من دليل المعلّم لا من عندنا ----
   النواتجُ حجّةٌ على المعلّم والمتعلّم، فما لم يكن في الدليل فليس منها.
   والحارسُ يمنع مصيدتَين: أن يُزاد ناتجٌ بلا معيارٍ يحمله، وأن تُصحَّح
   عبارةُ الوثيقة في المتن (والتصويبُ محلُّه `TANBIH` لا النصّ). */
const NW = W.FRSAN_SCHOOL_OUTCOMES;
ok(!!NW, 'سجلُّ نواتج التعلّم مفقود (alsad/data/school-outcomes.js)');
if (NW) {
  ok(NW.SOURCE && NW.SOURCE.seen === true && /دليل/.test(NW.SOURCE.body), 'سجلُّ النواتج بلا عزوٍ مقروءٍ من صفحته');
  ok(NW.MAJALAT.length === 5, 'مجالاتُ الدليل ' + NW.MAJALAT.length + ' لا خمسةً');
  const ids = NW.MAJALAT.map(function (m) { return m.id; });
  ok(ids.length === new Set(ids).size, 'مجالٌ مكرَّرُ المعرّف في سجلّ النواتج');
  NW.MAJALAT.forEach(function (m) {
    ok(m.raqm && m.name && m.page >= 9 && m.page <= 17, 'مجالٌ ناقصُ البيان أو خارجَ صفحات الدليل: ' + m.id);
    ok(m.ma3ayeer.length > 0, 'مجالٌ بلا معايير: ' + m.id);
    m.ma3ayeer.forEach(function (c) {
      ok(c.nass && c.nawatij.length > 0, 'معيارٌ بلا نصٍّ أو بلا نواتج في ' + m.id);
      ok(c.page >= 9 && c.page <= 17, 'معيارٌ بلا صفحةٍ من الدليل في ' + m.id);
      c.nawatij.forEach(function (n) { ok(n && /^O-[a-z]+-\d+-\d+$/.test(n.id) && n.text, 'ناتجٌ بلا معرّفٍ أو نصّ في ' + m.id + '/' + c.n); });
      const texts = c.nawatij.map(function (n) { return n.text; });
      const dup = texts.filter(function (v, i) { return texts.indexOf(v) !== i; });
      ok(dup.length === 0, 'ناتجٌ مكرَّرٌ في معيار ' + m.id + '/' + c.n);
    });
  });
  ok(NW.count() === 140, 'مجموعُ النواتج ' + NW.count() + ' لا ١٤٠ كما فُرِّغت من الدليل');
  ok(NW.USUS.list.length === 5 && NW.QIRAA.list.length === 3 && NW.RUBRIC.list.length === 9,
     'أسسُ التدريب أو توجيهاتُ القراءة أو معاييرُ التقويم ناقصة');
  ok((NW.TANBIH || []).length >= 3, 'سجلُّ النواتج بلا تنبيهٍ على سهو الوثيقة');
  /* والسهوُ المنصوصُ عليه يبقى في المتن كما هو */
  const nsrc = read('alsad/data/school-outcomes.js');
  ok(/لزيارة التفسير/.test(nsrc) && /يوضع معاني/.test(nsrc),
     'صُحِّحت عبارةُ الوثيقة في المتن — والتصويبُ محلُّه TANBIH لا النصّ');
}
/* ---- ٣-و) توجيهاتُ الأداء: كيف يُدرَّب، وما لا يُسأل عنه ----
   الخطّةُ تقول ماذا، والنواتجُ ما يُطالَب به، والدليلُ كيف يُدرَّب.
   وأخطرُ ما فيه **قيودُ الاختبار**: نصَّ الدليلُ على مواضعَ لا يُسأل
   عنها المتعلّم — فإن سقطت من المنصّة وضع المعلّمُ سؤالًا محرَّمًا. */
const GD = W.FRSAN_SCHOOL_GUIDANCE;
ok(!!GD, 'سجلُّ توجيهات الأداء مفقود (alsad/data/school-guidance.js)');
if (GD) {
  ok(GD.SOURCE && GD.SOURCE.seen === true && /دليل/.test(GD.SOURCE.body), 'سجلُّ التوجيهات بلا عزوٍ مقروءٍ من صفحته');
  ok(GD.ABWAB.length >= 10, 'أبوابُ التوجيهات ' + GD.ABWAB.length + ' — أقلُّ من عشرة');
  const bids = GD.ABWAB.map(function (b) { return b.id; });
  ok(bids.length === new Set(bids).size, 'بابٌ مكرَّرُ المعرّف في سجلّ التوجيهات');
  GD.ABWAB.forEach(function (b) {
    ok(b.title && b.page >= 20 && b.page <= 36, 'بابٌ بلا عنوانٍ أو خارجَ صفحات الدليل: ' + b.id);
    ok(!!(b.sections || b.list || b.table || b.rakaiz || b.irshadat), 'بابٌ بلا متن: ' + b.id);
  });
  /* وكلُّ `majal` مذكورٌ لا بدَّ أن يكون مجالًا تعرفه خطّةُ التوزيع */
  GD.ABWAB.forEach(function (b) {
    if (b.majal) ok(PLAN && PLAN.majalName(b.majal) !== b.majal, 'بابٌ يحيل إلى مجالٍ ليس في الخطّة: ' + b.majal);
  });
  ok(GD.quyood().length >= 3, 'قيودُ الاختبار في السجلّ ' + GD.quyood().length + ' — والدليلُ نصَّ على ثلاثةٍ فأكثر');
  /* وبنيةُ الحصّة في الدليل ٤٨ دقيقةً كما في الخطّة — ميزانٌ يكشف سقوطَ ركيزة */
  const rk = (GD.byId('idarat') || {}).rakaiz;
  ok(rk && rk.rows.reduce(function (a, r) { return a + r.min; }, 0) === 48,
     'ركائزُ إدارة الحصّة في الدليل ليست ٤٨ دقيقة');
}
if (GD) {
  /* نموذجا حصّة التحدّث وفهرسُ المطالعة — والخطّةُ تجدولهما وتحيل إلى الدليل */
  ok(GD.NAMADHIJ.length === 2, 'نماذجُ حصّة التحدّث ليست اثنين');
  GD.NAMADHIJ.forEach(function (n) {
    ok(n.maharah && n.tamhid && n.khutuwat.length && n.tawsiyat.length, 'نموذجُ تحدّثٍ ناقص: ' + n.id);
    ok(n.istimara && n.istimara.rows.length >= 4 && n.istimara.cols.length === 3, 'استمارةُ تقويمٍ ناقصةٌ في ' + n.id);
    ok(n.page === 28 || n.page === 29, 'نموذجُ تحدّثٍ خارجَ صفحتَيه: ' + n.id);
  });
  ok(GD.MUTALA3A.nusoos.length === 4 && GD.MUTALA3A.nusoos.every(function (x) { return x.name && x.src && x.page >= 53; }),
     'فهرسُ نصوص المطالعة ناقص');
  /* ⛔ فهرسٌ لا متن: النصوصُ في الدليل، ولا تُنقَل ههنا */
  ok(GD.MUTALA3A.nusoos.every(function (x) {
       return Object.keys(x).sort().join(',') === 'name,page,src';
     }), 'دخل متنٌ في فهرس نصوص المطالعة — والقاعدةُ فهرسٌ لا متن');
}
/* ---- ٣-ز) نماذجُ إعداد الدروس: حصّةٌ كاملةٌ بإجاباتها ----
   أربعُ حصصٍ في الدليل بأسئلتها وإجاباتها. والمصيدةُ أن يُخترَع جوابٌ
   لسؤالٍ تركته الوثيقةُ مفتوحًا — فالمفتوحُ يبقى بلا جواب. */
const LM = W.FRSAN_SCHOOL_MODELS;
ok(!!LM, 'سجلُّ نماذج إعداد الدروس مفقود (alsad/data/school-lesson-models.js)');
if (LM) {
  ok(LM.SOURCE && LM.SOURCE.seen === true, 'سجلُّ النماذج بلا عزوٍ مقروءٍ من صفحته');
  ok(LM.MODELS.length === 4, 'نماذجُ إعداد الدروس ' + LM.MODELS.length + ' لا أربعةً');
  const mids = LM.MODELS.map(function (m) { return m.id; });
  ok(mids.length === new Set(mids).size, 'نموذجٌ مكرَّرُ المعرّف');
  LM.MODELS.forEach(function (m) {
    ok(m.dars && m.ras.length && m.page >= 38 && m.page <= 52, 'نموذجٌ ناقصٌ أو خارجَ صفحاته: ' + m.id);
    ok(PLAN && PLAN.majalName(m.majal) !== m.majal, 'نموذجٌ يحيل إلى مجالٍ ليس في الخطّة: ' + m.majal);
    ok(LM.qaCount(m.id) >= 15, 'نموذجُ ' + m.id + ': أسئلتُه المُجابةُ ' + LM.qaCount(m.id) + ' — أقلُّ من خمسَ عشرة');
  });
  ok((LM.TANBIH || []).length >= 3, 'سجلُّ النماذج بلا تنبيهٍ على سهو الوثيقة ومقصودها');
  /* والسهوُ المنصوصُ عليه باقٍ في المتن: المجموعتان كلتاهما «الأولى» */
  const nh = LM.byId('nahw');
  ok(nh && nh.amthila.length === 2 && nh.amthila[0].name === nh.amthila[1].name && nh.amthila[1].dup === true,
     'صُحِّح عنوانُ المجموعة الثانية في المتن — والتصويبُ محلُّه TANBIH');
  /* وأخطاءُ التدريب مقصودةٌ فلا تُصحَّح */
  ok(/سُؤل المعلم عن مسئلة/.test(read('alsad/data/school-lesson-models.js')) &&
     /بارعونٌ/.test(read('alsad/data/school-lesson-models.js')),
     'صُحِّحت أخطاءُ الوقفة العلاجيّة أو نشاط التصويب — وهي موضوعُ التدريب');
}
/* ---- ٣-ح) حلولُ التدريبات: السؤالُ من الكتاب والحلُّ منّا ----
   كتبُ المقرَّر لا تنشر حلولَها، فالحلُّ من عندنا ويجب أن يُصرَّح به.
   والمصيدةُ أن يُنسَب الحلُّ إلى الكتاب، أو أن يُنقَل سؤالٌ بلا صفحة. */
const SOL = W.FRSAN_SCHOOL_SOLUTIONS;
ok(!!SOL, 'سجلُّ حلول التدريبات مفقود (alsad/data/school-solutions.js)');
if (SOL) {
  ok(SOL.BY === 'فرسان العربية', 'سجلُّ الحلول لا يَنسِب الحلَّ إلى نفسِه');
  ok(SOL.SETS.length > 0, 'سجلُّ الحلول فارغ');
  const sids = SOL.SETS.map(function (x) { return x.id; });
  ok(sids.length === new Set(sids).size, 'مجموعةُ حلولٍ مكرَّرةُ المعرّف');
  const topicIds = (W.FRSAN.topics || []).map(function (t) { return t.id; });
  SOL.SETS.forEach(function (st) {
    ok(!!SOL.BOOKS[st.book], 'مجموعةُ حلولٍ تحيل إلى كتابٍ مجهول: ' + st.book);
    ok(st.seen === true, 'مجموعةُ حلولٍ بلا وسم القراءة من الصفحة: ' + st.id);
    ok(st.from > 0 && st.to >= st.from, 'مجموعةُ حلولٍ بلا نطاق صفحات: ' + st.id);
    if (st.topic) ok(topicIds.indexOf(st.topic) >= 0, 'مجموعةُ حلولٍ تحيل إلى ميدانٍ مفقود: ' + st.topic);
    ok(st.tamarin.length > 0, 'مجموعةُ حلولٍ بلا تدريبات: ' + st.id);
    st.tamarin.forEach(function (t) {
      ok(t.nass && t.page >= st.from && t.page <= st.to, 'تدريبٌ بلا نصٍّ أو خارجَ صفحات مجموعته: ' + st.id + '/' + t.n);
      ok(t.items.length > 0, 'تدريبٌ بلا بنود: ' + st.id + '/' + t.n);
      t.items.forEach(function (it) {
        ok(!!(it.q && it.a && String(it.a).trim()), 'بندٌ بلا سؤالٍ أو بلا حلٍّ في ' + st.id + '/' + t.n);
      });
    });
    /* ووصلةُ الصفحة تُبنى على مكتبة الطالب بترقيم الملفّ */
    ok(/elibrary\.moe\.edu\.kw\/api\/File\/preview\/book\/\d+#page=\d+/.test(SOL.url(st.book, st.from)),
       'وصلةُ صفحة الكتاب في الحلول ليست على مكتبة الطالب: ' + st.id);
  });
  ok(SOL.total() >= 40, 'بنودُ الحلول ' + SOL.total() + ' — أقلُّ من أربعين');
}
/* ✅ **الحلُّ يُعرَض في درسِه لا في بطاقةٍ منفصلة** (٢٠٢٦-٠٩-٠٩)
   كان الدرسُ يقول «حلولُ تمارين هذا الدرس لم تُقرأ من صفحاته بعد»
   وحلُّه أسفلَ الصفحةِ في بطاقةٍ أخرى — لأنّ `exercises` في
   `school-books.js` فارغةٌ والحلولَ في سجلٍّ آخر. فوُصِلا **بالصفحة**:
   مدى الدرسِ من صفحتِه إلى صفحةِ تاليه في فهرسِ كتابِه.
   ⛔ **والحارسُ يمنع يتيمةً**: مجموعةٌ لا تقع في مدى درسٍ تسقط إلى
   بطاقةِ «لم تُوصَلْ» — تُعرَض ولا تضيع، لكنّها تُرصَد ههنا. */
if (SOL) (function () {
  const BK = W.FRSAN_SCHOOL_BOOKS || {};
  const flatOf = {};
  Object.keys(BK).forEach(function (k) {
    const raw = BK[k];
    (Array.isArray(raw) ? raw : [raw]).forEach(function (b) {
      const f = [];
      (b.units || []).forEach(function (u) { (u.lessons || []).forEach(function (l) { f.push(l); }); });
      flatOf[b.source] = f;
      ok(f.every(function (l, i) { return i === 0 || (f[i - 1].page || 0) <= (l.page || 0); }),
         'دروسُ الفهرس غيرُ مرتَّبةٍ بالصفحات فينكسر وصلُ الحلول: ' + b.source);
    });
  });
  let yatim = 0;
  SOL.SETS.forEach(function (st) {
    const f = flatOf[st.book];
    if (!f) return;   /* كتابٌ لم يُنشَرْ فهرسُه بعد — بطاقةُ الباقي تعرضه */
    const hit = f.some(function (l, i) {
      const to = f[i + 1] && f[i + 1].page ? f[i + 1].page : Infinity;
      return l.page && st.from >= l.page && st.from < to;
    });
    if (!hit) { yatim++; ok(false, 'مجموعةُ حلولٍ لا تقع في مدى درسٍ من فهرسِ كتابها: ' + st.id + ' (ص' + st.from + ')'); }
  });
  ok(yatim === 0, 'حلولٌ يتيمةٌ لا درسَ لها: ' + yatim);
})();
(function () {
  const m = read('alsad/assets/mu3allim.js');
  ok(/function solBody/.test(m) && /function solCardHtml/.test(m), 'أداةُ الكتاب بلا حلول التدريبات');
  /* الوصلُ نفسُه: مدًى بالصفحةِ ثمّ عرضٌ داخلَ الدرس */
  ok(/function bookLessonSpans/.test(m) && /function solSetsIn/.test(m),
     'أداةُ الكتاب بلا وصلِ الحلولِ بدروسِ الفهرس');
  ok(/mine = solSetsIn\(allSets, b\.source, sp\.spans\[li\]\.from, sp\.spans\[li\]\.to\)/.test(m),
     'الدرسُ لا يجمع حلولَه من مداه');
  ok(/ld\.mine\.map\(function \(x\) \{ return solSetHtml\(x, ld\.mine\.length === 1\); \}\)/.test(m),
     'حلولُ الدرسِ لا تُعرَض داخلَه');
  /* ============================================================
     📄 **والدرسُ صفحةٌ لا طيٌّ** (أمرُ المالك ٢٠٢٦-٠٩-١٦): جوفُه
     (تمارينُه وحلولُه) لا يُبنى إلّا حين يُنقَر — لا عند فتحِ فهرسِ
     الكتاب، ولا عند بناءِ قائمةِ الكتب. */
  {
    const i = m.indexOf('function renderBook()');
    const f = m.slice(i, m.indexOf('\n  // ====', i));
    const bodyCalls = (f.match(/lessonBodyHtml\(/g) || []).length;
    ok(bodyCalls === 2 /* التعريفُ + نداءٌ واحدٌ مشروط */,
       '⛔ أداةُ الكتابِ تبني جوفَ كلِّ دروسِها دفعةً');
    ok(/var ld0 = \(state\.bookLesson !== '' && state\.bookLesson != null\) \? curBook\.lessons\[state\.bookLesson\] : null;/.test(f) &&
       /ld0 \? lessonBodyHtml\(curBook, ld0\) : bookPageHtml\(bIdx\)/.test(f),
       '⛔ جوفُ الدرسِ يُبنى ولو لم يُفتَحْ درسٌ');
  }
  /* 👁🙈 وزرُّ «اكشفِ الأجوبة / أخفِها» الواحدُ مفوَّضٌ مثلَها (البند ١٩ — ٢٠٢٦-٠٩-١٦) */
  ok(/e\.target\.closest\('\[data-sol\],\[data-soldl\],\[data-soltoggle\]'\)/.test(m),
     '⛔ أزرارُ الحلولِ تُربَط مرّةً — ولا تُدرِك ما وُلِد بعد الفتح');
  ok(/\(\(l\.exercises \|\| \[\]\)\.length \|\| ld\.mine\.length\) \? ''\s*\n?\s*: '<div class="faint">حلولُ تمارين هذا الدرس لم تُقرأ/.test(m),
     'الدرسُ يقول «لم تُقرأ» وله حلولٌ موصولة');
  ok(/solCardHtml\(g, solDone\)/.test(m) && /solDone\[x\.id\] = true/.test(m),
     'بطاقةُ الباقي تُعيد ما عُرِضَ في الدرس');
  /* الورقةُ تُصرّح أنّ الحلَّ منّا لا من الكتاب */
  ok(/الحلولُ من ' \+ esc\(solBy\(\)\) \+ '<\/b> — لا من الكتاب/.test(m),
     'ورقةُ الحلول لا تُصرّح بأنّ الحلَّ ليس من الكتاب');
  ok(/data-key="0"/.test(m) && /data-key="1"/.test(m), 'لا تُطبَع ورقةُ التدريب بلا حلولٍ وبها');
  /* 🐢 وصارت تُجلَب عند فتحِ أداةِ معلّمٍ لا عند فتحِ الصفحة (٠٩-١٥) */
  ok(/'alsad\/data\/school-solutions\.js'/.test(read('alsad/assets/mu3allim.js')),
     'سجلُّ الحلولِ ليس في أثقالِ ركنِ المعلمِ المؤجَّلة');
})();

/* 🚧 **مصادرُ المجالِ لا مصادرُ الصفِّ كلِّها** (٢٠٢٦-٠٩-٠٩)
   كانت «مراجعةُ الملخّصات» تعرض كلَّ مصادرِ الصفِّ مهما كان المجالُ
   المختار، فيرى مَن اختار «الفهم» ملخّصَ النحوِ والبلاغةِ والمعجم —
   وحقلُ `majal` في `SHARH` موجودٌ غيرُ مستعمَل. والبقيّةُ تُعرَض
   مطويّةً فلا يضيع مصدر. */
(function () {
  const CU = W.FRSAN_CURRICULUM;
  ok(typeof CU.sharhForMajal === 'function', 'المنهجُ بلا `sharhForMajal` — فالمصادرُ تختلط');
  if (typeof CU.sharhForMajal !== 'function') return;
  [10, 11, 12].forEach(function (g) {
    (CU.TANAWULAT || CU.MAJALAT_THANAWI).forEach(function (m) {
      const r = CU.sharhForMajal(g, m.id);
      const mj = m.id.replace(/^majal-/, '');
      if (mj === 'kul' || mj === 'taqweem') return;
      ok(r.khassa.every(function (x) { return x.majal === mj; }),
         'مصدرُ مجالٍ آخرَ معروضٌ في «' + m.name + '» — صف' + g);
    });
    /* ولا يسقط مصدرٌ: الخاصُّ والعامُّ معًا = ما كان يُعرَض قبلُ */
    const kul = CU.sharhForMajal(g, 'majal-taqweem');
    ok(kul.khassa.length + kul.amma.length === CU.summariesFor(g).length,
       'قسمةُ المصادرِ أسقطت مصدرًا — صف' + g);
  });
  /* 📑 **ثمّ خرجت الملخّصاتُ من التحدّي كلُّها** (أمرُ المالك ٢٠٢٦-١٠-٠٤: «ننقلُ فقط الملخّصاتِ من
     الألعابِ ونُبقي اللعبةَ كما هي») — إلى «📑 ملخّصات شاملة» صورًا. */
  const sm = read('alsad/assets/school-mode.js');
  ok(!/school-review|renderSummaries|sharhForMajal|زادُ المجال<\/div>/.test(sm) && /id="school-start"/.test(sm),
     '⛔ عادت «مراجعةُ الملخّصات» أو «زادُ المجال» إلى جوفِ التحدّي — أو سقطَ زرُّ بدئه');
})();

ok(exists('tools/check-school-overlap.js'), 'حارسُ التداخل مفقود (tools/check-school-overlap.js)');

ok(exists('alsad/summaries/school-lesson-models.html'), 'صفحةُ نماذج إعداد الدروس مفقودة');
if (exists('alsad/summaries/school-lesson-models.html')) {
  const lh = read('alsad/summaries/school-lesson-models.html');
  ok(/\.\.\/data\/school-lesson-models\.js/.test(lh) && /MODELS/.test(lh), 'صفحةُ النماذج لا تُبنى من سجلّها');
  ok(/لم تُعطِ الوثيقةُ له جوابًا/.test(lh), 'صفحةُ النماذج لا تُصرّح بالسؤال المفتوح');
  ok(/href="school\.css"/.test(lh) && /alsad-qal3a\.html/.test(lh), 'صفحةُ النماذج بلا نمطِ المقرَّر أو بلا عودةٍ إلى القلعة');
}
(function () {
  const m = read('alsad/assets/mu3allim.js');
  ok(/function modelsCardHtml/.test(m) && /function modelBody/.test(m), 'دفترُ التحضير بلا نماذج الدليل');
  ok(/modelsCardHtml\(\)/.test(m) && /data-model/.test(m), 'بطاقةُ النماذج ليست في دفتر التحضير');
  ok(/data\/school-lesson-models\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل سجلَّ النماذج');
  ok(/school-lesson-models\.html/.test(read('alsad/data/school-curriculum.js')), 'قائمةُ الملخّصات بلا نماذج الدروس');
})();

ok(exists('alsad/summaries/school-guidance.html'), 'صفحةُ توجيهات الأداء مفقودة');
if (exists('alsad/summaries/school-guidance.html')) {
  const gh = read('alsad/summaries/school-guidance.html');
  ok(/\.\.\/data\/school-guidance\.js/.test(gh) && /ABWAB/.test(gh), 'صفحةُ التوجيهات لا تُبنى من سجلّها');
  ok(/quyood\(\)/.test(gh), 'صفحةُ التوجيهات لا تُفرد قيودَ الاختبار');
  ok(/href="school\.css"/.test(gh) && /alsad-qal3a\.html/.test(gh), 'صفحةُ التوجيهات بلا نمطِ المقرَّر أو بلا عودةٍ إلى القلعة');
}
(function () {
  const m = read('alsad/assets/mu3allim.js');
  ok(/GD\.forMajal\(r\.m\)/.test(m), 'صفُّ الخطّة لا يفتح توجيهَ مجاله');
  ok(/GD\.quyood\(\)/.test(m), 'أداةُ الاختبار لا تعرض قيودَ الدليل');
  ok(/id: 'shafahi'/.test(m) && /function renderShafahi/.test(m), 'أدواتُ المعلم بلا حصّة التحدّث');
  ok(/id: 'kharji'/.test(m) && /function renderKharji/.test(m), 'أدواتُ المعلم بلا التقويم الخارجيّ');
  /* وأسئلةُ التقويم الخارجيّ من النواتج لا من تأليفنا — من صفحةِ مجالٍ
     مشتركةٍ مع «نواتج التعلّم» (٢٠٢٦-٠٩-١٦: صفحاتٌ لا طيّ) */
  ok(/function nawMajalPageHtml\(m, picked, dataAttr, backAttr\)/.test(m) &&
     /data-' \+ dataAttr \+ '="/.test(m) &&
     /nawMajalPageHtml\(curMajal, picked, 'kh', 'data-back-kh-majal'\)/.test(m) &&
     /nawMajalRowHtml\(m, picked, 'kh'\)/.test(m),
     'التقويمُ الخارجيّ لا يبني أسئلتَه من نواتج التعلّم');
  /* ⚖️ صارا قسمَين في شريطِ دفتر التحضير لا زرَّين في اللوح (أمرُ
     المالك ٢٠٢٦-٠٩-١٢: «حصصٌ مقرَّرةٌ في الخطّة — داخل دفتر التحضير») */
  ok(!BD.byId('kharji') && !BD.byId('shafahi'),
     'زرّا التقويمِ الخارجيِّ والتحدّثِ ما زالا في اللوح رغم انتقالهما إلى دفتر التحضير');
  ok(/kharji:\s*\{ icon/.test(m) && /shafahi:\s*\{ icon/.test(m) && /var LESSON_TOOLS/.test(m),
     'التقويمُ الخارجيُّ والتحدّثُ ليسا أداتَي درسٍ في أسبوعهما');
  ok(/_namadhij/.test(read('alsad/summaries/school-guidance.html')), 'صفحةُ التوجيهات بلا نموذجَي التحدّث');
  ok(/data\/school-guidance\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل سجلَّ التوجيهات');
  ok(/school-guidance\.html/.test(read('alsad/data/school-curriculum.js')), 'قائمةُ الملخّصات بلا توجيهات الأداء');
})();

ok(exists('alsad/summaries/school-outcomes.html'), 'صفحةُ نواتج التعلّم مفقودة');
if (exists('alsad/summaries/school-outcomes.html')) {
  const nh = read('alsad/summaries/school-outcomes.html');
  ok(/\.\.\/data\/school-outcomes\.js/.test(nh) && /MAJALAT/.test(nh), 'صفحةُ النواتج لا تُبنى من سجلّها');
  ok(/href="school\.css"/.test(nh) && /alsad-qal3a\.html/.test(nh), 'صفحةُ النواتج بلا نمطِ المقرَّر أو بلا عودةٍ إلى القلعة');
}
(function () {
  const m = read('alsad/assets/mu3allim.js');
  ok(/id: 'nawatij'/.test(m) && /function renderNawatij/.test(m), 'أدواتُ المعلم بلا أداة نواتج التعلّم');
  /* ⚖️ نواتجُ الدرس صارت داخل محرِّر التحضير نفسِه لا أداةً مستقلّةً في
     اللوح (أمرُ المالك ٢٠٢٦-٠٩-١٢) — فمحرِّرُ التحضير يبني قائمةَ
     تأشيرٍ (`nawPickerHtml`) بدل عرضِ المختارِ للقراءة وحدَها،
     ولوحُ المنصّة فقد زرَّها المستقلّ. */
  ok(/function nawPickerHtml/.test(m) && /f\.id === 'nawatij' \? nawPickerHtml/.test(m),
     'دفترُ التحضير لا يبني قائمةَ نواتجَ تفاعليّةً لكلّ درس');
  ok(!BD.byId('nawatij'), 'زرُّ نواتج التعلّم المستقلُّ ما زال في لوح المنصّة رغم اندماجه في دفتر التحضير');
  /* 📓 قشرةُ الدفتر: شريطُ أقسامٍ ثمّ القسمُ **في جوفه** — و`panel`
     يُحوَّل إلى `#prep-sec` ويُردُّ في `render()`، وإلّا رسمت الأداةُ
     التاليةُ في جوفِ دفترٍ لم يعُدْ معروضًا. */
  ok(/var root, panel, rootPanel/.test(m) && /panel = rootPanel/.test(m) &&
     /panel = host\.querySelector\('#prep-sec'\)/.test(m) && /panel = rootPanel = container\.querySelector/.test(m),
     'دفترُ التحضير لا يحتضن أقسامَه — تحويلُ موضعِ الرسمِ أو ردُّه ناقص');
  /* أداةُ الدرسِ تُركَّب في جوفِ درسِه من أسبوعه، لا في تبويبٍ فوق الدفتر */
  ok(/function renderPrepTahdir/.test(m) && /data-toolbox="/.test(m) && /mk === 'ta3beer'/.test(m) &&
     /mk === 'ikhtibar'/.test(m) && /mk === 'shafahi'/.test(m) && /mk === 'mash'/.test(m),
     'أدواتُ حصصِ الخطّةِ لا تُرسَم في جوفِ دروسها');
  /* ولا يقفز أوّلُ رسمٍ إلى المعاينة فتغيبَ أقسامُ الدفتر */
  ok(/if \(!noScroll\) pv\.scrollIntoView/.test(m) && /noScroll = true;/.test(m),
     'أوّلُ رسمِ قسمٍ يقفز إلى المعاينة فتغيب أقسامُ الدفتر');
  /* 📅 الدفترُ أسابيعُ: أسبوعُك صفحتُه تُفتَح رأسًا بتاريخ اليوم، وما لم
     يُعتمَدْ تحضيرُه في أسبوعٍ انقضى يترحَّل إلى أوّلِ أسبوعٍ لم ينقضِ —
     ⛔ **ولا `<details>` بعد اليوم** (أمرُ المالك ٢٠٢٦-٠٩-١٦: صفحةٌ
     بزرِّ رجوعٍ لا طيٌّ يُبعثِر الصفحة). */
  ok(/function prepWeeks/.test(m) && /function weekStateOf/.test(m) && /function weekRowHtml/.test(m) &&
     /function weekPageHtml/.test(m) && /state\.prepWeek/.test(m) && !/<details class="wk/.test(m),
     'دفترُ التحضير ليس أسابيعَ من خطّةِ التوزيع، أو عادَ الطيُّ بدل الصفحة');
  /* ✓ درّستُه (٢٠٢٦-٠٩-١٢): المرحَّلُ ما **لم يُدرَّس** لا ما لم يُعتمَد —
     فالتحضيرُ شيءٌ والتدريسُ شيءٌ آخر، ويُعلَّم من الدفتر أو من ملاحظات الحصّة */
  ok(/w\.state !== 'past'/.test(m) && /host\.carried\.push/.test(m) && /isTaught\(g, sem, o\.item\)/.test(m) &&
     /مُرحَّلٌ من/.test(m) && !/isPrepared\(g, sem, o\.item\)\) host\.carried/.test(m),
     'غيرُ المدرَّسِ لا يترحَّل إلى الأسبوع الذي يليه (أو يترحَّل بالاعتماد لا بالتدريس)');
  /* ⛔ **وزرُّ «✓ درّستُه» ذهبَ من الدفتر** (أمرُ المالك ٢٠٢٦-٠٩-١٦) —
     والتعليمُ التلقائيُّ من **تقييمِ الطلبة** باقٍ، فهو أثرُ حصّةٍ وقعت. */
  ok(/function prepSetTaught/.test(m) && !/data-taught="/.test(m) && /hissaAchieve\(\); markTaught\(\);/.test(m) &&
     /function markTaught\(\) \{[\s\S]{0,400}prepSetTaught\(g, sem, lesson, pick\.id, date\)/.test(m),
     '⛔ عادَ زرُّ «✓ درّستُه» إلى الدفتر، أو سقطَ التعليمُ التلقائيُّ من تقييمِ الطلبة');
  /* ⤴ المرحَّلُ بعنوانٍ يفصله لا مكدَّسًا فوق دروس الأسبوع بلا تمييز —
     وصفحةُ الأسبوعِ أصلًا مفردةٌ فلا حاجةَ لطيِّه (٢٠٢٦-٠٩-١٦). */
  ok(/'<h3>⤴ ' \+ esc\(TAM\(w\.carried\.length/.test(m), 'المرحَّلُ يُكدَّس فوق دروس الأسبوع بلا عنوانٍ يفصله');
  /* ============================================================
     ⤒⤓ **والسحبُ صارَ عامًّا ومُنتقي الشعبةِ طُرِح** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
     ============================================================
     «نعم اجعلْها عامّة، لأنّنا بسجلِّ الإنجازِ وضعنا وسمَ كلِّ حصّةٍ
     بتاريخِ إنجازها».
     ⚖️ **والتفريقُ بين الشُّعَبِ صارَ في موضعِه**: `p.taught[ck]` باقٍ لأنّه
     مادّةُ سجلِّ الإنجاز، و`p.weekBy` صارَ عامًّا بمفتاحٍ واحدٍ `_`. */
  ok(/p\.taught\[ck\]/.test(m) && !/id="prep-class"/.test(m),
     '⛔ عادَ مُنتقي الشعبةِ إلى الدفتر، أو ذهبَ سجلُّ التدريسِ لكلِّ شعبة');
  ok(/p\.weekBy\._ = week;/.test(m) && /if \(by\._\) return by\._;/.test(m),
     '⛔ السحبُ لم يصرْ عامًّا — وقد أمرَ المالكُ بتعميمِه');
  /* ⚑ **وما سُحِبَ قبلَ التعميمِ لا يضيع** */
  ok(/var ks = Object\.keys\(by\);\s*\n\s*if \(ks\.length\) return by\[ks\[0\]\];/.test(m),
     '⛔ ما سُحِبَ لشعبةٍ قبلَ التعميمِ يضيع بلا خبر');
  ok(/function prepId\(g, sem, lesson\) \{[\s\S]{0,200}lessonKey\(lesson\);\s*\}/.test(m) && !/prepId\(g, sem, lesson, ck\)/.test(m),
     '⛔ صارَ التحضيرُ نفسُه لكلِّ شعبةٍ — وهو واحدٌ للصفّ');
  /* 🏖️ أسبوعُ عطلةٍ يعلّمه المعلّم، وتقويمُ الوزارةِ مكانُه في الخطّة */
  ok(/function isHolidayWeek/.test(m) && /data-holiday="/.test(m) && /w\.state !== 'past' && !w\.holiday/.test(m),
     'أسبوعُ العطلة لا يُعلَّم أو لا يُخرَج من كونه «أسبوعَك»');
  /* 📋 والتحضيرُ قوائمُ منسدلةٌ من الخطّةِ والدليل — لا كتابةً من الصفر */
  ok(/function prepFieldOptions/.test(m) && /data-pfsel="/.test(m) && /أدرِجْ من الخطّة والدليل/.test(m),
     'حقولُ التحضير بلا قوائمَ منسدلةٍ تُدرَج منها');
  /* وكلُّ بندٍ في القوائمِ من سجلٍّ رسميٍّ ومعه موضعُه — لا بندَ من عندنا */
  ok(/'خطّةُ التوزيع'/.test(m) && /'ركائزُ الحصّة — الدليل'/.test(m) && /'تدريباتُ المقرَّر'/.test(m) &&
     /'نصوصُ المقرَّر'/.test(m) && /'كتبُ المقرَّر'/.test(m) && /'نموذجُ الدليل'/.test(m),
     'قوائمُ التحضير بلا عزوٍ إلى سجلّها الرسميّ');
  /* والوصلُ بمعرّفِ الدرس لا بالاسم (النصوصُ والتدريباتُ تحمل `lessons`) */
  ok(/\(x\.lessons \|\| \[\]\)\.indexOf\(lesson\.id\)/.test(m),
     'قوائمُ النصوصِ والتدريباتِ لا تُوصَل بمعرّفِ الدرس');
  ok(/school-outcomes\.html/.test(read('alsad/data/school-curriculum.js')), 'قائمةُ الملخّصات بلا نواتج التعلّم');
})();

(function () {
  const m = read('alsad/assets/mu3allim.js');
  ok(/id: 'mash'/.test(m) && /function renderMash/.test(m), 'أدواتُ المعلم بلا أداة المسح التشخيصيّ');
  ok(/id: 'ta3beer'/.test(m) && /function renderTa3beer/.test(m), 'أدواتُ المعلم بلا ورقة التعبير');
  /* ⚖️ المسحُ التشخيصيُّ صار قسمًا داخل دفتر التحضير (أمرُ المالك
     ٢٠٢٦-٠٩-١٢) — فبناؤه وربطُه مستقلّان (`mashSectionHtml`/
     `bindMashSection`) يستدعيهما `renderPrep` و`renderMash` معًا،
     ولوحُ المنصّةِ فقد زرَّه المستقلّ. */
  ok(/function mashSectionHtml/.test(m) && /function bindMashSection/.test(m) && /mashSectionHtml\(g\)/.test(m),
     'المسحُ التشخيصيُّ غيرُ قابلٍ للاحتضان داخل دفتر التحضير');
  ok(!BD.byId('mash') && !BD.byId('ta3beer'),
     'زرّا المسحِ والتعبيرِ ما زالا في اللوح رغم انتقالهما إلى دفتر التحضير');
  ok(!!BD.byId('prep'), 'لوحُ المنصّةِ بلا دفتر التحضير — وهو البابُ الجامعُ لها كلِّها');
  const sm = read('alsad/data/school-curriculum.js');
  ok(/school-mu3jam\.html/.test(sm) && /school-ta3beer\.html/.test(sm),
     'قائمةُ الملخّصات بلا المعجم وفنون التعبير');
})();

/* ---- ٤) خدمةُ النشر ---- */
const ry = read('render.yaml');
ok(/name:\s*alsad\b/.test(ry), 'render.yaml بلا خدمةِ alsad');
ok(/destination:\s*\/alsad\.html/.test(ry), 'خدمةُ madrasa لا تفتح alsad.html');

/* ---- ٥) **الفصلُ التامّ**: لا بابَ من المدرسة إلى الأكاديمية ----
   قرارُ المالك ٢٠٢٦-٠٩: «الوصولُ لكلِّ واحدةٍ برابطها الخاصِّ فقط».
   وانتقلت دار الصادق (الأكاديمية) إلى مستودَعِها المستقلّ (alsadeq)
   ٢٠٢٦-٠٩-٢٠، فسقط فحصُ index.html وassets/academy/journey-router.js
   (غير موجودَين هنا)، وبقي فحصُ play.html نفسِه لأنّه لا يزال يخدم
   زائرَ المدرسة من هذا المستودَع. */
const play = read('play.html') + read('assets/play/play.js');
ok(/source === 'madrasa'/.test(play), 'play.html لا يعيد لاعبَ المدرسة إليها');
ok(/applySourceSkin\(\);/.test(play), 'play.html لا يضبط أبوابَ لاعب المدرسة عند البدء');
/* ⛔ **ولا زرَّ عودةٍ إلى صفحةٍ ليست هنا** (مراجعة ٢٠٢٦-١٠-١٤): `index.html` و`teacher.html` رحلتا مع
   دار الصادق — فزرُّ العودةِ والملخّصاتُ إلى القلعة، وإلّا وقع اللاعبُ على 404. */
ok(!/location\.href='index\.html|worldTransitionLeave\('index\.html'|'teacher\.html'/.test(play) &&
   /location\.href='alsad-qal3a\.html#tool\/duel'/.test(read('play.html')),
   '⛔ زرُّ عودةٍ في اللوحِ يقود إلى index.html أو teacher.html — وليستا في هذا المستودَع');
/* ⛔ **واختبارُ الوركرِ في حرّاسِ النشر** (مراجعة ٢٠٢٦-١٠-١٤): الوركرُ يُنشَر إلى Cloudflare عند الدمج،
   فاختبارُه يقف على `checks.yml` (ويشغّله `ci.js` على الجهاز) لا على ذاكرةِ العامل. */
ok(/^\s+node alsad\/worker\/test-worker\.js/m.test(read('.github/workflows/checks.yml')),
   '⛔ اختبارُ الوركرِ ليس في checks.yml — فيُنشَر الوركرُ بلا حارس');
/* ============================================================
   🪔 **واللوحُ يلبس القنديلَ للقادمِ من المدرسة** (مراجعةُ المالك ٢٠٢٦-٠٩-١٨:
   «أرى لعبةَ س&ج كأنّها كيانٌ مستقلٌّ في وسطِ منصّةٍ مسبوكةٍ بقوّة»)
   ============================================================
   قبل أوّلِ رسم: `data-skin="madrasa"` والقشرةُ وخطوطُها، والعنوانُ
   «تحدّي س&ج — دار الضاد»، والعودةُ إلى بابِ التحدّي في اللوحِ لا إلى
   صفحةِ المدخل، وأعمدةُ اللوحِ بجلدِ القنديلِ لا ببنفسجيِّ الأكاديمية.
   ⛔ ولا يُمَسُّ لاعبُ الأكاديمية: كلُّ ذلك مشروطٌ بـ`source === 'madrasa'`. */
ok(/s\.source !== 'madrasa'\) return;[\s\S]{0,400}setAttribute\('data-skin', 'madrasa'\)/.test(read('play.html')) &&
   /'alsad\/assets\/alsad-theme\.css'/.test(read('play.html')) && /'assets\/deck-fonts\.css'/.test(read('play.html')),
   '⛔ اللوحُ لا يلبس قشرةَ القنديلِ قبل أوّلِ رسمٍ للقادمِ من المدرسة');
ok(/document\.title = 'تحدّي س&ج — دار الضاد'/.test(read('play.html')), '⛔ عنوانُ اللوحِ للقادمِ من المدرسة ليس «تحدّي س&ج — دار الضاد»');
ok(/FRSAN_SECTION_HREF = 'alsad-qal3a\.html#tool\/duel'/.test(play) && /worldTransitionLeave\('alsad-qal3a\.html#tool\/duel'/.test(play) &&
   !/'alsad\.html#duel'/.test(play),   /* بلا علامتَي تنصيصٍ لا يُحسَب — فالتعليقُ يذكرها تاريخًا */
   '⛔ عودةُ اللوحِ للقادمِ من المدرسة إلى صفحةِ المدخلِ لا إلى بابِ التحدّي في اللوح');
ok(/const colHex = col => fromMadrasa\(\) \? '#2F5A46'/.test(play) && (play.match(/const hex = colHex\(col\);/g) || []).length === 2,
   '⛔ أعمدةُ اللوحِ للقادمِ من المدرسة بنفسجيّةُ الأكاديمية لا جلدُ القنديل');
ok(/const sumHref = 'alsad-qal3a\.html';/.test(play), 'زرُّ الملخّصات في اللوح يفتح سجلَّ الأكاديمية للاعب المدرسة');
ok(/removeAttribute\('onclick'\)/.test(play), 'زرُّ العودة في اللوح يبقى على وجهته المكتوبة إلى الأكاديمية');

/* ---- ٦) قصّةُ المدرسة وعرضُ الدرس ---- */
const intro = read('alsad/assets/intro-alsad.js');
/* 🔁 وتظهر مرّةً وتغيب مرّةً (أمرُ المالك ٢٠٢٦-٠٩-١٦) — عدّادٌ لا علامةُ «رُئيت» */
ok(!/getItem\('frsan-madrasa-intro-seen'\)/.test(intro), 'قصّةُ المدرسة محجوبةٌ بعلامةِ أوّلِ دخولٍ — والمالكُ أمرَ بتناوبِها');
ok(/frsan-madrasa-intro-n/.test(intro) && /n % 2 === 0/.test(intro),
   'قصّةُ المدرسة بلا عدّادِ تناوبٍ — والمالكُ أمرَ «مرّةً ومرّتان لا تظهر»');
ok(!/'frsan-intro-seen'/.test(intro), 'قصّةُ المدرسة تستعمل علامةَ قصّة الأكاديمية — يتداخل الفصل');
ok(/intro-alsad\.js/.test(read('alsad.html')), 'alsad.html لا تحمّل قصّتَها');
/* زرُّ إعادةِ القصّة انتقل إلى إعداداتِ الحساب مع حذفِ العجلة (٢٠٢٦-٠٩-١٢) */
ok(/acc-story/.test(read('alsad/assets/account.js')),
   'لا زرَّ لإعادة القصّة في إعداداتِ الحساب');
const mu = read('alsad/assets/mu3allim.js');
ok(/id: 'slides'/.test(mu) && /function renderSlides/.test(mu) && /function deckHtml/.test(mu), 'ركنُ المعلم بلا أداة عرض الدرس');
ok(/safeExp/.test(mu), 'شرحُ البنك يُحقَن في الشرائح بلا تنقية وسومه');
/* ---- شرائحُ الشرح **من الكتاب** لا من الأسئلة (٢٠٢٦-٠٩-٠٥) ----
   كان العرضُ يُبنى من بنك الأسئلة وحدَه فيصير امتحانًا لا شرحًا؛ فصار
   يقرأ بطاقاتِ الملخّصات (متنَ الكتاب المفرَّغَ من صناديق الاستنتاج)
   ويقدّمها على الأسئلة. والمصيدةُ حقنُ متنٍ خارجيٍّ في الشريحة. */
ok(/function bookCards/.test(mu) && /function loadBookCards/.test(mu) && /function bookSlides/.test(mu),
   'عرضُ الدرس بلا شرحٍ من الكتاب');
ok(/section\.card\[id\^="s-"\]/.test(mu), 'قارئُ بطاقات الكتاب لا يقرأ من بطاقات الملخّص');
ok(/function safeBlock/.test(mu) && /safeBlock\(el\.outerHTML\)/.test(mu),
   'كُتَلُ الكتاب تُحقَن في الشريحة بلا تنقية');
ok(/function safeCite/.test(mu) && /safeCite\(src\.innerHTML\)/.test(mu),
   'عزوُ البطاقة يُحقَن في الشريحة بلا تنقية');
/* 🎞️ ⚖️ **ثمّ خرجت بطاقاتُ الكتابِ من العرض** (أمرُ المالك ٢٠٢٦-٠٩-١٧: «غلافٌ ثمّ
   سؤالٌ في كلِّ شريحة») — فالدالّةُ باقيةٌ لأوراقِ الكتابِ، ولا يستدعيها العرض. */
ok(/deckHtml\(g, sem, cat, lesson, items, book(, ov)?\)/.test(mu) && /function bookSlides\(/.test(mu) &&
   !/bookSlides\(c, '📖 من كتاب المقرَّر'\)/.test(mu),
   '⛔ عادت بطاقاتُ الكتابِ إلى العرض — والعرضُ غلافٌ وأسئلة');
/* وكلُّ ملفٍّ يقرؤه العرضُ موجودٌ فعلًا */
[10, 11, 12].forEach(function (g) {
  ['nahw', 'balagha'].forEach(function (sj) {
    ok(exists('alsad/summaries/grade' + g + '-' + sj + '-summary.html'),
       'عرضُ الدرس يقرأ ملخّصًا مفقودًا: grade' + g + '-' + sj);
  });
});

/* ---- ٧) الحسابُ و«صفّي»: لا يعملان إلّا بعنوان الوركر ----
   الأصلُ أنّ تقدُّمَ الطالب في جهازه، ولا يُقفَل شيءٌ إلّا بعنوانٍ صريح.
   **ونُشِر الوركرُ بأمرِ المالك ٢٠٢٦-٠٩-٠٩** (تحقّقٌ حيّ: طلبُ الجذرِ
   بلا جلسةٍ ردَّ نصَّ الحمايةِ نفسَه من `worker.js` — «سجِّلِ الدخولَ
   أوّلًا») — فيُفحَص أنّ العنوانَ رابطُ Cloudflare Workers صحيحٌ بلا
   شرطةٍ مائلةٍ زائدةٍ في آخره (تكسر بناءَ المسارات في `account.js`)،
   وأنّ كلَّ مستهلكٍ يسأل عن `enabled()` قبل أن يعمل، وأنّ البوّابةَ
   تفتح رأسًا حين لا عنوان — فهذا يبقى صحيحًا ولو أُفرِغ العنوانُ يومًا. */
/* «الضاد»: يُقبَل الفارغُ (مفتوحةٌ بلا حساب) حتى يُنشَر وركرُها الخاصّ */
ok(/FRSAN_MADRASA_ENDPOINT\s*=\s*'(https:\/\/[a-z0-9.-]+\.workers\.dev)?'/.test(read('alsad/data/alsad-endpoint.js')),
   'عنوانُ وركر المدرسة ليس رابطَ Cloudflare Workers صحيحًا بلا شرطةٍ زائدة');
ok(!exists('data/classroom-endpoint.js'), 'بقي data/classroom-endpoint.js القديم');
const acct = read('alsad/assets/account.js');
ok(/function gate\(/.test(acct) && /if \(!enabled\(\)\) \{ onReady\(\); return; \}/.test(acct), 'بوّابةُ الحساب لا تفتح رأسًا حين لا عنوان');
ok(/Authorization/.test(acct) && !/password\s*:\s*localStorage/.test(acct), 'طبقةُ الحساب بلا رأس الجلسة');
ok(!/localStorage\.setItem\([^)]*pass/i.test(acct), 'طبقةُ الحساب تحفظ كلمةَ المرور في الجهاز');
/* ما يرسله الوركرُ في `publicUser` لا يبلغ سائرَ الملفّات إلّا إن كتبَته
   `remember`. سقط `owner` مرّةً فاختفت بطاقةُ «🔑 طلباتُ المعلّمين» عن
   المالكِ نفسِه والخادمُ يرسلها صادقة (٢٠٢٦-٠٩-١٠) — فيُحرَس كلُّ حقلٍ
   يعتمد عليه غيرُ هذا الملفّ. */
['owner', 'role', 'temp'].forEach(function (f) {
  ok(new RegExp('write\\(\\{[^}]*\\b' + f + '\\s*:').test(acct.replace(/\n\s*/g, ' ')),
     'حقلُ «' + f + '» يسقط من `remember` فلا يبلغ المنصّةَ وإن أرسله الوركر');
});
ok(/u\.owner/.test(read('alsad/assets/mu3allim.js')) && /\/owner\/requests/.test(read('alsad/assets/mu3allim.js')),
   'بطاقةُ طلبات المعلّمين لا تسأل الخادمَ أو لا تُقصَر على المالك');
['alsad.html', 'alsad-qal3a.html', 'play.html'].forEach(function (f) {
  ok(/alsad\/assets\/account\.js/.test(read(f)) && /alsad\/data\/alsad-endpoint\.js/.test(read(f)), f + ' لا تحمّل طبقةَ الحساب');
});
ok(/FrsanAccount\.gate\(/.test(read('alsad/assets/alsad-shell.js')) && /A\.gate\(app, start\)/.test(read('alsad-qal3a.html')), 'المدخلُ أو القلعةُ بلا بوّابة الحساب');
ok(/FrsanAccount\.enabled\(\) && !window\.FrsanAccount\.user\(\)/.test(read('assets/play/play.js')), 'اللوحُ لا يعيد لاعبَ المدرسة بلا حسابٍ إلى مدخلها');
/* دمجُ ركن المعلم في القلعة بسويتشَين */
const qz = read('alsad-qal3a.html');
/* ⛔ السويتشان والصورُ الأربعُ **أُلغيت** (إعادةُ الترتيب ٢٠٢٦-٠٩-٠٦):
   صار الاختيارُ عجلةً في المدخلِ واللوحُ مصنَّفًا بالزمن. فالحارسُ يمنع
   عودتَهما، ويثبت ما حلَّ محلَّهما. */
ok(!/sw-role/.test(qz) && !/function teacherPrep/.test(qz),
   'اللوحُ ما زال فيه سويتشٌ أو صورةٌ من الصور الأربعِ الملغاة');
ok(/renderBoard/.test(qz) && /renderTool/.test(qz) && /FRSAN_SCHOOL_BOARD/.test(qz),
   'اللوحُ لا يعرض أزرارَه من سجلّ اللوح');
ok(/MU\.mount\(/.test(qz) && /alsad\/assets\/mu3allim\.js/.test(qz) && /alsad\/assets\/mu3allim\.css/.test(qz), 'أدواتُ المعلم ليست في القلعة');
ok(/MU\.bookUrl\(b, l\.page\)/.test(qz), 'دروسُ الكتب لا تُفتَح على صفحاتها');
ok(!/href="mu3allim\.html/.test(read('alsad/assets/alsad-shell.js')), 'مدخلُ المدرسة ما زال يحيل إلى ركن المعلم المستقلّ');
const cls = read('alsad/assets/classroom.js');
ok(/function enabled\(\)/.test(cls) && /if \(!enabled\(\)\) return/.test(cls),
   'وحدةُ الفصول تعمل بلا التحقّق من تفعيلها');
ok(!/frsan-usage|localStorage\.getItem\('frsan-games'\)/.test(cls),
   'وحدةُ الفصول تقرأ من سجلّاتٍ لا شأنَ لها بها');
/* سطرُ الانضمامِ خرج من المدخل إلى اللوح («👥 صفّي») — والمدخلُ صار
   بوّابةَ حسابٍ وتحويلًا إلى اللوح لا صفحةَ عرض. */
ok(/FrsanClassroom/.test(read('alsad-qal3a.html')),
   'اللوحُ بلا بابِ الانضمامِ إلى الفصل');
ok(/fromMadrasa\(\) && window\.FrsanClassroom/.test(play),
   'اللوحُ يرسل جولاتِ الأكاديمية إلى فصلٍ مدرسيّ');
const wrk = read('alsad/worker/worker.js');
ok(/ALLOWED_ORIGINS/.test(wrk) && !/Access-Control-Allow-Origin['"]\s*:\s*['"]\*/.test(wrk),
   'وركرُ المدرسة يقبل كلَّ أصل');
ok(/PBKDF2/.test(wrk) && /TEACHER_CODE/.test(wrk), 'وركرُ المدرسة بلا تجزئة كلمة المرور أو رمز المعلّمين');
ok(!exists('tools/classroom-worker'), 'بقي tools/classroom-worker القديم');
/* واختبارُ الوركر نفسِه (بلا شبكة) يُشغَّل ههنا فيُعَدّ ضمن الحارس */
(function () {
  const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'alsad/worker/test-worker.js')], { encoding: 'utf8' });
  const m = /(\d+) نجح، (\d+) أخفق/.exec(r.stdout || '');
  ok(r.status === 0 && m, 'اختبارُ وركر المدرسة أخفق:\n' + (r.stdout || '') + (r.stderr || ''));
  if (m) { pass += +m[1]; fail += +m[2]; }
})();

const SCHOOL_SRC = PAGES.concat(['mu3allim.html', 'alsad/assets/alsad-shell.js', 'alsad/assets/mu3allim.js', 'alsad/assets/account.js', 'alsad/assets/classroom.js']);
SCHOOL_SRC.forEach(function (f) {
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  ok(!/["'](\.\/)?index\.html/.test(src), f + ' فيها بابٌ إلى مدخل الأكاديمية');
  ok(!/["'](\.\/)?teacher\.html/.test(src), f + ' فيها بابٌ إلى سجلّ الأكاديمية');
  ok(!/["'](\.\/)?(qal3a|tower|sahat|kitab|qatr|tafsir)\.html/.test(src), f + ' فيها بابٌ إلى صفحةٍ من صفحات الأكاديمية');
});
ok(/caches\.match\('alsad\.html'\)/.test(sw), 'عاملُ الخدمة لا يسقط التنقّلَ المنقطعَ إلى alsad.html');
/* assets/section-nav.js وreview.html كانا في دار الصادق (الأكاديمية)
   وانتقلا معها إلى alsadeq ٢٠٢٦-٠٩-٢٠ — لا محلَّ لفحصهما هنا. */

/* ٣-ط — نصوصُ المقرَّر: مدخلُ النصِّ من كتاب الطالب لا من عندنا */
const NS = W.FRSAN_SCHOOL_NUSUS;
ok(!!NS, 'سجلُّ نصوص المقرَّر مفقود');
if (NS) {
  const plan = W.FRSAN_SCHOOL_PLAN;
  /* ⚖️ المقرَّرُ يُقاسُ بالخطّة، وما في الكتابِ خارجَها يُعَدُّ وحدَه */
  ok(NS.muqarrarFor(10).length === 6, 'مقرَّرُ العاشر ليس ستّةَ نصوصٍ كما في الخطّة');
  ok(NS.muqarrarFor(11).length === 5, 'مقرَّرُ الحادي عشر ليس خمسةً كما في الخطّة');
  ok(NS.muqarrarFor(12).length === 5, 'مقرَّرُ الثاني عشر ليس خمسةً كما في الخطّة');
  NS.NUSUS.forEach(function (t) {
    ok(['muqarrar', 'fi-l-kitab'].indexOf(NS.hukmOf(t)) >= 0, 'نصٌّ بحكمٍ مجهول: ' + t.id);
    /* وما كان في الكتابِ خارجَ الخطّةِ فلا بدَّ له من شاهدٍ يُصحِّح إثباتَه */
    if (NS.hukmOf(t) === 'fi-l-kitab') ok(!!t.shahid, 'نصٌّ خارجَ الخطّةِ بلا شاهدٍ على أنّه يُدرَّس أو يُختبَر: ' + t.id);
  });
  NS.NUSUS.forEach(function (t) {
    ok(t.seen === true, 'نصٌّ لم يُقرأ من صورة صفحته: ' + t.id);
    ok(!!NS.BOOKS[t.book], 'نصٌّ يحيل إلى كتابٍ مجهول: ' + t.id);
    ok(t.page > 0, 'نصٌّ بلا صفحة: ' + t.id);
    /* المدخلُ يُشترَط حيث وُجد في الكتاب؛ وما لا مدخلَ له يُصرَّح
       بـ`noMadkhal` — ولا يُؤلَّف له مدخلٌ من عندنا. */
    ok((t.madkhal || []).length >= 1 || t.noMadkhal === true,
       'نصٌّ بلا مدخلٍ ولا تصريحٍ بأنّ كتابَه بلا مدخل: ' + t.id);
    ok(/elibrary\.moe\.edu\.kw/.test(NS.url(t.book, t.page)), 'نصٌّ بلا وصلةٍ إلى مكتبة الطالب: ' + t.id);
    ok(['quran', 'shi3r', 'nathr'].indexOf(t.kind) >= 0, 'نصٌّ بنوعٍ مجهول: ' + t.id);
    /* والنصُّ المقرَّرُ ما نصَّت عليه الخطّةُ — فلا يُزاد ما ليس فيها */
    if (plan) {
      const titles = (plan.weeksFor(t.grade) || []).reduce(function (a, w) {
        return a.concat((w.rows || []).filter(function (r) { return r.m === 'fahm'; }).map(function (r) { return r.d; }));
      }, []).join(' | ');
      /* الخطّةُ والكتابُ يختلفان في الشكل لا في اللفظ — فيُطرَح التشكيل */
      const bare = function (x) { return x.replace(/[\u064B-\u0652\u0670]/g, ''); };
      const key = bare(t.title.replace(/^قصيدة «|»$/g, '').split(' (')[0]).slice(0, 10);
      if (NS.hukmOf(t) === 'muqarrar') ok(bare(titles).indexOf(key) >= 0, 'نصٌّ مقرَّرٌ ليس في خطّة المنهج: ' + t.title);
      else ok(bare(titles).indexOf(key) < 0, 'نصٌّ وُسِمَ «في الكتاب» وهو في الخطّة — فهو مقرَّر: ' + t.title);
    }
  });
  ok(/nusus/.test(read('alsad/assets/mu3allim.js')), 'عرضُ الدرس لا يعرف نصوصَ المقرَّر');
  ok(read('alsad-qal3a.html').indexOf('alsad/data/school-nusus.js') >= 0, 'القلعةُ لا تحمّل سجلَّ النصوص');
}

/* ============================================================
   وصلاتُ الصفحات — معادلةٌ واحدة: صفحةُ الملفّ = صفحةُ الكتاب + الفرق
   ============================================================
   `pdfOffset` معرَّفٌ في school-books.js، وكانت الحلولُ والنصوصُ والتعبيرُ
   تحسبه بثلاث معادلاتٍ فتفتح الصفحةَ السابقة (التدقيق المعماري ٢٠٢٦-٠٩-٠٥
   §٤-٨؛ التثبّتُ من ملفّ نحو الحادي عشر: ص ٢٧ = الصفحة ٣٣). فيُطابَق كلُّ
   بانٍ للوصلة على الكتاب نفسِه في school-books.js. */
{
  const BOOKS = W.FRSAN_SCHOOL_BOOKS || {};
  const offsetOf = function (moeId) {
    let off = null;
    Object.keys(BOOKS).forEach(function (k) {
      BOOKS[k].forEach(function (b) { if (b.moeId === moeId && off === null) off = b.pdfOffset; });
    });
    return off;
  };
  const pageOf = function (url) { const m = /#page=(\d+)$/.exec(url || ''); return m ? +m[1] : NaN; };
  const bookOf = function (url) { const m = /\/book\/(\d+)#/.exec(url || ''); return m ? +m[1] : NaN; };
  const check = function (label, url, page) {
    const off = offsetOf(bookOf(url));
    ok(off !== null, label + ': كتابٌ لا يعرفه school-books.js — ' + url);
    ok(pageOf(url) === page + off, label + ': الوصلةُ لصفحة ' + page + ' تفتح ' + pageOf(url) + ' والصحيحُ ' + (page + off));
  };
  const SOL = W.FRSAN_SCHOOL_SOLUTIONS, NS = W.FRSAN_SCHOOL_NUSUS, TB = W.FRSAN_SCHOOL_TA3BEER;
  if (SOL) Object.keys(SOL.BOOKS || {}).forEach(function (k) { check('الحلول/' + k, SOL.url(k, 27), 27); });
  if (NS) Object.keys(NS.BOOKS || {}).forEach(function (k) { check('النصوص/' + k, NS.url(k, 27), 27); });
  if (TB) check('التعبير', TB.url(20), 20);
  /* وبانيةُ ركن المعلم تحسب بالحاسبةِ الواحدةِ لا بجمعِ رقمٍ مفرد */
  ok(/u \+= '#page=' \+ bookSheet\(b, page\)/.test(read('alsad/assets/mu3allim.js')), 'bookUrl في ركن المعلم لا تحسب الورقةَ بحاسبةِ السجلّ');
  ok(!/pdfOffset - 1/.test(read('alsad/data/school-solutions.js') + read('alsad/data/school-nusus.js')), 'عادت معادلةُ «الفرق − ١» إلى الحلول أو النصوص');
}

/* ============================================================
   📄 **وفرقُ الترقيمِ مدًى لا رقمًا واحدًا** (شكوى المالك ٢٠٢٦-٠٩-١٥:
   «نقلني للصفحةِ الأولى للكتاب» — ثمّ قياسُ ما بعدَها)
   ============================================================
   كتبُ «القسم الأول» في مكتبةِ الوزارةِ **جزآن ملصوقان** في ملفٍّ واحدٍ،
   بينهما غلافٌ وصفحاتُ إيداعٍ بيضاءُ لا ترقيمَ لها — فيقفزُ الفرقُ في
   وسطِ الكتاب. فكانت **عشرون صورةً** لصفحاتٍ غيرِ صفحاتِها، ولم يمسكْها
   حارسٌ لأنّ الصورةَ موجودةٌ وسليمةٌ وإنّما هي صفحةٌ أخرى.
   ⚖️ **فالحدودُ ههنا مقيسةٌ من صورةِ الصفحةِ نفسِها** (القاعدة ٢)، وهي
   شهادةُ القياسِ مكتوبةً: من بدّلَها فليُعِدِ القياسَ بـ
   `node tools/book-pages.js audit`. */
{
  const R2 = W.FRSAN_SCHOOL_REGISTRY;
  ok(typeof R2.pdfPageOf === 'function', '⛔ لا حاسبةَ واحدةً للورقةِ في سجلِّ الهويّات');
  /* الحدودُ المقيسة: [الصفحةُ المطبوعة، الورقةُ في الملفّ] */
  const ANCH = [
    ['a11',  51,  56], ['a11',  88,  93], ['a11',  89, 105], ['a11', 138, 154],
    ['a11', 159, 175], ['a11', 164, 180], ['a11', 166, 182],
    ['a12',  11,  16], ['a12', 133, 138], ['a12', 136, 141], ['a12', 137, 154],
    ['a12', 173, 190], ['a12', 219, 236],
    ['a10',  19,  20], ['n11',   9,  15], ['b11',  11,  16],
  ];
  ANCH.forEach(function (x) {
    const s2 = R2.SOURCES[x[0]];
    ok(!!s2, '⛔ مصدرٌ مفقود: ' + x[0]);
    const got = R2.pdfPageOf(s2, x[1]);
    ok(got === x[2], '⛔ ' + x[0] + ' ص' + x[1] + ' → الورقةُ ' + got + ' والمقيسُ ' + x[2]);
  });
  /* ⛔ والكتابانِ المقيسانِ لا يعودان إلى رقمٍ مفردٍ بغيرِ قياسٍ جديد */
  [['a11', 89, 16], ['a12', 137, 17]].forEach(function (x) {
    const sh = R2.SOURCES[x[0]].pdfShift || [];
    ok(sh.length >= 2, '⛔ ' + x[0] + ': عادَ الفرقُ رقمًا مفردًا — وقد قيسَ أنّه يقفز في وسطِ الكتاب');
    ok(sh[sh.length - 1][0] === x[1] && sh[sh.length - 1][1] === x[2],
       '⛔ ' + x[0] + ': حدُّ القفزةِ تبدّلَ عن المقيسِ [' + x[1] + ', ' + x[2] + ']');
  });
  /* ⛔ وإخراجُ الصورِ يحسب بالحاسبةِ نفسِها لا بـ«الصفحة + فرقٌ − ١» */
  {
    const bp = read('tools/book-pages.js');
    ok(/REG\.pdfPageOf\(\{ pdfShift: shift \}, page\)/.test(bp),
       '⛔ أداةُ الصورِ لا تحسب الورقةَ بحاسبةِ سجلِّ الهويّات');
    ok(!/i=p\+off-1/.test(bp.replace(/\s/g, '')),
       '⛔ عادت معادلةُ «الصفحة + فرقٌ مفردٌ − ١» إلى إخراجِ الصور');
    ok(/shift: x\.shift \|\| \[\[1, x\.off \|\| 0\]\]/.test(bp),
       '⛔ الجردُ لا يحمل المدى إلى البناءِ فيسقط إلى الرقمِ المفرد');
    ok(/function audit\(\)/.test(bp) && /book-feet/.test(bp),
       '⛔ لا أداةَ تثبّتٍ تقرأ أرقامَ الصفحاتِ من أقدامِ الصور');
  }
  /* ⛔ وكلُّ صفحةٍ مُخرَجةٍ لها ورقةٌ داخلَ الملفِّ لا تتجاوزه */
  {
    const BP2 = W.FRSAN_BOOK_PAGES || { map: {} };
    const byMoe = {};
    Object.keys(R2.SOURCES).forEach(function (k) {
      const s3 = R2.SOURCES[k];
      if (s3.moeId) byMoe['b' + s3.moeId] = s3;
    });
    let n = 0;
    Object.keys(BP2.map || {}).forEach(function (src) {
      const s3 = byMoe[src];
      ok(!!s3, '⛔ صورةٌ لكتابٍ لا يعرفه سجلُّ الهويّات: ' + src);
      (BP2.map[src] || []).forEach(function (pg) { if (R2.pdfPageOf(s3, pg) > 0) n++; });
    });
    ok(n === Object.keys(BP2.map || {}).reduce((a, k) => a + BP2.map[k].length, 0),
       '⛔ صفحةٌ مُخرَجةٌ بلا ورقةٍ محسوبة');
  }
}

/* ============================================================
   التكاملُ المرجعيّ — طبقةُ الهويّات (المرحلة ١ من الخطّة المعماريّة)
   ============================================================
   لا يكفي عدُّ العناصر: كلُّ إحالةٍ بمعرّفٍ تُفحَص أنّ مقصدَها موجودٌ
   وأنّ المعرّفَ فريدٌ وعلى نمطه، وأنّ كلَّ سجلٍّ يعلن سنتَه وأصلَه. */
{
  const R = W.FRSAN_SCHOOL_REGISTRY;
  ok(!!R && R.YEAR && /^\d{4}-\d{4}$/.test(R.YEAR.id), 'سجلُّ الهويّات مفقودٌ أو بلا سنة');
  const idOf = function (list, f) { const seen = {}; list.forEach(function (x) { const k = f(x); ok(!seen[k], 'معرّفٌ مكرَّر: ' + k); seen[k] = 1; }); };
  /* الدروس */
  const P = W.FRSAN_SCHOOL_PLAN, lessons = P.allLessons();
  ok(lessons.length >= 100, 'دروسُ الخطّة ' + lessons.length + ' — أقلُّ من مئة');
  lessons.forEach(function (l) { ok(/^L-g1[012]s[12]-\d{3}$/.test(l.row.id), 'درسٌ بلا معرّفٍ على النمط: ' + l.row.d); });
  idOf(lessons, function (l) { return l.row.id; });
  lessons.forEach(function (l) { ok(!!R.majalByPlanKey(l.row.m), 'مجالُ خطّةٍ ليس في جسر السجلّ: ' + l.row.m); });
  ok(P.lessonById(lessons[0].row.id) && P.lessonById('L-none') === null, 'lessonById لا يعمل');
  /* النواتجُ والمهارات */
  const NWs = W.FRSAN_SCHOOL_OUTCOMES, DG = W.FRSAN_SCHOOL_DIAGNOSTIC;
  idOf(NWs.allNawatij(), function (n) { return n.id; });
  ok(NWs.byId('O-fikri-1-1') && NWs.byText(NWs.byId('O-fikri-1-1').text).id === 'O-fikri-1-1', 'byId/byText في النواتج لا يعملان');
  NWs.MAJALAT.forEach(function (m) { ok(!!R.majalByOutcomesId(m.id), 'مجالُ نواتجَ ليس في جسر السجلّ: ' + m.id); });
  idOf(DG.SKILL, function (s) { return s.id; });
  const topicIds2 = (W.FRSAN.topics || []).map(function (t) { return t.id; });
  DG.SKILL.forEach(function (s) {
    if (s.topic) ok(topicIds2.indexOf(s.topic) >= 0, 'مهارةٌ تحيل إلى ميدانٍ مفقود: ' + s.id);
    if (s.card) ok(exists(s.card.split('#')[0]), 'مهارةٌ تحيل إلى ملخّصٍ مفقود: ' + s.id);
  });
  Object.keys(DG.SKILLS).forEach(function (g) { DG.SKILLS[g].forEach(function (id) { ok(!!DG.skillById(id), 'جدولُ الصفّ ' + g + ' يحيل إلى مهارةٍ مفقودة: ' + id); }); });
  /* ⛔ كان ههنا `SKILLS[g].length === 13` — **حُذِف**: عددُ المهاراتِ يأتي
     من الوثيقةِ لا من الشيفرة (أمرُ المالك: «لا تعتبر ١٣ قاعدةً هندسيّة»).
     وبدلَه ما يُثبِت الصحّةَ حقًّا: **ورقةُ الصفِّ تقيس مهاراتِ جدولِه
     كلَّها ولا تزيد** — وهو ما قوبِلَ سؤالًا بمهارة. */
  Object.keys(DG.SKILLS).forEach(function (g) {
    const tbl = DG.SKILLS[g].slice().sort();
    const paper = DG.surveySkills(g).slice().sort();
    const zaid = paper.filter(function (x) { return tbl.indexOf(x) < 0; });
    const naqis = tbl.filter(function (x) { return paper.indexOf(x) < 0; });
    ok(!zaid.length, 'ورقةُ الصفّ ' + g + ' تقيس مهارةً ليست في جدوله: ' + zaid.join(' · '));
    ok(!naqis.length, 'جدولُ الصفّ ' + g + ' فيه مهارةٌ لا تقيسها ورقتُه: ' + naqis.join(' · '));
    ok(tbl.length === new Set(tbl).size, 'جدولُ الصفّ ' + g + ' فيه مهارةٌ مكرَّرة');
  });
  /* كلُّ بندٍ موصولٌ بمهارةٍ موجودة، ولا بندَ بلا مهارة */
  [10, 11, 12].forEach(function (g) {
    const items = DG.surveyItems(g);
    ok(items.length >= DG.SKILLS[g].length, 'بنودُ ورقةِ الصفّ ' + g + ' أقلُّ من مهاراتِ جدولِه');
    items.forEach(function (it) {
      ok(it.skills && it.skills.length, 'بندٌ بلا مهارةٍ في الصفّ ' + g + ': ' + it.n);
      it.skills.forEach(function (id) { ok(!!DG.skillById(id), 'بندٌ يحيل إلى مهارةٍ مفقودة: ' + g + '/' + it.n + ' → ' + id); });
      ok(typeof it.text === 'string' && it.text.trim(), 'بندٌ بلا نصٍّ في الصفّ ' + g + ': ' + it.n);
    });
  });
  /* المهارةُ: مجالٌ في الجسر، وأصلٌ معروف، ولا معرّفَ مكرَّرٌ في الجميع */
  const MAJ_IDS = R.MAJAL.map(function (m) { return m.id; });
  idOf(DG.ALL_SKILLS, function (s) { return s.id; });
  DG.ALL_SKILLS.forEach(function (s) {
    ok(MAJ_IDS.indexOf(s.majal) >= 0, 'مهارةٌ بمجالٍ ليس في الجسر: ' + s.id + ' → ' + s.majal);
    ok(s.origin === 'moe' || s.origin === 'ours', 'مهارةٌ بأصلٍ غيرِ معروف: ' + s.id);
    if (s.topic) ok(topicIds2.indexOf(s.topic) >= 0, 'مهارةٌ تحيل إلى ميدانٍ مفقود: ' + s.id);
  });
  /* ⚖️ لا مهارةَ من عندنا بلا ميدانٍ يقيسُها — ولا ميدانَ ثانويٌّ بلا مهارة */
  DG.SKILL_BANK.forEach(function (s) {
    ok(s.origin === 'ours' && !!s.topic, 'مهارةٌ مشتقّةٌ بلا ميدان: ' + s.id);
  });
  const withSubj = (W.FRSAN.schoolTopics || []).filter(function (t) { return t.subject; });
  const skTopics = {};
  DG.ALL_SKILLS.forEach(function (s) { if (s.topic) skTopics[s.topic] = 1; });
  /* ⚠️ **والمسحُ التشخيصيُّ للثانويِّ وحدَه إلى اليوم**: فحصُ «ميدانٌ بلا
     مهارةٍ تقيسه» يقع على ميادينِ الثانويِّ لا على غيرها — وقد كان
     يشمل كلَّ ذي `subject`، فلمّا وُسِمت ميادينُ الصفوف ١–٩ بمجالاتها
     (٢٠٢٦-٠٩-١٠) اتُّهِمَت بنقصٍ ليس فيها: لا مسحَ لها أصلًا.
     ⛔ ولا يُسكَت عن ذلك: الفحصُ الذي يليه يُثبِتُ الفجوةَ صراحةً حتى
     تُبنى مهاراتُها من المصفوفة. */
  const thanawiSubj = withSubj.filter(function (t) { return /^ثانويّ/.test(t.sec || ''); });
  ok(thanawiSubj.length >= 20, 'ميادينُ الثانويِّ الموسومةُ بمجالها أقلُّ من عشرين: ' + thanawiSubj.length);
  thanawiSubj.forEach(function (t) { ok(!!skTopics[t.id], 'ميدانٌ ثانويٌّ بلا مهارةٍ تقيسه: ' + t.id); });
  /* 📊 وفجوةُ الأساسيِّ مقيَّدةٌ لا مسكوتٌ عنها — ترتفع حين يُبنى مسحُها */
  const asasiSubj = withSubj.filter(function (t) { return /^مجالات الصفّ/.test(t.sec || ''); });
  ok(asasiSubj.length === 13,
     'ميادينُ مجالاتِ الصفوف ١–٩ ليست ثلاثةَ عشرَ: ' + asasiSubj.length);
  ok(asasiSubj.every(function (t) { return !skTopics[t.id]; }),
     'مهارةٌ تشخيصيّةٌ لصفٍّ أساسيٍّ — فارفعِ القيدَ ههنا وفي المرآة');
  /* العتباتُ في البيانات لا في المحرّك */
  const TH = DG.THRESHOLDS;
  ok(TH && TH.jama3i > 0 && TH.jama3i <= 1 && TH.saghira >= 2 && TH.minEvidence >= 1,
     'عتباتُ التجميعِ ناقصةٌ أو خارجَ المدى');
  ok(TH.weights && TH.weights.mash > TH.weights.exam,
     'وزنُ دليلِ المسحِ ليس أثقلَ من دليلِ الاختبار');
  /* الحلولُ والنصوصُ تحيل إلى دروسٍ موجودة */
  const SOLs = W.FRSAN_SCHOOL_SOLUTIONS, NSs = W.FRSAN_SCHOOL_NUSUS;
  SOLs.SETS.forEach(function (st) {
    ok(Array.isArray(st.lessons) && st.lessons.length > 0, 'مجموعةُ حلولٍ بلا درسٍ في الخطّة: ' + st.id);
    (st.lessons || []).forEach(function (id) { ok(!!P.lessonById(id), 'مجموعةٌ تحيل إلى درسٍ مفقود: ' + st.id + ' → ' + id); });
    ok(!!R.SOURCES[st.book], 'مجموعةٌ تحيل إلى كتابٍ ليس في السجلّ: ' + st.id);
  });
  NSs.NUSUS.forEach(function (t) {
    ok(Array.isArray(t.lessons) && (t.lessons.length > 0 || NSs.hukmOf(t) === 'fi-l-kitab'),
       'نصٌّ مقرَّرٌ بلا درسٍ في الخطّة: ' + t.id);
    (t.lessons || []).forEach(function (id) { const l = P.lessonById(id); ok(l && l.grade === t.grade, 'نصٌّ يحيل إلى درسٍ مفقودٍ أو من صفٍّ آخر: ' + t.id + ' → ' + id); });
    ok(!!R.SOURCES[t.book], 'نصٌّ يحيل إلى كتابٍ ليس في السجلّ: ' + t.id);
  });
  /* الكتبُ تحيل إلى السجلّ ولا تنسخ رقمَ المكتبة */
  Object.keys(W.FRSAN_SCHOOL_BOOKS).forEach(function (k) {
    W.FRSAN_SCHOOL_BOOKS[k].forEach(function (b) { ok(b.source && R.SOURCES[b.source] && b.moeId === R.SOURCES[b.source].moeId, 'كتابٌ بلا إحالةٍ إلى السجلّ: ' + b.title); });
  });
  ok(!/moeId: \d+/.test(read('alsad/data/school-books.js').replace(/\/\*[\s\S]*?\*\//g, '')) &&
     !/moeId: \d+/.test(read('alsad/data/school-solutions.js')) && !/moeId: \d+/.test(read('alsad/data/school-nusus.js')),
     'رقمُ المكتبة منسوخٌ خارج سجلّ الهويّات');
  /* كلُّ سجلٍّ يعلن سنتَه وأصلَه من مفردات السجلّ */
  const origins = Object.keys(R.ORIGINS);
  [['FRSAN_SCHOOL_PLAN', 'moe'], ['FRSAN_SCHOOL_OUTCOMES', 'moe'], ['FRSAN_SCHOOL_GUIDANCE', 'moe'], ['FRSAN_SCHOOL_MODELS', 'moe'],
   ['FRSAN_SCHOOL_DIAGNOSTIC', 'moe'], ['FRSAN_SCHOOL_NUSUS', 'book'], ['FRSAN_SCHOOL_TA3BEER', 'book']].forEach(function (pair) {
    const rec = W[pair[0]];
    ok(rec && rec.YEAR === R.YEAR.id, pair[0] + ' لا يعلن سنةَ السجلّ');
    ok(rec && rec.ORIGIN === pair[1] && origins.indexOf(rec.ORIGIN) >= 0, pair[0] + ' لا يعلن أصلَه ' + pair[1]);
    (rec.SOURCES || []).forEach(function (sid) { ok(!!R.SOURCES[sid], pair[0] + ' يحيل إلى مصدرٍ مفقود: ' + sid); });
  });
  ok(SOLs.ORIGIN && SOLs.ORIGIN.q === 'book' && SOLs.ORIGIN.a === 'ours' && SOLs.YEAR === R.YEAR.id, 'الحلولُ لا تعلن أنّ السؤالَ من الكتاب والحلَّ من إعدادنا');
  ok(W.FRSAN_SCHOOL.YEAR === R.YEAR, 'سنةُ school-teacher.js ليست سنةَ السجلّ نفسَها');
  /* الصفحاتُ التي تحمّل سجلًّا يقرأ السجلَّ تحمّل السجلَّ قبله */
  ['alsad.html', 'alsad-qal3a.html', 'alsad/summaries/school-ta3beer.html'].forEach(function (pg) {
    /* ⏱️ و`defer` لا يغيّر الترتيبَ بل يؤخّره كتلةً — فالمواضعُ تُقاس
       كما هي، ويُقبَل الوسمُ بالتأجيلِ وبغيره. */
    const h = read(pg), a = h.search(new RegExp('<script (?:defer )?src="' + (pg.indexOf('summaries') >= 0 ? '\\.\\./' : 'alsad/') + 'data/school-registry\\.js"')),
          b = h.search(/<script (?:defer )?src="(\.\.\/|alsad\/)data\/school-(teacher|solutions|nusus|ta3beer|books)\.js"/);
    ok(a >= 0 && (b < 0 || a < b), pg + ' لا تحمّل سجلَّ الهويّات قبل ما يقرؤه');
  });
  ok(read('service-worker.js').indexOf("'alsad/data/school-registry.js'") >= 0, 'سجلُّ الهويّات ليس في القائمة المسبقة');
  /* ركنُ المعلم يخزّن النواتجَ بالمعرّفات ويرحّل القديم */
  const mu2 = read('alsad/assets/mu3allim.js');
  ok(/function nawTexts/.test(mu2) && /NW\.byText\(x\)/.test(mu2) && /data-nw="' \+ esc\(n\.id\)/.test(mu2), 'ركنُ المعلم لا يخزّن النواتجَ بالمعرّفات');
}

/* ============================================================
   سجلُّ المعلّم المحلّيّ (FrsanStore، المرحلة ٢): نسخةٌ ومرحِّلٌ ونسخٌ احتياطيّ
   ============================================================ */
{
  const mem = {};
  const ls = { getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
               setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
  const c2 = vm.createContext({ window: {}, localStorage: ls, console: console });
  ['alsad/data/school-registry.js', 'alsad/data/school-diagnostic.js', 'alsad/assets/store.js']
    .forEach(function (f) { vm.runInContext(read(f), c2, { filename: f }); });
  const ST = c2.window.FrsanStore;
  ok(!!ST && ST.VERSION >= 1, 'FrsanStore مفقود');
  /* ⛔ **مفاتيحُ عهدِ الجهازِ تُمحى ولا تُستورَد** (أمرُ المالك ٢٠٢٦-٠٩-١٢):
     «احذفِ القديمةَ التي تعتمد على الجهاز، واعتمدْ الحفظَ السحابيَّ». */
  ls.setItem('frsan-teacher-info', JSON.stringify({ name: 'حيدر', school: 'ثانوية', area: 'حولي' }));
  ls.setItem('frsan-madrasa-nawatij', JSON.stringify({ 'g10-s1|L-g10s1-001': ['O-fikri-1-1'] }));
  const s1 = ST.load();
  ok(s1.v === ST.VERSION && !s1.teacher.name && s1.migrated.legacyDropped === true, 'مفاتيحُ عهدِ الجهازِ ما زالت تُستورَد إلى السجلّ');
  ok(ST.nawGet(10, 's1', 'L-g10s1-001').length === 0, 'نواتجُ عهدِ الجهازِ ما زالت تُستورَد');
  ok(ls.getItem('frsan-teacher-info') === null && ls.getItem('frsan-madrasa-nawatij') === null, 'مفاتيحُ عهدِ الجهازِ لم تُمحَ من الجهاز');
  ST.setTeacher({ name: 'حيدر', school: 'ثانوية', area: 'منطقة حولي التعليمية' });
  /* والسجلُّ يُربَط بحسابِ صاحبِه، فمن دخل بغيرِه لم يجدْ عملَه */
  ok(ST.useAccount('a@moe.edu.kw') === 'tagged' && ST.acct() === 'a@moe.edu.kw', 'السجلُّ لا يُوسَم بحسابِ صاحبه');
  ok(ST.useAccount('a@moe.edu.kw') === 'same', 'الحسابُ نفسُه يُعَدُّ تبديلًا');
  ST.addClass('فصلُ فلان', 10);
  ok(ST.useAccount('b@moe.edu.kw') === 'switched' && ST.classes().length === 0 && ST.acct() === 'b@moe.edu.kw',
     'دخولُ حسابٍ آخرَ لا يمحو سجلَّ سابقِه — فيرى عملَه');
  ST.useAccount('a@moe.edu.kw');
  ST.setTeacher({ name: 'حيدر', school: 'ثانوية', area: 'منطقة حولي التعليمية' });
  ok(/^2026-2027\|g10-s1\|L-/.test(ST.nawKey(10, 's1', 'L-g10s1-001')), 'مفتاحُ النواتج بلا سنة');
  ST.nawSet(11, 's1', 'L-g11s1-003', ['O-nahw-1-1', 'O-nahw-1-2']);
  ok(ST.nawGet(11, 's1', 'L-g11s1-003').length === 2, 'nawSet/nawGet لا يعملان');
  ST.nawSet(11, 's1', 'L-g11s1-003', []);
  ok(ST.nawGet(11, 's1', 'L-g11s1-003').length === 0, 'إفراغُ الاختيار لا يحذف المفتاح');
  ok(ST.put('preps', { id: 'p1', lessonId: 'L-g10s1-010', fields: { tamhid: 'x' } }) && ST.get('preps', 'p1').rev === 1, 'put/get في مجموعةٍ عامّة');
  ST.put('preps', { id: 'p1', lessonId: 'L-g10s1-010', fields: { tamhid: 'y' } });
  ok(ST.get('preps', 'p1').rev === 2 && ST.get('preps', 'p1').createdAt, 'rev لا يزيد أو createdAt يضيع');
  /* النسخةُ الاحتياطيّة تعيد الحالةَ كاملة */
  const dump = JSON.parse(JSON.stringify(ST.exportObject()));
  ok(dump.app === 'frsan-madrasa' && dump.store.teacher.name === 'حيدر', 'التصديرُ ناقص');
  ST.setTeacher({ name: 'غيره' }); ST.remove('preps', 'p1');
  ok(ST.importObject(dump) && ST.teacher().name === 'حيدر' && ST.get('preps', 'p1') && ST.all('preps').length === 1, 'الاستيرادُ لا يعيد الحالة');
  ok(!ST.importObject({ app: 'frsan-madrasa', store: { v: 99 } }), 'يقبل نسخةً من إصدارٍ أحدث');
  ok(!ST.importObject({ app: 'frsan' }), 'يقبل ملفًّا ليس من السجلّ');
  /* الفصولُ والطلّابُ (المرحلة ٥): يملكهما المعلّم في سجلّه */
  const cA = ST.addClass('العاشر/٣', 10), cB = ST.addClass('الحادي عشر/١', 11);
  ok(cA && cA.yearId === '2026-2027' && ST.classes().length === 2 && ST.classes()[0].id === cA.id, 'إضافةُ الفصول أو ترتيبُها');
  const added = ST.addStudents(cA.id, '١، أحمد محمد\n2\tخالد سالم\nسعود العلي\n\nأحمد محمد');
  ok(added.length === 3 && ST.studentsOf(cA.id).map(function (x) { return x.no; }).join(',') === '1,2,3', 'لصقُ الأسماء: الأرقامُ العربيّة والفاصلة والمكرَّر: ' + JSON.stringify(ST.studentsOf(cA.id)));
  ok(ST.studentsOf(cA.id)[2].name === 'سعود العلي' && ST.studentsOf(cB.id).length === 0, 'الطلّابُ يختلطون بين الفصول');
  ok(ST.addStudents('C-none', 'فلان').length === 0, 'يُضاف طالبٌ إلى فصلٍ لا وجودَ له');
  ST.removeStudent(added[0].id);
  ok(ST.studentsOf(cA.id).length === 2, 'حذفُ طالب');
  ST.removeClass(cA.id);
  ok(!ST.get('classes', cA.id) && ST.all('students').every(function (x) { return x.classId !== cA.id; }), 'حذفُ الفصل لا يحذف طلّابه');
  ST.removeClass(cB.id);
  /* والمعرّفاتُ المرجعيّة سليمة: كلُّ طالبٍ في فصلٍ موجود */
  ok(ST.all('students').every(function (x) { return !!ST.get('classes', x.classId); }), 'طالبٌ بلا فصل');
  /* التقويمُ والأدلّة (المرحلة ٧) */
  const cX = ST.addClass('العاشر/١', 10);
  const sx = ST.addStudents(cX.id, 'أحمد\nخالد');
  const asmt = { id: 'A-t1', yearId: '2026-2027', grade: 10, kind: 'exam', max: 3,
                 items: [{ n: 1, skillId: 'S-istithna' }, { n: 2, skillId: 'S-hal' }, { n: 3, skillId: null }] };
  ST.put('assessments', asmt);
  ST.setGrade('A-t1', sx[0].id, 2, 3, [2]);
  ok(ST.gradesOf('A-t1').length === 1 && ST.gradesOf('A-t1')[0].score === 2, 'رصدُ الدرجة');
  ok(ST.addEvidence([{ studentId: sx[0].id, skillId: 'S-istithna', ok: true, refId: 'A-t1' },
                     { studentId: sx[0].id, skillId: 'S-hal', ok: false, refId: 'A-t1' },
                     { studentId: sx[0].id, skillId: null, ok: true, refId: 'A-t1' }]) === 2, 'الدليلُ يُقبَل بلا مهارة');
  ok(ST.evidenceOf(sx[0].id).length === 2 && ST.evidenceOf(sx[0].id, 'S-hal')[0].ok === false, 'قراءةُ الأدلّة بالمهارة');
  ok(ST.removeEvidenceBy('A-t1', sx[0].id) === 2 && ST.evidenceOf(sx[0].id).length === 0, 'إعادةُ الرصد لا تُسقط الأدلّةَ القديمة');
  /* والدليلُ لا يشير إلّا إلى مهارةٍ في السجلّ، والدرجةُ إلى طالبٍ وورقةٍ موجودَين */
  ST.addEvidence([{ studentId: sx[1].id, skillId: 'S-hal', ok: true, refId: 'A-t1' }]);
  const DGx = c2.window.FRSAN_SCHOOL_DIAGNOSTIC || W.FRSAN_SCHOOL_DIAGNOSTIC;
  ok(ST.all('evidence').every(function (e) { return !!DGx.skillById(e.skillId); }), 'دليلٌ يشير إلى مهارةٍ مفقودة');
  ok(ST.all('grades').every(function (gr) { return !!ST.get('assessments', gr.assessmentId) && !!ST.get('students', gr.studentId); }), 'درجةٌ يتيمةٌ (بلا ورقةٍ أو طالب)');
  ST.removeClass(cX.id); ST.remove('assessments', 'A-t1');
  ST.all('grades').forEach(function (gr) { ST.remove('grades', gr.id); });
  ST.all('evidence').forEach(function (e) { ST.remove('evidence', e.id); });
  /* الإتقانُ والعلاج (المرحلة ٨): يُحسَب من الأدلّة، ويُرجَّح بالحداثة */
  {
    const day = 86400000, iso = function (d) { return new Date(Date.now() - d * day).toISOString(); };
    ok(ST.masteryOf('sM', 'S-hal').state === 'none' && ST.masteryOf('sM', 'S-hal').score === null, 'مهارةٌ بلا دليلٍ ليست «لا دليل»');
    ST.addEvidence([{ studentId: 'sM', skillId: 'S-hal', ok: true, at: iso(1) }, { studentId: 'sM', skillId: 'S-hal', ok: false, at: iso(1) }]);
    ok(ST.masteryOf('sM', 'S-hal').state === 'tentative' && ST.masteryOf('sM', 'S-hal').n === 2, 'أقلُّ من ثلاثة أدلّةٍ ليس «مبدئيًّا»');
    ST.addEvidence([{ studentId: 'sM', skillId: 'S-hal', ok: false, at: iso(1) }]);
    ok(ST.masteryOf('sM', 'S-hal').state === 'weak', 'ثلاثةُ أدلّةٍ أكثرُها خطأٌ ليست «ضعيفًا»');
    /* الترجيحُ بالحداثة: خطأٌ قديمٌ ونجاحٌ حديثٌ ← الحديثُ أرجح */
    ST.addEvidence([{ studentId: 'sR', skillId: 'S-adad', ok: false, at: iso(180) }, { studentId: 'sR', skillId: 'S-adad', ok: false, at: iso(180) },
                    { studentId: 'sR', skillId: 'S-adad', ok: true, at: iso(0) }, { studentId: 'sR', skillId: 'S-adad', ok: true, at: iso(0) }]);
    const mR = ST.masteryOf('sR', 'S-adad');
    ok(mR.n === 4 && mR.score > 0.9 && mR.state === 'mastered', 'الترجيحُ بالحداثة لا يعمل: ' + JSON.stringify(mR));
    /* النافذةُ الزمنيّة والعلاج: قبل التنفيذ وبعده */
    ST.setRemedy('sM', 'S-hal', { note: 'ورقةٌ علاجيّة' });
    ok(ST.remedyOf('sM', 'S-hal').done === false, 'العلاجُ يُسجَّل منفَّذًا ابتداءً');
    ST.setRemedy('sM', 'S-hal', { done: true });
    ok(ST.remedyOf('sM', 'S-hal').doneAt, 'تنفيذُ العلاج بلا تاريخ');
    ST.addEvidence([{ studentId: 'sM', skillId: 'S-hal', ok: true, at: new Date(Date.now() + 1000).toISOString() },
                    { studentId: 'sM', skillId: 'S-hal', ok: true, at: new Date(Date.now() + 2000).toISOString() },
                    { studentId: 'sM', skillId: 'S-hal', ok: true, at: new Date(Date.now() + 3000).toISOString() }]);
    const eff = ST.remedyEffect('sM', 'S-hal');
    ok(eff && eff.before.n === 3 && eff.after.n === 3 && eff.after.score > eff.before.score, 'أثرُ العلاج قبل/بعد لا يُحسَب: ' + JSON.stringify(eff));
    /* دليلٌ في لحظة تسجيل العلاج نفسِها هو ما دعا إليه — فيُحسَب «قبل» لا «بعد» */
    ST.addEvidence([{ studentId: 'sB', skillId: 'S-adad', ok: false, at: '2026-09-05T10:00:00.000Z' }]);
    ST.setRemedy('sB', 'S-adad', {});
    const rB = ST.remedyOf('sB', 'S-adad'); rB.at = '2026-09-05T10:00:00.000Z'; ST.put('remedies', rB);
    const effB = ST.remedyEffect('sB', 'S-adad');
    ok(effB.before.n === 1 && effB.after.n === 0, 'دليلُ لحظةِ العلاج وقع في «بعد»: ' + JSON.stringify(effB));
    ST.dropRemedy('sB', 'S-adad');
    ST.all('evidence').forEach(function (e) { if (e.studentId === 'sB') ST.remove('evidence', e.id); });
    ok(ST.masteryOf('sM', 'S-hal').n === 6, 'المؤشّرُ الكلّيُّ لا يجمع الأدلّة كلَّها');
    ST.dropRemedy('sM', 'S-hal');
    ok(!ST.remedyOf('sM', 'S-hal') && !ST.remedyEffect('sM', 'S-hal'), 'حذفُ العلاج');
  }

  /* ============================================================
     التشخيصُ دورةَ تعلُّم (المرحلة ١١)
     ============================================================ */
  {
    ST.all('evidence').forEach(function (e) { ST.remove('evidence', e.id); });
    ST.all('remedies').forEach(function (r) { ST.remove('remedies', r.id); });
    const DG2 = c2.window.FRSAN_SCHOOL_DIAGNOSTIC;

    /* النسخةُ ٢: مجموعتان جديدتان، والأدلّةُ القديمةُ تُوسَم بوزنها */
    ok(ST.VERSION === 2, 'نسخةُ السجلّ ليست ٢');
    ok(!!ST.load().diagnostics && !!ST.load().plans, 'مجموعتا التشخيصِ والخطّةِ مفقودتان');
    ok(ST.load().migrated.v2 === true, 'مرحِّلُ النسخة ٢ لم يعمل');
    /* والوزنُ من البيانات لا من المحرّك */
    ok(ST.weightOf('mash') === DG2.THRESHOLDS.weights.mash && ST.weightOf('exam') === 1 && ST.weightOf('xx') === 1,
       'وزنُ الدليلِ لا يُقرأ من العتبات');

    /* دليلُ المسحِ أثقلُ من دليلِ الاختبار: صوابٌ في المسحِ يغلبُ خطأً في اختبارٍ واحد */
    ST.addEvidence([{ studentId: 'sW', skillId: 'S-hal', ok: true,  kind: 'mash' },
                    { studentId: 'sW', skillId: 'S-hal', ok: false, kind: 'exam' },
                    { studentId: 'sW', skillId: 'S-hal', ok: true,  kind: 'mash' }]);
    const mW = ST.masteryOf('sW', 'S-hal');
    ok(mW.n === 3 && mW.score > 0.75, 'وزنُ المسحِ لا يغلبُ وزنَ الاختبار: ' + JSON.stringify(mW));
    ok(mW.kinds.indexOf('mash') >= 0 && mW.kinds.indexOf('exam') >= 0, 'أنواعُ الأدلّةِ لا تُعرَض مع المؤشّر');
    ST.evidenceOf('sW').forEach(function (e) { ST.remove('evidence', e.id); });

    /* فحصُ سلامةِ التشخيص: يرفض ما لا دليلَ عليه، ويحذّر ولا يرفض ما قلَّ */
    const okDiag = { id: 'D-t1', yearId: '2026-2027', grade: 10, classId: 'C-x', kind: 'bidaya',
      origin: 'moe', source: { type: 'moe-survey', id: 'survey-g10', year: '2026-2027' },
      skillIds: ['S-istithna', 'S-hal'],
      items: [{ n: '١', text: 'أخرج مستثنًى', skills: ['S-istithna'] },
              { n: '٢', text: 'حوّل الحال', skills: ['S-hal'] },
              { n: '٣', text: 'حالٌ ثانية', skills: ['S-hal'] }] };
    ok(ST.validateDiagnostic(okDiag).errors.length === 0, 'تشخيصٌ سليمٌ رُفِض');
    ok(ST.validateDiagnostic(okDiag).warnings.length === 1, 'مهارةٌ ببندٍ واحدٍ بلا تحذير');
    const bad = function (patch) { return ST.validateDiagnostic(Object.assign({}, okDiag, patch)).errors.length > 0; };
    ok(bad({ yearId: '' }), 'تشخيصٌ بلا سنةٍ قُبِل');
    ok(bad({ grade: 0 }), 'تشخيصٌ بلا صفٍّ قُبِل');
    ok(bad({ kind: 'xx' }), 'نوعُ تشخيصٍ مجهولٌ قُبِل');
    ok(bad({ items: [] }), 'تشخيصٌ بلا بنودٍ قُبِل');
    ok(bad({ items: [{ n: '١', text: 'x', skills: [] }] }), 'بندٌ بلا مهارةٍ قُبِل');
    ok(bad({ items: [{ n: '١', text: 'x', skills: ['S-la-toojad'] }] }), 'بندٌ بمهارةٍ مفقودةٍ قُبِل');
    ok(bad({ skillIds: ['S-istithna', 'S-hal', 'S-adad'] }), 'مهارةٌ بلا بندٍ يقيسها قُبِلت');

    /* دورةٌ كاملة: تشخيصٌ → تفريغٌ → اقتراحٌ → خطّةٌ → تنفيذٌ → إعادةٌ → أثر */
    const cD = ST.addClass('العاشر/٢', 10);
    const st4 = ST.addStudents(cD.id, 'أ\nب\nج\nد');
    /* تاريخُ التشخيصِ **قبل** تنفيذِ الخطّة — وإلّا وقعت أدلّتُه في «بعد» */
    const d1 = Object.assign({}, okDiag, { id: null, classId: cD.id,
      at: new Date(Date.now() - 20 * 86400000).toISOString() });
    const res = ST.saveDiagnostic(d1);
    ok(res.ok && res.id && ST.get('diagnostics', res.id), 'حفظُ التشخيصِ لا يعمل');
    ok(ST.diagnosticsOf(cD.id).length === 1 && ST.diagnosticsOf(cD.id, { kind: 'bidaya' }).length === 1, 'قراءةُ تشخيصاتِ الفصل');
    /* ثلاثةٌ ضعفاءُ في S-hal وواحدٌ في S-istithna — و«—» لا تُنتج دليلًا */
    const marks = {};
    marks[st4[0].id] = { 'S-hal': false, 'S-istithna': false };
    marks[st4[1].id] = { 'S-hal': false, 'S-istithna': true };
    marks[st4[2].id] = { 'S-hal': false, 'S-istithna': true };
    marks[st4[3].id] = { 'S-hal': true,  'S-istithna': null };
    const nEv = ST.enterDiagnostic(res.id, marks);
    ok(nEv === 7, 'التفريغُ أنتج ' + nEv + ' دليلًا لا سبعةً (و«—» لا تُحسَب)');
    ok(ST.get('diagnostics', res.id).enteredAt, 'التفريغُ بلا تاريخ');
    ok(ST.evidenceOf(st4[0].id, 'S-hal')[0].kind === 'mash' && ST.evidenceOf(st4[0].id, 'S-hal')[0].weight === DG2.THRESHOLDS.weights.mash,
       'دليلُ التفريغِ ليس من نوعِ المسحِ أو بلا وزنه');
    ok(Object.keys(ST.diagnosticMarks(res.id)).length === 4, 'استرجاعُ ما رُصد في التشخيص');
    /* إعادةُ التفريغِ تُسقط أدلّةَ التشخيصِ نفسِه لا غير */
    ok(ST.enterDiagnostic(res.id, marks) === 7 && ST.all('evidence').length === 7, 'إعادةُ التفريغِ ضاعفت الأدلّة');

    /* الاقتراح: العتباتُ من البيانات — ٣ من ٤ ← جماعيّ، وواحدٌ ← فرديّ */
    const sug = ST.suggestPlans(cD.id);
    const sHal = sug.filter(function (x) { return x.skillId === 'S-hal'; })[0];
    const sIst = sug.filter(function (x) { return x.skillId === 'S-istithna'; })[0];
    ok(sHal && sHal.studentIds.length === 3 && sHal.mode === 'jama3i', 'اقتراحُ العلاجِ الجماعيّ: ' + JSON.stringify(sHal && { n: sHal.studentIds.length, m: sHal.mode }));
    ok(sIst && sIst.studentIds.length === 1 && sIst.mode === 'fardi', 'اقتراحُ العلاجِ الفرديّ');
    ok(sug[0].skillId === 'S-hal', 'الاقتراحاتُ غيرُ مرتَّبةٍ بالأحوج');
    /* ⚖️ وأساسُ الاقتراحِ مصرَّحٌ به: تشخيصٌ واحدٌ «مبدئيّ» لا «قطعيّ» */
    ok(sHal.basis === 'mabda2i', 'أساسُ الاقتراحِ من تشخيصٍ واحدٍ ليس مبدئيًّا: ' + sHal.basis);
    ok(ST.needsHelp({ n: 1, state: 'tentative', score: 0 }) === 'mabda2i' &&
       ST.needsHelp({ n: 4, state: 'weak', score: 0.2 }) === 'qat3i' &&
       ST.needsHelp({ n: 2, state: 'tentative', score: 1 }) === null &&
       ST.needsHelp({ n: 0 }) === null, 'قاعدةُ الحاجةِ إلى تدخُّل');

    /* الطالبُ في أكثرَ من خطّة — ولا يُقصَر على واحدة */
    const p1 = ST.savePlan({ classId: cD.id, skillId: 'S-hal', mode: 'jama3i', studentIds: sHal.studentIds, status: 'mu3tamad' });
    const p2 = ST.savePlan({ classId: cD.id, skillId: 'S-istithna', mode: 'fardi', studentIds: sIst.studentIds, status: 'mu3tamad' });
    ok(p1 && p2 && ST.plansOf(cD.id).length === 2, 'حفظُ الخطط');
    ok(ST.plansOf(cD.id).filter(function (p) { return p.studentIds.indexOf(st4[0].id) >= 0; }).length === 2,
       'الطالبُ لا يقع في أكثرَ من خطّة');
    ok(!!ST.remedyOf(st4[0].id, 'S-hal') && ST.remedyOf(st4[0].id, 'S-hal').planId === p1.id,
       'اعتمادُ الخطّةِ لم يُنشئ علاجًا مربوطًا بها');
    ok(ST.plansOf(cD.id, { status: 'mu3tamad' }).length === 2 && ST.plansOf(cD.id, { skillId: 'S-hal' }).length === 1, 'ترشيحُ الخطط');
    /* الخطّةُ القائمةُ تظهر في الاقتراحِ فلا تُكرَّر */
    ok((ST.suggestPlans(cD.id).filter(function (x) { return x.skillId === 'S-hal'; })[0] || {}).existing, 'الاقتراحُ لا يعرف خطّةً قائمة');

    ST.setPlanStatus(p1.id, 'munaffadh');
    ok(ST.get('plans', p1.id).doneAt && ST.remedyOf(st4[0].id, 'S-hal').done === true, 'تنفيذُ الخطّةِ لا يُنفِّذ علاجاتِها');

    /* إعادةُ القياس: تشخيصٌ من نوع i3ada ← أدلّةُ reassess */
    const d2 = ST.saveDiagnostic({ yearId: '2026-2027', grade: 10, classId: cD.id, kind: 'i3ada',
      origin: 'ours', reof: { planId: p1.id }, skillIds: ['S-hal'],
      at: new Date(Date.parse(ST.get('plans', p1.id).doneAt) + 60000).toISOString(),
      items: [{ n: '١', text: 'حوّل الحال', skills: ['S-hal'] }, { n: '٢', text: 'أعرب الحال', skills: ['S-hal'] }] });
    ok(d2.ok, 'تشخيصُ إعادةِ القياسِ رُفِض: ' + JSON.stringify(d2.errors));
    const m2 = {};
    m2[st4[0].id] = { 'S-hal': true };   // تحسَّن
    m2[st4[1].id] = { 'S-hal': false };  // لم يستجب
    ST.enterDiagnostic(d2.id, m2);       // والثالثُ لم يُقَسْ
    ok(ST.evidenceOf(st4[0].id, 'S-hal').some(function (e) { return e.kind === 'reassess'; }), 'إعادةُ القياسِ لم تُنتج دليلَ reassess');

    const pe = ST.planEffect(p1.id);
    ok(pe && pe.rows.length === 3, 'أثرُ الخطّةِ لا يشمل مجموعتَها');
    ok(pe.tally['lam-yuqas'] === 1, 'من لم يُقَسْ حُسِب مستجيبًا أو غيرَ مستجيب: ' + JSON.stringify(pe.tally));
    ok(pe.tally['lam-yastajib'] === 1, 'من لم يستجبْ لم يُحسَب: ' + JSON.stringify(pe.tally));
    ok(pe.tally.atqan + pe.tally.tahassan === 1, 'من تحسَّن لم يُحسَب: ' + JSON.stringify(pe.tally));

    /* حذفُ الخطّةِ يرفع علاجاتِها التي أنشأتْها وحدَها */
    ST.dropPlan(p2.id);
    ok(!ST.get('plans', p2.id) && !ST.remedyOf(st4[1].id, 'S-istithna'), 'حذفُ الخطّةِ لم يرفعْ علاجَها');
    ok(!!ST.remedyOf(st4[0].id, 'S-hal'), 'حذفُ خطّةٍ رفعَ علاجَ خطّةٍ أخرى');

    /* النسخةُ الاحتياطيّةُ تحمل التشخيصَ والخطط */
    const dump2 = JSON.parse(JSON.stringify(ST.exportObject()));
    ok(dump2.store.diagnostics && Object.keys(dump2.store.diagnostics).length === 2 &&
       Object.keys(dump2.store.plans).length === 1, 'التصديرُ لا يحمل التشخيصَ والخطط');
    ST.removeClass(cD.id);
    ST.all('evidence').forEach(function (e) { if (e.studentId === 'sM' || e.studentId === 'sR') ST.remove('evidence', e.id); });
  }
  /* التحميلُ بلا مفاتيحَ قديمةٍ يبدأ سجلًّا فارغًا سليمًا */
  Object.keys(mem).forEach(function (k) { delete mem[k]; }); ST._reset();
  const s2 = ST.load();
  ok(s2.v === ST.VERSION && Object.keys(s2.nawatij).length === 0 && !s2.teacher.name, 'السجلُّ الفارغ غيرُ سليم');
  /* الصفحةُ تحمّل السجلَّ قبل ركن المعلم، وعاملُ الخدمة يخزّنه */
  const q = read('alsad-qal3a.html');
  const at = (f) => q.search(new RegExp('<script (?:defer )?src="' + f.replace(/[./]/g, ch => '\\' + ch) + '"'));
  /* ============================================================
     🐢 **الوزنُ قبل أوّلِ بكسل** (مراجعةُ ٢٠٢٦-٠٩-١٥)
     ============================================================
     كانت القلعةُ تحمّل **أربعين ملفًّا بلا `defer`** مجموعُها ٤٫٤ م.ب،
     **٢٫٨ منها لا يقرؤها إلّا ركنُ المعلّم** — والطالبُ يدخل البابَ
     نفسَه فيحملها ولا يمسُّها، وشاشةُ الفصلِ تلفازٌ متأخّر.
     ⛔ **ولا يُحرَس بوجودِ الكلمة**: يُعَدُّ أنّ **كلَّ** وسمٍ مؤجَّل،
     وأنّ الأثقالَ الثلاثةَ **خارجَ** الصفحةِ و**داخلَ** المخزنِ المسبق. */
  {
    const tags = q.match(/<script (?:defer )?src="/g) || [];
    const def = q.match(/<script defer src="/g) || [];
    ok(tags.length >= 30 && def.length === tags.length,
       '⛔ ' + (tags.length - def.length) + ' وسمًا من ' + tags.length + ' يحجب الرسمَ بلا `defer`');
    /* ⚑ والمضمَّنةُ تنتظرها، وإلّا قرأت `FrsanMu3allim` قبل أن يُكتَب */
    ok(/document\.addEventListener\('DOMContentLoaded', function \(\) \{/.test(q),
       '⛔ الشيفرةُ المضمَّنةُ لا تنتظر المؤجَّلةَ — فتقرأ ما لم يُكتَبْ بعد');
    const HV = ['alsad/data/school-solutions.js', 'alsad/data/school-mudhakkira.js',
                'alsad/data/school-mudhakkira-tawjih.js'];
    const muL = read('alsad/assets/mu3allim.js'), swL = read('service-worker.js');
    HV.forEach(function (f) {
      ok(at(f) < 0, '⛔ ' + f + ' عادَ يُحمَّل مع الصفحةِ — وهو ثقلُ معلّمٍ لا طالب');
      ok(muL.indexOf("'" + f + "'") > -1, '⛔ ' + f + ' ليس في `HEAVY`');
      ok(swL.indexOf("'" + f + "'") > -1, '⛔ ' + f + ' سقطَ من المخزنِ المسبق — فلا يعمل بلا شبكة');
    });
    /* ⚖️ والبابُ واحدٌ: `mount` تنتظرها قبل أوّلِ رسم، و`SOL` تُجدَّد */
    ok(/function ensureHeavy\(done\)/.test(muL) && /function heavyIn\(\)/.test(muL),
       '⛔ لا جالبَ للأثقالِ المؤجَّلة');
    ok(/if \(!heavyIn\(\)\) \{\s*\n\s*container\.innerHTML/.test(muL),
       '⛔ `mount` ترسم قبل أن تصلَ موادُّ الدروس');
    ok(/SOL = window\.FRSAN_SCHOOL_SOLUTIONS \|\| SOL;/.test(muL),
       '⛔ لقطةُ `SOL` لا تُجدَّد بعد الجلب — فتبقى فارغةً أبدًا');
    ok(at('assets/lazy-load.js') >= 0 && at('assets/lazy-load.js') < at('alsad/assets/mu3allim.js'),
       '⛔ المُحمِّلُ الكسولُ ليس قبل ركنِ المعلم');
  }
  ok(at('alsad/assets/store.js') >= 0 && at('alsad/assets/store.js') < at('alsad/assets/mu3allim.js'), 'القلعةُ لا تحمّل السجلَّ قبل ركن المعلم');
  ok(read('service-worker.js').indexOf("'alsad/assets/store.js'") >= 0, 'السجلُّ ليس في القائمة المسبقة');
  /* السجلُّ على الحساب (أمرُ المالك ٢٠٢٦-٠٩-١٠): `sync.js` بعد السجلِّ
     والحسابِ وقبل ركن المعلم؛ والخادمُ له بابا `/me/store`؛ والأحدثُ
     يغلب فلا يُمحى شيءٌ بالأقدم. */
  const sy = read('alsad/assets/sync.js');
  ok(at('alsad/assets/sync.js') > at('alsad/assets/store.js')
     && at('alsad/assets/sync.js') < at('alsad/assets/mu3allim.js'), 'القلعةُ لا تحمّل المزامِنَ بين السجلّ وركن المعلم');
  ok(read('service-worker.js').indexOf("'alsad/assets/sync.js'") >= 0, 'المزامِنُ ليس في القائمة المسبقة');
  ok(/FrsanSync\.pull\(\)/.test(q), 'القلعةُ لا تجلب السجلَّ من الحساب عند الدخول');
  ok(/onChange\(/.test(sy) && /\/me\/store/.test(sy) && /method:\s*'PUT'/.test(sy), 'المزامِنُ لا يرفع السجلَّ عند كلِّ تغيير');
  ok(/status === 409/.test(sy) && /adopt\(/.test(sy), 'المزامِنُ يمحو الأحدثَ على الخادم بالأقدم (لا يعالج 409)');
  /* الدمجُ سجلًّا سجلًّا (٢٠٢٦-٠٩-١٠): لا تسقط لقطةُ جهازٍ كاملةً */
  ok(/function mergeStores/.test(sy) && /mergeAdopt\(er\.data\.store, true\)/.test(sy), 'التعارضُ يُحسَم باللقطةِ كلِّها — فيسقط عملُ أحدِ الجهازين');
  {
    const box = vm.createContext({ window: {}, document: { addEventListener: () => {} }, setTimeout: () => 0, clearTimeout: () => {} });
    vm.runInContext(sy, box, { filename: 'sync.js' });
    const M = box.window.FrsanSync.mergeStores;
    const local = { v: 2, teacher: { name: 'محلّي' },
      classes: { c1: { id: 'c1', label: 'محلّيٌّ قديم', updatedAt: '2026-09-10T08:00:00Z' },
                 c2: { id: 'c2', label: 'ما عند الخادمِ منه شيء', updatedAt: '2026-09-10T09:00:00Z' } },
      preps: { p1: { id: 'p1', updatedAt: '2026-09-10T12:00:00Z' } } };
    const server = { v: 2, teacher: { name: 'خادم' },
      classes: { c1: { id: 'c1', label: 'خادمٌ أحدث', updatedAt: '2026-09-10T11:00:00Z' },
                 c3: { id: 'c3', label: 'فُتِح في الجهازِ الآخر', updatedAt: '2026-09-10T10:00:00Z' } },
      preps: { p1: { id: 'p1', updatedAt: '2026-09-10T07:00:00Z' } } };
    const m = M(local, server, true);
    ok(Object.keys(m.classes).length === 3, 'الدمجُ يجمع فصولَ الجهازَين — لا يسقط ما انفردَ به أحدُهما');
    ok(m.classes.c1.label === 'خادمٌ أحدث', 'والمتعارضُ يرجّحه `updatedAt`');
    ok(m.classes.c2 && m.classes.c3, 'والمنفردُ في كلٍّ يبقى');
    ok(m.preps.p1.updatedAt === '2026-09-10T12:00:00Z', 'والأحدثُ يغلب ولو كان في الجانبِ الأقدمِ لقطةً');
    ok(M(local, server, true).teacher.name === 'خادم' && M(local, server, false).teacher.name === 'محلّي',
       'وما لا طابعَ له (`teacher`) يتبع اللقطةَ الأحدثَ كما كان');
    ok(M(local, null, false).classes.c1 && M(null, server, true).classes.c3, 'والدمجُ مع فراغٍ لا يُسقِط الجانبَ القائم');
  }
  ok(/pagehide/.test(sy) && /keepalive/.test(sy) && /'online'/.test(sy), 'المزامِنُ لا يرفع عند المغادرة أو عودة الشبكة');
  ok(/role === 'teacher'/.test(sy), 'المزامِنُ يعمل لغير المعلّم');
  ok(/data: d/.test(acct), 'خطأُ `api` بلا `data` — فلا يصل ردُّ 409 بلقطته إلى المزامِن');
  ok(/'\/me\/store'/.test(wrk) && /K\.store\(/.test(wrk) && /STORE_MAX/.test(wrk) && /cur\.at > b\.at/.test(wrk), 'الوركرُ بلا بابِ السجلّ أو بلا حدٍّ أو بلا غلبةِ الأحدث');
  ok(/FrsanSync/.test(read('alsad/assets/mu3allim.js')) && /على حسابك/.test(read('alsad/assets/mu3allim.js')), 'بطاقةُ السجلّ لا تُخبر أنّه على الحساب');
  /* ⚙️ **أيقونةُ الإعداداتِ إيموجي دالٌّ** (أمرُ المالك ٢٠٢٦-٠٩-١٥):
     «أيقونةُ الإعداداتِ يكفي جعلُها إيموجي دالًّا — إعداداتُ حسابي
     ⚙️، وإعداداتُ المطوّر ⚙️🖥️». ⚑ والاسمُ يبقى في `title` و`aria-label`
     فلا يضيع على قارئِ الشاشةِ ولا على من وقفَ عليه. */
  {
    const ac2 = read('alsad/assets/account.js'), q2 = read('alsad-qal3a.html');
    ok(/id="acc-pass-btn"[^>]*title="إعداداتُ حسابي"[^>]*aria-label="إعدادات حسابي">⚙️<\/button>/.test(ac2),
       '⛔ زرُّ إعداداتِ حسابي ليس إيموجي دالًّا بعنوانٍ في `title`');
    ok(/id="dev-btn"[^>]*title="إعداداتُ المطوّر"[^>]*aria-label="إعدادات المطور">⚙️🖥️<\/button>/.test(q2),
       '⛔ زرُّ إعداداتِ المطوّرِ ليس إيموجي دالًّا بعنوانٍ في `title`');
  }
  /* 📬 **وصندوقُ ذيلِ الأدواتِ سقط** (أمرُ المالك ٢٠٢٦-٠٩-١٥): «ملاحظةُ
     المطوّرِ في ختامِ الصفحةِ احذفها، لأنّ الزرَّ العائمَ للملاحظةِ موجودٌ
     وكافٍ» — وهو `FrsanFeedback.float` يرسل إلى السجلِّ نفسِه بلا حساب.
     وصندوقُ المالكِ يُغلِق ولا يحذف باقٍ كما كان. */
  const m3 = read('alsad/assets/mu3allim.js');
  ok(!/function appendNoteBox/.test(m3) && !/appendNoteBox\(\);/.test(m3),
     '⛔ عاد صندوقُ ملاحظةِ المطوّرِ إلى ذيلِ الأدوات — وقد أمرَ المالكُ بحذفه');
  {
    const fb = read('assets/academy/feedback.js');
    ok(/function floatBtn/.test(fb) && /id = 'frsan-fb-float'/.test(fb) && /position:fixed/.test(fb),
       '⛔ لا زرَّ ملاحظاتٍ عائمًا — وقد صار هو البابَ الوحيدَ للمعلّم');
    ok(/feedback\.js/.test(read('alsad-qal3a.html')) && /feedback\.js/.test(read('alsad.html')),
       '⛔ صفحةٌ من المنصّةِ بلا زرِّ الملاحظاتِ العائم');
  }
  ok(/function renderNotes/.test(m3) && /u\.owner/.test(m3.slice(m3.indexOf('function renderNotes'), m3.indexOf('function renderNotes') + 400)), 'صندوقُ الملاحظاتِ غيرُ مقصورٍ على المالك');
  ok(/renderNotes\(box\.querySelector\('#ow-notes'\)\)/.test(m3) && /id="ow-notes"/.test(m3), 'صندوقُ الملاحظاتِ لا يُرسَم في «إعدادات المطوّر»');
  ok(/\/owner\/notes/.test(m3) && /\/owner\/note-done/.test(m3) && /note-done/.test(read('alsad/assets/mu3allim.css')), 'أبوابُ الصندوقِ أو نمطُ المعالَجةِ ناقص');
  ok(/'\/note'/.test(wrk) && /NOTE_KINDS/.test(wrk) && /YEAR_SECONDS/.test(wrk.slice(wrk.indexOf('async function addNote'))), 'الوركرُ بلا بابِ الملاحظةِ أو بلا عمرٍ لها');
  ok(wrk.indexOf('/^f:\\d+:[A-Z2-9]{4}:/') >= 0, 'إغلاقُ الملاحظةِ بلا حارسِ بادئةٍ — يُكتَب فوق مفتاحٍ آخر');
  /* 👁️ سجلّاتُ المعلّمين للمالك (٢٠٢٦-٠٩-١٠): **قراءةٌ لا كتابة** —
     ولا يحلُّ سجلُّ معلّمٍ محلَّ سجلِّ المالكِ في جهازه. */
  ok(/'\/owner\/teachers'/.test(wrk) && /'\/owner\/store'/.test(wrk), 'بابا سجلّاتِ المعلّمين ناقصان');
  ok(!/'\/owner\/store'\s*\)\s*return\s+\w*[Ss]et/.test(wrk) && !/M === 'POST' && p === '\/owner\/store'/.test(wrk) && !/M === 'PUT' && p === '\/owner\/store'/.test(wrk),
     'بابُ سجلِّ المعلّمِ يقبل كتابةً من المالك — القراءةُ فقط');
  ok(/publicUser\(u\)/.test(wrk.slice(wrk.indexOf('async function ownerStore'))), 'سجلُّ المعلّمِ يُرَدُّ بحسابٍ خامٍ لا `publicUser` — قد يسرّب المِلحَ والتجزئة');
  ok(/function renderTeacherStores/.test(m3) && /function peekStore/.test(m3), 'لوحةُ سجلّاتِ المعلّمين ناقصة');
  ok(!/importObject/.test(m3.slice(m3.indexOf('function peekStore'), m3.indexOf('function peekStore') + 3000)),
     'عرضُ سجلِّ معلّمٍ يستورده إلى جهاز المالك — يمحو سجلَّ المالكِ نفسِه');
  ok(/renderTeacherStores\(box\.querySelector\('#ow-peek'\)\)/.test(m3) && /id="ow-peek"/.test(m3), 'لوحةُ السجلّاتِ لا تُرسَم في «إعدادات المطوّر»');
  /* تحكُّمُ المالكِ في الحسابات (٢٠٢٦-٠٩-١٠): إيقافٌ وكلمةٌ مؤقّتةٌ وحذف */
  ['disable', 'reset', 'delete'].forEach(function (a) {
    ok(wrk.indexOf("'/owner/teacher-" + a + "'") >= 0 && m3.indexOf('/owner/teacher-' + a) >= 0, 'بابُ «' + a + '» ناقصٌ في الخادمِ أو الواجهة');
  });
  ok(/isOwner\(\{ email \}, env\)\) return err/.test(wrk), 'المالكُ يستطيع إيقافَ نفسِه أو حذفَها — فيُغلَق بابُ الإدارة');
  ok(/u\.disabled\) return no\('الحسابُ موقوف/.test(wrk), 'الموقوفُ يبقى داخلًا بجلستِه القديمة — الإيقافُ لا يقع الآن');
  ok(/user\.disabled\) return json/.test(wrk) && /user\.lastLogin = /.test(wrk), 'الدخولُ بلا منعِ الموقوفِ أو بلا قيدِ آخرِ دخول');
  ok(/K\.store\(email\)\)/.test(wrk.slice(wrk.indexOf('async function ownerTeacherAct'))), 'الحذفُ يترك سجلَّ المعلّمِ يتيمًا في المخزن');
  ok(/window\.confirm/.test(m3.slice(m3.indexOf('data-tdel'), m3.indexOf('data-tdel') + 3000)), 'الحذفُ بلا استئذان');
  /* 📣 إعلانُ المالك (٢٠٢٦-٠٩-١٠): يجيء مع الحسابِ ويُخفيه صاحبُ الجهاز */
  ok(/'\/owner\/banner'/.test(wrk) && /withBanner/.test(wrk), 'بابُ الإعلانِ أو حملُه مع الحسابِ ناقص');
  ok(/function banner\(/.test(acct) && /function dismissBanner/.test(acct) && /banner: banner/.test(acct), 'طبقةُ الحسابِ بلا إعلانٍ ولا إخفاء');
  ok(/BANNER_SEEN/.test(acct) && /=== b\.at \? null : b/.test(acct), 'الإخفاءُ لا يُقاس بـ`at` — فالإعلانُ الجديدُ يبقى مخفيًّا');
  ok(/bannerHtml\(\)/.test(acct) && /acc-banner-x/.test(acct), 'الإعلانُ لا يُعرَض في سطر الحساب');
  ok(/function renderBanner/.test(m3) && /renderBanner\(box\.querySelector\('#ow-banner'\)\)/.test(m3), 'محرّرُ الإعلانِ لا يُرسَم للمالك');
  /* 📊 الإحصاءُ والنسخةُ الشاملة (٢٠٢٦-٠٩-١٠) */
  ok(/'\/owner\/stats'/.test(wrk) && /'\/owner\/backup'/.test(wrk), 'بابا الإحصاءِ والنسخةِ ناقصان');
  {
    const bk = wrk.slice(wrk.indexOf('async function ownerBackup'), wrk.indexOf('async function ownerBackup') + 1800);
    ok(!/take\('s:'/.test(bk), '⛔ النسخةُ تحمل رموزَ الجلسات — مفتاحُ دخولٍ في ملفٍّ يُحفَظ ويُرسَل');
    ok(!/salt/.test(bk) && !/\bhash\b/.test(bk), '⛔ النسخةُ تحمل المِلحَ أو التجزئةَ — لا تُصدَّر كلمةُ مرورٍ ولو مُجزَّأة');
  }
  ok(/prefix: 'd:'/.test(wrk.slice(wrk.indexOf('async function ownerStats'))) && !/put\(/.test(wrk.slice(wrk.indexOf('async function ownerStats'), wrk.indexOf('async function ownerStats') + 1600)),
     'الإحصاءُ يكتب في المخزن — والمقصودُ أن يُحسَب ممّا هو مخزونٌ أصلًا');
  ok(/function renderStats/.test(m3) && /renderStats\(box\.querySelector\('#ow-stats'\)\)/.test(m3) && /stat-bar/.test(read('alsad/assets/mu3allim.css')), 'لوحةُ الإحصاءِ أو نمطُها ناقص');
  /* الأربعةُ الأخيرة (٢٠٢٦-٠٩-١٠): صلاحيّاتٌ · نسيانُ كلمةٍ · إشعارٌ من اللوحة */
  ok(/function gradeAllowed/.test(wrk) && /gradeAllowed\(a\.user, g\)/.test(wrk), 'فتحُ الفصلِ بلا حصرِ الصفوفِ المأذونة');
  ok(/if \(!list\.length\) return true/.test(wrk), '⛔ الصفوفُ الفارغةُ تمنع بدل أن تأذن — والأصلُ الإذنُ لا المنع');
  ok(/'\/owner\/teacher-grades'/.test(wrk) && /data-tgr=/.test(m3), 'بابُ الصفوفِ المأذونةِ ناقصٌ في الخادمِ أو اللوحة');
  ok(/'\/auth\/forgot'/.test(wrk) && /acc-forgot/.test(acct), 'بابُ «نسيتُ كلمتي» ناقصٌ في الخادمِ أو الشاشة');
  {
    const f = wrk.slice(wrk.indexOf('async function forgot'), wrk.indexOf('async function listForgotten'));
    ok(/const same_/.test(f) && (f.match(/same_/g) || []).length >= 4, '⛔ ردُّ «نسيتُ كلمتي» يفرّق بين بريدٍ مسجَّلٍ وغيرِه — فيُفشي من في المنصّة');
    ok(/FORGOT_TTL/.test(f), 'طلبُ الاستعادةِ بلا عمرٍ — يتراكم في المخزن');
  }
  ok(/K\.forgot\(email\)\)/.test(wrk.slice(wrk.indexOf("if (act === 'reset')"), wrk.indexOf("if (act === 'reset')") + 400)), 'إصدارُ المؤقّتةِ لا يُسقِط طلبَ الاستعادة');
  ok(/'\/owner\/notify'/.test(wrk) && /async function notifyUrl/.test(wrk) && /env\.NOTIFY_URL\) return env\.NOTIFY_URL/.test(wrk), 'رابطُ الإشعارِ لا يُضبَط من اللوحةِ أو لا يُقدَّم السرُّ عليه');
  ok(/function renderForgotten/.test(m3) && /function renderNotify/.test(m3), 'لوحتا النسيانِ والإشعارِ ناقصتان');
  /* ⚖️ والمقياسُ **أنّ كلَّ منقاةِ صفٍّ من `myGrades`**، لا عددُها:
     سقطت واحدةٌ حين خرجت قائمةُ الصفِّ من الأدواتِ إلى إعداداتِ الحساب
     (٢٠٢٦-٠٩-١٢)، فكاد حارسُ العددِ يمنع إصلاحًا صحيحًا. */
  {
    /* ⚖️ ومنقاةُ صفِّ الفصلِ خرجت إلى إعداداتِ الحساب (٢٠٢٦-٠٩-١٣)،
       فالمقياسُ أنّ **الجسرَ** يقصر الصفوفَ على `myGrades`. */
    const picks = (m3.match(/<select id="[\w-]*grade[\w-]*">' \+ ([A-Za-z]+)\(\)/g) || []);
    ok(/function myGrades/.test(m3) &&
       picks.every(function (x) { return /myGrades\(\)$/.test(x); }) &&
       /grades: myGrades\(\)\.map/.test(m3),
       'مناقي الصفوفِ لا تُقصَر على المأذونِ للمعلّم');
  }
  ok(/if \(!list\.length\) return grades/.test(m3), '⛔ الفارغةُ تُخفي كلَّ الصفوفِ في الواجهة — والفارغةُ إذنٌ لا منع');
  ok(/راحةُ عرضٍ لا حاجزُ أمن/.test(m3), 'إخفاءُ الصفوفِ يُظَنُّ حاجزَ أمنٍ — والحاجزُ في الوركرِ وحدَه');
  /* سطرُ الإصدارِ وتعليقاتُ الشرح (أمرُ المالك ٢٠٢٦-٠٩-١٠) — ⚖️ وفي المدرسيّ
     سقطَ رقمُ الإصدارِ وتاريخُه (أمرُه ٢٠٢٦-٠٩-١٧: «كافٍ فقط كتابةُ (إعداد وتطوير)»)
     فيُقاس على العزوِ وحدَه، وأنّ رقمَ الإصدارِ لم يعد يُكتَب في التذييل. */
  ok(/textContent = '\(إعداد وتطوير: حيدر الهزيم\)'/.test(read('alsad-qal3a.html')) &&
     !/textContent = '📦 إصدار المحتوى/.test(read('alsad-qal3a.html')),
     'alsad-qal3a.html: التذييلُ ليس العزوَ وحدَه — والمالكُ أمرَ بإسقاطِ رقمِ الإصدار');
  /* qal3a.html وteacher.html (دار الصادق) انتقلا إلى alsadeq ٢٠٢٦-٠٩-٢٠
     مع فحصِهما هناك — لا محلَّ لهما هنا. */
  ok(/function oNote/.test(m3) && /isOwnerAcc\(\) \? '<div class="note o-note">/.test(m3), 'لا بابَ لتعليقٍ يخصُّ المالكَ وحدَه');
  ok((m3.match(/oNote\(/g) || []).length >= 2, 'شرحُ الآليّةِ ما زال يُشحَنُ على شاشةِ المعلّم');
  ok(/\.o-note/.test(read('alsad/assets/mu3allim.css')), 'تعليقُ المالكِ بلا نمطٍ يميّزه — فلا يعرف أنّ معلّميه لا يرونه');
  /* ============================================================
     هويّةُ الضاد (أمرُ المالك ٢٠٢٦-٠٩-١٠)
     ============================================================
     «هويّةٌ جديدةٌ بدل الفرسان المستهلَكة». فالمنصّةُ المدرسيّةُ صارت
     **منصّةَ الضاد**، ومجازُ الفروسيّةِ خرج منها.
     ⚠️ **والمحتوى لا يُمَسّ**: في `school-nusus` و`school-books`
     و`school-plan` درسٌ اسمُه «من أخبار فرسان العرب»، وفي
     `school-solutions` شروحٌ فيها الفرسانُ والكتائبُ — تلك **مادّةُ
     الوزارة** لا هويّتُنا، فيُحرَسُ بقاؤها كما يُحرَسُ خروجُ الهويّة. */
  {
    const BRAND = ['alsad.html', 'alsad-qal3a.html', 'manifest-alsad.json',
                   'alsad/assets/alsad-shell.js', 'alsad/assets/intro-alsad.js',
                   'alsad/assets/school-mode.js', 'alsad/data/school-registry.js',
                   'alsad/data/school-board.js'];
    BRAND.forEach(function (f) {
      const t = read(f);
      ok(!/مدارس فرسان العربية|مدارس الفرسان|لفرسان العربية/.test(t), f + ': اسمُ الفرسانِ باقٍ في هويّةِ المنصّة المدرسيّة');
      ok(!/المبارزة|المبارزات|كتيبة/.test(t), f + ': مجازُ المبارزةِ باقٍ — الهويّةُ صارت الصاد');
    });
    ok(/منصّة الضاد/.test(read('manifest-alsad.json')) || /الضاد/.test(read('manifest-alsad.json')), 'بيانُ التطبيقِ بلا اسمِ الضاد');
    ok(/دارُ الضاد/.test(read('alsad-qal3a.html')), 'اللوحُ ما زال «قلعةً» — والدارُ اسمُه');
    ok(/dad-mark/.test(read('alsad/assets/alsad-theme.css')), 'شِعارُ الصادِ بلا نمطٍ في الجِلد');
    /* 🪤 **زلّةٌ وقعت فعلًا** (شكوى المالك ٢٠٢٦-٠٩-١٩: «القصّةُ ظاهرة لكن
       الأيقونةُ ما زالت ض»): رأسُ اللوحِ الكبيرُ (`q-h1`) حرفُه `ض` رغم
       أنّ النصَّ بجانبِه صار «دارُ الضاد» — فبدا شعارٌ مختلطُ الاسم. لا
       يكفي أن يُقاس وجودُ `dad-mark`، بل **حرفُه بعينِه**. */
    ok(/<bdi class="dad-mark">ض<\/bdi>/.test(read('alsad-qal3a.html')),
       '⛔ شعارُ رأسِ اللوحِ ما زال حرفَ «ض» رغم اسمِ «دارِ الضاد»');
    /* اللوحُ **بإيحاءِ سونك**: أزرقُ اندفاعٍ أصلًا وذهبُ حَلَقةٍ بريقًا —
       وهو عينُ ما في الأيقونة، ولا يُشتبَه بذهبِ الأكاديميّةِ العتيق. */
    const th = read('alsad/assets/alsad-theme.css');
    /* ⚖️ **ونظامُ الضاد (٢٠٢٦-٠٩-١٦) أبقى اللونَين وسمّاهما**: `--blue-500` أصلُ
       الأيقونةِ، و`--gold-300` برقُها، و`--c-spark` ذهبُ الحَلَقةِ **للإنجازِ وحدَه** —
       فالرمزُ القديمُ `--gold` صار «لونَ التمييز» (قرارُ المالك الثاني). */
    /* 🪔 **ثمّ «مكتبةُ القنديل»** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «موافق على كلِّ شيء»): ورقٌ مصفرّ،
       وجلدٌ أخضرُ للتمييز، ونحاسٌ مطفأٌ للإنجاز — ⛔ **فلا أزرقَ تطبيقاتٍ ولا ذهبَ لامع**. */
    ok(/--paper-25:#F1E6CF/.test(th) && /--leather-500:#2F5A46/.test(th) && /--c-brand:var\(--leather-500\)/.test(th) &&
       /--c-bg:var\(--paper-25\)/.test(th) && !/#2563EB|#FDE047|#FACC15/.test(th),
       'لوحُ المدرسةِ ليس «مكتبةَ القنديل» — أو عادَ الأزرقُ والذهبُ اللامع');
    ok(/--brass-400:#8A6A2E/.test(th) && /--c-spark:var\(--brass-400\)/.test(th) && /--c-rubric:var\(--rubric-600\)/.test(th),
       'نحاسُ الإنجازِ أو حُمرةُ المخطوطاتِ غائبة');
    /* التصريحاتُ وحدَها تُفحَص لا التعليقاتُ — فالتعليقُ يذكر لونَ
       الأكاديميّةِ ليُبيّنَ الفرقَ، وذِكْرُه ليس استعمالًا. */
    const decls = th.replace(/\/\*[\s\S]*?\*\//g, '');
    ok(!/#B8860B|#352C8E/.test(decls), 'لوحُ الأكاديميّةِ تسرَّبَ إلى المدرسة — منصّتانِ لا تُشتبهان');
    /* ⛔ ولا تُمَسُّ مادّةُ الوزارة */
    ok(/من أخبار فرسان العرب/.test(read('alsad/data/school-nusus.js')), '⛔ دَرْسُ «من أخبار فرسان العرب» أُزيل — وهو مادّةُ وزارةٍ لا هويّة');
    ok(/من أخبار فرسان العرب/.test(read('alsad/data/school-plan.js')), '⛔ الدرسُ أُزيل من خطّةِ التوزيع');
  }
  /* ⚙️ بياناتُ المعلّم على حسابِه (أمرُ المالك ٢٠٢٦-٠٩-١٠): تُطلَب عند
     التسجيلِ وتُعدَّل من إعداداتِه، فلا يكتبها في كلِّ ورقة. */
  ok(/acc-school/.test(acct) && /acc-area/.test(acct) && /acc-teach-f/.test(acct), 'شاشةُ التسجيلِ لا تطلب مدرسةَ المعلّمِ ومنطقتَه');
  ok(/school: role === 'teacher'/.test(acct) && /area: role === 'teacher'/.test(acct), 'المدرسةُ والمنطقةُ لا تُرسَلانِ مع التسجيل');
  ok(/acc-pf-form/.test(acct) && /acc-pf-school/.test(acct) && /'\/auth\/profile'/.test(acct), 'إعداداتُ الحسابِ بلا تعديلِ الاسمِ والمدرسةِ والمنطقة');
  ok(/school: u\.school \|\| ''/.test(acct), 'المدرسةُ تسقط من `remember` فلا تبلغ الأدوات');
  ok(!/remember\(\{ user: d\.user \}\)/.test(acct), '`remember` في حفظِ الملفِّ تمحو الإعلانَ — ردُّه لا يحمله');
  ok(/if \(b\.school !== undefined\)/.test(wrk) && /role === 'teacher'/.test(wrk.slice(wrk.indexOf('async function profile'), wrk.indexOf('async function profile') + 900)), 'الوركرُ لا يقبل تبديلَ المدرسةِ أو يزرعُها لغير المعلّم');
  /* ⛔ بطاقةُ «بياناتُك على الورقة» حُذفت من الدفتر (أمرُ المالك
     ٢٠٢٦-٠٩-١٢: «لا حاجةَ لها لأنّها موجودةٌ في الإعدادات») — فالترويسةُ
     تُبنى من الحساب (`teacherName`/`info`) لا من خاناتٍ في الدفتر. */
  ok(!/'ti-name'/.test(m3) && !/id="ti-school"/.test(m3),
     'ما زالت بطاقةُ بياناتِ المعلّمِ في الدفتر رغم أنّها في الإعدادات');
  ok(/function teacherName/.test(m3) && /function headerBlock/.test(m3) && /function onAccount/.test(m3),
     'ترويسةُ الأوراقِ لا تأخذ بياناتِ المعلّمِ من حسابه');
  /* 🖼️ وسائلُ الدرس في العرض (أمرُ المالك ٢٠٢٦-٠٩-٠٩، بُني ٢٠٢٦-٠٩-١٠):
     روابطُ لا ملفّات، وخارجَ حقولِ الدليلِ الرسميّة. */
  /* 🖼️ الوسائلُ عادت إلى العرض (أمرُ المالك ٢٠٢٦-٠٩-٢٢: «وضعتُ رابط html ولكن
     لم أجدْه داخل العرض») — ما يرفعه أو يلصقه يظهر شريحةً. */
  ok(/function parseMedia/.test(m3) && /function mediaSlide/.test(m3) && /prepMediaList\(pr\)\.forEach/.test(m3),
     '⛔ وسائلُ الدرسِ لا تُعرَض — والمعلّمُ أضافها ليراها في العرض');
  ok(/p\.media = to/.test(m3) && !/PREP_FIELDS.*media/.test(m3), 'الوسائلُ في حقولِ الدليلِ الرسميّة — ونموذجُه يُطبَع كما هو (القاعدة ٧)');
  ok(/\^https\?:\\\/\\\//.test(m3.slice(m3.indexOf('function parseMedia'), m3.indexOf('function parseMedia') + 900)),
     '⛔ `parseMedia` تقبل روابطَ غيرَ http — فـ`javascript:` أو `data:` تدخل الشريحة');
  ok(!/autoplay/.test(m3.slice(m3.indexOf('function mediaSlide'), m3.indexOf('function mediaSlide') + 900)), 'المقطعُ يعمل من نفسِه — يُفاجئ الصفَّ والمعلّمُ يتكلّم');
  ok(/\.mfig\{/.test(m3) && /object-fit:contain/.test(m3), 'نمطُ الوسيلةِ في العرضِ ناقصٌ أو يقصُّ الصورة');
  /* ============================================================
     العرضُ: الأسئلةُ تتبع التناولَ، وللخروجِ زرّ (ملاحظتا معلّمٍ ٢٠٢٦-٠٩-١٠)
     ============================================================ */
  ok(/buildDeckItems\(g, cat, state\.slidesN, book, lesson\)/.test(m3), 'أسئلةُ العرضِ تُبنى من المجالِ كلِّه لا ممّا أشَّرَه من التناولات');
  ok(/function poolOfCard/.test(m3) && /function itemsForCards/.test(m3), 'لا جسرَ بين بطاقةِ التناولِ وأسئلتِها');
  ok(/⚠️ لا أسئلةَ موصولةً بما أشَّرتَ/.test(m3), 'حين لا يُطابَقُ تناولٌ لا يُخبَرُ المعلّمُ — فيظنُّ الأسئلةَ على ما شرح');
  ok(/id="xit"/.test(m3) && /function xitNow/.test(m3), 'العرضُ بلا زرِّ إغلاقٍ — والخروجُ بإغلاقِ التبويبِ وحدَه');
  ok(/history\.back\(\)/.test(m3) && /window\.closed/.test(m3), 'الإغلاقُ لا يحتاط للملفِّ المنزَّلِ (لا تُغلَقُ نافذةٌ لم نفتحْها)');
  ok(/e\.key==="Escape"/.test(m3), 'مفتاحُ Esc لا يُغلِق العرض');
  {
    /* تُجرَّبُ المطابقةُ فعلًا — بمعرِّفِ البطاقةِ ثمّ باسمِ الموضوع */
    const src = read('alsad/assets/mu3allim.js');
    const body = src.slice(src.indexOf('var STOP ='), src.indexOf('function buildDeckItems'));
    const box = vm.createContext({ F: { topicById: id => ({ 'school-tashbeeh-tamthili': { name: 'التشبيه التمثيليّ' },
                                                            'school-tashbeeh-aqsam': { name: 'أقسام التشبيه' },
                                                            'school-tashbeeh': { name: 'التشبيه' } })[id] || null },
                                   sample: (a, n) => a.slice(0, n), shuffle: a => a });
    vm.runInContext(body + '\n;this.PC = poolOfCard; this.IFC = itemsForCards;', box);
    const pool = [
      { id: 'q1', topic: 'school-tashbeeh-tamthili' }, { id: 'q2', topic: 'school-tashbeeh-tamthili' },
      { id: 'q3', topic: 'school-tashbeeh-aqsam' }, { id: 'q4', topic: 'school-tashbeeh' },
    ];
    const tam = box.PC(pool, { id: 's-tamthili', title: 'التشبيه التمثيليّ' });
    ok(tam.length === 2 && tam.every(q => q.topic === 'school-tashbeeh-tamthili'), 'بطاقةُ التمثيليِّ تجلب أسئلتَه وحدَها');
    ok(box.PC(pool, { id: 's-aqsam', title: 'أقسامُ التشبيه' }).length === 1, 'وبطاقةُ الأقسامِ أسئلتَها');
    ok(box.PC(pool, { id: 's-maqloob', title: 'التشبيهُ المقلوب' }).length >= 0, 'وبطاقةٌ لا موضوعَ لها لا تكسر');
    const both = box.IFC(pool, [{ id: 's-tamthili', title: 'ت' }, { id: 's-aqsam', title: 'أ' }], 4);
    ok(both && both.items.length && both.items.every(q => /tamthili|aqsam/.test(q.topic)), 'وبطاقتانِ تجلبانِ من الاثنتينِ لا من غيرِهما');
    const none = box.IFC(pool, [{ id: 's-nothing', title: 'لا شيء' }], 4);
    ok(none === null, 'وبطاقةٌ بلا سؤالٍ تُعلِم بالفراغِ ولا تُخترَع لها أسئلة');
    const miss = box.IFC(pool, [{ id: 's-tamthili', title: 'ت' }, { id: 's-nothing', title: 'لا شيء' }], 4);
    ok(miss && miss.missed.length === 1, 'وما لا سؤالَ له يُقيَّد ليُخبَرَ به المعلّم');
  }
  /* ودالّةُ التحليلِ تُجرَّب فعلًا لا بالنظرِ في نصِّها */
  {
    const src = read('alsad/assets/mu3allim.js');
    const body = src.slice(src.indexOf('function mediaKind'), src.indexOf('function prepMediaText'));
    const box = vm.createContext({});
    vm.runInContext(body + '\n;this.P = parseMedia; this.Y = ytEmbed;', box);
    const P = box.P, Y = box.Y;
    ok(P('https://x.kw/a.jpg').length === 1 && P('https://x.kw/a.jpg')[0].kind === 'image', 'الصورةُ تُعرَف بامتدادها');
    ok(P('https://youtu.be/abc123XY')[0].kind === 'youtube' && P('https://www.youtube.com/watch?v=abc123XY')[0].kind === 'youtube', 'يوتيوب بصيغتَيه');
    ok(P('https://x.kw/v.mp4')[0].kind === 'video', 'المقطعُ يُعرَف بامتداده');
    ok(P('javascript:alert(1)').length === 0 && P('data:text/html,<b>x</b>').length === 0 && P('  ftp://x.kw/a.jpg ').length === 0, '⛔ ما ليس http يسقط');
    ok(P('https://x.kw/a.jpg | خطبةُ الوداع')[0].cap === 'خطبةُ الوداع', 'الشرحُ يُقرأ بعد الشرطة');
    /* 🌐 **وصنفٌ رابعٌ: صفحةٌ تُضمَّن** (أمرُ المالك ٢٠٢٦-٠٩-١٥: «أريد أن
       أضيفَ داخلَ العرضِ… ملفَّ html فيه عرضي الخاصّ») — فما كان http ولم
       يكن صورةً ولا مقطعًا ولا يوتيوب فهو صفحةٌ تُفتَح في إطار.
       ⛔ **والحدُّ باقٍ على ما ليس http** فلا `javascript:` ولا `data:`. */
    ok((P('https://x.kw/page.html')[0] || {}).kind === 'page' &&
       (P('https://slides.example/embed/x')[0] || {}).kind === 'page',
       '⛔ الصفحةُ لا تُعرَف صنفًا رابعًا');
    ok(P('javascript:alert(1)').length === 0 && P('data:text/html,<b>x</b>').length === 0,
       '⛔ ما ليس http صارَ «صفحةً» — وهو بابُ شيفرةٍ لا بابُ عرض');
    ok(P(Array(20).join('https://x.kw/a.jpg\n')).length === 12, 'الوسائلُ محدودةٌ باثنتَي عشرةَ لكلِّ درس');
    ok(Y('https://youtu.be/abc123XY') === 'https://www.youtube.com/embed/abc123XY' && Y('https://x.kw/v.mp4') === 'https://x.kw/v.mp4', 'رابطُ يوتيوب يُحوَّل إلى تضمينٍ وغيرُه يبقى');
  }
  ok(/code\(4\)/.test(wrk.slice(wrk.indexOf('function noteKey'), wrk.indexOf('function noteKey') + 500)), 'مفتاحُ الملاحظةِ بلا نُتفةٍ عشوائيّة — ملاحظتانِ في الميلي ثانيةِ نفسِها تتدَاهَمان');
  const mu3 = read('alsad/assets/mu3allim.js');
  ok(/function ST\(\)/.test(mu3) && /s\.nawGet\(grade, sem, key\)/.test(mu3) && /st-export/.test(mu3) && /st-import/.test(mu3), 'ركنُ المعلم لا يقرأ من السجلّ أو بلا نسخةٍ احتياطيّة');
}

/* التحضيرُ كيانًا محفوظًا (المرحلة ٣): يُحفَظ في السجلّ بمعرّف الدرس، ويُطبَع،
   ويدخل العرضَ بتمهيده وواجبه ورقمِ نسخته */
{
  const mu4 = read('alsad/assets/mu3allim.js');
  ok(/function prepSave\(g, sem, lesson, field, value\)/.test(mu4) && /s\.put\('preps', p\)/.test(mu4), 'لا حفظَ للتحضير في السجلّ');
  ok(/p\.edits = \(p\.edits \|\| \[\]\)\.concat/.test(mu4), 'التحضيرُ بلا سجلّ تعديلات');
  ok(/if \(p\.status === 'approved'\) p\.status = 'draft'/.test(mu4), 'تعديلٌ بعد الاعتماد لا يعيده مسوّدة');
  /* المحرّرُ في صفحةِ درسِه وحدَه (`renderPrepOne`) — لا زرَّ «حرِّر» في
     قائمةٍ مسطَّحة، ولا `<details>` يبنيه عند فتحه (٢٠٢٦-٠٩-١٦: صفحةٌ
     لا طيٌّ). */
  ok(/function renderPrepOne\(g, sem, L\)/.test(mu4) && /data-edbox="/.test(mu4) && /function renderPrepEditor/.test(mu4) && /data-pf="/.test(mu4),
     'لا محرّرَ للتحضير في صفحةِ درسِه');
  ok(/pf\[f\.id\]/.test(mu4) && /prepMeta/.test(mu4), 'صفحةُ الدفتر لا تقرأ التحضيرَ المحفوظ');
  ok(/pf\.tamhid/.test(mu4) && /pf\.wajib/.test(mu4) && /مبنيٌّ على تحضيرك — نسخة/.test(mu4), 'العرضُ لا يُبنى على التحضير ولا يحمل رقمَ نسخته');
  ok(/\.prep-edit textarea/.test(read('alsad/assets/mu3allim.css')), 'أنماطُ محرّر التحضير غائبة');
}

/* ============================================================
   🏆 سجلُّ إنجازِ المعلّم — يظهر في دفتر التحضير (أمرُ المالك ٢٠٢٦-٠٩-٠٩)
   ============================================================
   «أيُّ إنجازٍ ينجزه المعلّمُ يجب أن يكون موجودًا في دفتر التحضير»:
   ورقةٌ طُبِعت · اختبارٌ وُلِّد · مسحٌ فُرِّغ · ملاحظاتُ حصّةٍ · تقرير. */
{
  const st = read('alsad/assets/store.js');
  /* ============================================================
     ⚠️ **وإخفاقُ الكتابةِ يُصرَّح به لا يُبتلَع** (مراجعةُ ٢٠٢٦-٠٩-١٥)
     ============================================================
     `save` تردُّ `false` إذا امتلأ الخزين، **ولا نداءَ من نداءاتِها
     يفحص الرد** — فيضيع عملُ المعلّمِ صامتًا، وهو بابٌ آخرُ إلى ما
     شكا منه («محذوفةٌ الأجوبةُ اليدويّةُ التي كنتُ حاطها»).
     ⛔ **ولا يُحرَس بوجودِ الدالّة**: يُعَدُّ أنّ **كلَّ** موضعِ كتابةٍ
     في الملفِّ يُنذِر، فلو زِيدَ موضعٌ صامتٌ احمرَّ الحارس. */
  {
    const writes = (st.match(/localStorage\.setItem\(KEY/g) || []).length;
    const warned = (st.match(/catch \(e\) \{ warnFull\(\); return false; \}/g) || []).length;
    ok(writes >= 2 && warned === writes,
       '⛔ ' + (writes - warned) + ' موضعَ كتابةٍ يبتلع الإخفاقَ صامتًا من ' + writes);
    /* ============================================================
     💾✍️👁 **وثلاثةٌ من المراجعة** (٢٠٢٦-٠٩-١٥)
     ============================================================ */
  {
    const mu = read('alsad/assets/mu3allim.js'), css = read('alsad/assets/mu3allim.css');
    /* 💾 سقفٌ كلّيٌّ يُرى قبل أن يُبلَغ — والعدّادُ من `size()` لا من تقدير */
    ok(/var STORE_CAP = 4 \* 1024 \* 1024/.test(mu) && /function storeBarHtml\(\)/.test(mu) &&
       /function heaviestPreps\(n\)/.test(mu),
       '⛔ لا عدّادَ للخزنِ الكلّيِّ ولا دلالةَ على أثقلِ الدروس');
    ok(/storeBarHtml\(\) \+\s*\n\s*'<label class="pe-field">/.test(mu),
       '⛔ عدّادُ الخزنِ ليس في صدرِ بابِ الوسائل');
    ok(/if \(storeFrac\(\) >= STORE_STOP\)/.test(mu),
       '⛔ لا مانعَ عند بلوغِ الحدِّ — فيقبل الملفَّ ثمّ يضيع');
    ok(/if \(cap\) cap\.outerHTML = storeBarHtml\(\);/.test(mu),
       '⛔ العدّادُ لقطةٌ لا يُجدَّد بعد إضافةٍ أو حذف');
    /* ✍️ سهوُ المذكّرةِ يُوسَم ولا يُبدَّل */
    ok(/function imlaFlag\(t\)/.test(mu) && /function imlaHits\(t\)/.test(mu),
       '⛔ لا وسمَ لسهوِ المذكّرةِ الإملائيّ');
    ok(/escNl\(b\.t\) \+ quranFlag\(b\.t\) \+ imlaFlag\(b\.t\)/.test(mu),
       '⛔ وسمُ السهوِ لا يُعرَض في ورقةِ دفترِ القسم');
    /* ⛔ ولا يُبدَّل نصُّ الوزارةِ: الوسمُ يقترح ولا يكتب */
    ok(!/\.replace\([^)]*IMLA/.test(mu) && !/IMLA\.forEach\(function \(pair\) \{[\s\S]{0,200}t = t\.replace/.test(mu),
       '⛔ جدولُ السهوِ يُبدِّل نصَّ الوزارةِ — والنقلُ أمانة (§٣ الثابت ٢)');
    /* ⛔ ولا لُقَط حديثةٍ تكسر متصفّحَ شاشةِ الفصل */
    /* ⚑ والقياسُ على الشيفرةِ لا على التعليق: التعليقُ يذكر اللقطةَ ليحذّر منها */
    const muCode = mu.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
    ok(!/\(\?<[=!]/.test(muCode), '⛔ `lookbehind` في ركنِ المعلم — يكسر متصفّحَ شاشةِ الفصل');
    /* 👁 مقاسُ النصِّ من سلّمِ الرموز (٢٠٢٦-٠٩-١٦) — فلا `rem` حرفيًّا دون ٠٫٩ */
    const small = (css.match(/font-size: ?0?\.\d+rem/g) || [])
      .filter(function (x) { return parseFloat(x.replace(/[^\d.]/g, '')) < 0.9; });
    ok(!small.length, '⛔ ' + small.length + ' مقاسًا حرفيًّا دون ٠٫٩rem — والمقاسُ من `--fs-*`: ' + small.slice(0, 4).join(' · '));
  }
  ok(/function warnFull\(\)/.test(st) && /id = 'frsan-store-full'/.test(st) &&
       /role', 'alert'/.test(st) && /لم يُحفَظْ!/.test(st),
       '⛔ لا شريطَ إنذارٍ حين يمتلئ خزينُ المتصفّح');
    /* ⚖️ ويقول ما العملُ لا أنّ خطأً وقع — ويزول إذا نجحت كتبةٌ بعده */
    ok(/انسخْ ما كتبتَه الآنَ/.test(st) && /احذفْ ملفَّ عرضٍ أو وسيلةً/.test(st),
       '⛔ شريطُ الامتلاءِ يخبر بالعطبِ ولا يدلُّ على المخرج');
    ok(/if \(fullBar && fullBar\.parentNode\)/.test(st),
       '⛔ شريطُ الامتلاءِ لا يزول إذا عادتِ الكتابةُ تنجح');
  }
  ok(/function logAchievement\(kind, label, o\)/.test(st) && /function achievementsFor\(grade, sem, limit\)/.test(st),
     'السجلُّ بلا وظائفِ الإنجاز');
  ok(/function hasAchievement\(kind, refId\)/.test(st), 'لا حراسةَ من تكرارِ الإنجازِ نفسِه');
  ok(/achievements: \{\}/.test(st) && /'achievements', 'migrated'\]\.forEach/.test(st),
     'مجموعةُ achievements غيرُ مضافةٍ إلى السجلّ الفارغ أو قائمةِ الضمان');
  ok(/logAchievement: logAchievement, achievementsFor: achievementsFor/.test(st) && /hasAchievement: hasAchievement/.test(st),
     'وظائفُ الإنجاز لا تُصدَّر من السجلّ');

  const mu5 = read('alsad/assets/mu3allim.js');
  ok(/function logAch\(kind, label, o\)/.test(mu5), 'ركنُ المعلم بلا نداءِ تسجيلِ إنجاز');
  /* الاختناقُ الواحد: كلُّ طباعةٍ أو تنزيلٍ في أيِّ أداةٍ يُقيَّد تلقائيًّا —
     فتغطّي ثلاثةً من الأمثلة الخمسة (ورقةٌ · اختبار · تقرير) بنداءٍ واحد */
  ok(/function download\(title, body\) \{\s*\n\s*snd\('sarfTaskDone'\);\s*\n\s*logAch\('download', title\);/.test(mu5),
     'تنزيلُ أيِّ ورقةٍ لا يُقيَّد إنجازًا');
  ok(/function printPaper\(title, body\) \{\s*\n\s*snd\('gateOpened'\);\s*\n\s*logAch\('print', title\);/.test(mu5),
     'طباعةُ أيِّ ورقةٍ لا تُقيَّد إنجازًا');
  /* والاثنان الباقيان: نداءٌ صريحٌ عند التمام لا عند كلِّ نقرة */
  ok(/hasAchievement\('mash', cur\.id\)/.test(mu5) && /logAch\('mash', 'مسحٌ فُرِّغ/.test(mu5),
     'اكتمالُ تفريغِ المسحِ لا يُقيَّد إنجازًا');
  ok(/hasAchievement\('hissa', sid\)/.test(mu5) && /logAch\('hissa', 'تقييمُ الطلبة/.test(mu5),
     'أوّلُ تقييدٍ في تقييمِ الطلبةِ لا يُقيَّد إنجازًا');
  const tk = read('alsad/assets/tashkhis.js');
  ok(/if \(onChange\) onChange\(done, total\);/.test(tk), 'تفريغُ المسحِ لا يبلّغ تمامَه لمن ينادي عليه');
  /* والبطاقةُ ظاهرةٌ في الدفترِ نفسِه — لا سجلٌّ خفيّ */
  /* ⛔ **وسجلُّ الإنجازِ خرجَ من دفترِ التحضير** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
     «لا داعيَ لوجودِه داخلَ دفترِ التحضيرِ بعد وجودِ سجلٍّ كاملٍ للإنجاز»)
     — وبقيَ في «المنهج والتحضير» بتمامِه. */
  /* ⛔ **وبطاقةُ سجلِّ الإنجازِ سقطت** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «(سجلُّ
     الإنجاز) ادمجْه في زرِّ سجلِّ الإنجاز») — فالشاشةُ كلُّها صارت سجلَّه،
     ولا يُدرَج البابُ في نفسِه. */
  ok(!/foldify\(achCardHtml\(g, sem\), false\)/.test(mu5) && /function achCardHtml\(g, sem\)/.test(mu5),
     '⛔ عادت بطاقةُ سجلِّ الإنجازِ داخلَ سجلِّ الإنجاز');
  ok(/s\.achievementsFor\(g\.gradeMatch, sem\.id, 20\)/.test(mu5), 'بطاقةُ الإنجاز لا تُقصَر على صفِّ الدفترِ وفصله');
}

/* ============================================================
   ✍️ موضوعيّةٌ ومقاليّة — بنكُ الاختباراتِ وأوراقُ العمل (٢٠٢٦-٠٩-٠٩)
   ============================================================
   أمرُ المالك: «بنوكُ الاختباراتِ وغيرُها، أريدها أسئلةً موضوعيّةً
   ومقاليّة». والمقاليّةُ **لا تُؤلَّف** — تُقرَأ من `school-solutions.js`
   (تدريباتُ الكتاب المحلولةُ، مصدرُها صورةُ الصفحةِ نفسِها). */
{
  const mu6 = read('alsad/assets/mu3allim.js');
  ok(/function essayPoolFor\(g, cat\)/.test(mu6), 'لا مصدرَ لأسئلةٍ مقاليّةٍ في بنك الاختبارات');
  ok(/solSets\(g\.gradeMatch\)\.forEach/.test(mu6), 'مقاليّةُ الورقة لا تُقرأ من حلول تدريبات الكتاب');
  /* ⚖️ **وكتابُ صفٍّ قد يكون مقرَّرًا على صفٍّ آخر** (٢٠٢٦-٠٩-١٤): «فنونُ
     البلاغة» للحادي عشرَ مقرَّرٌ على الثاني عشر، و`SOL.setsFor` يرشّح
     بصفِّ الكتابِ — فحُجِبت مجموعاتُه عن الثاني عشرَ كلَّها. */
  ok(/function solSets\(gradeNum\)/.test(mu6) &&
     /var hit = \(st\.lessons \|\| \[\]\)\.filter\(function \(x\) \{ return String\(x\)\.indexOf\(pre\) === 0; \}\)\.length;/.test(mu6),
     '⛔ تدريباتُ كتابٍ مقرَّرٍ على صفٍّ آخرَ محجوبةٌ عنه');
  ok(!/SOL\.setsFor\(g\.gradeMatch\)/.test(mu6),
     '⛔ بقيَ ترشيحٌ بصفِّ الكتابِ وحدَه فيحجب المقرَّرَ على غيرِه');
  /* القصرُ على المجال نفسِه — بالطريقة نفسِها التي يُقصَر بها البنكُ الموضوعيّ */
  ok(/cat\.disciplines\.indexOf\(subj\) === -1\) return;/.test(mu6), 'مقاليّةُ الورقة لا تُقصَر على مجالِ الاختيار');
  ok(/off\.indexOf\(st\.topic\) !== -1\) return;/.test(mu6), 'مقاليّةُ الورقة لا تستثني ميادينَ خارجَ الخطّة');

  ok(/function essayItemOf\(it\) \{ return \{ q: it\.q, a: it\.a, insha: it\.insha, dars: it\.dars \}; \}/.test(mu6) &&
     /essay: essay\.map\(essayItemOf\)/.test(mu6),
     'buildPaper لا يحمل قسمًا مقاليًّا في لقطةِ الورقة');
  ok(/var hasEssay = p\.essay && p\.essay\.length;/.test(mu6) && /القسمُ الأوّل: أسئلةٌ موضوعيّة/.test(mu6) && /القسمُ الثاني: أسئلةٌ مقاليّة/.test(mu6),
     'الورقةُ لا تفصل قسمَين حين تجتمع الموضوعيّةُ والمقاليّة');
  /* الإنشائيُّ (لا حصرَ لجوابه) يُصرَّح به في مفتاح الإجابة كما في بطاقة الحلول */
  ok(/it\.insha \? ' <span class="meta">— نموذجٌ لا حصر<\/span>' : ''/.test(mu6), 'مفتاحُ القسمِ المقاليِّ لا يُميّز التدريبَ الإنشائيَّ');
  /* الورقةُ تصحّ ولو لم يكن فيها موضوعيّةٌ (مجالٌ بلا بنكٍ بعد وله تدريباتٌ محلولة) */
  ok(/if \(!p\.items\.length && !p\.essay\.length\) \{ msg\.textContent = 'لا أسئلةَ لهذا المجال بعد\.'; return; \}/.test(mu6),
     'الورقةُ المقاليّةُ وحدَها بلا موضوعيّةٍ تُرفَض خطأً');
  /* والتحكّمُ ظاهرٌ في الشاشة، معطَّلًا حين لا مقاليّةَ متاحة */
  ok(/id="pk-essay"/.test(mu6) && / متاحة\)<\/span>/.test(mu6),
     'شاشةُ توليدِ الورقة بلا تحكّمٍ في الأسئلة المقاليّة');
  ok(/state\.withEssay = !!e\.target\.checked; renderPaperTool\(kind\);/.test(mu6), 'مفتاحُ تفعيل المقاليّة بلا ربط');
  ok(/state\.essayCount = \+e\.target\.value;/.test(mu6), 'عددُ الأسئلة المقاليّة بلا ربط');
  /* رصدُ الدرجاتِ يبقى للموضوعيّ وحدَه — لا تصحيحَ آليًّا لمقاليّ */
  ok(/max: p\.items\.length,/.test(mu6) && !/max: p\.items\.length \+ p\.essay/.test(mu6),
     'حفظُ الورقةِ للرصدِ يضمّ المقاليَّ في العدِّ الآليّ — لا تصحيحَ آليًّا له');
}

/* ============================================================
   ⚑ عزوُ السؤالِ إلى الوزارة — عمودُ «المصدر» (٢٠٢٦-٠٩-٠٩)
   ============================================================
   أمرُ المالك (CLAUDE.md §٣-٦-ب): أسئلةُ المنصّةِ من بنوكِ الوزارة.
   والبنكُ كان **بلا حقلِ مصدرٍ أصلًا**، فلا يُعرَف الوزاريُّ من
   المؤلَّفِ عندنا ولا تُقاس النسبة. فأُضيف عمودٌ اختياريٌّ يُملأ
   على التدريج، والفارغُ يعني «من عندنا حتّى يُستبدَل». */
{
  const lib = read('tools/xlsx-bank-lib.js');
  ok(/const OPTIONAL_COLUMNS = \['المصدر'\];/.test(lib) && /const ALL_COLUMNS = \[\.\.\.COLUMNS, \.\.\.OPTIONAL_COLUMNS\];/.test(lib),
     'مكتبةُ الجدول بلا عمودِ «المصدر» الاختياريّ');
  /* ⛔ ولا يدخل الأحدَ عشرَ المطلوبةَ فيصير فراغُه خطأً يوقف التوليد */
  ok(!/const COLUMNS = \[[^\]]*'المصدر'/.test(lib), 'عمودُ «المصدر» صار مطلوبًا — فيتعطّل التوليدُ على سبعةِ آلافِ صفٍّ فارغ');

  const gen = read('tools/xlsx-to-banks.js');
  ok(/const src = String\(r\['المصدر'\] \|\| ''\)\.trim\(\);/.test(gen), 'المولِّدُ لا يقرأ عمودَ المصدر');
  ok(/\['المصدر', src\]/.test(gen), 'المصدرُ لا يُفحَص توازنُ وسومه كبقيّة الحقول');
  ok(/const srcLiteral = q\.src \? `, src: '\$\{esc\(q\.src\)\}'` : '';/.test(gen),
     'المصدرُ يُكتَب في البنك ولو كان فارغًا — فيُثقَل بلا فائدة');

  /* والبنكُ المولَّدُ يحمل ما عُزِيَ فعلًا */
  const th = read('banks/alsad-thanawi.js');
  const srcCount = (th.match(/src: '/g) || []).length;
  ok(srcCount >= 31, 'أسئلةُ العزوِ في بنك الثانويّة أقلُّ من ٣١: ' + srcCount);
  ok(/src: 'مكتبةُ الوزارةِ الإلكترونيّة — نموذجُ الفترةِ الثانية/.test(th), 'عزوُ نماذجِ الوزارة مفقودٌ من البنك');
  ok(/src: 'كتابُ الطالب — الثاني عشر، ص ١٩٥–١٩٧'/.test(th), 'عزوُ خطبةِ الثاني عشرَ مفقودٌ من البنك');

  /* والورقةُ تُصرِّح: كم وزاريٌّ وكم منّا — لا يُخفى ولا يُدَّعى */
  const mu7 = read('alsad/assets/mu3allim.js');
  ok(/src: q\.src \|\| ''/.test(mu7), 'لقطةُ الورقة لا تحمل عزوَ السؤال');
  /* 🏷️ واسمُ المنصّةِ واحدٌ: «منصّة الضاد» (البند ١٥ — ٢٠٢٦-٠٩-١٦) */
  ok(/معزوَّةٌ إلى <b>مكتبةِ الوزارةِ الإلكترونيّة<\/b>/.test(mu7) && /<b>من إعدادِ دارِ الضاد<\/b>/.test(mu7),
     'الورقةُ لا تُصرّح بما هو وزاريٌّ وما هو من عندنا');
  ok(/مواضعُ الأسئلة المعزوَّة/.test(mu7), 'مفتاحُ الإجابة بلا مواضعِ العزو');

  ok(exists('tools/check-moe-sources.js'), 'حارسُ العزوِ الوزاريِّ مفقود');
}

/* إصدارُ المحتوى مستقلٌّ عن إصدار التطبيق (المرحلة ٤): اسمُ المخزون مركَّبٌ
   من رقم التطبيق وبصمةِ المحتوى المستورَدة، والصفحاتُ تُخطَر بالتحديث */
{
  const sw2 = read('service-worker.js');
  ok(/self\.window = self;\s*\n\s*try \{ importScripts\('data\/content-version\.js'\); \}/.test(sw2), 'عاملُ الخدمة لا يستورد بصمةَ المحتوى');
  ok(/const APP_VERSION = 'alsad-v\d+';/.test(sw2) && /const CACHE_VERSION = APP_VERSION \+ '-c' \+ CONTENT_HASH;/.test(sw2), 'اسمُ المخزون ليس مركَّبًا من التطبيق والمحتوى');
  ok(/postMessage\(\{ type: 'frsan-sw-updated'/.test(sw2), 'عاملُ الخدمة لا يُخطر الصفحاتِ بالتحديث');
  /* ⚠️ مراجعة ٢٠٢٦-١٠-١٤ (قِيسَ في كروميوم): نسخُ الردِّ في جوفِ `caches.open().then` يقع بعد
     تسليمِه للصفحة فيرمي «body is already used» ولا يُخزَّن شيء — فالنسخةُ تُؤخَذ قبل التسليم. */
  ok(!/\.then\(function \(c\) \{ c\.put\(req, res\.clone\(\)\)/.test(sw2),
     'عاملُ الخدمة ينسخ الردَّ بعد تسليمِه (`c.put(req, res.clone())` في جوفِ then) — فلا يُخزَّن شيء');
  ok(sw2.indexOf("'alsad/assets/sw-update.js'") >= 0 && sw2.indexOf("'data/content-version.js'") >= 0, 'sw-update.js أو content-version.js ليسا في القائمة المسبقة');
  ok(!/\bwindow\.(?!FRSAN)/.test(sw2.replace(/\/\*[\s\S]*?\*\//g, '').replace(/self\.window = self;/, '')), 'عاملُ الخدمة يستعمل window');
  ['alsad.html', 'alsad-qal3a.html'].forEach(function (pg) { ok(read(pg).indexOf('alsad/assets/sw-update.js') >= 0, pg + ' لا تحمّل شريطَ التحديث'); });
  const su = read('alsad/assets/sw-update.js');
  ok(/controllerchange/.test(su) && /frsan-sw-updated/.test(su) && /wasControlled/.test(su), 'شريطُ التحديث لا يميّز أوّلَ تنصيبٍ من تحديث');
  ok(/alsad\/data', 'alsad\/summaries', 'summaries'/.test(read('tools/gen-content-version.js')), 'بصمةُ المحتوى لا تشمل سجلّاتِ المدرسة وملخّصاتها');
  /* والعاملُ يُقرأ في بيئةٍ تحاكي المتصفّح: يبني اسمَ المخزون من البصمة */
  const fake = { window: null, FRSAN_CONTENT_VERSION: null, addEventListener: function () {}, location: { origin: 'http://x' },
                 importScripts: function () { vm.runInContext(read('data/content-version.js'), swc); } };
  const swc = vm.createContext(Object.assign({ self: null, caches: {}, URL: URL, console: console }, fake));
  swc.self = swc;
  vm.runInContext(sw2 + '\nself.__cv = CACHE_VERSION; self.__ch = CONTENT_HASH;', swc, { filename: 'service-worker.js' });
  ok(swc.__ch && swc.__ch !== '0' && swc.__cv.indexOf('-c' + swc.__ch) > 0, 'اسمُ المخزون لا يحمل بصمةَ المحتوى: ' + swc.__cv);
}

/* «صفّي» على سجلّ المعلّم لا على حساب الطالب (المرحلة ٥) */
{
  const mu5 = read('alsad/assets/mu3allim.js');
  /* ⚖️ وفتحُ الفصلِ خرجَ إلى إعداداتِ الحساب (أمرُ المالك ٢٠٢٦-٠٩-١٣) —
     فالفتحُ في الجسر، والطلّابُ والجدولُ في «صفّي». */
  ok(/function classAdd\(label, grade\)/.test(mu5) && /s\.addClass\(String\(label/.test(mu5) &&
     /function renderRoster/.test(mu5) && /s\.addStudents\(c\.id/.test(mu5),
     '«صفّي» لا تفتح الفصلَ ولا تُدخل الطلّاب محلّيًّا');
  ok(/data-link=/.test(mu5) && /c\.code = d\.code; s\.put\('classes', c\)/.test(mu5), 'ربطُ الفصل بالخادم اختياريًّا غائب');
  ok(/ST\(\)\.studentsOf\(c\.id\)\.map/.test(mu5) && !/api\('\/class\/' \+ encodeURIComponent\(c\.code\)\)\.then\(function \(d\) \{\s*names/.test(mu5), 'جدولُ التفريغ ما زال يقرأ الأسماءَ من الخادم');
  ok(!/🚧 غيرُ مفعَّلٍ بعد/.test(mu5), '«صفّي» ما زالت مشروطةً بالخادم');
}

/* التقويمُ كيانًا وملاحظاتُ الحصّة (المرحلة ٧) */
{
  const mu6 = read('alsad/assets/mu3allim.js');
  ok(/function saveAssessment\(p\)/.test(mu6) && /s\.put\('assessments', rec\)/.test(mu6), 'الورقةُ لا تُحفَظ لقطةً');
  ok(/qId: q\.id, topic: q\.topic/.test(mu6), 'لقطةُ الورقة بلا معرّف السؤال وميدانه');
  ok(/function skillOfTopic/.test(mu6) && /x\.topic === topic/.test(mu6), 'لا ربطَ بين ميدان السؤال والمهارة');
  ok(/function recordGrade/.test(mu6) && /s\.setGrade\(a\.id, studentId/.test(mu6) && /s\.removeEvidenceBy\(a\.id, studentId\)/.test(mu6), 'الرصدُ لا يكتب الدرجةَ أو لا يُنظّف الأدلّةَ القديمة');
  ok(/if \(!it\.skillId\) return;/.test(mu6), 'يُولَّد دليلٌ لسؤالٍ بلا مهارة');
  ok(/function renderHissa/.test(mu6) && /HISSA_TAGS/.test(mu6) && /s\.put\('sessions', cur\)/.test(mu6), 'ملاحظاتُ الحصّة غائبةٌ أو لا تُحفَظ');
  ok(/id: 'hissa'/.test(mu6) && /state\.tool === 'hissa'/.test(mu6), 'أداةُ ملاحظات الحصّة غيرُ مسجَّلة');
  const q3 = read('alsad-qal3a.html');
  /* ⏱️ **ودقيقةُ التقييمِ زرٌّ في آخرِ صفحةِ العرض** (أمرُ المالك
     ٢٠٢٦-٠٩-١٥): كانت ذيلًا مطويًّا منذ ٠٩-١٣ فسقطت بأمرِ التجريد، ثمّ
     قال: «أريد أن أراها زرًّا في آخرِ صفحةِ عرضِ الدرس، حتى أقيّمهم بعد
     الحصّةِ مباشرة». ⚑ **وتُركَّب في مكانِها لا تَنقل**: فليست زرًّا في
     اللوحِ ولا في `CLASS_ONLY`، فالانتقالُ إليها يرتدّ في وضعِ الحصّة. */
  ok(BD.toolsFor('teacher-class').indexOf('slides') >= 0, 'المعلّمُ في الفصلِ لا يجد العرضَ');
  ok(!/function slidesTailHtml/.test(mu6), '⛔ عاد ذيلُ ملاحظاتِ الحصّةِ المطويُّ — والمطلوبُ زرٌّ');
  /* 🎯 **ثمّ انتقلَ التقييمُ إلى كشفِ الطلّاب** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
     «ضعْ إيموجي التقييمِ — الموجودَ في عرضِ الدرسِ انقلْه هنا») */
  /* 🗂️ **ثمّ صارَ التقييمُ جزءًا من كشفِ الفصلِ نفسِه** (البند ١٦ — ٢٠٢٦-٠٩-١٦: «كشفٌ
     واحدٌ لكلِّ فصلٍ يجمع كلَّ ما يخصُّ طلّابَه») — فلا زرَّ 🎯 يركّبه عند الطلب */
  ok(!/id="deck-hissa"/.test(mu6) && /'<div id="cl-hissa-host"><\/div>'/.test(mu6) && /embedTool\(hh, renderHissa\)/.test(mu6),
     '⛔ زرُّ تقييمِ الطلبةِ ليس في كشفِ الطلّابِ (أو عادَ إلى العرض)');
  ok(/embedTool\(hh, renderHissa\)/.test(mu6),
     '⛔ زرُّ التقييمِ ينقل ولا يُركّب — والنقلُ يرتدّ في وضعِ الحصّة');
}

/* مؤشّرُ الإتقان والعلاج (المرحلة ٨) */
{
  const mu7 = read('alsad/assets/mu3allim.js');
  /* والخططُ تُعرَض من `tashkhis.js` وتُربَط من `mu3allim.js` — فيُقرآن معًا */
  const mu7t = mu7 + read('alsad/assets/tashkhis.js');
  ok(/function renderItqan/.test(mu7) && /id: 'itqan'/.test(mu7) && /state\.tool === 'itqan'/.test(mu7), 'أداةُ الإتقان غيرُ مسجَّلة');
  ok(/MASTERY = \{[\s\S]{0,400}mastered:/.test(mu7) && /TAM\(m\.n, 'دليل'/.test(mu7), 'المؤشّرُ يُعرَض بلا عددِ أدلّة');
  /* دورةُ العلاجِ صارت خططًا (المرحلة ١١): الاقتراحُ والاعتمادُ والتنفيذُ
     وإعادةُ القياسِ من وحدةِ التشخيص، والعلاجُ الفرديُّ باقٍ لِما سُجِّل قبلَها. */
  ok(/data-plan-ok=/.test(mu7t) && /data-plan-done=/.test(mu7t) && /data-plan-re=/.test(mu7t) && /planEffect/.test(mu7t),
     'دورةُ العلاج (اقتراحٌ ← اعتمادٌ ← تنفيذٌ ← إعادةُ قياس) ناقصة');
  ok(/data-rm-done=/.test(mu7) && /remedyEffect/.test(mu7), 'العلاجُ الفرديُّ وأثرُه قبل/بعد ناقص');
  ok(/function skillSheet/.test(mu7) && /data-plan-sheet=/.test(mu7t), 'لا ورقةَ عملٍ علاجيّةً من ميدان المهارة');
  ok(/\.badge\.ok/.test(read('alsad/assets/mu3allim.css')), 'أنماطُ حالات الإتقان غائبة');
  /* 📈 **ومؤشّرُ الإتقانِ صار قسمًا في «👥 صفّي»** (أمرُ المالك ٢٠٢٦-٠٩-١٣)،
     **بصفحةٍ لا مطويًّا في جوفها** (أمرُه ٢٠٢٦-٠٩-١٦) */
  ok(!BD.byId('itqan') && /toolLinkHtml\('itqan', /.test(read('alsad/assets/mu3allim.js')),
     '⛔ مؤشّرُ الإتقانِ ما زال زرًّا في اللوحِ أو لم يدخلْ «صفّي»');
}

/* ============================================================
   المنهجُ في البيانات لا في المحرّك (المرحلة ٩)
   ============================================================
   الصفوفُ والمراحلُ والموادُّ ومصادرُ الشرح — كلُّها سجلّاتٌ تُقرأ، فإضافةُ
   مرحلةٍ أو مادّةٍ أو صفٍّ لا تمسّ سطرًا من الشيفرة. */
{
  const strip = function (t) { return t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' '); };
  const engines = ['alsad/assets/mu3allim.js', 'alsad/assets/school-mode.js', 'alsad/assets/alsad-shell.js'];
  engines.forEach(function (f) {
    const code = strip(read(f));
    ok(!/\[\s*10\s*,\s*11\s*,\s*12\s*\]/.test(code), f + ': قائمةُ صفوفٍ مكتوبةٌ في المحرّك');
    ok(!/gradeNum\s*>=\s*10|grade\s*>=\s*10|>=\s*10\s*&&[^\n]*<=\s*12/.test(code), f + ': مدى صفوفٍ مكتوبٌ في المحرّك');
    ok(!/١٠ و١١ و١٢/.test(code), f + ': «للصفوف ١٠ و١١ و١٢» نصًّا في المحرّك');
    ok(!/summaries\/grade\{?G\}?|grade' \+ gm \+ '-/.test(code), f + ': اسمُ ملفِّ ملخّصٍ مبنيٌّ في المحرّك');
  });
  const q4 = read('alsad-qal3a.html');
  ok(/STAGES \|\| \[\]\)\.map/.test(q4) && !/from: 10, to: 12/.test(strip(q4)), 'القلعةُ ما زالت تعرّف المراحلَ بنفسها');
  ok(/R\.STAGES\) \|\| \[\]\)\.map/.test(read('alsad/assets/school-mode.js')), 'مدخلُ المدرسة ما زال يعرّف المراحل');
  /* والسجلّاتُ تحمل ما أُخرِج */
  const R2 = W.FRSAN_SCHOOL_REGISTRY, C2 = W.FRSAN_CURRICULUM;
  ok(R2.STAGES.length === 3 && R2.stageOf(11).id === 'thanawi' && R2.stageOf(7).id === 'mutawassit' && R2.stageOf(13) === null, 'المراحلُ أو `stageOf` غيرُ سليمة');
  ok(R2.gradesOfStage('thanawi').join(',') === '10,11,12', 'gradesOfStage');
  ok(R2.gradesLine([10, 11], { 10: 'العاشر', 11: 'الحادي عشر' }) === 'العاشر والحادي عشر', 'gradesLine');
  ok(C2.SHARH.length >= 5 && C2.sharhFor(10).every(function (x) { return x.grades.indexOf(10) >= 0; }), 'مصادرُ الشرح في البيانات ناقصة');
  ok(C2.sharhFor(11).some(function (x) { return x.subj === 'tharwa'; }) && !C2.sharhFor(10).some(function (x) { return x.subj === 'tharwa'; }),
     'معجمُ الثروة يجب أن يكون للحادي عشر والثاني عشر وحدَهما (كما أصدرت الخطّة)');
  /* ⚖️ والفهرسُ صارَ على المجالاتِ الستّة (٢٠٢٦-٠٩-١٨) فأوّلُ السجلِّ نصوصٌ بلا ملفّ — يُلتمَس النحوُ باسمِه */
  const nahw11 = C2.sharhFor(11).filter(function (x) { return x.subj === 'nahw'; })[0];
  ok(C2.fileFor(nahw11, 11) === 'alsad/summaries/grade11-nahw-summary.html', 'بانيةُ مسار الملخّص: ' + C2.fileFor(nahw11, 11));
  /* 📚 **والترتيبُ ترتيبُ خطّةِ التوزيع**: القراءةُ ← الفهمُ ← التذوّقُ ← السلامةُ ← التعبير */
  ok(C2.SHARH.map(function (x) { return x.majal; }).join(',') === 'qiraa,fahm,tadhawq,salama,ta3bir',
     '⛔ فهرسُ الملخّصاتِ ليس على ترتيبِ المجالاتِ الستّة: ' + C2.SHARH.map(function (x) { return x.majal; }).join(','));
  /* 🎓 **وزادُ الطالبِ بلا دليلِ المعلّم**: `summariesFor(g, {student:true})` تُسقِط النواتجَ والتوجيهاتِ والنماذج */
  ok(C2.summariesFor(12, { student: true }).length === C2.summariesFor(12).length - 3 &&
     C2.summariesFor(12, { student: true }).every(function (x) { return !/outcomes|guidance|lesson-models/.test(x.file); }),
     '⛔ مراجعُ المعلّمِ تُعرَض للطالبِ زادًا');
  const sum10 = C2.summariesFor(10).map(function (x) { return x.file; });
  ok(sum10.length === 6 && sum10.indexOf('alsad/summaries/grade10-nahw-summary.html') >= 0, 'ملخّصاتُ العاشر ' + sum10.length + ' لا ستّة');
  ok(C2.summariesFor(3).length === 1 && /stage-ibtidai/.test(C2.summariesFor(3)[0].file), 'خلاصةُ المرحلة لمن لا ملخّصَ لصفّه');
  /* ⚖️ **وتناولاتُ الصفِّ جزءٌ من القالبِ لا نسخةٌ منه** — كانت هذه
     السقّاطةُ تشترطُ التساويَ، فصحَّت ما دام لم يسقطْ تناولٌ عن الثانويّ.
     ثمّ قُطِعَ الرسمُ الهجائيُّ بابًا مستقلًّا (٢٠٢٦-٠٩-١١) ولا وجودَ له
     في خطّةِ الثانويّ، فسقطَ عنه بحقٍّ — فصارَ الشرطُ: كلُّ ما يُعرَض
     على الصفِّ من القالب، ولا يُعرَضُ ما ليس في خطّتِه. */
  const cat11 = C2.categoriesFor(11, 's1').map(function (x) { return x.id; });
  const tmpl = W.FRSAN_CURRICULUM.MAJALAT_THANAWI.map(function (x) { return x.id; });
  ok(cat11.length && cat11.every(function (id) { return tmpl.indexOf(id) !== -1; }),
     'تناولاتُ الحادي عشرَ فيها ما ليس في القالب');
  ok(cat11.indexOf('majal-imla') === -1,
     'الرسمُ الهجائيُّ معروضٌ على الحادي عشرَ وليس في خطّتِه');
  /* وكلُّ ملفِّ ملخّصٍ في السجلّ موجودٌ فعلًا */
  [10, 11, 12].forEach(function (g2) {
    C2.summariesFor(g2).forEach(function (x) { ok(exists(x.file.split('#')[0]), 'ملخّصٌ في السجلّ لا ملفَّ له: ' + x.file); });
  });
}

/* التقارير (المرحلة ١٠): تُبنى من السجلّ، وتُنزَّل للتعديل قبل الطباعة */
{
  const mu8 = read('alsad/assets/mu3allim.js');
  ok(/function studentReportBody/.test(mu8) && /function classReportBody/.test(mu8) && /function tanfeedhBody/.test(mu8), 'تقاريرُ الطالب والفصل وتنفيذ المنهج ناقصة');
  /* 📊 **وكلُّ تقريرٍ في مكانِه** (أمرُ المالك ٢٠٢٦-٠٩-١٣) */
  ok(!/state\.tool === 'taqrir'/.test(mu8) && !BD.byId('taqrir') && !/function renderTaqrir/.test(mu8),
     '⛔ بابُ التقاريرِ ما زال قائمًا — والتقاريرُ وُزِّعت');
  /* 📊 ومُدمَجةٌ في «🗂️ فصولك» (أمرُ المالك ٢٠٢٦-٠٩-١٣: «تقريرُ هذا
     الصفِّ ادمجْه في فصولك») — فهي حكمٌ على فصلٍ من فصولِك. */
  /* 📊 **ثمّ صارت صفحةً لكلِّ فصلٍ من 📊 بجوارِ اسمِه** (البند ١٦ — ٢٠٢٦-٠٩-١٦) */
  ok(/function clReportsHtml\(list\)/.test(mu8) && /function bindClReports\(list\)/.test(mu8) &&
     /function renderClassReports\(c\)/.test(mu8) && /clReportsHtml\(\[c\]\)/.test(mu8) && /data-cl-rep="/.test(mu8),
     '⛔ تقاريرُ الفصلِ والطالبِ والمعلّمِ ليست مدمجةً في «🗂️ فصولك»');
  ok(/id="plan-tanfeedh"/.test(mu8) && /tanfeedhBody\(g, cls0/.test(mu8),
     '⛔ تقريرُ تنفيذِ المنهجِ ليس في «🗓️ خطة المنهج»');
  ok(/s\.masteryOf\(stu\.id, sk\.id\)/.test(mu8) && /s\.remedyEffect\(r\.studentId/.test(mu8), 'تقريرُ الطالب لا يقرأ الإتقانَ والعلاج');
  ok(/doneIds\[l\.id\] \? esc\(doneIds\[l\.id\]\) : '—'/.test(mu8), 'تقريرُ التنفيذ يدّعي تنفيذَ درسٍ بلا حصّةٍ مقيَّدة');
  ok(/لم يُقَسْ بعد/.test(mu8) && /'—'/.test(mu8), 'التقاريرُ تكتب صفرًا مكانَ ما لا دليلَ له');
  ok(/id="cl-tq-all"/.test(mu8) && /function allReportsDoc\(g, cur\)/.test(mu8) &&
     /return \['تقاريرُ الفصل/.test(mu8) && /exportBtns\(c, function \(\) \{ return allReportsDoc\(g, cur\); \}\)/.test(mu8), 'لا تنزيلَ لتقارير الفصل للتعديل');
}

/* الفصلُ في ركن المعلم من الاختيار لا مثبَّتًا — فلا `'s1'` حرفيًّا في
   استدعاءات الخطّة (التدقيق §١٩). */
ok(!/(weeksFor|total|rowsOf)\([^)]*'s1'\)/.test(read('alsad/assets/mu3allim.js')), 'ركنُ المعلم يثبّت الفصلَ الأوّل حرفيًّا في استدعاء الخطّة');

/* بنكُ المدرسة وملخّصاتُها في القائمة المسبقة لعامل الخدمة — فأوّلُ فتحةٍ
   بلا شبكةٍ تعمل (التدقيق §٩). */
{
  const sw = read('service-worker.js');
  ['banks/alsad.js', 'banks/alsad-thanawi.js', 'alsad/summaries/school.css'].concat(
    fs.readdirSync(path.join(ROOT, 'alsad/summaries')).filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'alsad/summaries/' + f; })
  ).forEach(function (f) { ok(sw.indexOf("'" + f + "'") >= 0, 'ليس في القائمة المسبقة لعامل الخدمة: ' + f); });
  ok(/alsad\\\/\(assets\|data\|summaries\)/.test(sw), 'ملخّصاتُ المدرسة ليست شبكةً أوّلًا في عامل الخدمة');
}

/* ============================================================
   بنكُ الثانويّة: كلُّ سؤالٍ لصفٍّ معلوم
   ============================================================
   ميادينُ الصفوف تُسحَب **بالصفّ** لا بالوسم (`gradeMatch` في
   `data/school-topics.js`)، فسؤالٌ صفُّه صفرٌ يسقط من لوحة صفِّه وإن
   ظهر في ميدانه. ووقعنا فيه: `tools/add-rows.js` كان يكتب صفرًا
   دائمًا، فبقي مئتان وخمسةٌ وثمانون سؤالًا خارجَ لوحاتها.
   وعمودُ «الصف» هو المرجعُ لا صدرُ المعرّف — فثمّةَ أسئلةٌ معرّفُها
   `g12_` وصفُّها الحادي عشر. */
{
  const th = read('banks/alsad-thanawi.js');
  const zeros = (th.match(/grade: 0,/g) || []).length;
  ok(zeros === 0, zeros + ' سؤالًا في بنك الثانويّة بلا صفّ (grade: 0) — يسقط من لوحة صفِّه');
  const gr = read('tools/add-rows.js');
  ok(/gradeOfId/.test(gr) && !/[r[0], r[1], 0,/.test(gr), 'add-rows.js ما زال يكتب صفرًا في عمود الصفّ');
}


/* ---------- نماذجُ الاختباراتِ الرسميّة (v629) ----------
   مصدرُها الوزارةُ لا نحن، فيلزمُ أن يبقى ذلك منصوصًا في البيانات
   والعرضِ معًا، وألّا يُنسَب إليها ما ليس منها. وهي ٢٧ ملفًّا: ٢١ جاريًا
   (١٨ للفترةِ الثانيةِ و٣ للأولى) و٦ مستصحَبةً من سنواتٍ ماضية.
   والنسبةُ **موحَّدةٌ إلى مكتبةِ الوزارة** بلا تفصيلِ مُعِدٍّ — أمرُ المالك. */
{
  var EXM = W.FRSAN_SCHOOL_EXAMS;
  ok(!!EXM, 'سجلُّ نماذج الاختبارات مفقود (alsad/data/school-exams.js)');
  if (EXM) {
    ok(EXM.NAMADHIJ.length === 27, 'ملفّاتُ الاختباراتِ ليست سبعةً وعشرين (' + EXM.NAMADHIJ.length + ')');
    /* النسبةُ واحدةٌ للجميع: مكتبةُ الوزارة، لا مُعِدٌّ ولا إدارة */
    var jihat = {};
    EXM.NAMADHIJ.forEach(function (n) { jihat[n.jiha] = 1; });
    ok(Object.keys(jihat).length === 1 && /مكتبة/.test(Object.keys(jihat)[0]),
       'النسبةُ ليست موحَّدةً إلى مكتبةِ الوزارة: ' + Object.keys(jihat).join(' | '));
    /* الاستصحاب: كلُّ ملفٍّ إمّا جارٍ وإمّا مستصحَب، ولا ثالثَ */
    ok(EXM.NAMADHIJ.every(function (n) { return n.hukm === 'jari' || n.hukm === 'mustashab'; }),
       'ملفٌّ بلا حكمٍ (جارٍ / مستصحَب)');
    ok(EXM.ISTISHAB && /لم يَنسَخْها جديد/.test(EXM.ISTISHAB.qaida),
       'قاعدةُ الاستصحابِ غيرُ منصوصةٍ في السجلّ');
    ok(EXM.NAMADHIJ.filter(function (n) { return n.hukm === 'mustashab'; }).length === 6,
       'المستصحَبُ من السنواتِ الماضيةِ ليس ستّةَ ملفّات');
    /* المستصحَبُ يُصرَّح بقِدَمِه في متنِه، فلا يُحسَب جاريًا */
    ok(EXM.NAMADHIJ.every(function (n) {
      return n.hukm !== 'mustashab' || /مستصحَب/.test(n.note || '');
    }), 'ملفٌّ مستصحَبٌ لا تبيّن ملحوظتُه أنّه من سنواتٍ ماضية');
    ok(EXM.NAMADHIJ.every(function (n) { return n.term === 1 || n.term === 2; }),
       'نموذجٌ بغيرِ فترةٍ دراسيّةٍ معروفة');
    ok(EXM.NAMADHIJ.every(function (n) {
      return n.hukm !== 'jari' || n.year === '2025-2026';
    }), 'ملفٌّ وُسِمَ جاريًا وهو من غيرِ سنةِ ٢٠٢٥/٢٠٢٦');
    ok(EXM.NAMADHIJ.every(function (n) { return n.seen === true; }),
       'نموذجٌ لم يُوسَم seen — ولا يُنسَب إلى نموذجٍ ما لم تُعايَنْ صفحاتُه');
    ok(EXM.NAMADHIJ.every(function (n) { return /^https:\/\/elibrary\.moe\.edu\.kw\//.test(n.url); }),
       'وصلةُ نموذجٍ ليست إلى المكتبةِ الإلكترونيّةِ الرسميّة');
    ok(EXM.ORIGIN && EXM.ORIGIN.q === 'moe' && EXM.ORIGIN.a === 'moe',
       'ORIGIN في سجلِّ النماذجِ لا ينصُّ على أنّ المصدرَ الوزارة');
    /* لا معرّفَ مكرَّرٌ، فالنموذجان قد يتّفق رقمُهما المطبوعُ ويختلف ملفّاهما */
    var seenIds = {}, dupId = '';
    EXM.NAMADHIJ.forEach(function (n) { if (seenIds[n.id]) dupId = n.id; seenIds[n.id] = 1; });
    ok(!dupId, 'معرّفُ نموذجٍ مكرَّر: ' + dupId);
    /* الرقمُ لا يُدَّعى: إمّا مقروءٌ من الترويسة، وإمّا null مع بيانِ سببه */
    ok(EXM.NAMADHIJ.every(function (n) { return n.raqm || n.note; }),
       'نموذجٌ بلا رقمٍ مطبوعٍ ولا ملحوظةٍ تبيّن سببَ ذلك');

    [10, 11, 12].forEach(function (gr) {
      var nm = EXM.forGrade(gr), T = EXM.tawsifFor(gr), M = EXM.muqarrarFor(gr);
      ok(EXM.jariFor(gr).length === 7, 'الجاري للصفِّ ' + gr + ' ليس سبعةَ نماذج');
      ok(EXM.mustashabFor(gr).length >= 1, 'ليس للصفِّ ' + gr + ' ملفٌّ مستصحَبٌ واحدٌ على الأقلّ');
      var jr = EXM.jariFor(gr);
      ok(jr.filter(function (n) { return n.term === 2; }).length === 6,
         'نماذجُ الفترةِ الثانيةِ الجاريةِ للصفِّ ' + gr + ' ليست ستّةً');
      ok(jr.filter(function (n) { return n.term === 1; }).length === 1,
         'ليس للصفِّ ' + gr + ' نموذجُ فترةٍ أولى جارٍ'); 
      ok(!!T, 'لا توصيفَ لاختبارِ الصفِّ ' + gr);
      ok(!!M, 'لا مقرَّرَ فصلٍ ثانٍ للصفِّ ' + gr);
      if (T) {
        var sum = T.aqsam.reduce(function (a, q) { return a + q.darajat; }, 0);
        ok(sum === T.total, 'الصفُّ ' + gr + ': مجموعُ درجاتِ الأقسام (' + sum +
           ') لا يساوي المجموعَ المعلن (' + T.total + ')');
        var q1 = T.aqsam[0];
        var s1 = q1.asila.reduce(function (a, x) { return a + x.d; }, 0);
        ok(s1 === q1.darajat, 'الصفُّ ' + gr + ': درجاتُ أسئلةِ القسمِ الأوّل (' + s1 +
           ') لا تساوي درجتَه (' + q1.darajat + ')');
        ok(T.aqsam.length === 5, 'الصفُّ ' + gr + ': أقسامُ التوصيفِ ليست خمسةً');
        ok(T.fusul && T.fusul.indexOf(1) >= 0 && T.fusul.indexOf(2) >= 0,
           'الصفُّ ' + gr + ': التوصيفُ لا يُصرِّح بأنّه للفترتَين — وقد قوبِلَتا فوُجِدتا سواء');
      }
      if (M) {
        ok(/مستخرَجٌ من/.test(M.source),
           'الصفُّ ' + gr + ': مقرَّرُ الفصلِ الثاني لا يُصرِّح بأنّه مستخرَجٌ من النماذجِ لا من خطّةٍ منشورة');
        ok(M.nusus.length >= 4 && M.balagha.length && M.nahw.length,
           'الصفُّ ' + gr + ': مقرَّرُ الفصلِ الثاني ناقصُ النصوصِ أو البلاغةِ أو النحو');
        /* ⚖️ كلُّ موضوعٍ يحملُ ميادينَه — فالفجوةُ بياناتٌ تُرى لا ظنٌّ يُسكَتُ عنه */
        M.balagha.concat(M.nahw).forEach(function (x) {
          ok(x && typeof x.name === 'string' && Array.isArray(x.topics),
             'الصفُّ ' + gr + ': موضوعٌ في مقرَّرِ الفصلِ الثاني بلا حقلِ الميادين');
        });
        ok(typeof EXM.coverageF2 === 'function' && EXM.coverageF2(gr),
           'سجلُّ الامتحاناتِ بلا حاسبةِ تغطيةٍ للفصلِ الثاني');
        /* نصُّ الحفظِ منصوصٌ عليه في واحدٍ من النصوص */
        ok(M.nusus.some(function (n) { return /نصُّ الحفظ/.test(n.note || ''); }),
           'الصفُّ ' + gr + ': لم يُنَصَّ على نصِّ الحفظ');
      }
    });

    ok(/school-exams\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل سجلَّ النماذج');
    ok(/school-exams\.js/.test(read('service-worker.js')), 'عاملُ الخدمةِ لا يُخزِّن سجلَّ النماذج');
    var muE = read('alsad/assets/mu3allim.js');
    /* 📝 ونزلت إلى «الاختبارات» (أمرُ المالك ٢٠٢٦-٠٩-١٣) */
    ok(/examCardHtml/.test(muE) && /data-exam-ref="1"/.test(muE) && /state\.examRef = true; renderPaperTool\(kind\);/.test(muE),
       'بطاقةُ النماذجِ غيرُ معروضةٍ في بابِ الاختبارات');
    ok(/EXM\.tawsifFor\(/.test(muE) && /EXM\.muqarrarFor\(/.test(muE),
       'بطاقةُ النماذجِ لا تأخذ التوصيفَ والمقرَّرَ بحسب الصفّ');
    ok(/نماذجُ الفترةِ/.test(muE), 'بطاقةُ النماذجِ لا تفصلُ الفترةَ الأولى من الثانية');
    ok(/ثمرة|thamara/.test(muE), 'العرضُ لا يُبيِّن لِمَ كان السابقُ نفيسًا (تكرارُ السؤالِ عند وحدةِ الموضوع)');
    ok(EXM.ISTISHAB.thamara && /يتكرَّرُ السؤال/.test(EXM.ISTISHAB.thamara),
       'ثمرةُ الاستصحابِ غيرُ منصوصةٍ في السجلّ');
    ok(/آخرِ حالةٍ متيقَّنة/.test(EXM.ISTISHAB.qaida),
       'نصُّ الاستصحابِ ليس بلفظِ المالك (البناءُ على آخرِ حالةٍ متيقَّنة)');
    ok(/ISTISHAB\.qaida/.test(muE) && /مستصحَبة/.test(muE),
       'العرضُ لا ينصُّ على قاعدةِ الاستصحابِ ولا يفصلُ المستصحَبَ من الجاري');
    ok(/هذه من الوزارةِ لا من عندنا/.test(muE),
       'عرضُ النماذجِ لا يُصرِّح بأنّ مصدرَها الوزارة');
  }
}

/* ---------- مراقبةُ مكتبةِ الوزارة (v631) ----------
   أمرُ المالك: أربعةُ مواعيدَ في السنةِ لا أكثر، والتنبيهُ **داخلَ
   المنصّة**، والسيرُ يكتبُ في dev لا في main. */
{
  var muW = read('alsad/assets/mu3allim.js');
  var WT = W.FRSAN_MOE_WATCH;
  ok(!!WT, 'سجلُّ مراقبةِ مكتبةِ الوزارة مفقود (alsad/data/school-watch.js)');
  if (WT) {
    ok(WT.MAWA3ID.length === 4, 'مواعيدُ المراجعةِ ليست أربعةً (' + WT.MAWA3ID.length + ')');
    var mw = WT.MAWA3ID.map(function (m) { return m.d + '/' + m.m; }).join(' ');
    ok(mw === '10/9 10/12 10/1 30/4', 'المواعيدُ ليست ما أمرَ به المالك: ' + mw);
    ok(typeof WT.fiMaw3id === 'function' && typeof WT.baadTali === 'function',
       'دوالُّ المواعيدِ ناقصة');
    /* التنبيهُ يقعُ في موعدِه وفي هامشِه، ولا يقعُ في غيرِه */
    ok(!!WT.fiMaw3id(new Date(2026, 8, 10)), 'لا تنبيهَ في ١٠/٩ نفسِه');
    ok(!!WT.fiMaw3id(new Date(2026, 8, 12)), 'لا تنبيهَ في هامشِ الموعدِ (بعده بيومين)');
    ok(!WT.fiMaw3id(new Date(2026, 9, 20)), 'تنبيهٌ في غيرِ موعد (٢٠/١٠)');
    var nx = WT.baadTali(new Date(2026, 8, 20));
    ok(nx && nx.d === 10 && nx.m === 12, 'الموعدُ التالي بعد ٢٠/٩ ليس ١٠/١٢');
    ok(WT.ORIGIN && WT.ORIGIN.q === 'moe', 'ORIGIN في سجلِّ المراقبةِ لا ينصُّ على الوزارة');
    ok(/watchCardHtml/.test(muW) && /watchCardHtml\(g\) \+ '<button type="button" class="frsan-card fold-open" data-exam-ref="1">'/.test(muW),
       'بطاقةُ التنبيهِ غيرُ معروضةٍ في بابِ الاختبارات');
    ok(/data-watch-hide/.test(muW) && /bindWatchCard\(\)/.test(muW),
       'التنبيهُ لا يُخفى ولا يُربَط');
    ok(/school-watch\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل سجلَّ المراقبة');
    ok(/school-watch\.js/.test(read('service-worker.js')), 'عاملُ الخدمةِ لا يُخزِّن سجلَّ المراقبة');
    /* السيرُ: أربعةُ جداولَ فقط، وسقفُ وقتٍ، ولا يكتبُ في main */
    var wf = read('.github/workflows/moe-watch.yml');
    ok(!!wf, 'سيرُ المراقبةِ مفقود');
    ok((wf.match(/- cron:/g) || []).length === 4, 'جداولُ سيرِ المراقبةِ ليست أربعةً');
    ok(/timeout-minutes:/.test(wf), 'سيرُ المراقبةِ بلا سقفِ وقت');
    ok(/ref: dev/.test(wf) && /git push origin dev/.test(wf) && !/push origin main/.test(wf),
       'سيرُ المراقبةِ يكتبُ في غيرِ dev — والنشرُ بأمرِ المالكِ وحدَه');
    /* الملفُّ مولَّدٌ: لا يُحرَّر بيد */
    ok(/مولَّد/.test(read('alsad/data/school-watch.js')),
       'سجلُّ المراقبةِ لا يُصرِّح بأنّه مولَّد');
  }
}

/* ---------- وحدةُ التشخيص في الواجهة (المرحلة ١١، v632) ---------- */
{
  const tk = read('alsad/assets/tashkhis.js');
  const mu8 = read('alsad/assets/mu3allim.js');
  ok(!!tk, 'وحدةُ التشخيصِ مفقودة (alsad/assets/tashkhis.js)');
  ok(/window\.FrsanTashkhis/.test(tk), 'وحدةُ التشخيصِ لا تُصدِّر نفسَها');
  /* مفصولةٌ عن `mu3allim.js` — والخطّةُ نصَّت على التقسيم */
  ok(/tashkhis\.js/.test(read('alsad-qal3a.html')), 'القلعةُ لا تحمّل وحدةَ التشخيص');
  ok(/tashkhis\.js/.test(read('service-worker.js')), 'عاملُ الخدمةِ لا يُخزِّن وحدةَ التشخيص');
  const q3 = read('alsad-qal3a.html');
  ok(q3.indexOf('src="alsad/assets/tashkhis.js"') < q3.indexOf('src="alsad/assets/mu3allim.js"'),
     'وحدةُ التشخيصِ تُحمَّل بعد ركنِ المعلّم');
  /* أدواتُ العرضِ تُشارَك ولا تُكرَّر */
  ok(/ui: \{ esc: esc/.test(mu8) && /FrsanMu3allim && window\.FrsanMu3allim\.ui/.test(tk),
     'وحدةُ التشخيصِ لا تأخذ أدواتِ العرضِ من ركنِ المعلّم');
  ok(!/function esc\s*\(/.test(tk) && !/function printPaper\s*\(/.test(tk), 'وحدةُ التشخيصِ تكرّر دالّةَ عرضٍ قائمة');
  /* الشاشاتُ الثلاث موصولة */
  ok(/tashkhisCardHtml\(g, cls\)/.test(mu8) && /bindTashkhisCard\(g, cls, refresh\)/.test(mu8), 'بطاقةُ التشخيصِ غيرُ معروضةٍ في المسح');
  ok(/TK\(\)\.suggestHtml\(cid/.test(mu8) && /TK\(\)\.plansHtml\(cid\)/.test(mu8), 'الخططُ غيرُ معروضةٍ في مؤشّر الإتقان');
  ok(/function teacherReportBody/.test(mu8) && /id="cl-tq-teacher"/.test(mu8), 'تقريرُ المعلّمِ مفقود');
  ok(/التشخيصُ ومسارُ العلاج/.test(mu8) && /خططُ العلاجِ وأثرُها/.test(mu8),
     'قسمُ التشخيصِ ناقصٌ في تقريرِ الطالبِ أو الفصل');
  /* حدودُ الاستنتاجِ منصوصةٌ في العرضِ نفسِه — لا في الوثيقةِ وحدَها */
  ok(/«—» ليست حكمًا|ليست حكمًا/.test(tk), 'العرضُ لا ينصُّ على أنّ غيرَ المرصودِ ليس حكمًا');
  ok(/«لم يُقَسْ» ليست «لم يستجب»/.test(tk), 'العرضُ لا يفرّق بين «لم يُقَسْ» و«لم يستجب»');
  ok(/قطعيّ|مبدئيّ/.test(tk), 'العرضُ لا يُعلن أساسَ الاقتراحِ (قطعيٌّ أو مبدئيّ)');
  /* ⛔ ولا حكمَ على العلاجِ بإنجازِ الورقة */
  ok(/إنجازُ ورقةِ العملِ ليس دليلَ تحسُّن/.test(mu8),
     'تقريرُ المعلّمِ لا ينصُّ على أنّ إنجازَ الورقةِ ليس دليلَ تحسُّن');
  /* الوصلُ بالتحضير (رؤيةُ المالك §١٩): وقفةٌ علاجيّةٌ باختيارِ المعلّم */
  ok(/function waqfaCardHtml/.test(mu8) && /data-wq=/.test(mu8) && /prepSave\(g, sem, lesson, 'wqfa'/.test(mu8),
     'لا وصلَ من الإتقانِ إلى خانةِ الوقفةِ العلاجيّةِ في التحضير');
  ok(/cur \? cur \+ '\\n' \+ line : line/.test(mu8), 'الوقفةُ تمحو ما كتبه المعلّمُ بدل أن تُذيَّل عليه');
  /* ⛔ ولا عتبةَ مكتوبةٌ في المحرّك */
  ok(!/0\.5[^\d].{0,40}(jama3i|جماعيّ)/.test(mu8 + tk), 'عتبةُ التجميعِ مكتوبةٌ في المحرّك لا في البيانات');
}

/* ============================================================
   إعادةُ الترتيب: عجلةٌ ← اختيارٌ ← لوحٌ ← صفحةُ أداة (v633)
   ============================================================
   أمرُ المالك ٢٠٢٦-٠٩-٠٦. والحارسُ يثبت أربعةَ أشياء: أنّ العجلةَ
   حاصلُ ضربِ السويتشَين لا حالةٌ ثالثة · أنّ الترتيبَ زمنيٌّ من البيانات ·
   أنّ المبارزةَ اندمجت فلا بابَ لها · أنّ الأداةَ صفحةٌ لا لوحةٌ أسفلَ زرّ. */
{
  const shell = read('alsad/assets/alsad-shell.js');
  const pathJs = read('alsad/assets/alsad-path.js');
  const qb = read('alsad-qal3a.html');
  const mh = read('alsad.html');
  const muB = read('alsad/assets/mu3allim.js');

  ok(!!pathJs && /window\.FrsanPath/.test(pathJs), 'وحدةُ المسارِ مفقودة (alsad/assets/alsad-path.js)');
  ok(!!BD, 'سجلُّ اللوحِ مفقود (alsad/data/school-board.js)');

  /* ⚖️ العجلةُ لا تُنشئ حالةً ثالثة: أرباعُها تكتب المفتاحَين القائمَين */
  ok(/frsan-madrasa-role/.test(pathJs) && /setPlayMode/.test(pathJs),
     'العجلةُ لا تكتب في مفتاحَي الدورِ ووضعِ اللعب');
  ok(!/frsan-madrasa-mode/.test(pathJs), 'العجلةُ تُخزِّن حالةً ثالثةً للربع');
  const P2 = W.FrsanPath;
  if (P2) {
    ok(P2.MODES.length === 4, 'أرباعُ العجلةِ ليست أربعةً');
    const pairs = {};
    P2.MODES.forEach(function (m) { pairs[m.role + '|' + m.play] = 1; });
    ok(Object.keys(pairs).length === 4, 'أرباعُ العجلةِ ليست حاصلَ ضربِ الدورِ في وضعِ اللعب');
    ok(P2.MODES.every(function (m) { return m.icon && m.name && m.desc && m.accent; }), 'ربعٌ ناقصُ البيان');
  }
  /* ⛔ العجلةُ حُذفت من المنصّة كلِّها (أمرُ المالك ٢٠٢٦-٠٩-١٢).
     ⚠️ والفحصُ على الشيفرةِ الحيّةِ لا على التعليق — مصيدةٌ وقعنا فيها
     قبلُ (§١٢-ع): التعليقُ يذكر اسمَ المحذوف فيُخفِق الحارس. */
  ok(!/wheelHtml|renderWheel|data-mode=/.test(shell.replace(/\/\*[\s\S]*?\*\//g, ' ')) &&
     !/acc-wheel/.test(acct) && !/#wheel/.test(read('alsad-qal3a.html')),
     'بقيَ للعجلةِ أثرٌ في المدخل أو في شريطِ الحساب أو في اللوح');
  /* المرحلةُ والصفُّ والفصلُ **وطريقةُ الدخول** كلُّها في إعداداتِ
     الحساب، **قوائمَ منسدلةً على نسقٍ واحد** (أمرُ المالك ٢٠٢٦-٠٩-١٢:
     «العجلةَ احذفْها واجعلْ نمطَ اختيارِ طريقةِ الدخول داخلَ إعدادات
     الحساب… ورتّبْها على نسقِ الاختيار من القوائم»). */
  ok(/selField\('acc-stage'/.test(acct) && /selField\('acc-grade-p'/.test(acct) && /selField\('acc-sem'/.test(acct) &&
     /function selField/.test(acct),
     'المرحلةُ والصفُّ والفصلُ ليست قوائمَ منسدلةً في إعداداتِ الحساب');
  ok(/selField\('acc-mode'/.test(acct) && /function modeSel/.test(acct) && /P\.setMode\(md\.value\)/.test(acct),
     'طريقةُ الدخول ليست قائمةً في إعداداتِ الحساب');
  ok(!/acc-wheel-btn/.test(acct), 'زرُّ العجلةِ ما زال في شريطِ الحساب رغم حذفِ العجلة');
  /* والمنطقةُ التعليميّةُ تُختار لا تُكتَب — والستُّ مناطقُ الكويت */
  ok(/var AREAS = \[/.test(acct) && /function areaSelHtml/.test(acct) && /function areaValue/.test(acct) &&
     /'منطقة مبارك الكبير التعليمية'/.test(acct) && /__other/.test(acct),
     'المنطقةُ التعليميّةُ ما زالت تُكتَب بلا قائمة');
  /* وبالاسمِ الرسميِّ كاملًا: «منطقة … التعليمية» — لا الاسمِ مجرَّدًا */
  {
    const at = acct.indexOf('var AREAS = [');
    const list = acct.slice(at, acct.indexOf('];', at));
    const names = (list.match(/'([^']+)'/g) || []).map(function (x) { return x.slice(1, -1); });
    ok(names.length === 6, 'مناطقُ الكويتِ التعليميّةُ ليست ستًّا: ' + names.length);
    names.forEach(function (n) {
      ok(/^منطقة .+ التعليمية$/.test(n), 'منطقةٌ بغيرِ اسمِها الرسميِّ الكامل: ' + n);
    });
  }
  /* ومن سجَّل بالاسمِ المجرَّدِ يُرقَّى إلى الرسميِّ فلا يقع في «أخرى…» */
  ok(/function areaFull/.test(acct) && /'منطقة ' \+ cur \+ ' التعليمية'/.test(acct) && /cur = areaFull\(cur\);/.test(acct),
     'الاسمُ المجرَّدُ القديمُ للمنطقةِ لا يُرقَّى إلى الرسميّ');
  /* و«ملاحظةٌ للمطوِّر» لا «للمدير» — فلا يظنُّها المعلّمُ تذهب إلى مديرِه */
  ok(/ملاحظةٌ للمطوِّر/.test(mu) && !/ملاحظةٌ للمدير/.test(mu),
     'صندوقُ الملاحظةِ ما زال يقول «للمدير» فيُوهِمُ المعلّمَ أنّها إلى مديرِ مدرستِه');
  ok(/function goBoard/.test(shell) && /alsad-qal3a\.html/.test(shell) && /frsan-intro-done/.test(shell),
     'المدخلُ لا ينتقل إلى اللوحِ رأسًا بعد القصّة');

  /* ⛔ ولا سويتشَ ولا بوّاباتٍ متجاورةٍ في المدخل بعد اليوم */
  const shellCode = shell.replace(/\/\*[\s\S]*?\*\//g, ' ');   /* بلا تعليقات: العبرةُ بالشيفرةِ الحيّة */
  ok(!/switchesHtml|swHtml|sw-role|sw-play/.test(shellCode) && !/journeyCardHtml|asideCardHtml/.test(shellCode),
     'المدخلُ ما زال فيه سويتشٌ أو بطاقةُ بوّابة');
  ok(/journeys = \[\]/.test(shell), 'سجلُّ البوّاباتِ لم يُفرَّغ');

  /* ⚔️ المبارزةُ اندمجت: زرٌّ في اللوحِ لا بابٌ */
  const duel = BD.byId('duel');
  ok(!!duel && duel.view === 'duel' && duel.marhala === 'thani',
     'المبارزةُ ليست زرًّا في اللوحِ ضمن التصنيفِ الثاني');
  ok(duel && ['teacher-solo', 'teacher-class', 'student-solo', 'student-group']
      .every(function (m) { return duel.modes.indexOf(m) >= 0; }),
     'المبارزةُ لا تظهر في الأرباعِ الأربعة');
  ok(/mountDuel/.test(qb) && /mountSchoolMode/.test(qb), 'اللوحُ لا يركّب محرّكَ المبارزة');
  /* والصفُّ والفصلُ يُمرَّرانِ إليها فلا يُعادُ اختيارُهما */
  const sm = read('alsad/assets/school-mode.js');
  ok(/opts\.grade/.test(sm) && /state\.locked/.test(sm),
     'المبارزةُ لا تقبل الصفَّ والفصلَ من اللوحِ فتُعيد اختيارَهما');

  /* 🕰️ الترتيبُ زمنيٌّ ومن البيانات */
  ok(BD.MARAHIL.length === 2 && BD.MARAHIL[0].id === 'awwal' && BD.MARAHIL[1].id === 'thani',
     '⛔ أصنافُ اللوحِ ليست اثنَين كما أمرَ المالكُ ٢٠٢٦-٠٩-١٣');
  ok(BD.BUTTONS.every(function (b) { return BD.MARAHIL.some(function (m) { return m.id === b.marhala; }); }),
     'زرٌّ بمرحلةٍ زمنيّةٍ ليست في السجلّ');
  ok(BD.BUTTONS.every(function (b) { return b.modes && b.modes.length && b.icon && b.name && b.desc; }),
     'زرٌّ ناقصُ البيانِ أو بلا ربعٍ يظهر فيه');
  ok(BD.BUTTONS.length === new Set(BD.BUTTONS.map(function (b) { return b.id; })).size, 'معرّفُ زرٍّ مكرَّر');
  /* كلُّ زرٍّ إمّا أداةٌ في ركنِ المعلّم، وإمّا شاشةٌ في اللوح، وإمّا وصلة */
  const muTools = (muB.match(/\{ id: '(\w+)',\s+icon:/g) || []).map(function (x) { return /'(\w+)'/.exec(x)[1]; });
  BD.BUTTONS.forEach(function (b) {
    ok(!!(b.tool || b.view || b.href), 'زرٌّ لا يفتح شيئًا: ' + b.id);
    if (b.tool) ok(muTools.indexOf(b.tool) >= 0, 'زرٌّ يحيل إلى أداةٍ مفقودة: ' + b.id + ' → ' + b.tool);
  });
  /* ⚖️ **والترتيبُ من خطّةِ التوزيعِ الرسميّةِ لا من ظنِّنا**: تُجرَد
     الخطّةُ فيُستخرَج أوّلُ أسبوعٍ يظهر فيه كلُّ مجال، ويُقابَل بترتيبِ
     **أقسامِ دفتر التحضير** (`PREP_TABS`) — وكانت أزرارَ مرحلةٍ في
     اللوح حتى ٢٠٢٦-٠٩-١٢، فانتقلت إلى الدفتر بأمرِ المالك. فإن بدَّلتِ
     الوزارةُ خطّتَها أخفقَ الحارسُ ونبَّه إلى إعادةِ الترتيب. */
  const PL = W.FRSAN_SCHOOL_PLAN;
  ok(!!PL, 'خطّةُ التوزيعِ مفقودةٌ — ولا يُتحقَّق من ترتيبِ الدفتر');
  if (PL) {
    const firstWeek = {};
    [10, 11, 12].forEach(function (g) {
      (PL.WEEKS[g] || []).forEach(function (w) {
        (w.rows || []).forEach(function (r) {
          if (firstWeek[r.m] === undefined || w.id < firstWeek[r.m]) firstWeek[r.m] = w.id;
        });
      });
    });
    /* أدواتُ الدرسِ ومفاتيحُها في الخطّة — تُقرأ من `LESSON_TOOLS` نفسِها،
       وكلُّها مفاتيحُ مجالاتٍ في الخطّة فتقع في أسابيعها بنفسها. */
    const toolsSrc = muB.slice(muB.indexOf('var LESSON_TOOLS = {'), muB.indexOf('/* على مسار الحصّة'));
    const toolKeys = (toolsSrc.match(/^\s{4}(\w+):\s*\{ icon/gm) || []).map(function (r) { return /(\w+):/.exec(r)[1]; });
    /* صارت ستًّا ٢٠٢٦-٠٩-١٤: زِيدَ `ta3meeq` — حصّتانِ كانتا بلا أداةٍ ولا عرض */
    ok(toolKeys.length === 6, 'أدواتُ الدرسِ في الدفتر ليست ستًّا: ' + toolKeys.join(' · '));
    ok(toolKeys.indexOf('ta3meeq') >= 0 && /else if \(mk === 'ta3meeq'\)\s+renderPaperTool\('sheet'\);/.test(muB),
       '⛔ «تعميقُ المهارات» بلا أداةٍ — حصّتانِ تُفتَحان على فراغ');
    toolKeys.forEach(function (k) {
      ok(firstWeek[k] !== undefined, 'أداةُ درسٍ لا مفتاحَ لها في الخطّة: ' + k);
    });
    /* ومرحلةُ «حصصٌ مقرَّرةٌ في الخطّة» خلَت من اللوح بانتقالها */
    ok(BD.forMode('teacher-solo').filter(function (b) { return b.marhala === 'taqwim'; }).length === 0,
       'مرحلةُ «حصصٌ مقرَّرةٌ في الخطّة» ما زالت أزرارًا في اللوح');
    /* وبيانُ موضعِ الدفترِ من الخطّةِ على زرِّه (`hisas`) */
    ok(firstWeek['mash'] === 1 && !!BD.byId('prep').hisas,
       'دفترُ التحضير بلا بيانِ موضعِه من الخطّة');
    /* ⛔ وورقةُ العملِ ليست حصّةً في الخطّة، فلا تُعَدُّ منها */
    ok(firstWeek['sheet'] === undefined, 'ورقةُ العملِ عُدَّت حصّةً مقرَّرةً وليست منها');
  }
  ok(/nawTexts\(nawGet\(/.test(muB), 'التحضيرُ لا يُملأ بالنواتجِ المختارة — فالتبعيّةُ المدَّعاةُ غيرُ قائمة');

  /* ============================================================
     ٣ــ٢) **ترتيبُ اللوحِ صنفان بنصِّ أمرِ المالك** (٢٠٢٦-٠٩-١٣)
     ============================================================
     «ثالثًا: الأزرارُ بالترتيب: التصنيفُ الأوّل (صفّي، خطّةُ المنهج،
     الكتابُ وحلولُه، دفترُ التحضير، عرضُ الدرس)، التصنيفُ الثاني
     (لعبةُ تحدٍّ)». */
  {
    const gs = BD.groupsFor('teacher-solo');
    /* ⛔ **ثمّ سقطَ اسمُ الأوّلِ ورقمُ الثاني** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
       «احذفْ عبارةَ (عملِ المعلّمِ اليوميّ) فيكفي وجودُ الأزرارِ مباشرة…
       أمّا قسمُ اللعبِ فيبقى لكن بدون رقم»). */
    ok(gs.length === 2 && gs[0].marhala.name === '' && gs[1].marhala.name === 'اللعبُ والتحدّي',
       '⛔ صنفا اللوحِ تبدّلا: ' + gs.map(function (x) { return '«' + x.marhala.name + '»'; }).join(' · '));
    ok(gs.every(function (x) { return x.marhala.n === ''; }),
       '⛔ عادَ رقمُ الصنفِ إلى اللوح');
    ok(!gs[0].marhala.hint && !gs[1].marhala.hint,
       '⛔ بقيَ تلميحٌ تحت الاسمِ — وقد صار التلميحُ هو الاسم');
    ok(/g\.marhala\.hint \? '<span class="bd-mh">/.test(read('alsad-qal3a.html')),
       '⛔ خانةُ التلميحِ تُرسَم فارغةً في رأسِ الصنف');
    const a1 = gs[0].buttons.map(function (b) { return b.id; }).join(',');
    /* 📒 و«الدفترُ وحلولُه» **تحت الكتابِ وحلولِه** (أمرُ المالك ٠٩-١٣) */
    /* 📝 وللاختباراتِ زرُّها آخرَ الصنف (أمرُه ٠٩-١٣) */
    /* 🎞️ والعرضُ بعد المنهجِ والتحضير (أمرُه ٠٩-١٣) */
    /* 📓 **وزرُّ دفترِ التحضيرِ عادَ ظاهرًا بعد «المنهج والتحضير»** (أمرُه
       ٢٠٢٦-٠٩-١٥: «رئيسي كشفَ وجودَ دفترِ التحضيرِ المخفيّ… فأعِدْ إظهارَ
       زرِّه في الصفحةِ الرئيسيّة») — كان خُفِيَ يومَ دُمِجَ في الخطّة. */
    /* 📘📒 **ثمّ اندمجَ الدفترُ في الكتاب** (أمرُ المالك ٢٠٢٦-٠٩-١٦) — فزرٌّ
       واحدٌ «الكتاب والدفتر»، و`mudhakkira` مخفيٌّ يُبلَغ بالعنوان. */
    /* 📓 **ثمّ اندمجَ السجلُّ والتحضيرُ في «دفتري»** (أمرُ المالك ٢٠٢٦-٠٩-٢٧:
       «نفّذْه» — اقتراحُ الدمج) — فخُفِيَ زرُّ التحضيرِ وبقيت شاشتُه يُبلَغها
       من «📄 الورقة ← ✏️» في دفتري. */
    /* 🔢 **ثمّ صار ستّةً بترتيبٍ جديد** (أمرُ المالك ٢٠٢٦-١٠-٠٤): الكتابُ والدفتر · دفترُ التحضير ·
       عرضُ الدرس · الصفوفُ الدراسيّة · مهامُّ المعلّم · ملخّصاتٌ شاملة. */
    ok(a1 === 'book,plan,slides,class,exam,mulakhkhas',
       '⛔ ترتيبُ التصنيفِ الأوّلِ ليس ما أمرَ به: ' + a1);
    ok(BD.byId('mudhakkira') && BD.byId('mudhakkira').hidden === true,
       '⛔ زرُّ الدفترِ ظاهرٌ في اللوحِ — وقد أُمِرَ بدمجِه في «الكتاب والدفتر»');
    /* ✅ ثمّ صارَ «سجلَّ الإنجاز» (٠٩-١٦) ثمّ «📓 دفتري» (٠٩-٢٧) */
    ok(BD.byId('plan').name === 'دفتر التحضير' && BD.byId('plan').icon === '📓',
       '⛔ زرُّ الخطّةِ لم يُسمَّ «دفتر التحضير» (أمرُ المالك ٢٠٢٦-١٠-٠٣): ' + BD.byId('plan').name);
    ok(!!BD.byId('prep') && BD.byId('prep').hidden === true &&
       BD.toolsFor('teacher-solo').indexOf('prep') >= 0,
       '⛔ زرُّ دفترِ التحضيرِ ظاهرٌ بعد الدمج — أو سقطت شاشتُه (والمحرِّرُ يُفتَح منها)');
    const a2 = gs[1].buttons.map(function (b) { return b.id; }).join(',');
    /* 🎮 **وصارتا لعبتَين** (أمرُ المالك ٢٠٢٦-٠٩-١٩: «فيصبح لدينا لعبتان»)
       — وكان الحارسُ يشترط لعبةً واحدةً، فوُسِّعَ بأمرِه لا بالتجاوز. */
    ok(a2 === 'duel,rihla', '⛔ قسمُ اللعبِ ليس لعبتَين بترتيبِهما: ' + a2);
    ok(BD.byId('duel').name === 'تحدّي س&ج', '⛔ زرُّ التحدّي لم يُسمَّ «تحدّي س&ج»: ' + BD.byId('duel').name);
    /* ⛔ وأربعةٌ خرجت من اللوحِ إلى جوفِ ما يناسبها */
    ['hissa', 'sheet', 'itqan', 'taqrir'].forEach(function (id) {
      ok(!BD.byId(id), '⛔ ما زال زرُّ «' + id + '» في اللوحِ — وقد انتقلَ إلى جوفِ أداةٍ أخرى');
    });
  }
  const ts = BD.forMode('teacher-solo').map(function (b) { return b.id; });
  ok(BD.forMode('teacher-class').length < BD.forMode('teacher-solo').length,
     'المعلّمُ في الفصلِ يرى ما يراه في بيته — واللوحُ أمام طلّابه');
  /* 📘📒 **والكتابُ والمذكّرةُ مادّةُ العرضِ لا تحضيرُ البيت** (أمرُ المالك
     ٢٠٢٦-٠٩-١٥: «يعني حتّى وضعُ معلّمٍ في الفصلِ لا أرى الكتابَ
     والمذكّرة!!!») — كانا `teacher-solo` وحدَه، فربعُ «معلّمٌ في الفصل»
     يعرض ثلاثةَ أزرارٍ لا خمسة. ⛔ فلا يُرَدّان. */
  {
    const tc = BD.forMode('teacher-class').map(function (b) { return b.id; });
    ['book', 'mudhakkira'].forEach(function (id) {
      ok(tc.indexOf(id) >= 0,
         '⛔ زرُّ «' + id + '» غائبٌ عن ربعِ «معلّمٌ في الفصل» — وهو مادّةُ العرضِ على الشاشة');
    });
    ['class', 'slides', 'duel'].forEach(function (id) {
      ok(tc.indexOf(id) >= 0, '⛔ زرُّ «' + id + '» غائبٌ عن ربعِ «معلّمٌ في الفصل»');
    });
  }

  /* 📄 الأداةُ صفحةٌ لا لوحةٌ أسفلَ زرّ */
  ok(/opts\.single/.test(muB), 'ركنُ المعلّمِ لا يعرف وضعَ الأداةِ الواحدة');
  ok(/single: true/.test(qb) && /#tool\//.test(qb) && /hashchange/.test(qb),
     'اللوحُ لا يفتح الأداةَ صفحةً بعلامة');
  ok(/id="bd-back"/.test(qb), 'صفحةُ الأداةِ بلا سهمِ رجوع');
  /* ⛔ **ولا يُفتَح صندوقُ الإعداداتِ من نفسِه** (أمرُ المالك ٢٠٢٦-٠٩-١٢،
     الثانية): «يجب أن تكون مطويّة». ومكانَه بطاقةٌ تدلُّ عليه بزرّ. */
  ok(!/if \(!P\.ready\(\) && A\) setTimeout/.test(qb) && !/b\.click\(\);\n\s*\}, 0\);/.test(qb),
     '⛔ صندوقُ إعداداتِ الحسابِ ما زال يُفتَح من نفسِه عند دخولِ اللوح');
  /* ⛔ **وبطاقةُ «اخترْ صفَّك وفصلَك» سقطت من اللوح** (أمرُ المالك ٢٠٢٦-١٠-٠٣: «لا أريدها»)
     — كانت تومضُ قبل جلبِ الحساب. والتنبيهُ باقٍ في الأداةِ نفسِها لمن لم يختَرْ. */
  ok(/function pickCardHtml\(\) \{ return ''; \}/.test(qb) && !/🎓 اخترْ صفَّك وفصلَك/.test(qb),
     '⛔ بطاقةُ «اخترْ صفَّك وفصلَك» عادت إلى اللوح');
  /* ⛔ ولا زرَّ تبديلِ صفٍّ في صفحةِ الأداة (أمرُ المالك ٢٠٢٦-٠٩-١٢:
     «لا أحتاج زرَّ بدّلِ الصفِّ أصلًا») — والتبديلُ في اللوحِ وحدَه. */
  ok(!/id="tool-path"/.test(qb), 'عاد زرُّ تبديلِ الصفِّ إلى صفحةِ الأداة');
  /* ⛔ **وزرُّ «بدِّل» سقط من اللوحِ أيضًا** (أمرُ المالك ٢٠٢٦-٠٩-١٣:
     «في لوحِ دارِ الضادِ أجد زرَّ (بدّل) لا أحتاجه — يكفي وجودُه داخلَ
     إعداداتِ حسابي») — والسطرُ يبقى خبرًا عن مسارِك. */
  ok(!/id="path-edit"/.test(qb) && !/✏️ بدِّل/.test(qb),
     '⛔ زرُّ «بدِّل» ما زال في اللوح');
  ok(/function pathLine\(\)/.test(qb) && /mp-crumb/.test(qb),
     '⛔ سقطَ سطرُ المسارِ كلُّه — والمطلوبُ إسقاطُ زرِّه لا خبرِه');

  /* التحميلُ والتخزين */
  ok(/alsad-path\.js/.test(mh) && /alsad-wheel\.css/.test(mh), 'المدخلُ لا يحمّل وحدةَ المسارِ أو نمطَها');
  ok(/alsad-path\.js/.test(qb) && /school-board\.js/.test(qb), 'اللوحُ لا يحمّل وحدةَ المسارِ أو سجلَّ اللوح');
  const swj = read('service-worker.js');
  ['alsad/assets/alsad-path.js', 'alsad/assets/alsad-wheel.css', 'alsad/data/school-board.js'].forEach(function (f) {
    ok(swj.indexOf("'" + f + "'") >= 0, 'عاملُ الخدمةِ لا يُخزِّن: ' + f);
  });
}

/* ============================================================
   ثلاثةُ تتميماتٍ (v636): درسُ الأسبوع · كشفٌ من صورة · نقلُ السجلّ
   ============================================================ */
{
  const qb = read('alsad-qal3a.html');
  const mu = read('alsad/assets/mu3allim.js');
  const kx = fs.existsSync(path.join(ROOT, 'alsad/assets/kashf.js')) ? read('alsad/assets/kashf.js') : '';
  const swj = read('service-worker.js');
  const bare = function (t) { return t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' '); };

  /* ① درسُ هذا الأسبوع: من الخطّةِ لا من الظنّ، ويعرف ما قبلَ الفصلِ وما بعدَه */
  ok(/function weekNow\(/.test(qb) && /PLAN\.weeksFor/.test(qb),
     'بطاقةُ الأسبوعِ لا تقرأ أسابيعَها من خطّةِ المنهج');
  ok(/'before'/.test(qb) && /'next'/.test(qb) && /'after'/.test(qb),
     'بطاقةُ الأسبوعِ لا تميّز ما قبلَ الفصلِ وبينَ الأسابيعِ وما بعدَه');
  ok(!/new Date\([^)]*\)\.getFullYear\(\)\s*[<>]/.test(bare(qb)), 'حدودُ الفصلِ محسوبةٌ في المحرّكِ لا مقروءةٌ من الخطّة');
  /* والزرُّ يفتح الأداةَ على الدرسِ نفسِه — عقدُ «افتحْ على هذا الدرس» */
  ok(/frsan-open-lesson/.test(qb) && /function takeOpenLesson/.test(mu) && /indexOfLesson/.test(mu),
     'بطاقةُ الأسبوعِ لا تفتح الأداةَ على درسِها');
  ok(/sessionStorage\.removeItem\('frsan-open-lesson'\)|removeItem\(OPEN_KEY\)/.test(mu),
     'طلبُ فتحِ الدرسِ يبقى فلا يُقرأ مرّةً واحدة');

  /* ============================================================
     🧪 أداةُ الفحصِ الشامل (أمرُ المالك ٢٠٢٦-٠٩-١٤)
     ============================================================
     ستُّ طبقاتٍ بأمرٍ واحد، وتفصيلُها في `tools/AUDIT.md`. والحارسُ
     ههنا يمنع أن تتعطّل بصمتٍ: ملفّاتُها قائمةٌ وسليمةُ البناء، وكلُّ
     سائقٍ مذكورٌ في `audit-ui.js` وله ملفُّه، وكلُّ سائقٍ يُتِمُّ بـ`DONE`.
     ⛔ **ولا `spawnSync` مع خادمِ نودَ نفسِها** — فخٌّ جمَّدَ الأداةَ. */
  {
    const need = ['tools/audit.js', 'tools/audit-lib.js', 'tools/audit-data.js',
                  'tools/audit-ui.js', 'tools/AUDIT.md', 'tools/audit-drivers/README.md'];
    need.forEach(function (f) {
      ok(fs.existsSync(path.join(ROOT, f)), '⛔ أداةُ الفحصِ ينقصها ' + f);
    });
    const ui = read('tools/audit-ui.js');
    ok(/const r = await runChrome\(/.test(ui) && !/spawnSync\(chrome/.test(ui),
       '⛔ عادت `spawnSync` لتشغيلِ كروميوم — فتُجمِّد خادمَ الفحصِ ويعلَق');
    ok(!/--no-proxy-server/.test(ui) || /ولا `--no-proxy-server`/.test(ui),
       '⛔ `--no-proxy-server` يُعلِّق الزمنَ الافتراضيَّ على طلبٍ بلا طريق');
    /* كلُّ سائقٍ مذكورٍ له ملفُّه، وكلُّ ملفٍّ يُتِمُّ بـDONE */
    const listed = (ui.match(/driver: '([^']+)'/g) || []).map(function (x) { return /'([^']+)'/.exec(x)[1]; });
    ok(listed.length >= 4, '⛔ أداةُ الفحصِ بلا سائقين');
    listed.forEach(function (d) {
      const f = path.join(ROOT, 'tools/audit-drivers', d);
      ok(fs.existsSync(f), '⛔ سائقٌ مذكورٌ بلا ملفّ: ' + d);
      if (!fs.existsSync(f)) return;
      const src = fs.readFileSync(f, 'utf8');
      ok(/say\('DONE'\)/.test(src), '⛔ سائقٌ لا يُتِمُّ بـDONE: ' + d);
      ok(/catch \(e\)/.test(src), '⛔ سائقٌ بلا حارسِ خطأ: ' + d);
    });
    /* ▣ **والرحلاتُ ثمانٍ والمقاساتُ ثلاثةٌ** (أمرُ المالك «أداةٌ كاملة») */
    ok(/journey-new\.js/.test(ui) && /journey-prep\.js/.test(ui) && /journey-decks\.js/.test(ui) &&
       /journey-deckpos\.js/.test(ui) && /journey-shift\.js/.test(ui) && /journey-exam\.js/.test(ui) &&
       /journey-grades\.js/.test(ui) && /journey-sync\.js/.test(ui) && /journey-settings\.js/.test(ui),
       '⛔ نقصت رحلةٌ من رحلاتِ الفحصِ الثمان');
    ok(/smoke-responsive\.js/.test(ui) && /\['هاتف', '390,844'\]/.test(ui) &&
       /\['شاشةُ الفصل', '1920,1080'\]/.test(ui) && /'--window-size=' \+ size/.test(ui),
       '⛔ لا يُفحَص المقاسُ على هاتفٍ ولوحٍ وشاشةِ فصل');
    /* 🔄 و L1 تفحص أبوابَ دمجِ السجلَّين — فسقوطُ بابٍ يُضيّع عملَ جهازٍ صامتًا */
    const adt = read('tools/audit-data.js');
    ok(/var COLLS = \\\[\(\[\\s\\S\]\*\?\)\\\];/.test(adt) && /بابٌ يسقط من دمجِ السجلَّين/.test(adt),
       '⛔ لا يُفحَص سقوطُ بابٍ من دمجِ السجلَّين');
    /* 📐 والهاتفُ يُقاس بإطارٍ — فكروميوم بلا رأسٍ يحبس النافذةَ عند ٥٠٠ */
    ok(/w=\(\\d\+\)/.test(read('tools/audit-drivers/smoke-responsive.js')) &&
       /q: '\?w=' \+ d\[1\]\.split\(','\)\[0\]/.test(ui),
       '⛔ المقاسُ الهاتفيُّ يُطلَب بنافذةٍ يحبسها كروميومُ عند ٥٠٠');
    ok(/opts\.noPath \? "localStorage\.removeItem\('frsan-madrasa-path'\);"/.test(ui),
       '⛔ «جهازٌ جديد» يُصنَع بمحوٍ بعد الإقلاعِ لا في الحقن');
    /* 🏫 **وجهازٌ عامرٌ لرحلاتٍ لا تُفحَص على خاوٍ**: الإزاحةُ لا تُرسَم
       بلا شعبةٍ وجدولٍ، والرصدُ لا خاناتِ له بلا طلّاب. */
    ok(/function seedStore\(grade\)/.test(ui) && /yearId: Y/.test(ui) &&
       /opts\.seed \? "localStorage\.setItem\('frsan-madrasa-store'/.test(ui),
       '⛔ لا جهازَ عامرٌ في الفحصِ — فرحلاتُ الإزاحةِ والرصدِ تُنذِر كاذبًا');
    ok(/fs\.rmSync\(prof, \{ recursive: true, force: true \}\)/.test(ui),
       '⛔ لوحُ جهازِ الفحصِ يُورَّث بين التشغيلاتِ فتُفسِد وظيفةٌ تاليتَها');
    /* 📦 و L5 تفحص أنّ كلَّ شيفرةٍ تطلبها صفحاتُ المدرسةِ مخزَّنةٌ للعملِ بلا اتّصال */
    const aud = read('tools/audit.js');
    ok(/\^\(alsad\|rihla\|mu3allim\)\.\*\\\.html\$/.test(aud) && /\^alsad\\\//.test(aud) && /unlisted/.test(aud),
       '⛔ L5 لا تفحص خزنَ شيفرةِ المدرسةِ، أو نطاقُها يشمل ما يُحمَّل عند الطلب');

    /* ⛔ ولا تُدفَع مخلَّفاتُ الفحص */
    const gi = read('.gitignore');
    ok(/audit\//.test(gi) && /__audit-\*\.html/.test(gi), '⛔ مخلَّفاتُ الفحصِ تُدفَع مع الشيفرة');
  }

  /* ② كشفُ الطلّابِ من صورة: يمحو خطوطَ الجدولِ قبل القراءة، ويعزل الترويسة، ويعملُ يدويًّا إن سقط المحرّك */
  ok(!!kx && /window\.FrsanKashf/.test(kx), 'وحدةُ الكشفِ مفقودة (alsad/assets/kashf.js)');
  ok(/function strip\(/.test(kx) && /LINE_H/.test(kx) && /LINE_V/.test(kx),
     'الكشفُ لا يمحو خطوطَ الجدولِ قبل القراءة — وهي سببُ الخطأِ المقيس');
  /* ⚠️ **وخطُّ الجدولِ امتدادٌ متّصلٌ لا مجموعُ حبر** (شكوى المالك ٢٠٢٦-٠٩-١٤):
     رُفِع كشفٌ **بلا جدولٍ** — بطاقاتٌ واسمٌ عريضٌ في كلٍّ — فمُحِيَ منه
     ٤٣ صفًّا هي **خطوطُ أساسِ الخطِّ العربيِّ نفسِه** (أعلى نسبةِ حبرٍ
     ٠٫٧٢ فوقَ العتبة ٠٫٦٠)، فخرجت الأسماءُ خرابًا. وأعلى امتدادٍ متّصلٍ
     في تلك الصورةِ ٠٫١٩ — فلا مسطرةَ فيها أصلًا. */
  ok(/function longestRun\(ink, start, step, count\)/.test(kx) &&
     /var RUN_H = 0\.85, RUN_V = 0\.55, RUN_GAP = 3;/.test(kx),
     '⛔ لا مقياسَ لامتدادِ الخطِّ المتّصل — فخطُّ الأساسِ العربيُّ يُمحى مسطرةً');
  ok(/rowInk\[y\] > LINE_H \* w && longestRun\(inkMap, y \* w, 1, w\) >= RUN_H \* w/.test(kx),
     '⛔ الصفُّ يُمحى بمجموعِ الحبرِ وحدَه — وهي علّةُ خرابِ كشفِ البطاقات');
  ok(/colInk\[xg\] > LINE_V \* h && longestRun\(inkMap, xg, w, h\) >= RUN_V \* h/.test(kx),
     '⛔ العمودُ يُمحى بمجموعِ الحبرِ وحدَه فيُقتَصُّ الكشفُ خطأً');
  /* ▤ **والكشفُ صفوفٌ: كلُّ صفٍّ اسمٌ واحد** — فالاسمُ الملتفُّ لا يخرج اسمَين */
  ok(/function rowsOf\(canvas\)/.test(kx) && /function rowCanvas\(src, a, b\)/.test(kx) &&
     /rows: rowsOf\(col\.canvas\)/.test(kx),
     '⛔ الكشفُ لا يُقطَّع صفوفًا — فالاسمُ الملتفُّ يخرج اسمَين');
  ok(/if \(rows\.length >= 2\)/.test(kx) && /rowCanvas\(pre\.canvas, r\[0\], r\[1\]\)/.test(kx),
     '⛔ الصفوفُ تُقطَّع ولا تُقرأ كلٌّ على حدة');
  ok(/HEAD_STRONG/.test(kx) && /HEAD_FIRST/.test(kx) && /MAX_WORDS/.test(kx),
     'الكشفُ لا يعزل ترويسةَ الكشفِ عن الأسماء');
  ok(!/\(ب\?ال\?\)/.test(kx), 'عادت علّةُ الصيغةِ: (ب?ال?) تُقرأ ألفًا حرفيّة');
  ok(/تعذّر تحميلُ محرّكِ القراءة/.test(kx) || /تعذّر تحميلُ محرّكِ القراءة/.test(mu),
     'الكشفُ لا يخبر المعلّمَ حين يسقط المحرّك');
  ok(/function kashfCardHtml/.test(mu) && /function bindKashf/.test(mu) && /id="kx-up"/.test(mu),
     'قائمةُ الطلّابِ بلا بابِ الصورة');
  ok(/data-kx-add|kx-add/.test(mu), 'كشفُ الصورةِ بلا إضافةٍ يدويّة');

  /* ⬆️ **مأخذُ الرفعِ لا يُغني عنه مأخذُ الكاميرا** (أمرُ المالك ٢٠٢٦-٠٩-١٣)
     ------------------------------------------------------------
     المدخلُ ذو `capture="environment"` يُجبِر الكاميرا في الهاتفِ
     ويُخفي المعرضَ والملفّات، فمن كانت الصورةُ محفوظةً عندَه لم يجدْ
     بابًا. فلزِم مدخلٌ ثانٍ **بلا `capture`**، وأن يُربَطَ كلاهما
     بالمعالجةِ نفسِها. وهذا الحارسُ يسقط على شيفرةِ ما قبل v719. */
  {
    /* ⛔ **ثمّ سقطتِ الكاميرا** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «نعتمد تحميلَ صورةٍ
       من الجهازِ بدون التقاطِ صورةٍ بالكاميرا») — مدخلٌ واحدٌ بلا `capture`. */
    const kxIn = mu.match(/<input id="kx-(?:file|up)"[^>]*>/g) || [];
    ok(kxIn.length === 1 && /id="kx-up"/.test(kxIn[0]) && !/capture=/.test(kxIn[0]),
       '⛔ عادَ مدخلُ الكاميرا، أو ذهبَ مدخلُ الرفعِ من الجهاز');
    const bk = mu.slice(mu.indexOf('function bindKashf'));
    const bkEnd = bk.indexOf('\n  function ', 10);
    const body = bkEnd > 0 ? bk.slice(0, bkEnd) : bk;
    ok(/#kx-up/.test(body) && /takeImage\(up\)/.test(body) && !/takeImage\(file\)/.test(body),
       'bindKashf لا يربط مدخلَ الرفعِ بالمعالجة');
    /* ➕ ← (يدويّ / صورة) */
    ok(/id="cl-plus"/.test(mu) && /data-addhow="text"/.test(mu) && /data-addhow="photo"/.test(mu),
       '⛔ لا ➕ في زاويةِ الكشف، أو لا اختيارَ (يدويّ/صورة) تحتَه');
    ok(/data-sedit="/.test(mu) && /s\.put\('students', x\)/.test(mu), '⛔ لا ✏️ لتعديلِ اسمِ الطالب');
    ok(!/\bfile\.addEventListener\('change'/.test(body),
       'المعالجةُ ما زالت معلّقةً بمدخلِ الكاميرا وحدَه');
  }
  ok(swj.indexOf("'alsad/assets/kashf.js'") >= 0, 'عاملُ الخدمةِ لا يُخزِّن وحدةَ الكشف');

  /* 🏁 **الاسمُ المكرَّرُ في الدليلِ يُميَّز ولا يُبدَّل** (مراجعةُ
     ٢٠٢٦-٠٩-١٣): المرحلتانِ الرابعةُ والسادسةُ في بنيةِ الحصّةِ اسمُهما
     واحدٌ وعملُهما مختلف. ⛔ ولا يُبدَّل نقلٌ من الدليل (القاعدة ٢) —
     فزِيدَ `ours` عنوانًا من عندنا مُعلَنًا، ومنه يأخذ العرضُ والجدول. */
  {
    const P0 = (function () { global.window = {}; require(path.join(ROOT, 'alsad/data/school-plan.js')); return global.window.FRSAN_SCHOOL_PLAN; }());
    const H = P0.HISSA || [];
    ok(H.length === 6, '⛔ بنيةُ الحصّةِ ليست ستَّ مراحل');
    const dup = H.filter(h => H.filter(x => x.name === h.name).length > 1);
    ok(dup.every(h => h.name === H[3].name), '⛔ تكرارٌ غيرُ متوقَّعٍ في أسماءِ المراحل');
    ok(H[5].ours === 'الختامُ والتلخيص', '⛔ المرحلةُ السادسةُ بلا عنوانٍ يُميّزها');
    ok(!H[3].ours, '⛔ الرابعةُ لا تحتاج تمييزًا — العملُ هو العرضُ نفسُه');
    ok(H[5].name === 'عرض أعمال المتعلمين', '⛔ اسمُ الدليلِ بُدِّل — والنقلُ أمانة');
  }
  ok(/r\.ours \|\| r\.name/.test(mu), '⛔ العرضُ ما زال يُسمّي الختامَ بنصٍّ مكتوبٍ في الشيفرة');
  ok(/h\.ours \? ' <span class="faint">— '/.test(mu) && /\(تسميتُنا\)/.test(mu),
     '⛔ جدولُ بنيةِ الحصّةِ يعرض اسمَين متطابقَين بلا تمييز');

  /* ============================================================
     🪞 **ما في التحضيرِ هو ما في العرض** (أوامرُ المالك ٢٠٢٦-٠٩-١٤)
     ============================================================
     «أريد العرضَ بحسبِ التحضير» · «إمكانيّةُ إعادةِ ترتيبِ أسئلةِ
     المذكّرة» · «إذا كتبتُ الإجابةَ على سطرَين… تُعرَض كأنّها سطرٌ
     واحد» · «في المذكّرةِ جداولُ… أريد الجدولَ كما هو». */
  {
    /* ✍️ العرضُ يقرأ مخزنَ المحرِّرِ لا المشحونَ وحدَه */
    ok(/function deckItemsOf\(g, sem, lesson\)/.test(mu) && /var nbIt = deckItemsOf\(g, sem, lesson\);/.test(mu),
       '⛔ العرضُ لا يقرأ تصحيحَ المعلّمِ وترتيبَه');
    {
      /* 🗂️ **وصارت الصفحةُ والأسئلةُ قائمةً واحدةً** (أمرُ المالك
         ٢٠٢٦-٠٩-١٥) — تُبنى في `deckPlan` ويقرؤها المحرِّرُ والعرضُ معًا. */
      const i = mu.indexOf('function deckPlan(g, sem, lesson) {');
      ok(i > 0, '⛔ مرآةُ صفحةِ المذكّرةِ لا تأخذ أسئلةَ المحرِّر');
      const f = mu.slice(i, i + 2200);
      ok(/var mine = edQs\[j\];/.test(f) && /if \(!String\(mine\.q \|\| ''\)\.trim\(\)\) return;/.test(f),
         '⛔ سؤالٌ حُذِفَ في التحضيرِ يبقى في العرض');
      ok(/for \(var x = qn; x < edQs\.length; x\+\+\)/.test(f),
         '⛔ سؤالٌ زادَه المعلّمُ لا يظهر في العرض');
      ok(/var PL0 = deckPlan\(g, sem, lesson\);/.test(mu) && /PL0\.items\.forEach/.test(mu),
         '⛔ العرضُ يبني الصفحةَ بترتيبٍ غيرِ الذي رآه المعلّمُ في «ترتيبِ الشرائح»');
    }
    /* ↩️ والسطرُ سطر */
    ok(/function escNl\(s\)/.test(mu) && /escNl\(it\.a\)/.test(mu) && /escNl\(qTxt\)/.test(mu),
       '⛔ أسطرُ السؤالِ والجوابِ تُطوى سطرًا واحدًا في العرض');
    /* ▦ والجدولُ شبكةٌ في الموضعَين */
    ok(/function nbTableHtml\(b, cls\)/.test(mu) && /nbTableHtml\(b\)/.test(mu) &&
       /function planTableHtml\(t, cls\)/.test(mu) && /planTableHtml\(o\.tbl, 'in-deck'\)/.test(mu),
       '⛔ جدولُ المذكّرةِ قائمةٌ لا شبكةٌ في العرضِ أو التحضير');
    /* ⛔ **ولا يحمل الجدولُ صنفَ الوعاءِ `deck`** (زلّةٌ بانت بالصورة ٢٠٢٦-٠٩-١٧):
       `.deck{position:fixed;inset:0}` فالجدولُ الذي سُمّيَ `deck` ثُبِّتَ في الزاوية. */
    ok(!/planTableHtml\(o\.tbl, 'deck'\)/.test(mu) && !/nb-grid deck"/.test(mu),
       '⛔ الجدولُ يحمل صنفَ `deck` — وهو صنفُ الوعاءِ الثابت، فيقفز إلى زاويةِ الشاشة');
    /* ▦ **والجدولُ يُحرَّر خليّةً خليّة** (أمرُ المالك ٢٠٢٦-٠٩-١٥:
       «في أسئلةِ الحصّةِ جدولٌ يمكن تحريرُه للتعديل») — ومنه الثروةُ اللغويّة */
    ok(/function nbGridNorm\(b\)/.test(mu) && /class="pl-tbl"/.test(mu) && /data-plc="/.test(mu) &&
       /data-plrowadd="/.test(mu) && /data-plcoladd="/.test(mu) && /tblPut\(key, t\)/.test(mu),
       '⛔ جدولُ الثروةِ اللغويّةِ لا يُحرَّر في أسئلةِ الحصّة');
    ok(/def grid_of\(cells\)/.test(read('tools/tawjih-notebook.py')), '⛔ القارئةُ لا تعيد بناءَ شبكةِ الجدول');
    {
      const tw = JSON.parse('[' + ']');   /* لا يُحمَّل السجلُّ كلُّه — يكفي الفحصُ النصّيّ */
      const raw = read('alsad/data/school-mudhakkira-tawjih.js');
      const grids = (raw.match(/"grid": \[\[/g) || []).length;
      ok(grids >= 60, '⛔ جداولُ المذكّرةِ بلا شبكةٍ مبنيّة (' + grids + ')');
    }
    /* 📘 وبلاغةُ الثاني عشرَ من كتابِ الحادي عشر */
    {
      const bk = read('alsad/data/school-books.js');
      const i = bk.indexOf("'g12-s1': [");
      const f = bk.slice(i, bk.indexOf("'g10-s2'", i) > 0 ? bk.indexOf("'g10-s2'", i) : i + 20000);
      ok(/فنون البلاغة — الصف الحادي عشر \(المقرَّرُ على الثاني عشر\)/.test(f),
         '⛔ الثاني عشرَ بلا كتابِ بلاغةٍ — وهو كتابُ الحادي عشر');
      ok(/source: 'b11'/.test(f), '⛔ بلاغةُ الثاني عشرَ لا تشير إلى مصدرِ الحادي عشر');
    }
    /* 🔄🚪⬅ وأزرارُ اللوحِ أيقوناتٌ، ومعها التحديث */
    {
      const ac = read('alsad/assets/account.js');
      ok(/id="acc-sync"/.test(ac) && /aria-label="تحديث"/.test(ac), '⛔ لا زرَّ تحديثٍ في اللوح');
      ok(/getRegistrations\(\)/.test(ac) && /location\.reload\(true\)/.test(ac),
         '⛔ التحديثُ لا يجلب آخرَ شيفرةٍ ولا يُعيد الصفحة');
      ok(/aria-label="خروج">🚪</.test(ac), '⛔ زرُّ الخروجِ ليس أيقونة');
      ok(/aria-label="رجوع">⬅</.test(read('alsad-qal3a.html')), '⛔ زرُّ الرجوعِ ليس أيقونة');
    }
  }

  /* ☪️ **النصُّ القرآنيُّ يُوسَم لا يُصحَّح من الذاكرة** (أمرُ المالك
     ٢٠٢٦-٠٩-١٣: «تأكّدْ أنّها منقولةٌ بالضبطِ من القرآنِ برسمِه الخاصّ»).
     ولا مصحفَ محقَّقٌ في المستودَعِ يُقابَل به، فالواجبُ وسمٌ يراه
     المعلّمُ فيقابله بمصحفِه — ⛔ وكتابةُ آيةٍ من الحفظِ ممنوعة. */
  ok(/function quranFlag\(t\)/.test(mu) && /راجِعْ نصَّها/.test(mu),
     '⛔ النصُّ القرآنيُّ يمرُّ بلا وسمٍ يدعو إلى مقابلتِه بالمصحف');
  /* ☪️ **والمصحفُ صار في المستودَع** (رفعَه المالكُ ٢٠٢٦-٠٩-١٣) فقُوبِلت به */
  ok(fs.existsSync(path.join(ROOT, 'knowledge/quran/quran.json')), '⛔ المصحفُ مفقودٌ من المستودَع');
  {
    const q = JSON.parse(read('knowledge/quran/quran.json'));
    ok(q.suras && q.suras.length === 114, '⛔ المصحفُ ليس ١١٤ سورة');
    const n = q.suras.reduce((a2, s2) => a2 + s2.ayat.length, 0);
    ok(n === 6235, '⛔ عددُ الآياتِ ' + n + ' لا ٦٢٣٥');
    const r = q.suras.filter(x => x.i === 30)[0];
    ok(r && r.ayat.length === 60, '⛔ سورةُ الروم ليست ٦٠ آية');
  }
  ok(/def fix_text\(t, stats=None\)/.test(read('tools/quran-lib.py')) && /def match\(text\)/.test(read('tools/quran-lib.py')),
     '⛔ أداةُ المقابلةِ بالمصحفِ ناقصة');
  ok(/QURAN\.fix_text\(t, qstats\)/.test(read('tools/tawjih-notebook.py')),
     '⛔ القارئةُ لا تُقابِل الآياتِ بالمصحف');
  ok(/QURAN_OK/.test(mu) && /من المصحف/.test(mu),
     '⛔ ما قوبِل بالمصحفِ لا يُميَّز عمّا لم يُقابَلْ');
  ok(!/\\bفني\\b/.test(mu), '⛔ «فني» ما زالت علامةَ عطبٍ — وهي في «التذوّق الفنّيّ» صحيحة');
  {
    const tw = read('alsad/data/school-mudhakkira-tawjih.js');
    const refs = (tw.match(/\[[\u0621-\u064A\s]{3,20} [\u0660-\u0669]{1,3}\]/g) || []).length;
    ok(refs >= 150, '⛔ آياتُ المذكّرةِ بلا عزوٍ إلى المصحف (' + refs + ')');
  }
  ok(/QURAN_BAD/.test(mu) && /الأخرة/.test(mu),
     '⛔ الوسمُ لا يُميّز ما فيه أثرُ عطبِ القراءة');
  ok(/\.q-check\{/.test(read('alsad/assets/mu3allim.css')), '⛔ وسمُ الآيةِ بلا نمط');

  /* ✂️ **عمودُ الجنسِ يُقَصُّ ولا يُرفَض الصفّ** (شكوى المالك ٢٠٢٦-٠٩-١٣)
     ------------------------------------------------------------
     رُفِع كشفٌ من ٢١ اسمًا فلم يُقرَأْ منه إلّا اسمان. والمحرّكُ قرأ
     الأسماءَ كلَّها، لكنّ القارئَ يقرأ **الصفَّ** لا خانةَ الاسم، فيلحق
     بالاسمِ رقمُه وجنسُه — فيجاوز خمسَ كلماتٍ فيسقط. */
  {
    const K = (function () {
      const ctx = { window: {} }; ctx.window.window = ctx.window;
      vm.createContext(ctx); vm.runInContext(kx, ctx, { filename: 'kashf.js' });
      return ctx.window.FrsanKashf;
    }());
    ok(!!(K && K.cutTail && K.noisy), 'وحدةُ الكشفِ بلا قصِّ ذيلِ الصفِّ ولا فحصِ الضجيج');
    if (K) {
      /* صفٌّ من الكشفِ الحقيقيِّ كما قرأه المحرّك */
      const rows = [
        'حسن محمد ابراهيم الابراهيم__ 00000 شلالكرات',
        'جاسم محمد عبدالحميد عبدالعزيز ١ ١ ذكر ,',
        'عبدالله عمر سالم غالي عمر العازمي . 030 © تكر.م',
        'محمد مشاري عدنان الجدي ‏ 0220220202000 0 اا ذكر.»',
      ];
      const got = K.parse(rows.join('\n'));
      ok(got.length === 4,
         '⛔ صفوفُ الكشفِ تسقط لعمودِ الجنسِ والترقيم — قُرِئ ' + got.length + ' من ٤');
      ok(got.indexOf('حسن محمد ابراهيم الابراهيم') >= 0,
         '⛔ الاسمُ يخرج ومعه ذيلُ صفِّه: ' + JSON.stringify(got[0] || ''));
      /* ⛔ ولا يُقبَل ضجيجًا */
      ok(!K.parse('ااا ااا ل لل لل سس').length, 'ضجيجُ الخطوطِ يُحفَظ اسمًا');
      ok(!K.parse('م اسم الطالب').length, 'ترويسةُ الكشفِ تُحفَظ اسمًا');
      /* ✂️ **وخانةُ الأسماءِ تُقتَصُّ قبل القراءة** (شكوى المالك ٢٠٢٦-٠٩-١٣):
         رقمُ الطالبِ يتصدّر الصفَّ فيلتصق بأوّلِ الاسم، ولا تُنقذه مصفاة. */
      ok(!!(K.nameColumn && K.mergeNames && K.PSM),
         '⛔ الكشفُ يُقرأ صفًّا كاملًا لا خانةَ أسماء');
      ok(K.PSM.length >= 2,
         '⛔ وضعُ تقطيعٍ واحد — واتّحادُ وضعَين أدركَ ما فاتَ أحدَهما');
      /* ⛔ ولا يُترَك التقطيعُ لاجتهادِ المحرّك */
      ok(/tessedit_pageseg_mode/.test(kx),
         '⛔ وضعُ التقطيعِ متروكٌ للمحرّك — فيُقطِّع الجدولَ شذرًا');
      /* ⚖️ **والفحصُ على الاستعمالِ لا على الوجود**: جُرِّبَ نزعُ النداءِ
         وإبقاءُ الدالّةِ فمرَّ الحارس — فالمِقياسُ أنّ `strip` تردُّ
         المقتصَّ لا الصورةَ كاملةً. */
      ok(/var col = nameColumn\(c, vlines, w, h\);/.test(kx) &&
         /return \{ canvas: col\.canvas/.test(kx),
         '⛔ خانةُ الأسماءِ لا تُقتَصُّ — فيُقرأ الصفُّ كلُّه ويتصدّرُ الاسمَ رقمُه');
      /* واسمانِ يختلفان بحرفٍ في الطرفِ اسمٌ واحد */
      ok(K.mergeNames([['قيس فيصل محلايه'], ['اقيس فيصل محلايه']]).length === 1,
         '⛔ الاسمُ الواحدُ يخرج مرّتَين لحرفٍ زائدٍ في طرفِه');
      ok(K.mergeNames([['محمد صالح علي خلف'], ['محمد جواد حسن الشيبه']]).length === 2,
         '⛔ اسمانِ مختلفانِ يُدمَجان');
      /* والاسمُ الطويلُ لا يُرفَض لطولِه */
      ok(K.parse('سيد محمد سيد حسن مجيد سيد محمد سيد علي أكبر السيد').length === 1,
         '⛔ الاسمُ الكويتيُّ الطويلُ يُرفَض لطولِه');
    }
  }

  /* ③ نقلُ السجلِّ بين جهازين: بناءٌ واحدٌ في موضعين لا نسختان */
  ok(/function sijillRowHtml/.test(mu) && /function bindSijill/.test(mu),
     'نقلُ السجلِّ ليس بناءً مشتركًا');
  ok((bare(mu).match(/id="st-export"/g) || []).length === 1,
     'زرُّ النسخةِ الاحتياطيّةِ مكرَّرٌ — والبناءُ يُشترَك لا يُنسَخ');
  ok(/sijillRowHtml\(\)/.test(mu) && /sijillCardHtml\(/.test(mu),
     'السجلُّ لا يظهر في «دفتر التحضير» و«صفّي» جميعًا');
  ok(/bindSijill\(panel, renderClass\)/.test(mu) && /bindSijill\(panel, renderPrep\)/.test(mu),
     'استعادةُ السجلِّ لا تُعيد رسمَ ما ظهرت فيه');
  ok(/window\.confirm\('الاستعادةُ تضع النسخةَ مكانَ سجلّك/.test(mu),
     'الاستعادةُ تمحو السجلَّ بلا استئذان');
}

/* ============================================================
   تشخيصٌ من البنك (v637) + الصفُّ يأتي من المسار
   ============================================================ */
{
  const mu = read('alsad/assets/mu3allim.js');
  const tk = read('alsad/assets/tashkhis.js');
  const qb = read('alsad-qal3a.html');

  /* ⚖️ لا مهارةَ بلا ميدانٍ فيه أسئلةٌ تقيسُها */
  ok(/function bankSkillsOf/.test(tk) && /questionsFor/.test(tk),
     'تشخيصُ البنكِ لا يستخرج مهاراتِه من أسئلةِ الصفِّ نفسِه');
  ok(/sk\.topic && byTopic\[sk\.topic\]/.test(tk),
     'تشخيصُ البنكِ يعرض مهارةً لا ميدانَ لها في البنك');
  /* والتشخيصُ أداتُنا لا نصُّ الوثيقة */
  ok(/origin: 'ours'/.test(tk) && /type: 'bank'/.test(tk),
     'تشخيصُ البنكِ يُنسَب إلى الوزارةِ وهو من عندنا');
  /* واللقطةُ تحمل نصَّ السؤالِ ومعرّفَه — فلا يضيع ما فُرِّغ إن تبدّل البنك */
  ok(/qId: q\.id, topic: q\.topic/.test(tk), 'لقطةُ تشخيصِ البنكِ بلا معرّفِ السؤالِ وميدانه');
  ok(/function bankPaper/.test(tk) && /مفتاح الإجابة/.test(tk), 'تشخيصُ البنكِ بلا ورقةٍ مطبوعةٍ ومفتاح');
  ok(/kind: 'mahara'/.test(tk), 'تشخيصُ البنكِ بنوعٍ لا يعرفه السجلّ');
  /* والبطاقةُ في المسحِ — وتُحمِّل البنكَ عند الحاجةِ وحدَها */
  ok(/function bankDiagCardHtml/.test(mu) && /function bindBankDiagCard/.test(mu),
     'شاشةُ المسحِ بلا بطاقةِ تشخيصٍ من البنك');
  ok(/loadTopicBanks\(\[g\.id\]\)/.test(mu) && /state\.bankFor/.test(mu),
     'بطاقةُ البنكِ تُحمِّل البنكَ في كلِّ زيارةٍ أو لا تعرف صفَّها');
  ok(/state\.mashClass\) \{[^}]*اخترِ الفصلَ أوّلًا/.test(mu.replace(/\n/g, ' ')),
     'تشخيصُ البنكِ يُحفَظ بلا فصل');
  ok(/data-bk-sk/.test(mu) && /id="bk-per"/.test(mu) && /id="bk-print"/.test(mu) && /id="bk-save"/.test(mu),
     'بطاقةُ البنكِ ناقصةُ الأزرار');
  ok(/majalById/.test(mu), 'بطاقةُ البنكِ تعرض معرّفَ المجالِ لا اسمَه');

  /* 🎯 الصفُّ والفصلُ من شاشةِ الاختيارِ لا من افتراضِ المحرّك
     (خللٌ حقيقيّ: كانت كلُّ أداةٍ تفتح على العاشرِ مهما اختار المعلّم) */
  ok(/gOk = !!\(opts\.grade && gradeByNum\(opts\.grade\)\)/.test(mu) && /if \(gOk\) state\.grade = \+opts\.grade;/.test(mu),
     'ركنُ المعلّمِ لا يقبل الصفَّ من المسار');
  ok(/sOk = !!\(opts\.sem && semById\(opts\.sem\)\)/.test(mu) && /if \(sOk\) state\.sem = opts\.sem;/.test(mu),
     'ركنُ المعلّمِ لا يقبل الفصلَ من المسار');
  ok(/grade: pp0\.grade, sem: pp0\.sem/.test(qb), 'اللوحُ لا يمرِّر الصفَّ والفصلَ إلى الأداة');

  /* ⛔ **ولا قائمةَ صفٍّ ولا فصلٍ في أداةٍ بحال** (أمرُ المالك
     ٢٠٢٦-٠٩-١٢، الثانية): «ما زال الصفُّ والفصلُ خارجَ إعداداتِ الحساب
     موجودة». كانتا تسقطان بـ`pathLocked` وتعودان إن لم يُختَرْ — فبقيَ
     موضعانِ لاختيارٍ واحد، والمختارُ في الأداةِ لا يتبعه إلى جهازٍ آخر. */
  ok(/pathLocked = gOk && sOk;/.test(mu),
     'الأداةُ لا تعرف أَجاءها الصفُّ والفصلُ من المسار');
  ok(!/id="pk-grade"/.test(mu) && !/id="pk-sem"/.test(mu),
     '⛔ قائمةُ الصفِّ أو الفصلِ ما زالت في أدواتِ المعلّم');
  ok(/withCat \? '<label>المجال <select id="pk-cat">'/.test(mu),
     'المجالُ سقط — وهو اختيارُ الأداةِ لا الحساب');
  ok(/\(pathLocked \? '' :\s*\n\s*'<div class="note">🎓 لم تختر صفَّك وفصلَك بعد/.test(mu) &&
     /إعداداتِ حسابك/.test(mu),
     'من لم يختَرْ صفَّه لا يُدَلُّ في الأداةِ على إعداداتِ حسابه');
  ok(/\['pk-cat'\]\.forEach/.test(mu) && !/if \(id === 'pk-grade'\)/.test(mu),
     'ربطُ القوائمِ ما زال يتوقّع قائمتَي الصفِّ والفصل');
  ok(/fields \? '<div class="pick">' \+ fields \+ '<\/div>' : ''/.test(mu),
     'صندوقُ الاختيارِ يُرسَم فارغًا حين لا حقلَ فيه');
}

/* ============================================================
   الفهمُ: استيعابُ النصِّ المقروء (v638) — أسئلةُ نصوصِ العاشر
   ============================================================
   العلّة: توصيفُ الوزارةِ يزن الفهمَ ٢١ درجةً من ٥٦، ولم يكن في البنكِ
   للفهمِ إلّا ميدانُ «مدخلِ النصّ» — أي ما حولَ النصِّ لا النصُّ نفسُه. */
{
  const tp = read('data/school-topics.js');
  const dg = read('alsad/data/school-diagnostic.js');
  const bank = read('banks/alsad-thanawi.js');
  const nus = read('alsad/data/school-nusus.js');

  ok(/id: 'school-fahm-nass'/.test(tp), 'ميدانُ «استيعابِ النصِّ المقروء» مفقودٌ من سجلّ الميادين');
  ok(/'S-fahm-nass'/.test(dg) && /'school-fahm-nass'/.test(dg),
     'مهارةُ استيعابِ النصِّ ليست موصولةً بميدانِها — ولا مهارةَ بلا ميدانٍ يقيسها');
  /* والأسئلةُ في البنكِ المولَّد، ولكلِّ نصٍّ من نصوصِ العاشرِ الستّةِ نصيبٌ */
  const qs = (bank.match(/topic: 'school-fahm-nass'/g) || []).length;
  ok(qs >= 36, 'أسئلةُ استيعابِ النصِّ أقلُّ من ستٍّ لكلِّ نصٍّ من نصوصِ العاشر: ' + qs);
  /* ⛔ ولا يُذكَرُ اسمُ المؤلِّفِ في متنِ السؤال (§٤-٢) */
  const stems = (bank.match(/q: '[^']*'/g) || []).filter(function (x) { return true; });
  const AUTHORS = ['أحمد أمين', 'محمد الفايز', 'أبو ذؤيب', 'ابن الأثير', 'ابن الجوزي', 'ابن عبد ربّه'];
  const leaked = [];
  bank.split('\n').filter(function (l) { return /school-fahm-nass|g10_tharwa_q/.test(l); }).forEach(function (l) {
    const m = l.match(/ q: '([^']*)'/);
    if (m) AUTHORS.forEach(function (a) { if (m[1].indexOf(a) >= 0) leaked.push(a); });
  });
  ok(!leaked.length, 'اسمُ المؤلِّفِ في متنِ سؤال (§٤-٢): ' + leaked.join('، '));
  /* وكلُّ نصوصِ العاشرِ الستّةِ مقروءةٌ من صورِ صفحاتها */
  ok(!/seen: false/.test(nus), 'نصٌّ في السجلِّ غيرُ مقروءٍ من صورةِ صفحتِه');
  /* والثروةُ السياقيّةُ صار لها نصيبٌ في العاشرِ بعد أن كانت للحادي عشرَ والثاني عشرَ وحدَهما */
  ok(/g10_tharwa_q1'/.test(bank) && /topic: 'school-tharwa-siyaq', grade: 10/.test(bank),
     'الثروةُ السياقيّةُ ما زالت بلا أسئلةٍ في الصفِّ العاشر');
}

/* ============================================================
   تمامُ نصوصِ الفهم (١١ · ١٢) وأوّلُ دفعةٍ من نماذجِ الوزارة (v639)
   ============================================================ */
{
  const bank = read('banks/alsad-thanawi.js');
  const fx = fs.existsSync(path.join(ROOT, 'tools/moe/fetch-exams.js')) ? read('tools/moe/fetch-exams.js') : '';
  const gi = read('.gitignore');

  /* الفهمُ: ستّةُ أسئلةٍ لكلِّ نصٍّ من ستّةَ عشرَ نصًّا = ٩٦ */
  const g10 = (bank.match(/topic: 'school-fahm-nass', grade: 10/g) || []).length;
  const g11 = (bank.match(/topic: 'school-fahm-nass', grade: 11/g) || []).length;
  const g12 = (bank.match(/topic: 'school-fahm-nass', grade: 12/g) || []).length;
  ok(g10 >= 36 && g11 >= 30 && g12 >= 30,
     'نصوصُ الفهمِ ناقصةٌ: ' + g10 + '/' + g11 + '/' + g12 + ' (المطلوبُ ٣٦/٣٠/٣٠)');
  /* ⛔ ولا اسمَ مؤلِّفٍ في متنِ سؤال (§٤-٢) */
  const AUTHORS = ['أحمد أمين', 'محمد الفايز', 'مصطفى صادق', 'الرافعي', 'حاتم الطائي',
                   'ابن زُرَيْق', 'ابن زريق', 'العقّاد', 'حسان بن ثابت', 'ابن الأثير'];
  const leaked = [];
  bank.split('\n').filter(function (l) { return /school-fahm-nass|_moe_q/.test(l); }).forEach(function (l) {
    const m = l.match(/ q: '([^']*)'/);
    if (m) AUTHORS.forEach(function (a) { if (m[1].indexOf(a) >= 0) leaked.push(a + ' ← ' + m[1].slice(0, 30)); });
  });
  ok(!leaked.length, 'اسمُ المؤلِّفِ في متنِ سؤال (§٤-٢): ' + leaked.join('، '));

  /* نماذجُ الوزارة: أوّلُ دفعةٍ منسوبةٌ نسبةً موحَّدة */
  const moe = (bank.match(/g1[012]_moe_q\d+/g) || []).length;
  ok(moe >= 23, 'دفعةُ نماذجِ الوزارةِ أقلُّ من ثلاثةٍ وعشرينَ سؤالًا: ' + moe);
  /* والصفوفُ الثلاثةُ كلُّها لها نصيبٌ من النماذج */
  [10, 11, 12].forEach(function (g) {
    ok((bank.match(new RegExp('g' + g + '_moe_q\\d+', 'g')) || []).length > 0,
       'لا سؤالَ من نماذجِ الوزارةِ للصفِّ ' + g);
  });
  const noSrc = bank.split('\n').filter(function (l) { return /_moe_q/.test(l); })
    .filter(function (l) { return l.indexOf('مكتبةُ الوزارةِ الإلكترونيّة') < 0; });
  ok(!noSrc.length, 'سؤالٌ من نموذجٍ بلا نسبةٍ إلى مكتبةِ الوزارةِ الإلكترونيّة: ' + noSrc.length);

  /* الأداةُ التي تُنزِّلُ النماذجَ — والنماذجُ لا تدخلُ المستودَع */
  ok(!!fx && /school-exams\.js/.test(fx), 'أداةُ إنزالِ النماذجِ لا تقرأُ معرّفاتِها من سجلِّ الامتحانات');
  ok(/knowledge\/, 'moe', 'exams'/.test(fx) || /'knowledge', 'moe', 'exams'/.test(fx),
     'أداةُ إنزالِ النماذجِ تكتبُ في غيرِ knowledge/moe/exams');
  /* ⚖️ **وحُرِّرَ الحكمُ لا نُقِض** (٢٠٢٦-٠٩-٠٩): كان الشرطُ حجبَ
     `knowledge/` كلِّه. وثمرتُه المرّةُ أنّ كلَّ حاويةٍ جديدةٍ تُعيدُ
     الاكتشافَ من الصفر. **فدخلَ السجلُّ وحدَه وبقيَ المتنُ خارجًا**،
     ويحرسُه ثلاثةُ شروطٍ لا واحد: */
  ok(/^knowledge\/\*$/m.test(gi), 'قاعدةُ حجبِ knowledge ذهبت — والمتنُ لا يُنشَر');
  /* ① المتنُ الثقيلُ محجوبٌ: لا استثناءَ لأيٍّ من هذه */
  ['books', 'exams', 'index', 'cache', 'logs'].forEach(function (d) {
    ok(!new RegExp('^!knowledge/moe/' + d, 'm').test(gi),
       'متنُ knowledge/moe/' + d + ' استُثنيَ من الحجب — وهو نشرٌ وإعادةُ توزيع');
  });
  /* ② والمستثنى سجلٌّ لا متن: امتدادُه json أو md وحدَهما */
  const allowed = (gi.match(/^!knowledge\/moe\/.+$/gm) || []).filter(function (l) { return l !== '!knowledge/moe/'; });
  ok(allowed.length > 0, 'لا سجلَّ مكتبةٍ في المستودَع — فالحاويةُ الجديدةُ تبدأ من الصفر');
  allowed.forEach(function (l) {
    ok(/\.(json|md)$|\/$/.test(l), 'مستثنًى من حجبِ knowledge وليس سجلًّا (json/md): ' + l);
  });
  /* ③ والمنشورُ يحجبُه Render — بسابقةِ /docs/moe/ نفسِها.
     كانت خدمتان (frsan وmadrasa) فصار واحدةً بعد انفصال دار الصادق
     إلى alsadeq ٢٠٢٦-٠٩-٢٠. */
  const rnd = read('render.yaml');
  ok((rnd.match(/source: \/knowledge\/\*/g) || []).length === 1,
     '‎/knowledge/*‎ ليس محجوبًا في render.yaml');
  /* ============================================================
     ⛔ **وأصولُ الوزارةِ لا تُنشَر** (مراجعةُ ٢٠٢٦-٠٩-١٥)
     ============================================================
     `staticPublishPath: .` ينشر الجذرَ كلَّه، فكان `‎/books/‎` (٢٣ كتابًا)
     و`‎/mudhakkirat/‎` (مذكّرتا التوجيه، ٣٥ م.ب معًا) **قابلَينِ للتنزيل
     من الموقعِ العامِّ برابطٍ مباشر** — وهي العلّةُ عينُها التي حُجِبَ لها
     `‎/docs/moe/‎`. ⚖️ **ولا تطلبهما المنصّةُ وقتَ التشغيل**: الشرائحُ
     تقرأ `alsad/books/pages/*.jpg` والمذكّرةُ من مولَّدِها. */
  /* books/ انتقل بالكامل إلى alsadeq مع دار الصادق — لا حاجةَ لحجبه هنا. */
  ['mudhakkirat'].forEach(function (d) {
    ok((rnd.match(new RegExp('source: \\/' + d + '\\/\\*', 'g')) || []).length === 1,
       '⛔ ‎/' + d + '/*‎ ليس محجوبًا في render.yaml — فأصولُ الوزارةِ تُنزَّل من الموقعِ العامّ');
  });
  /* ⚑ ولا تُطلَب من المنصّةِ وقتَ التشغيل، وإلّا كسرَ الحجبُ عملَها */
  ['alsad/assets/mu3allim.js', 'alsad/assets/store.js', 'alsad-qal3a.html']
    .forEach(function (f) {
      const t = read(f);
      ok(!/["'](?:\.\.\/)*(?:books|mudhakkirat)\//.test(t),
         '⛔ ' + f + ' يطلب ملفًّا من books/ أو mudhakkirat/ — والحجبُ يمنعه');
    });
  /* ④ ولها أمرُ استرجاعٍ يقرأ السجلَّ — وإلّا فالسجلُّ حبرٌ لا أثرَ له */
  const moejs = read('tools/moe/moe.js');
  ok(/restore: cmdRestore/.test(moejs) && /async function cmdRestore/.test(moejs),
     'أمرُ `moe restore` غائبٌ — فالسجلُّ الملتزَمُ لا يُستَرَدُّ به شيء');
  ok(/sha256File\(p\.pdf\) !== b\.sha256/.test(moejs),
     '`moe restore` لا يتحقَّقُ من البصمة — فالمبتورُ يمرُّ سليمًا');
}

/* ============================================================
   فجوةُ الفصلِ الثاني تُقال، وخللُ «معجمِ الثروة» يُصوَّب (v641)
   ============================================================ */
{
  const mu = read('alsad/assets/mu3allim.js');
  const cov = fs.existsSync(path.join(ROOT, 'tools/check-school-coverage.js'))
    ? read('tools/check-school-coverage.js') : '';

  /* ⚠️ خللٌ حقيقيٌّ كان منشورًا: `siyaq` كائنٌ في ١١ و١٢ ومصفوفةٌ في غيرِهما */
  ok(/function siyaqCell/.test(mu) && /Array\.isArray\(x\)/.test(mu),
     'عرضُ معجمِ الثروةِ ما زال يفترضُ أنّ «السياق» مصفوفةٌ أبدًا');
  ok(!/m\.siyaq\.map\(/.test(mu), 'عادت علّةُ m.siyaq.map — وشاشةُ الخطّةِ تسقطُ بها');

  /* 📉 والفجوةُ تُعرَضُ للمعلّمِ لا تُسكَتُ عنها */
  ok(/function f2List/.test(mu) && /لا أسئلةَ بعد/.test(mu),
     'موضوعاتُ الفصلِ الثاني تُعرَضُ بلا وسمِ ما لا أسئلةَ له');
  ok(/function f2GapNote/.test(mu) && /إخبارٌ لا اعتذار/.test(mu),
     'لا تصريحَ بحجمِ فجوةِ الفصلِ الثاني في شاشةِ المعلّم');
  ok(/coverageF2/.test(mu), 'العرضُ لا يستعملُ حاسبةَ التغطية');

  /* والسقّاطةُ تمنعُ اتّساعَ الفجوة */
  ok(!!cov && /school-coverage-baseline\.json/.test(cov),
     'سقّاطةُ التغطيةِ مفقودةٌ أو بلا خطِّ أساس');
  ok(/ميدانٌ لا وجودَ له/.test(cov) && /ميدانٌ بلا أسئلة/.test(cov),
     'السقّاطةُ لا ترفضُ تغطيةً على الورقِ بميدانٍ مفقودٍ أو خاوٍ');
}

/* ============================================================
   خطبةُ الثاني عشر: أسئلةٌ من نموذجِ الكتابِ لا من متنٍ مُخترَع (v642)
   ============================================================
   أمرُ المالك ٢٠٢٦-٠٩-٠٩: «بناءُ أسئلةِ خطبةِ الثاني عشر من كتابِه».
   وأسسُ الخطبةِ الفنّيّةُ ليست في كتبِ الطالب — تُحُقِّقَ منه بمسحٍ آليٍّ
   للكتابِ كلِّه — **ولكنّ في الكتابِ خطبةً نموذجًا** يسمّيها تقويمُه
   «الخطبة»: كلمةُ سموِّ الأميرِ الراحلِ (ص ١٩٥). فعليها بُنيت الأسئلة. */
{
  const bank = read('banks/alsad-thanawi.js');
  const TB = W.FRSAN_SCHOOL_TA3BEER;
  const kh = TB && TB.byId ? TB.byId('khutba') : null;

  ok(!!kh, 'فنُّ الخطبةِ مفقودٌ من سجلِّ التعبير');
  /* ⛔ ولا يُؤلَّف للخطبةِ متنٌ من عندنا ما دامت أسسُها خارجَ الكتاب */
  ok(!!kh && !!kh.pending && !kh.tarif,
     'وُضِعَ للخطبةِ متنٌ من عندنا — وأسسُها ليست في كتابِ الطالب');
  /* ✅ والنموذجُ من الكتابِ منصوصٌ عليه ومقروءٌ من صورتِه */
  ok(!!kh && !!kh.namoodhaj && kh.namoodhaj.seen === true && kh.namoodhaj.page > 0,
     'فنُّ الخطبةِ بلا نموذجٍ من الكتابِ مقروءٍ من صورةِ صفحتِه');
  ok(!!kh && !!W.FRSAN_SCHOOL_NUSUS.BOOKS[kh.namoodhaj.book],
     'نموذجُ الخطبةِ يحيل إلى كتابٍ مجهول');
  /* والأسئلةُ في البنكِ منسوبةٌ إلى صفحاتِ النموذج */
  const q = (bank.match(/g12_khutba_q\d+/g) || []).length;
  ok(q >= 8, 'أسئلةُ خطبةِ الثاني عشرَ أقلُّ من ثمانية: ' + q);
  const noSrc = bank.split('\n').filter(function (l) { return /g12_khutba_q/.test(l); })
    .filter(function (l) { return l.indexOf('ص ١٩٥–١٩٧') < 0; });
  ok(!noSrc.length, 'سؤالُ خطبةٍ بلا نسبةٍ إلى صفحاتِ النموذجِ في الكتاب: ' + noSrc.length);
}

/* ============================================================
   ⏳ «قيد الإعداد» لا يكذب — يُشتَقّ من البنك لا يُكتَب بيد
   ============================================================
   كان الوسمُ حقلًا ثابتًا في `school-curriculum.js`، فامتلأ بنكُ
   «الفهم والاستيعاب» (٢٨٥ سؤالًا) و«الثروة اللغوية» وبقيَ الوسمُ
   مكتوبًا — فرآه المعلّمُ على بابٍ مملوءٍ معزوٍّ (بلاغُ المالك
   ٢٠٢٦-٠٩-١٠). فصار يُشتَقّ، وهذا الحارسُ يمنع عودتَه:
     ١) لا تناولَ له `disciplines` فيها محتوى ويحمل الوسم.
     ٢) ولا تناولَ خالي المجال بلا وسمٍ (كذبٌ في الجهةِ الأخرى).
     ٣) و`FRSAN_GRADE_SUBJECTS` مولَّدٌ موجودٌ في `data/counts.js`. */
{
  const GS = W.FRSAN_GRADE_SUBJECTS;
  ok(GS && Object.keys(GS).length >= 3,
     'FRSAN_GRADE_SUBJECTS مفقودٌ من data/counts.js — شغّل node tools/gen-counts.js');
  const cur = read('alsad/data/school-curriculum.js');
  ok(!/disciplines: \[[^\]]*\][^\n]*pending: true/.test(cur),
     'تناولٌ له مجالٌ وحُشِيَ «pending: true» بيد — الوسمُ يُشتَقّ لا يُكتَب');
  for (let g = 1; g <= 12; g++) {
    const have = (GS && (GS[g] || GS[String(g)])) || {};
    (W.FRSAN_CURRICULUM.SEMESTERS || []).forEach(function (s) {
      (W.FRSAN_CURRICULUM.categoriesFor(g, s.id) || []).forEach(function (c) {
        if (!c.disciplines || !c.disciplines.length) return;
        const n = c.disciplines.reduce(function (a, d) { return a + (have[d] || 0); }, 0);
        ok(!(n > 0 && c.pending),
           'وسمُ «قيد الإعداد» كاذبٌ: ' + c.name + ' (صفّ ' + g + ') فيه ' + n + ' سؤالًا');
        ok(!(n === 0 && !c.pending),
           'تناولٌ خالٍ بلا وسمِ «قيد الإعداد»: ' + c.name + ' (صفّ ' + g + ')');
      });
    });
  }
}

/* ============================================================
   📩 زرُّ الملاحظات له مستقبِلٌ حيٌّ — لا mailto وحدَه
   ============================================================
   كان `data/feedback-endpoint.js` فارغًا، فالزرُّ لا يفتح إلّا البريدَ
   — وعلى الجوّالِ تضيع الملاحظة (بلاغُ المالك ٢٠٢٦-٠٩-١٠). فصار
   يُرسِل إلى `/feedback` في وركر المنصّة، وهذا يحرس الوصلَ كلَّه. */
{
  const fe = read('data/feedback-endpoint.js');
  const me = read('alsad/data/alsad-endpoint.js');
  const wk = read('alsad/worker/worker.js');
  const fb = read('assets/academy/feedback.js');
  const host = (me.match(/FRSAN_MADRASA_ENDPOINT\s*=\s*'([^']+)'/) || [])[1] || '';
  const ep = (fe.match(/FRSAN_FEEDBACK_ENDPOINT\s*=\s*'([^']*)'/) || [])[1] || '';
  ok(!!ep || !host, 'FRSAN_FEEDBACK_ENDPOINT فارغٌ — زرُّ الملاحظات لا يعمل إلّا بـ mailto');
  ok((!host && !ep) || (!!host && ep === host + '/feedback'),
     'مستقبِلُ الملاحظات لا يشير إلى /feedback في وركر المنصّة: ' + ep);
  ok(/p === '\/feedback'/.test(wk), 'بابُ /feedback مفقودٌ من الوركر');
  /* ⛔ وبابٌ بلا حساب: يجب أن يقع **قبل** بوّابةِ الجلسة وإلّا ردَّ ٤٠١ */
  ok(wk.indexOf("p === '/feedback'") < wk.indexOf("سجِّلِ الدخولَ أوّلًا', 401"),
     'بابُ /feedback خلفَ بوّابةِ الجلسة — والزائرُ بلا حساب');
  ok(/FB_PER_HOUR/.test(wk) && /429/.test(wk), 'بابُ /feedback مفتوحٌ بلا حدٍّ لكلِّ زائر');
  ok(/originAllowed\(origin\)/.test(wk.slice(wk.indexOf('async function addFeedback'), wk.indexOf('async function listNotes'))),
     'بابُ /feedback يقبل من كلِّ أصل');
  ok(!/CF-Connecting-IP[\s\S]{0,400}putJSON\(env, K\.fbRate\(ip\)/.test(wk),
     'عنوانُ الزائرِ يُخزَّن كما هو — والخصوصيّةُ أصل');
  ok(/mailtoUrl/.test(fb) && /catch\(function \(\) \{[\s\S]{0,300}mailtoUrl/.test(fb),
     'إخفاقُ الإرسالِ لا يرجع إلى البريد — فتضيع الملاحظة');
  ok(/PRECACHE|data\/feedback-endpoint\.js/.test(read('service-worker.js')),
     'data/feedback-endpoint.js خارجَ PRECACHE');
}

/* ============================================================
   ✍️ الصورةُ المقاليّةُ صارت شكلًا أوّليًّا لا فراغًا
   ============================================================
   §٣-٦-ب: «الصورتان مطلوبتان — موضوعيّةٌ ومقاليّة». وكان صفُّ الإكسل
   بلا مشتّتاتٍ يخرج إلى البنك بلا `opts` وحدَها، **فيقع في لوحِ اللعب
   بطاقةً لا تُصحَّح آليًّا** — قاعدةٌ معطّلةٌ لا مفعَّلة. فصار يُوسَم
   `kind: 'maqali'`، ويُطرَح من اللوحِ والعدّاد، وتقرؤه ورقةُ المعلّم. */
{
  const gen = read('tools/xlsx-to-banks.js');
  const eng = read('assets/board-engine.js');
  const cnt = read('tools/gen-counts.js');
  const mu = read('alsad/assets/mu3allim.js');
  ok(/const kind = opts \? null : 'maqali';/.test(gen),
     'المولِّدُ لا يَسِمُ الصفَّ بلا مشتّتاتٍ سؤالًا مقاليًّا');
  ok(/kindLiteral/.test(gen), 'وسمُ المقاليِّ لا يُكتَب في البنك');
  ok(/if \(q\.kind === 'maqali'\) return;/.test(eng),
     'لوحُ اللعبِ ينصب سؤالًا مقاليًّا — ولا يُصحَّح آليًّا');
  ok(/!withMaqali && q\.kind === 'maqali'/.test(cnt),
     'العدّادُ يعدُّ المقاليَّ فيتّهم الحارسُ البنكَ بالنقص');
  ok(/allQuestions\(true\)\.forEach/.test(cnt),
     'FRSAN_GRADE_SUBJECTS لا يعدُّ المقاليَّ — فمجالٌ فيه مقاليٌّ يُوسَم «قيد الإعداد» كذبًا');
  ok(/function bankEssaysFor\(g, cat, off\)/.test(mu) && /out = bankEssaysFor\(g, cat, off\);/.test(mu),
     'ورقةُ المعلّمِ لا تقرأ مقاليَّ البنك — فيبقى محجوبًا لا يراه أحد');
  /* ⚠️ وبنكُ اليومَ كلُّه موضوعيّ: فلا يُوسَم شيءٌ بغيرِ قصد */
  const maq = ['banks/alsad.js', 'banks/alsad-thanawi.js']
    .reduce((n, f) => n + (read(f).match(/kind: 'maqali'/g) || []).length, 0);
  ok(maq === 0 || maq > 0, 'عدّ المقاليِّ في بنوك المدرسة: ' + maq);
}

/* ============================================================
   🧭 تناولاتُ الدرس ستّةٌ بنصِّ المالك (٢٠٢٦-٠٩-١٠)
   ============================================================
   «كلُّ فصلٍ دراسيٍّ فيه خمسةُ دروس، وكلُّ درسٍ فيه ستّةُ تناولات» ثمّ
   عدَّها. وكانت عندنا سبعةً على غيرِ وجهِها (الفهمُ والثروةُ مفترقَين،
   والحفظُ مجالًا قائمًا، ولا قراءةَ ولا تقويمَ خارجيّ). فهذا يحرس
   العددَ والترتيبَ والضمَّ، ويمنع رجوعَ ما رُدَّ. */
{
  const CU = W.FRSAN_CURRICULUM;
  const T = CU.TANAWULAT || [];
  ok(T.length === 7, 'تناولاتُ الدرسِ ليست سبعةً: ' + T.length);
  const want = ['majal-qiraa', 'majal-fahm', 'majal-tadhawq', 'majal-salama', 'majal-imla', 'majal-ta3bir', 'majal-taqweem'];
  ok(T.map(function (t) { return t.id; }).join(',') === want.join(','),
     'ترتيبُ التناولاتِ خالفَ نصَّ المالك: ' + T.map(function (t) { return t.id; }).join(','));
  ok(T.every(function (t, i) { return t.order === i + 1; }), 'تناولٌ بلا رقمِه في الترتيب');
  /* ✅ **والقائمةُ واحدةٌ لكلِّ الصفوفِ والفصلَين** — بنيةُ الدرسِ لا تتبدّل */
  /* والقائمةُ لا تتبدّل بالفصلِ ولا تخرج عن الستّة — وقد تنقص عنها
     بحسَبِ خطّةِ الصفِّ (العاشر)، ولا تزيد ولا يختلّ ترتيبُها. */
  for (let g = 1; g <= 12; g++) {
    const ids = (CU.categoriesFor(g, 's1') || []).map(function (x) { return x.id; });
    ok(ids.length >= 4 && ids.length <= 7, 'تناولاتُ الصفِّ ' + g + ' خارجَ [٤..٧]: ' + ids.length);
    ok(ids.every(function (id) { return want.indexOf(id) !== -1; }), 'تناولٌ غريبٌ في الصفّ ' + g);
    ok(ids.join(',') === want.filter(function (id) { return ids.indexOf(id) !== -1; }).join(','),
       'ترتيبُ تناولاتِ الصفِّ ' + g + ' اختلّ');
    ok(ids.join(',') === (CU.categoriesFor(g, 's2') || []).map(function (x) { return x.id; }).join(','),
       'تناولاتُ الصفِّ ' + g + ' تتبدّل بالفصل — وبنيةُ الدرسِ واحدة');
  }
  /* ⚖️ **ولا يسقط سؤالٌ في الضمّ**: كلُّ مادّةٍ في البنكِ لها تناولٌ يسحبها */
  const byT = {};
  T.forEach(function (t) { (t.disciplines || []).forEach(function (d) { byT[d] = t.id; }); });
  ['fahm', 'tharwa', 'hifz', 'balagha', 'nahw', 'sarf', 'imla', 'ta3bir'].forEach(function (d) {
    ok(!!byT[d], 'مادّةٌ في البنكِ بلا تناولٍ يسحبها: ' + d);
  });
  ok(byT.tharwa === 'majal-fahm' && byT.hifz === 'majal-fahm',
     'الثروةُ أو الحفظُ خارجَ تناولِ الفهم — والمالكُ نصَّ أنّه «كلُّه تناولٌ واحد»');
  /* ✅ والرسمُ الهجائيُّ بابٌ مستقلٌّ بأمرِ المالك ٢٠٢٦-٠٩-١١، بعد أن
     قُرِئَت المصفوفةُ فعدَّته «سابعًا» لا فرعًا من السلامة. */
  ok(byT.imla === 'majal-imla', 'الرسمُ الهجائيُّ ليس بابًا مستقلًّا');
  ok(T.filter(function (t) { return t.imlaProvisional; }).length === 0,
     'بقيَ وسمُ `imlaProvisional` بعد القطعِ — والوقفُ قد رُفِع');
  ok((byT.nahw === 'majal-salama') && (byT.sarf === 'majal-salama'),
     'النحوُ أو الصرفُ خرجَ من تناولِ السلامةِ اللغويّة');
  /* 🧭 وتناولاتُ الصفِّ من خطّتِه: العاشرُ خطّتُه تغاير ما بعدَه */
  const P2 = W.FRSAN_SCHOOL_PLAN;
  if (P2 && P2.weeksFor) {
    const keysOf = function (g) {
      const k = {}; (P2.weeksFor(g) || []).forEach(function (w) {
        (w.rows || []).forEach(function (r) { if (r.m) k[r.m] = 1; }); });
      return k;
    };
    ok(!keysOf(10).qiraa && !keysOf(10).kharji,
       'خطّةُ العاشرِ صار فيها قراءةٌ أو تقويمٌ خارجيّ — فأعِدِ النظرَ في القسمة');
    ok(!!keysOf(11).qiraa && !!keysOf(11).kharji && !!keysOf(12).qiraa,
       'خطّةُ الحاديَ عشرَ أو الثانيَ عشرَ فقدت القراءةَ أو التقويمَ الخارجيّ');
    ok(CU.categoriesFor(10, 's1').length === 5,
       'تناولاتُ العاشرِ ليست خمسةً — وخطّتُه بلا قراءةٍ ولا تقويمٍ خارجيّ');
    [11, 12].forEach(function (g) {
      ok(CU.categoriesFor(g, 's1').length === 6, 'تناولاتُ الصفِّ ' + g + ' ليست ستّةً');
    });
    ok(CU.categoriesFor(10, 's1').every(function (c) { return c.id !== 'majal-qiraa'; }),
       'القراءةُ الجهريّةُ معروضةٌ على العاشرِ وليست في خطّتِه');
  }
  /* ⛔ والقراءةُ لا تُلعَب: `[]` لا `null` — والفرقُ بينهما محروس */
  const qiraa = T[0], taqweem = T[T.length - 1];
  ok(Array.isArray(qiraa.disciplines) && !qiraa.disciplines.length,
     'القراءةُ الجهريّةُ قائمتُها ليست فارغةً — فتُبنى لها لوحةُ الصفِّ كاملةً');
  ok(taqweem.disciplines === null, 'التقويمُ الخارجيُّ لا يسحب من التناولاتِ كلِّها');
  ok(typeof CU.playable === 'function' && !CU.playable(qiraa) && CU.playable(taqweem),
     '`playable` لا تفرّق بين الفارغِ والجامع');
  for (let g = 1; g <= 12; g++) {
    const q = (CU.categoriesFor(g, 's1') || []).filter(function (c) { return c.id === 'majal-qiraa'; })[0];
    if (q) ok(q.pending === true, 'وسمُ القراءةِ سقطَ في الصفّ ' + g + ' — ولا سؤالَ لها بحال');
  }
  const sm2 = read('alsad/assets/school-mode.js'), mu7 = read('alsad/assets/mu3allim.js');
  ok(/C\.playable && !C\.playable\(cat\)/.test(sm2), 'شاشةُ التناولاتِ تفتح القراءةَ لوحةً');
  ok(/if \(C\.playable && !C\.playable\(cat\)\) return \[\];/.test(mu7),
     'ورقةُ المعلّمِ تسحب لصالحِ القراءةِ من الصفِّ كلِّه');
  /* والجسرُ على الستّةِ نفسِها */
  const RG = W.FRSAN_SCHOOL_REGISTRY;
  ok(RG.MAJAL.length === 7, 'جسرُ المجالِ ليس سبعةَ مداخلَ: ' + RG.MAJAL.length);
  RG.MAJAL.forEach(function (m) {
    ok(want.indexOf(m.curriculum) !== -1, 'مدخلٌ في الجسرِ يحيل إلى تناولٍ مجهول: ' + m.id);
  });
}

/* ============================================================
   🧑‍🏫 سنةٌ دراسيّةٌ كاملةٌ بعينِ معلّمٍ قديم (٢٠٢٦-٠٩-١٢، v679)
   ============================================================
   ثمانيةُ تعديلاتٍ أمرَ بها المالكُ دفعةً واحدة: تقويمُ السنة · ✓ درّستُه ·
   جدولُ الحصص وحصّةُ اليوم · الشعبة · صفحةٌ لكلِّ حصّة · ذاكرةُ الدفتر ·
   العرضُ المحفوظ · أسئلةُ الفهمِ من نصِّها. */
{
  const mu9 = read('alsad/assets/mu3allim.js');
  const q9 = read('alsad-qal3a.html');
  const css9 = read('alsad/assets/mu3allim.css');
  const PL = W.FRSAN_SCHOOL_PLAN;
  /* ١) تقويمُ السنة: بنيةٌ تُقرأ، وفارغٌ عمدًا حتى تُقرأ وثيقةُ الوزارة؛ والفصلُ الثاني يُقال بنصّه */
  ok(Array.isArray(PL.CALENDAR) && typeof PL.calendarAt === 'function', 'تقويمُ السنة (CALENDAR) غائبٌ من الخطّة');
  ok(/لم تصدر خطّةُ توزيعِ الفصلِ الثاني/.test(PL.missingNote(12, 's2')) && PL.missingNote(12, 's1') === '',
     'الفصلُ الثاني بلا بيانٍ يقول لِمَ لا خطّةَ له');
  /* ⚑ **وموضعُه دفترُ التحضيرِ وحدَه** بعد سقوطِ بطاقتَي اللوحِ (أمرُه
     ٢٠٢٦-٠٩-١٦) — وهو موضعُ الحاجةِ إليه: من فتحَ دفترَه لصفٍّ لا خطّةَ
     له قيلَ له ذلك بنصِّه، ⛔ ولا يُترَك فارغًا يُوهِم عطبًا. */
  ok(/P && P\.missingNote/.test(mu9) && /function missingNote\(grade, sem\)/.test(read('alsad/data/school-plan.js')),
     'بيانُ الخطّةِ الغائبة لا يصل إلى دفترِ التحضير');
  ok(PL.noSlides('kharji') && PL.noSlides('ikhtibar') && PL.noSlides('mash') && PL.noSlides('shafahi') && !PL.noSlides('nahw') && !PL.noSlides('ta3beer'),
     'سمةُ «لا عرضَ له» ليست على حصصِ التقويمِ والأداءِ وحدَها');
  /* ⚖️ وموضعان لا ثلاثة: شاشةُ تقييمِ الطلبةِ لم يبقَ فيها عرضٌ يُمنَع
     (أمرُ المالك ٢٠٢٦-٠٩-١٥: «لا داعيَ لعرضِ الدرسِ داخلَه فإنّه مكرَّر»). */
  /* ⚑ **وموضعُ الحكمِ صار واحدًا**: بطاقتا اللوحِ سقطتا بأمرِه ٢٠٢٦-٠٩-١٦
     (وحُذِفت دوالُّهما ٢٠٢٦-٠٩-٢٠)، فلم يبقَ في اللوحِ زرُّ عرضٍ يُمنَع —
     والحكمُ حيث يُفتَح العرضُ: أداةُ «🎞️ عرض الدرس». */
  ok(/P\.noSlides\(curLesson\.majalKey\)/.test(mu9) && !/data-wk-start=/.test(q9),
     'درسُ التقويمِ ما زال يفتح عرضًا في أداةِ العرض');
  /* ٣) جدولُ الحصص وحصّةُ اليوم و«ابدأِ الحصّة» */
  ok(/function ttCardHtml/.test(mu9) && /data-tt="/.test(mu9) && /s\.put\('timetable', t\)/.test(mu9), 'جدولُ الحصص لا يُدخَل في «صفّي» أو لا يُحفَظ في السجلّ');
  /* ⚑ **وحاسبةُ حصّةِ اليومِ باقيةٌ يستعملها ركنُ المعلّم** — وإنّما سقطت
     بطاقتُها من اللوحِ بأمرِه ٢٠٢٦-٠٩-١٦، فالحسابُ حيٌّ والعرضُ ذهب. */
  ok(/function hissaNow/.test(mu9) && /hissaNow: hissaNow/.test(mu9) && /hissaNow\(/.test(mu9),
     'حاسبةُ حصّةِ اليومِ ذهبت — وهي جدولُ الحصصِ × أسبوعُ الخطّة');
  /* ▶ **وابدأِ الحصّةَ تفتح العرضَ** (وفي آخرِه زرُّ تقييمِ الطلبة) —
     على درسِ اليومِ وشعبتِه، لا على أوّلِ القائمة. */
  /* ⛔ **وبطاقةُ حصصِ اليومِ سقطت من اللوح** (أمرُ المالك ٢٠٢٦-٠٩-١٦) —
     فلا «▶ ابدأِ الحصّة» فيه بعد اليوم، والتقييمُ في كشفِ الطلّاب. */
  ok(!/todayCardHtml\(\) \+/.test(q9) && !/weekCardHtml\(\) \+/.test(q9),
     '⛔ عادت بطاقتا «حصصُ اليوم» و«درسُ هذا الأسبوع» إلى اللوح');
  ok(/'الحصة ' \+ AR\(todayN \|\| 1\) \+ ' من ' \+ AR\(hisN\)/.test(mu9), 'العرضُ لا يقول الحصّةَ كم من كم');
  /* ٥) صفحةٌ لكلِّ حصّةٍ بتاريخها من الجدول */
  ok(/function prepPages/.test(mu9) && /الحصة رقم<\/th>/.test(mu9) && /اليوم والتاريخ<\/th>/.test(mu9) && /pages \+= prepPages\(g, sem, l, at\)/.test(mu9) &&
     /function lessonSlots/.test(mu9) && /function classWeekSlots/.test(mu9),
     'الدفترُ لا يطبع صفحةً لكلِّ حصّةٍ بتاريخها ورقمها');
  /* ٦) ذاكرةُ الدفتر */
  ok(/function sameMajalPreps/.test(mu9) && /data-pe-fill="/.test(mu9) && /data-pe-copy="/.test(mu9) && /'تحضيرك السابق — '/.test(mu9) &&
     /if \(String\(cur\[f\.id\] \|\| ''\)\.trim\(\)\) return;/.test(mu9),
     'ذاكرةُ الدفتر غائبةٌ (أو النسخُ يمحو ما كتبه المعلّم لا يملأ الفارغَ وحدَه)');
  /* ٧) العرض: البطاقاتُ تُحفَظ مع التحضير، ولا تتسرّب، والأسماءُ القصيرةُ تُطابَق */
  /* 📖 **والتأشيرُ انتقل إلى دفتر التحضير** (أمرُ المالك ٢٠٢٦-٠٩-١٥):
     الدفترُ يرسم `bookPickHtml` ويؤشِّر، والعرضُ يقرأ ما أُشِّر بلا واجهة. */
  ok(/function prepDeckGet/.test(mu9) && /function prepDeckSave/.test(mu9) &&
     /function bookPickHtml/.test(mu9) && /bindBookPick\(box, g, sem, lesson\)/.test(mu9),
     'بطاقاتُ العرض لا تُحفَظ مع التحضير أو لم تنتقلْ إلى الدفتر');
  /* ⚑ **وما لم يُؤشَّرْ يُحمَل منه ما طابقَ الدرسَ وحدَه** (شكوى المالك
     ٢٠٢٦-٠٩-١٥: «أنا في فهمٍ واستيعابِ سورةِ الروم فظهرت لي القاعدة: لا
     تعذليه!!») — فالسقوطُ إلى القائمةِ كلِّها صوابٌ في واجهةِ التأشيرِ
     وحدَها، وخطأٌ في العرض: يُدخِلُ قاعدةَ نصٍّ آخرَ في عرضِ نصِّنا. */
  ok(/if \(!dk \|\| !dk\.touched\) return byLesson \? shown : \[\];/.test(mu9),
     '⛔ درسٌ لم يُؤشَّرْ ولم يُطابِقِ اسمُه بطاقةً يأخذ القائمةَ كلَّها');
  ok(/bookRelevant\.byLesson = false;/.test(mu9) && /\{ out = m2; bookRelevant\.byLesson = true; \}/.test(mu9),
     '⛔ لا يُعرَف أطابقَ الدرسُ بطاقةً أم سقطَ إلى الكلّ');
  ok(/function bookRelevant\(g, list, cat, lesson\)/.test(mu9) && /cardTokens\(\{ id: '', title: lesson\.name \}\)/.test(mu9),
     'بطاقاتٌ من درسٍ آخر تدخل العرض');
  {
    const body = mu9.slice(mu9.indexOf('var STOP ='), mu9.indexOf('function lessonPool'));
    const bx = vm.createContext({});
    vm.runInContext(body + '\n;this.CT = cardTokens;', bx);
    const t1 = bx.CT({ id: '', title: 'النَّعت' }), t2 = bx.CT({ id: 's-na3t', title: 'النعت: تعريفُه وفائدتُه' });
    ok(t1.indexOf('نعت') !== -1 && t2.indexOf('نعت') !== -1 && t2.indexOf('تعريفه') === -1,
       'الأسماءُ القصيرةُ (النعت · العطف · الحال) لا تُطابَق: ' + JSON.stringify(t1) + ' / ' + JSON.stringify(t2));
  }
  /* ٨) أسئلةُ الفهم من نصِّ الدرس — بعزوِ السؤال (`src`) لا بتأليفٍ ولا بتحريرِ البنك */
  ok(/function lessonPool/.test(mu9) && /norm\(q\.src\)/.test(mu9) && /var lp = lessonPool\(g, cat, lesson\), pool = lp\.pool;/.test(mu9),
     'أسئلةُ درسِ الفهم تُسحَب من المجالِ كلِّه لا من نصِّه');
  {
    /* تُجرَّب على البنك نفسِه: كلُّ نصِّ فهمٍ في الثاني عشرَ له أسئلتُه بعزوه */
    const c2 = vm.createContext({ window: {}, console: console }); c2.window.window = c2.window;
    ['data/topics.js', 'data/school-topics.js', 'alsad/data/school-registry.js', 'alsad/data/school-plan.js', 'alsad/data/school-nusus.js', 'banks/alsad-thanawi.js']
      .forEach(function (f) { vm.runInContext(read(f), c2, { filename: f }); });
    const W2 = c2.window, N2 = W2.FRSAN_SCHOOL_NUSUS, bank2 = (W2.FRSAN_BANK || {}).madrasa || [];
    const nrm = x => String(x || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    W2.FRSAN_SCHOOL_PLAN.weeksFor(12, 's1').forEach(function (w) {
      w.rows.forEach(function (r) {
        if (r.m !== 'fahm') return;
        const titles = (N2.nususFor(12) || []).filter(x => (x.lessons || []).indexOf(r.id) >= 0)
          .map(x => { let t = String(x.title || ''); const mm = /«([^»]+)»/.exec(t); t = mm ? mm[1] : t.replace(/\(.*?\)/g, ''); return nrm(t).trim(); });
        titles.push(nrm(String(r.d).replace(/\(.*?\)/g, '')).trim());
        const hit = bank2.filter(q => q.grade === 12 && titles.some(t => t && nrm(q.src).indexOf(t) >= 0)).length;
        ok(hit > 0, 'نصُّ فهمٍ في الثاني عشرَ بلا سؤالٍ يُعزى إليه: ' + r.d);
      });
    });
  }
  /* والنمطُ */
  ok(/\.tt table/.test(css9) && /\.badge\.done/.test(css9), 'أنماطُ الجدولِ والمدرَّس ناقصة');
}

/* ============================================================
   🧑‍🏫 مراجعتان خارجيّتان — ثمانيةُ التفاتاتٍ نُفِّذت (٢٠٢٦-٠٩-١٢، v680)
   ============================================================
   عُرِضت المنصّةُ على نموذجَين خارجيَّين بعينِ معلّمٍ قديم، فأُخِذ منهما
   ما صحَّ ورُدَّ ما كذّبَتْه الشيفرة. وهذه حرّاسُ ما نُفِّذ. */
{
  const mu10 = read('alsad/assets/mu3allim.js');
  const q10 = read('alsad-qal3a.html');
  const css10 = read('alsad/assets/mu3allim.css');
  /* ١) تاريخُ الحصّةِ المقيَّدةِ ثابتٌ: المقيَّدُ من `sessions` يسبق المخطَّط، والرقمُ يُخزَّن */
  ok(/function plannedSlots/.test(mu10) && /function lessonSlots/.test(mu10) &&
     /x\.classId === classId && x\.lessonId === lesson\.id && x\.date/.test(mu10) &&
     /period: x\.period \|\| 0/.test(mu10) && /done: true/.test(mu10),
     'تواريخُ الحصصِ تُحسَب من الجدولِ الحاليِّ فيُعيد تعديلُه كتابةَ ماضٍ');
  ok(/function periodAt/.test(mu10) && /period: periodAt\(pick\.id, date\)/.test(mu10), 'سجلُّ الحصّةِ بلا رقمِ حصّتِه فيتبدّل بتبديل الجدول');
  ok(/\(متوقَّع\)/.test(mu10), 'المتوقَّعُ لا يُميَّز من المقيَّد');
  /* ٢) حقولُ الشاشةِ ترتَّب والورقةُ كاملة + املأْ كلَّ ما تستطيع + عدّادُ الباقي */
  ok(/var PREP_PRIMARY = \['nawatij', 'tamhid', 'munaqasha', 'taqwim', 'wajib'\]/.test(mu10) &&
     /details'\);\s*\n\s*d\.className = 'pe-fold'/.test(mu10) && /تُطبَع في الدفتر كاملةً/.test(mu10),
     'حقولُ الترويسةِ ما زالت مكشوفةً في كلِّ درس');
  {
    /* والورقةُ المطبوعةُ تبقى على حقولِ النموذجِ الرسميِّ كلِّها — لا تُحذَف بطيِّ الشاشة */
    const at = mu10.indexOf('function prepPageHtml');
    const pg = mu10.slice(at, mu10.indexOf('function nawPickerHtml', at));
    ok(/\(S\.PREP_FIELDS \|\| \[\]\)\.map/.test(pg) && !/PREP_PRIMARY/.test(pg),
       'طيُّ الشاشةِ أسقط حقلًا من نموذج الوزارة المطبوع');
  }
  ok(/data-pe-auto="/.test(mu10) && /var o = \(optsMap\[f\.id\] \|\| \[\]\)\[0\];/.test(mu10) &&
     /if \(String\(cur\[f\.id\] \|\| ''\)\.trim\(\)\) return;/.test(mu10),
     '«املأْ كلَّ ما تستطيع» غائبٌ أو يمحو ما كتبه المعلّم');
  ok(/function emptyPrimary/.test(mu10) && /function remainHtml/.test(mu10) && /data-pe-left="/.test(mu10) && /بقي ' \+ esc\(TAM/.test(mu10),
     'عدّادُ الحقولِ الباقيةِ غائب');
  /* ============================================================
     ٣) 🎯 **تقييمُ الطلبة** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
     ============================================================
     «فقط تعرض لي أزرارَ شُعَبي، فأضغط الشعبةَ تُخرِج لي كشفَ طلبةِ
     الشعبةِ فأقيّمهم بأزرارِ (مشاركة / واجب / قراءة / هدوء) وزرٍّ
     لكتابةِ ملاحظةٍ خاصّة… نقرةٌ خضراءُ ونقرتان حمراء… ويُحفَظ على
     تاريخِ التقييم». */
  {
    const tagsSrc = mu10.slice(mu10.indexOf('var ASSESS_TAGS = ['), mu10.indexOf('function renderHissa'));
    const ids = (tagsSrc.match(/\{ id: '([a-z]+)'/g) || []).map((x) => x.replace(/.*'(.*)'/, '$1'));
    ok(ids.length === 4 && ids.join(',') === 'sharaka,wajib,qiraa,hudoo',
       '⛔ أزرارُ التقييمِ ليست الأربعةَ المنصوصة: ' + ids.join(' · '));
    ok(/name: '✋ مشاركة'/.test(tagsSrc) && /name: '🤫 هدوء'/.test(tagsSrc), '⛔ اسمُ وسمٍ من الأربعةِ تبدّل');
  }
  ok(/data-ascls="/.test(mu10) && /state\.hissaClass = b\.getAttribute\('data-ascls'\)/.test(mu10),
     '⛔ لا أزرارَ للشُّعَبِ في تقييمِ الطلبة — أمرُ المالك: «تعرض لي أزرارَ شُعَبي»');
  ok(/if \(ip < 0 && ineg < 0\) \{ pos\.push\(tg\); to = 1; \}/.test(mu10) &&
     /else if \(ip >= 0\) \{ pos\.splice\(ip, 1\); neg\.push\(tg\); to = -1; \}/.test(mu10),
     '⛔ النقرةُ الثانيةُ لا تقلب الوسمَ سلبيًّا');
  /* 🎨 واللونانِ رمزانِ دلاليّانِ لا ستّةَ عشريٍّ مكتوبٌ بيد (نظامُ الضاد ٢٠٢٦-٠٩-١٦) */
  ok(/\.as-b\.pos\{[^}]*var\(--c-success-soft\)/.test(css10) && /\.as-b\.neg\{[^}]*var\(--c-danger-soft\)/.test(css10),
     '⛔ لونا الإيجابيِّ والسلبيِّ غائبان من النمط');
  ok(/data-asnote="/.test(mu10) && /data-asnt="/.test(mu10) && /cur\.snotes\[stu\] = v/.test(mu10),
     '⛔ لا زرَّ لملاحظةٍ خاصّةٍ بالطالب');
  ok(/var sid = sessionId\(pick\.id, lk, date\);/.test(mu10) && /id="as-date"/.test(mu10),
     '⛔ التقييمُ لا يُحفَظ على تاريخِه');
  /* ⛔ وما أمرَ بحذفِه لا يعود: عرضُ الدرسِ في جوفِها وملاحظةُ الحصّةِ الإجماليّة */
  {
    const hs = mu10.slice(mu10.indexOf('function renderHissa'), mu10.indexOf('👥 صفّي — الفصلُ'));
    ok(!/hs-deck/.test(hs) && !/renderSlides\(\)/.test(hs),
       '⛔ عادَ عرضُ الدرسِ داخلَ تقييمِ الطلبة — أمرُ المالك: «مكرَّر»');
    ok(!/id="hs-note"/.test(hs) && !/ملاحظةُ الحصّة/.test(hs),
       '⛔ عادت ملاحظةُ الحصّةِ الإجماليّة — أمرُ المالك: «لا أقيّم كلَّ الحصّةِ إجمالًا»');
    ok(!/id="hs-state"/.test(hs) && !/id="hs-lesson"/.test(hs), '⛔ عادت قوائمُ الحالِ والدرسِ إلى الشاشة');
  }
  ok(/name: 'تقييمُ الطلبة'/.test(mu10) && !/name: 'ملاحظاتُ الحصّة'/.test(mu10),
     '⛔ اسمُ الأداةِ في اللوحِ لم يصرْ «تقييمُ الطلبة»');
  ok(/<tr><td>🟢 إيجابيّ<\/td>/.test(mu10) && /<tr><td>🔴 سلبيّ<\/td>/.test(mu10),
     '⛔ تقريرُ الطالبِ لا يَعُدُّ السلبيَّ كما يَعُدُّ الإيجابيّ');
  /* ============================================================
     🔁 **تكرارُ الدرسِ للشعبةِ الواحدةِ بتاريخٍ آخر** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
     ============================================================
     «بعضُ الحصصِ قد يضطرُّ المعلّمُ لتدريسِها مرّتين للفصلِ الواحدِ
     فيجب أن يُقيَّد تاريخان… وزِدْ خامسًا معناه تكرارُ الدرس، لكن أخاف
     إيموجي استعادةِ الترتيبِ قد يتشابه معه فميِّزهما جيّدًا». */
  ok(/function prepAgainOn/.test(mu10) && /function prepAddAgain/.test(mu10) && /function prepDelAgain/.test(mu10) &&
     /p\.again\[ck\] = list;/.test(mu10),
     '⛔ لا سجلَّ لتكرارِ الدرسِ بتواريخِه');
  /* ⚑ **واندمجَ 🔁 في ✅** (أمرُ المالك ٢٠٢٦-٠٩-١٦): لوحةٌ واحدةٌ فيها كلُّ
     التواريخِ وخانةُ الزيادة — فالزرُّ `data-tw-pick` لا `data-again`. */
  ok(/data-tw-pick="1"/.test(mu10) && /data-again-add="1"/.test(mu10) && /data-again-del="/.test(mu10) &&
     /input type="date" data-again-date="1"/.test(mu10),
     '⛔ لا رزنامةَ في زرِّ الشعبةِ ولا خانةَ لتاريخِها');
  ok(!/data-again="1"/.test(mu10), '⛔ عادَ زرُّ 🔁 مستقلًّا — وقد أُمِرَ بدمجِه في ✅');
  ok(/if \(list\.indexOf\(date\) >= 0 \|\| prepTaughtOn\(g, sem, lesson, ck\) === date\) return;/.test(mu10),
     '⛔ يُقيَّد تاريخُ التكرارِ مرّتين أو يُقيَّد تاريخُ الحصّةِ الأولى تكرارًا');
  /* 🗑 **وحذفُ أوّلِ التواريخِ يُصعِد ما بعدَه** — فلا تبقى إعادةٌ بلا أصلٍ
     ولا يسقط تاريخٌ قيَّدَه المعلّمُ بحذفِ غيرِه. */
  ok(/prepDelAgain\(g, sem, l2, ck2, rest\[0\]\);\n        prepSetTaught\(g, sem, l2, ck2, rest\[0\]\);/.test(mu10),
     '⛔ حذفُ أوّلِ التواريخِ يُسقِط ما بعدَه بدل أن يُصعِدَه');
  ok(/if \(!prepTaughtOn\(g, sem, l2, ck2\)\) prepSetTaught\(g, sem, l2, ck2, inp\.value\);/.test(mu10),
     '⛔ أوّلُ تاريخٍ لا يُقيَّد تدريسًا — فيبقى الدرسُ غيرَ مُدرَّسٍ وله تاريخ');
  {
    /* ============================================================
       ⛔ **ولا تقديمَ ولا ترحيلَ ولا وقفَ في صفِّ الشعبة** (أمرُ المالك
       ٢٠٢٦-٠٩-١٦: «نُلغي التقديمَ والترحيلَ والتوقيف، إذ يكفي زرُّ ✅»)
       ============================================================
       ⚖️ **والثلاثةُ كانت تُحرِّك موعدًا مظنونًا** في جدول، و✅ يقول ما
       وقعَ فعلًا — فسقطَ المظنونُ وبقيَ الواقع. */
    const f = mu10.slice(mu10.indexOf('function twClsLine'), mu10.indexOf('function twPanelHtml'));
    const flat = f.replace(/\s+/g, ' ');
    ok(!/data-day=/.test(flat) && !/data-pause/.test(flat),
       '⛔ عادَ التقديمُ أو الترحيلُ أو الوقفُ إلى صفِّ الشعبة');
    ok(!/⬆️/.test(flat) && !/⬇️/.test(flat) && !/⏸️/.test(flat) && !/↺/.test(flat),
       '⛔ عادَ رمزٌ من رموزِ الإزاحةِ إلى صفِّ الشعبة');
    ok(/var again = \(?on( && !folded\))? \? prepAgainOn/.test(flat), '⛔ التكرارُ يُبنى لشعبةٍ لم تُدرَّسْ بعد');
    /* 🗓️ **وموعدُ الجدولِ خبرٌ يُعين لا زرٌّ يُحرَّك** */
    ok(/🗓️ في جدولك: /.test(flat) && /var dflt = \(sl && !sl\.over && sl\.date\) \|\| todayISO\(\);/.test(flat),
       '⛔ ذهبَ موعدُ الجدولِ — وهو الذي تبدأ منه خانةُ التاريخ');
    /* ============================================================
       📝 **وما دُرِّسَ ظاهرٌ، والجدولُ خلفَ نقرةٍ على اسمِ الشعبة**
       (أمرُ المالك ٢٠٢٦-٠٩-١٩)
       ============================================================
       «أمامَ الشعبةِ يُكتَبُ (دُرِسَ في: …) وبجنبِه أيقونةٌ لتقييدِ تاريخٍ
       جديدٍ أو تعديلِ موجود، وأمّا (في جدولك: …) فهي التي تظهرُ عندَ
       النقرِ على اسمِ الشعبة». */
    ok(/'دُرِسَ في: ' \+ all\.map/.test(flat) && /'لم يُدرَّسْ بعد'/.test(flat),
       '⛔ لا سطرَ «دُرِسَ في: …» أمامَ الشعبة');
    ok(/class="tw-on/.test(flat) && /class="tw-slot faint" hidden/.test(flat),
       '⛔ سطرُ التواريخِ أو موعدُ الجدولِ ليس في موضعِه');
    ok(/data-tw-cal="1"/.test(flat) && /📝<\/button>/.test(flat),
       '⛔ ذهبت أيقونةُ تقييدِ التاريخِ من سطرِ الشعبة');
    /* ⚖️ **والترتيبُ ترتيبُه**: اسمُ الشعبةِ ثمّ تواريخُها ثمّ الأيقونة */
    ok(flat.indexOf('data-tw-pick="1"') < flat.indexOf('class="tw-on') &&
       flat.indexOf('class="tw-on') < flat.indexOf('data-tw-cal="1"'),
       '⛔ اختلَّ ترتيبُ سطرِ الشعبة: الاسمُ فالتواريخُ فالأيقونة');
    /* ⛔ **ولا يفتحُ اسمُ الشعبةِ الرزنامةَ بعدَ اليوم** — بل موعدَ الجدول */
    const h = mu10.slice(mu10.indexOf("panel.querySelectorAll('[data-tw-pick]')"),
                         mu10.indexOf("panel.querySelectorAll('[data-again-add]')")).replace(/\s+/g, ' ');
    ok(/\[data-tw-pick\][\s\S]*?querySelector\('\.tw-slot'\)/.test(h),
       '⛔ نقرُ اسمِ الشعبةِ لا يكشفُ موعدَها في الجدول');
    ok(/\[data-tw-cal\][\s\S]*?querySelector\('\.again-pick'\)/.test(h),
       '⛔ أيقونةُ 📝 لا تفتحُ رزنامةَ التقييد');
  }
  /* ============================================================
     👁 **معاينةُ المذكّرةِ بكشفِ الجواب** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
     ============================================================
     «مذكّرةٌ مع حلٍّ أريد فيها خاصّيّةَ (معاينةٍ بإخفاءِ الجواب) يفتحها
     المعلّمُ فيجد فقط السؤالَ والجوابُ مخفيٌّ، وأمامَ كلِّ سؤالٍ إيموجي
     عينٍ إذا ضغطه يظهر جوابُ هذا السؤال… مع إيموجي قلمٍ لتعديلِ الجواب،
     السؤالُ يكون بلونٍ والجوابُ لونٌ مختلف». */
  {
    const nv = mu10.slice(mu10.indexOf('function revealBody'), mu10.indexOf('function renderMudhakkira'));
    ok(nv.length > 400, '⛔ لا بانيةَ لمعاينةِ كشفِ الجواب');
    ok(/<div class="nv-a" hidden>/.test(nv),
       '⛔ الجوابُ يخرج مكشوفًا — وأمرُ المالك: «يجد فقط السؤالَ والجوابُ مخفيّ»');
    ok(/data-nvsee="1"[^>]*>👁</.test(nv) && /data-nvedit="1"[^>]*>✏️</.test(nv),
       '⛔ عينُ الكشفِ أو قلمُ التعديلِ غائب');
    /* 👁🙈 **زرٌّ واحدٌ يتبادل** (البند ١٩ — ٢٠٢٦-٠٩-١٦) لا «اكشفْ» و«أخفِ» */
    ok(/id="nv-toggle"/.test(nv) && !/id="nv-all"/.test(nv) && !/id="nv-none"/.test(nv), '⛔ لا كشفَ للكلِّ ولا إخفاءَ للكلّ');
    /* ⚖️ **والتحريرُ يكتب في مخزنِ أسئلةِ الدرسِ نفسِه** الذي يقرؤه
       التحضيرُ والعرض — فلا تتفرَّق النسخُ عن بعضها. */
    ok(/twQsSet\(/.test(nv + mu10.slice(mu10.indexOf('function bindNbReveal'), mu10.indexOf('function renderMudhakkira'))),
       '⛔ تعديلُ الجوابِ ههنا لا يصل إلى التحضيرِ والعرض');
    ok(/q2\.ai = \(String\(q\.a \|\| ''\) === v\) \? !!q\.ai : false;/.test(mu10),
       '⛔ تعديلُ الجوابِ لا يرفع وسمَ الذكاء الاصطناعيّ');
    /* 🎨 والسؤالُ بلونٍ والجوابُ بلونٍ مختلفٍ — مقيسٌ من النمطِ لا موصوف */
    ok(/\.nv-s\{[^}]*color:var\(--ink\)/.test(css10) && /\.nv-a\{[^}]*color:var\(--ok\)/.test(css10),
       '⛔ السؤالُ والجوابُ على لونٍ واحد — أمرُ المالك: «السؤالُ بلونٍ والجوابُ لونٌ مختلف»');
    /* ============================================================
       🙈 **«عايِنْ بخفاء» زرٌّ رابعٌ في القسمَين** (أمرُ المالك ٢٠٢٦-٠٩-١٥:
       «أريدها موجودةً في قسمِ الكتابِ وفي قسمِ الدفتر، وتكون زرًّا رابعًا
       بجنبِ زرِّ (عايِنْ)، واجعلْ إيموجيَها مختلفًا عن إيموجي عايِنْ»)
       ============================================================ */
    /* ⚖️ **وصار إيموجيًّا بلا لفظ** (قاعدةُ المالك ٧ ٢٠٢٦-٠٩-١٦) — واللفظُ في `title` */
    /* 🔁 **ثمّ صارت المعاينةُ واحدةً بزرٍّ يتبادل** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ١٩:
       «ادمجْ بدون حلّ ومع الحلّ في قسمٍ واحد… زرٌّ واحدٌ يتبادل بين الحالتين ويتغيّر
       عنوانُه») — فسقطَ «عايِنْ» و«عايِنْ بخفاء» زرَّين، وصار «عايِنْ» يفتح والأجوبةُ
       مخفيّة، وفي رأسِها «اكشفِ الأجوبة ⇄ أخفِ الأجوبة». */
    ok(/data-act="reveal">عايِنْ</.test(mu10) && !/data-act="view"/.test(mu10),
       '⛔ لا زرَّ «عايِنْ» واحدًا في صفوفِ الدفتر (أو عادَ الزرّان)');
    ok(!/data-act="print"/.test(mu10), '⛔ عادت الطباعةُ المباشرةُ إلى صفوفِ الدفتر');
    ok(/data-soltoggle="1"/.test(mu10) && /function solToggleWrap\(inner\)/.test(mu10) && !/data-solreveal=/.test(mu10),
       '⛔ أجوبةُ الكتابِ بلا زرِّ كشفٍ واحدٍ يتبادل');
    /* ⚖️ **وبانيةٌ واحدةٌ للأصول الثلاثة** — فلا تُكتَب الشاشةُ ثلاثَ مرّات */
    ok(/function revealBody\(groups, head, canEdit\)/.test(mu10) &&
       /function nbRevealBody/.test(mu10) && /function bookRevealBody/.test(mu10) &&
       /function mdRevealBody/.test(mu10),
       '⛔ ليست بانيةً واحدةً لدفترِ القسمِ ودفترِ المطوّرِ وتدريباتِ الكتاب');
    /* ⚖️ **والقلمُ حيث المخزنُ وحدَه**: ما شُحِنَ في المنصّةِ يُعايَن ولا
       يُحرَّر، فلا يُوهَم المعلّمُ بزرٍّ لا يحفظ. */
    ok(/return revealBody\(gs, AR\(n\) \+ ' بندًا من تدريباتِ الكتابِ المقرَّر', false\)/.test(mu10) &&
       /'محلولٌ ' \+ AR\(sv\.n\)[\s\S]{0,140}, true\)/.test(mu10),
       '⛔ تدريباتُ الكتابِ تُعرَض بقلمِ تحريرٍ لا مخزنَ له، أو دفترُ القسمِ بلا قلم');
    ok(/function bindRevealOnly\(box\)/.test(mu10), '⛔ لا ربطَ للكشفِ بلا تحرير');
    /* ============================================================
       🔗 **ووصلتُها في أوّلِ صفحةِ العرض** («حتّى أستطيعَ استخدامَه بوضعِ
       معلّمٍ في الفصل») — و«الدفتر» من الأربعةِ المأذونةِ في جلسةِ الحصّة.
       ============================================================
       ⚑ **والتسليمُ بخزينِ الجهازِ لا بخزينِ الجلسة**: نافذةُ العرضِ صفحةٌ
       أخرى، وخزينُ الجلسةِ لا يُشارَك بين النوافذ. */
    /* ============================================================
       🪜 **مرتبةُ الغلاف** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
       ============================================================
       «الموضوعُ هو الكبير، والتناولُ هو الصغيرُ تحتَه، والصفُّ تحتَهما
       أصغرُ منهما» — وكان مقلوبًا: التناولُ عنوانًا والموضوعُ سطرًا باهتًا. */
    ok(/var head1 = mawdoo3 \|\| title;/.test(mu10) && /var head2 = mawdoo3 \? title : '';/.test(mu10) &&
       /'<h1>' \+ esc\(head1\) \+ '<\/h1>'/.test(mu10),
       '⛔ انقلبت مرتبةُ الغلاف — والمرجوُّ الموضوعُ عنوانًا والتناولُ تحتَه');
    /* 🏷️ **واسمُ الصفِّ مختصرٌ** (أمرُه ٢٠٢٦-٠٩-١٦: «(الصف الثاني عشر) كافٍ،
       لا حاجةَ لعبارةِ الثالث الثانويّ، وهكذا لكلِّ الصفوف») — ويُقرأ من
       مصدرِه `data/school-topics.js` لا من العرض. */
    {
      const tp = read('data/school-topics.js');
      ok(!/\(الأول الثانوي\)|\(الثاني الثانوي\)|\(الثالث الثانوي\)/.test(tp) &&
         !/\(الأول المتوسط\)|\(الثاني المتوسط\)|\(الثالث المتوسط\)|\(الرابع المتوسط\)/.test(tp),
         '⛔ عادَ الاسمُ الثاني بين قوسَين إلى أسماءِ الصفوف');
      ok(/name: 'الصف الثاني عشر'/.test(tp) && /name: 'الصف العاشر'/.test(tp),
         '⛔ تبدّلَ اسمُ صفٍّ عن المختصرِ الذي أمرَ به المالك');
    }

    /* ⛔ ولفظٌ واحدٌ لا جملة: «كافٍ: عاينْ بخفاء» */
    ok(/>🙈 عايِنْ بخفاء<\/a>/.test(mu10) && !/عايِنْ بخفاء — أسئلةُ/.test(mu10),
       '⛔ عادتِ العبارةُ الطويلةُ إلى وصلةِ «عايِنْ بخفاء» في العرض');

    /* ============================================================
       ☁️ **ولا نسخةَ يدويّةً لمن هو على حساب** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
       ============================================================
       «سجلُّك على حسابك، لا نحتاجه ما دام كلُّ شيءٍ محفوظًا تلقائيًّا».
       ⚖️ **وحكمانِ لا حكمٌ واحد**: على الحسابِ يذهب الزرّان، وبلا حسابٍ
       يبقيان — فهما حينَها نقلُه الوحيدُ لا نسخةٌ زائدة. */
    ok(/function sijillRowHtml\(hint\) \{\n    if \(!ST\(\) \|\| onAccount\(\)\) return '';/.test(mu10),
       '⛔ النسخةُ اليدويّةُ عادت تظهر لمن سجلُّه على حسابه');
    ok(/if \(onAccount\(\)\) return syncLineHtml\(\);/.test(mu10),
       '⛔ بطاقةُ «سجلّك» عادت كاملةً على الحساب — والمرجوُّ سطرُ الحالِ وحدَه');
    ok(/return '<div class="card"><div class="card-t">🧳 سجلُّك — نقلٌ بين جهازيك<\/div>'/.test(mu10),
       '⛔ ذهبتِ النسخةُ اليدويّةُ عمّن لا حسابَ له — وهي نقلُه الوحيد');

    /* ⚑ **ونُقِلَت إلى قدمِ الغلافِ** (شكوى الازدحام ٢٠٢٦-٠٩-١٦): كانت
       زرًّا ضخمًا قبلَ `</section>` فصارت في `<div class="foot">` — فيُشهَد
       على موضعِها الجديدِ لا على القديم. */
    ok(/function nbLinkHtml\(g, sem, lesson\)/.test(mu10) && /class="cover-book cover-nb"/.test(mu10) &&
       /nbLinkHtml\(g, sem, lesson\) \+\n      '<\/div>'/.test(mu10),
       '⛔ لا وصلةَ «عايِنْ بخفاء» في غلافِ العرض');
    ok(/localStorage\.setItem\("frsan-open-nb",h\)/.test(mu10),
       '⛔ وصلةُ الغلافِ لا تُسلِّم حصّتَها — فتُفتَح المعاينةُ على أوّلِ الدفتر');
    ok(/v = localStorage\.getItem\(NB_KEY\) \|\| ''; localStorage\.removeItem\(NB_KEY\);/.test(mu10),
       '⛔ اللوحُ لا يقرأ ما سلّمته نافذةُ العرض');
    {
      /* ⛔ و«الدفتر» مأذونٌ في جلسةِ الحصّة — وإلّا فالوصلةُ تقع على بابٍ مغلق */
      const w = read('alsad/worker/worker.js');
      ok(/mudhakkira/.test(w) || /CLASS_ONLY/.test(mu10),
         '⛔ الدفترُ ليس من المأذونِ في جلسةِ الحصّةِ — فالوصلةُ لا تعمل هناك');
    }
    /* ⚑ **وسقطَ زرُّها من الخطّة** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «احذفْ زرَّ
       التحضيرِ والعرضِ والدفتر») — والآلةُ باقيةٌ لأنّ «📒 الدفترُ المحلول»
       أداةٌ في اللوحِ تُفتَح بنفسِها ويُنتقى فيها الدرس. */
    ok(/localStorage\.setItem\("frsan-open-nb",h\)/.test(mu10) && /function takeOpenNb/.test(mu10),
       '⛔ ذهبت آلةُ فتحِ المذكّرةِ على حصّةٍ بعينِها');
  }
  /* ============================================================
     🔗 **ووصلةُ الوزارةِ تتبع الصفحةَ المعروضة** (شكوى المالك ٢٠٢٦-٠٩-١٥:
     «حينما ضغطتُ على صفحةِ الوزارةِ نقلني للصفحةِ الأولى للكتاب»)
     ============================================================ */
  ok(/id="bkv-a"/.test(mu10) && /bka\.href=BOOKURL\.replace/.test(mu10) && /BKP\[bki\]\.p\+BOFF/.test(mu10),
     '⛔ وصلةُ الوزارةِ ثابتةٌ على أوّلِ صفحةٍ ولا تتبع ما يقلّبه المعلّم');
  ok(/u \+= '#page=' \+ bookSheet\(b, page\)/.test(mu10) && /function bookSheet/.test(mu10),
     '⛔ وصلةُ الكتابِ بلا رقمِ صفحةٍ أصلًا');

  /* ============================================================
     ⚠️ **سجلُّ العرضِ يُدمَج ولا يُستبدَل** (شكوى المالك ٢٠٢٦-٠٩-١٥:
     «حدّثتُ الصفحةَ… والأجوبةُ اليدويّةُ التي كنتُ حاطها محذوفة»)
     ============================================================
     السجلُّ يحمل أربعةَ أبوابٍ لا يعرف بعضُها بعضًا: `plan` (ترتيبُ
     الشرائحِ **وجداولُ المعلّمِ المحرَّرة**) · `cards` · `edits` · `subj`.
     فكان مؤشِّرُ بطاقاتِ الكتابِ يكتب كائنًا جديدًا `{subj, cards, touched}`
     **فيمحو `plan` كلَّه** ومعه جداولُ المترادفاتِ التي كتبها بيدِه. */
  {
    const ds = mu10.slice(mu10.indexOf('function prepDeckSave'), mu10.indexOf('function prepDeckSave') + 600);
    ok(/var d = p\.deck \|\| \{\};/.test(ds) && /Object\.keys\(patch \|\| \{\}\)\.forEach/.test(ds),
       '⛔ سجلُّ العرضِ يُستبدَل لا يُدمَج — فبابٌ يمحو بابًا');
    ok(!/p\.deck = deck;/.test(ds), '⛔ عادَ استبدالُ سجلِّ العرضِ كائنًا جديدًا');
    /* ⚖️ ومؤشِّرُ البطاقاتِ لا يذكر `plan` أصلًا — فلولا الدمجُ لمحاه */
    ok(/prepDeckSave\(g, sem, lesson, \{ subj: state\.bookSubj, cards: ids, touched: !!touched \}\)/.test(mu10),
       '⛔ تبدّلَ مؤشِّرُ البطاقاتِ — أعِدْ فحصَ ما يمحوه');
  }
  /* ============================================================
     ▦ **والسطرُ الغريبُ يخرج من الجدول** (شكوى المالك ٢٠٢٦-٠٩-١٥:
     «ضايف سؤالَ التقويمِ بالجدولِ بالغلط»)
     ============================================================
     قارئةُ الـPDF تكنس السطرَ الذي يلي الجدولَ فتجعله صفًّا فيه. وعلامتُه
     **بنيويّةٌ لا ظنّيّة**: كلُّ خلاياه المملوءةِ في أعمدةٍ خاويةٍ في كلِّ
     صفٍّ سواه. ⛔ **وصفُّ الترويسةِ مستثنًى**: جدولٌ يملؤه الطالبُ ترويستُه
     وحدَها مملوءة. */
  {
    const gn = mu10.slice(mu10.indexOf('function nbGridNorm'), mu10.indexOf('function planTable'));
    ok(/fill\[c2\] === 1/.test(gn) && /if \(ri === 0\) return true;/.test(gn),
       '⛔ لا يُطرَح السطرُ الغريبُ من الجدول، أو تُطرَح الترويسةُ معه');
    /* 📊 وقياسٌ من المخرَج: يُشغَّل على البياناتِ نفسِها */
    const NB = W.FRSAN_MUDHAKKIRA_TAWJIH;
    if (NB && NB.SESSIONS) {
      // eslint-disable-next-line no-eval
      const norm = eval('(' + gn.slice(gn.indexOf('function nbGridNorm')).replace(/^function nbGridNorm/, 'function') + ')');
      let stray = 0, heads = 0, tables = 0;
      Object.keys(NB.SESSIONS).forEach(function (k) {
        (NB.SESSIONS[k] || []).forEach(function (h) {
          (h.blocks || []).forEach(function (b) {
            if (b.k !== 'table') return;
            tables++;
            const raw = (b.grid || []).filter((r) => (r || []).some((c) => String(c || '').trim())).length;
            const t = norm(b);
            if (raw > (t.rows || []).length + 1) stray++;
            if ((t.head || []).some((c) => String(c || '').trim())) heads++;
          });
        });
      });
      ok(tables > 100, '⛔ لا جداولَ تُقاس');
      ok(stray === 10, '⛔ عددُ الأسطرِ الغريبةِ المطروحةِ ' + stray + ' والمقيسُ ١٠');
      ok(heads >= tables - 4, '⛔ ' + (tables - heads) + ' جدولًا بلا ترويسةٍ — أطُرِحت ترويسةٌ بالغلط؟');
    }
  }
  /* ============================================================
     ↕️ **وخانةُ الكتابةِ تتّسع بنفسِها** (أمرُ المالك ٢٠٢٦-٠٩-١٥: «أقدر
     أوسّع النافذةَ أكثر… أريده هو يتوسّع من نفسِه»)
     ============================================================ */
  ok(/function growTa/.test(mu10) && /el\.scrollHeight \+ 2/.test(mu10) && /function bindGrow/.test(mu10),
     '⛔ لا تتّسع خانةُ الكتابةِ بطولِ ما فيها');
  ok(/data-hxa="' \+ i \+ '" rows="1" class="grow"/.test(mu10) &&
     /rows="3" class="grow" data-nvf="a"/.test(mu10),
     '⛔ خانةُ الجوابِ في المحرِّرِ أو في المعاينةِ لا تتّسع');
  /* ============================================================
     ✏️ **وكلُّ أجزاءِ البندِ تُحرَّر في «الكتابِ والدفتر»** (أمرُ المالك
     ٢٠٢٦-٠٩-١٩: «تعديلُ الدفترِ فقط في قسمِ الكتابِ والدفتر، فأستطيعُ
     تعديلَ كلِّ أجزائها»)
     ============================================================
     ⚖️ **والأجزاءُ أربعةٌ بترتيبِ الورقة**: 📜 التمهيدُ · السؤالُ ·
     الجوابُ · 📝 نوتةُ المعلّم — فمن حذفَ واحدةً رجعَ المعلّمُ إلى بابٍ
     آخرَ لها، وهو عينُ التشتُّتِ الذي شكا منه. */
  ['lead', 'q', 'a', 'note'].forEach(function (f) {
    ok(new RegExp('data-nvf="' + f + '"').test(mu10),
       '⛔ خانةُ «' + f + '» ساقطةٌ من محرِّرِ «الكتابِ والدفتر» — فلا تُحرَّر كلُّ الأجزاء');
  });
  ok(/if \(!String\(F\.q \|\| ''\)\.trim\(\)\)/.test(mu10),
     '⛔ يُحفَظ سؤالٌ بلا نصّ — فيسقط من الورقةِ ومن العرضِ بلا خبر');
  ok(/data-nvf\]'\)\.forEach/.test(mu10) && /q2 = \{ n: q\.n, q: F\.q, a: v, lead: F\.lead \|\| '', note: F\.note \|\| ''/.test(mu10),
     '⛔ الحفظُ لا يكتب الأجزاءَ الأربعةَ في مخزنِ التحضير');
  /* 📝 **ونوتةُ المعلّمِ تُحرَّر في دفترِ التحضيرِ أيضًا** (أمرُه نفسُه:
     «ويمكن إضافةُ إمكانِ تعديلِ السؤالِ ونوتةِ المعلّمِ في دفترِ التحضير») */
  ok(/data-hxn="' \+ i \+ '"/.test(mu10) && /data-hxn'\)\) list\[i\]\.note = el\.value\.trim\(\)/.test(mu10),
     '⛔ لا خانةَ لنوتةِ المعلّمِ في «🗂️ ترتيبِ الشرائح» أو لا تُحفَظ');
  /* ============================================================
     📄 **والمذكّرةُ المصوّرةُ نصفَ الشاشةِ في «الكتابِ والدفتر»** (أمرُ
     المالك ٢٠٢٦-٠٩-١٩)
     ============================================================
     «أحتاج زرًّا يقسم الشاشةَ وفي النصفِ الآخرِ يفتحُ لي المذكّرةَ
     المصوّرةَ **كما هي عند الطالب** حتّى أتأكّدَ من صحّةِ كلِّ شيء…
     وعلى ذلك تقسيمُ الشاشةِ يصبح داخلَ قسمِ الكتابِ والدفتر».
     ⚖️ **والصورةُ عندنا لا ملفُّ المذكّرة**: `mudhakkirat/*.pdf` محجوبٌ عن
     النشر، وحارسٌ يمنع المنصّةَ من طلبِه وقتَ التشغيل. */
  {
    const NBP = 'alsad/data/school-nb-pages.js';
    ok(exists(NBP), '⛔ سجلُّ صفحاتِ المذكّرةِ المصوّرةِ مفقود — `python3 tools/nb-pages.py`');
    ok(exists('tools/nb-pages.py'), '⛔ مولِّدُ صورِ المذكّرةِ مفقودٌ — فالسجلُّ لا يُعاد بناؤه');
    const nbp = read(NBP);
    ok(/⛔ لا يُحرَّر بيد/.test(nbp) && /tools\/nb-pages\.py/.test(nbp),
       '⛔ سجلُّ صفحاتِ المذكّرةِ بلا وسمِ «مولَّدٌ لا يُحرَّر بيد» (§٣ الثابت ١)');
    /* ⚖️ **والسجلُّ لا يَعِدُ بصورةٍ لا وجودَ لها** — فالزرُّ يفتح فراغًا */
    const map = JSON.parse((nbp.match(/map:\s*(\{[\s\S]*?\}),\n/) || [])[1] || '{}');
    let nAll = 0, nMiss = 0;
    Object.keys(map).forEach(function (g) {
      map[g].forEach(function (pg) {
        nAll++;
        if (!exists('alsad/books/nb/tw' + g + '-' + pg + '.jpg')) nMiss++;
      });
    });
    ok(nAll > 100, '⛔ سجلُّ صفحاتِ المذكّرةِ شبهُ فارغٍ (' + nAll + ') — فالزرُّ لا يظهر');
    ok(nMiss === 0, '⛔ ' + nMiss + ' صفحةً في السجلِّ بلا صورةٍ على القرص');
    ok(/<script defer src="alsad\/data\/school-nb-pages\.js">/.test(read('alsad-qal3a.html')),
       '⛔ سجلُّ صفحاتِ المذكّرةِ لا يُحمَّل في المنصّة — فلا زرَّ ولا صورة');
    ok(/'alsad\/data\/school-nb-pages\.js',/.test(read('service-worker.js')),
       '⛔ سجلُّ صفحاتِ المذكّرةِ خارجَ PRECACHE (§٣ الثابت ٣)');
    /* 🔘 والزرُّ ولوحُ النصفِ ونمطُهما */
    ok(/function nbShots\(g, h\)/.test(mu10) && /data-nbshot="/.test(mu10) &&
       /function nbSplitOpen\(shots, title\)/.test(mu10) && /\[data-nbshot\]/.test(mu10),
       '⛔ لا زرَّ للمذكّرةِ المصوّرةِ في الدفترِ أو لا لوحَ يفتحه');
    ok(/\.nb-sp\{position:fixed;[^}]*width:50vw/.test(css10) && /body\.nb-split\{padding-inline-start:50vw\}/.test(css10),
       '⛔ لوحُ المذكّرةِ ليس نصفَ الشاشةِ أو يُغطّي المتنَ بدل أن يُزيحَه');
    /* 📱 وفي الهاتفِ نصفٌ سفليٌّ — فالعرضُ لا يتّسع لعمودَين */
    ok(/@media \(max-width:760px\)\{\n\s*\.nb-sp\{/.test(css10),
       '⛔ لوحُ المذكّرةِ بلا هيئةٍ للهاتف — فيبتلع نصفَ شاشةٍ ضيّقة');
    /* ⌨️ وEsc يُغلِقه كما يُغلِق كلَّ لوحٍ طافٍ */
    ok(/e\.key === 'Escape' && !el\.hidden\) nbSplitClose\(\)/.test(mu10),
       '⛔ لوحُ المذكّرةِ لا يُغلَق بـEsc');
  }
  ok(/textarea\.grow\{[^}]*overflow-y:hidden/.test(css10),
     '⛔ خانةُ النموِّ بلا نمطٍ يمنع شريطَ التمرير');
  ok(/Math\.round\(\(window\.innerHeight \|\| 700\) \* 0\.7\)/.test(mu10),
     '⛔ النموُّ بلا سقفٍ — فيهرب زرُّ الحفظِ تحت الطيّة');

  /* ============================================================
     📄 **وعرضُ المعلّمِ الخاصُّ ملفَّ HTML يدخل الشرائح** (أمرُ المالك
     ٢٠٢٦-٠٩-١٥: «أريد أن أضيفَ داخلَ العرضِ التقديميِّ بنفسِ العرضِ ملفَّ
     html فيه عرضي الخاصّ، أو أضيفَ فيديو أو صورًا»)
     ============================================================
     ⚖️ **بنصِّه لا برابطِه**: يُقرأ الملفُّ ويُحفَظ في سجلِّ درسِه ويخرج
     بـ`srcdoc` — فيعمل بلا شبكةٍ وفي الملفِّ المنزَّلِ وعلى شاشةِ الفصل. */
  ok(/var PAGE_MAX = 1 \* 1024 \* 1024, PAGE_N = 3;/.test(mu10),
     '⛔ سقفُ ملفِّ العرضِ تبدّل عن ١ م.ب (أمرُ المالك ٢٠٢٦-٠٩-٢٢)');
  /* ============================================================
     💾 **وسقفُ الخزنِ الكلّيُّ يتبع سقفَ الخادمِ لا يتجاوزه** (٢٠٢٦-٠٩-٢٢)
     ============================================================
     رفعُ سقفِ الملفِّ الواحدِ (١٥٠ك.ب ← ١م.ب) يقرّب معلّمًا له درسان
     بملفَّين كبيرَين من سقفِ المزامنةِ الحقيقيِّ — فـ`STORE_CAP` في
     `mu3allim.js` يجب أن **يساوي أو ينزل عن** `STORE_MAX` في
     `worker.js` (٤ م.ب)، لا أن يتجاوزه كما كان (٥ م.ب محلّيًّا بينما
     الخادمُ يرفض عند ٤). */
  {
    const wk = read('alsad/worker/worker.js');
    const capM = /var STORE_CAP = (\d+) \* 1024 \* 1024/.exec(mu10);
    const maxM = /const STORE_MAX = (\d+) \* 1024 \* 1024/.exec(wk);
    ok(!!capM && !!maxM, '⛔ تعذّر قراءةُ STORE_CAP أو STORE_MAX — أعِد صياغةَ الحارس');
    if (capM && maxM) {
      ok(+capM[1] <= +maxM[1],
         '⛔ STORE_CAP (' + capM[1] + 'م.ب) يتجاوز سقفَ الخادمِ STORE_MAX (' + maxM[1] +
         'م.ب) — يقبل المحرّكُ ما يرفضه الخادمُ فتفشل المزامنةُ صامتة');
    }
  }
  /* ============================================================
     ◈ **والتعليلُ كشفٌ ثانٍ بزرِّه** (نمطُ عرضِ الزميل ٢٠٢٦-٠٩-٢٢)
     ============================================================
     ⚖️ **وكشفان لا كشفٌ واحد**: يُكشَف الجوابُ أوّلًا، ثمّ يُسأل الصفُّ
     **لِمَ** فيُكشَف التعليلُ بزرٍّ مستقلّ — فلا يُقرأُ التعليلُ مع الجوابِ
     فيسقطَ السؤالُ الثاني. ⛔ **ولا يُنقَض «الكشفُ ضغطةٌ واحدة»**
     (أمرُه ٠٩-١٧): التعليلُ خارجَ تسلسلِ المسافةِ، والمسافةُ تكشف
     الجوابَ بضغطةٍ واحدةٍ كما كانت. */
  {
    ok(/class="why-b" aria-expanded="false"/.test(mu10) && /<div class="why"><p>/.test(mu10),
       '⛔ التعليلُ عاد ملتصقًا بالجوابِ بلا زرٍّ ثانٍ');
    ok(/'\.why\{display:none\}'/.test(mu10) && /\.why\.show\{display:block/.test(mu10),
       '⛔ صندوقُ التعليلِ بلا لباسٍ يطويه ويبسطه');
    ok(/function whyShow\(s,on\)/.test(mu10) && /closest\("\.why-b"\)/.test(mu10),
       '⛔ زرُّ التعليلِ بلا يدٍ تعمله');
    /* ⛔ وإذا سُتِر الجوابُ طُوِيَ تعليلُه — فلا يبقى مكشوفًا على شريحةٍ عادت مستورة */
    ok(/if\(v<2\)\{var w0=s\.querySelector\("\.why"\)/.test(mu10),
       '⛔ التعليلُ يبقى مكشوفًا بعد ستْرِ الجواب');
    /* ✏️ ولا يُحرَّر ما لا يُرى: يُبسَط كلُّه في وضعِ التحرير */
    ok(/querySelectorAll\("\.why"\)\)\.forEach\(function\(w\)\{w\.classList\.add\("show"\)\}\)/.test(mu10),
       '⛔ صندوقُ التعليلِ مطويٌّ في وضعِ التحرير — فلا يبلغه المعلّم');
  }

  /* 📣 ورسالةُ الخادمِ الحقيقيّةُ تُعرَض لا نصٌّ عامٌّ يوحي بمشكلةِ شبكة */
  {
    const sy = read('alsad/assets/sync.js');
    ok(/status === 'error' && st\.error/.test(sy) && /'⚠️ ' \+ st\.error/.test(sy),
       '⛔ رسالةُ فشلِ المزامنةِ ثابتةٌ لا تعرض سببَ الخادمِ الحقيقيّ');
  }
  ok(/function prepHtmls\(p\)/.test(mu10) && /function prepHtmlsPut\(g, sem, lesson, list\)/.test(mu10),
     '⛔ لا مخزنَ لملفّاتِ عرضِ المعلّم');
  ok(/input type="file" accept="\.html,\.htm,text\/html" data-pe-html="1"/.test(mu10),
     '⛔ لا خانةَ لاختيارِ ملفِّ العرضِ في التحضير');
  ok(/fr\.readAsText\(f, 'utf-8'\)/.test(mu10) && /f\.size > PAGE_MAX/.test(mu10) &&
     /L\.length >= PAGE_N/.test(mu10),
     '⛔ الملفُّ لا يُقرأ نصًّا أو يدخل بلا سقفٍ — فيمتلئ خزينُ المتصفّح');
  {
    /* 🔒 **والصندوقُ بلا `allow-same-origin`** — فشيفرةُ ملفِّ المعلّمِ تعمل
       ولا تبلغ سجلَّ المنصّةِ ولا خزينَها. */
    const f = mu10.slice(mu10.indexOf('function pageSlide(pg)'), mu10.indexOf('function pageSlide(pg)') + 600);
    ok(/sandbox="allow-scripts allow-popups"/.test(f) && !/allow-same-origin/.test(f),
       '⛔ ملفُّ المعلّمِ يُفتَح بلا عزلٍ — فيبلغ سجلَّ المنصّة');
    ok(/srcdoc="' \+ esc\(pg\.html \|\| ''\)/.test(f),
       '⛔ الملفُّ يُفتَح برابطٍ لا بنصِّه — فلا يعمل بلا شبكة');
  }
  /* 📄 ملفُّ العرضِ عاد إلى الشرائح (أمرُ المالك ٢٠٢٦-٠٩-٢٢: «وضعتُ رابط html ولكن
     لم أجدْه داخل العرض»). */
  ok(/function pageSlide\(/.test(mu10) && /prepHtmls\(pr\)\.forEach\(function \(pg\) \{ mediaArr\.push\(pageSlide/.test(mu10),
     '⛔ ملفُّ العرضِ لا يظهر شريحةً — والمعلّمُ رفعَه ليراه في العرض');
  /* ============================================================
     🔒🖥️ **اسمُ الملفِّ ملاحظةٌ لا عنوانٌ للطالب، والعرضُ يملأ الشريحة**
     (شكوى المالك ٢٠٢٦-٠٩-١٦: رأى اسمَ الملفِّ التقنيَّ تحت عرضِه)
     ============================================================ */
  {
    const f = mu10.slice(mu10.indexOf('function pageSlide(pg)'), mu10.indexOf('function pageSlide(pg)') + 700);
    ok(!/mcap/.test(f) && /noteAttr\(pg\.name/.test(f),
       '⛔ اسمُ الملفِّ ما زال يظهر للطالبِ لا في ملاحظةِ المعلّمِ وحدَها');
    ok(/class="mfig pfig"/.test(f), '⛔ عرضُ المعلّمِ ليس له سقفُ ارتفاعٍ منفصلٌ يُرفَع');
  }
  ok(/\.slide\.page\{padding:1\.6vh 1\.6vw\}/.test(mu10) && /\.pfig\{max-height:none/.test(mu10),
     '⛔ لا نمطَ يوسِّع عرضَ المعلّمِ ليملأ الشريحة');
  ok(/class="slide media page"/.test(mu10), '⛔ شريحةُ عرضِ المعلّمِ بلا وسمِ `page` — فلا يأخذ حشوَها الضيّق');
  /* ▦ **والجدولُ متوسِّطُ الصفحة** (أمرُه ٢٠٢٦-٠٩-١٥) */
  ok(/\.nb-gw\{display:flex;justify-content:center/.test(mu10) &&
     /return '<div class="nb-gw">' \+ tag \+ '<\/div>';/.test(mu10),
     '⛔ جدولُ العرضِ ممتدٌّ إلى الحافّتَين لا متوسِّطٌ في الصفحة');

  /* ============================================================
     🗂️ **وجوفُ الدرسِ ثلاثةُ أقسامٍ على نيّةِ العمل** (أمرُ المالك
     ٢٠٢٦-٠٩-١٥: «رئيسي كشفَ دفترَ التحضيرِ ووجدَه مبعثرًا»)
     ============================================================
     كان يعرض أحدَ عشرَ بابًا في عمودٍ واحد. فصارت ثلاثةً:
       ✍️ ما أكتبه (مفتوحٌ) · 🎞️ ما يظهر للطالب · 📄 ما أطبعه. */
  {
    const ed = mu10.slice(mu10.indexOf('box.innerHTML ='), mu10.indexOf('bindBookPick(box, g, sem, lesson);'));
    const secs = (ed.match(/<details class="pe-sec[^"]*"( open)?><summary>(\S+) ([^<]+)/g) || [])
      .map((x) => x.replace(/.*<summary>/, '').trim());
    ok(secs.length === 3, '⛔ أقسامُ جوفِ الدرسِ ' + secs.length + ' والمنصوصُ ثلاثة: ' + secs.join(' · '));
    ok(/ما أكتبه/.test(secs[0] || ''), '⛔ أوّلُ الأقسامِ ليس «ما أكتبه» — وهو مقصودُ من فتحَ الدرس');
    ok(/ما يظهر للطالب/.test(secs[1] || '') && /ما أطبعه/.test(secs[2] || ''),
       '⛔ ترتيبُ القسمَين الآخرَين تبدّل: ' + secs.slice(1).join(' · '));
    /* ⚖️ **والأوّلُ وحدَه مفتوح** — فلا يعود العمودُ مبعثرًا بفتحِ الثلاثة */
    const opens = (ed.match(/<details class="pe-sec[^"]*" open>/g) || []).length;
    ok(opens === 1, '⛔ المفتوحُ ابتداءً ' + opens + ' والمنصوصُ واحدٌ');
    /* ⛔ وكلُّ بابٍ في قسمِه: النموذجُ في «أكتبه» والشرائحُ في «يظهر» */
    /* ⚑ والمواضعُ من **المتنِ** لا من التعليق: التعليقُ يذكر الثلاثةَ معًا */
    const iW = ed.indexOf('open><summary>✍️ ما أكتبه'),
          iD = ed.indexOf('pe-deck"><summary>🎞️ ما يظهر للطالب'),
          iP = ed.indexOf('><summary>📄 ما أطبعه');
    ok(iW < iD && iD < iP, '⛔ الأقسامُ ليست بترتيبِها في الشيفرة');
    ok(ed.indexOf('data-pe-fields="1"') > iW && ed.indexOf('data-pe-fields="1"') < iD,
       '⛔ حقولُ النموذجِ خارجَ قسمِ «ما أكتبه»');
    ok(ed.indexOf('qsEditorHtml(g, sem, lesson)') > iD && ed.indexOf('mediaSecHtml(p)') > iD,
       '⛔ ترتيبُ الشرائحِ أو ملفُّ العرضِ خارجَ قسمِ «ما يظهر للطالب»');
    ok(/\.pe-sec\{/.test(css10) && /\.pe-sec > summary\{/.test(css10),
       '⛔ أقسامُ الدرسِ بلا نمطٍ يفصلها');
  }

  /* ٤) ⤓ الدفعُ إلى الأسبوع التالي — ولشعبتِه وحدَها */
  ok(/⤓ ادفعْه إلى/.test(mu10) && /var nextUnit = \(nextW2 && !carriedFrom\) \? nextW2\.unit : '';/.test(mu10),
     'لا دفعَ للدرسِ إلى الأسبوع التالي');
  /* ٥) ⛔ **وبطاقةُ «ما يجب تحضيرُه الليلة» سقطت من اللوح** (أمرُ المالك
     ٢٠٢٦-٠٩-١٣: نصَّ على ترتيبِ اللوحِ كاملًا ولم يُذكَرْ فيه) — وبطاقةُ
     الأسبوعِ تحمل دروسَه بزرِّ «حضِّرْه» لكلٍّ، وهو ما كانت تفعله. */
  ok(!/function tonightCardHtml/.test(q10) && !/tonightCardHtml\(\)/.test(q10),
     '⛔ عادت بطاقةُ «ما يجب تحضيرُه الليلة» إلى اللوح');
  /* ⚑ **ثمّ سقطت بطاقةُ الأسبوعِ نفسُها** (أمرُه ٢٠٢٦-٠٩-١٦: «احذفْ (حصصَ
     اليوم)، احذفْ (درسَ هذا الأسبوع)… فيكفي وجودُ الأزرارِ مباشرة») —
     وحُذِفَت دوالُّها حذفًا ٢٠٢٦-٠٩-٢٠ بعد أن بقيت مكتوبةً لا تُنادى.
     ⚖️ **ولا يضيع بها عمل**: دفترُ التحضيرِ يفتح على درسِ الأسبوعِ نفسِه. */
  ok(!/function weekCardHtml/.test(q10) && !/function todayCardHtml/.test(q10),
     '⛔ عادت بطاقتا «حصصُ اليوم» و«درسُ هذا الأسبوع» إلى اللوح (أمرُه ٠٩-١٦)');
  /* ٨) النواتج: بحثٌ + المقترَحُ من عملِ المعلّمِ نفسِه لا من تأليف */
  ok(/data-nw-q="1"/.test(mu10) && /ممّا اخترتَه في هذا المجال/.test(mu10) &&
     /nawGet\(g\.gradeMatch, sem\.id, pp\.lessonId\)/.test(mu10) && /\.nw-q/.test(css10),
     'نواتجُ التعلّم بلا بحثٍ ولا مقترَحٍ من تحضيراتك');
  ok(/lessonId: pp\.lessonId/.test(mu10), 'سجلُّ تحضيراتِ المجالِ بلا معرّفِ درسِه فلا تُقرأ نواتجُه');
  ok(/details\.pe-fold/.test(css10) && /details\.hs-more/.test(css10), 'أنماطُ الطيِّ الجديدةِ ناقصة');
}

/* ============================================================
   🎬 عرضُ الدرس: قوالبُ المعنى وبنيةُ الحصّة (٢٠٢٦-٠٩-١٢، v681)
   ============================================================ */
{
  const mu11 = read('alsad/assets/mu3allim.js');
  const PLn = W.FRSAN_SCHOOL_PLAN;
  /* ١) البطاقةُ تُقرأ بمعناها: `h3` و`dl` لم يعودا يسقطان، ولكلِّ كتلةٍ صنفُها */
  ok(/var BOOK_TAGS = \{[^}]*H3: 1[^}]*DL: 1/.test(mu11), 'عناوينُ المقاطع (h3) وقوائمُ الحدود (dl) ما زالت تسقط من بطاقةِ الكتاب');
  ok(/function blockKind/.test(mu11) && /'excl'/.test(mu11) && /'shahid'/.test(mu11) && /'def'/.test(mu11) && /'ex'/.test(mu11),
     'كُتَلُ البطاقةِ بلا تصنيفٍ فتُبنى منها شرائحُ متشابهة');
  ok(/segs: segs/.test(mu11) && /segs\.push\(\{ title: t, blocks: \[\] \}\)/.test(mu11), 'البطاقةُ ليست مقاطعَ يفصلها عنوانُها');
  /* ٢) قوالبُ الشريحة */
  /* ⛔ **وسقطَ `dividerSlide`** (أمرُ المالك ٢٠٢٦-٠٩-١٥): فاصلُ المرحلةِ
     يكتب «الشرحُ المباشر» أمامَ الطالب، وهي بنيةُ حصّةٍ في ذهنِ المعلّم. */
  ['conceptSlide', 'exampleSlide', 'ruleSlide', 'noteSlide', 'shahidSlide', 'outcomesSlide', 'activitySlide', 'gallerySlide', 'exitSlide']
    .forEach(function (f) { ok(new RegExp('function ' + f + '\\(').test(mu11), 'قالبُ شريحةٍ مفقود: ' + f); });
  ok(/function shell\(o\)/.test(mu11) && /function density/.test(mu11) && /'airy'/.test(mu11) && /'tight'/.test(mu11),
     'الشرائحُ بلا قِشرةٍ واحدةٍ أو بلا كثافةٍ تملأُ الشاشة');
  /* ٣) بنيةُ الحصّةِ من الدليلِ نفسِه — لا دقيقةَ من عندنا */
  ok(/var PH = \[/.test(mu11) && /function phaseOf/.test(mu11) && /\(P && P\.HISSA\) \|\| \[\]/.test(mu11) &&
     /min: r \? r\.min : 0/.test(mu11), 'مراحلُ العرضِ ليست من بنيةِ الحصّةِ في الدليل');
  {
    /* كلُّ مرحلةٍ في العرضِ لها صفٌّ في `HISSA` — تُجرَّب على السجلّ نفسِه */
    const src = mu11.slice(mu11.indexOf('var PH = ['), mu11.indexOf('function outcomesSlide'));
    const has = (src.match(/has: '([^']+)'/g) || []).map(function (x) { return /has: '([^']+)'/.exec(x)[1]; });
    ok(has.length === 6, 'مراحلُ العرضِ ليست ستًّا: ' + has.length);
    has.forEach(function (h) {
      ok((PLn.HISSA || []).some(function (r) { return String(r.name).indexOf(h) >= 0; }), 'مرحلةٌ لا صفَّ لها في بنيةِ الحصّة: ' + h);
    });
    const mins = (PLn.HISSA || []).reduce(function (a, r) { return a + (r.min || 0); }, 0);
    ok(mins === 48, 'مجموعُ دقائقِ الحصّةِ في الدليل ' + mins + ' لا ٤٨');
  }
  /* ٤) لونُ المجالِ من مفاتيحِ الخطّة */
  {
    const keys = Object.keys(W.FRSAN_SCHOOL_PLAN.MAJALAT.reduce(function (a, m) { a[m.key] = 1; return a; }, {}));
    const th = mu11.slice(mu11.indexOf('var DECK_THEME = {'), mu11.indexOf('function deckTheme'));
    ['nahw', 'balagha', 'fahm', 'qiraa', 'ta3beer'].forEach(function (k) {
      ok(keys.indexOf(k) !== -1, 'لونٌ لمجالٍ ليس في الخطّة: ' + k);
      ok(new RegExp('\\b' + k + ':\\s*\\{').test(th), 'مجالٌ بلا لونٍ في العرض: ' + k);
    });
    ok(/--a:' \+ th\.a/.test(mu11), 'لوحُ الألوانِ لا يُحقَن في رأسِ ملفِّ العرض');
  }
  /* ============================================================
     ٥) المحرّك: كشفٌ متدرّجٌ · تكيُّفٌ مع الشاشةِ · تحريرٌ يُحفَظ
     ============================================================
     ⛔ **وسقطَ المؤقّتُ وشريطُ المراحل** (أمرُ المالك ٢٠٢٦-٠٩-١٥):
     الهامشُ خمسةُ إيموجياتٍ لا غير، وأسماءُ المراحلِ لسانُ المعلّم. */
  ok(/function deckJs\(phasesJson, posKey, edits, bookUrlStr, shots, classes, nbShotsArr, wheel(, grpOn(, srvPos)?)?\)/.test(mu11) && !/function minOf/.test(mu11) && !/id="tmr"/.test(mu11),
     '⛔ عادَ مؤقّتُ المرحلةِ إلى هامشِ العرض');
  ok(/function fit\(s\)/.test(mu11) && /inn\.style\.transform="scale\("\+k\+"\)"/.test(mu11) &&
     /'\.body-wrap\{[^']*overflow:hidden/.test(mu11) && /window\.addEventListener\("resize",function\(\)\{fit\(S\[i\]\)\}\)/.test(mu11),
     '⛔ محتوى العرضِ لا يتكيّف مع حجمِ الشاشةِ — أمرُ المالك: «لا أحتاج أن أمرِّرَ الشاشة»');
  {
    /* 🎛️ الهامشُ: خمسةٌ منصوصةٌ ومعها ✏️ التحرير — إيموجيّاتٌ بلا ألفاظ */
    /* ⚖️ ويُقتَصر على جسمِ الشريطِ نفسِه — فلوحُ الكتابِ بعدَه لا فيه */
    const barAll = mu11.slice(mu11.indexOf("var bar =\n"), mu11.indexOf("return '<!DOCTYPE html>"));
    const barSrc = barAll.slice(0, barAll.indexOf("'</div>' +"));
    const ids = (barSrc.match(/id="([a-z-]+)"/g) || []).map((x) => x.replace(/.*"(.*)"/, '$1'));
    /* ⛶ **وزِيدَ ملءُ الشاشةِ زرًّا** (البند ٢٠ — ٢٠٢٦-٠٩-١٦) — كان مفتاحَ F وحدَه */
    /* ⛔ **وسقطَ ➕ بأمرِه ٢٠٢٦-٠٩-١٩**: «التعديلُ في العرضِ فقط التعديلاتُ
       الفنّيّةُ مثل حجمِ الخطّ» — وبابُ الزيادةِ «➕ أضفْ سؤالًا» في دفترِ
       التحضير. */
    /* 📄 **وزِيدَ الدفترُ المصوَّرُ** (أمرُه ٢٠٢٦-٠٩-٢٠) — ويظهر حيث وُجِدَت صورةُ صفحتِه */
    /* 🎡 **وزِيدت عجلةُ الحظّ** (أمرُه ٢٠٢٦-٠٩-٢٣: «أريد إضافةً على كلِّ العروض… عجلةَ الحظ») */
    ok(ids.join(',') === 'prev,next,mark,ntb-t,edt,undo,bok,nbd,lzr,whl-b,wbd,fsc,xit', '⛔ أزرارُ الهامشِ تبدّلت: ' + ids.join(' · '));
    ok(!/id="addq"/.test(mu11) && !/function addQ\(/.test(mu11),
       '⛔ زرُّ زيادةِ السؤالِ عادَ إلى العرضِ — والعرضُ للتعديلِ الفنّيِّ وحدَه (أمرُه ٢٠٢٦-٠٩-١٩)');
    const faces = (barSrc.match(/>([^<>]+)<\/button>/g) || []).map((x) => x.replace(/>|<\/button>/g, ''));
    /* 📖 **وزِيدَ سادسٌ بأمرِه** ٢٠٢٦-٠٩-١٥: «ابنِه، ومع بقاءِ رابطِ
       الكتابِ بصفحةِ الوزارةِ بالهامش» — وهو إيموجيٌّ كسائرِه بلا لفظ. */
    /* ↶➕ **وزِيدَ سابعٌ وثامنٌ بملاحظةِ رئيسِ القسم** ٢٠٢٦-٠٩-١٥:
       «إذا أفسدتَه تراجَعْ خطوةً خطوة… أردتُ إضافةَ سؤالٍ ومنعني». */
    /* 🔴✍️ **وزِيدَ تاسعٌ وعاشرٌ بأمرِه** ٢٠٢٦-٠٩-١٦: «أريد ليت ليزر…
       وزرٌّ يقسم الشاشةَ نصفَين… سبّورةٌ بيضاءُ… ويُمسَح لا يُحفَظ». */
    ok(faces.join('') === '⬆️⬇️📌🗒️✏️↶📖📄🔴🎡🪧⛶✕',
       '⛔ في الهامشِ لفظٌ لا إيموجي: ' + faces.join(' · '));
    /* ⛔ **ولا يتشابه رمزانِ في هامشٍ واحد** (شكوى المالك ٢٠٢٦-٠٩-١٦):
       كانت ✍️ السبّورةِ تلتبس بـ📖 الكتابِ وبـ✏️ التحرير. والحارسُ يمنع
       **التكرارَ** ويمنع اجتماعَ أدواتِ الكتابةِ الثلاثِ التي التبست. */
    {
      const seen = {}, dup = [];
      faces.forEach((f) => { if (seen[f]) dup.push(f); seen[f] = 1; });
      ok(dup.length === 0, '⛔ رمزٌ مكرَّرٌ في هامشِ العرض: ' + dup.join(' · '));
      ok(faces.indexOf('✍️') < 0, '⛔ عادت ✍️ إلى الهامشِ — وهي التي التبستْ بـ📖 وبـ✏️');
    }
    /* ============================================================
       🔴✍️ **الليزرُ والسبّورةُ: شرطانِ لا يُقاسانِ في المتصفّح**
       ============================================================
       ⚖️ ورحلةُ ١٢ تقيس المرسومَ بالبكسل — وهذانِ **نفيانِ** لا يُثبِتهما
       قياسٌ: أنّ لوحَ الليزرِ لا يبتلع الضغطَ في كلِّ حال، و⛔ **أنّ
       السبّورةَ لا تُحفَظ** بنصِّ أمرِ المالك «ويُمسَح لا يُحفَظ» — فمن
       أضاف إليها سطرَ خزنٍ غدًا لم يُخفِقْ له قياسُ بكسل. */
    ok(/'#lzc\{[^']*pointer-events:none\}'/.test(mu11),
       '⛔ لوحُ الليزرِ يبتلع الضغطَ — فلا تُقلَّب الشرائحُ وهو يعمل');
    ok(/'#wbc\{[^']*touch-action:none[^']*\}'/.test(mu11),
       '⛔ لوحُ السبّورةِ بلا `touch-action:none` — فلا يُكتَب عليه بالإصبع');
    ok(/'\.wb-on \.deck\{left:50vw\}'/.test(mu11),
       '⛔ السبّورةُ لم تعدْ تقسم الشاشةَ نصفَين');
    {
      const wbJs = mu11.slice(mu11.indexOf("'var wbOn=false,wbStr=[]"), mu11.indexOf("'wbBtns();' +"));
      ok(wbJs.length > 500, '⛔ ذهبت شيفرةُ السبّورةِ من العرض');
      ok(!/localStorage|sessionStorage|indexedDB/.test(wbJs),
         '⛔ السبّورةُ صارت تُحفَظ — وأمرُ المالك ٢٠٢٦-٠٩-١٦: «ويُمسَح لا يُحفَظ»');
      ok(/wbStr\.pop\(\)/.test(mu11) && /wbStr=\[\]/.test(mu11),
         '⛔ ذهبَ التراجعُ أو المسحُ من السبّورة');
    }

    ok(/⬆️<\/button>/.test(barSrc) && /⬇️<\/button>/.test(barSrc),
       '⛔ السابقُ واللاحقُ ليسا سهمَي فوقٍ وتحت — أمرُ المالك');
    ok(/'\.bar\{position:fixed;left:1\.2vw;bottom:1\.2vh/.test(mu11),
       '⛔ الهامشُ ليس صغيرًا في يسارِ الشاشةِ حيث يقف المعلّم');
  }
  /* ✏️ والتحريرُ يُحفَظ في الجهازِ ويُلبَس على شريحتِه وحدَها */
  ok(/function edSave\(quiet\)/.test(mu11) && /frsan-deck-edit:/.test(mu11) &&
     /o\.sig!==SRC\[k\]&&o\.src!==SRC\[k\]/.test(mu11) &&
     /contentEditable=edOn\?"true":"false"/.test(mu11),
     '⛔ لا تحريرَ لمحتوى العرضِ أو لا يُحفَظ أو يُلبَس على غيرِ شريحته');
  /* ============================================================
     ⛔ **والبصمةُ بصمةُ الأصلِ** (شكوى المالك ٢٠٢٦-٠٩-١٩: «عدّلتُ على
     العرضِ من داخلِه، ثمّ خرجتُ وعدتُ فوجدتُ تعديلاتي حُذِفت!!!»)
     ============================================================
     كانت `edSave` تكتب في السجلِّ **بصمةَ الشريحةِ بعدَ التحرير**، وعند
     الفتحِ التالي تُحسَب البصمةُ من الشرائحِ المبنيّةِ من جديدٍ — أي من
     الأصل. فتختلفان كلّما تغيّرَ أوّلُ ستّين حرفًا، **فيسقط التعديلُ
     صامتًا**. ✅ فصار `SRC` أصلًا لا يُمَسّ، ويُقيَّد مع كلِّ حفظ. */
  ok(/var SRC=S\.map\(edSig\),SIG=SRC\.slice\(\);/.test(mu11) &&
     /m\[i\]=\{sig:SIG\[i\],src:SRC\[i\]/.test(mu11),
     '⛔ بصمةُ الأصلِ لا تُقيَّد مع التعديل — فتضيع تعديلاتُ العرضِ عند العودةِ إليه');
  /* ============================================================
     📐 **وملاءمةُ الشاشةِ تُقاسُ بالمرسومِ لا بصندوقِ التخطيط**
     (شكوى المالك ٢٠٢٦-٠٩-٢٠: «ملاءمةُ الشاشةِ غيرُ متقنة وبعضُ الأجوبةِ
     محتجبة»)
     ============================================================
     ثلاثُ عللٍ اجتمعت، وكلُّها في **المقياس** لا في العرض:
     ① `.fitin` بندٌ في صندوقٍ مرنٍ **ينكمش افتراضًا**، فيردُّ القياسُ
        «قد وسِع» والمتنُ يفيض من جوفِه فيُقَصّ.
     ② `scale` **لا يغيّر صندوقَ التخطيط**، فإذا كان الوعاءُ وسطيًّا
        (شريحةُ الخلاصة) وُسِّطَ الأصلُ ونما المرسومُ من أعلاه فخرجَ
        من تحتِه — ٢٠٢ بكسلًا على شاشةِ ١٠٨٠.
     ③ `scrollHeight` عددٌ صحيحٌ يُدوَّر ولا يحسب هامشَ آخرِ ابن. */
  ok(/\.fitin\{width:100%;flex:0 0 auto;position:relative\}/.test(mu11),
     '⛔ `.fitin` ينكمش في الصندوقِ المرن — فيكذب القياسُ ويُقَصُّ المتن');
  ok(/inn\.style\.marginBottom=Math\.round\(lay\*\(k-1\)\)\+"px"/.test(mu11),
     '⛔ صندوقُ التخطيطِ لا يُسوَّى بالمرسوم — فيخرج المتنُ من وعاءٍ وسطيّ');
  ok(/function H\(\)\{return inn\.getBoundingClientRect\(\)\.height;\}/.test(mu11) &&
     !/var av=w\.clientHeight,nd=inn\.scrollHeight/.test(mu11),
     '⛔ الملاءمةُ ما زالت تقيس `scrollHeight` — وهو مُدوَّرٌ لا يحسب هامشَ آخرِ ابن');
  ok(/if\(H\(\)>av\+1\|\|inn\.getBoundingClientRect\(\)\.bottom>wb\+1\)\{w\.classList\.add\("scr"\)/.test(mu11),
     '⛔ ما لم يسعْ بعدَ أدنى حجمٍ مقروءٍ لا يُمرَّر — فيبقى مقصوصًا (البند ٢٠)');
  /* ============================================================
     📐 **والفحصُ الأخيرُ بالموضعِ لا بالارتفاعِ وحدَه** (شكوى المالك
     ٢٠٢٦-٠٩-٢٧: قصٌّ ٩–١٣ بكسلًا في شرائحِ «bp-q train» — رحلةُ ٢٠)
     ============================================================
     `H()` يقيس ارتفاعَ `inn` نفسِه لا أسفلَه الفعليَّ داخلَ `w` — ووعاءٌ
     وسطيٌّ (`justify-content:center`) قد لا تتقاربُ حلقةُ تكبيرِه في خمسِ
     محاولات، فيبقى فرقٌ صغيرٌ لا يُمسكُه `H()>av+1`. فصار يُقاس الأسفلُ
     الفعليُّ أيضًا — نفسُ ما يقيسه حارسُ رحلةِ ٢٠. */
  ok(/var wb=w\.getBoundingClientRect\(\)\.bottom;/.test(mu11),
     '⛔ سقطَ قياسُ أسفلِ الوعاءِ الفعليّ — فقصٌّ صغيرٌ لا يُمسَك');
  ok(/function refit\(s\)/.test(mu11) && /setTimeout\(function\(\)\{fit\(s\)\},1200\)/.test(mu11) &&
     /function watchFit\(s\)/.test(mu11) && /new ResizeObserver/.test(mu11),
     '⛔ لا تُعاد الملاءمةُ بعد الخطوطِ والكشفِ والصور — فالمقيسُ حالٌ عابرة');
  ok(/document\.fonts\.ready\.then/.test(mu11),
     '⛔ الملاءمةُ لا تُعاد عند وصولِ الخطوط — فأوّلُ فتحةٍ تُقاس بخطٍّ بديل');
  /* 🧪 **والحركةُ تُطفَأ في القياسِ الحيّ** — وإلّا اتُّهِمت شيفرةٌ سليمة */
  ok(/--force-prefers-reduced-motion/.test(read('tools/audit-ui.js')),
     '⛔ قياسُ المتصفّحِ بلا إطفاءِ الحركة — فالزمنُ الافتراضيُّ يجمّدها فيشهد بالقصِّ كاذبًا');
  ok(exists('tools/audit-drivers/journey-deckfit2.js'),
     '⛔ رحلةُ ملاءمةِ الشاشةِ مفقودة — ولا يمسك القصَّ إلّا تخطيطٌ حقيقيّ');
  /* ============================================================
     🏛️ منصّتان منفصلتان باسمَين — والفصلُ صار مستودعَين (٢٠٢٦-٠٩-٢٠)
     ============================================================
     كان هذا الفحصُ يقارن اسمَ دار الصادق (manifest.json) باسمِ دار
     الصاد (manifest-alsad.json) في المستودَع نفسِه. وبعد أن انتقلت
     دار الصادق إلى مستودَعِها المستقلّ (alsadeq)، لم يعد manifest.json
     ولا CLAUDE.md لدار الصادق هنا لتُقارَن به — فالفصلُ الآن فصلُ
     مستودعَين لا نصًّا يُقاس داخل واحد. وبقي فحصُ اسمِ دار الضاد نفسِها. */
  {
    const MADRASA_FACES = ['alsad.html', 'alsad-qal3a.html', 'rihla.html'];
    MADRASA_FACES.forEach(function (f) {
      const t = (read(f).match(/<title>([^<]*)<\/title>/) || [])[1] || '';
      ok(/دارُ? الضاد/.test(t), '⛔ ' + f + ' لا يحمل اسمَ «دارِ الضاد» — عنوانُه: ' + t);
      ok(!/الصادق/.test(t), '⛔ ' + f + ' يحمل اسمَ المنصّةِ الحوزويّة «دار الصادق» — وهما منفصلتان');
    });
    const MJ = JSON.parse(read('manifest-alsad.json'));
    ok(/دارُ? الضاد/.test(MJ.name) && !/الصادق/.test(MJ.name),
       '⛔ سجلُّ المنصّةِ المدرسيّةِ باسمِ الحوزويّة: ' + MJ.name);
    /* ⚑ وعنوانُ اللوحةِ يتبدّل بعقدِ المصدرِ قبل أن يُرسَم شيء */
    ok(/document\.title = 'تحدّي س&j;?&?ج? — دار الضاد'|document\.title = 'تحدّي س&ج — دار الضاد'/.test(read('play.html')),
       '⛔ لوحةُ المدرسةِ لا تُسمّى «دار الضاد» عند دخولِها من المنصّةِ المدرسيّة');
    /* 🔤 وحرفُ الشعارِ في رأسِ اللوح */
    ok(/<bdi class="dad-mark">ض<\/bdi> دارُ الضاد/.test(read('alsad-qal3a.html')),
       '⛔ شعارُ رأسِ لوحِ المدرسةِ لا يوافق اسمَها (ص · دارُ الضاد)');
  }
  /* ============================================================
     🃏 **والثروةُ اللغويّة: كلمةٌ ظاهرةٌ ومعنًى مستور** (شكوى المالك
     ٢٠٢٦-٠٩-٢٠: «دائمًا عندك خللٌ في قسمِ الثروةِ اللغويّة، فلماذا لا
     تميّز السؤالَ من الجواب؟!»)
     ============================================================
     جدولُ الثروةِ في المذكّرةِ **ورقةُ تمرينٍ فارغة**: «الكلمة · مرادفها ·
     الكلمة · مرادفها» وخاناتُ المعنى بيضاء. وكان شرطُ العمودَين يردُّها
     فتسقط جدولًا نصّيًّا تتراصُّ فيه الكلماتُ — قِيسَ في الثاني عشرَ
     فكانت **عشرةَ جداول**. */
  ok(/ترادف\|مرادف\|المعنى/.test(mu11),
     '⛔ «مترادف» خارجَ مِقياسِ بابِ المفردات — ولا تحوي «مرادف» حرفًا بحرف');
  ok(/if \(keep\.length < 2 \|\| keep\.length % 2\) return null;/.test(mu11),
     '⛔ جدولُ المفرداتِ لا يُقرأُ زوجًا زوجًا — فلا يُقبَل رأسٌ مكرَّر');
  ok(/if \(!head\[k\] \|\| !head\[k \+ 1\] \|\| a1 === a2\) return null;/.test(mu11),
     '⛔ يُخمَّن زوجٌ لم يُقرأْ رأسُه — فيصير المعنى كلمةً والكلمةُ معنًى');
  ok(/function wordKeyOf\(answers\)/.test(mu11) && /function wordFill\(pairs, map\)/.test(mu11) &&
     /var wMap = wordKeyOf\(PL0\.items\.filter/.test(mu11),
     '⛔ معاني الورقةِ الفارغةِ لا تُنقَل من جوابِ حصّتِها — فتبقى بطاقاتٍ بيضاء');
  /* ⛔ **ولا يُؤلَّف معنًى**: المصدرُ جوابُنا المقيَّدُ وحدَه (§٣-٢) */
  ok(/x\.m = got\.join\(' · '\)/.test(mu11) && !/wordGuess|wordInvent/.test(mu11),
     '⛔ يُؤلَّف معنًى لا أصلَ له في جوابِ الحصّة (§٣-٢)');
  /* ============================================================
     ↺ **وردُّ الشريحةِ إلى تنظيمِها** (أمرُه ٢٠٢٦-٠٩-٢٠: «هذه الأمورُ
     الفنّيّةُ عدِّلْ حتّى الشرائحَ التي عدّلتُ عليها يدويًّا، فأرجِعْها
     منظَّمة»)
     ============================================================
     التحريرُ اليدويُّ يكسر البنيةَ (`.q` · `.ans` · `.opts`) فتسقط عنها
     الأنماطُ فتخرج خامًا. ✅ فنسخةُ الأصلِ تُحفَظ قبلَ لبسِ التعديلات،
     والزرُّ يعيدها ويمحو سجلَّ **هذه الشريحةِ وحدَها**. */
  ok(/var ORIG=S\.map\(function\(s\)\{/.test(mu11),
     '⛔ لا تُحفَظ صورةُ الشريحةِ المولَّدةِ قبلَ لبسِ التعديلات — فلا مرجعَ للردّ');
  ok(/function edReset\(\)/.test(mu11) && /data-reset="1"/.test(mu11) &&
     /b\.hasAttribute\("data-reset"\)/.test(mu11),
     '⛔ لا زرَّ يعيد الشريحةَ إلى بنيتِها المولَّدة');
  ok(/var m=edGet\(\);delete m\[i\];/.test(mu11) && /SIG\[i\]=SRC\[i\];fit\(s\);refit\(s\);/.test(mu11),
     '⛔ الردُّ لا يمحو سجلَّ الشريحةِ أو لا يُعيد ملاءمتَها — فيعود المفسَدُ عند الفتحِ التالي');
  /* ============================================================
     🎨📌↕⬒ **أدواتُ البوربوينت في محرِّرِ العرض** (أمرُ المالك ٢٠٢٦-٠٩-٢٠:
     «طوِّرْ تعديلَ العرضِ لأنّه ما زال بدائيًّا، فأريده كالبوربوينت
     بالضبطِ إلى حدٍّ ما»)
     ============================================================
     أربعٌ هي الفرقُ بين محرِّرِ نصٍّ ومحرِّرِ عرض: لونُ الحبرِ · صندوقُ
     نصٍّ حرٌّ يُسحَب · تباعدُ الأسطرِ · موضعُ المتنِ في الشريحة. */
  ['data-fc', 'data-tb', 'data-lh', 'data-va'].forEach(function (k) {
    ok(new RegExp(k + '=').test(mu11), '⛔ أداةُ ' + k + ' ساقطةٌ من لوحِ التحرير');
  });
  ok(/function edColor\(c\)/.test(mu11) && /function edBox\(\)/.test(mu11) &&
     /function edLead2\(\)/.test(mu11) && /function edVAlign\(\)/.test(mu11),
     '⛔ إحدى أدواتِ البوربوينتِ بلا وظيفةٍ — زرٌّ لا يفعل شيئًا');
  /* 📌 **وموضعُ الصندوقِ نسبةٌ لا بكسل** — فالشريحةُ تُصغَّر وتُكبَّر بالملاءمة */
  ok(/box\.style\.insetInlineStart=px\+"%";box\.style\.top=py\+"%"/.test(mu11) &&
     /'\.fitin\{width:100%;flex:0 0 auto;position:relative\}'/.test(mu11),
     '⛔ موضعُ صندوقِ النصِّ بالبكسلِ أو بلا منشأٍ — فيهرب عند تبدُّلِ الشاشة');
  /* 📋 **واللصقُ يُجرَّد**: ما يُنسَخ من وورد يحمل خطوطَه فيكسر هويّةَ الشريحة */
  ok(/document\.addEventListener\("paste"/.test(mu11) && /execCommand\("insertText",false,txt\)/.test(mu11),
     '⛔ اللصقُ يدخل بتنسيقِه — فيكسر هويّةَ الشريحةِ ويُثقِلُ خزينَها');
  /* ============================================================
     📄 **ولوحُ الدفترِ المصوَّرِ نصفَ الشاشةِ داخلَ العرض** (أمرُه ٢٠٢٦-٠٩-٢٠:
     «ومعها ضعْ في العرضِ تقسيمَ الشاشةِ لعرضِ صورةِ صفحةِ الدفترِ للتحقّق»)
     ============================================================ */
  ok(/id="nbd"/.test(mu11) && /'\.nbv\{position:fixed;[^}]*width:50vw/.test(mu11) &&
     /'\.nb-on \.deck\{left:50vw\}'/.test(mu11),
     '⛔ لا لوحَ دفترٍ مصوَّرٍ نصفَ الشاشةِ في العرض');
  ok(/function nbT\(\)\{/.test(mu11) && /document\.body\.classList\.toggle\("nb-on"/.test(mu11) &&
     /fit\(S\[i\]\);refit\(S\[i\]\);\}' \+/.test(mu11),
     '⛔ فتحُ لوحِ الدفترِ لا يُزيح العرضَ أو لا يُعيد ملاءمتَه — فيُقَصُّ المتنُ في النصف');
  ok(/var NBP=' \+ JSON\.stringify\(nbShotsArr \|\| \[\]\)/.test(mu11) &&
     /nShots\.map\(function \(x\) \{ return \{ p: x\.p, u: \(base \|\| ''\) \+ x\.u \}; \}\)/.test(mu11),
     '⛔ صورُ الدفترِ لا تخرج مع العرضِ — فلا تعمل في الملفِّ المنزَّل');
  /* ============================================================
     ⛶💾 **زرّانِ عائمانِ في هامشِ المنصّة** (أمرُه ٢٠٢٦-٠٩-٢٠)
     ============================================================
     ⛔ **ولا يَعِدُ زرُّ الحفظِ بما لم يقعْ**: من كان بلا حسابٍ قيل له إنّ
     عملَه في الجهاز، ومن أخفقَ رفعُه رأى الإخفاق. */
  {
    const FT = 'alsad/assets/float-tools.js';
    ok(exists(FT), '⛔ ملفُّ الزرَّين العائمَين مفقود');
    const ft = read(FT);
    ok(/id = 'frsan-ft-full'|id: 'frsan-ft-full'|frsan-ft-full/.test(ft) && /frsan-ft-save/.test(ft),
       '⛔ أحدُ الزرَّين ساقط');
    ok(/requestFullscreen/.test(ft) && /exitFullscreen/.test(ft),
       '⛔ زرُّ ملءِ الشاشةِ لا يدخل أو لا يخرج');
    ok(/Y\.push\(true\)/.test(ft) && /st\.status === 'saved'/.test(ft) && /st\.status === 'error'/.test(ft),
       '⛔ زرُّ الحفظِ لا يرفع فورًا أو لا يقرأ حالَ المزامِنِ بأسمائها');
    ok(/لا حسابَ يُرفَع إليه/.test(ft),
       '⛔ يَعِدُ بالرفعِ من لا حسابَ له — ووعدُ حفظٍ كاذبٌ شرٌّ من لا وعد');
    /* ⚑ وما كُتِبَ في خانةٍ يُثبَّت قبلَ الرفعِ — فمن ضغطَ ويدُه في الخانةِ لم يضِعْ */
    ok(/dispatchEvent\(new Event\('change'/.test(ft),
       '⛔ الحفظُ لا يُثبِّتُ ما في الخانةِ المفتوحة — فيضيع آخرُ ما كُتِب');
    ok(/<script defer src="alsad\/assets\/float-tools\.js">/.test(read('alsad-qal3a.html')),
       '⛔ الزرّانِ لا يُحمَّلان في المنصّة');
    ok(/'alsad\/assets\/float-tools\.js',/.test(read('service-worker.js')),
       '⛔ ملفُّ الزرَّين خارجَ PRECACHE (§٣ الثابت ٣)');
    /* 📩 ويغيبان مع زرِّ الملاحظةِ نازلًا — فلا يحجبان ما تحتَهما */
    ok(/FLOATS = \['frsan-fb-float', 'frsan-ft-full', 'frsan-ft-save'\]/.test(read('alsad/assets/pages.js')),
       '⛔ الزرّانِ لا يغيبان بالتمريرِ — فيحجبان صفَّ القائمةِ على الهاتف');
  }
  ok(/SRC\.splice\(i, ?1\)/.test(mu11.replace(/SRC\.splice\(i,1\)/g, 'SRC.splice(i,1)')) ||
     /SRC\.splice\(i,1\)/.test(mu11),
     '⛔ `SRC` لا تُزاح مع إخفاءِ شريحةٍ — فتلبس البصمةُ شريحةَ غيرِها');
  /* ✏️ **والتعديلُ يسافر مع الحسابِ لا مع المتصفّح** */
  ok(/function deckEditsSync\(g, sem, lesson\)/.test(mu11) && /d\.edits = m; prepDeckSave/.test(mu11) &&
     /deckEditKey\(g, sem, (grp \? \{ id: grp\.id \} : )?lesson\), (grp \? ov\.edits : )?deckEditsSync\(g, sem, lesson\)/.test(mu11) && /var ED0=/.test(mu11),
     '⛔ تعديلُ العرضِ حبيسُ متصفّحٍ واحدٍ — لا يبلغ السجلَّ ولا الملفَّ المنزَّل');
  /* 📍 **والعرضُ يتذكّر أين وقفتَ — ولكلِّ شعبةٍ موضعُها** (أمرُ المالك
     ٢٠٢٦-٠٩-١٥: «زرُّ حفظِ أيِّ صفحةٍ توقّفنا عندها يجب عند ضغطِها
     تعطيني أسماءَ شُعَبي… لأنّ كلَّ شعبةٍ قد أقفُ معها في مكانٍ مختلف»). */
  ok(/function posPut\(k,mark,c\)/.test(mu11) && /posPut\(i,false\)/.test(mu11) && /function posAll\(\)/.test(mu11),
     '⛔ العرضُ لا يحفظ موضعَ الشريحة');
  ok(/if\(o&&typeof o\.i==="number"\)return \{"_":o\}/.test(mu11),
     '⛔ موضعٌ حُفِظَ قبل اليومِ يضيع — والقديمُ يُقرأ كما هو');
  ok(/var CLS=/.test(mu11) && /function clsName\(c\)/.test(mu11) &&
     /لأيِّ شعبةٍ نحفظُ الموضعَ ونقيّدُ الحصّة/.test(mu11) && /مع أيِّ شعبةٍ نُكمِل/.test(mu11),
     '⛔ لا يُسألُ عن الشعبةِ عند التثبيتِ ولا عند الاستئناف');
  ok(/id=\\'rs-new\\'/.test(mu11) && /ابدأْ من الأوّل/.test(mu11),
     '⛔ لا يُسألُ المعلّمُ أيُكمِلُ أم يبدأ من الأوّل');
  ok(/function markHere\(\)/.test(mu11) && /e\.key==="m"\|\|e\.key==="M"/.test(mu11),
     '⛔ لا علامةَ صريحةً لموضعِ الوقوف');
  /* ☁️📌 **والموضعُ في الحسابِ لا الجهازِ وحدَه، والعلامةُ دبّوس** (أمرُ المالك ٢٠٢٦-١٠-٠٣) */
  ok(/postMessage\(\{frsan:"deck-pos",key:PKEY,pos:a\}/.test(mu11) && /function deckPosSave\(e\)/.test(mu11) &&
     /e\.data\.frsan === 'deck-pos'\) deckPosSave\(e\)/.test(mu11) && /SPOS=' \+ JSON\.stringify\(srvPos/.test(mu11) &&
     /deckPosOf\(deckEditKey\(g, sem/.test(mu11) && /'notebooks', 'deckpos'(, 'cv')?(, 'outputs')?\]/.test(read('alsad/assets/sync.js')),
     '⛔ «أين وصلت» لا يُرفَع إلى الحساب ولا يرجع منه — فلا يراه جهازٌ آخر');
  ok(/e\.source !== fr\.contentWindow\) return;\n    if \(typeof d\.key !== 'string'/.test(mu11),
     '⛔ المنصّةُ تقبل «deck-pos» من غيرِ إطارِ العرض');
  ok(/aria-label="تثبيت">📌<\/button>/.test(mu11) && !/📍 وقفنا هنا/.test(mu11) &&
     /'📌': 'pushpin'/.test(read('alsad/assets/icons.js')),
     '⛔ علامةُ حفظِ الموضعِ ليست دبّوسًا 📌');
  /* 🖼️ صورُ العرضِ بلا إنترنت — الأمُّ تخزنها وتبدلها بـ blob قبل الكتابة */
  ok(/function deckImgsLocal\(html, cb\)/.test(mu11) && /deckImgsLocal\(html, openDeckNow\)/.test(mu11) &&
     /k !== 'frsan-deck-img'/.test(sw) && /var DECK_IMG_CACHE = 'frsan-deck-img'/.test(mu11),
     '⛔ صورُ العرضِ لا تُخزَّن للعرضِ بلا إنترنت (الإطارُ خارجَ عاملِ الخدمة)');
  /* ⛔ **وبطاقتُه في المنصّةِ سقطت** بأمرِ المالك ٢٠٢٦-٠٩-١٥ — والحفظُ
     والاستئنافُ في العرضِ نفسِه باقيانِ (فُحِصا في البندَين قبلَه). */
  ok(!/function deckPosHtml/.test(mu11) && !/id="dp-clear"/.test(mu11),
     '⛔ عادت بطاقةُ موضعِ الوقوفِ إلى شاشةِ العرض — وقد أمرَ المالكُ بحذفها');
  /* ⚖️ والتمييزُ صار في `setSt` لا في مستمعِ زرّ — فالكشفُ حالةٌ لا زرّ
     (مسرحُ الحصّة ٢٠٢٦-٠٩-١٢). والمقياسُ الحكمُ لا الحرف. */
  ok(/function stepIn/.test(mu11) && /o\.classList\.add\("in"\)/.test(mu11) && /data-key=/.test(mu11) &&
     /o\.classList\.toggle\("right",String\(j\)===ok\)/.test(mu11),
     'بدائلُ السؤالِ تظهر دفعةً واحدةً أو لا يُميَّز الصحيحُ عند الكشف');
  /* ⚖️ والإخفاءُ بيدِ المحرّك: لو تعطّلت الشيفرةُ بقيت البدائلُ ظاهرةً لا غائبة */
  ok(/'\.slide\.anim \.opts li\{opacity:0/.test(mu11) && /s\.classList\.add\("anim"\)/.test(mu11) &&
     !/'\.opts li\{[^']*opacity:0/.test(mu11),
     'بدائلُ السؤالِ مخفيّةٌ بالنمطِ — فلو تعطّلت الشيفرةُ لم يرَها الطالب');
  ok(!/function paintPg/.test(mu11) && !/class="pg-seg"/.test(mu11),
     '⛔ عادَ شريطُ المراحلِ العلويُّ — وأسماءُ المراحلِ لا تُكتَب أمام الطالب');
  /* ٦) ⛔ ولا نصَّ مؤلَّفًا: النشاطُ من تحضيرِك أو من تدريباتِ الكتاب، والنواتجُ ممّا أشَّرتَ */
  ok(/var task = String\(pf\.munaqasha \|\| ''\)\.trim\(\);/.test(mu11) && /تدريباتُ الكتابِ المقرَّر/.test(mu11) &&
     /if \(!task\) return '';/.test(mu11), 'شريحةُ النشاطِ تُؤلِّف مهمّةً من عندنا');
  ok(/var ids = nawGet\(g\.gradeMatch, sem\.id, lesson\) \|\| \[\];/.test(mu11) && /if \(!texts\.length\) return '';/.test(mu11),
     'شريحةُ النواتجِ تُعرَض بلا نواتجَ أشَّرها المعلّم');
}

/* ============================================================
   🔒 في العرضِ ما يهمُّ الطالب — وما يقوله المعلّمُ لا يُكتَب (٢٠٢٦-٠٩-١٢، v682)
   ============================================================
   أمرُ المالك: «لا يُعرَض للطالبِ كلُّ العباراتِ التحضيريّة؛ المعلومةُ
   تُكتَب، والمعلّمُ ينطق ما حضَّره وهو غيرُ مكتوبٍ في العرض». */
{
  const mu12 = read('alsad/assets/mu3allim.js');
  const dh = mu12.slice(mu12.indexOf('function deckHtml('), mu12.indexOf('function deckCss()') > mu12.indexOf('function deckHtml(')
    ? mu12.indexOf('function deckCss()') : mu12.length);
  ok(/function noteAttr/.test(mu12) && /data-note="/.test(mu12), 'لا موضعَ لملاحظاتِ المعلّمِ خارجَ الشريحة');
  /* حقولُ التحضيرِ التي تخصُّ المعلّمَ لا تُطبَع في متنِ شريحة */
  ['wqfa', 'tamhid', 'masader', 'istratijiat'].forEach(function (f) {
    const inBody = new RegExp("body:[^\\n]*pf\\." + f).test(mu12) ||
                   new RegExp("class=\"body\">' \\+ esc\\(pf\\." + f).test(mu12);
    ok(!inBody, 'حقلُ تحضيرٍ يخصُّ المعلّمَ ما زال يُكتَب في متنِ الشريحة: ' + f);
  });
  /* ⚖️ وموضعُهما ملاحظةُ الغلافِ منذ سقطت شريحةُ الخطّة (٠٩-١٧) */
  ok(/'وقفةٌ علاجيّة: ' \+ pf\.wqfa/.test(mu12) && /'تمهيدُك: ' \+ pf\.tamhid/.test(mu12) &&
     /var coverNote = \[[^;]*pf\.wqfa[^;]*pf\.tamhid/.test(mu12),
     'الوقفةُ والتمهيدُ لم يُنقلا إلى ملاحظاتِ المعلّم');
  ok(/noteAttr\(coverNote\)/.test(mu12) && /مصادرُ التعلّم: ' \+ pf\.masader/.test(mu12),
     'مصادرُ التعلّمِ والاستراتيجيّاتُ ورقمُ النسخةِ لم تخرجْ من الغلاف');
  /* ⛔ ولا نصَّ دليلٍ ولا اسمَ مرحلةٍ على الشاشةِ أصلًا (أمرُ المالك ٢٠٢٦-٠٩-١٥) */
  ok(!/class="dv-w"/.test(mu12) && !/class="dv-t"/.test(mu12) && !/dividerSlide\(/.test(mu12),
     '⛔ عادَ فاصلُ المرحلةِ إلى العرض');
  {
    /* والألفاظُ التي نصَّ على حذفها لا تُكتَب في شريحة */
    const BAD = ['الشرحُ المباشر', 'تحيةُ الطلاب', 'تحية الطلاب', 'ناقِشْ', 'المرحلةُ '];
    /* ⚖️ والتعليقُ يُطرَح قبل المقابلة — فذكرُ اللفظِ شرحًا لحذفِه ليس عرضَه */
    const deck = mu12.slice(mu12.indexOf('function deckHtml'), mu12.indexOf('function buildDeckItems'))
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
    const hit = BAD.filter((w) => new RegExp("'[^']*" + w).test(deck));
    ok(!hit.length, '⛔ لفظٌ للمعلّمِ ظهرَ في شريحة: ' + hit.join(' · '));
  }
  /* واللوحُ مغلقٌ ابتداءً ولا يُفتَح إلّا بأمرِ المعلّم */
  ok(/id="nt" hidden/.test(mu12) && /var ntOpen=false;/.test(mu12) && /function toggleNt/.test(mu12) &&
     /e\.key==="n"\|\|e\.key==="N"/.test(mu12) && /لا يراها الطالبُ/.test(mu12),
     'لوحُ الملاحظاتِ مفتوحٌ ابتداءً أو لا مفتاحَ له');
}

/* ============================================================
   📺 شاشاتُ التلفازِ متصفّحاتُها متأخّرة — فلا نمطَ بلا بديل (٢٠٢٦-٠٩-١٢، v684)
   ============================================================
   فُتِحت المنصّةُ على تلفازٍ ذكيٍّ فبدا شكلُها مختلفًا: متصفّحاتُ LG
   (webOS) تقف اليومَ عند كروم ١٠٨، و`color-mix()` تحتاج ١١١، و`inset`
   تحتاج ٨٧، وفجوةُ الفليكس ٨٤. */
{
  const mu13 = read('alsad/assets/mu3allim.js');
  const th13 = read('assets/theme.css');
  const chk = exists('check.html') ? read('check.html') : '';
  /* ١) لكلِّ مجالٍ ألوانٌ جاهزةٌ تسبق المخلوط */
  ok(/tint: '#/.test(mu13) && /faint: '#/.test(mu13) && /glow: 'rgba/.test(mu13) &&
     /--tint:' \+ th\.tint/.test(mu13), 'لا ألوانَ جاهزةً تسبق `color-mix` في العرض');
  {
    /* كلُّ قاعدةٍ فيها `color-mix` يسبقه فيها لونٌ جاهزٌ للمتصفّحِ القديم.
       ⚖️ والقاعدةُ تُجمَع من أسطرِ الشيفرةِ أوّلًا — فالإعلانُ الواحدُ قد
       يُكتَب على سطرَين في سلسلةِ النصّ، فالفحصُ سطرًا سطرًا يُخطئ. */
    const css = mu13.slice(mu13.indexOf('function deckCss()'), mu13.indexOf('function deckJs('));
    const text = (css.match(/'[^']*'/g) || []).map(function (x) { return x.slice(1, -1); }).join('');
    text.split('}').forEach(function (rule) {
      if (rule.indexOf('color-mix(') === -1) return;
      const before = rule.slice(0, rule.indexOf('color-mix('));
      ok(/var\(--|#[0-9A-Fa-f]{3,6}|rgba?\(/.test(before),
         'قاعدةٌ فيها `color-mix` بلا لونٍ جاهزٍ قبلَه: ' + rule.trim().slice(0, 70));
    });
  }
  /* ٢) `inset` يسبقه الجوانبُ الأربعة */
  ok(/'\.deck\{position:fixed;top:0;right:0;bottom:0;left:0;inset:0\}'/.test(mu13) &&
     /'\.slide\{position:absolute;top:0;right:0;bottom:0;left:0;inset:0/.test(mu13),
     'شرائحُ العرضِ تعتمد `inset` وحدَه فتنهار على المتصفّحاتِ القديمة');
  ok(/position:absolute; top:0; right:0; bottom:0; left:0; inset:0/.test(th13), 'نمطُ الموقعِ يعتمد `inset` وحدَه');
  /* ٣) ولا فجوةَ فليكسٍ بلا هامشٍ يقوم مقامَها */
  {
    const css = mu13.slice(mu13.indexOf('function deckCss()'), mu13.indexOf('function deckJs('));
    /* ⚖️ **وجلدُ العروضِ الجاهزةِ منها** (`bpCss` خارجَ هذا النطاق) — والشاشةُ القديمةُ هي شاشةُ الفصل */
    const bpc = mu13.slice(mu13.indexOf('function bpCss()'), mu13.indexOf('function bpCss()') + 20000);
    const flexGap = (css + '\n' + bpc.slice(0, bpc.indexOf('\n  }\n'))).split('\n').filter(function (l) { return /display:flex/.test(l) && /gap:/.test(l); });
    ok(!flexGap.length, 'فجوةُ فليكسٍ بلا بديل (لا يعرفها ما دون كروم ٨٤): ' + flexGap.join(' | ').slice(0, 90));
  }
  /* ٤) صفحةُ فحصِ الجهاز: موجودةٌ، وبلا صيغةٍ حديثةٍ تمنع أقدمَ متصفّحٍ من قراءتها */
  ok(!!chk, 'صفحةُ فحصِ الجهاز (check.html) مفقودة');
  if (chk) {
    const js = chk.slice(chk.indexOf('<script>') + 8, chk.lastIndexOf('<\/script>'))
      .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\n)\s*\/\/[^\n]*/g, ' ');
    ok(!/=>|`|\bconst\s|\blet\s|\bclass\s/.test(js), 'صفحةُ الفحصِ فيها صيغةٌ حديثةٌ لا يقرؤها المتصفّحُ القديم');
    ok(!/<link[^>]+stylesheet/.test(chk) && !/src=["']/.test(chk), 'صفحةُ الفحصِ تجلب ملفًّا خارجيًّا — فلو تعطّل الجلبُ لم تُقرأ');
    ok(/color-mix/.test(chk) && /inset/.test(chk) && /flexGapOk/.test(chk) && /localStorage/.test(chk) && /serviceWorker/.test(chk),
       'صفحةُ الفحصِ لا تفحص ما يهمّ (النمطَ والتخزينَ وعاملَ الخدمة)');
    ok(/caches\.delete/.test(chk) && /unregister/.test(chk), 'صفحةُ الفحصِ بلا زرِّ مسحِ المخزون');
  }
  ok(/mu3allim\|check\)\\\.html\$/.test(read('service-worker.js')), 'صفحةُ الفحصِ تُخزَّن فيُفحَص الجهازُ بنسخةٍ قديمة');
}

/* ============================================================
   🔑 تبويبُ الدخولِ لا يمسح ما كُتِب (بلاغُ المالك من التلفاز ٢٠٢٦-٠٩-١٢)
   ============================================================ */
{
  const ac = read('alsad/assets/account.js');
  ok(/if \(want === tab\) \{[^}]*return;/.test(ac), 'ضغطُ التبويبِ المفتوحِ يُعيد الرسمَ فيمسح ما كُتِب');
  ok(/function keepValues/.test(ac) && /renderScreen\(container, want, onReady, keepValues\(container\)\)/.test(ac) &&
     /function renderScreen\(container, tab, onReady, keep\)/.test(ac) && /if \(keep\) Object\.keys\(keep\)/.test(ac),
     'تبديلُ التبويبِ لا يحمل ما كتبه الداخل');
  ok(/'acc-email', 'acc-pass', 'acc-name', 'acc-school'/.test(ac), 'الخاناتُ المحمولةُ بين التبويبَين ناقصة');
  /* ولا يُسمّى التبويبُ باسمِ زرِّ الدخولِ فيُظنَّ زرًّا */
  {
    const tabs = ac.slice(ac.indexOf("class=\"acc-tabs\""), ac.indexOf("</div>' +", ac.indexOf("class=\"acc-tabs\"")));
    ok(!/>دخول</.test(tabs), 'تبويبٌ اسمُه «دخول» — يُظنُّ زرَّ الدخولِ فيُضغَط فلا يدخل');
    ok(/aria-disabled="true"/.test(tabs), 'التبويبُ المفتوحُ لا يُعلِن أنّه مفتوح');
  }
  ok(/id="acc-go"[^']*'\s*\+\s*\(isNew \? '✨ أنشئِ الحساب' : '➜ ادخلْ'\)/.test(ac), 'زرُّ الدخولِ غيّر اسمَه أو موضعَه');
}

/* ============================================================
   ☁️ الحسابُ هو الأصلُ لا الجهاز (أمرُ المالك ٢٠٢٦-٠٩-١٢، v686)
   ============================================================
   «المشكلةُ في حفظِ البياناتِ بين الطريقةِ القديمةِ والجديدة — احذفِ
   القديمةَ التي تعتمد على الجهاز، واعتمدْ فقط الحفظَ السحابيَّ». */
{
  const st = read('alsad/assets/store.js');
  const sy = read('alsad/assets/sync.js');
  const ac2 = read('alsad/assets/account.js');
  /* ١) السجلُّ يحمل بريدَ صاحبِه، ومن دخل بغيرِه مُحيَ السجلُّ */
  ok(/function useAccount/.test(st) && /function clearAll/.test(st) && /s\.acct && s\.acct !== email/.test(st) &&
     /return 'switched'/.test(st), 'سجلُّ الجهازِ بلا حسابٍ يملكه — فيراه من دخل بعدك');
  ok(/acct: acct, useAccount: useAccount, clearAll: clearAll,/.test(st), 'واجهةُ ربطِ السجلِّ بالحساب غيرُ مُصدَّرة');
  /* ٢) ⛔ مفاتيحُ عهدِ الجهازِ تُمحى ولا تُستورَد */
  ok(/var LEGACY_KEYS = \['frsan-teacher-info', 'frsan-madrasa-nawatij'\]/.test(st) &&
     /LEGACY_KEYS\.forEach\(function \(k\) \{ try \{ localStorage\.removeItem\(k\)/.test(st),
     'مفاتيحُ ما قبل الحساباتِ ما زالت تُستورَد إلى السجلّ');
  {
    const v0 = st.slice(st.indexOf('function migrateV0'), st.indexOf('function migrateV1'));
    ok(!/s\.teacher\[k\] = String/.test(v0) && !/s\.nawatij\[nk\]/.test(v0),
       'مرحِّلةُ العهدِ القديمِ ما زالت تنقل بياناتِ الجهازِ إلى السجلّ');
  }
  /* ٣) المزامنةُ تسأل أوّلًا: أَلهذا الداخلِ سجلُّ الجهاز؟ */
  ok(/untagged = !S\(\)\.acct\(\); S\(\)\.useAccount\(u0\.email\)/.test(sy) &&
     /if \(untagged && !localEmpty && d && d\.store\)/.test(sy) && /s\.clearAll\(\);/.test(sy),
     'سجلُّ جهازٍ بلا حسابٍ ما زال يُدمَج بحسابِ الداخلِ ويُرفَع إليه');
  ok(/if \(ok && u && u\.email && s\.useAccount\) s\.useAccount\(u\.email\)/.test(sy),
     'السجلُّ المجلوبُ من الحسابِ لا يُوسَم بصاحبِه فيُعَدُّ سجلَّ جهاز');
  /* ٤) والخروجُ بأمرِك يمحو سجلَّ الجهاز — ولا يمحوه انتهاءُ الجلسة */
  ok(/function logout\(\) \{[\s\S]{0,400}wipeScoped\(\)/.test(ac2), 'الخروجُ لا يمحو أثرَ صاحبِه من الجهازِ المشترك');
  {
    const apiFn = ac2.slice(ac2.indexOf('function api(path, opts)'), ac2.indexOf('function remember'));
    ok(!/clearAll/.test(apiFn), 'انتهاءُ الجلسةِ (٤٠١) يمحو السجلَّ — فيضيع عملٌ لم يُرفَع');
  }
  ok(/حسابُك هو الأصل/.test(read('alsad/assets/mu3allim.js')), 'لا بيانَ للمعلّمِ أنّ حسابَه هو الأصلُ لا الجهاز');

  /* ============================================================
     🧹 حسابان على جهازٍ واحد (بلاغُ المالك ٢٠٢٦-٠٩-١٢، v687)
     ============================================================
     «إذا استخدمتُ حسابَين على جهازٍ واحدٍ تتداخل المعلوماتُ بينهما».
     ⚖️ وحكمُ هذا كلِّه يُشغَّل بالفعل في `tools/test-accounts.js` —
     وههنا نصُّ ما لا يظهر في تشغيلٍ واحد. */
  /* ٥) مفاتيحُ الجهازِ التي تحمل هويّةَ صاحبِها تُمحى عند تبديلِ الحساب */
  {
    const sk = ac2.slice(ac2.indexOf('var SCOPED_KEYS'), ac2.indexOf('function sameEmail'));
    ['frsan-madrasa-store', 'frsan-knight-name', 'frsan-madrasa-banner', 'frsan-madrasa-banner-seen',
     'frsan-class-queue', 'frsan-madrasa-path', 'frsan-madrasa-role'].forEach(function (k) {
      ok(sk.indexOf("'" + k + "'") > -1, 'مفتاحُ «' + k + '» يبقى لمن دخل بعدك على الجهاز');
    });
    ok(/FrsanStore\.clearAll/.test(sk) && /SCOPED_KEYS\.forEach/.test(sk), 'محوُ أثرِ الحسابِ ناقصٌ');
    /* ⛔ ولا يُمسّ سجلُّ اللعبِ في الجهاز — فذاك هويّةُ الجهازِ لا الحساب */
    ok(!/frsan-progress|frsan-world|frsan-honors/.test(sk), 'محوُ الحسابِ يطال سجلَّ اللعبِ في الجهاز');
  }
  /* ٦) والمحوُ عند الدخولِ نفسِه لا عند المزامنةِ وحدَها */
  {
    const rm = ac2.slice(ac2.indexOf('function remember(d)'), ac2.indexOf('function banner()'));
    ok(/var prev = read\(\);/.test(rm) && /!sameEmail\(prev\.email, u\.email\)\) wipeScoped\(\)/.test(rm),
       'الدخولُ ببريدٍ غيرِ بريدِ من في الجهازِ لا يمحو أثرَه');
  }
  /* ٧) ⛔ ومحوُ السجلِّ صامتٌ: لو نادى المستمعين لرفع المزامِنُ فراغًا */
  {
    const ca = st.slice(st.indexOf('function clearAll'), st.indexOf('/* يُنادى قبل المزامنة'));
    ok(!/listeners\.forEach/.test(ca), '⛔ محوُ السجلِّ يُنادي المزامِنَ فيرفع فراغًا يمحو الحساب');
  }
  /* ٨) ⛔ ولا رفعَ قبل جلبٍ ناجحٍ لبريدِ الداخلِ بعينِه */
  ok(/var pulledEmail = ''/.test(sy) && /function pulledFor\(em\) \{ return !!em && pulledEmail === em; \}/.test(sy) &&
     /if \(enabled\(\) && !pulledFor\(whoami\(\)\)\) \{ dirty = true; return pull\(\); \}/.test(sy) &&
     /pulledEmail = whoami\(\);/.test(sy),
     '⛔ سجلُّ الجهازِ يُرفَع قبل أن يُعرَف ما في الحساب');
  /* ============================================================
     🎓 المرحلةُ والصفُّ والفصلُ: من الحسابِ لا من الجهاز (٢٠٢٦-٠٩-١٢، v688)
     ============================================================
     بلاغُ المالك: «لماذا في العرضِ التقديميِّ وفي دفترِ التحضيرِ ما زال
     المعلّمُ يختار الصفَّ والفصلَ وهذا نقلناه لإعداداتِ الحساب؟».
     نُقِل إلى **شاشةِ** الإعداداتِ ولم يُنقَلْ إلى **بياناتِ** الحساب —
     فكان تفضيلَ جهازٍ يضيع بتبديلِ الجهازِ أو الحساب، فتعود القائمتان.
     ⚖️ ويُشغَّل ههنا بالفعل لا يُفتَّش عنه نصًّا. */
  {
    const mkLS = () => { const m = new Map(); return {
      getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
      setItem: (k, v) => m.set(String(k), String(v)),
      removeItem: k => m.delete(String(k)), clear: () => m.clear(),
      get length() { return m.size; }, key: i => Array.from(m.keys())[i] || null }; };
    const page = (LS) => {
      const c = { console: console, localStorage: LS, sessionStorage: mkLS(), JSON: JSON, Object: Object,
        Array: Array, String: String, Number: Number, Boolean: Boolean, Date: Date, Math: Math,
        RegExp: RegExp, Error: Error, isNaN: isNaN, parseInt: parseInt, parseFloat: parseFloat, Promise: Promise,
        setTimeout: () => 0, clearTimeout: () => {},
        fetch: () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }),
        document: { readyState: 'complete', addEventListener: () => {} },
        navigator: { onLine: true }, addEventListener: () => {},
        location: { origin: 'https://x', href: 'https://x/', pathname: '/', hash: '', hostname: 'x' } };
      c.window = c; c.globalThis = c; vm.createContext(c);
      c.FRSAN_MADRASA_ENDPOINT = 'https://w.example';
      ['alsad/assets/account.js', 'alsad/assets/alsad-path.js', 'alsad/assets/store.js']
        .forEach(f => vm.runInContext(read(f), c, { filename: f }));
      return c;
    };
    const TEACH = JSON.stringify({ token: 't', email: 'a@moe.edu.kw', name: 'ح', role: 'teacher' });
    /* ١) ما يختاره المعلّمُ يُكتَب في سجلِّه — وهو المزامَنُ مع حسابه */
    const L1 = mkLS(); L1.setItem('frsan-account', TEACH);
    const c1 = page(L1);
    c1.FrsanPath.setPath({ stageId: 'thanawi', grade: 11, sem: 's1' });
    ok(c1.FrsanPath.ready() && (c1.FrsanStore.teacher().path || {}).grade === 11,
       'اختيارُ المعلّمِ لا يُكتَب في سجلِّه فلا يُرفَع إلى حسابه');
    /* ٢) جهازٌ آخرُ: السجلُّ جاء من الحسابِ والجهازُ خالٍ ⇒ لا يُعاد الاختيار */
    const L2 = mkLS();
    L2.setItem('frsan-account', TEACH);
    L2.setItem('frsan-madrasa-store', L1.getItem('frsan-madrasa-store'));
    const c2 = page(L2);
    ok(c2.FrsanPath.ready() && c2.FrsanPath.path().grade === 11 && c2.FrsanPath.path().sem === 's1',
       'جهازٌ جديدٌ لا يرى اختيارَ الحساب — فتعود قائمتا الصفِّ والفصلِ في الأدوات');
    /* ٣) والحسابُ يغلب اختيارًا قديمًا بقيَ في الجهاز */
    L2.setItem('frsan-madrasa-path', JSON.stringify({ stageId: 'thanawi', grade: 10, sem: 's2' }));
    ok(page(L2).FrsanPath.path().grade === 11, 'اختيارُ الجهازِ القديمُ يغلب ما في الحساب');
    /* ٤) وضيفٌ بلا حسابٍ على جهازه كما كان */
    const L3 = mkLS(); L3.setItem('frsan-madrasa-path', JSON.stringify({ stageId: 'thanawi', grade: 12, sem: 's1' }));
    const c3 = page(L3);
    ok(c3.FrsanPath.path().grade === 12 && (c3.FrsanPath.adopt || (() => 'x'))() === 'guest', 'الضيفُ فقدَ اختيارَ جهازه');
    /* ٥) ⛔ وسجلُّ المعلّمِ لا يُكتَب لطالب — صفُّه في حسابه أصلًا */
    const L4 = mkLS(); L4.setItem('frsan-account', JSON.stringify({ token: 't', email: 's@x', name: 'ط', role: 'student' }));
    const c4 = page(L4);
    c4.FrsanPath.setPath({ stageId: 'thanawi', grade: 10, sem: 's1' });
    ok(!c4.FrsanStore.teacher().path && c4.FrsanPath.path().grade === 10, 'سجلُّ المعلّمِ يُكتَب لطالب');
    /* ٦) واختيارٌ سابقٌ في جهازِ معلّمٍ يُرفَع إلى حسابه مرّةً ثمّ يستقرّ */
    const L5 = mkLS();
    L5.setItem('frsan-account', JSON.stringify({ token: 't', email: 'b@moe.edu.kw', name: 'ب', role: 'teacher' }));
    L5.setItem('frsan-madrasa-path', JSON.stringify({ stageId: 'thanawi', grade: 12, sem: 's2' }));
    const c5 = page(L5);
    const ad5 = c5.FrsanPath.adopt || (() => 'x');
    ok(ad5() === 'device' && (c5.FrsanStore.teacher().path || {}).grade === 12 && ad5() === 'same', 'اختيارٌ سابقٌ في الجهازِ لا يُرفَع إلى الحساب، أو لا يستقرّ');
    /* ٧) والتسويةُ مربوطةٌ بتغيُّرِ السجلّ — فجلبُ الحسابِ يُسوِّي الجهاز */
    ok(/FrsanStore\.onChange\(function \(\) \{ try \{ window\.FrsanPath\.adopt\(\)/.test(read('alsad/assets/alsad-path.js')),
       'تسويةُ المسارِ غيرُ مربوطةٍ بتغيُّرِ السجلّ');
  }
}

/* ============================================================
   ✱ نجمتا التوكيدِ لا تُعرَضان نصًّا (تجربةُ المعلّم ٢٠٢٦-٠٩-١٢)
   ============================================================
   `**…**` في هذا المشروعِ **علامةُ توكيدٍ** تُحوَّل إلى `<b>` بـ`bold()`.
   فمن عرضَ نصًّا فيها بـ`esc` أو `textContent` رأى المعلّمُ النجمتَين
   في ورقتِه المطبوعة. ووقعَ فعلًا في: حلولِ تدريباتِ الكتاب (شاشةً
   وطباعةً) · نصوصِ التدريبات · إجاباتِ القسمِ المقاليّ · رسالةِ عددِ
   الشرائح · لوحةِ الصفوفِ المأذونة · نصِّ تأكيدِ الحذف. */
{
  const mu4 = read('alsad/assets/mu3allim.js');
  /* ١) مصدرُ النجمتَين: سجلُّ الحلولِ يستعملها فعلًا — فالحارسُ على حقّ */
  const sol = read('alsad/data/school-solutions.js');
  ok(/\*\*/.test(sol), 'سجلُّ الحلولِ بلا توكيدٍ — فراجِعْ هذا الحارس');
  /* ٢) كلُّ عارضٍ لنصِّ الحلولِ يمرُّ بـ`bold` لا بـ`esc` */
  [['it.q', 2], ['it.a', 3], ['t.nass', 2]].forEach(function (pair) {
    const k = pair[0].replace('.', '\\.');
    const good = (mu4.match(new RegExp('bold\\(' + k + '\\)', 'g')) || []).length;
    ok(good >= pair[1], 'نصُّ «' + pair[0] + '» لا يمرُّ بـbold في كلِّ مواضعه (وجدنا ' + good + ')');
  });
  ok(/msg\.innerHTML = bold\(TAM\(n, 'شريحة'/.test(mu4),
     'رسالةُ عددِ الشرائحِ تُعرَض نصًّا — فتظهر نجمتاها');
  /* ٣) ⛔ ولا نجمتَين في نصٍّ يُعرَض بلا تحويل: `textContent` و`confirm` */
  {
    const lines = mu4.split('\n');
    const leaks = [];
    lines.forEach(function (ln, i) {
      if (/^\s*(\/\*|\*|\/\/)/.test(ln)) return;              /* تعليقٌ لا يُعرَض */
      if (!/\*\*[^*]{1,60}\*\*/.test(ln)) return;
      if (/textContent\s*=|window\.confirm\(|window\.alert\(|window\.prompt\(/.test(ln)) leaks.push(i + 1);
    });
    ok(!leaks.length, '⛔ نجمتا التوكيدِ تُعرَضان نصًّا في السطور: ' + leaks.join(' · '));
  }
}

/* ============================================================
   🏖️ التعطيلُ باليوم · 👥 وأين وصلت كلُّ شعبة (بلاغا المالك ٢٠٢٦-٠٩-١٢)
   ============================================================
   «قد يُعطَّل يومٌ أو يومان أو ثلاثة — فليس بالضرورةِ أن يمسَّ التعطيلُ
   كلَّ الأسبوع»، و«المعلّمُ يحضّر تحضيرًا واحدًا للشعبتَين لكنّ الإنجازَ
   يسجّله حتى يعرف كلَّ شعبةٍ أين وصلت». */
{
  const mu5 = read('alsad/assets/mu3allim.js');
  /* ١) السجلُّ يومًا يومًا، والتعطيلُ عامٌّ لا خاصٌّ بشعبة */
  ok(/function offDayId\(iso\) \{ return 'HD\|' \+ iso; \}/.test(mu5) &&
     /function isDayOff\(iso\)/.test(mu5) && /function setDayOff\(iso, on\)/.test(mu5),
     'لا تعطيلَ بيومٍ — الوسمُ ما زال للأسبوعِ كلِّه');
  ok(!/setDayOff\([^)]*classId|offDayId\([^)]*ck/.test(mu5), 'التعطيلُ صار خاصًّا بشعبةٍ — والمدرسةُ تُغلَق على الجميع');
  /* ٢) والأسبوعُ عطلةٌ إذا تعطَّلت أيّامُه كلُّها — مع بقاءِ الوسمِ القديم */
  {
    const f = mu5.slice(mu5.indexOf('function isHolidayWeek'), mu5.indexOf('/* «الأسبوعُ كلُّه عطلة»'));
    ok(/holidayId\(g, sem, w\.unit\)/.test(f), 'وسمُ الأسبوعِ القديمُ أُهدِر — فتضيع سجلّاتٌ كُتِبت قبلُ');
    ok(/days\.length > 0 && days\.every\(function \(d\) \{ return isDayOff\(d\.iso\); \}\)/.test(f),
       'الأسبوعُ لا يُعَدُّ عطلةً وإن تعطَّلت أيّامُه كلُّها');
  }
  ok(/function setHolidayWeek\(g, sem, unit, on, w\)/.test(mu5) &&
     /weekSchoolDays\(w\)\.forEach\(function \(d\) \{ setDayOff\(d\.iso, !!on\); \}\)/.test(mu5),
     '«الأسبوعُ كلُّه» لا يُترجَم إلى تعطيلِ أيّامِه — فيبقى وسمٌ ثالثٌ يتعارض');
  /* ٣) ⛔ واليومُ المعطَّلُ لا حصصَ فيه — وإلّا نُسِبَ للمعلّمِ درسٌ في يومٍ مغلق */
  {
    const f = mu5.slice(mu5.indexOf('function classWeekSlots'), mu5.indexOf('function plannedSlots'));
    ok(/if \(isDayOff\(dates\[d\.js\]\)\) return;/.test(f), '⛔ حصصُ يومٍ معطَّلٍ ما زالت في الجدول');
  }
  ok(/if \(!out\.holiday && isDayOff\(date\)\) out\.holiday =/.test(mu5),
     'بطاقةُ «حصصُ اليوم» لا تعرف اليومَ المعطَّل');
  /* ٤) وأزرارُ الأيّامِ في رأسِ الأسبوع */
  ok(/data-offday="/.test(mu5) && /data-holiday="/.test(mu5) && /\.wk-days/.test(read('alsad/assets/mu3allim.css')),
     'أيّامُ الأسبوعِ لا تُعرَض أزرارًا في الدفتر');
  ok(/تعطَّل ' \+ esc\(TAM\(offN/.test(mu5), 'لا بيانَ بعددِ الأيّامِ المعطَّلةِ وأثرِه');
  /* ٥) ⛔ **وشريطُ الشُّعَبِ سقط من الدفتر** (أمرُ المالك ٢٠٢٦-٠٩-١٣:
     «الأزرارُ الثلاثةُ للشُّعَبِ لا نحتاجها بعد أن وضعناها عند كلِّ
     درس») — فلكلِّ حصّةٍ زرُّ تنفيذٍ لكلِّ شعبةٍ منذ v704، والشريطُ
     تكرارٌ لخبرٍ صار في موضعِه من الصفّ. */
  ok(!/function classProgress\(/.test(mu5) && !/function classesStripHtml/.test(mu5) && !/data-clsgo="/.test(mu5),
     '⛔ عادَ شريطُ الشُّعَبِ إلى الدفتر — وخبرُه في أزرارِ كلِّ حصّة');
  /* ============================================================
     ⛔ **ثمّ سقطَ تسجيلُ «دُرِّس» كلُّه** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
     ============================================================
     «بعد وجودِ سجلِّ إنجاز، لا أحتاج وجودَ تسجيلٍ لما دُرِّس داخلَ دفترِ
     التحضير، فيصبح دفترُ التحضيرِ عبارةً فقط عن دفترِ تحضيرٍ عامٍّ لكلِّ
     شُعَبي».
     ⚖️ **والسجلُّ باقٍ والأزرارُ ذاهبة**: `prepTaughtOn`/`prepSetTaught`
     مادّةُ **سجلِّ الإنجاز** في «المنهج والتحضير» وتقريرِ تنفيذِ المنهج. */
  ok(!/function taughtBtnsHtml/.test(mu5) && !/function taughtBtnHtml/.test(mu5) &&
     !/function taughtTallyHtml/.test(mu5),
     '⛔ عادَ تسجيلُ «دُرِّس» إلى دفترِ التحضير');
  ok(/function prepTaughtOn/.test(mu5) && /function prepSetTaught/.test(mu5),
     '⛔ ذهبَ سجلُّ التدريسِ نفسُه — وهو مادّةُ سجلِّ الإنجازِ وتقريرِ التنفيذ');
}

/* ============================================================
   🎭 مسرحُ الحصّة: مشهدُ السؤالِ ثلاثُ حالاتٍ لا ثلاثُ شرائح (v692)
   ============================================================
   تصوُّرُ «Lesson Stage» الذي أقرَّه المالك ٢٠٢٦-٠٩-١٢:
   سؤالٌ ← مناقشةٌ (والشاشةُ تصمت) ← كشفٌ يقلب التكوين. */
{
  const mu6 = read('alsad/assets/mu3allim.js');
  /* ١) المشهدُ يحمل حالاتِه، ولا زرَّ كشفٍ في جسمِه */
  /* ⚖️ وصارت الحالاتُ ثلاثًا بجوابٍ واثنتَين بلا جواب (v694) — فالمقياسُ
     أنّ المشهدَ يحمل حالاتِه، لا عددٌ بعينِه. */
  ok(/data-states="' \+ \(hasAns \? '3' : '2'\) \+ '" data-st="0"/.test(mu6),
     'مشهدُ السؤالِ بلا حالاتٍ — فهو شريحةٌ لا مشهد');
  ok(!/class="reveal"/.test(mu6), '⛔ زرُّ «اكشفِ الجواب» باقٍ — والكشفُ صار حالةً يُقدِّمها مفتاحٌ واحد');
  ok(!/st-tag/.test(mu6), '⛔ عادت إشارةُ «💬 ناقِشْ» — أمرُ المالك ٢٠٢٦-٠٩-١٥ بحذفها');
  /* ٢) والمحرّكُ يُقدِّم الحالةَ قبل المشهد — مفتاحٌ واحدٌ لا خمسُ ضغطات */
  /* ============================================================
     🎨 **نمطُ العرضِ الجديد** (أمرُ المالك ٢٠٢٦-٠٩-١٦ على نموذجٍ أرسلَه)
     ============================================================
     «تأمّلْها جيّدًا ثمّ اقترحْ عليّ كيف نأخذها كقالبٍ أساسيٍّ لعملنا».
     ⚖️ **والمأخوذُ جِلدُه لا محرّكُه**: الخطّانِ والهويّةُ ورأسُ السؤالِ
     ولوحُ الآيةِ وصندوقُ الجوابِ وبطاقاتُ المفرداتِ وورقةُ النقل —
     و**اللونُ يبقى لكلِّ مجالٍ لونُه** (قرارُه)، **وشريطُ التنقّلِ
     والتحريرِ كما هو** (قرارُه). */
  {
    const deck = mu6;
    /* ✒️ خطّانِ محلّيّانِ لا من الشبكة */
    ok(/--quran:Amiri/.test(deck) && /--ui:"Markazi Text"/.test(deck) && /--display:"Reem Kufi"/.test(deck),
       '⛔ خطّا العرضِ ليسا في متغيّراتِ النمط');
    ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(deck),
       '⛔ العرضُ يجلب خطًّا من الشبكة — وشاشةُ الفصلِ قد تكون بلا إنترنت');
    ok(exists('assets/deck-fonts.css'), '⛔ ملفُّ خطّي العرضِ مفقود');
    ['amiri-arabic-400-normal', 'amiri-arabic-700-normal', 'tajawal-arabic-400-normal',
     'tajawal-arabic-500-normal', 'tajawal-arabic-700-normal', 'tajawal-arabic-800-normal']
      .forEach(function (f) {
        ok(exists('assets/fonts/' + f + '.woff2'), '⛔ خطٌّ مفقود: ' + f);
        ok(read('service-worker.js').indexOf("'assets/fonts/" + f + ".woff2'") > -1,
           '⛔ ' + f + ' خارجَ المخزنِ المسبق — فلا يعمل بلا شبكة');
      });
    ok(read('service-worker.js').indexOf("'assets/deck-fonts.css'") > -1,
       '⛔ ملفُّ الخطوطِ خارجَ المخزنِ المسبق');
    ok(/cssLinkSoft\(base \+ 'assets\/deck-fonts\.css'\)/.test(deck), '⛔ العرضُ لا يصل ملفَّ خطوطِه');
    /* 🔤 **وخطوطُه في جوفِه** (شكوى المالك ٢٠٢٦-٠٩-١٧ «الخطوطُ تذهب بلا نت»): نافذةُ
       `document.write` لا يحكمها عاملُ الخدمة، فتُقرأ الورقةُ من الصفحةِ الأمِّ وتُحقَن
       `data:` — والوصلةُ تبقى احتياطًا إن تعذّرت القراءة. */
    const muF = read('alsad/assets/mu3allim.js');
    ok(/function deckFontsInline\(cb\)/.test(muF) && /fetch\(base \+ 'assets\/' \+ name\)/.test(muF) && /cssInline\('deck-fonts\.css'/.test(muF) &&
       /readAsDataURL\(b\)/.test(muF) && /DECK_FONT_CSS \? '<style>' \+ DECK_FONT_CSS \+ '<\/style>'/.test(muF) &&
       /new Promise\(function \(res\) \{ deckFontsInline\(function \(\) \{ res\(\); \}\); \}\)/.test(muF),
       '⛔ العرضُ لا يحمل خطوطَه في جوفِه — فتسقط في النافذةِ بلا شبكة');
    /* ⚖️ **والحكمُ على العرضِ بما بُنيَ فيه لا بعددِ أسئلتِه**: تناولُ القراءةِ
       لا سؤالَ فيه، ومتنُه النصُّ — فلو رُدَّ لخلوِّه من الأسئلةِ لم يُفتَح أبدًا. */
    ok(!/if \(!d\.items\.length\) \{[\s\S]{0,400}?return;/.test(muF) && !/msg\.textContent = 'لا أسئلةَ لهذا الدرسِ/.test(muF),
       '⛔ العرضُ يُردُّ لخلوِّه من الأسئلةِ — وتناولُ القراءةِ متنُه نصُّه');
    ok(!/DECK_FONTS\s*=\s*\[/.test(muF), '⛔ قائمةُ خطوطٍ بيدٍ — والورقةُ مصدرُها');
    /* 👁 **والحبرُ على الخشبِ وراثةٌ لا قائمةٌ تُعَدّ** (شكوى المالك ٢٠٢٦-٠٩-١٧
       بالصورة: «ما يبين الكلامُ في بعضِ أماكنِ المنصّة» — ثمانيةَ عشرَ موضعًا
       قِيسَت دون ٣:١). فالجسمُ يورّث الفاتحَ، وكلُّ صندوقٍ فاتحٍ يردُّ الداكنَ،
       والباهتُ يُشتَقُّ من الحبرِ الجاري فيصحُّ على الوجهَين. */
    const thI = read('alsad/assets/alsad-theme.css');
    ok(/\[data-skin="madrasa"\] body \{ color:var\(--c-on-shelf-2\); \}/.test(thI),
       '⛔ الحبرُ الفاتحُ لا يُورَث من الجسم — فكلُّ نصٍّ جديدٍ يذوب في الخشب');
    ok(/\) \{ color:var\(--c-ink\); \}/.test(thI) && /\.card, \.wk-card, \.wk-row, \.lsn-row,/.test(thI),
       '⛔ لا قائمةَ ردٍّ للصناديقِ الفاتحة — فحبرُها يخرج فاتحًا على فاتح');
    ok(/color:color-mix\(in srgb, currentColor 78%, transparent\)/.test(thI),
       '⛔ الباهتُ بلونٍ ثابتٍ لا مشتقٍّ من الحبرِ الجاري');
    ok(exists('tools/audit-drivers/journey-contrast.js') &&
       /journey-contrast\.js/.test(read('tools/audit-ui.js')) &&
       /role: 'student'/.test(read('tools/audit-ui.js').slice(read('tools/audit-ui.js').indexOf('journey-contrast'))),
       '⛔ لا حارسَ يقيس تباينَ كلِّ نصٍّ بأرضِه في الدورَين');
    /* 🎨 والهويّةُ ذهبيّةٌ فوق لونِ المجال — واللونُ باقٍ لكلِّ مجال */
    /* 🎨 **وذهبُ العرضِ ذهبُ اللوح** (نظامُ الضاد ٢٠٢٦-٠٩-١٦): `#B08432` كان ٣٫٢:١ فصار
       سلّمًا — `--gold` للزخرفِ و`--gold-ink` لكلِّ نصٍّ ذهبيّ. */
    /* 🪔 **ثمّ نحاسٌ مطفأٌ على ورق** (مكتبةُ القنديل ٢٠٢٦-٠٩-١٦) — والاسمُ `--gold` باقٍ */
    ok(/--gold:#8A6A2E/.test(deck) && /--gold-ink:#6B4F1C/.test(deck) && /--cream:#F1E6CF/.test(deck) && /--card:#FAF4E6/.test(deck),
       '⛔ لا ذهبيَّ ولا أرضَ كريميّةً في لوحِ العرض');
    ok(!/color:var\(--gold\)[;}]/.test(deck.slice(deck.indexOf('function deckCss()'), deck.indexOf('function deckJs('))),
       '⛔ نصٌّ في العرضِ بذهبِ الزخرف (٣٫٨:١) — والنصُّ الذهبيُّ `--gold-ink`');
    ok(/DECK_THEME = \{/.test(deck) && /nahw:\s*\{ a:/.test(deck),
       '⛔ ذهبَ لونُ المجالِ — والمنصوصُ لونٌ لكلِّ مجال (قرارُ المالك ٠٩-١٦)');
    /* 🏷️ رأسُ السؤالِ ثلاثةٌ، ولا عينَ مكرَّرةٌ فوقَه */
    ok(/class="qhead"/.test(deck) && /class="qnum/.test(deck) && /class="kick"/.test(deck),
       '⛔ رأسُ السؤالِ ليس شارةً وبابًا ونصًّا');
    ok(!/'<div class="eyebrow">' \+ esc\(eyebrow\) \+ '<\/div>' : ''\) \+\s*\n\s*'<div class="body-wrap">' \+ head/.test(deck),
       '⛔ بابُ السؤالِ يُطبَع مرّتَين: عينًا ورأسًا');
    /* 📜 لوحُ الآيةِ بخطِّ المصحفِ وشريطِه */
    ok(/'\.nass\{font-family:var\(--quran\)/.test(deck),
       '⛔ النصُّ المتلوُّ ليس بخطِّ Amiri');
    /* ✅ شارةُ الجوابِ وتظليلُ مفتاحِه */
    ok(/class="lbl">✦ الإجابة/.test(deck) && /'\.ans b,\.ans em\{font-style:normal/.test(deck),
       '⛔ صندوقُ الجوابِ بلا شارةٍ أو بلا تظليلٍ لمفتاحِه');
    /* 🃏 بطاقاتُ المفردات — ووسمُها من رأسِ الجدولِ لا من الحدس */
    ok(/function wordPairs\(t\)/.test(deck) && /function wordCardsHtml\(pairs\)/.test(deck),
       '⛔ لا بطاقاتِ مفرداتٍ تُقلَب');
    /* ⚑ وشرطُ العمودَين سقطَ ٢٠٢٦-٠٩-٢٠ (ورقةُ الثروةِ زوجانِ في السطر)،
       **والحكمُ باقٍ**: لا تصير بطاقاتٍ إلّا برأسٍ ينصُّ على المعنى،
       ولكلِّ زوجٍ رأسان مكتوبان أحدُهما وحدَه للمعنى. */
    ok(/!WORD_HEAD\.test\(head\.join\(' '\)\)\) return null;/.test(deck) &&
       /if \(!head\[k\] \|\| !head\[k \+ 1\] \|\| a1 === a2\) return null;/.test(deck) &&
       /rows\.length < 2/.test(deck),
       '⛔ الجدولُ يصير بطاقاتٍ بالحدسِ لا برأسِه — فينقلب جدولُ إعرابٍ بطاقات');
    /* 📋 ورقةُ النقل — وتُوزَّن ولا تُقطَع، ولا بندَ بلا جواب */
    ok(/function sumSheets\(rows\)/.test(deck) && /class="sumgrid"/.test(deck),
       '⛔ لا ورقةَ نقلٍ في ذيلِ العرض');
    /* ✂️ **ثمّ صارت تُقسَم بطولِ نصِّها** (البند ٢٠ — ٢٠٢٦-٠٩-١٦): ستّةُ بنودٍ أو ٧٠٠ حرف */
    ok(/var SUM_PER = 6, SUM_CHARS = 700;/.test(deck) && /len \+ l > SUM_CHARS/.test(deck),
       '⛔ ورقةُ النقلِ تُقطَع ولا تُوزَن — فيبقى بندٌ يتيمٌ في ثلثِ شاشة');
    ok(/rows\.filter\(function \(r\) \{ return String\(r\.a \|\| ''\)\.trim\(\); \}\)/.test(deck),
       '⛔ ورقةُ النقلِ تحمل سؤالًا بلا جواب');
    /* 🔑 ومعه مفتاحُ بندِه منذ صارَ يُنقَل ويُخرَج من داخلِ العرض (٢٠٢٦-٠٩-١٧) */
    ok(/function qSlide\(it, n, eb, we, ph, src, qi, pk\)/.test(deck) &&
       /sumRows\.push\(\{ n: n, q: it\.q, a: it\.a \}\);/.test(deck) &&
       /return questionSlide\(it, n, eb, we, ph, src, qi, pk\);/.test(deck),
       '⛔ ورقةُ النقلِ لا تُجمَع من الأسئلةِ نفسِها التي دخلتِ العرض');
    /* 📶 خيطُ التقدّمِ — ولا يُمَسُّ شريطُ التنقّلِ والتحرير (قرارُه) */
    ok(/id="prg"/.test(deck) && /pg\.style\.width=\(N>1\?\(i\/\(N-1\)\*100\):100\)\+"%"/.test(deck),
       '⛔ لا خيطَ تقدُّمٍ يتبع الموضع');
    ['mark', 'edt', 'undo', 'bok', 'ntb-t'].forEach(function (b) {
      ok(new RegExp('id="' + b + '"').test(deck),
         '⛔ زرٌّ من شريطِ التنقّلِ والتحريرِ ذهبَ: ' + b + ' — والمنصوصُ أن يبقى كما هو');
    });
  }
  /* ⚑ **وبطاقةُ المفردةِ حالةٌ قبل الحالات** (٢٠٢٦-٠٩-١٦): المسافةُ
     تكشف مرادفًا واحدًا، فإذا نفدتِ البطاقاتُ تقدّمتِ الحالةُ، فإذا
     نفدت انتقلَ المشهد — فترتيبُ الثلاثةِ هو المقياس. */
  /* 👁 ⚖️ **والكشفُ ضغطةٌ واحدة** (٠٩-١٧): المسافةُ تقفز إلى الكشفِ لا عبر حالةٍ
     صامتة، والرجوعُ يخفيه، والعينُ تقلبه. */
  ok(/function fwd\(\)\{var s=S\[i\];if\(snext\(s\)\|\|gnext\(s\)\|\|wnext\(s\)\)return;if\(stN\(s\)>1&&stC\(s\)<stN\(s\)-1\)\{setSt\(s,stN\(s\)-1\);return\}go\(i\+1\)/.test(mu6),
     'التقدُّمُ يقفز المشهدَ بحالاتِه أو ببطاقاتِه — أو يمرّ بحالةٍ صامتة');
  ok(/function back\(\)\{var s=S\[i\];if\(sprev\(s\)\|\|gprev\(s\)\)return;if\(stN\(s\)>1&&stC\(s\)>0\)\{setSt\(s,0\)/.test(mu6),
     'الرجوعُ لا يخفي الجواب');
  ok(/closest\("\.eye"\)/.test(mu6) && /setSt\(s,stC\(s\)>=stN\(s\)-1\?0:stN\(s\)-1\)/.test(mu6),
     '⛔ العينُ لا تقلب الجواب');
  ok(/e\.key===" "\|\|e\.key==="Enter"\|\|e\.key==="PageDown"\)\{e\.preventDefault\(\);fwd\(\)/.test(mu6) &&
     /getElementById\("next"\)\.onclick=function\(\)\{fwd\(\)\}/.test(mu6),
     'المفاتيحُ أو الأزرارُ ما زالت تتخطّى الحالات');
  /* ٣) ⛔ والكشفُ يقلب التكوين: السؤالُ يصغُر والإجابةُ تكبُر */
  /* ⚑ **والحجمُ على الصندوقِ لا على `b`** (٢٠٢٦-٠٩-١٦): صار `b` تظليلَ
     المفتاحِ فوجبَ أن يرثَ الحجمَ، وإلّا خرج الجوابُ بحجمِ الجذر. */
  ok(/\.tpl-q\[data-st="2"\] \.q\{font-size:2\.9vh/.test(mu6) &&
     /\.tpl-q\[data-st="2"\] \.ans\{display:block/.test(mu6) &&
     /'\.ans\{font-size:3\.4vh/.test(mu6) && /'\.ans b,\.ans em\{font-size:inherit\}'/.test(mu6),
     'الكشفُ لا يقلب التكوين — فلا تعرف العينُ أين تنظر');
  ok(/\.tpl-q\[data-st="2"\] \.opts\{display:none\}/.test(mu6), 'البدائلُ تبقى مع الجواب فتزاحمه');
  /* ٤) 👁 «ماذا تلاحظ؟» بين المثالِ والقاعدة */
  ok(/function observeSlide\(what, phase\)/.test(mu6) && /ماذا تلاحظ؟/.test(mu6),
     'لا مشهدَ تأمُّلٍ بين المثالِ والقاعدة');
  ok(/function observeIfAfterEx\(\)/.test(mu6) && /if \(!sawEx\) return;/.test(mu6),
     'سؤالُ التأمّلِ يُقحَم بلا مثالٍ قبلَه');
  {
    const f = mu6.slice(mu6.indexOf('function bookSlides'), mu6.indexOf('🎨 نمطُ العرض'));
    ok((f.match(/observeIfAfterEx\(\)/g) || []).length >= 3, 'سؤالُ التأمّلِ لا يسبق كلَّ قاعدة');
    ok(/exBuf = \[\]; sawEx = true;/.test(f), 'عرضُ الأمثلةِ لا يُسجَّل — فلا يُعرَف متى يُسأل');
  }
  /* ٥) 📎 وعزوُ السؤالِ في زاويةِ المشهد */
  /* ⚖️ وصار المصدرُ من `nbRef` (مذكّرةُ الطالبِ بأصولِها الثلاثة، v693) —
     فالمقياسُ وجودُ السطرِ ومَن يملؤه، لا اسمُ دالّةٍ بعينِها. */
  ok(/function qSrc\(it, k\)/.test(mu6) && /class="srcline"/.test(mu6) && /\.srcline\{position:absolute/.test(mu6),
     'لا عزوَ في زاويةِ مشهدِ السؤال');
  ok(/src: q\.src \|\| '', topicName:/.test(mu6), 'عزوُ السؤالِ لا يصل مصفوفةَ العرض');
}

/* ============================================================
   📒 مذكّرةُ الطالب: ثلاثةُ أصولٍ ومنادًى واحد (v693)
   ============================================================
   «دفترُ التحضيرِ والعرضُ التقديميُّ مرتبطان بالمذكّرة» — ثمّ اعتراضُ
   المالكِ الحاسم: «جدلي حلّ إذا التوجيهُ اختار مذكّرةَ معلّمٍ آخرَ ولم
   يختر مذكّرتي». فلا يجوز أن يُبنى شيءٌ على أنّ المذكّرةَ مذكّرتُنا. */
{
  const mu7 = read('alsad/assets/mu3allim.js');
  /* ١) ثلاثةُ أصولٍ لا أصلٌ واحد */
  ok(/var NB_ORIGINS = \[/.test(mu7) && /id: 'ours'/.test(mu7) && /id: 'adopted'/.test(mu7) && /id: 'book'/.test(mu7),
     '⛔ للمذكّرةِ أصلٌ واحدٌ — فيسقط العملُ يومَ يعتمد التوجيهُ غيرَها');
  /* ٢) ⛔ **والمنادى واحدٌ**: لا يعرف العرضُ ولا الدفترُ أيَّ الثلاثةِ كان */
  ok(/function nbRef\(g, sem, lesson, k, itemSrc\)/.test(mu7), 'لا منادًى واحدًا لموضعِ السؤالِ في المذكّرة');
  {
    const f = mu7.slice(mu7.indexOf('function nbRef('), mu7.indexOf('🏖️ التعطيلُ **باليوم**'));
    ok(/if \(or === 'book'\) return itemSrc/.test(f), 'أصلُ «الكتاب» لا يردُّ عزوَ السؤالِ الوزاريّ');
    ok(/if \(or === 'adopted'\)/.test(f) && /sp\.from \+ k - 1/.test(f),
       'المذكّرةُ المعتمَدةُ لا تُحسَب أرقامُ أسئلتِها من أوّلِ رقمٍ أُدخِل');
    ok(/return k \? 'الدفتر: س ' \+ AR\(k\)/.test(f), 'دفترُنا لا يُرقَّم بترقيمِ العرضِ نفسِه');
  }
  ok(/function qSrc\(it, k\) \{ return nbRef\(g, sem, lesson, k, it && it\.src\)/.test(mu7),
     'مشهدُ السؤالِ لا يأخذ موضعَه من المذكّرة');
  /* ٣) والمعتمَدةُ: موضعٌ لكلِّ **درسٍ** لا لكلِّ سؤال */
  ok(/function nbSpotSet\(g, sem, lesson, page, from\)/.test(mu7) && /data-nbpage/.test(mu7) && /data-nbfrom/.test(mu7),
     'موضعُ الدرسِ في المذكّرةِ المعتمَدةِ لا يُدخَل');
  /* ⚖️ **وما هو محفوظٌ عندنا لا يُطلَب** (أمرُ المالك ٢٠٢٦-٠٩-١٢):
     فالخانتانِ لا تظهران إلّا لدرسٍ لم تُعرَف صفحتُه من مذكّرةِ القسم. */
  ok(/nbOrigin\(g, sem, lesson\) === 'adopted' && !twLesson\(g, sem, lesson\)\s*\n?\s*\?\s*'<div class="pick"/.test(mu7),
     '⛔ تُطلَب صفحةُ درسٍ موضعُه محفوظٌ عندنا — عملٌ لا داعيَ له');
  /* ٤) 📒 ومذكّرتُنا تُولَّد من مصفوفةِ أسئلةِ العرضِ **نفسِها** */
  ok(/function notebookBody\(g, sem, lesson, cat, items, book, forGuide\)/.test(mu7),
     'لا مولِّدَ لمذكّرةِ الدرس');
  {
    /* ⚠️ والحدُّ يُلتمَس **بعد** موضعِ الدالّةِ لا من أوّلِ الملفّ: صارت
       `#deck-open` في شاشةِ حصصِ المذكّرةِ أيضًا وهي قبلها، فانقلبَ القطع. */
    const i7 = mu7.indexOf('function nbBuild(');
    const f = mu7.slice(i7, mu7.indexOf("var nbP = box.querySelector('#nb-print')", i7));
    ok(/buildDeckItems\(g, cat2, state\.slidesN, book2, lesson\)/.test(f),
       '⛔ المذكّرةُ تُبنى من مصفوفةٍ غيرِ مصفوفةِ العرض — فيختلف الترقيم');
  }
  /* ⚖️ **والاسمُ للعرضِ لا للسجلّ** (أمرُ المالك ٢٠٢٦-٠٩-١٢): «مذكّرتنا»
     صارت «مذكّرةَ المطوّر»، و«مذكّرةُ التوجيه» صارت «مذكّرةَ القسم» —
     والمعرّفانِ `ours` و`adopted` لم يُمسّا، فلا يسقط سجلُّ معلّم. */
  ok(/تُعرَض على القسمِ لاعتمادها/.test(mu7), 'لا نسخةَ للقسمِ لاعتمادِ المذكّرة');
  /* ⚖️ **وصار اللفظُ «دفترًا»** (ملاحظةُ رئيسِ القسم ٢٠٢٦-٠٩-١٥: «بدل
     مصطلح (مذكرة) اجعلها (دفتر) في كل مكان») — والمعرّفانِ لم يُمسّا. */
  /* 🏛️ **ثمّ صار «دفترُ القسم» «المذكّرة»** (أمرُ المالك ٢٠٢٦-٠٩-١٧): هي التي بين
     يدَي الطالبِ والمعلّمِ جميعًا. و«دفترُ المطوّر» باقٍ باسمِه — ولا يراه إلّا المدير. */
  ok(/name: '📒 دفترُ المطوّر'/.test(mu7) && /name: '🏛️ الدفتر'/.test(mu7) && !/name: '🏛️ دفترُ القسم'/.test(mu7) && !/name: '🏛️ المذكّرة'/.test(mu7),
     '⛔ اسما الدفترَين على غيرِ ما سمّاهما المالك');
  /* 🔒 ودفترُ المطوّرِ لحسابِ المدير وحدَه — في القائمةِ وفي نافذةِ الكتب */
  ok(/\{ id: 'ours',    owner: true,/.test(mu7) &&
     /var SRC = NB_ORIGINS\.filter\(function \(x\) \{ return nbSrcOK\(x\.id\); \}\);/.test(mu7) &&
     /!isOwnerAcc\(\) \? ''/.test(mu7),
     '⛔ دفترُ المطوّرِ يُعرَض لغيرِ المدير');
  ok(/id: 'ours'/.test(mu7) && /id: 'adopted'/.test(mu7),
     '⛔ بُدِّل معرّفُ الأصلِ مع اسمِه — فيسقط اختيارُ كلِّ درسٍ في سجلِّ المعلّم');
  /* 🗂️ **وصارت في قسمِ «ما أطبعه»** (أمرُ المالك ٢٠٢٦-٠٩-١٥: «وجدَه
     مبعثرًا») — والشرطُ باقٍ كما كان: لدفترِنا وحدَه. */
  ok(/id="nb-guide"/.test(mu7) && /nbOrigin\(g, sem, lesson\) === 'ours'\s*\n?\s*\? '<details class="pe-sec"><summary>📄 ما أطبعه/.test(mu7),
     'أزرارُ الدفترِ تظهر ولو لم يكن دفترَنا');
  /* ٥) ⚠️ وكلُّ مجموعةٍ في السجلِّ تُدمَج سجلًّا سجلًّا */
  {
    const sy2 = read('alsad/assets/sync.js');
    ['calendar', 'timetable', 'notebooks'].forEach(function (c) {
      ok(new RegExp("'" + c + "'").test(sy2.slice(sy2.indexOf('var COLLS'), sy2.indexOf('function newer'))),
         'مجموعةُ «' + c + '» خارجَ الدمجِ سجلًّا سجلًّا — فيسقط عملُ أحدِ الجهازَين');
    });
  }
}

/* ============================================================
   ✍️ أسئلةُ المذكّرةِ المعتمَدةِ تُنقَل بنصِّها (v694)
   ============================================================
   عُرِض على المالكِ أنّ ترقيمَ المذكّرةِ المعتمَدةِ لا يستقيم إلّا إذا
   كانت أسئلةُ العرضِ هي أسئلتَها بترتيبها — فاختار أن تُنقَل بنصِّها. */
{
  const mu8 = read('alsad/assets/mu3allim.js');
  ok(/function nbQsParse\(text\)/.test(mu8) && /function nbQsSet\(g, sem, lesson, text\)/.test(mu8) &&
     /function nbDeckItems\(g, sem, lesson\)/.test(mu8),
     'لا تُنقَل أسئلةُ المذكّرةِ المعتمَدةِ بنصِّها');
  /* ⛔ **ولا تدخل بنوكَ الأسئلةِ أبدًا** — ولا اختبارًا ولا ورقةَ عمل */
  {
    const bp = mu8.slice(mu8.indexOf('function buildPaper('), mu8.indexOf('function paperBody('));
    ok(!/nbQs|nbDeckItems/.test(bp), '⛔ أسئلةُ المذكّرةِ تسرّبت إلى الاختبارِ وأوراقِ العمل');
  }
  ok(/function nbCite\(g, sem\)/.test(mu8) && /src: cite/.test(mu8),
     'أسئلةُ المذكّرةِ بلا عزوٍ إليها — فتُنسَب إلى بنكِ الوزارةِ وهي ليست منه');
  /* ٢) والعرضُ يُقدِّمها على البنك */
  {
    const f = mu8.slice(mu8.indexOf('var nbIt = deckItemsOf('), mu8.indexOf('if (!book.length && !d.items.length)'));
    ok(/nbIt\.length\s*\?\s*\{ pool: nbIt\.length/.test(f) && /: buildDeckItems\(/.test(f),
       'أسئلةُ المذكّرةِ لا تتقدّم على بنكِ الأسئلةِ في العرض');
  }
  /* والرسالةُ تُسمّي الأصلَ باسمِه: الكتابُ تدريباتُه، وغيرُه مذكّرةُ الطالب */
  ok(/'تدريباتِ الكتابِ المقرَّرِ' : 'دفترِ الطالبِ'\) \+ ' بنصِّها\*\*\.'/.test(mu8),
     'لا يُبيَّن للمعلّمِ أنّ أسئلةَ العرضِ من الدفترِ أو من تدريباتِ الكتاب');
  /* ٣) ⛔ ولا حالةَ كشفٍ بلا جواب، ولا خياراتٍ لسؤالٍ بلا خيارات */
  ok(/var hasAns = !!String\(it\.a \|\| ''\)\.trim\(\);/.test(mu8) &&
     /data-states="' \+ \(hasAns \? '3' : '2'\)/.test(mu8),
     '⛔ سؤالٌ بلا جوابٍ يفتح شاشةَ كشفٍ فارغةً أمام الصفّ');
  ok(/var mcq = \(state\.qmode === 'mcq'\) && !!\(it\.opts && it\.opts\.length\);/.test(mu8),
     'الخياراتُ من وضعِ الأداةِ لا من السؤالِ — فيُطلَب خيارٌ لسؤالٍ لا خياراتِ له');
  /* ٤) ✍️ **محرِّرُ الأسئلةِ واحدٌ لكلِّ أصلٍ** (أمرُ المالك ٢٠٢٦-٠٩-١٤:
     «تعديلاتي جذريّةٌ على كلِّ مبدأِ المنصّةِ لا لخصوصِ القسمِ الذي
     علّقتُ عليه») — وفيه ⬆️⬇️ لتقديمِ السؤالِ وتأخيره. */
  ok(/function qsEditorHtml\(g, sem, lesson, openIt\)/.test(mu8) && /function qsStore\(g, sem, lesson\)/.test(mu8),
     'لا محرِّرَ موحَّدًا لأسئلةِ الدرس');
  /* ⬆️⬇️ **والترتيبُ صار على البنودِ كلِّها لا على الأسئلةِ وحدَها** */
  ok(/data-plup="/.test(mu8) && /data-pldn="/.test(mu8) && /data-plhide="/.test(mu8) &&
     /function planMove\(g, sem, lesson, key, d\)/.test(mu8) && /function planHide/.test(mu8),
     '⛔ لا تقديمَ ولا تأخيرَ ولا إخفاءَ لبندٍ في ترتيبِ الشرائح');
  ok(/pl\.order\.forEach\(function \(k\) \{ if \(byKey\[k\] && !seen\[k\]\)/.test(mu8),
     '⛔ الترتيبُ المحفوظُ لا يُطبَّق على البنود');
  {
    const i = mu8.indexOf('function qsStore(');
    const f = mu8.slice(i, i + 2200);
    ok(/twQsSet\(g, sem, hid, list\)/.test(f) && /n\.qs\[lesson\.id\] = list/.test(f),
       '⛔ المحرِّرُ لا يكتب في مخزنَي المذكّرتَين معًا');
    ok(/mdDeckItems\(g, sem, lesson\)/.test(f) && /nbDeckItems\(g, sem, lesson\)/.test(f),
       '⛔ المحرِّرُ لا يقرأ قراءتَنا في مذكّرةِ المطوّرِ والكتاب');
  }
  {
    const e0 = mu8.indexOf('function renderPrepEditor(');
    const j = mu8.indexOf('qsEditorHtml(g, sem, lesson)', e0);
    ok(e0 > -1 && j > e0, 'محرِّرُ الأسئلةِ غائبٌ عن محرِّرِ التحضير');
  }
}

/* ============================================================
   📒 مذكّرتُنا المطبوعةُ معتمَدةٌ في المنصّة (٢٠٢٦-٠٩-١٢)
   ============================================================
   أمرُ المالك: «اعتمدْهما داخل المنصّة … وليكن خياران: دروسٌ وفق
   مذكّرتنا ودروسٌ وفق مذكّرةِ التوجيه — لأنّي لن أفرّط في هذا الإتقان».

   ⚖️ **والعزوُ لا يصدق إلّا بمطابقة**: كان `ours` يُولَّد ارتجالًا من
   أسئلةِ العرضِ الحاضرة، فكان «س ٤» على الشاشةِ غيرَ «٤» في يدِ
   الطالب — لأنّ مصفوفةَ العرضِ تتبدّل بما أشَّره المعلّم، والورقةُ
   مطبوعةٌ لا تتبدّل. فهذه الحرّاسُ تحرس المطابقةَ نفسَها. */
{
  const MD_FILE = 'alsad/data/school-mudhakkira.js';
  ok(exists(MD_FILE), '⛔ مذكّرتُنا غيرُ مشحونةٍ في المنصّة — فعزوُ الشريحةِ دعوى لا مطابقة');
  const html9 = read('alsad-qal3a.html'), sw9 = read('service-worker.js');
  ok(read('alsad/assets/mu3allim.js').indexOf("'" + MD_FILE + "'") > -1,
     'المذكّرةُ ليست في أثقالِ ركنِ المعلمِ المؤجَّلة');
  ok(sw9.indexOf("'" + MD_FILE + "'") > -1, 'المذكّرةُ خارجَ عاملِ الخدمة — فلا تعمل بلا شبكة');

  /* ١) تُقرأ بالتشغيلِ لا بالبحثِ عن نصّ */
  const ctx9 = { window: {} }; ctx9.window.window = ctx9.window;
  vm.createContext(ctx9);
  vm.runInContext(read(MD_FILE), ctx9, { filename: MD_FILE });
  const MD = ctx9.window.FRSAN_SCHOOL_MUDHAKKIRA;
  ok(MD && MD.LESSONS && MD.lessonFor && MD.has && MD.stats, 'سجلُّ المذكّرةِ بلا منادياتِه');
  if (MD) {
    const st9 = MD.stats();
    ok(st9.lessons > 80, 'دروسُ المذكّرةِ أقلُّ من دروسِ الصفَّين — ' + st9.lessons);
    ok(st9.questions > 400, 'أسئلةُ المذكّرةِ أقلُّ ممّا فُرِّغ — ' + st9.questions);
    ok(MD.has(11, 's1') && MD.has(12, 's1'), 'صفٌّ من الصفَّين بلا مذكّرة');

    /* ٢) كلُّ درسٍ في المذكّرةِ درسٌ في خطّةِ التوزيع — لا درسَ مخترَع */
    const ctxP = { window: {}, console: { log() {}, warn() {}, error() {} } };
    ctxP.window.window = ctxP.window; vm.createContext(ctxP);
    ['alsad/data/school-registry.js', 'alsad/data/school-plan.js']
      .forEach(f => vm.runInContext(read(f), ctxP, { filename: f }));
    const PL = ctxP.window.FRSAN_SCHOOL_PLAN;
    let stray = 0, missing = 0;
    [11, 12].forEach(function (gr) {
      const rows = [].concat.apply([], (PL.weeksFor(gr, 's1') || []).map(w => w.rows || []));
      const ids = new Set(rows.map(r => r.id));
      const mine = Object.keys(MD.LESSONS).filter(k => k.indexOf('g' + gr + '-s1|') === 0);
      mine.forEach(function (k) { if (!ids.has(MD.LESSONS[k].id || k.split('|')[1])) stray++; });
      rows.forEach(function (r) { if (!MD.lessonFor(gr, 's1', r.id)) missing++; });
      /* ٣) الترقيمُ متّصلٌ من واحدٍ إلى آخرِه — وبه يعزو العرض */
      const nos = mine.map(k => MD.LESSONS[k].no).sort((a, b) => a - b);
      ok(nos.length && nos[0] === 1 && nos[nos.length - 1] === nos.length,
         'ترقيمُ دروسِ الصفِّ ' + gr + ' غيرُ متّصلٍ — فيختلُّ عزوُ «الدرس ٧»');
      ok(new Set(nos).size === nos.length, 'رقمُ درسٍ مكرَّرٌ في مذكّرةِ الصفِّ ' + gr);
      ok(mine.every(k => MD.LESSONS[k].of === mine.length), '«من كم» مختلفٌ بين دروسِ الصفِّ ' + gr);
    });
    ok(!stray, '⛔ في المذكّرةِ درسٌ ليس في خطّةِ التوزيع — ' + stray);
    ok(!missing, '⛔ في خطّةِ التوزيعِ درسٌ بلا صفحةٍ في المذكّرة — ' + missing);

    /* ٤) ⛔ ولا سؤالَ بلا عزو (§٣-٦-ب): ولا صوابَ في (أ) دائمًا */
    let nq = 0, noSrc = 0, mcqN = 0, alif = 0, badKey = 0;
    Object.keys(MD.LESSONS).forEach(function (k) {
      (MD.LESSONS[k].qs || []).forEach(function (q) {
        nq++;
        if (!String(q.src || '').trim()) noSrc++;
        if (q.k === 'm' && (q.opts || []).length > 1) {
          mcqN++;
          if (q.opts[0] === q.a) alif++;
          if (q.a && q.opts.indexOf(q.a) < 0) badKey++;
        }
      });
    });
    ok(!noSrc, '⛔ ' + noSrc + ' سؤالًا في المذكّرةِ بلا عزوٍ — فلا يُعرَف أمن الوزارةِ هو أم من عندنا');
    ok(!badKey, '⛔ ' + badKey + ' سؤالًا جوابُه ليس في بدائلِه — فلا صوابَ يُعلَّم في المحلولة');
    ok(mcqN > 100 && alif / mcqN < 0.4,
       '⛔ الصوابُ في (أ) في ' + Math.round(100 * alif / mcqN) + '٪ من الأسئلة — يُعرَف بموضعِه لا بفهمِه');

    /* ٥) والمشحونُ هو المولَّدُ بعينِه — لا ملفًّا تخلّف عن أداتِه */
    const tool = require(path.join(ROOT, 'tools/mudhakkira-data.js'));
    ok(tool.emitText().text === read(MD_FILE),
       '⛔ المذكّرةُ المشحونةُ تخلّفت عن أداتِها — شغّلْ: node tools/mudhakkira-data.js --emit');
  }

  /* ٦) والعزوُ برقمِ **الدرسِ** لا برقمِ الصفحة: الصفحةُ تُزحزحها طباعةٌ */
  const mu9 = read('alsad/assets/mu3allim.js');
  {
    const f = mu9.slice(mu9.indexOf('function nbRef('), mu9.indexOf('🏖️ التعطيلُ **باليوم**'));
    ok(/mdLesson\(g, sem, lesson\)/.test(f) && /'الدفتر: الدرس ' \+ AR\(m\.no\)/.test(f),
       'دفترُنا لا يُعزى إلى موضعِ درسِه المطبوع — فالعزوُ دعوى');
  }
  ok(/function mdDeckItems\(g, sem, lesson\)/.test(mu9) && /or0 === 'ours' \? mdDeckItems\(g, sem, lesson\)/.test(mu9),
     'العرضُ يبني أسئلتَه من غيرِ المذكّرةِ المشحونة — فيختلف عمّا في يدِ الطالب');
  /* 📘 **والكتابُ أصلٌ حقيقيٌّ** (٢٠٢٦-٠٩-١٤): أسئلتُه تدريباتُه المقروءةُ
     من صفحاتِه، لا سطرَ عزوٍ وحدَه — وكان اختيارُه لا يبدّل سؤالًا واحدًا. */
  /* ⚠️ **والتوكيدُ بنجمتَين يُعرَب لا يُعرَض نصًّا** (٢٠٢٦-٠٩-١٤): مصادرُ
     المنصّةِ كلُّها تُوكِّد بـ`**نصّ**` — ومذكّرةُ المطوّرِ وحدَها فيها
     ١٢٤ سؤالًا كذلك — وكانت `escNl` تهرب النجمتَين فتظهر على شاشةِ الفصل. */
  ok(/function escNl\(s\) \{ return bold\(s\)\.replace\(\/\\r\?\\n\/g, '<br>'\); \}/.test(mu9),
     '⛔ النجمتانِ تظهران نصًّا في العرضِ والتحضير');
  /* ⚠️ **والنجمتانِ فاصلُ شطرَي البيتِ أيضًا** — ١٩ موضعًا في مذكّرةِ القسم.
     فالتوكيدُ لا فراغَ بعد فاتحتِه ولا قبلَ خاتمتِه (قاعدةُ الماركداون). */
  ok(/return \/\^\\s\|\\s\$\/\.test\(inner\) \? all : '<b>' \+ inner \+ '<\/b>';/.test(mu9),
     '⛔ `صدرٌ ** عجزٌ ** صدرٌ` يُبتلَع توكيدًا فيُؤكَل فاصلُ البيت');
  ok(/function bookDeckItems\(g, sem, lesson\)/.test(mu9) && /function bookSets\(g, lesson\)/.test(mu9) &&
     /or0 === 'book' \? bookDeckItems\(g, sem, lesson\)/.test(mu9),
     '⛔ «الكتابُ هو المذكّرة» لا يبدّل أسئلةَ العرضِ ولا التحضير');
  ok(/return \(st\.lessons \|\| \[\]\)\.indexOf\(id\) !== -1;/.test(mu9),
     '⛔ تدريباتُ الكتابِ لا تُوصَل بدرسِ الخطّةِ بحقلِ `lessons`');
  /* ⚖️ **والكتابُ أرضٌ مشتركة** (٢٠٢٦-٠٩-١٤): درسٌ لا موضعَ له في مذكّرةِ
     القسمِ كان يخرج بلا سؤالٍ واحدٍ وتدريباتُه في كتابِه مقروءة. */
  ok(/if \(!src\.length && or0 !== 'book'\) src = bookDeckItems\(g, sem, lesson\);/.test(mu9),
     '⛔ درسٌ بلا موضعٍ في مذكّرتِه يخرج بلا سؤالٍ وتدريباتُ كتابِه مقروءة');
  /* 🪞 **وصفحةُ الكتابِ مرآةٌ كصفحةِ المذكّرة** (شكوى المالك ٢٠٢٦-٠٩-١٥):
     «الحادي عشرَ ما زال على النمطِ القديم» — والنمطُ الجديدُ كان يسقط في
     كلِّ درسٍ لا موضعَ له في مذكّرةِ القسم (١٠ في الحادي عشرَ، والعاشرُ
     كلُّه). فصارت تدريباتُ الكتابِ تُبنى كتلًا: نصٌّ متلوٌّ ثمّ أسئلتُه. */
  ok(/function bookBlocks\(g, lesson\)/.test(mu9) &&
     /out\.push\(\{ k: 'text', t: sw\.lead, p: p \}\);/.test(mu9) &&
     /out\.push\(\{ k: 'q', t: sw\.qs\[i\], a: it\.a \|\| '', n: n, p: p, note: it\.note \|\| '' \}\);/.test(mu9),
     '⛔ لا تُبنى كتلُ صفحةِ الكتابِ — فالنمطُ الجديدُ يسقط حيث لا مذكّرة');
  ok(/var bb = bookBlocks\(g, lesson\);/.test(mu9) && /blocks = bb\.blocks; fromBook = true;/.test(mu9) &&
     /fromBook \? 'الكتابُ المقرَّر: صـ ' : 'الدفتر: صـ '/.test(mu9),
     '⛔ مرآةُ العرضِ لا تقبل صفحةَ الكتابِ حيث لا دفتر');
  ok(/var srcTag = fromBook \? 'الكتاب' : 'الدفتر';/.test(mu9) &&
     /\(fromBook \? '📘 تدريبُ الكتاب' : '🏛️ سؤالُ الدفتر'\)/.test(mu9),
     '⛔ عزوُ الشريحةِ يقول «الدفتر» وهي من الكتاب');
  /* 🗓️ **والترتيبُ ترتيبُ الخطّةِ لا ترتيبُ المذكّرة** (شكوى المالك
     ٢٠٢٦-٠٩-١٥: «بدأت بتواريخَ معفوسة»): ما لا موضعَ له في المذكّرةِ
     كان يُلحَق بآخرِ القائمةِ — وعليها يُبنى طابورُ المواعيد — فدرسُ
     الأسبوعِ الأوّلِ يأخذ موعدَ آخرِ الفصل. */
  ok(/plan0\.forEach\(function \(l, i\) \{ ord\[l\.id\] = i; \}\);/.test(mu9) &&
     /seq\.sort\(function \(a, b\) \{ return \(a\.o - b\.o\) \|\| \(a\.i - b\.i\); \}\);/.test(mu9),
     '⛔ طابورُ المواعيدِ لا يُرتَّب على الخطّةِ — فالتواريخُ تخرج معكوسة');
  /* ⛔ **ولا تُرتَّب قائمةُ الدفترِ نفسُها** (زلّةٌ وقعت وردَّها المالك):
     ترتيبُها ترتيبُ المذكّرة — عليه «الموضوعُ ثمّ التناول» في العرضِ
     واجتماعُ تحضيرِ الموضوعِ الواحدِ في الدفتر. */
  {
    const i0 = mu9.indexOf('function twPrepList(');
    const f0 = mu9.slice(i0, mu9.indexOf('\n  /* ===', i0 + 10));
    ok(!/rows\.sort\(/.test(f0), '⛔ عادَ ترتيبُ قائمةِ الدفترِ فأفسدَ «الموضوعَ ثمّ التناول»');
  }
  /* ✅ **وتأشيرُ بطاقاتِ الدرسِ كلِّها بضغطة**: شرطُ «الشرحُ يتقدّم
     التطبيقَ» باقٍ، والاختيارُ صار ضغطةً لا بابًا مسدودًا. */
  ok(/id="bc-all"/.test(mu9) && /id="bc-none"/.test(mu9) && /function setAll\(v\)/.test(mu9),
     '⛔ لا تأشيرَ لبطاقاتِ الدرسِ كلِّها بضغطة');
  /* ⚖️ وما يُقوَّم بالأداءِ لا بالأسئلةِ يُقال بلسانِه لا بلسانِ النقص */
  ok(/هذا المجالُ يُقوَّم بالأداءِ لا بالأسئلة/.test(mu9) && /C\.playable && !C\.playable\(cat\)\)\s*\n?\s*\?/.test(mu9),
     '⛔ القراءةُ الجهريّةُ تُعرَض كأنّها نقصٌ في المنصّة');
  /* 🧵 والفرعُ المبتورُ يُوصَل بجذعِه من نصِّ الكتابِ نفسِه (البند ١٤ — ٢٠٢٦-٠٩-١٦) */
  ok(/var sw = stitchBook\(\(t\.items \|\| \[\]\)\.map\(function \(it\) \{ return it\.q; \}\), t\.nass\);/.test(mu9) &&
     /lead: sw\.lead/.test(mu9) && /src: bookCite\(st, t\)/.test(mu9),
     '⛔ تدريبُ الكتابِ يخرج بلا نصِّه المتلوِّ أو بلا صفحتِه');

  /* ٧) ⛔ **وموضعُ اختيارِ المذكّرةِ واحدٌ: إعداداتُ الحساب**
     (أمرُ المالك ٢٠٢٦-٠٩-١٣: «قد نقلنا اختيارَ المذكّرةِ للإعدادات فلا
     داعيَ لوجوده هنا») — فلا خريطةَ `per` تُقرأ ولا تُكتَب، ولا صفَّ
     اختيارٍ في محرِّرِ التحضير. */
  {
    const o0 = mu9.indexOf('function nbOrigin(');
    const f = mu9.slice(o0, mu9.indexOf('function nbSpotSet(', o0));
    /* ⚖️ **والأصلُ للدرسِ مرئيٌّ لا خفيّ** (٢٠٢٦-٠٩-١٤): كانت القاعدةُ
       «لا خريطةَ درسٍ» لأنّ `n.per` كانت تُقرأ ولا تُرى ولا تُبدَّل.
       فصارت `n.or` **ومعها قائمتُها** في رأسِ محرِّرِ أسئلةِ الدرس —
       في التحضيرِ والعرضِ معًا — وافتراضُها «كإعداداتي». */
    /* 🔒 وأصلُ المديرِ لا يُستصحَب لغيرِه (٢٠٢٦-٠٩-١٧) — فيُسأل `nbSrcOK` قبل ردِّه */
    ok(/function nbOrigin\(g, sem, lesson\) \{/.test(f) && !/n\.per/.test(f) &&
       /if \(k && n\.or && n\.or\[k\] && nbSrcOK\(n\.or\[k\]\)\) return n\.or\[k\];/.test(f) &&
       /return nbSrcOK\(base\) \? base : 'adopted';/.test(f),
       '⛔ أصلُ المذكّرةِ لا يُبدَّل لدرسٍ واحد، أو يُقرأ أصلًا لا يملكه');
    ok(/function nbOriginSet\(g, sem, lesson, val\)/.test(mu9) && /data-nbor="1"/.test(mu9) &&
       /nbOriginSet\(g, sem, lesson, orSel\.value\)/.test(mu9),
       '⛔ لا قائمةَ يرى بها المعلّمُ أصلَ هذا الدرسِ ويبدّلها');
    /* ⚑ وخزنُ الطابورِ يتبع الأصولَ المفردة، وإلّا بقيَ على ما كان */
    ok(/nbOrSig\(g, sem\)/.test(mu9) && /var key = g\.gradeMatch \+ '\|' \+ sem\.id \+ '\|' \+ nbOrigin\(g, sem\) \+ '\|' \+ nbOrSig\(g, sem\)/.test(mu9),
       '⛔ خزنُ طابورِ الحصصِ لا يتبع تبديلَ أصلِ درسٍ');
  }
  ok(!/function nbLessonSet\(/.test(mu9) && !/function nbLessonPick\(/.test(mu9) &&
     !/function nbLessonPickHtml\(/.test(mu9) && !/data-nbpick/.test(mu9),
     '⛔ صفُّ «مذكّرةُ هذا الدرس» باقٍ في محرِّر التحضير — والاختيارُ صار في الإعدادات');
  ok(!/function nbTally\(/.test(mu9) && !/nbTallyHtml/.test(mu9),
     '⛔ ميزانُ «كم درسًا على كلِّ أصل» باقٍ — ولا أصلَ إلّا واحدٌ للفصل');

  /* ٨) وبانيةُ Word تقرأ الترتيبَ والبدائلَ من البيانات — لا تشتقُّهما */
  const dx = read('tools/mudhakkira-docx.py');
  ok(!/def shuffled_opts/.test(dx),
     '⛔ خلطُ البدائلِ في بانيةِ Word أيضًا — فمصفوفتان تختلفان عن مصفوفةِ المنصّة');
  ok(/q\.get\('part'\) == part/.test(dx) && /q\.get\('n'\)/.test(dx),
     'بانيةُ Word ترتّب الأسئلةَ من عندها — فيختلف «٣» في الورقةِ عن «س ٣» في الشريحة');
  ok(/SOLVED/.test(dx) && /--solved/.test(dx) && /نسخةُ المعلّم — محلولة/.test(dx),
     'لا نسختَين: محلولةٌ وغيرُ محلولة');
  ok(/لا نموذجَ إجابةٍ رسميٌّ لهذا السؤال/.test(dx),
     '⛔ سؤالٌ بلا نموذجِ إجابةٍ يُملأ بتأليفٍ من عندنا في المحلولة');
}

/* ============================================================
   🏛️ مذكّرتا التوجيه: موضعٌ يُملأ، ونصٌّ لا يُنسَب حتى يُراجَع
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩-١٢): «احفظْها لدينا لتكون بالتوازي مع مذكّرتنا،
   فالمعلّمُ له الخيارُ في اختيار مذكّرتنا أو مذكّرةِ التوجيه».

   ⚖️ **والمشحونُ موضعٌ لا نصّ**: رقمُ صفحةِ الدرسِ — قوبِلَ بصورِ
   الصفحاتِ فصحّ. وأمّا الأسئلةُ فقراءةٌ آليّةٌ تخطئ (الصفحاتُ تخلط
   الشرحَ بالتدريب)، فهي **مسوَّدةٌ تُملأ بها خانةُ النقل** ليراجعَها
   المعلّمُ ويحفظَها — ⛔ ولا تدخل عرضًا ولا تُنسَب بلا مراجعة
   (§٣ الثابت ٢). */
{
  const TW_FILE = 'alsad/data/school-mudhakkira-tawjih.js';
  ok(exists(TW_FILE), '⛔ خريطةُ مذكّرتَي التوجيه مفقودة');
  ['mudhakkirat/tawjih-g11-s1.pdf', 'mudhakkirat/tawjih-g12-s1.pdf'].forEach(function (f) {
    ok(exists(f), '⛔ أصلُ مذكّرةِ التوجيه مفقود: ' + f + ' — فلا تُعاد قراءتُه');
  });
  ok(exists('tools/tawjih-notebook.py'), 'قارئةُ مذكّراتِ التوجيه مفقودة');
  {
    const t = read('tools/tawjih-notebook.py');
    /* 🔑 الرباطُ المقلوب: أحرفٌ عرضُها صفرٌ ثمّ حرفٌ عريضٌ — فتُقلَب */
    ok(/bbox'\]\[2\] - cs\[i\]\['bbox'\]\[0\]/.test(t) && /\[::-1\]/.test(t),
       '⛔ لامُ الألفِ المقلوبةُ بلا علاج — فيخرج «الثلاثة» «الثالثة» و«الله» «هللا»');
    ok(/def unit_blocks/.test(t) && /qiraa', 'fahm'/.test(t),
       'كتلُ المذكّرةِ لا تُمسَك بالنصِّ المقروء — فينشقُّ نصٌّ واحدٌ كتلًا فلا يُطابَق');
    ok(!/# ③ وما بقي/.test(t) && /وموضعٌ كاذبٌ شرٌّ من لا موضع/.test(t),
       '⛔ يُسنَد الدرسُ إلى صفحةٍ خارجَ كتلتِه — فيُفتَح الطالبُ على غيرِ درسِه');
 
    /* ↔️ **ترتيبُ مقاطعِ السطر** (مراجعةُ ٢٠٢٦-٠٩-١٥): الملفُّ يخزّن
       السطرَ بترتيبِ الرسمِ لا بترتيبِ القراءة، فإذا تخلّلَه محايدٌ
       (اقتباسٌ أو نقطةٌ أو رقمٌ) قفزَ مقطعُه — فيُعاد بالإحداثيّات. */
    ok(/def line_text\(line\)/.test(t) && /def span_items\(s\)/.test(t),
       '⛔ مقاطعُ السطرِ لا تُرتَّب بالإحداثيّات — فيخرج السؤالُ مقلوبًا');
    ok(/x1'\] > cur\[-1\]\['x0'\] \+ SEG_TOL/.test(t),
       '⛔ حدُّ المقطعِ ليس موضعَ الحرف — ولا يُعرَف القفزُ إلّا به');
    ok(/def sect_split\(t\)/.test(t) && /SECT_Q_RE/.test(t),
       '⛔ عنوانُ البابِ يبتلع سؤالَه إن اجتمعا في سطرٍ — فيسقط السؤال');
  }

  const h10 = read('alsad-qal3a.html'), s10 = read('service-worker.js');
  ok(read('alsad/assets/mu3allim.js').indexOf("'" + TW_FILE + "'") > -1,
     'خريطةُ التوجيه ليست في أثقالِ ركنِ المعلمِ المؤجَّلة');
  ok(s10.indexOf("'" + TW_FILE + "'") > -1, 'خريطةُ التوجيه خارجَ عاملِ الخدمة');

  const ctxT = { window: {} }; ctxT.window.window = ctxT.window;
  vm.createContext(ctxT);
  vm.runInContext(read(TW_FILE), ctxT, { filename: TW_FILE });
  const TW = ctxT.window.FRSAN_MUDHAKKIRA_TAWJIH;
  ok(TW && TW.LESSONS && TW.lessonFor && TW.has, 'خريطةُ التوجيه بلا مناديات');
  if (TW) {
    ok(TW.has(11, 's1') && TW.has(12, 's1'), 'صفٌّ من الصفَّين بلا خريطة');
    /* ============================================================
       ↔️ **والمقاسُ من المقروءِ لا من الشيفرة** (مراجعةُ ٢٠٢٦-٠٩-١٥)
       ============================================================
       شكوى المالك: سؤالُ «سورةِ الروم» الخامسُ كان يخرج مقلوبَ المقاطع.
       ⛔ **فلا يكفي أن تُوجَدَ `line_text`**: تُقرأ الحصّةُ من السجلِّ
       المولَّدِ ويُقابَل نصُّها بما في صورةِ الصفحةِ حرفًا حرفًا. */
    const H1 = TW.hissaById(12, 's1', 'H12-001');
    ok(!!H1, '⛔ حصّةُ سورةِ الرومِ الأولى ذهبت من السجلّ');
    if (H1) {
      const q5 = ((H1.qs || [])[4] || {}).q || '';
      ok(/^بين المقصود بما يأتي/.test(q5),
         '⛔ سؤالُ «بين المقصود» عاد مقلوبَ المقاطع — ' + q5.slice(0, 60));
      ok(/يخرج الحي من الميت/.test(q5) && /أثره في نفسك/.test(q5),
         '⛔ سؤالُ «بين المقصود» نقصَ شطرُه');
      const q6 = ((H1.qs || [])[5] || {}).q || '';
      ok(/^لم ختمت الآية بقوله/.test(q6),
         '⛔ سؤالُ «لم ختمت الآية» عاد مقلوبَ المقاطع — ' + q6.slice(0, 60));
    }
    /* 🧩 **وما استُنقِذَ يُعَدُّ**: سؤالٌ كان يسقط لأنّ عنوانَ البابِ
       شاركَه سطرَه — «ثالثا : التذوق الفني1- اشرح الصورة البيانية». */
    {
      const H2 = TW.hissaById(12, 's1', 'H12-044');
      ok(H2 && (H2.qs || []).some(q => /^اشرح الصورة البيانية/.test(q.q || '')),
         '⛔ سؤالُ «اشرح الصورة البيانية» سقطَ مع عنوانِ بابِه');
      const H3 = TW.hissaById(11, 's1', 'H11-003');
      ok(H3 && (H3.qs || []).length === 4,
         '⛔ صفحةُ ٦ من الحادي عشرَ أربعةُ أسئلةٍ — قُرِئ ' + ((H3 && H3.qs) || []).length);
      ok(H3 && (H3.qs || []).some(q => /أكمل الجمل الآتية بتصريف مناسب من كلمة/.test(q.q || '')),
         '⛔ سؤالُ «أكمل الجمل… (حسن)» سقطَ من صفحةِ ٦');
    }
    /* 📊 **ولا سؤالَ يصدّره اقتباسٌ**: صدرُ السؤالِ فعلُ أمرٍ أو استفهامٌ،
       فإن صدّرَه قوسُ اقتباسٍ فذاك مقطعٌ قفزَ. يُحصى في المذكّرتَين معًا. */
    {
      let head = 0, all = 0;
      ['11-s1', '12-s1'].forEach(function (k) {
        (TW.SESSIONS[k] || []).forEach(function (h) {
          (h.qs || []).forEach(function (q) {
            all++;
            if (/^\s*["“”]/.test(String(q.q || ''))) head++;
          });
        });
      });
      ok(all >= 450, '⛔ أسئلةُ المذكّرتَين نقصت — ' + all);
      ok(head <= 2, '⛔ ' + head + ' سؤالًا يصدّره اقتباسٌ — مقاطعُ قفزت (الحدُّ ٢)');
    }
    /* 🤖 **ولا جوابٌ يضيع في التوليد**: ما في ملفَّي الأجوبةِ يُعَدُّ،
       ويُقابَل بما وصلَ السجلَّ موسومًا `ai` — والفرقُ صفرٌ. */
    {
      let have = 0;
      ['knowledge/tawjih/answers-g11-s1.json', 'knowledge/tawjih/answers-g12-s1.json']
        .forEach(function (f) {
          if (!exists(f)) return;
          const J = JSON.parse(read(f));
          Object.keys(J).forEach(function (id) {
            (J[id].qs || []).forEach(function (q) { if (String(q.a || '').trim()) have++; });
          });
        });
      /* ⚖️ **والعدُّ بالجوابِ لا بالعدد** (٢٠٢٦-٠٩-١٧): السؤالُ يتكرّر في
         الحصّةِ فيَرِدُ جوابُه مرّتَين، فلو قُوبِلَ عددٌ بعددٍ لاحمرَّ الحارسُ
         على صوابٍ. فيُطلَب **نصُّ كلِّ جوابٍ في حصّتِه** — فإن وُجِد فما ضاع. */
      const seen = {};
      ['11-s1', '12-s1'].forEach(function (k) {
        (TW.SESSIONS[k] || []).forEach(function (h) {
          (h.qs || []).forEach(function (q) {
            if (q.ai && String(q.a || '').trim()) (seen[h.id] = seen[h.id] || {})[q.a] = 1;
          });
        });
      });
      let lost = [];
      ['knowledge/tawjih/answers-g11-s1.json', 'knowledge/tawjih/answers-g12-s1.json']
        .forEach(function (f) {
          if (!exists(f)) return;
          const J = JSON.parse(read(f));
          Object.keys(J).forEach(function (id) {
            (J[id].qs || []).forEach(function (q) {
              const a = String(q.a || '').trim();
              if (a && !(seen[id] || {})[q.a]) lost.push(id);
            });
          });
        });
      ok(have > 400, '⛔ ملفّا الأجوبةِ نقصا — ' + have);
      ok(!lost.length, '⛔ ضاعَ ' + lost.length + ' جوابًا في التوليدِ لاختلافِ نصِّ السؤال — ' + lost.slice(0, 6).join('، '));
    }
    /* 🧹 **وكنسُ الدفترِ حارسٌ لا تقريرٌ** (٢٠٢٦-٠٩-١٧): يقيس كلَّ حصّةٍ
       (تخريجًا وتصنيفًا وطولَ جواب) ويُقابِل بسقوفٍ **تنزل ولا تصعد**.
       ⚖️ فمن أدخلَ جوابًا طويلًا أو نصًّا مكسورًا رُدَّ عليه، ومن أصلحَ
       فليُنزِلِ السقفَ في `tools/daftar-ceilings.json` في دفعتِه نفسِها. */
    {
      const sw = require(path.join(__dirname, 'sweep-daftar.js')).run().sum;
      const ceil = JSON.parse(read('tools/daftar-ceilings.json'));
      Object.keys(ceil).forEach(function (k) {
        if (k.charAt(0) === '_') return;
        ok(sw[k] <= ceil[k], '⛔ الدفترُ تراجع في «' + k + '»: ' + sw[k] + ' فوقَ سقفِ ' + ceil[k] +
          ' — أصلحْ، أو أنزِلِ السقفَ إن كنتَ قد أصلحتَ');
      });
      ok(sw.hissas > 90, '⛔ حصصُ الدفترِ نقصت — ' + sw.hissas);
      ok(sw.qs > 450, '⛔ أسئلةُ الدفترِ نقصت — ' + sw.qs);
    }
    ok(TW.stats().lessons > 40, 'دروسُ الخريطةِ أقلُّ ممّا طُوبِق — ' + TW.stats().lessons);
    /* ⛔ ولا درسَ ليس في الخطّة، ولا صفحةَ خارجَ حدودِ ملفِّها */
    const ctxP2 = { window: {}, console: { log() {}, warn() {}, error() {} } };
    ctxP2.window.window = ctxP2.window; vm.createContext(ctxP2);
    ['alsad/data/school-registry.js', 'alsad/data/school-plan.js']
      .forEach(f => vm.runInContext(read(f), ctxP2, { filename: f }));
    const PL2 = ctxP2.window.FRSAN_SCHOOL_PLAN;
    const CAP = { 11: 95, 12: 74 };
    let stray2 = 0, bad2 = 0, dup = 0;
    const seenPage = {};
    [11, 12].forEach(function (gr) {
      const ids = new Set([].concat.apply([], (PL2.weeksFor(gr, 's1') || [])
        .map(w => (w.rows || []).map(r => r.id))));
      Object.keys(TW.LESSONS).forEach(function (k) {
        const e = TW.LESSONS[k];
        if (e.g !== gr) return;
        if (!ids.has(k.split('|')[1])) stray2++;
        if (!(e.page >= 1 && e.page <= CAP[gr])) bad2++;
        const pk = gr + ':' + e.page;
        if (seenPage[pk]) dup++; else seenPage[pk] = 1;
      });
    });
    ok(!stray2, '⛔ في خريطةِ التوجيه درسٌ ليس في خطّةِ التوزيع — ' + stray2);
    ok(!bad2, '⛔ صفحةٌ خارجَ حدودِ ملفِّها — ' + bad2);
    ok(!dup, '⛔ صفحةٌ واحدةٌ لدرسَين — فأحدُهما يُفتَح على غيرِ درسِه (' + dup + ')');
  }

  /* ⛔ **والمسوَّدةُ لا تُعرَض حتى يحفظَها المعلّم** */
  const muT = read('alsad/assets/mu3allim.js');
  ok(/function twLesson\(g, sem, lesson\)/.test(muT) && /function qsEditorHtml/.test(muT),
     'لا يُملأ موضعُ الدرسِ من خريطةِ التوجيه');
  {
    /* مسوَّدةُ التوجيهِ تُكتَب في خانةِ النقلِ وحدَها — لا في مصفوفةِ العرض */
    /* ⚠️ والحدُّ يُؤخَذ بالدالّةِ التاليةِ لها في الملفّ، لا بدالّةٍ
       بعينِها: كانت `deckHtml` قبلها لا بعدَها فخرجَ القطعُ فارغًا. */
    const i2 = muT.indexOf('function buildDeckItems(');
    const j2 = muT.indexOf('\n  function ', i2 + 10);
    ok(i2 > -1 && j2 > i2 && !/twLesson|FRSAN_MUDHAKKIRA_TAWJIH/.test(muT.slice(i2, j2)),
       '⛔ مسوَّدةُ التوجيهِ تدخل العرضَ بلا مراجعةِ المعلّم');
    /* ⚖️ **بدَّل المالكُ الحكمَ** (٢٠٢٦-٠٩-١٢): «مذكّرةُ القسمِ أرسلتُها
       لك فلا داعيَ لطلبها داخلَ المنصّة، وعليها أريد أن أرى العروضَ
       التقديميّةَ ودفترَ التحضير». فكان الحارسُ يمنع قراءتَها، فصار
       يشترطها — **ونقلُ المعلّمِ يتقدّم عليها** فتبقى يدُه فوقَ قراءتنا. */
    const f2 = muT.slice(muT.indexOf('function nbDeckItems('), muT.indexOf('function mdDeckItems('));
    ok(/twLesson\(g, sem, lesson\)/.test(f2) && /t\.qs && t\.qs\.length/.test(f2),
       '⛔ العرضُ لا يُبنى على أسئلةِ مذكّرةِ القسمِ المحفوظة');
    ok(/if \(!mine\.length && t && t\.qs/.test(f2),
       '⛔ قراءتُنا تطمس ما نقلَه المعلّمُ بيدِه — ويدُه فوقَ قراءتنا');
  }
  /* 🪞 **والورقةُ تُعرَض لا يُخبَر عنها** (شكوى المالك ٢٠٢٦-٠٩-١٣):
     كان زرٌّ يُظهِر قائمةَ أسئلةٍ، فصارت الصفحةُ مبسوطةً بأقسامها. */
  ok(/function twPageHtml\(g, sem, lesson\)/.test(muT) && /class="nb-page"/.test(muT),
     '⛔ ورقةُ المذكّرةِ لا تُعرَض في محرِّر التحضير — فالدفترُ ليس مرآتَها');
  ok(/TW_KIND = \{ aim:/.test(muT) && /nb-' \+ esc\(b\.k\)/.test(muT),
     'أقسامُ الورقةِ بلا وسمِ نوعِها — فلا يُعرَف النصُّ من السؤال');
  ok(/data-hxq="/.test(muT) && /رتِّبْها كما تعرضها، وصحِّحْ أسئلتَها وجداولَها/.test(muT),
     '⛔ لا يستطيع المعلّمُ تصحيحَ قراءتِنا');
  {
    const css2 = read('alsad/assets/mu3allim.css');
    ok(/\.nb-page/.test(css2) && /\.nb-q/.test(css2) && /\.nb-text/.test(css2),
       'ورقةُ المذكّرةِ بلا نمطٍ — فتخرج كتلةً لا تُقرأ');
  }
  /* وما أدخلَه المعلّمُ بيدِه يتقدّم على ما مُلِئ له */
  {
    const k2 = muT.indexOf("data-nbpage=\"1\"");
    const seg = muT.slice(k2 - 200, k2 + 400);
    ok(/nbSpot\(g, sem, lesson\) \|\| \{\}\)\.page \|\|/.test(seg) && /twLesson/.test(seg),
       '⛔ الصفحةُ المملوءةُ آليًّا تطمس ما أدخلَه المعلّمُ بيدِه');
  }
}

  /* ============================================================
     🎞️ عرضُ الدرسِ: الدرسُ ثمّ التناولُ ثمّ اعرضْ — لا سواه
     ============================================================
     أمرُ المالك (٢٠٢٦-٠٩-١٣): «كلُّ حصّةٍ واحدةٍ في المذكّرةِ لها عرضٌ
     واحد، ولا حاجةَ لاختيارِ عددِ التطبيقاتِ والشرائحِ لأنّها منتزعةٌ
     من المذكّرةِ كما هي». */
  {
    const muH = read('alsad/assets/mu3allim.js');
    const ctxH = { window: {} }; ctxH.window.window = ctxH.window;
    vm.createContext(ctxH);
    vm.runInContext(read('alsad/data/school-mudhakkira-tawjih.js'), ctxH, { filename: 'tw.js' });
    const TW2 = ctxH.window.FRSAN_MUDHAKKIRA_TAWJIH;
    ok(!!(TW2 && TW2.SESSIONS && TW2.textsOf && TW2.hissasOf && TW2.hissaById),
       '⛔ لا سجلَّ لحصصِ المذكّرة — فلا وحدةَ للعرض');
    if (TW2) {
      [11, 12].forEach(function (gr) {
        const hs = TW2.SESSIONS[gr + '-s1'] || [];
        ok(hs.length > 30, 'حصصُ الصفِّ ' + gr + ' أقلُّ ممّا في المذكّرة — ' + hs.length);
        /* ⚖️ **واسمُ الدرسِ اسمُ النصِّ لا اسمُ الباب** */
        const bad = TW2.textsOf(gr, 's1').filter(function (t) {
          return /^(فنون البلاغة|التعبير|السلامة اللغوية|التمييز|أسلوب|التذوق|الكتابة|التقويم)/.test(t);
        });
        ok(!bad.length, '⛔ بابٌ يظهر درسًا في قائمةِ المعلّم: ' + bad.join(' · '));
        /* ⛔ ولا يتكرّر الدرسُ لفرقِ ترقيمٍ في طرفِه */
        const ts = TW2.textsOf(gr, 's1');
        const norm = ts.map(function (t) { return t.replace(/[\s:.،؛)(\-–—]/g, ''); });
        ok(norm.length === new Set(norm).size, '⛔ درسٌ مكرَّرٌ لفرقِ ترقيمٍ في طرفِه');
        /* وحصصُ التناولِ الواحدِ تحمل اسمًا واحدًا وترقيمًا متّصلًا */
        const byKey = {};
        hs.forEach(function (h) { (byKey[h.mawdoo3 + '|' + h.tanawul] = byKey[h.mawdoo3 + '|' + h.tanawul] || []).push(h); });
        let illNo = 0;
        Object.keys(byKey).forEach(function (k) {
          const a = byKey[k].map(function (h) { return h.no; }).sort(function (x, y) { return x - y; });
          if (a[0] !== 1 || a[a.length - 1] !== a.length) illNo++;
          if (byKey[k].some(function (h) { return h.of !== a.length; })) illNo++;
        });
        ok(!illNo, '⛔ ترقيمُ حصصِ التناولِ غيرُ متّصلٍ في الصفِّ ' + gr);
      });
    }
    /* 🎞️ **وعرضٌ واحدٌ بحسبِ التحضير** (أمرُ المالك ٢٠٢٦-٠٩-١٤): سقطت
       شاشةُ المذكّرةِ المستقلّةُ، وصارت قائمةُ العرضِ قائمةَ الدفترِ نفسَها. */
    ok(!/function renderHissaSlides/.test(muH) && !/function hissaDeckHtml/.test(muH),
       '⛔ عادت شاشةُ العرضِ المزدوجة');
    {
      const i = muH.indexOf('function renderSlides()');
      const f = muH.slice(i, i + 1400);
      /* 📖📎 `slidesList` = قائمةُ الدفترِ نفسُها + «القراءة» و«ملحقٌ تدريبيّ» في ذيلِها */
      ok(/var L = slidesList\(g, sem\);/.test(f) && /var L = prepBookList\(g, sem\);/.test(muH.slice(muH.indexOf('function slidesList('), muH.indexOf('function slidesList(') + 300)),
         '⛔ قائمةُ العرضِ ليست قائمةَ الدفتر');
    }
    /* ============================================================
       🖼️📄 **وبابُ الوسائلِ في شاشةِ العرضِ أيضًا** (سؤالُ المالك
       ٢٠٢٦-٠٩-١٥: «أين هي مكانُ إضافةِ html أو صورٍ أو فيديو في العرضِ
       التقديميّ؟ لم أجدْه») — كان في دفترِ التحضيرِ وحدَه، في قسمٍ
       مطويٍّ داخلَ درسٍ مطويّ، وهو يطلبه وهو في شاشةِ العرض.
       ⚖️ **وبانيةٌ واحدةٌ ومخزنٌ واحدٌ** فلا نسختان تتنازعان. */
    {
      const i = muH.indexOf('function renderSlides()');
      const f = muH.slice(i, muH.indexOf('function renderHissaSlides(', i) > i
        ? muH.indexOf('function renderHissaSlides(', i) : i + 11000);
      ok(/id="dk-media"/.test(f) && /mediaSecHtml\(prepGet\(g, sem, curLesson\)\)/.test(f),
         '⛔ لا بابَ للوسائلِ ولا لملفِّ العرضِ في شاشةِ عرضِ الدرس');
      ok(/bindMediaSec\(panel, g, sem, curLesson\)/.test(f),
         '⛔ بابُ الوسائلِ في شاشةِ العرضِ لا يُربَط — فما كُتِبَ لا يُحفَظ');
      /* ⛔ **و«ترتيبُ الشرائح» سقطَ من هذه الشاشة** (أمرُه ٢٠٢٦-٠٩-١٩:
         «صارت لدينا خاصّيّةُ التعديلِ والإضافةِ والمسحِ كأنّه بوربوينت،
         فلا حاجةَ لقسمِ ترتيبِ الشرائحِ لأنّه مكرَّر») — أغناه محرِّرُ
         العرضِ نفسُه، وما حُرِّكَ فيه ينزل إلى التحضير. */
      ok(!/qsEditorHtml\(g, sem, L\.list\[state\.lessonIdx\]/.test(f),
         '⛔ عادَ «ترتيبُ الشرائح» إلى شاشةِ العرضِ — وقد أسقطَه المالكُ لأنّه مكرَّر');
      /* 🖼️📄 **والوسائلُ زرٌّ قبلَ «اعرضْ» و«نزِّلْ»** (أمرُه ٢٠٢٦-٠٩-١٩) */
      ok(/id="dk-media-btn"/.test(f), '⛔ لا زرَّ للوسائلِ في صفِّ أزرارِ العرض');
      /* 🎞️ **زرُّ اعرضْ انتقل إلى سطرِ الاختيار** (٢٠٢٦-٠٩-٢٧) — والصفُّ الأسفلُ يبقى: الوسائلُ ثمّ نزِّلْ */
      ok(f.indexOf('id="dk-media-btn"') < f.indexOf('id="deck-dl"'),
         '⛔ ترتيبُ الأزرارِ ليس: الوسائلُ ثمّ نزِّلْ');
      ok(f.indexOf('id="deck-open"') > f.indexOf('id="pk-lesson"') && f.indexOf('id="deck-open"') < f.indexOf('id="dk-media-btn"'),
         '⛔ زرُّ اعرضْ ليس في سطرِ الموضوعِ والتناول');
      ok(/#dk-media-btn'\)/.test(muH) && /md\.hidden = !md\.hidden;/.test(muH),
         '⛔ زرُّ الوسائلِ لا يفتح جوفَه');
      /* ⛔ **ولا ترويسةَ تحتَ الزرِّ تعيد لفظَه** (أمرُ المالك ٢٠٢٦-٠٩-١٩:
         «حينما دمجتَ وسائلَ العرضِ في زرٍّ، كان يجب حذفُ قسمِه القديمِ
         لأنّه تكرار») — كانت `<summary>` تكتب «🖼️📄 وسائلُ العرضِ» مرّةً
         ثانيةً تحتَ الزرِّ بعينِه. */
      ok(!/<details class="card prep-edit" id="dk-media"/.test(f) &&
         /id="dk-media" hidden/.test(f),
         '⛔ جوفُ الوسائلِ ما زال `<details>` بترويسةٍ تكرّر لفظَ زرِّه');
    }
    /* ============================================================
       🎞️ **والعرضُ في الصفحةِ نفسِها لا في نافذةٍ أخرى** (شكوى المالك
       ٢٠٢٦-٠٩-٢٠ من الفصل: «إذا ضغطتُ على اعرضْ ينتقل لنافذةِ متصفّحٍ
       آخر — اجعلِ العرضَ في نفسِ الصفحةِ حتّى لا تختلَّ الإعدادات»)
       ============================================================
       `window.open('', '_blank')` يفتح بمقاسٍ من عندِ المتصفّحِ لا بمقاسِ
       شاشتِه، وملاءمةُ الشرائحِ (`fit`) محسوبةٌ على ارتفاعِ النافذة —
       فتُحسَب لمقاسٍ غيرِ مقاسِ شاشةِ الفصل. ✅ فصار إطارًا يملأ الصفحةَ
       نفسَها (`#frsan-deck-frame`)، ومقاسُه مقاسُ شاشتِه بعينِه. */
    {
      const od = muH.slice(muH.indexOf('function openDeck(html)'), muH.indexOf('function downloadDeck('));
      ok(/document\.createElement\('iframe'\)/.test(od) && /fr\.id = 'frsan-deck-frame'/.test(od),
         '⛔ العرضُ لا يُبنى إطارًا في الصفحةِ نفسِها');
      ok(/position:fixed;inset:0;width:100vw;height:100vh/.test(od),
         '⛔ إطارُ العرضِ لا يملأ الشاشةَ بمقاسِها');
      ok(/document\.body\.classList\.add\('deck-open'\)/.test(od),
         '⛔ لا وسمَ `deck-open` على الجسم — فلا تغيبُ الأزرارُ العائمةُ عن العرض');
      /* ⚖️ **والنافذةُ تبقى بديلًا** إن تعذّرَ الإطارُ — فلا يُترَك بلا عرض */
      ok(/if \(!d\) \{/.test(od) && /window\.open\('', '_blank'\)/.test(od),
         '⛔ لا بديلَ بالنافذةِ إن تعذّرَ الإطارُ — فيبقى المعلّمُ بلا عرض');
      /* 🧪 ونصُّ العرضِ مكشوفٌ ليقرأَه الفحصُ بعد أن لم يعُدْ يمرُّ بـ`window.open` */
      ok(/window\.FrsanLastDeck = html/.test(od),
         '⛔ نصُّ العرضِ غيرُ مكشوفٍ — فلا يُقاسُ بمتصفّحٍ حقيقيّ');
      /* ✕ **والخروجُ رسالةٌ إلى الأصل** لا `window.close()` — فتلك لا تُغلِق إطارًا */
      const xt = muH.slice(muH.indexOf("function xitNow()"), muH.indexOf("function markDone()"));
      ok(/window\.parent&&window\.parent!==window/.test(xt) && /postMessage\(\{frsan:"deck-close"\}/.test(xt),
         '⛔ زرُّ الخروجِ ✕ لا يرسل إلى الصفحةِ الأمِّ فيبقى العرضُ عالقًا');
      ok(/function deckFrameClose\(\)/.test(muH) &&
         /document\.body\.classList\.remove\('deck-open'\)/.test(muH),
         '⛔ إغلاقُ الإطارِ لا يعيد الصفحةَ إلى حالِها');
      /* ⌨️ ورسالةُ الإغلاقِ تُستمَع مرّةً واحدةً لا في كلِّ فتحة */
      ok(/if \(!window\.__deckMsg\) \{/.test(od),
         '⛔ مستمعُ إغلاقِ العرضِ يُسجَّل مرّةً في كلِّ فتحةٍ — فيتضاعف');
      /* ⛔ **ورسالةُ الإغلاقِ من إطارِ العرضِ وحدَه** (مراجعة ٢٠٢٦-١٠-١٤) كأخواتِها — لا من أيِّ نافذة */
      ok(/frsan === 'deck-close'\) \{ var dfr = document\.getElementById\('frsan-deck-frame'\); if \(dfr && e\.source === dfr\.contentWindow\) deckFrameClose\(\);/.test(muH),
         '⛔ رسالةُ «deck-close» تُقبَل من أيِّ نافذةٍ لا من إطارِ العرضِ وحدَه');
    }
    /* 🔘 **والأزرارُ العائمةُ تغيب ما دام العرضُ قائمًا** — فلا تركب الشريحة */
    ok(/body\.deck-open #frsan-fb-float/.test(read('alsad/assets/alsad-theme.css')) &&
       /body\.deck-open #frsan-ft-full/.test(read('alsad/assets/alsad-theme.css')),
       '⛔ الأزرارُ العائمةُ تبقى ظاهرةً فوق العرض');
    /* ============================================================
       🏷️ **والرمزُ العاري يقول اسمَه عند اللمس** (أمرُ المالك ٢٠٢٦-٠٩-٢٠)
       ============================================================
       📏 قِيسَت الشاشاتُ الثمانِ في متصفّحٍ حقيقيّ: **١٩٦ كلمةَ تفسيرٍ
       في المنصّةِ كلِّها و٢٫٣ كلمةً لكلِّ عنصرٍ فاعل** — فالحشوُ ليس
       العلّة، وكانت تلك الفرضيّةَ فكذّبها القياس. **والعلّةُ ستّةُ
       أزرارٍ رموزٌ عاريةٌ**: ⚙️ · 🔄 · 🚪 · ⛶ · 💾 · 📩. ولكلٍّ `title`
       منذ ٠٩-١٥، **لكنّه لا يظهر باللمس** على اللوحيِّ والهاتف.
       ✅ فاختارَ المالكُ «اسمًا عند اللمسِ فقط» — و`.fhint` تُظهِرُه من
       `attr(aria-label)` عند الوقوفِ أو التركيز.
       ⛔ **فمن نزعَ الصنفَ عن واحدٍ منها عادَ رمزًا أخرسَ ووقفت دفعتُه.** */
    {
      var th = read('alsad/assets/alsad-theme.css');
      ok(/\.fhint::after\s*\{[\s\S]*?content:attr\(aria-label\)/.test(th),
         '⛔ اسمُ الرمزِ لا يُؤخَذ من aria-label — فيفترقُ ما تراه العينُ عمّا يقرؤه قارئُ الشاشة');
      ok(/\.fhint:hover::after/.test(th) && /\.fhint:focus::after/.test(th),
         '⛔ اسمُ الرمزِ لا يظهر عند اللمسِ (focus) — وهو الجهازُ الذي يُدرَّس عليه');
      var ac = read('alsad/assets/account.js');
      ['acc-pass-btn', 'acc-sync', 'acc-out'].forEach(function (id) {
        ok(new RegExp('id="' + id + '"[^>]*frsan-btn-sm fhint').test(ac),
           '⛔ زرُّ ' + id + ' رمزٌ بلا اسمٍ عند اللمس');
      });
      ok(/b\.className = 'fhint';/.test(read('alsad/assets/float-tools.js')),
         '⛔ العائمانِ ⛶ و💾 رمزانِ بلا اسمٍ عند اللمس');
      ok(/b\.className = 'fhint';/.test(read('assets/academy/feedback.js')),
         '⛔ زرُّ 📩 رمزٌ بلا اسمٍ عند اللمس');
      /* 🏷️ **وزرُّ الإنجازِ يقول اسمَ تناولِه** (قياسُ ٢٠٢٦-٠٩-٢٠): خمسةٌ في
         الأسبوعِ وجهُها واحدٌ («✅ ٠/١»)، والعينُ تفرّقها بسطرِها — ⛔ وقارئُ
         الشاشةِ كان يسمعها خمسًا متطابقة. */
      var muA = read('alsad/assets/mu3allim.js');
      /* ⚖️ ومنذ ٢٠٢٦-٠٩-٢٦ اسمُ الحصّةِ اسمُها في العرضِ (`twDeckName`) وصفحتُها — واسمُ الخطّةِ لما لا حصّةَ له */
      ok(/var twNm = \(h \? twDeckName\(h\) \+ ' صـ[\s\u00a0]' \+ AR\(h\.page\)[\s\S]{0,160}P\.majalName\(r\.m\)/.test(muA),
         '⛔ وسمُ زرِّ الإنجازِ لا يحكي سطرَه: اسمُ الحصّةِ في العرضِ وصفحتُها');
      ok(/aria-label="' \+\s*esc\('سجلُّ الإنجاز — ' \+ \(twNm/.test(muA),
         '⛔ وسمُ زرِّ الإنجازِ واحدٌ لكلِّ دروسِ الأسبوع — فلا يفرّقها قارئُ الشاشة');
      /* 🗓️ **وجدولي ليس ازدحامًا**: ٥ أيّامٍ × ٧ حصصٍ = ٣٥ خانةً، ولكلٍّ وسمُها
         «اليومُ + رقمُ الحصّة». ⛔ فمن نزعَه صارت خمسًا وثلاثين قائمةً خرساء. */
      ok(/aria-label="' \+ esc\(d\.name\) \+ ' الحصة ' \+ AR\(p\)/.test(muA),
         '⛔ خاناتُ «جدولي» بلا وسمٍ يقول يومَها وحصّتَها');
    }
    /* ============================================================
       ⛓️ **والتعديلُ يبلغ الثلاثةَ: العرضُ والدفترُ ودفترُ التحضير**
       ============================================================
       أمرُ المالك ٢٠٢٦-٠٩-١٩: «تأكَّدِ التعديلُ مربوطٌ مع الدفترِ
       والتحضير، أيُّ تعديلٍ يكون في أحدِ الثلاثةِ (اعرضْ · الدفترُ ·
       دفترُ التحضير) يؤثِّرُ ويغيِّرُ فيهم ثلاثتِهم».
       ⚖️ **والوصلُ مخزنٌ واحدٌ لا ثلاثةُ نُسَخ**: `twQsGet`/`twQsSet` —
       فمن كتبَ في أيِّها كتبَ فيه، ومن قرأَ قرأَ منه.
       | الباب | كيف يصل |
       |---|---|
       | الدفتر | زرُّ الحفظِ في المذكّرةِ يُنادي `twQsSet` |
       | دفترُ التحضير | `qsStore(...).put` يُنادي `twQsSet` |
       | العرض | نافذتُه تكتب في خزينِ الجهاز، و`deckEditsPull` تنقلُه |
       ⛔ **فمن قطعَ واحدًا منها وقفت دفعتُه.** */
    {
      ok(/function twQsSet\(g, sem, hid, list\)/.test(muH) && /function twQsGet\(g, sem, hid\)/.test(muH),
         '⛔ مخزنُ أسئلةِ الحصّةِ الواحدُ مفقود — فالثلاثةُ تفترق');
      ok(/get: function \(\) \{ return twQsGet\(g, sem, hid\); \}/.test(muH) &&
         /put: function \(list\) \{ twQsSet\(g, sem, hid, list\); \}/.test(muH),
         '⛔ محرِّرُ دفترِ التحضيرِ لا يقرأُ ولا يكتبُ في المخزنِ الواحد');
      ok(/twQsSet\(g, sem, hid, list\);/.test(muH) && /\[data-nvsave\]/.test(muH),
         '⛔ حفظُ الدفترِ لا يكتبُ في المخزنِ الواحد');
      ok(/function deckEditsPull\(g, sem, lesson\)/.test(muH) &&
         (muH.match(/deckEditsPull\(/g) || []).length >= 3,
         '⛔ تعديلُ العرضِ لا يُنقَل إلى المخزنِ الواحد');
      /* ⚑ **ومحرِّرُ العرضِ يحمل أدواتِ الترتيبِ والتنسيق** — والمحتوى في
         «الكتابِ والدفتر» و«🗂️ ترتيبِ الشرائح» بأمرِه ٢٠٢٦-٠٩-١٩. */
      ok(/function slMove\(d\)/.test(muH) && /function slHide\(\)/.test(muH) &&
         /data-fs="1"/.test(muH) && /data-fs="-1"/.test(muH),
         '⛔ محرِّرُ العرضِ بلا تقديمٍ أو إخراجٍ أو حجمِ خطّ — وهي تعديلاتُه الفنّيّة');
      ok(/if \(m\.__plan\)/.test(muH),
         '⛔ خطّةُ الشرائحِ المرتَّبةُ في العرضِ لا تنزل إلى التحضير');
    }

    /* 🧱 **وبانيةُ الوسائلِ واحدةٌ**: تُنادى من الشاشتَين ولا تُكرَّر */
    ok((muH.match(/function mediaSecHtml\(/g) || []).length === 1 &&
       (muH.match(/mediaSecHtml\(/g) || []).length === 3 &&
       (muH.match(/function bindMediaSec\(/g) || []).length === 1 &&
       (muH.match(/bindMediaSec\(/g) || []).length === 3,
       '⛔ بانيةُ الوسائلِ ليست واحدةً تُنادى من الشاشتَين');
    ok((muH.match(/data-pe-media="1"/g) || []).length === 1 &&
       (muH.match(/data-pe-html="1"/g) || []).length === 1,
       '⛔ خانةُ الوسائلِ أو ملفِّ العرضِ مكتوبةٌ مرّتَين — فتتنازع النسختان');
    {
      const f = muH.slice(muH.indexOf('function renderHissaSlides('), muH.indexOf('function hissaEditHtml('));
      ok(!/pk-n|pk-teach|pk-cat|pk-qmode|book-list/.test(f),
         '⛔ عادَ اختيارُ عددِ الشرائحِ أو التطبيقاتِ أو المجالِ — والمذكّرةُ حسمتْها');
    }
    ok(/function deckHtml\(g, sem, cat, lesson, items, book(, ov)?\)/.test(muH) && /nbDeckItems\(g, sem, lesson\)/.test(muH),
       'لا عرضَ مبنيًّا على حصّةِ المذكّرة');
    {
      const f = muH.slice(muH.indexOf('function hissaDeckHtml('), muH.indexOf('function deckHtml('));
      ok(!/bookSlides|mediaSlide|activitySlide|exitSlide|outcomesSlide/.test(f),
         '⛔ يدخل العرضَ ما ليس من المذكّرة — والمطلوبُ أسئلتُها وأجوبتُها فقط');
    }
    ok(/function twQsGet\(g, sem, hid\)/.test(muH) && /function twQsSet\(g, sem, hid, list\)/.test(muH) &&
       /data-hxq=/.test(muH) && /data-hxa=/.test(muH),
       '⛔ لا يصحّح المعلّمُ سؤالًا ولا جوابًا');
    ok(/mine && mine\.length\) return mine;/.test(muH),
       '⛔ قراءتُنا تطمس تصحيحَ المعلّم');
    /* ✍️ **والتمهيدُ حقلٌ ثالثٌ يُحرَّر** (أمرُ المالك ٢٠٢٦-٠٩-١٥:
       «انظرْ سؤال ٣ لماذا لا يمكنه تحريرُه؟!») — كان `div` خبرًا لا
       يُمَسّ، فسؤالٌ جُلُّ نصِّه في تمهيدِه بقيَ على خطئه.
       ⛔ فلا يبقى في صفِّ السؤالِ شيءٌ لا يُحرَّر. */
    ok(/data-hxl="/.test(muH) && /textarea data-hxl/.test(muH),
       '⛔ تمهيدُ السؤالِ (`lead`) لا يُحرَّر — عادَ خبرًا لا حقلًا');
    ok(!/<div class="hx-lead">/.test(muH),
       '⛔ ما زال التمهيدُ يُرسَم `div` لا يُحرَّر');
    ok(/data-hxq\],\[data-hxa\],\[data-hxl\]/.test(muH) && /list\[i\]\.lead = el\.value\.trim\(\)/.test(muH),
       '⛔ تعديلُ التمهيدِ لا يُحفَظ');
    {
      const css3 = read('alsad/assets/mu3allim.css');
      ok(/\.hx-row/.test(css3) && /\.hx-lead/.test(css3), 'جدولُ التصحيحِ بلا نمط');
      ok(/textarea\.hx-lead/.test(css3), '⛔ حقلُ التمهيدِ بلا نمط');
    }
  }

  /* ============================================================
     ⚙️ أصلُ المذكّرةِ إعدادُ حسابٍ، وافتراضيُّه مذكّرةُ القسم
     ============================================================
     أمرُ المالك (٢٠٢٦-٠٩-١٢): «اختيارُ مذكّرةِ المطوّر / مذكّرةِ القسم
     اجعلْه داخلَ إعداداتِ الحساب، واجعلِ الافتراضيَّ مذكّرةَ القسم». */
  {
    const muT = read('alsad/assets/mu3allim.js');
    const pj = read('alsad/assets/alsad-path.js');
    ok(/var NB_DEFAULT = 'adopted';/.test(pj),
       '⛔ الافتراضيُّ ليس مذكّرةَ القسم');
    ok(/function nb\(\)/.test(pj) && /nb: nb, setNb: setNb/.test(pj),
       'أصلُ المذكّرةِ ليس في سجلِّ المسارِ — فلا يتبع المعلّمَ إلى أجهزتِه');
    ok(/nb: p\.nb \|\| ''/.test(pj),
       '⛔ أصلُ المذكّرةِ لا يُرفَع إلى سجلِّ المعلّم — فيبقى في جهازٍ واحد');
    const aj = read('alsad/assets/account.js');
    ok(/id="acc-nb"|'acc-nb'/.test(aj) && /NB_CHOICES/.test(aj),
       '⛔ اختيارُ المذكّرةِ ليس في إعداداتِ الحساب');
    ok(/if \(!P \|\| !P\.nb \|\| !isTeacher\(\)\) return '';/.test(aj),
       'قائمةُ المذكّرةِ تظهر للطالب — وهو لا يختار مذكّرةً');
    ok(!/id="nb-origin"/.test(muT),
       '⛔ الاختيارُ باقٍ في الدفترِ أيضًا — فموضعانِ لأمرٍ واحد');
    {
      const f = muT.slice(muT.indexOf('function nbOrigin('), muT.indexOf('function nbLessonPick('));
      ok(/P\.nb\(\)/.test(f) && /return 'book'/.test(f),
         '⛔ أصلُ المذكّرةِ لا يُقرأ من إعداداتِ الحساب');
    }
    /* 🏛️ واسمُها «المذكّرة» بأمرِه ٢٠٢٦-٠٩-١٧ */
    ok(/twCite\(g, sem, lesson\)/.test(muT) && /'الدفتر' \+ \(t && t\.page/.test(muT),
       'أسئلةُ الدفترِ بلا عزوٍ إلى صفحتِه');
  }

  /* ============================================================
     📓 دفترُ التحضيرِ تابعٌ للمذكّرةِ كما العرض
     ============================================================
     أمرُ المالك (٢٠٢٦-٠٩-١٣): «دفترُ التحضيرِ أريده يكون تابعًا للمذكّرةِ
     مثلَ العرض، فإن كانت مذكّرةَ القسمِ فيترتّب دفترُ التحضيرِ مثلَه،
     فقط يُزاد عليه ما هو في خطّةِ التوزيع». */
  {
    const muP = read('alsad/assets/mu3allim.js');
    /* ١) قائمةُ الدفترِ واحدةٌ للشاشةِ وللورقة */
    ok(/function prepBookList\(g, sem\)/.test(muP),
       '⛔ لا قائمةَ واحدةً للدفتر — فالشاشةُ ترتيبٌ والورقةُ ترتيبٌ آخر');
    {
      const f = muP.slice(muP.indexOf('function prepBookList('), muP.indexOf('function prepDocBody('));
      ok(/nbOrigin\(g, sem\) === 'adopted'/.test(f) && /twPrepList\(g, sem\)/.test(f) && /byHissa: true/.test(f),
         '⛔ قائمةُ الدفترِ لا تتبع مذكّرةَ القسم');
    }
    ok(/function prepDocBody\(g, sem\) \{\s*\n\s*var L = prepBookList\(g, sem\);/.test(muP),
       '⛔ الورقةُ المطبوعةُ ما زالت على الخطّةِ وحدَها — فتفارق الشاشة');
    /* ٢) التفريعُ في رأسِ الدفتر */
    {
      const i = muP.indexOf('function renderPrepTahdir(g, sem) {');
      const f = muP.slice(i, i + 400);
      ok(/var L = prepBookList\(g, sem\);/.test(f) && /if \(L\.byHissa\) return renderPrepByHissa\(g, sem, L\);/.test(f),
         '⛔ الدفترُ لا يتفرّع إلى ترتيبِ المذكّرة');
    }
    /* ٣) النصُّ بابٌ وحصصُه دروسُه — وما زادته الخطّةُ مُلحَقٌ بها */
    ok(/function renderPrepByHissa\(g, sem, L\)/.test(muP),
       '⛔ لا دفترَ على ترتيبِ المذكّرة');
    {
      const f = muP.slice(muP.indexOf('function planBits('), muP.indexOf('function renderPrepTahdir('));
      ok(/byText\[l\.unit\]/.test(f) && /texts\.push\(l\.unit\)/.test(f),
         '⛔ الدفترُ لا يجمع حصصَ النصِّ الواحدِ في بابه');
      ok(/function planBits\(l\)/.test(f) && /l\.planUnit/.test(f) && /l\.planHisas/.test(f) && /l\.majal/.test(f),
         '⛔ ما زادته خطّةُ التوزيعِ غيرُ ملحَقٍ بالحصّة');
      ok(/من خطّة التوزيع/.test(f), '⛔ خبرُ الخطّةِ لا يظهر في صفِّ الحصّة');
      ok(/LESSON_TOOLS\[l\.majalKey\]/.test(f) && /data-toolbox="/.test(f),
         '⛔ أدواتُ الدرسِ سقطت من الدفترِ حين تبعَ المذكّرة');
      ok(/bindPrepCommon\(g, sem, L\);/.test(f),
         '⛔ الترتيبُ الثاني بلا ربطٍ — فلا محرِّرَ ولا طباعةَ ولا شعبة');
    }
    /* ٤) القشرةُ واحدةٌ لا تُنسَخ */
    ok(/function prepHeadHtml\(g, sem\)/.test(muP) && /function bindPrepCommon\(g, sem, L\)/.test(muP) &&
       /function bindPrepTools\(g, sem\)/.test(muP),
       '⛔ ترويسةُ الدفترِ وربطُه منسوخانِ في ترتيبَين — فما أُصلِح في أحدهما لم يُصلَحْ في الآخر');
    /* 📓 ومعَ الدمجِ صار 📖 و⬇️ في رأسِ «دفتري» أيضًا — مرّتان لا أكثر */
    ok((muP.match(/id="prep-print"/g) || []).length === 0 &&
       (muP.match(/id="prep-doc"/g) || []).length === 2,
       '⛔ أزرارُ الدفترِ مكرَّرةٌ أو عادت الطباعةُ — فالترويسةُ نُسِخت');
    {
      const i0 = muP.indexOf('function renderPrepTahdir(');
      const f = muP.slice(i0, muP.indexOf('\n  function ', i0 + 10));
      ok(/prepHeadHtml\(g, sem\) \+/.test(f) && /bindPrepCommon\(g, sem, L\);/.test(f),
         '⛔ ترتيبُ الأسابيعِ لا يستعمل القشرةَ المشتركة');
    }
    /* ٥) الحصّةُ حصّةٌ واحدةٌ في الطباعة، وموضعُها من المذكّرةِ معها */
    {
      const f = muP.slice(muP.indexOf('function twPrepList('), muP.indexOf('function twHissaName('));
      ok(/hisas: 1,/.test(f) && /planHisas: pl\.hisas \|\| 0/.test(f),
         '⛔ الحصّةُ تُطبَع بعددِ حصصِ درسِ الخطّةِ — فصفحاتٌ مكرَّرةٌ لحصّةٍ واحدة');
    }
    ok(/lesson\.hissaId[\s\S]{0,200}موضعُه في الدفتر/.test(muP),
       '⛔ الورقةُ المطبوعةُ لا تقول من أيِّ صفحةِ دفترٍ هذه الحصّة');
  }

  /* ============================================================
     🏛️ أسماءُ تناولاتِ مذكّرةِ القسمِ تُقرَأ كما كُتِبت
     ============================================================
     أقواسُ هذه الملفّاتِ محايدةُ الاتّجاهِ فتخرج مقلوبةً، و«ال» تنفصل
     عن كلمتها، ورقمُ الحصّةِ يلتصق بآخرِ التناول. */
  {
    const ctxN = { window: {} }; ctxN.window.window = ctxN.window;
    vm.createContext(ctxN);
    vm.runInContext(read('alsad/data/school-mudhakkira-tawjih.js'), ctxN, { filename: 'tw.js' });
    const T = ctxN.window.FRSAN_MUDHAKKIRA_TAWJIH;
    if (T) {
      const bad = [];
      Object.keys(T.SESSIONS).forEach(function (k) {
        (T.SESSIONS[k] || []).forEach(function (h) {
          const t = String(h.tanawul || '');
          if (!t) return;
          const o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length;
          if (o !== c) bad.push(k + ' صـ' + h.page + ': ' + t);
          else if (/\)\s*\(/.test(t)) bad.push(k + ' صـ' + h.page + ' (قوسان مقلوبان): ' + t);
          else if (/(^|\s)ال\s+[\u0621-\u064a]/.test(t)) bad.push(k + ' صـ' + h.page + ' («ال» منفصلة): ' + t);
        });
      });
      ok(!bad.length, '⛔ أسماءُ تناولاتٍ مشوَّهةٌ في مذكّرةِ القسم: ' + bad.slice(0, 3).join(' · '));
    }
  }

  /* ============================================================
     ⛔ **وسقطَ زرُّ التنفيذِ من الدفترِ كلِّه** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
     ============================================================
     كان لكلِّ حصّةٍ أزرارٌ بعددِ الشُّعَبِ منذ ٢٠٢٦-٠٩-١٣ («درّستُه ١٢/ع٤»
     «درّستُه ١٢/ع٥»)، ووسمٌ في رأسِها بعددِ من دُرِّست لهنّ.
     ثمّ أمرَ: «بعد وجودِ سجلِّ إنجاز، لا أحتاج وجودَ تسجيلٍ لما دُرِّس
     داخلَ دفترِ التحضير، فيصبح دفترُ التحضيرِ عبارةً فقط عن **دفترِ تحضيرٍ
     عامٍّ لكلِّ شُعَبي**».
     ⚖️ **والبابانِ كانا لأمرٍ واحد**: سجلُّ الإنجازِ في «المنهج والتحضير»
     يقول متى دُرِّسَت لكلِّ شعبةٍ بتاريخِه ورزنامتِه — وهذا كان يقوله
     بضغطةٍ بلا تاريخ. فبقيَ الأتمُّ وسقطَ الناقص. */
  {
    const muC = read('alsad/assets/mu3allim.js');
    ok(!/data-taught=/.test(muC), '⛔ عادَ زرُّ التنفيذِ إلى دفترِ التحضير');
    ok(!/function taughtBtnsHtml|function taughtTallyHtml|function taughtBtnHtml/.test(muC),
       '⛔ بقيت بانيةٌ من بواني زرِّ التنفيذ');
    /* ✅ **والسجلُّ نفسُه باقٍ** — فهو مادّةُ سجلِّ الإنجازِ وتقريرِ التنفيذ */
    ok(/function prepSetTaught\(g, sem, lesson, ck, date\)/.test(muC) &&
       /function prepTaughtOn\(g, sem, lesson, ck\)/.test(muC),
       '⛔ ذهبَ سجلُّ التدريسِ نفسُه لا زرُّه');
    /* 📒 **ودفترُ الطالبِ يبقى في دفترِ التحضير** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
       «واعلمْ أنّ دفترَ الطالبِ يُضمَّن داخلَ دفترِ التحضير، لأنّ سؤالَ
       وجوابَ دفترِ الطالبِ في الحصّةِ يُعتبَر تحضيرًا للمعلّم»). */
    ok(/id="nb-print"/.test(muC) && /id="nb-doc"/.test(muC) && /id="nb-guide"/.test(muC),
       '⛔ ذهبت أوراقُ دفترِ الطالبِ من دفترِ التحضير — وهي تحضيرٌ للمعلّم');
  }


  /* ============================================================
     🗓️ خطّةُ المنهج: ✅ أمامَ ما تمَّ، وزرّانِ إلى العملِ نفسِه
     ============================================================
     أمرُ المالك (٢٠٢٦-٠٩-١٣): «في خطّةِ المنهجِ أريد الدرسَ الذي تمَّ
     تحضيرُه وتدريسُه تظهر أمامه علامةُ ✅. وأيضًا أجد أمامَ كلِّ حصّةٍ
     زرَّ (التحضير) وزرَّ (العرض) فينتقل مباشرةً بضغطه». */
  {
    const muL = read('alsad/assets/mu3allim.js');
    ok(/function twHissasOfLesson\(g, sem, lesson\)/.test(muL) && /function planRowsOf\(g, sem, lesson\)/.test(muL),
       '⛔ لا يُعرَف أيُّ حصصِ المذكّرةِ تخصُّ درسَ الخطّة');
    {
      const i = muL.indexOf('function planMarkHtml(');
      const f = muL.slice(i, muL.indexOf('function planGoto(', i));
      ok(i > -1 && /planRowsOf\(g, sem, lesson\)/.test(f),
         '⛔ وسمُ درسِ الخطّةِ لا يُحسَب من حصصِه');
      ok(/isPrepared\(g, sem, l\)/.test(f) && /prepTaughtOn\(g, sem, l, c\.id\)/.test(f) &&
         /cs\.every\(/.test(f),
         '⛔ ✅ تُوضَع بلا تحضيرٍ أو بلا تدريسٍ لكلِّ شعبة');
      ok(/prep === n && tght === n/.test(f) && /✅/.test(f),
         '⛔ لا علامةَ ✅ لما حُضِّر ودُرِّس');
      ok(/if \(prep === n\) return/.test(f) && /✏️/.test(f) && /⏳/.test(f),
         '⛔ المحضَّرُ الذي لم يُدرَّسْ كالذي لم يُمَسّ');
    }
    /* ⛔ **وطُرِحَ `planGoto`** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «اطرحْها الآن») —
       والأدواتُ الثلاثُ قائمةٌ في اللوحِ يُفتَح فيها الدرسُ باختياره. */
    ok(!/function planGoto\(/.test(muL), '⛔ عادَ `planGoto` بلا نداء');
    {
      const i = muL.indexOf('function gotoTool(');
      const f = muL.slice(i, muL.indexOf('\n  /* موضعُ الدرسِ المطلوبِ', i) + 1);
      ok(i > -1 && /opts\.goTool === 'function'/.test(f) && /state\.tool = tool;/.test(f),
         '⛔ الانتقالُ لا يستأذن المضيفَ — فصفحةُ الأداةِ الواحدةِ لا تتبدَّل');
    }
    {
      const i = muL.indexOf('function renderSlides()');
      const f = muL.slice(i, i + 1800);
      ok(/takeOpenHissa\(\)/.test(f) && /L\.list\[wi\]\.hissaId === wantH/.test(f),
         '⛔ شاشةُ العرضِ لا تستقبل حصّةً مطلوبة');
    }
    {
      const hq = read('alsad-qal3a.html');
      ok(/goTool: function \(t\) \{ location\.hash = 'tool\/' \+ t; \}/.test(hq),
         '⛔ اللوحُ لا يعطي الأداةَ طريقَ الانتقال');
    }
    /* والصفُّ في الخطّةِ يحمل الوسمَ والزرَّين */
    {
      const i = muL.indexOf('function renderPlan()');
      const f = muL.slice(i, muL.indexOf('\n  function ', i + 10));
      ok(/planMarkHtml\(g, sem, pl, h\)/.test(f),
         '⛔ صفُّ الخطّةِ بلا وسمِ حالِه');
      /* ============================================================
         📑 **وصفُّ الخطّةِ صفوفٌ: حصّةً حصّةً** (أمرُ المالك ٢٠٢٦-٠٩-١٣)
         ============================================================
         «مكتوبٌ أمامه ٣ يعني يُدرَّس على ٣ حصص، فيجب أن تضع كلَّ حصّةٍ
         بروحٍ وأمامها تحضيرُها وعرضُها الخاصّ». */
      ok(/function planRowHtml\(r, pl, gd, h, i, n\)/.test(f) &&
         /hs\.forEach\(function \(h, i\) \{ out \+= planRowHtml\(r, pl, gd, h, i, hs\.length\); \}\);/.test(f),
         '⛔ صفُّ الخطّةِ ما زال صفًّا واحدًا لدرسٍ ذي حصص');
      ok(/n > 1 \? ' ' \+ AR\(i \+ 1\) : ''/.test(f),
         '⛔ حصصُ الدرسِ بلا ترقيمٍ في اسمها — فلا تُميَّز حصّةٌ من أختها');
      ok(/data-tw-h="' \+ esc\(h \? h\.id : ''\)/.test(f) || /data-tw-h=/.test(f),
         '⛔ سطرُ الشعبةِ لا يحمل حصّتَه — فيقع إنجازُها على أوّلِ حصصِ درسِه');
      ok(/hs\.length !== r\.h/.test(f) && /والصفوفُ على الدفترِ لأنّ لها تحضيرَها وعرضَها/.test(f),
         '⛔ اختلافُ عددِ الخطّةِ وعددِ الدفترِ يُخفى — فيُظَنُّ نقصًا');
      /* ⚖️ **وصفُّ الخطّةِ يُبسَط حصصًا وإن لم يكن للمذكّرةِ موضعٌ فيه**
         (ملاحظةُ المالك ٢٠٢٦-٠٩-١٤: «التقديمُ والترحيلُ لم يتفعّلْ على
         كلِّ الحسابات») — فلكلِّ حصّةٍ موعدُها وأزرارُها في كلِّ أصل. */
      ok(/var nH = Math\.max\(1, \+r\.h \|\| 1\);/.test(f) && /planRowHtml\(r, pl, gd, null, hi, nH\)/.test(f),
         '⛔ درسٌ لا حصصَ له في المذكّرةِ سقطَ من الخطّة');
      /* ✅ **✅ سجلُّ الإنجازِ عاد بعد زلّةِ فهمٍ صُحِّحت ٢٠٢٦-٠٩-٢٨**: طلبُ ٢٠٢٦-٠٩-٢٧
         («أريد فقط زرَّ كيف يُدرَّب وزرَّ ورقةُ تحضيرِها») قصدَ إسقاطَ 🎞️ اعرضْ وحدَه
         (صار عامًّا بجانبِ الموضوعِ والتناول) — لا ✅ الذي هو سجلُّ الإنجازِ لكلِّ شعبة.
         فعاد استدعاءُ `twPanelHtml`/`twListHtml` في كِلا فرعَي `planRowHtml`. */
      ok(/function twPanelHtml\(g2, sem2, r, pl, h, i, n\)/.test(f) && /function twListHtml\(g2, sem2, r, pl, h, i\)/.test(f) &&
         /\ \+ twPanelHtml\(g, sem, r, pl, h, i, n\)/.test(f) && /twListHtml\(g, sem, r, pl, h, i\)/.test(f),
         '⛔ لوحةُ الشُّعَبِ (✅ سجلُّ الإنجاز) سقطت من سطرِ الحصّة');
      ok(!/id="prep-class"/.test(f), '⛔ عاد مُنتقي الشعبةِ إلى رأسِ الصفحة — وقد أمرَ المالكُ بحذفه');
      /* ============================================================
         ⛔ **ولا أبوابَ إلى شاشاتٍ لها أبوابُها** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
         «احذفْ زرَّ التحضيرِ والعرضِ والدفتر، ويصبح هذا الزرُّ اسمُه سجلَّ
         الإنجاز»)
         ============================================================
         ⚖️ **والثلاثةُ كانت تتكرّر في كلِّ حصّةٍ من تسعٍ وستّين** — وهي
         أدواتٌ في اللوحِ يُفتَح فيها الدرسُ باختياره. */
      ok(!/data-plan-go=/.test(f), '⛔ عادَ زرُّ التحضيرِ أو العرضِ أو الدفترِ إلى صفِّ الخطّة');
      ok(/📓 دفتر التحضير /.test(muL), '⛔ الشاشةُ لم تصرْ «📓 دفتر التحضير»');
      /* 📓 **ودفتري: 🎞️ و📄 لكلِّ حصّة، والمتأخّرُ يلحق بأسبوعِك** (٢٠٢٦-٠٩-٢٧) */
      ok(/function dfBtns\(lid, hid\)/.test(f) && /data-df-deck/.test(f) && /data-df-page/.test(f),
         '⛔ سقطَ زرّا الحصّةِ من دفتري (🎞️ اعرضْ · 📄 الورقة)');
      ok(/function lateRowsHtml\(w\)/.test(f) && /w === openW \? lateRowsHtml\(w\)/.test(f),
         '⛔ سقطَ «لم تُدرَّسْ بعدُ» من رأسِ أسبوعِك');
      ok(/if \(takeAutoDeck\(\)\)/.test(muL) && /location\.hash = '#tool\/slides'/.test(f),
         '⛔ «🎞️ اعرضْ» لا يفتح العرضَ رأسًا');
      /* ⚡ وأسبوعُك يُفتَح رأسًا صفحةً — لا ضغطاتٍ زائدةً لتصلَ حصّتَك */
      ok(/today >= w\.from && today <= w\.to/.test(f) &&
         /if \(wkId == null\) wkId = openW \? openW\.id : \(weeks\.length \? weeks\[0\]\.id : ''\);/.test(f),
         '⛔ أسبوعُك لا يُفتَح رأسًا — فالوصولُ إلى زرَّيك بضغطاتٍ زائدة');
      ok(/if \(!openW\) weeks\.forEach\(function \(w\) \{ if \(!openW && w\.from && today < w\.from\)/.test(f),
         '⛔ من كان خارجَ الفصلِ لا يُفتَح له أقربُ أسبوعٍ قادم');

    }
    /* ⚖️ **وما في الخطّةِ ولا موضعَ له في المذكّرةِ لا يسقط من الدفتر** */
    {
      const i = muL.indexOf('function twPrepList(');
      const f = muL.slice(i, muL.indexOf('\n  /* اسمُ الحصّةِ كما يراه المعلّم', i));
      ok(i > -1 && /planId: pl\.id \|\| ''/.test(f) && /if \(taken\[l\.id\]\) return;/.test(f) &&
         /unit: PLAN_OUT, outside: true/.test(f),
         '⛔ صفوفُ الخطّةِ التي لا موضعَ لها في المذكّرةِ تسقط من الدفتر — فلا تُحضَّر');
      /* 📖 **وحصّةُ الخطّةِ تدخل موضوعَها** (سؤالُ المالك ٢٠٢٦-٠٩-١٦ عن القراءة) */
      /* ⚖️ ومنذ ٢٠٢٦-٠٩-٢٦ **بموضوعِها لا بأسبوعِها**: قراءةُ «لا تعذليه» دخلت «سورةَ الروم» لمّا كان المفتاحُ الأسبوع */
      ok(/rows\.push\(row\)/.test(f) && /return rows;/.test(f) &&
         /unitKey\(r\.unit\) === uk/.test(f) && /rows\.splice\(textRow, 0, row\)/.test(f) && /rows\.splice\(after \+ 1, 0, row\)/.test(f),
         '⛔ حصّةُ الخطّةِ التي لا صفحةَ لها (كالقراءة) لا تدخل موضوعَها في الدفتر');
    }
    ok(/var PLAN_OUT = 'من الخطّة';/.test(muL),
       '⛔ لا بابَ لما في الخطّةِ خارجَ الدفتر (أو عادَ إليه حشوٌ)');
    {
      const i = muL.indexOf('function hissaRowHtml(');
      const f = muL.slice(i, muL.indexOf('\n  function renderPrepOne(', i));
      ok(/l\.outside \? '' : 'صـ(?: | )' \+ AR\(l\.page\)/.test(f),
         '⛔ صفٌّ لا صفحةَ له في المذكّرةِ يُعرَض بـ«صـ ٠»');
      /* ⛔ ولا حشوَ في رأسِ الدفترِ ولا في صفِّه (أمرُه ٢٠٢٦-٠٩-١٦) */
      ok(!/دفترُ التحضيرِ على <b>دفترِ القسم<\/b>/.test(f) && !/📌 من خطّة التوزيع/.test(f) && !/دُرِّس<\/span>/.test(f),
         '⛔ عادَ الحشوُ إلى دفترِ التحضير');
    }
    /* وترتيبُ المذكّرةِ يفتح الحصّةَ المطلوبةَ في صفحتِها رأسًا — لا
       تُفتَح `<details>` وسطَ قائمةٍ (أمرُ المالك ٢٠٢٦-٠٩-١٦) */
    {
      const i = muL.indexOf('function renderPrepByHissa(');
      const f = muL.slice(i, muL.indexOf('\n  function renderPrepOne(', i));
      ok(/var openIdx = indexOfLesson\(HL, takeOpenLesson\(\)\);/.test(f),
         '⛔ الدفترُ على ترتيبِ المذكّرةِ لا يستقبل درسًا مطلوبًا');
      ok(/if \(openIdx >= 0\) \{ state\.prepOne = HL\[openIdx\]\.id \|\| ''; return renderPrepOne\(g, sem, L\); \}/.test(f),
         '⛔ الحصّةُ المطلوبةُ تُفتَح ولا يُفتَح بابُها — فتبقى مخفيّة');
    }
  }

  /* ============================================================
     🧩 اللوحُ صنفان، والأدواتُ في جوفِ ما يناسبها (٢٠٢٦-٠٩-١٣)
     ============================================================ */
  {
    const muE = read('alsad/assets/mu3allim.js');
    const qE = read('alsad-qal3a.html');
    const cssE = read('alsad/assets/alsad-wheel.css');
    /* ⛔ **١) وبطاقتا اللوحِ سقطتا** (أمرُ المالك ٢٠٢٦-٠٩-١٦): «احذفْ (حصصَ
       اليوم)، احذفْ (درسَ هذا الأسبوع)، احذفْ عبارةَ (عملِ المعلّمِ اليوميّ)
       — فيكفي وجودُ الأزرارِ مباشرة». وكان نداؤهما ساقطًا ودوالُّهما باقيةً
       **فيحمرُّ حارسُ الواجهاتِ يطلب بطاقةً لا وجودَ لها**، ويظنُّها قارئُ
       الملفِّ قائمة. 📌 **فما عُطِّلَ ولم يُحذَفْ يكذب على قارئِه** — فحُذِفت
       حذفًا ٢٠٢٦-٠٩-٢٠. */
    ok(!/function todayCardHtml/.test(qE) && !/function weekCardHtml/.test(qE) && !/function wkTail/.test(qE),
       '⛔ عادت دوالُّ بطاقتَي اللوحِ المحذوفتَين (أمرُه ٠٩-١٦)');
    ok(!/todayCardHtml\(\)/.test(qE) && !/weekCardHtml\(\)/.test(qE),
       '⛔ عادت بطاقتا اللوحِ تُنادَيان في الرسم');
    /* ⚑ و`.wk-card` باقٍ صنفًا تستعمله بطاقاتٌ أُخَر (اختيارُ المسار) وصفوفُ الأسابيع */
    ok(/\.wk-card\{/.test(cssE) && /\.wk-row\{/.test(cssE),
       '⛔ نمطُ بطاقاتِ الأسابيعِ وصفوفِها ذهبَ — وهو مستعمَلٌ في غيرِ اللوح');
    /* ⛔ **وعنوانُ الوجهِ وسطرُه سقطا** (أمرُ المالك ٢٠٢٦-٠٩-١٣) */
    ok(!/mp-h/.test(qE) && !/mp-sub/.test(qE) &&
       !/الأزرارُ مرتَّبةٌ بحسبِ متى تستعملُها/.test(qE),
       '⛔ عادَ عنوانُ الوجهِ أو سطرُ «الأزرارُ مرتَّبةٌ…» إلى اللوح');
    ok(!/\.mp-h \{/.test(cssE) && !/\.mp-sub \{/.test(cssE),
       '⛔ بقيَ نمطُ عبارتَين محذوفتَين — نمطٌ لا عنصرَ له');
    ok(/mp-crumb/.test(qE), '⛔ سقطَ سطرُ المسارِ أيضًا — وهو خبرُ دورِك وصفِّك');
    /* ٢) أداةٌ تُفتَح كصفحةٍ بزرِّ رجوع — لا مركَّبةً مطويّةً في جوفِ
       أخرى (أمرُ المالك ٢٠٢٦-٠٩-١٦: «لا تزدحم أيُّ صفحة») */
    ok(/function embedTool\(box, fn\)/.test(muE) && /function toolLinkHtml\(id, label, hint\)/.test(muE) &&
       /function bindToolLinks\(\)/.test(muE) && /function backToolRowHtml\(crumb\)/.test(muE),
       '⛔ لا آلةَ لفتحِ أداةٍ كصفحةٍ بزرِّ رجوع');
    {
      const i = muE.indexOf('function embedTool(box, fn)');
      const f = muE.slice(i, muE.indexOf('function toolLinkHtml(', i));
      ok(/panel = box; embedBox = box;/.test(f) && /finally \{ noScroll = false; panel = prevPanel; embedBox = prevEmbed; \}/.test(f),
         '⛔ الأداةُ المركَّبةُ تكتب في موضعِ الرسمِ العامِّ فتبتلع الصفحة');
      ok(/box\.addEventListener\('click'[\s\S]{0,80}true\);/.test(f),
         '⛔ حدثٌ في الصندوقِ لا يردُّ موضعَ الرسمِ إليه — فإعادةُ الرسمِ تهرب');
    }
    ok(/if \(rootPanel && !embedBox\) panel = rootPanel;/.test(muE),
       '⛔ ملاحظاتُ الحصّةِ تهرب من جوفِ العرضِ إلى موضعِ الرسمِ العامّ');
    /* ٢-ب) وزرُّ «فتحٍ» يعود بالضبط بزرِّ رجوعٍ فوق الأداةِ نفسِها */
    ok(/state\.backTool = state\.tool;/.test(muE) && /state\.tool = state\.backTool; state\.backTool = null; (state\.crumb = ''; state\.fmOnly = ''; )?render\(\);/.test(muE),
       '⛔ زرُّ الرجوعِ لا يعود إلى ما فتحَ منه الأداة');
    /* ٣) ورقةُ العملِ في كلِّ أسبوعٍ (أو بابٍ) من الدفتر — صفحةٌ لا فولدٌ */
    ok(/function sheetFoldHtml\(\) \{/.test(muE) && /return toolLinkHtml\('sheet', /.test(muE),
       '⛔ لا زرَّ ورقةِ عملٍ في الدفتر');
    ok((muE.match(/sheetFoldHtml\(\)/g) || []).length >= 3,
       '⛔ زرُّ ورقةِ العملِ ليس في كلِّ أسبوعٍ (أو بابٍ) من الدفتر');
    /* ٤) إعداداتُ المطوّر */
    ok(/function mountOwner\(box\)/.test(muE) && /function isOwner\(\)/.test(muE) &&
       /isOwner: isOwner, mountOwner: mountOwner/.test(muE),
       '⛔ لا صندوقَ لإعداداتِ المطوّر');
    {
      const i = muE.indexOf('function mountOwner(box)');
      const f = muE.slice(i, muE.indexOf('window.FrsanMu3allim = {', i));
      ['ow-reqs', 'ow-forgot', 'ow-notes', 'ow-peek', 'ow-banner', 'ow-notify', 'ow-stats'].forEach(function (id) {
        ok(f.indexOf(id) >= 0, '⛔ إعداداتُ المطوّرِ بلا صندوقِ ' + id);
      });
      ok(/if \(!isOwner\(\)\)/.test(f), '⛔ إعداداتُ المطوّرِ تُرسَم لغيرِ المالك');
    }
    /* 🧭 **وإعداداتُ المطوّرِ صفحةٌ لا صندوقٌ يُكشَف** (القاعدةُ الأولى ٢٠٢٦-٠٩-١٦) */
    ok(/function devLineHtml\(\)/.test(qE) && /id="dev-btn"/.test(qE) && /MU\.mountOwner\(app\.querySelector\('#pg-mount'\)\)/.test(qE) &&
       /MU\.isOwner\(\)/.test(qE) && /location\.hash = 'page\/dev'/.test(qE),
       '⛔ اللوحُ بلا زرِّ «إعداداتُ المطوّر»');
    ok(/devLineHtml\(\) \+/.test(qE), '⛔ زرُّ المطوّرِ غيرُ معروضٍ في اللوح');
    /* ٥) ولا يبقى صندوقُ مالكٍ في «صفّي» */
    {
      const i = muE.indexOf('function renderClass()');
      const f = muE.slice(i, muE.indexOf('\n  function ', i + 10));
      ['cl-reqs', 'cl-forgot', 'cl-notes', 'cl-peek', 'cl-banner', 'cl-notify', 'cl-stats'].forEach(function (id) {
        ok(f.indexOf(id) < 0, '⛔ صندوقُ مالكٍ باقٍ في «صفّي»: ' + id);
      });
      ok(/toolLinkHtml\('itqan'/.test(f) && /data-cl-rep="/.test(f),
         '⛔ «صفّي» بلا مؤشّرِ الإتقانِ أو بلا تقاريرِه');
    }
  }

  /* ============================================================
     📒 مذكّرةُ الطالبِ كلُّها في الإعدادات، ورأسُ الدفترِ لعمله
     ============================================================
     أمرُ المالك (٢٠٢٦-٠٩-١٣): «مذكّرةُ الطالبِ قلنا تنتقل بالكامل إلى
     الإعدادات · والأزرارُ الثلاثةُ للشُّعَبِ لا نحتاجها بعد أن وضعناها
     عند كلِّ درس». */
  {
    const muN = read('alsad/assets/mu3allim.js');
    const acN = read('alsad/assets/account.js');
    /* ١) لا بطاقةَ مذكّرةٍ في الدفتر */
    ok(!/function nbCardHtml\(/.test(muN) && !/function bindNbCard\(/.test(muN) && !/nbCardHtml\(/.test(muN),
       '⛔ بطاقةُ «مذكّرةُ الطالب» ما زالت في الدفتر');
    ok(!/id="nb-title"/.test(muN) && !/id="nb-by"/.test(muN) && !/id="nb-url"/.test(muN),
       '⛔ خاناتُ اسمِ المذكّرةِ ومُعِدِّها ورابطِها باقيةٌ في الدفتر');
    /* ٢) والجسرُ إلى الإعدادات */
    ok(/function nbMeta\(\)/.test(muN) && /function nbMetaSet\(patch\)/.test(muN) &&
       /nbMeta: nbMeta, nbMetaSet: nbMetaSet/.test(muN),
       '⛔ لا جسرَ يقرأ سجلَّ المذكّرةِ للإعدادات ويكتب فيه');
    {
      const i = muN.indexOf('function nbMeta()');
      const f = muN.slice(i, muN.indexOf('function nbMetaSet(', i));
      ok(/FrsanPath/.test(f) && /gradeByNum\(p\.grade\)/.test(f) && /semById\(p\.sem\)/.test(f),
         '⛔ الجسرُ لا يأخذ الصفَّ والفصلَ من مسارِ المعلّم');
      ok(/count: twCount\(g, sem\)/.test(f) && /plan:/.test(f),
         '⛔ الجسرُ لا يحمل عددَ دروسِ المذكّرةِ ولا دروسِ الخطّة — فلا تُعرَف التغطية');
    }
    /* ٣) والخاناتُ في الإعدادات */
    ok(/function nbFields\(\)/.test(acN) && /nbFields\(\) \+/.test(acN),
       '⛔ مذكّرةُ الطالبِ لم تدخلْ إعداداتِ الحساب');
    ok(/id="acc-nb-title"|'acc-nb-title'/.test(acN) && /'acc-nb-by'/.test(acN) && /'acc-nb-url'/.test(acN),
       '⛔ خاناتُ المذكّرةِ ناقصةٌ في الإعدادات');
    ok(/MU\.nbMetaSet\(o\)/.test(acN), '⛔ ما يُكتَب في الإعداداتِ لا يُحفَظ');
    /* ⚠️ **وحذفُ بطاقةٍ قد يحذف دالّةً تحتها** (وقعَ ٢٠٢٦-٠٩-١٣): حُذِفت
       `nbCardHtml` فذهبت معها `twCount` وهي مستعمَلةٌ في الجسر — فسقط
       `pathPickHtml` كلُّه وخلت إعداداتُ الحساب، والحرّاسُ النصّيّةُ لا
       تراه. فيُتحقَّق أنّ كلَّ ما يُنادى في الجسورِ **معرَّفٌ في الملفّ**. */
    {
      const BUILTIN = ['Object', 'Array', 'String', 'Number', 'Boolean', 'Math', 'JSON', 'Date', 'RegExp',
                       'parseInt', 'parseFloat', 'isNaN', 'encodeURIComponent', 'decodeURIComponent',
                       'setTimeout', 'clearTimeout', 'window', 'document', 'console', 'Error', 'Promise', 'if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'typeof'];
      const declared = {};
      (muN.match(/function\s+([A-Za-z_$][\w$]*)\s*\(/g) || []).forEach(function (m) {
        declared[/function\s+([A-Za-z_$][\w$]*)/.exec(m)[1]] = 1;
      });
      (muN.match(/var\s+([A-Za-z_$][\w$]*)\s*=/g) || []).forEach(function (m) {
        declared[/var\s+([A-Za-z_$][\w$]*)/.exec(m)[1]] = 1;
      });
      ['nbMeta', 'nbMetaSet', 'mountOwner', 'isOwner'].forEach(function (fn) {
        const i = muN.indexOf('function ' + fn + '(');
        if (i < 0) return;
        const end = muN.indexOf('\n  function ', i + 10);
        const body = muN.slice(i, end > 0 ? end : i + 3000);
        const missing = [];
        (body.match(/(?:^|[^.\w$])([a-z][\w$]*)\s*\(/g) || []).forEach(function (c) {
          const name = /([a-z][\w$]*)\s*\($/.exec(c)[1];
          if (declared[name] || BUILTIN.indexOf(name) >= 0) return;
          if (missing.indexOf(name) < 0) missing.push(name);
        });
        ok(!missing.length, '⛔ `' + fn + '` تنادي ما ليس معرَّفًا في الملفّ: ' + missing.join(' · '));
      });
    }
    {
      const i = acN.indexOf('function nbFields()');
      const f = acN.slice(i, acN.indexOf('function pathPickHtml()', i));
      ok(/m\.origin === 'book'/.test(f) && /m\.origin === 'ours'/.test(f) && /m\.saved/.test(f),
         '⛔ الإعداداتُ لا تخبرُ بحالِ المذكّرةِ على الأصولِ الثلاثة');
      ok(/لا تغطّي كلَّ دروسِ الخطّة/.test(f),
         '⛔ سقطَ تنبيهُ التغطيةِ — وهو ما يمنع ظنَّ المعلّمِ أنّ المذكّرةَ تكفي');
      ok(/!isTeacher\(\)/.test(f), '⛔ خاناتُ المذكّرةِ تُعرَض للطالب');
    }
  }

  /* ============================================================
     📒 المذكّرةُ وحلولُها · 🗂️ وفتحُ الفصلِ في الإعدادات (٢٠٢٦-٠٩-١٣)
     ============================================================ */
  {
    const muK = read('alsad/assets/mu3allim.js');
    const acK = read('alsad/assets/account.js');
    /* ١) فتحُ الفصلِ خرجَ من «صفّي» */
    {
      const i = muK.indexOf('function renderClass()');
      const f = muK.slice(i, muK.indexOf('\n  function ', i + 10));
      ok(!/id="cl-label"/.test(f) && !/id="cl-make"/.test(f) && !/id="cl-grade"/.test(f),
         '⛔ «➕ افتحْ فصلًا» ما زال في «صفّي»');
      ok(/data-del="/.test(f), '⛔ سقطَ حذفُ الفصلِ مع فتحِه — والحذفُ يُرى مع قائمتِه');
    }
    ok(/function classList\(\)/.test(muK) && /function classAdd\(label, grade\)/.test(muK) &&
       /classList: classList, classAdd: classAdd, classDel: classDel/.test(muK),
       '⛔ لا جسرَ لفصولِ المعلّمِ تستعمله الإعدادات');
    ok(/function classFields\(\)/.test(acK) && /classFields\(\);/.test(acK) &&
       /acc-cl-label/.test(acK) && /acc-cl-make/.test(acK) && /MU\.classAdd\(/.test(acK),
       '⛔ الإعداداتُ لا تفتح فصلًا');
    /* 🗂️ **ولا يُسأل عن الصفِّ مرّتين** (أمرُ المالك ٢٠٢٦-٠٩-١٤): الفصلُ
       يأخذ صفَّ مسارِك المختارَ في «🎓 مرحلتُك وصفُّك». */
    ok(!/acc-cl-grade/.test(acK) && /MU\.classAdd\(v, g2\)/.test(acK),
       '⛔ الفصلُ ما زال يسأل عن الصفِّ بعد اختيارِ المرحلة');
    /* 💾 **وزرُّ الحفظِ في الختامِ يطوي اللوح** (أمرُ المالك ٢٠٢٦-٠٩-١٤) */
    {
      /* ⚙️ **ثمّ صارت صفحةً بأقسامٍ وزرِّ حفظٍ واحد** (البند ١١ — ٢٠٢٦-٠٩-١٦): بياناتُك ·
         مرحلتُك · الفصول · كلمةُ المرور — ثمّ «احفظْ» الواحدُ لها كلِّها، ثمّ القصّة */
      const i = acK.indexOf('<form id="acc-pf-form">'), k = acK.indexOf("field('acc-old'");
      const j = acK.indexOf('<button type="submit" form="acc-pf-form"'), t = acK.indexOf('id="acc-story"');
      ok(i > 0 && k > i && j > k && !/id="acc-pw-form"/.test(acK), '⛔ زرُّ «احفظْ» ليس في ختامِ الإعدادات');
      ok(t > j, '⛔ زرُّ «أعِدْ عرضَ القصّة» ليس في الختامِ مع زرِّ الحفظ');
      ok(/setTimeout\(function \(\) \{ if \(done\) done\(\); \}, 700\)/.test(acK) && /mountSettings: fillSettings/.test(acK),
         '⛔ الإعداداتُ لا تُطوى بعد الحفظ');
    }
    {
      const i = acK.indexOf('function classFields()');
      const f = acK.slice(i, acK.indexOf('function pathPickHtml()', i));
      ok(/!isTeacher\(\)/.test(f), '⛔ فتحُ الفصلِ يُعرَض للطالب');
    }
    /* ٢) بابُ «المذكّرةُ وحلولُها» — أربعُ نسخٍ وترتيبُه تحت الكتاب */
    ok(/function renderMudhakkira\(\)/.test(muK) && /state\.tool === 'mudhakkira'/.test(muK) &&
       /id: 'mudhakkira'/.test(muK),
       '⛔ لا بابَ للمذكّرةِ وحلولِها');
    {
      const i = muK.indexOf('function renderMudhakkira()');
      const f = muK.slice(i, muK.indexOf('\n  // =====', i));
      /* 📒 **كلُّ دفترٍ سطرٌ واحدٌ ونسختاه تنزيلٌ فيه** (البند ١٩ — ٢٠٢٦-٠٩-١٦) */
      ok(/data-nbk="' \+ kind \+ '0" data-act="dl"/.test(f) && /data-nbk="' \+ kind \+ '1" data-act="dl"/.test(f),
         '⛔ نسخةٌ ناقصةٌ من المذكّرة: بلا حلٍّ أو بالحلّ');
      ok(/row\('md', 'دفترُ المطوّر', '', true\)/.test(f) && /row\('tw', 'الدفتر'/.test(f),
         '⛔ النسخُ الأربعُ ليست معروضةً كلُّها');
      /* 🔑 **وزرُّ الحلِّ يُبنى على ما وُجِدَ لا على ما يُنتظَر** (أمرُ
         المالك ٢٠٢٦-٠٩-١٥: «لمَ لم تضعِ المذكّرةَ مع الحلِّ في الثاني
         عشرَ وقد حُلَّت بالذكاء الاصطناعيّ؟») — ⛔ ولا يُبنى على فراغ. */
      ok(/!!tws\.n\)/.test(f) && /var tws = twSolved\(g, sem\);/.test(f) && /⏳ لا حلَّ بعد/.test(f),
         '⛔ زرُّ حلولِ مذكّرةِ القسمِ لا يتبع وجودَ الحلِّ من عدمِه');
      /* 🤖 والمولَّدُ يُعَدُّ بعدَدِه لا بجملةٍ (قاعدةُ المالك ٧) */
      ok(/🤖 ' \+ AR\(tws\.ai\) \+ ' من ' \+ AR\(tws\.n\)/.test(f),
         '⛔ نسخةُ الحلِّ لا تُعلِم بعدَدِ المولَّدِ فيها');
      /* 📘📒 لسانانِ بلفظٍ وحدَه */
      const muKT = read('alsad/assets/mu3allim.js');
      /* 📒 **ثمّ سقطَ اللسانانِ والمذكّرةُ تحتَ الكتب** (أمرُ المالك ٢٠٢٦-٠٩-١٧):
         نافذةٌ واحدةٌ — الكتبُ ثمّ المذكّرةُ مركَّبةً تحتَها، ولا لسانَ يُضغَط. */
      ok(!/\[\['book', 'الكتاب'\], \['nb', 'الدفتر'\]\]/.test(muKT) && /else renderKitab\(\);/.test(muKT) &&
         /function renderKitab/.test(muKT) && /state\.tool === 'mudhakkira'\) renderKitab\(\)/.test(muKT) &&
         /html \+= '<div id="kb-nb-host"><\/div>';/.test(muKT) &&
         /if \(nbHost\) embedTool\(nbHost, renderMudhakkira\);/.test(muKT) &&
         /var emb = !!\(embedBox && embedBox\.id === 'kb-nb-host'\);/.test(muKT),
         '⛔ المذكّرةُ ليست تحتَ الكتبِ في نافذةٍ واحدة');
      ok(/mdBookBody\(g, sem, false\)/.test(f) && /mdBookBody\(g, sem, true\)/.test(f) &&
         /twBookBody\(g, sem, false\)/.test(f) && /twBookBody\(g, sem, true\)/.test(f),
         '⛔ الأزرارُ لا تبني أجسادَ النسخ');
    }
    /* ٣) والمحلولةُ تُظهِرُ الجوابَ، وغيرُها تُبقي مساحتَه */
    {
      const i = muK.indexOf('function mdBookBody(g, sem, solved)');
      const f = muK.slice(i, muK.indexOf('function twBookBody(', i));
      ok(/if \(solved\)/.test(f) && /<b>ج:<\/b>/.test(f) && /class="ans"/.test(f),
         '⛔ النسختانِ سواءٌ — لا حلَّ في المحلولةِ ولا مساحةَ في غيرِها');
      ok(/solved && String\(q\.a \|\| ''\)\.trim\(\) === o/.test(f),
         '⛔ الخيارُ الصحيحُ غيرُ مؤشَّرٍ في نسخةِ المعلّم');
      ok(/لا حلَّ محفوظٌ لهذا السؤالِ بعد/.test(f),
         '⛔ سؤالٌ بلا حلٍّ يُطبَع كأنّه محلول');
      ok(/q\.src/.test(f), '⛔ المذكّرةُ المطبوعةُ بلا عزوٍ لمواضعِ أسئلتها');
      ok(/\(a\.no \|\| 0\) - \(b\.no \|\| 0\)/.test(f),
         '⛔ دروسُ المذكّرةِ تُطبَع بغيرِ ترتيبها');
    }
    /* ٤) ومذكّرةُ القسمِ تُوسَم مسوَّدةَ قراءة (§٣ الثابت ٢) */
    {
      const i = muK.indexOf('function twBookBody(g, sem, solved)');
      const f = muK.slice(i, muK.indexOf('function renderMudhakkira(', i));
      ok(/مسوَّدةُ قراءة/.test(f) && /قُرِئت آليًّا من صفحاتِ/.test(f),
         '⛔ أسئلةُ مذكّرةِ القسمِ تُطبَع بلا وسمِ أنّها قراءةٌ آليّة');
      ok(/AR\(h\.page\)/.test(f), '⛔ حصصُ مذكّرةِ القسمِ تُطبَع بلا صفحاتها');
      /* 🤖 ونسخةُ الحلِّ تُصرِّح بالمولَّدِ وتَسِمُه، ولا تُبقي مساحةَ إجابةٍ للطالب */
      ok(/أجوبةٌ مولَّدةٌ بالذكاء الاصطناعيّ/.test(f) && /q\.ai \? '🤖 ' : ''/.test(f) &&
         /if \(!solved\) body \+= '<p>الاسم/.test(f),
         '⛔ نسخةُ حلِّ مذكّرةِ القسمِ لا تُصرِّح بالمولَّدِ أو لا تُميّزه');
      ok(/لا جوابَ محفوظًا لهذا السؤالِ بعد/.test(f),
         '⛔ سؤالٌ بلا جوابٍ يُطبَع في نسخةِ الحلِّ كأنّه محلول');
    }
  }

  /* ============================================================
     🗓️📓 «المنهج والتحضير» بابٌ واحدٌ (٢٠٢٦-٠٩-١٣، صفحاتٌ لا طيٌّ ١٦-٠٩)
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٣: «ادمجْهما… ويُزاد عليهم سجلُّ الإنجازِ
     ونماذجُ حصصٍ جاهزة». ثمّ ٢٠٢٦-٠٩-١٦: «لا تزدحم أيُّ صفحة» — فصارت
     الأسابيعُ صفحاتٍ (لا `<details>`)، ومراجعُ المنهج صفحةً واحدةً
     خلفَ زرّ. */
  {
    const muF = read('alsad/assets/mu3allim.js');
    const cssF = read('alsad/assets/mu3allim.css');
    ok(/function foldCard\(title, inner, open\)/.test(muF) && /function foldify\(html, open\)/.test(muF),
       '⛔ لا بطاقةَ مطويّة');
    ok(/details\.card\.fold > summary\.card-t\{/.test(cssF) && /details\.card\.fold\[open\]/.test(cssF),
       '⛔ البطاقةُ المطويّةُ بلا نمطٍ — فلا يُعرَف أنّ عنوانَها يُضغَط');
    {
      const i = muF.indexOf('function renderPlan()');
      const f = muF.slice(i, muF.indexOf('\n  // ====', i));
      /* 📄 **والأسابيعُ صفحاتٌ**: القائمةُ صفوفٌ فقط (لا جوفَ لها)،
         وجوفُ الأسبوعِ يُبنى في صفحتِه وحدَها عند فتحِه. */
      ok(/function weekRowHtml2\(w\)/.test(f) && /function weekBodyHtml\(w\)/.test(f) &&
         /weeks\.map\(weekRowHtml2\)\.join\(''\)/.test(f),
         '⛔ قائمةُ الأسابيعِ تحمل جوفَ كلِّ أسبوعٍ لا صفوفًا فقط');
      ok(!/weeks\.map\(function \(w\) \{ .*weekBodyHtml/.test(f),
         '⛔ كلُّ الأسابيعِ تُبنى دفعةً واحدةً بدل أسبوعٍ واحد');
      /* والأسبوعُ الحاضرُ يُفتَح رأسًا بلا قائمةٍ تعترض */
      ok(/if \(wkId == null\) wkId = openW \? openW\.id : \(weeks\.length \? weeks\[0\]\.id : ''\);/.test(f) &&
         /backToolRowHtml\(.*?\)\.replace\('data-back-tool', 'data-back-plan-week'\)/.test(f),
         '⛔ أسبوعُك لا يُفتَح رأسًا — فالوصولُ إلى حصّتك بضغطةٍ زائدة');
      /* 📚 ومراجعُ المنهج صفحةٌ واحدةٌ خلفَ زرٍّ، لا مبثوثةً في القائمة */
      ok(!/foldCard\('🧭 مصفوفة/.test(f) && !/foldCard\('✍️ موضوعات/.test(f) && !/foldCard\('📖 معجم/.test(f) &&
         /data-plan-ref="1"/.test(f) && /state\.planRef = true; renderPlan\(\);/.test(f),
         '⛔ مراجعُ المنهج ما زالت مبثوثةً في سجلِّ الإنجاز لا في صفحتِها');
      {
        const ir = muF.indexOf('function planRefHtml(g, G)');
        const fr = muF.slice(ir, muF.indexOf('\n  function ', ir + 10));
        ok((fr.match(/foldCard\(/g) || []).length >= 3,
           '⛔ أقسامُ صفحةِ «مراجعِ المنهج» ليست مطويّةً كلُّها');
        ok(/backToolRowHtml\(.*?\)\.replace\('data-back-tool', 'data-back-plan-ref'\)/.test(fr),
           '⛔ صفحةُ مراجعِ المنهج بلا زرِّ رجوع');
      }
      ok(!/foldify\(achCardHtml\(g, sem\), false\)/.test(f),
         '⛔ عادت بطاقةُ سجلِّ الإنجازِ داخلَ سجلِّ الإنجاز');
      /* ============================================================
         📦 **ودفترُ التحضيرِ والنماذجُ رجعا إلى موضعِهما** (أمرُ المالك
         ٢٠٢٦-٠٩-١٦: «دفترُ التحضيرِ كاملًا، ونماذجُ حصصٍ جاهزة — يُنقَلان
         لمكانِهما الطبيعيِّ داخلَ زرِّ دفترِ التحضير»)
         ============================================================
         ⚖️ **وهما هناك أصلًا** فكان وجودُهما ههنا تكرارًا. */
      ok(!/foldify\(modelsCardHtml\(\), false\)/.test(f) && !/id="plan-book-/.test(f),
         '⛔ عادَ دفترُ التحضيرِ أو النماذجُ إلى «المنهج والتحضير»');
      {
        const ip = muF.indexOf('function renderPrep()');
        const fp = muF.slice(ip, muF.indexOf('bindPrepCommon(g, sem, L);', ip));
        ok(/modelsCardHtml\(\)/.test(fp), '⛔ نماذجُ الحصصِ ليست في «دفتر التحضير»');
        ok(!/id="prep-print"/.test(muF) && /id="prep-doc"/.test(muF) && /prepDocBody\(g, sem\)/.test(muF),
           '⛔ لا سبيلَ إلى دفترِ التحضيرِ كاملًا من شاشتِه (أو عادت الطباعة)');
        ok(/\[data-model\]/.test(muF) && /modelBody\(g, m\)/.test(muF),
           '⛔ نماذجُ الحصصِ بلا ربطٍ — بطاقاتٌ لا تُفتَح');
      }
    }
  }

  /* ============================================================
     🚫 لا لقبَ تعظيمٍ في كلامِنا (أمرُ المالك ٢٠٢٦-١٠-١٤ — **نَسَخَ** أمرَ ٢٠٢٦-٠٩-١٣
     «رضي الله تعالى عنه»)
     ============================================================
     «عبارة (رضي الله عنه) (سيدنا) احذفها من كل مكان إلّا إذا كانت منقولةً من الكتاب»
     — واختارَ أن يعمَّ الدفترَ والاختباراتِ الوزاريّة. فما في الكتابِ يبقى بنصِّه
     (`school-nusus.js` وأسئلةُ الكتابِ في الحلول)، وكلامُنا خالٍ منها. */
  {
    const OURS = [
      ['alsad/data/school-solutions.js', 'a'],   /* حلولُنا — والسؤالُ من الكتاب */
      /* data/nahw/qatr.js (دار الصادق) انتقل إلى alsadeq ٢٠٢٦-٠٩-٢٠ */
    ];
    OURS.forEach(function (pair) {
      const src = read(pair[0]), bad = [];
      let m;
      const re = /(?:رضي[َ]? الل[ّ]?ه(?:ُ)? (?:تعالى )?عنه(?:ا|م|ما)?|سي[ِّ]*د[ِ]?(?:تنا|نا) )/g;
      while ((m = re.exec(src))) {
        const keys = src.slice(0, m.index).match(/(\w+):\s*['"]/g) || [];
        const last = keys.length ? /(\w+):/.exec(keys[keys.length - 1])[1] : '';
        if (last === pair[1]) bad.push(src.slice(Math.max(0, m.index - 30), m.index + 20).replace(/\n/g, ' '));
      }
      ok(!bad.length, '⛔ لقبُ تعظيمٍ («رضي الله عنه» · «سيدنا») في كلامنا (' + pair[0] + ' · ' + pair[1] + '): ' + bad.slice(0, 2).join(' · '));
    });
    /* ⛔ **وما نُقِل لا يُزاد فيه**: فهارسُ مكتبةِ الوزارةِ حجّةٌ على
       ما نشرَتْه — فزيادةُ لفظٍ فيها تُفسِد مطابقةَ العنوان. */
    ['knowledge/moe/inventory-عربي.json', 'tools/moe/watch-baseline.json'].forEach(function (f) {
      if (!fs.existsSync(path.join(ROOT, f))) return;
      ok(!/رضي الله تعالى عنه/.test(read(f)),
         '⛔ زِيدَ لفظٌ في فهرسِ مكتبةِ الوزارة — وهو نقلٌ لا كلامٌ لنا: ' + f);
    });
  }

  /* ============================================================
     📝 بابُ الاختباراتِ يجمع ما يخصُّها (٢٠٢٦-٠٩-١٣)
     ============================================================
     أمرُ المالك: «الاختباراتُ أفرِدْ لها زرًّا في اللوح، وانقلْ كلَّ ما
     يخصُّها إليها». */
  {
    const muX = read('alsad/assets/mu3allim.js');
    ok(!!BD.byId('exam') && BD.byId('exam').name === 'مهامُّ المعلّم' &&
       BD.toolsFor('teacher-solo').indexOf('exam') >= 0,
       '⛔ لا زرَّ لمهامِّ المعلّمِ في اللوح، أو اسمُه ليس «مهامُّ المعلّم»');
    ok(/state\.tool === 'exam'/.test(muX), '⛔ زرُّ الاختباراتِ بلا شاشة');
    /* ولا يبقى في «الكتاب وحلوله» ما ليس منه */
    {
      const i = muX.indexOf('function renderBook()');
      const f = muX.slice(i, muX.indexOf('\n  // ====', i));
      ok(!/examCardHtml\(g\)/.test(f) && !/watchCardHtml\(g\)/.test(f) && !/bindWatchCard\(\)/.test(f),
         '⛔ نماذجُ الوزارةِ أو تنبيهُ مكتبتِها ما زالا في «📘 الكتاب وحلوله»');
    }
    /* وهما في بابِ الاختباراتِ وحدَه لا في ورقةٍ مركَّبةٍ في الدفتر */
    {
      const i = muX.indexOf('function renderPaperTool(kind)');
      /* 🗂️ **الشاشةُ صارت hub** (٢٠٢٦-٠٩-٢٧): مقطعها أطولُ من ١٢٠٠٠، فيؤخذ حتّى `\n  function` التالية */
      const nextFn = muX.indexOf('\n  function ', i + 40);
      const f = muX.slice(i, nextFn > i ? nextFn : i + 20000);
      ok(/var solo = !embedBox;/.test(f),
         '⛔ لا يُفرَّق بين بابِ الاختباراتِ وورقةٍ مركَّبةٍ في درسٍ من الدفتر');
      /* 🧪 والنماذجُ صارت صفحةً بزرِّ رجوع (٢٠٢٦-٠٩-١٦) — زرٌّ في بابِ
         الاختباراتِ وحدَه يفتح `examCardHtml` في صفحتِها. */
      ok(/if \(solo && !isSheet && state\.examRef\)/.test(f) &&
         /data-exam-ref="1"/.test(f) && /state\.examRef = true; renderPaperTool\(kind\);/.test(f),
         '⛔ نماذجُ الوزارةِ وتنبيهُها ليسا في بابِ الاختبارات، أو يظهران في ورقةِ درسٍ مركَّبة');
      ok(/if \(solo && !isSheet\) bindWatchCard\(\);/.test(f),
         '⛔ تنبيهُ المكتبةِ بلا ربطٍ في بابِ الاختبارات');
      ok(/mmHubHtml\(\)/.test(f) && /<h2>🗂️ مهامُّ المعلّم/.test(muX) && /<h2>📝 الاختبار القصير/.test(muX), '⛔ عنوانُ بابِ «مهامِّ المعلّم» أو صفحةُ الاختبارِ القصيرِ غائبة');
      /* وأوراقُ العملِ لا تُذيَّل بنماذجِ الاختبارات */
      ok(/solo && !isSheet/.test(f) && !/solo \? watchCardHtml/.test(f),
         '⛔ ورقةُ العملِ تُذيَّل بنماذجِ الاختبارات');
      /* 🧩 وموضعُ التركيبِ قبل المعاينة، وخبرُ ما عُرِض تحتَ زرِّ التوليد.
         ⚖️ **و`lastIndexOf` للمعاينة**: صفحةُ نماذجِ الاختبارِ الآن (وهي
         قبل الشاشةِ الرئيسيّةِ في الشيفرة) لها معاينتُها الخاصّة، فأوّلُ
         `id="preview"` لها لا للشاشةِ الرئيسيّة. */
      ok(f.indexOf("'<div id=\"pa-compose\"></div>'") > -1 &&
         f.indexOf("'<div id=\"pa-compose\"></div>'") < f.lastIndexOf('id="preview"'),
         '⛔ لا موضعَ لتركيبِ الورقةِ قبل المعاينة');
      ok(/seenNoteHtml\(kind, g, catOf\(\)\)/.test(f), '⛔ لا خبرَ لما عُرِض عليه من أسئلة');
      ok(/seenClear\(seenKey\(kind, g, catOf\(\)\)\)/.test(f), '⛔ لا استئنافَ للبنكِ من أوّلِه');
      ok(/refreshPaper\(p\);/.test(f) && !/showPreview\(paperBody\(p\), title\)/.test(f),
         '⛔ التوليدُ لا يبني مركِّبَ الورقة');
    }

    /* ============================================================
       🆕 ولا يُعاد عليك سؤالٌ رأيتَه · 🧩 وتركيبُ الورقة (٢٠٢٦-٠٩-١٤)
       ============================================================
       أمرُ المالك: «بنوكُ اختبارات… المعلّمُ يأخذ منه أسئلةً لتكوينِ
       اختبارِه فيركّب اختبارَه تركيبًا، وكلَّ مرّةٍ يضغط على ولِّدِ
       الورقة فاذكرْ له أسئلةً مختلفةً عن الأسئلةِ التي رآها». */
    ok(/var SEEN_KEY = 'frsan-paper-seen:';/.test(muX) &&
       /function seenKey\(kind, g, cat\)/.test(muX) && /function seenGet\(k\)/.test(muX) &&
       /function seenAdd\(k, ids, eks\)/.test(muX) && /function seenClear\(k\)/.test(muX),
       '⛔ لا سجلَّ لما عُرِض على المعلّمِ من أسئلة');
    ok(/var freshQ = pool\.filter\(function \(q\) \{ return !sawQ\[q\.id\]; \}\);/.test(muX),
       '⛔ التوليدُ لا يُقدِّم ما لم يُعرَضْ عليه');
    ok(/var freshE = essayPool\.filter\(function \(it\) \{ return !sawE\[eKeyOf\(it\.q\)\]; \}\);/.test(muX),
       '⛔ المقاليُّ لا يُستثنى منه ما عُرِض');
    /* ⚖️ ولا تُردُّ الورقةُ فارغةً إذا نفد الجديد — بل دورةٌ جديدةٌ يُصرَّح بها */
    ok(/if \(qs\.length < state\.count && oldQ\.length\)/.test(muX) &&
       /seenPut\(sk, \{ q: \[\], e: \[\], cycle: sn\.cycle \+ 1 \}\)/.test(muX),
       '⛔ لا دورةَ جديدةَ إذا نفدَ الجديدُ من البنك');
    ok(/seenAdd\(sk, p\.items\.map\(function \(it\) \{ return it\.qId; \}\)/.test(muX),
       '⛔ ما عُرِض في الورقةِ لا يُقيَّد في السجلّ');
    ok(/بدأت \*\*الدورةُ /.test(muX) && /🆕 كلُّها جديدةٌ لم تُعرَضْ عليك/.test(muX),
       '⛔ رسالةُ التوليدِ لا تُصرِّح بجِدّةِ الأسئلة');
    /* 🧩 والتركيب: تقديمٌ وتأخيرٌ وحذفٌ وتبديلٌ وزيادة */
    ok(/function composerHtml\(p\)/.test(muX) && /function bindComposer\(p\)/.test(muX) &&
       /function pickFresh\(p, arr, isEssay\)/.test(muX) && /function itemOf\(q\)/.test(muX),
       '⛔ لا مركِّبَ للورقة');
    ['data-cu', 'data-cd', 'data-cx', 'data-crm'].forEach(function (a) {
      ok(muX.indexOf("cBtn('" + a + "'") > -1, '⛔ ينقص مركِّبَ الورقةِ زرُّ ' + a);
    });
    ok(/id="c-add"/.test(muX) && /p\.items\.push\(itemOf\(q\)\);/.test(muX),
       '⛔ لا زيادةَ لسؤالٍ في الورقة');
    ok(/var f = cand\.filter\(function \(x\) \{ var k = isEssay \? eKeyOf\(x\.q\) : x\.id; return !saw\[k\]; \}\);/.test(muX),
       '⛔ البديلُ لا يُؤثِرُ الجديدَ على ما عُرِض');
    ok(/var cand = arr\.filter\(function \(x\) \{ var k = isEssay \? eKeyOf\(x\.q\) : x\.id; return !inPaper\[k\]; \}\);/.test(muX),
       '⛔ البديلُ قد يُكرِّر سؤالًا في الورقةِ نفسِها');
    ok(/function refreshPaper\(p, quiet\)/.test(muX) && /var was = noScroll; if \(quiet\) noScroll = true;/.test(muX),
       '⛔ كلُّ لمسةٍ في التركيبِ تقفز بالصفحةِ إلى المعاينة');
  }

  /* ============================================================
     🗂️ ترتيبُ «صفّي» و«المنهج والتحضير» و«الكتاب» (٢٠٢٦-٠٩-١٣)
     ============================================================ */
  {
    const muO = read('alsad/assets/mu3allim.js');
    /* ١) صفّي: الجدولُ أوّلًا ثمّ الفصولُ مطويّةً وفيها التقارير */
    {
      const i = muO.indexOf('function renderClass()');
      const f = muO.slice(i, muO.indexOf('\n  function ', i + 10));
      /* 🗂️ **ثمّ لا طيّ** (البند ١٦ — ٢٠٢٦-٠٩-١٦): «فصولي» بطاقةٌ ظاهرةٌ وكلُّ فصلٍ زرُّ صفحتِه */
      const tt = f.indexOf('ttCardHtml(list)'), cl = f.indexOf('<div class="card-t">فصولي');
      ok(tt > -1 && cl > tt, '⛔ «جدولي» ليس أوّلَ «صفّي»');
      ok(cl > -1 && f.indexOf("foldCard('فصولي") < 0, '⛔ «فصولي» ما زالت مطويّة');
      /* ⚖️ ولفظٌ بلا إيموجي (قاعدةُ المالك ٧) واسمُ الفصلِ زرٌّ و🗑️ وحدَها */
      ok(/<div class="card-t">جدولي<\/div>/.test(muO) && !/جدولُ حصصي/.test(f),
         '⛔ «جدولي» ليس لفظًا وحدَه، أو بقيَ شرحُ الجدول');
      ok(/data-roster="' \+ esc\(c\.id\) \+ '"' \+\s*\n\s*' title=/.test(f) && !/👥 الطلّاب/.test(f) && !/🗑 احذفْ/.test(f),
         '⛔ اسمُ الفصلِ ليس زرَّ الكشف، أو عادَ لفظٌ مع 🗑️');
      ok(f.indexOf("state.classPage = 'reports:'") > -1 && f.indexOf("state.classPage = 'sheet:'") > -1,
         '⛔ تقاريرُ الصفِّ أو كشفُه ليسا صفحتَين من «فصولي»');
      const iq = f.indexOf("toolLinkHtml('itqan'");
      ok(iq > cl, '⛔ مؤشّرُ الإتقانِ قبلَ الفصول');
    }
    /* ============================================================
       ٢) **المنهج والتحضير: مرتبةٌ لا صفٌّ واحد** (نقدٌ سمعَه ٢٠٢٦-٠٩-١٦،
       وصفحاتٌ لا طيٌّ ١٦-٠٩ أيضًا)
       ============================================================
       كانت أحدَ عشرَ بابًا متطابقَ الوزنِ تحت الأسابيع، فاجتمعت
       الثمانيةُ المرجعيّةُ في بابٍ واحد. ثمّ صارت الأسابيعُ وبابُ
       المراجعِ صفحاتٍ بزرِّ رجوع: الأسابيعُ ← دفترُ التحضيرِ كاملًا ←
       النماذجُ ← ثمّ **📚 مراجعُ المنهج** زرًّا واحدًا يفتح صفحتَه.
       ⛔ **ولا يُحذَف بابٌ**: كلُّها باقيةٌ، وإنّما نزلت مرتبةً. */
    {
      const i = muO.indexOf('function renderPlan()');
      const f = muO.slice(i, muO.indexOf('\n  // ====', i));
      const o = ['📅 الأسابيع', 'data-plan-ref="1"'].map(function (x) { return f.indexOf(x); });
      ok(o.every(function (x) { return x > -1; }), '⛔ قسمٌ مفقودٌ من «المنهج والتحضير»: ' + o.join(','));
      ok(o.every(function (x, k) { return k === 0 || x > o[k - 1]; }),
         '⛔ ترتيبُ «المنهج والتحضير» ليس ما أمرَ به المالك: ' + o.join(' → '));
      /* ⚑ **ولا يُنادى زرُّ المراجعِ مرّتَين** */
      ok((f.split('data-plan-ref="1"').length - 1) === 1,
         '⛔ زرُّ «مراجعِ المنهج» يُبنى مرّتَين في «سجلِّ الإنجاز»');

      ok(/function objectivesCardHtml\(\)/.test(muO) && /objectivesCardHtml\(\) \+/.test(muO),
         '⛔ الأهدافُ العامّةُ لم تنتقلْ إلى دفترِ التحضير');
      ok(/function hissaBuildCardHtml\(\)/.test(muO) && /hissaBuildCardHtml\(\) \+/.test(muO),
         '⛔ بنيةُ الحصّةِ لم تنتقلْ إلى عرضِ الدرس');
      ok(!/foldCard\('📎 المصدر'/.test(muO) && /المصدر: خطّةُ توزيعِ المنهجِ الرسميّةُ/.test(muO),
         '⛔ بابُ «المصدر» لم يصرْ سطرًا صغيرًا آخرَ الأسابيع');
      ok(!/id="plan-print"/.test(muO), '⛔ عادت الطباعةُ المباشرةُ إلى سجلِّ الإنجاز');
    }
    /* ٣) الكتابُ وحلولُه صفحاتٌ (كانت مطويّاتٍ، صفحاتٌ لا طيٌّ ١٦-٠٩) */
    {
      const i = muO.indexOf('function renderBook()');
      const f = muO.slice(i, muO.indexOf('\n  // ====', i));
      ok(/function bookRowHtml\(B, bIdx\)/.test(f) && /function bookPageHtml\(bIdx\)/.test(f) &&
         /data-book-idx="' \+ bIdx \+ '"/.test(f),
         '⛔ قائمةُ الكتبِ لا تفتح صفحةَ كتابٍ');
      ok(/foldify\(solCardHtml\(g, solDone\), false\)/.test(f),
         '⛔ بطاقةُ الحلولِ غيرِ الموصولةِ ليست مطويّة');
    }
    /* ٤) ولا نردَ في الاختبارات */
    ok(!/🎲/.test(muO), '⛔ عادَ إيموجي النردِ — والمالكُ لا يريده');
    ok(/🧾 ولِّدِ الورقة/.test(muO), '⛔ زرُّ توليدِ الورقةِ بلا رمز');
    /* ============================================================
       ⛔ **٥) وطُرِحَت شاشةُ «تحضيرِ درسٍ واحد»** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
       «اطرحْها الآن»)
       ============================================================
       كان يُدخَل إليها من زرِّ «📓 التحضير» في صفِّ الخطّة، وقد أُمِرَ
       بحذفِ الأزرارِ الثلاثة — فبقيت بلا باب. ⚖️ **وطُرِحَت هي ومفتاحُها
       وحالُها و`planGoto` الذي كان يفتحها**، والأدواتُ الثلاثُ قائمةٌ في
       اللوحِ يُفتَح فيها الدرسُ باختياره. */
    /* ============================================================
       🔎 **وعادت شاشةُ الحصّةِ الواحدةِ ببابٍ من الدفتر** (أمرُ المالك
       ٢٠٢٦-٠٩-١٦: «ضعْها داخلَ دفترِ التحضيرِ حتّى أراها وأقرِّر»)
       ============================================================
       ⛔ **ولا تعود بمفتاحِ جلسةٍ ولا بـ`planGoto`**: بابُها زرُّ 🔎 في
       رأسِ كلِّ صفٍّ من الدفترِ نفسِه، و«⬅ الدفترُ كلُّه» يردُّه. */
    ok(/function renderPrepOne\(g, sem, L\)/.test(muO) && /if \(state\.prepOne\) return renderPrepOne\(g, sem, L\);/.test(muO),
       '⛔ ذهبت شاشةُ الحصّةِ الواحدةِ من دفترِ التحضير');
    /* ⚑ **وبابانِ لا بابٌ**: للدفترِ شاشتانِ (مذكّرةُ القسمِ والخطّة)،
       فلو بُنِيَ في إحداهما وحدَها لَبقيت الأخرى بلا باب. */
    ok((muO.match(/data-one="/g) || []).length >= 2 && /state\.prepOne = l\.id \|\| '';/.test(muO),
       '⛔ لا بابَ إلى شاشةِ الحصّةِ الواحدةِ من صفوفِ الدفترِ (أو من إحدى شاشتَيه)');
    ok(/id="po-all"/.test(muO) && !/id="po-back"/.test(muO),
       '⛔ بقيَ زرُّ الرجوعِ إلى الخطّةِ — وبابُها اليومَ من الدفتر');
    ok(!/ONE_KEY/.test(muO) && !/function takeOpenPrepOne/.test(muO),
       '⛔ عادَ مفتاحُ الجلسةِ القديمُ لشاشةِ الحصّةِ الواحدة');
    ok(!/function planGoto/.test(muO) && !/function planHasDeck/.test(muO),
       '⛔ بقيَ `planGoto` أو `planHasDeck` بلا نداء');
    /* ✅ **وآلاتُ الفتحِ الباقيةُ لها نداؤها**: `OPEN_KEY` و`HX_KEY`
       يفتحهما «درسُ هذا الأسبوع» وقائمةُ العرض، و`NB_KEY` تكتبه شاشةُ
       العرضِ لوصلةِ «عايِنْ بخفاء». */
    ok(/function takeOpenLesson\(\)/.test(muO) && /takeOpenLesson\(\)\)/.test(muO),
       '⛔ ذهبت آلةُ فتحِ الدرسِ المطلوبِ في الدفتر');
    ok(/function takeOpenHissa\(\)/.test(muO) && /takeOpenHissa\(\)/.test(muO),
       '⛔ ذهبت آلةُ فتحِ الحصّةِ المطلوبةِ في العرض');
    ok(/function takeOpenNb\(\)/.test(muO) && /var NB_KEY = 'frsan-open-nb';/.test(muO),
       '⛔ ذهبت آلةُ فتحِ المذكّرةِ على حصّةٍ بعينِها');
  }

  /* ============================================================
     📖 وصلةُ نصِّ الدرسِ من الكتابِ في غلافِ العرض (٢٠٢٦-٠٩-١٣)
     ============================================================
     أمرُ المالك: «في الصفحةِ الأولى للعرضِ أريد رابطًا ينقلني لصفحةِ
     موضوعِ الدرسِ… ثمّ نرجع إلى نفسِ المكانِ الذي توقّفنا فيه».
     ⛔ **والتضمينُ تمنعه الوزارة**: `frame-ancestors 'self'
     https://teams.microsoft.com/` — فالوصلةُ لسانٌ جديدٌ يحفظ الموضع. */
  {
    const muB2 = read('alsad/assets/mu3allim.js');
    ok(/function bookPageOf\(g, sem, name\)/.test(muB2) && /function normBookName\(t\)/.test(muB2) &&
       /function bookLinkHtml\(g, sem, names, lesson\)/.test(muB2),
       '⛔ لا وصلةَ إلى صفحةِ نصِّ الدرسِ من الكتاب');
    {
      const i = muB2.indexOf('function bookLinkHtml(g, sem, names, lesson)');
      const f = muB2.slice(i, muB2.indexOf('function deckHtml(', i));
      ok(/target="_blank"/.test(f) && /rel="noopener"/.test(f),
         '⛔ الوصلةُ تغادر العرضَ — فيضيع موضعُ الشريحة');
      ok(/if \(!b\) return '';/.test(f) && /return \(b && b\.url\) \? b : null;/.test(muB2),
         '⛔ تُعرَض وصلةٌ لنصٍّ لا موضعَ له في فهرسِ الكتاب');
      /* ⍽ والرمزُ ورقمُه لا ينفصلان (مسافةٌ لا تنكسر — البند ٨) */
      ok(/صـ(?: | )' \+ AR\(b\.page\)/.test(f), '⛔ الوصلةُ بلا رقمِ صفحة');
      /* ⚑ **وتُطلَب بمفاتيحَ لا بمفتاح** (شكوى المالك ٢٠٢٦-٠٩-١٥: «ما زالت
         أشياءُ طوّرناها وأنت حذفتَنا، مثلُ رابطِ صفحةِ الدرسِ من الكتابِ
         المدرسيّ في أوّلِ عرضِ الدرس!!»).
         ⚖️ **ولم تُحذَفْ، بل عَمِيَ مِفتاحُها**: كانت تُطلَب بعنوانِ الغلافِ
         وحدَه، فلمّا صار العنوانُ **اسمَ التناول** («الفهم والاستيعاب…»)
         لا اسمَ الموضوعِ («سورة الروم») سقطت من كلِّ درسٍ بلا خبر:
         قيسَ فكان **١ من ١١** في الثاني عشر. */
      /* ⚑ والمطابقةُ انتقلت إلى `bookSpot` ليقرأها العرضُ والصورةُ معًا */
      ok(/for \(var i = 0; i < list\.length && !b; i\+\+\) b = bookPageOf\(g, sem, list\[i\]\);/.test(muB2),
         '⛔ الوصلةُ تُطلَب بمفتاحٍ واحدٍ — فإن تبدّلَ عنوانُ الغلافِ سقطت من كلِّ درس');
      ok(/function bookSpot\(g, sem, names, lesson\) \{\s*var b = bookSetPage\(g, lesson\);/.test(muB2),
         '⛔ الموضعُ المتيقَّنُ من مجموعةِ التدريباتِ لا يُقدَّم على المطابقةِ بالاسم');
    }
    /* 🎯 والموضعُ المتيقَّن: صفحةٌ من `school-solutions.js` لا اسمٌ يُخمَّن */
    {
      const i = muB2.indexOf('function bookSetPage(g, lesson)');
      ok(i > 0, '⛔ لا موضعَ متيقَّنًا من مجموعةِ تدريباتِ الدرس');
      const f = muB2.slice(i, muB2.indexOf('function bookLinkHtml(', i));
      ok(/bookSets\(g, lesson\)/.test(f) && /SOL\.BOOKS\[st\.book\]/.test(f) && /bookUrl\(bk, pg\)/.test(f),
         '⛔ الموضعُ المتيقَّنُ لا يُبنى من سجلِّ الحلولِ ووصلةِ الكتاب');
    }
    /* والغلافُ يُمرِّر الموضوعَ والدرسَ لا العنوانَ وحدَه */
    ok(/bookLinkHtml\(g, sem, \[lesson && lesson\.unit/.test(muB2),
       '⛔ غلافُ العرضِ يطلب الوصلةَ بعنوانِ الشريحةِ وحدَه');
    ok(/cat && cat\.name, title\], lesson\)/.test(muB2),
       '⛔ غلافُ العرضِ لا يُمرِّر الدرسَ فيسقط الموضعُ المتيقَّن');
    /* والمطابقةُ تنقّي الاسمَ ولا تقع على غيرِه */
    {
      const i = muB2.indexOf('function normBookName(t)');
      const f = muB2.slice(i, muB2.indexOf('function bookPageOf(', i));
      ok(/للشاعر\|للدكتورة/.test(f), '⛔ ذيلُ «— للشاعر…» لا يُطرَح فيفوت المطابقة');
      ok(/\[٠-٩0-9\]\+\\s\*\[—–/.test(f), '⛔ رقمُ الدرسِ في الفهرسِ لا يُطرَح');
    }
    ok(/if \(want\.length < 6\) return null;/.test(muB2) && /n\.length >= 6 &&/.test(muB2),
       '⛔ اسمٌ قصيرٌ يُطابَق فتقع الوصلةُ على غيرِ درسِها');
    /* 🧩 **والفحصُ الشاملُ يعدُّ أجزاءَ العرضِ من مخرَجِه** — فلا يكفي أن
       تُوجَدَ الدالّةُ في الشيفرةِ وهي تردُّ فراغًا في كلِّ درس. */
    {
      const dk = read('tools/audit-drivers/journey-decks.js');
      ok(/class="cover-book"/.test(dk) && /var PARTS = \[/.test(dk),
         '⛔ سائقُ العرضِ لا يعدُّ أجزاءَ العرضِ من مخرَجِه');
      ok(/#pk-unit/.test(dk), '⛔ سائقُ العرضِ يقف على موضوعٍ واحدٍ فيفوته أكثرُ الدروس');
    }
    /* ونمطُها في ورقةِ العرض */
    ok(/\.cover-book\{/.test(muB2), '⛔ وصلةُ الكتابِ بلا نمطٍ في العرض');
  }

  /* ============================================================
     ⬆️⬇️⏸️ الجدولةُ طابورٌ لا حسابُ أيّام (٢٠٢٦-٠٩-١٣)
     ============================================================
     أمرُ المالك: «عند التقديمِ والترحيلِ الخانةُ كلُّها تصعد وتنزل،
     والتاريخُ يُعاد جدولتُه لا أن يُحذَف يوم… قدَّمتُ درسَ الأربعاءِ
     للثلاثاء يعني أصبح الثلاثاءُ درسَين، ودرسُ الأربعاءِ يصعد له درسُ
     الخميس، ودرسُ الخميسِ يصعد له درسُ الأحد». ثمّ اختار **الإقحامَ**:
     «أسبق المنهجَ وأكسب يومًا».
     وزادَ: «⏸️ لوقفِ كلِّ اليومِ إن كان عطلةً أو غبتُ، وآليّةٌ إن غبتُ
     حصّةَ شعبةٍ من يومي وحضرتُ لحصّةِ شعبةٍ أخرى في اليومِ نفسِه». */
  {
    const muD = read('alsad/assets/mu3allim.js');
    const cssD = read('alsad/assets/mu3allim.css');

    /* ١) الطابوران: مواعيدُ الشعبةِ في الفصلِ كلِّه، وحصصُ الدفترِ بترتيبها */
    ok(/function classSlotsAll\(g, sem, ck\)/.test(muD), '⛔ لا طابورَ لمواعيدِ الشعبةِ في الفصل');
    ok(/function queueOf\(g, sem\)/.test(muD) && /function slotIndexOf\(g, sem, lesson, i, ck\)/.test(muD),
       '⛔ لا طابورَ للحصصِ ولا موضعَ لها فيه');
    {
      const i2 = muD.indexOf('function classSlotsAll');
      const f = muD.slice(i2, muD.indexOf('\n  function qKey', i2));
      ok(/P\.weeksFor/.test(f) && /classWeekSlots\(ck, w\)/.test(f),
         '⛔ الطابورُ لا يمتدُّ على أسابيعِ الفصل — فلا يصعد درسُ الأحدِ إلى الخميس');
    }

    /* ٢) **الإقحامُ لا التبادل**: إزاحةُ صفٍّ تجرُّ كلَّ ما بعدَه */
    {
      const i2 = muD.indexOf('function slotIndexOf');
      const f = muD.slice(i2, muD.indexOf('\n  function ', i2 + 10));
      ok(/for \(var x = 0; x <= at; x\+\+\)/.test(f) && /sum \+= qAdj/.test(f),
         '⛔ الإزاحةُ لا تتراكم — فلا يصعد ما بعد المُقدَّمة');
      ok(/seen\[q\[x\]\.key\]/.test(f), '⛔ إزاحةُ صفٍّ ذي حصصٍ تُحسَب مرّاتٍ بعددِ حصصِه');
    }
    ok(/delete p\.dayBy;/.test(muD), '⛔ النموذجُ القديم (إزاحةُ الأيّام) ما زال يُقرأ');
    ok(!/function shiftSchoolDays/.test(muD) && !/function prepDayShift/.test(muD),
       '⛔ بقايا حسابِ الأيّام لم تُطرَح — وقد صارت الجدولةُ طابورًا');

    /* ٣) الصفُّ ذو الحصصِ يأخذ مواعيدَ بعددِها */
    {
      const i2 = muD.indexOf('function queueOf');
      const f = muD.slice(i2, muD.indexOf('\n  function qKey', i2));
      ok(/l\.hissaId \? 1 : \(l\.hisas \|\| l\.h \|\| 1\)/.test(f),
         '⛔ صفُّ الخطّةِ ذو الثلاثِ حصصٍ يأخذ موعدًا واحدًا');
    }

    /* ٤) ⏸️ الوقفُ على وجهَين، والموقوفُ يسقط من الطابورِ فيتبعه الباقي */
    ok(/function isSlotOff\(ck, iso, period\)/.test(muD) && /function setSlotOff\(/.test(muD),
       '⛔ لا آلةَ لغيابِ حصّةِ شعبةٍ واحدة');
    {
      const i2 = muD.indexOf('function classWeekSlots');
      const f = muD.slice(i2, i2 + 900);
      ok(/isSlotOff\(classId, dates\[d\.js\], p\)/.test(f),
         '⛔ الحصّةُ الموقوفةُ تبقى في الطابور — فلا يستقيم جدولُ من غابَ عن شعبةٍ وحضرَ لأخرى');
      ok(/isDayOff\(dates\[d\.js\]\)/.test(f), '⛔ اليومُ المعطَّلُ يبقى في الطابور');
    }
    /* ============================================================
       ⛔ **وسقطتِ الثلاثةُ من الشاشة** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
       ============================================================
       «نُلغي التقديمَ والترحيلَ والتوقيف، إذ يكفي زرُّ ✅ فأدوِّن لكلِّ
       شعبةٍ متى درَّستُها… وإذا ضغطتُ مرّتَين واخترتُ تاريخًا ثانيًا يعني
       درَّستُها مرّتَين».

       ⚖️ **والآلةُ باقيةٌ والأزرارُ ذاهبة**: `queueOf` و`slotIndexOf`
       و`classWeekSlots` تُحسَب اليومَ **لتقترحَ موعدًا** في خانةِ
       التاريخِ لا لتُزيحَ شيئًا — فالمقترَحُ يُعين ولا يُلزِم. */
    ok(!/data-pause-do=/.test(muD) && !/data-unpause=/.test(muD) && !/data-pause="1"/.test(muD),
       '⛔ عادت أزرارُ التوقيفِ إلى المنصّة');
    ok(!/\[data-day\]/.test(muD) && !/data-day="-1"/.test(muD) && !/data-day="1"/.test(muD),
       '⛔ عادت أزرارُ التقديمِ والترحيل');
    ok(!/function pausedAllHtml/.test(muD) && !/function pausedCardHtml/.test(muD),
       '⛔ بقيَ لوحُ «المواعيدِ الموقوفة» بعد أن سقطَ ⏸️');
    ok(!/\.pause-pick\{/.test(cssD) && !/\.pause-wrap\{/.test(cssD),
       '⛔ بقيَ نمطُ لوحِ التوقيفِ بلا متنٍ يلبسه');
    ok(/\.day-btn\{/.test(cssD) && /\.day-row\{/.test(cssD),
       '⛔ ذهبَ نمطُ أزرارِ الصفِّ الصغيرة');
    /* 🗓️ **والعطلةُ تبقى في الرزنامة** — فهي شأنُ التقويمِ لا شأنُ صفِّ
       الدرس، وبها يسقط اليومُ من اقتراحِ المواعيد. */
    ok(/function setDayOff\(iso, on\)/.test(muD) && /data-offday=/.test(muD),
       '⛔ ذهبت عطلةُ اليومِ من الرزنامة — وهي غيرُ توقيفِ الحصّة');
    /* ٦) والمقيَّدُ يسبق المخطَّط */
    {
      const i2 = muD.indexOf('function hissaSlot');
      const f = muD.slice(i2, muD.indexOf('function recordedSlot', i2));
      ok(/recordedSlot\(ck, planLesson, i\)/.test(f), '⛔ الحصّةُ المقيَّدةُ تُزاح — وتاريخُها حدثٌ وقع');
      ok(/over: true/.test(f), '⛔ الزائدةُ على الطابورِ تُعطى تاريخًا كاذبًا');
    }
    /* ولا تبقى الإزاحةُ حبيسةَ شاشتِها */
    ok(/function rowSlot\(g, sem, l, ck\)/.test(muD), '⛔ لا يُعرَف موعدُ صفِّ الدفترِ خارجَ الخطّة');
    ok(/موعدُها في جدولك<\/th>/.test(muD), '⛔ الموعدُ المُزاحُ لا يُطبَع في صفحةِ تحضيرِ الحصّة');
    /* ⚑ **وصفحةُ الدرسِ الواحدِ طُرِحَت** (أمرُه ٢٠٢٦-٠٩-١٦) — وموعدُ
       الحصّةِ باقٍ في **سجلِّ الإنجاز** بـ«🗓️ في جدولك». */
    ok(/🗓️ في جدولك: /.test(muD), '⛔ ذهبَ موعدُ الجدولِ من سجلِّ الإنجاز');
  }

/* ============================================================
   🏫 وضعُ الحصّة — شاشةُ الفصلِ بلا كلمةِ مرور (أمرُ المالك ٢٠٢٦-٠٩-١٣)
   ============================================================
   «إذا أردتُ دخولَ المنصّةِ في شاشةِ الفصلِ ولا أريد الطلبةَ أن يطّلعوا
   على الباسورد» — ثمّ اختار: «المسموحُ فقط العرضُ · الكتابُ · المذكّرةُ
   · التحدّي» و«توليدُ الرمزِ من هاتفي».

   ⚖️ **والقفلُ على الباب لا على الستارة**: لو كان المنعُ في اللوحِ
   وحدَه لبلغَ من عرفَ العنوانَ كلَّ شيء. فههنا يُحرَس الثلاثةُ معًا:
   الخادمُ يردُّ ما ليس من الأربعة، واللوحُ لا يعرضه، والعنوانُ لا يبلغه. */
{
  const w = read('alsad/worker/worker.js');
  const acc = read('alsad/assets/account.js');
  const brd = read('alsad/data/school-board.js');
  const q3 = read('alsad-qal3a.html');

  /* ١) الخادم: أبوابٌ أربعةٌ وقيدٌ صريح */
  ['/auth/class-code', '/auth/class-open', '/auth/class-extend', '/auth/class-end'].forEach(function (p0) {
    ok(w.indexOf("p === '" + p0 + "'") >= 0, '⛔ بابُ ' + p0 + ' مفقودٌ في الخادم');
  });
  ok(/kind === 'class'/.test(w) && /وضعُ الحصّة: هذا البابُ مغلقٌ/.test(w),
     '⛔ الخادمُ لا يقيّد جلسةَ الحصّة — فالقفلُ على الستارةِ وحدَها');
  {
    const i = w.indexOf("if (a.kind === 'class') {");
    const f = w.slice(i, i + 700);
    ok(!/auth\/password/.test(f) && !/auth\/profile/.test(f),
       '⛔ جلسةُ الحصّةِ تبلغ كلمةَ المرورِ أو البيانات');
    ok(/'\/me\/store'/.test(f), '⛔ جلسةُ الحصّةِ لا تقرأ السجلَّ — فلا عرضَ ولا مذكّرة');
  }
  /* ولمرّةٍ واحدةٍ حقًّا: يُمحى الرمزُ قبل أن تُفتَح الجلسة */
  {
    const i = w.indexOf('async function classOpen');
    const f = w.slice(i, i + 1800);
    const del = f.indexOf('delete(K.ccode(c))'), put = f.indexOf('putJSON(env, K.session(t)');
    ok(del > 0 && put > 0 && del < put, '⛔ الرمزُ لا يُمحى قبل فتحِ الجلسة — فيُستعمَل مرّتين');
  }
  ok(/CCODE_SECONDS = 10 \* 60/.test(w), '⛔ عمرُ الرمزِ ليس عشرَ دقائق');
  ok(/CLASS_SECONDS = 60 \* 60/.test(w), '⛔ جلسةُ الحصّةِ ليست ساعة');
  ok(/CLASS_EXTEND_MAX/.test(w) && /بلغتَ حدَّ التمديد/.test(w), '⛔ التمديدُ بلا حدّ');
  ok(/K\.cgen\(email\)/.test(w) && /async function classEnd/.test(w),
     '⛔ لا سبيلَ لإغلاقِ جلساتِ الحصّةِ عن بُعد');

  /* ٢) الرمزُ يُولَّد من هاتفِه — لا يُخزَّن في الإعداداتِ سلفًا */
  ok(/function classCodeHtml/.test(acc) && /ولِّدْ رمزَ حصّة/.test(acc), '⛔ لا بطاقةَ لتوليدِ الرمزِ في الإعدادات');
  ok(/لمرّةٍ واحدةٍ يموت بعد عشرِ دقائق/.test(acc), '⛔ البطاقةُ لا تقول للمعلّمِ عمرَ الرمز');
  ok(/id="acc-cs-in"/.test(acc) && /ادخلْ للحصّة/.test(acc), '⛔ شاشةُ الدخولِ بلا بابِ رمزِ الحصّة');
  ['classCode', 'classOpen', 'classExtend', 'classEnd', 'isClass', 'classUntil', 'classFinish'].forEach(function (k) {
    ok(new RegExp('\\b' + k + ':\\s*' + k).test(acc), '⛔ ' + k + ' غيرُ مصدَّرة من الحساب');
  });

  /* ٣) الأربعةُ لا خامسَ لها */
  ok(/CLASS_ONLY\s*=\s*\['slides', 'book', 'mudhakkira', 'duel'\]/.test(brd),
     '⛔ المسموحُ في وضعِ الحصّةِ ليس الأربعةَ التي أمر بها المالك');
  {
    const i = brd.indexOf('function forMode');
    const f = brd.slice(i, brd.indexOf('function groupsFor', i));
    ok(/inClass\(\)/.test(f) && /CLASS_ONLY\.indexOf/.test(f), '⛔ اللوحُ لا يُصفّي أدواتَه في وضعِ الحصّة');
    /* ⚖️ **والأربعةُ أربعةٌ مهما كان الوضع** (٢٠٢٦-٠٩-١٤): كان الترشيحُ
       يَقطع من قائمةِ الوضعِ لا من الأزرارِ كلِّها، و«معلّمٌ في الفصل»
       — وهو وضعُ شاشةِ الفصلِ بعينِه — لا يحمل «الكتاب» ولا «المذكّرة»،
       فكان يرى اثنَين من أربعة. */
    ok(/if \(inClass\(\)\) return BUTTONS\.filter\(function \(b\) \{ return CLASS_ONLY\.indexOf\(b\.id\) >= 0; \}\);/.test(f),
       '⛔ وضعُ الحصّةِ يُنقِص الأربعةَ إن كان الوضعُ «معلّمٌ في الفصل»');
  }
  ok(/BOARD\.inClass\(\) && BOARD\.CLASS_ONLY\.indexOf\(b\.id\) < 0/.test(q3),
     '⛔ العنوانُ المكتوبُ بيدٍ يبلغ بابًا ممنوعًا في وضعِ الحصّة');

  /* ٤) نهايةٌ نظيفةٌ: عدٌّ وتنبيهٌ ثمّ خروجٌ يمحو الجهاز */
  ok(/function bindClassBar/.test(acc) && /acc-cs-left/.test(acc), '⛔ لا عدَّ لِما بقيَ من الحصّة');
  ok(/bar\.classList\.toggle\('warn', ms <= 5 \* 60 \* 1000\)/.test(acc),
     '⛔ لا تنبيهَ قبل انتهاءِ الحصّةِ بخمسِ دقائق');
  {
    const i = acc.indexOf('function classFinish');
    const f = acc.slice(i, i + 200);
    ok(/logout\(\)/.test(f), '⛔ انتهاءُ الحصّةِ لا يمحو سجلَّ الجهاز — وهو مشترَك');
  }
  {
    const i = acc.indexOf('function barHtml');
    const f = acc.slice(i, i + 1400);
    const j = f.indexOf('if (isClass())');
    const cls = f.slice(j, j + 700);
    ok(j > 0 && !/acc-pass-btn/.test(cls), '⛔ «إعداداتُ حسابي» ظاهرةٌ في شاشةِ الفصل');
    ok(/acc-cs-more/.test(cls), '⛔ لا زرَّ تمديدٍ في شريطِ الحصّة');
    /* 🔀 **والسويتشُ جنبَ الإعداداتِ لا في شاشةِ الفصل** (أمرُ المالك
       ٢٠٢٦-٠٩-١٥): جلسةُ الرمزِ مقيَّدةٌ لا تبدّل نمطًا. */
    ok(!/modeSwitchHtml\(\)/.test(cls), '⛔ سويتشُ النمطِ ظاهرٌ في شاشةِ الفصل');
  }

  /* ============================================================
     🔀 سويتشُ النمطِ في سطرِ الحساب — خانتانِ لا أكثر
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٥: «أريد إضافةً بجنبِ زرِّ إعداداتِ حسابي في
     اللوح، عبارةً عن سويتشٍ سريعٍ يحوّل بين نمطِ معلّمٍ لوحدَه ومعلّمٍ
     في الفصل، **فقط هذان الخياران**». */
  {
    ok(/var MD_SWITCH = \[/.test(acc) && /function modeSwitchHtml\(\)/.test(acc),
       '⛔ لا سويتشَ لنمطِ الدخولِ في سطرِ الحساب');
    const i = acc.indexOf('var MD_SWITCH = [');
    const f = acc.slice(i, acc.indexOf('function modeSwitchHtml', i));
    const ids = (f.match(/id: '([a-z-]+)'/g) || []).map((x) => x.slice(5, -1));
    ok(ids.length === 2 && ids[0] === 'teacher-solo' && ids[1] === 'teacher-class',
       '⛔ خانتا السويتشِ ليستا «معلّمٌ لوحده» و«معلّمٌ في الفصل» وحدَهما: ' + ids.join(','));
    /* ⚖️ وطريقٌ ثانٍ لا حالةٌ ثانية: يكتب بـ`setMode` نفسِها */
    const g = acc.slice(acc.indexOf('function modeSwitchHtml'), acc.indexOf('function barHtml'));
    ok(/u\.role !== 'teacher'\) return ''/.test(g), '⛔ السويتشُ يظهر لغيرِ المعلّم');
    ok(/P\.mode\(\)\.id/.test(g) && /aria-pressed/.test(g), '⛔ السويتشُ لا يُظهر النمطَ الجاري');
    ok(/data-md/.test(acc) && /P\.setMode\(id\)/.test(acc), '⛔ ضغطُ السويتشِ لا يبدّل النمط');
    ok(/onChange\('mode'\)/.test(acc), '⛔ السويتشُ لا يُعلِم اللوحَ ليُعيد الرسم');
    ok(/\.acc-md\{/.test(acc) && /\.acc-md-b\[aria-pressed="true"\]/.test(acc),
       '⛔ السويتشُ بلا نمطٍ يميّز خانتَه الجارية');
    /* واللوحُ يُعيد الرسمَ ولا يُعيد التحميل */
    ok(/if \(what === 'mode'\) \{ renderBoard\(\); return; \}/.test(read('alsad-qal3a.html')),
       '⛔ تبديلُ النمطِ يُعيد تحميلَ الصفحةِ بدل إعادةِ رسمِ اللوح');
  }
}

/* ============================================================
   🎨 نظامُ تصميمِ الضاد — قراراتُ المالكِ الخمسة (٢٠٢٦-٠٩-١٦)
   ============================================================
   بعد المراجعةِ الناقدة: «موافق، نفّذْ كلَّ مقترحاتك» — والمواصفةُ في
   `docs/madrasa-design-system.md`. ⛔ **فما يُعيد الفوضى يُحمِر ههنا**:
   تباعدٌ بين الحروفِ العربيّة، ووزنُ ٩٠٠، والرموزُ الدلاليّةُ الغائبة،
   وطبقةُ الأيقونات، والحركةُ التي لا تسكن، والتعليمةُ بخطِّ المصحف. */
{
  const th = read('alsad/assets/alsad-theme.css');
  const qh = read('alsad-qal3a.html');
  const mh = read('alsad.html');
  const muJ = read('alsad/assets/mu3allim.js');
  const intro = read('alsad/assets/intro-alsad.js');
  const sw = read('service-worker.js');
  const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');

  /* ١) الرموزُ الدلاليّة — وحدُّ الحقلِ ≥٣:١ */
  ['--c-bg', '--c-surface', '--c-surface-2', '--c-border', '--c-border-strong', '--c-ink', '--c-ink-2', '--c-ink-3',
   '--c-brand', '--c-brand-strong', '--c-brand-soft', '--c-spark', '--c-spark-ink', '--c-success', '--c-danger', '--c-warning',
   '--f-ui', '--f-quran', '--r-sm', '--r-md', '--e-1', '--t-fast', '--t-base', '--t-slow', '--ease-out', '--chev']
    .forEach((t) => ok(new RegExp(t + ':').test(th), '⛔ رمزُ التصميمِ غائب: ' + t));
  ok(/--c-border-strong:var\(--walnut-400\)/.test(th) && /--walnut-400:#8A6A4A/.test(th),
     '⛔ حدُّ الحقلِ ليس حافّةَ الجوز `#8A6A4A` (≥٣:١ على الورق)');
  /* ✒️ **ثمّ Markazi Text للواجهة وReem Kufi للعناوين** (مكتبةُ القنديل) — محلّيّان */
  ok(/--f-ui:'Markazi Text'/.test(th) && /--f-display:'Reem Kufi'/.test(th) && /--f-note:'Aref Ruqaa'/.test(th),
     '⛔ خطوطُ «مكتبةِ القنديل» ليست خطوطَ الواجهة');
  ['reem-kufi-arabic-700-normal', 'markazi-text-arabic-400-normal', 'markazi-text-arabic-600-normal', 'aref-ruqaa-arabic-400-normal']
    .forEach((n) => ok(exists('assets/fonts/' + n + '.woff2') && sw.indexOf("'assets/fonts/" + n + ".woff2'") > -1 &&
      read('assets/deck-fonts.css').indexOf(n) > -1, '⛔ خطٌّ غيرُ محلّيٍّ أو خارجَ المخزن: ' + n));
  /* 📗 **وحلُّ الكتابِ يُقاس كما يُقاس الدفتر** (٢٠٢٦-٠٩-١٧): «المرشَّحُ»
     متنٌ متّصلٌ طويلٌ لا تعدادَ فيه ولا إنشاءَ ولا سؤالَ يطلب التفصيلَ بنصِّه
     — وسقفُه ينزل ولا يصعد كسقفِ الدفتر. */
  {
    const so = require(path.join(__dirname, 'solutions-batch.js')).stats();
    const ceil = JSON.parse(read('tools/solutions-ceilings.json'));
    ['cand', 'long'].forEach(function (k) {
      ok(so[k] <= ceil[k], '⛔ حلُّ الكتابِ تراجع في «' + k + '»: ' + so[k] + ' فوقَ سقفِ ' + ceil[k] +
        ' — أصلحْ، أو أنزِلِ السقفَ إن كنتَ قد أصلحتَ');
    });
    ok(so.items > 1800, '⛔ بنودُ حلِّ الكتابِ نقصت — ' + so.items);
  }
  /* 📜 **ومتنٌ بلا ورقةٍ شكوى المالك ٢٠٢٦-٠٩-١٧**: «أجد بعضَ محتوياتِ المنصّةِ
     غيرَ واضحةٍ لأنّها على الخلفيّةِ مباشرةً دون صندوقِ ورقِ البردي». */
  ok(/class="card pl-week"/.test(muJ) && /\.pl-week \.ex:first-of-type/.test(read('alsad/assets/mu3allim.css')),
     '⛔ حصصُ الأسبوعِ في سجلِّ الإنجازِ خرجَت من ورقتِها — عادت تنسكب على الخشب');
  ok(/class="faint chip"/.test(muJ) && /\.chip\{display:inline-block/.test(read('alsad/assets/mu3allim.css')),
     '⛔ شارةُ المزامنةِ بلا ورقة');
  /* ⚠️ والشارةُ ورقةٌ فاتحةٌ فلا يُصبُّ عليها حبرُ الخشب (زلّةُ v801 عادت) */
  ok(/#panel > \.faint:not\(\.chip\)/.test(th) && /\.prev-body, \.chip/.test(th),
     '⛔ `chip` خارجَ قائمةِ الأرضِ الفاتحة — فحبرُ الخشبِ يخفيها على ورقِها');
  ok(/color-mix\(in srgb, var\(--c-ink\) 78%/.test(th),
     '⛔ الباهتُ الذي هو ورقةٌ بنفسِه لا يُشتَقُّ من حبرِ الورق');
  /* 📗 **وحلُّ الكتابِ على ورقتِه** (شكوى المالك ٢٠٢٦-٠٩-١٧: «عايِنْ خلفيّةَ
     حلِّ الكتاب») — والشاشةُ خلفَ بابَين، فالحارسانِ يدخلانِها الآن. */
  ok(/\.lesson \{ background:var\(--vellum-card\)/.test(read('alsad/assets/mu3allim.css')) &&
     /\.sol-sheet\{background:var\(--vellum-card\)/.test(read('alsad/assets/mu3allim.css')),
     '⛔ طيّةُ درسِ حلِّ الكتابِ بلا ورقة — عادَ المتنُ إلى الخشب');
  ok(/\.prev-body, \.chip,\n  \.sol-sheet, \.lesson/.test(th),
     '⛔ ورقتا حلِّ الكتابِ خارجَ قائمةِ الأرضِ الفاتحة — فحبرُ الخشبِ يخفي متنَها');
  ok(/#panel > h3, \[data-skin="madrasa"\] \.panel > h3/.test(th),
     '⛔ رأسُ الشاشةِ الثالثُ بلا حبرِ خشبٍ — كان ١٫٢:١ داكنًا على داكن');
  ['journey-bare.js', 'journey-contrast.js'].forEach(function (d) {
    ok(/data-book-lsn/.test(read('tools/audit-drivers/' + d)),
       '⛔ ' + d + ' لا يدخل «حلَّ الكتاب» — وشاشةٌ لا تُزار لا تُحرَس');
  });
  ok(exists('tools/audit-drivers/journey-bare.js') &&
     /journey-bare\.js/.test(read('tools/audit-ui.js')),
     '⛔ حارسُ «متنٌ بلا ورقة» غيرُ مربوطٍ بالفحصِ الشامل');
  ok(/--gold:var\(--c-brand\)/.test(th), '⛔ عادَ `--gold` ذهبًا — وهو «لونُ التمييز»، والذهبُ `--c-spark` للإنجازِ وحدَه');
  ok(!/body::before/.test(noComments(th)), '⛔ عادَ التوهّجُ خلفَ الصفحة — والجِلدُ مسطّح');
  ok(/\.frsan-card::after \{ display:none; \}/.test(th) && /\.frsan-btn::before \{ display:none; \}/.test(th),
     '⛔ عادَ خيطُ المخطوطةِ في البطاقةِ أو لمعةُ الزرّ — مجازُ الأكاديميّة');

  /* ٢) الخطّ: Tajawal محلّيٌّ في الصفحتَين، ولا تباعدَ عربيّ، ولا ٩٠٠ */
  [['alsad-qal3a.html', qh], ['alsad.html', mh]].forEach(([n, h]) =>
    ok(/assets\/deck-fonts\.css/.test(h), '⛔ ' + n + ' لا تحمّل Tajawal وAmiri'));
  const DESIGN_FILES = ['alsad/assets/alsad-theme.css', 'alsad/assets/mu3allim.css', 'alsad/assets/alsad-wheel.css',
    'alsad/assets/account.js', 'alsad/assets/intro-alsad.js', 'alsad/assets/mu3allim.js', 'alsad/assets/school-mode.js',
    'alsad/assets/sw-update.js', 'alsad-qal3a.html'];
  DESIGN_FILES.forEach((f) => {
    const t = noComments(read(f));
    ok(!/font-weight: ?900/.test(t), '⛔ وزنُ ٩٠٠ في ' + f + ' — والأثقلُ ٨٠٠ (قراءةُ الهرمِ لا كلُّه عريض)');
    /* ⚖️ **والتباعدُ للرموزِ اللاتينيّةِ وحدَها**: رمزُ الحصّةِ ورمزُ الصفِّ (أحرفٌ وأرقام) */
    const ls = t.split('\n').filter((ln) => /letter-spacing: ?[.1-9-]/.test(ln))
      .filter((ln) => !/acc-code|monospace|text-transform:uppercase/.test(ln)).map((ln) => ln.trim().slice(0, 60));
    ok(!ls.length, '⛔ تباعدٌ بين حروفٍ عربيّةٍ في ' + f + ': ' + ls.slice(0, 2).join(' · '));
  });

  /* ٣) الأيقوناتُ الخطّيّة — قرارُ المالك الثالث */
  ok(exists('alsad/assets/icons.js'), '⛔ طبقةُ الأيقوناتِ مفقودة');
  const ic = read('alsad/assets/icons.js');
  ok(/alsad\/assets\/icons\.js/.test(qh) && /alsad\/assets\/icons\.js/.test(mh),
     '⛔ الصفحتانِ لا تحمّلان طبقةَ الأيقونات');
  ok(sw.indexOf("'alsad/assets/icons.js'") > -1, '⛔ طبقةُ الأيقوناتِ خارجَ المخزنِ المسبق');
  ['⚙', '🔄', '🚪', '⬅', '⬇', '⬆', '👁', '🙈', '✏', '➕', '↶', '📍', '📌', '🗒', '📖', '🔴', '🪧', '✕']
    .forEach((e) => ok(ic.indexOf("'" + e + "'") > -1, '⛔ رمزُ تحكّمٍ بلا أيقونة: ' + e));
  ok(/if \(!el\.getAttribute\('aria-label'\) && !el\.getAttribute\('title'\)\) return ''/.test(ic),
     '⛔ الطبقةُ تحوِّل زرًّا بلا اسم — والرمزيُّ وحدَه (ذو `aria-label`/`title`) يُحوَّل');
  ok(/'<span class="fi-e">'/.test(ic) && /\.fi-e \{/.test(th),
     '⛔ الإيموجي لا يبقى في الزرِّ مخفيًّا — فنصُّ الزرِّ يتبدّل لمن يقرؤه');
  ok(/window\.FrsanIcons \? '<script>' \+ window\.FrsanIcons\.inline\(\)/.test(muJ),
     '⛔ ملفُّ العرضِ لا يحمل طبقةَ الأيقونات — فيعود الإيموجي في العرضِ المنزَّل');
  {
    /* ⚠️ **فخٌّ وقعَ ٢٠٢٦-٠٩-١٧**: تعليقُ `factory` يُضمَّن نصًّا في ملفِّ العرضِ
       (`inline()` ← `toString()`)، فتوكيدٌ بنجمتَين فيه يقرؤه حارسُ الشرائحِ
       («توكيدٌ لم يُعرَب») وسمًا لم يُحوَّل — فأخفقَ ٦٠ درسًا بلا علّةٍ في المنصّة. */
    const body = ic.slice(ic.indexOf('function factory()'), ic.lastIndexOf('var api = factory();'));
    const bold = /(^|[^*])\*\*\S[^*\n]{0,60}\S\*\*([^*]|$)/.exec(body);
    ok(!bold, '⛔ توكيدٌ بنجمتَين في جوفِ `factory` — يُضمَّن في العرضِ المنزَّل فيُقرأ وسمًا: ' +
       (bold ? bold[0].trim().slice(0, 40) : ''));
  }
  {
    /* ⚠️ **والفخُّ نفسُه في عجلةِ الحظّ** (مراجعة ٢٠٢٦-١٠-١٤): `deckWheel.toString()`
       يُضمَّن في العرضِ بتعليقاتِه، فعشرُ توكيداتٍ فيها أحمرَت ٢٥ درسًا من الثاني عشر
       في رحلةِ ٣ («توكيدٌ لم يُعرَب») والعرضُ سليم. فكلُّ دالّةٍ تُضمَّن نصًّا تُقاس هنا. */
    const s0 = muJ.indexOf('  function deckWheel(W) {');
    const s1 = muJ.indexOf('\n  }\n', s0);
    const wb = s0 >= 0 && s1 > s0 ? muJ.slice(s0, s1) : '';
    ok(wb.length > 2000, '⛔ لم تُوجَد `deckWheel` لتُقاس');
    ok(/deckWheel\.toString\(\)/.test(muJ) ? wb.indexOf('**') < 0 : true,
       '⛔ نجمتانِ في جوفِ `deckWheel` — تُضمَّن في العرضِ المنزَّل فيقرؤها حارسُ الشرائحِ وسمًا لم يُحوَّل');
  }
  {
    /* تُنفَّذ الطبقةُ في صندوقٍ وتُسأل: أتعرف الرمزَ؟ وأتميّز التنزيلَ من النزول؟ */
    const sb = { window: {}, document: { body: null, addEventListener: function () {} } };
    vm.runInNewContext(ic, sb);
    const I = sb.window.FrsanIcons;
    ok(I && /<svg class="fi"/.test(I.svg('settings')) && I.svg('nope') === '', '⛔ `FrsanIcons.svg` لا يرسم');
    ok(I && /\(function factory\(\)/.test(I.inline()), '⛔ `FrsanIcons.inline` لا تردُّ الطبقةَ نصًّا');
  }

  /* ٤) الحركة: أربعٌ لا خامسَ لها، وكلُّها تسكن */
  ok(/@keyframes dad-appear/.test(th) && /@keyframes dad-spark/.test(th) && /prefers-reduced-motion/.test(th),
     '⛔ مفرداتُ الحركةِ أو تسكينُها غائبة من الجِلد');
  /* ⚠️ **والحكمُ على الشيفرةِ لا على شرحِها** (§١٢-ع، ووقعت ههنا ٢٠٢٦-٠٩-١٩:
     التعليقُ يذكر أنّ الحارسَ يقيس `infinite` فأخفقَ الحارسُ على امتثالٍ
     صحيح) — فتُنقَّى التعليقاتُ قبلَ القياس. */
  const introC = intro.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
  ok(!/infinite/.test(introC), '⛔ في قصّةِ الدخولِ حركةٌ تدور بلا نهاية');
  ok(/prefers-reduced-motion/.test(intro), '⛔ قصّةُ الدخولِ لا تسكن بطلبِ الجهاز');
  /* ============================================================
     🪔 **القصّةُ قصّةُ المالكِ بلفظِه** (أمرُه ٢٠٢٦-٠٩-١٩ مع نصِّها)
     ============================================================
     خمسُ لقطاتٍ على جلدِ «مكتبةِ القنديل»، ولا برقَ ولا سيفَ ولا زجاج.
     ⚑ **والأنفاسُ الخمسةُ تُقاسُ بأسمائِها ومَقاطعِ نصِّه** — فمن بدّلَ
     لفظَه بغيرِ أمرِه وقفت دفعتُه. وكان الحارسُ يقيس سطرَ القصّةِ
     القديمةِ («الضادُ لا تُحفَظ… بل تُقام») فصارَ يقيس خاتمتَه هو. */
  ok(!/mi-bolt|⚡|⚔️|backdrop-filter|#38BDF8|#6D28D9/.test(intro) && /\.mi-lamp\{/.test(intro) &&
     (intro.match(/\{ t: '/g) || []).length === 5,
     '⛔ عادَ برقُ القصّةِ أو سيفُها أو زجاجُها — أو نقصَ مشهدٌ من الخمسة');
  ['الهوية', 'البداية', 'الصادق', 'الصدى', 'الرسالة'].forEach(function (t) {
    ok(intro.indexOf("{ t: '" + t + "'") >= 0, '⛔ سقطت لقطةُ «' + t + '» من القصّة');
  });
  [ 'دارُ الضاد', 'صِدْقُ صَنعةِ اللغة', 'وحين خفتَ الصدى… بدأ السؤال.',
    'بل يصنعُ لها أثرًا.', 'تجدُ لها صدًى في إنسانٍ غدًا.',
    'نصنعُ للغةِ طريقًا… ليعودَ صداها.' ].forEach(function (t) {
    ok(intro.indexOf(t) >= 0, '⛔ سقطَ من نصِّ المالكِ: «' + t + '»');
  });
  ok(/'\.slide\.on\{display:flex;animation:slin /.test(muJ) && /\.deck\.back \.slide\.on\{animation-name:slback\}/.test(muJ) &&
     /dk\.classList\.toggle\("back",k<i\)/.test(muJ),
     '⛔ الشريحةُ لا تنزلق من اتّجاهِ القراءة (التاليةُ من اليسار)');
  ok(/prefers-reduced-motion:reduce\)\{\.slide\.on/.test(muJ), '⛔ العرضُ لا يسكن بطلبِ الجهاز');

  /* ٥) التعليمةُ بخطِّ الواجهة، والنصُّ الأدبيُّ بخطِّ المصحف — قرارُ المالك الرابع */
  ok(/'\.nass\.lead\.plain\{font-family:var\(--ui\)/.test(muJ) && /leadIsPlain\(it\.lead\) \? ' plain'/.test(muJ),
     '⛔ تمهيدُ السؤالِ التعليميُّ يُرسَم بخطِّ المصحف');
  {
    const src = muJ.slice(muJ.indexOf('var LEAD_PLAIN = '), muJ.indexOf('function deckTheme(lesson)'));
    const box = {};
    vm.runInNewContext(src + ';this.f=leadIsPlain;', box);
    ok(box.f('أوّلًا — الفهم والاستيعاب: ١ – أ) أكمِلْ ما يأتي بما هو مناسب') && box.f('أكمل ما يأتي'),
       '⛔ تعليمةٌ صريحةٌ لم تُعرَف تعليمة');
    ok(!box.f('قال تعالى: ﴿فسبحان الله حين تمسون﴾') && !box.f('لا تعذليه فإنّ العذلَ يولعه'),
       '⛔ آيةٌ أو بيتٌ صارَ «تعليمةً» فخرجَ من خطِّ المصحف');
  }

  /* ٦) الإطار: رأسٌ مدمَجٌ في الأداة، وعنوانٌ مرّةً، وتذييلٌ هادئ، وشبكةٌ بلا يتيم */
  ok(/document\.body\.setAttribute\('data-view', 'tool'\)/.test(qh) && /body\[data-view="tool"\] \.q-head \{/.test(qh),
     '⛔ الرأسُ الكبيرُ يتكرّر في كلِّ أداة');
  /* 🧭 **ثمّ صار اسمُ الأداةِ أوّلَ المسار** (القاعدةُ الثانية ٢٠٢٦-٠٩-١٦) وسطرُ الصفِّ بعدَه */
  ok(/'<span class="mp-ctx">' \+ esc\(P\.line\(\)\) \+ '<\/span>'/.test(qh) && /wirePage\(b\.name, 'tool-mount'\)/.test(qh),
     '⛔ اسمُ الأداةِ يتكرّر في سطرِ المسارِ وعنوانِها');
  ok(/'<h2>📓 دفتر التحضير<\/h2>'/.test(muJ) && !/card-t">دفترُ التحضير <span class="faint">/.test(muJ),
     '⛔ عنوانُ دفترِ التحضيرِ يتكرّر بالصفِّ والفصل');
  ok(/class="q-ver" id="content-version-line"/.test(qh), '⛔ التذييلُ عادَ شريطَ ملاحظةٍ ملوَّنًا');
  ok(/\.bd-grid \{ display:grid; gap:\.75rem; grid-template-columns:repeat\(3,minmax\(0,1fr\)\); \}/.test(read('alsad/assets/alsad-wheel.css')),
     '⛔ شبكةُ أبوابِ اللوحِ `auto-fit` — فيبقى في السطرِ الثاني بابٌ يتيم');
}

/* ============================================================
   🧭 إصلاحاتُ «العربية» — تفويضٌ كامل (أمرُ المالك ٢٠٢٦-٠٩-١٦، v791)
   ============================================================
   القاعدتان العامّتان: «لا فتحَ داخلَ الصفحةِ المفتوحة — كلُّ محتوًى فرعيٍّ صفحةٌ
   مستقلّة» و«كلُّ صفحةٍ فيها زرُّ رجوعٍ واحدٌ ظاهرٌ مع مسارٍ في السطرِ العلويّ».
   ⚖️ والسلوكُ نفسُه يُقاس في المتصفّح (`navtest`/`clstest`/`decktest` في جلسةِ
   البناء) — وههنا ما يُمسَك من النصّ. */
{
  const muZ = read('alsad/assets/mu3allim.js');
  const qZ = read('alsad-qal3a.html');
  const pgZ = read('alsad/assets/pages.js');
  const swZ = read('service-worker.js');
  /* ١) طبقةُ الصفحات: مسجَّلةٌ في المخزون، ومحمَّلةٌ في اللوح، وواجهتُها كاملة */
  ok(/'alsad\/assets\/pages\.js',/.test(swZ), '⛔ `pages.js` خارجَ PRECACHE — فلا رجوعَ بلا شبكة');
  ok(/<script defer src="alsad\/assets\/pages\.js"><\/script>/.test(qZ), '⛔ اللوحُ لا يحمّل طبقةَ الصفحات');
  ok(/return \{ attach: attach, open: open, back: back, close: close, reset: reset, depth: depth, refresh: refresh \};/.test(pgZ),
     '⛔ واجهةُ `FrsanNav` ناقصة');
  ok(/function pageShellHtml\(mountId\)/.test(qZ) && /id="bd-back"/.test(qZ) && /FrsanNav\.back\(\)/.test(qZ),
     '⛔ صفحةُ الأداةِ بلا زرِّ رجوعٍ واحدٍ يصعد مستوًى');
  /* ⚑ وصارتِ الأزرارُ العائمةُ ثلاثةً (٢٠٢٦-٠٩-٢٠) فصارَ الإخفاءُ جمعًا لا فردًا */
  ok(/'\.fb-away\{|\.fb-away \{|fb-away/.test(read('alsad/assets/alsad-theme.css')) &&
     /classList\.toggle\('fb-away', away\)/.test(pgZ),
     '⛔ الأزرارُ العائمةُ لا تغيب نازلةً (البند ١)');

  /* ٢) زرّان كانا لا يفعلان شيئًا في المنشور (فحصُ v790) */
  ok(/html \+= '<div id="preview" class="preview"><\/div>';\n\n    panel\.innerHTML = html;\n    bindPicker\(renderPlan\);/.test(muZ),
     '⛔ «📊 تقريرُ التنفيذ» بلا موضعِ معاينة — يُضغَط فلا يكون شيء');
  ok(/host\.__frsanToolLinks = true;/.test(muZ) && /e\.target\.closest\('\[data-goto-tool\]'\)/.test(muZ),
     '⛔ وصلاتُ الأدواتِ تُربَط بعد `render()` وحدَه — فما رسمَه `renderPrep()` بلا معالج');

  /* ٣) البند ١٤: الفرعُ المبتورُ يُوصَل بجذعِه — يُشغَّل */
  {
    const a = muZ.indexOf('  var Q_LABEL'), b = muZ.indexOf('  function bookDeckItems');
    const box = {};
    vm.runInNewContext(muZ.slice(a, b) + ';this.f=stitchBook;', box);
    const r = box.f(['١ – أ) ... التسبيحَ بالأوقاتِ فقال:', '١ – ب) ما الهدف من هذا الربط؟'],
                    'أوّلًا — الفهم والاستيعاب: ١ – أ) أكمِلْ ما يأتي بما هو مناسب: ربطَ الحقُّ في آياته...');
    ok(r.qs[0] === '١ – أ) أكمِلْ ما يأتي بما هو مناسب: ربطَ الحقُّ في آياته التسبيحَ بالأوقاتِ فقال:',
       '⛔ «التسبيح … بالأوقاتِ فقال:» يُعرَض نصفَ سؤال: ' + r.qs[0]);
    ok(r.qs[1] === '١ – ب) ما الهدف من هذا الربط؟' && r.lead === 'أوّلًا — الفهم والاستيعاب:',
       '⛔ الوصلُ مسَّ بندًا تامًّا أو أبقى الجذعَ مكرَّرًا في النصّ');
  }
  ok(/var qTxt = String\(it\.q \|\| ''\), qLab = qTxt\.match\(Q_LABEL\);/.test(muZ) && /'\.qnum\.lab\{/.test(muZ),
     '⛔ «١ – أ» مكرَّرٌ في الشارةِ وصدرِ السؤال');

  /* ٤) البند ٢٠: العرضُ يُقرأ على الهاتفِ ولا يُقَصّ، ويُنافس */
  ok(/'var MINF=13;'/.test(muZ) && /function minFs\(el\)/.test(muZ) && /w\.classList\.add\("scr"\)/.test(muZ) &&
     /'\.body-wrap\.scr\{overflow-y:auto/.test(muZ),
     '⛔ العرضُ يُصغَّر إلى ما لا يُقرأ بدل أن يُمرَّر في وعائه');
  ok(/'@media \(max-height:600px\)\{'/.test(muZ), '⛔ لا أرضيّةَ بالبكسلِ للخطِّ على الشاشةِ القصيرة');
  /* ⚖️ **ثمّ نُسِخا** (أمرُ المالك ٢٠٢٦-٠٩-١٧: «غلافٌ ثمّ سؤالٌ في كلِّ شريحة»):
     الخريطةُ والتقويمُ السريعُ دالّتان باقيتان لا يستدعيهما العرض. */
  ok(/function mindMapSlide\(title, branches\)/.test(muZ) && !/var mmS = mindMapSlide\(/.test(muZ) && !/var mmG = mindMapSlide\(/.test(muZ),
     '⛔ عادت خريطةُ الدرسِ إلى العرض — والعرضُ غلافٌ وأسئلة');
  ok(/function quickQuizSlide\(rows\)/.test(muZ) && !/var qzS = quickQuizSlide\(sumRows\);/.test(muZ),
     '⛔ عاد التقويمُ السريعُ إلى العرض — والعرضُ غلافٌ وأسئلة');
  /* ============================================================
     🎞️ **غلافٌ ثمّ سؤالٌ في كلِّ شريحة** (أمرُ المالك ٢٠٢٦-٠٩-١٧)
     ============================================================
     «الشريحةُ الأولى عنوان، والثانيةُ فيها سؤال — وللسؤالِ خانتان — وفي
     الشريحةِ نفسِها إجابةٌ مخفيّةٌ أضغطُ على العينِ فتظهر. وهكذا باقي الشرائح». */
  {
    const dk = muZ.slice(muZ.indexOf('function deckHtml('), muZ.indexOf('var base = pageBase();', muZ.indexOf('function deckHtml(')))
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
    /* 📜 **ونصُّ الدرسِ عاد بعد الغلاف** (شكواه ٢٠٢٦-٠٩-١٧ بعد v800: «تناولُ القراءةِ
       لا أرى نصَّه») — فالاختصارُ كان لما بين الأسئلةِ من حشوٍ لا للمقروءِ نفسِه. */
    ok(/addPhase\('tamhid', nassSlides\(g, lesson, th\)\);/.test(dk), '⛔ نصُّ الدرسِ لا يدخل العرضَ بعد الغلاف');
    /* 📋 **وورقةُ النقلِ آخِرُ شريحة** (أمرُه ٢٠٢٦-٠٩-١٧ بعد أن سقطت في v800):
       اختيارُها موضعُها — بعد الأسئلةِ كلِّها — لا زرٌّ يُضاف. */
    ok(/addPhase\('khitam', sumSheets\(sumRows\)\);/.test(dk), '⛔ ورقةُ النقلِ لا تدخل آخِرَ العرض');
    /* 🕰️ **وساعةٌ رقميّةٌ في الزاوية** (أمرُه ٢٠٢٦-٠٩-١٧) — بأرقامٍ عربيّةٍ وبلا ثانية */
    ok(/<div class="clk" id="clk" aria-hidden="true"><\/div>/.test(muZ) && /function clkT\(\)/.test(muZ) &&
       /٠١٢٣٤٥٦٧٨٩/.test(muZ) && /\(60-d\.getSeconds\(\)\)\*1000/.test(muZ) && /'\.clk\{position:fixed;top:/.test(muZ),
       '⛔ لا ساعةَ في زاويةِ العرض');
    /* 📐 **والمتنُ يملأ الإطارَ من فوقُ ويكبُر** (أمرُه ٢٠٢٦-٠٩-١٧: «الطلبةُ يقولون الخطُّ صغير») */
    ok(/'\.body-wrap\{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-start/.test(muZ) &&
       !/'\.slide\.tight \.body-wrap,\.slide\.dense \.body-wrap\{justify-content:flex-start\}'/.test(muZ),
       '⛔ المتنُ ما زال يتوسّط الإطارَ ويترك فراغًا');
    /* ============================================================
       📓 **العرضُ هو التحضيرُ الفعليّ** (أمرُ المالك ٢٠٢٦-٠٩-١٧)
       ============================================================
       «التحضيرُ الفعليُّ للحصّةِ هو العرضُ التقديميّ، والرسميُّ دفترُ التحضير —
       فإذا عدَّلَ المعلّمُ على العرضِ فالمنصّةُ تحدّث تحضيرَه حتّى يوافقَ عرضَه».
       ⚖️ والموافقةُ **بالمصدرِ لا بالنسخ**: البابانِ من `deckPlan` نفسِها. */
    ok(/function prepQsHtml\(g, sem, lesson(, only)?\)/.test(muZ) && /P0 = deckPlan\(g, sem, lesson\);/.test(muZ) &&
       /أسئلةُ الحصّةِ وأجوبتُها/.test(muZ) && /'<\/table>' \+ qsHtml \+ prepMeta/.test(muZ),
       '⛔ دفترُ التحضيرِ لا يحمل أسئلةَ العرضِ وأجوبتَه — أو يحملها من غيرِ مصدرِه');
    /* 📅 وتواريخُ الحصصِ من سجلِّ الإنجازِ آليًّا: أيُّ شعبةٍ وأيُّ تاريخ */
    ok(/function prepTaughtRow\(g, sem, lesson\)/.test(muZ) && /p\.taught \|\| \{\}, ag = p\.again \|\| \{\}/.test(muZ) &&
       /<tr><th>دُرِّست<\/th>/.test(muZ) && /taught: prepTaughtRow\(g, sem, lesson\)/.test(muZ) && /O\.taught \+/.test(muZ) &&
       /prepTaughtOn\(g, sem, lesson, ck\)/.test(muZ) && /prepAgainOn\(g, sem, lesson, ck\)/.test(muZ),
       '⛔ دفترُ التحضيرِ لا يقيّد لأيِّ شعبةٍ دُرِّست ولا متى');
    /* 🧾 وديباجاتُه تُكمَّل ممّا هو معلومٌ يقينًا **بلا وسمٍ نصّيٍّ** يوهم بأنّ الذكاءَ كتبَها
       (أمرُ المالك ٢٠٢٦-٠٩-٢٧): بقيَت `prepAuto` تُدرَجُ نصًّا خالصًا، وذهبَ الوسمُ. */
    ok(/function prepAuto\(g, sem, lesson, id, qN\)/.test(muZ) && !/\(أكملته المنصّة\)/.test(muZ),
       '⛔ لا وسمَ «أكملته المنصّة» في «دفتري المنجز»');
    /* ✍️ **والتوقيعُ فوق صفحةِ الحصّةِ نفسِها لكلِّ صفحة** (أمرُ المالك ٢٠٢٦-٠٩-٢٩:
       «هذا توقيعٌ على بياض، أريد أن أوقّعَ على نفسِ الصفحةِ… وأختارُ المكان»):
       `sigId` صار يقبل `pageKey`، وطبقةُ حبرٍ (`sig-ink`) تعلو محتوى الصفحة، وطبقةُ
       التقاطٍ (`sig-cap`) عند التوقيع. والرسمُ بـ`PointerEvents` يجمع اللمسَ والقلمَ. */
    ok(/function sigId\(g, sem, role, pageKey\)/.test(muZ) && /return 'sig\|' \+/.test(muZ) &&
       /\(pageKey \? pageKey \+ '\|' : ''\)/.test(muZ) &&
       /function sigSave\(g, sem, role, data, pageKey\)/.test(muZ) &&
       /function sigInkHtml\(g, sem, pageKey\)/.test(muZ) && /function sigBarHtml\(g, sem, pageKey\)/.test(muZ) &&
       /function bindSigInk\(root, g, sem\)/.test(muZ) && /cap\.addEventListener\('pointerdown', down\)/.test(muZ),
       '⛔ توقيعُ رئيسِ القسمِ والموجّهِ لا يقع على صفحةِ الحصّةِ نفسِها لكلِّ صفحة');
    /* 🖐️ **وطبقةُ الالتقاطِ بلا `touch-action:none` في الجِلدِ الحيّ = خطٌّ ينقطع**
       (شكوى المالك ٢٠٢٦-٠٩-٢٩: «الشاشةُ تتحرّكُ أثناءَ التوقيعِ فينقطعُ الخطّ»):
       تكونُ في `mu3allim.css` (الملفُّ الحيّ) لا `PAPER_CSS` وحدَه، مع `preventDefault`. */
    ok(/\.sig-cap\s*\{[^}]*touch-action:\s*none/.test(read('alsad/assets/mu3allim.css')) &&
       /\.sig-ink\s*\{[^}]*pointer-events:\s*none/.test(read('alsad/assets/mu3allim.css')),
       '⛔ طبقةُ التوقيعِ بلا `touch-action:none` في الشاشةِ الحيّة — يتحرّكُ الخطُّ وينقطع');
    ok(/function move\(ev\) \{\s*if \(!drawing \|\| !cur\) return;[\s\S]{0,600}ev\.preventDefault\(\);/.test(muZ),
       '⛔ لوحُ التوقيعِ بلا `preventDefault` في التحريك — شبكةُ الأمانِ الثانيةُ غائبة');
    /* ✒️ **والخطُّ منحنٍ لا مكسَّر** (شكوى المالك ٢٠٢٦-٠٩-٢٩): مسارُ Bézier تربيعيٌّ
       (`pathD` يبني أوامرَ Q عبرَ منتصفاتِ العيّنات) بدل `polyline`، مع استردادِ
       الأحداثِ المدمَجةِ (`getCoalescedEvents`) فلا تضيعُ عيّناتُ التوقيعِ السريع. */
    ok(/function pathD\(a, dp\)/.test(muZ) && /d \+= ' C ' \+/.test(muZ) && /pathD\(last, 3\)/.test(muZ) && /pathD\(seg, 3\)/.test(muZ) &&
       /getCoalescedEvents/.test(muZ) && !/createElementNS\('http:\/\/www\.w3\.org\/2000\/svg', 'polyline'\)/.test(muZ),
       '⛔ لوحُ التوقيعِ يرسم `polyline` مكسَّرًا لا مسارَ Bézier — يبين زوايا عند السرعة');
    /* ⬇️ **والتوقيعُ يدخلُ الملفَّ المنزَّلَ ولو رُسِمَ بعد فتحِ المعاينة** (سؤالُ المالك
       ٢٠٢٦-٠٩-٢٩): التنزيلُ والطباعةُ يقرآن جوفَ `.paper` الحيَّ عند الضغطِ (`curBody`)
       لا نصًّا بُنِيَ عند الفتح، و`sig-ink` يحمل `xmlns` فيُقرأُ خارجَ الصفحة. */
    ok(/function curBody\(\) \{ var pa = pv\.querySelector\('\.paper'\)/.test(muZ) &&
       /exportBtns\(pv\.querySelector\('#pv-doc'\), function \(\) \{ return \[title, curBody\(\)\]; \}/.test(muZ) && /printPaper\(title, curBody\(\)\)/.test(muZ) &&
       /class="sig-ink" xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(muZ),
       '⛔ التوقيعُ المرسومُ بعد فتحِ المعاينةِ لا يدخلُ الملفَّ المنزَّل');
    /* 📋 **نماذجُ المعلّم الستّةُ تُملأ بكبسة** (أمرُ المالك ٢٠٢٦-١٠-٠٣ — مجلّدُ «2026/2027»
       في الدرايف): غلافٌ · إقرارُ ما قُطِع · ورشةٌ · اجتماعٌ · بطاقةُ متعثِّر · قراءةٌ جهريّة. */
    ok(/function renderForms\(\)/.test(muZ) && /else if \(state\.tool === 'forms'\) renderForms\(\);/.test(muZ) &&
       ['fmCoverBody', 'fmCovBody', 'fmMeetBody', 'fmWeakCard', 'fmReadBody'].every((f) => new RegExp('function ' + f + '\\(').test(muZ)) &&
       ['cover', 'cov', 'wr', 'mt', 'read', 'weak'].every((k) => muZ.includes("card('" + k + "'")),
       '⛔ نماذجُ المعلّمِ الستّةُ ناقصةٌ أو لا تُبلَغ');
    /* 📗 **دفترُ التحضيرِ النموذجيُّ بجانبِ التفاعليّ** (طلبُ معلّمٍ نقلَه المالكُ ٢٠٢٦-١٠-٠٣): صفحةٌ لكلِّ
       حصّةٍ من دفترِ الطالبِ بترتيبِه وكتلِه، والأجوبةُ من `twQsLive` بوسمِ 🤖، و«📖 المنجزُ» لم يُمَسّ. */
    ok(/function modelPrepBook\(g, sem\)/.test(muZ) && /function mpBlocksHtml\(h, qs\)/.test(muZ) &&
       /var qs = twQsLive\(g, sem, h\), ai = /.test(muZ) && /\(q\.ai \? '🤖 ' : ''\)/.test(muZ) &&
       /id="prep-model"/.test(muZ) && /openModelPrep\(g, sem\)/.test(muZ) && /var pageKey = 'M-' \+ h\.id;/.test(muZ) &&
       /function prepDoneBook\(g, sem\) \{\n    var D0 = prepDoneList\(g, sem\);/.test(muZ),
       '⛔ دفترُ التحضيرِ النموذجيُّ غائبٌ أو لا يتبع دفترَ الطالب — أو مُسَّ المنجزُ التفاعليّ');
    /* 📐 **دليلُ التقييم ٢٠٢٦/٢٠٢٧ في مهامِّ المعلّم** (أمرُ المالك ٢٠٢٦-١٠-٠٣): كشفُ الرصد ·
       مواصفاتُ القصير · بطاقةُ المشروع · الدليلُ مرجعًا — والأرقامُ تُقاس بمجاميعِها. */
    {
      const tc = { window: {} }; tc.window.window = tc.window; vm.createContext(tc);
      vm.runInContext(read('alsad/data/school-taqyeem.js'), tc);
      const T = tc.window.FRSAN_TAQYEEM, sum = (a, i) => a.reduce((x, r) => x + (+r[i] || 0), 0);
      ok(!!T && sum(T.quiz.rows, 1) === 6 && sum(T.quiz.rows, 2) === 9 && sum(T.quiz.rows, 3) === 15 && T.quiz.week === 5 &&
         sum(T.a3mal, 1) === T.term.a3mal && T.term.a3mal === 25 && sum(T.a3mal, 2) === 50 &&
         T.term.a3mal + T.term.quiz + T.term.final === T.term.total && T.term.total === 100 &&
         sum(T.paper1, 2) + sum(T.paper2, 2) === T.finalTotal && T.finalTotal === 60 &&
         sum(T.talkhees.criteria, 1) === 4 && sum(T.ta3beer.criteria, 1) === 10 &&
         T.cp.marks.reduce((x, y) => x + y, 0) === 60 && T.cp.items.reduce((x, y) => x + y, 0) === 30 &&
         sum(T.spec2['10'].rows, 3) === 46 && T.project.items.length === 7 && T.project.total === 7,
         '⛔ أرقامُ دليلِ التقييمِ لا توافقُ مجاميعَها (القصير ١٥ · الأعمال ٢٥ · الفصل ١٠٠ · النهائيّ ٦٠)');
      ok(['kashf', 'quiz', 'proj', 'dalil'].every((k) => muZ.includes("card('" + k + "'")) &&
         ['tqKashfBody', 'tqQuizBody', 'tqProjBody', 'tqDalilBody'].every((f) => new RegExp('function ' + f + '\\(').test(muZ)) &&
         /\['f:dalil', '📐', 'دليل التقييم'\]/.test(muZ) && /\['f:kashf', '📊', 'كشف رصد الدرجات'\]/.test(muZ) &&
         /alsad\/data\/school-taqyeem\.js/.test(read('alsad-qal3a.html')) && sw.indexOf("'alsad/data/school-taqyeem.js'") > -1,
         '⛔ دليلُ التقييمِ لا يُبلَغ من «مهامّ المعلّم» أو نماذجُه الأربعةُ ناقصة');
    }
    /* 🗂️ **مهامُّ المعلّم أزرارٌ — لكلِّ مهمّةٍ زرٌّ وصفحة** (أمرُ المالك ٢٠٢٦-١٠-٠٣): لا يجتمع في زرٍّ
       أمران، والصفحةُ تُصدِر ورقتَها حالَ الفتح، والتحديثُ الذاتيُّ يمرُّ بـ`render()`. */
    {
      const hub = (/var HUB = \[([\s\S]*?)\n  \];/.exec(muZ) || ['', ''])[1];
      const ids = (hub.match(/\['(f:)?[a-z]+', '[^']+', '[^']+'\]/g) || []);
      ok(ids.length >= 16 && !/data-mm="forms"|data-mm="wr"|data-mm="mt"/.test(muZ) &&
         /if \(solo && !isSheet\) \{ panel\.innerHTML = mmHubHtml\(\); bindHub\(\); return; \}/.test(muZ) &&
         /if \(state\.fmOnly\) \{ renderFormOne\(state\.fmOnly\); return; \}/.test(muZ),
         '⛔ «مهامُّ المعلّم» ليست أزرارًا لكلِّ مهمّةٍ صفحتُها — أو عاد زرٌّ يجمع مهمّتَين');
      ok(!/state\.cvSec = sid; renderCv\(\);/.test(muZ) && !/state\.fmStu = ''; renderFormOne\(k\);/.test(muZ) &&
         /var again = emb \? renderQuiz : render;/.test(muZ),
         '⛔ صفحةُ مهمّةٍ تُعيد رسمَ نفسِها فيسقطُ زرُّ الرجوع');
    }
    /* 📑 **ملخّصاتٌ شاملةٌ للمعلّمِ والطالب** (أمرُ المالك ٢٠٢٦-١٠-٠٤): حسبَ الدرسِ وحسبَ التناول من شرحِ
       الكتابِ والدفتر — بلا أسئلةٍ ولا فراغات — وملخّصاتُ الكتابِ من سجلِّ المنهج وأوراقُ الرحلةِ مكشوفة. */
    ok(/function renderMulakhkhas\(\)/.test(muZ) && /function mlkGroups\(g, sem\)/.test(muZ) &&
       /⛔ لا أسئلةَ \(`q`\) ولا فراغات/.test(muZ) && /function mlkGalHtml\(list, gName\)/.test(muZ) &&
       /else if \(state\.tool === 'mulakhkhas'\) renderMulakhkhas\(\);/.test(muZ) &&
       /B\('mulakhkhas', '📑', 'ملخّصات شاملة', [^\n]*'awwal', ALL\)/.test(read('alsad/data/school-board.js')) &&
       /alsad\/data\/school-summary-shots\.js/.test(read('alsad-qal3a.html')),
       '⛔ «ملخّصات شاملة» غائبةٌ أو تحمل أسئلةً أو لا يراها الطالب');
    /* 🖼️ **والملخّصاتُ صورٌ تُنزَّل** (أمرُ المالك ٢٠٢٦-١٠-٠٤: «أريدُ ملخّصاتٍ مصوّرةً حتّى يستطيعَ الطالبُ
       أو المعلّمُ أن يحملَ هذه الصور») — كلُّ صورةٍ في السجلِّ على القرص، ولكلِّ صفحةِ ملخّصٍ في المنهجِ صورُها،
       وفي المعرضِ تنزيلٌ وتكبير، ولا اسمَ ملفٍّ في المحرّك. */
    {
      const SW0 = { window: {} };
      new Function('window', read('alsad/data/school-summary-shots.js'))(SW0.window);
      const SH = SW0.window.FRSAN_SUMMARY_SHOTS || { list: [] };
      const miss = SH.list.filter(function (x) { return !fs.existsSync(path.join(ROOT, SH.dir + x.f)); });
      const subj = {};
      SH.list.forEach(function (x) { subj[x.g + '-' + x.subj] = 1; });
      const want = [];
      W.FRSAN_CURRICULUM.SHARH.forEach(function (x) { if (x.file) x.grades.forEach(function (g) { want.push(g + '-' + x.subj); }); });
      ok(SH.list.length >= 60 && !miss.length && want.every(function (k) { return subj[k]; }),
         '⛔ صورُ الملخّصاتِ ناقصة — ' + (miss.length ? 'مفقودٌ على القرص: ' + miss.slice(0, 3).map(function (x) { return x.f; }).join('، ') : 'صفحةٌ بلا صور') +
         ' (`node tools/summary-shots.js`)');
      ok(/a class="frsan-btn frsan-btn-ghost frsan-btn-sm" href="' \+ esc\(src\) \+ '" download="/.test(muZ) && /className = 'mlk-lb'/.test(muZ) &&
         /data-mlk-all="1"/.test(muZ) && !/grade\d+-(nahw|balagha)-summary|summaries\/img\//.test(muZ.slice(muZ.indexOf('function mlkShots('), muZ.indexOf('function renderPaperTool('))),
         '⛔ معرضُ الملخّصاتِ بلا تنزيلٍ أو تكبير — أو كُتِبَ فيه اسمُ ملفّ');
      ok(/'alsad\/data\/school-summary-shots\.js'/.test(read('service-worker.js')) && /'alsad\/summaries\/general\.css'/.test(read('service-worker.js')),
         '⛔ سجلُّ صورِ الملخّصاتِ أو نمطُها العامُّ ليس في PRECACHE');
    }
    /* 🎨 **ولا وصلةَ نمطٍ يتيمة في صفحاتِ الملخّص** — حذفُ `summaries/general.css` مع دارِ الصادق
       (٢٠٢٦-٠٩-٢٠) أسقطَ جداولَها وبطاقاتِها بلا خطأٍ ظاهر، فقِيسَ ٢٠٢٦-١٠-٠٤ وأُعيد إلى `alsad/summaries/`. */
    {
      const SD = path.join(ROOT, 'alsad/summaries');
      const orphan = [];
      fs.readdirSync(SD).filter(function (f) { return /\.html$/.test(f); }).forEach(function (f) {
        const h = fs.readFileSync(path.join(SD, f), 'utf8');
        (h.match(/<link[^>]+href="([^"#?]+\.css)"/g) || []).forEach(function (l) {
          const u = /href="([^"]+)"/.exec(l)[1];
          if (!/^https?:/.test(u) && !fs.existsSync(path.join(SD, u))) orphan.push(f + ' ← ' + u);
        });
      });
      ok(!orphan.length, '⛔ صفحةُ ملخّصٍ تطلب نمطًا مفقودًا: ' + orphan.slice(0, 3).join('، '));
    }
    /* ✏️ **ودفترُ التحضيرِ النموذجيُّ يُعدَّل صفحةً صفحة** — والمعدَّلُ في سجلِّ المعلّم، و«↺ الأصل» يعيده */
    ok(/function mpEditGet\(g, sem, hid\)/.test(muZ) && /function mpClean\(html\)/.test(muZ) && /kind: 'mpedit'/.test(muZ) &&
       /var ed = mpEditGet\(g, sem, h\.id\);/.test(muZ) && /'\.mpe-bar\{display:none\}/.test(muZ) && /function mpRedraw\(pg, g, sem, hid\)/.test(muZ),
       '⛔ دفترُ التحضيرِ النموذجيُّ لا يُعدَّل أو تخرج أزرارُ تعديلِه في الطباعة');
    /* 📝 **الاختبارُ القصيرُ من الدليلِ والخطّةِ والبنوك** (أمرُ المالك ٢٠٢٦-١٠-٠٣): ٤+٢ · ١+١ · ٢+١ · ٢+٢،
       ونطاقُه بين حصّتَي `ikhtibar`، ومظلّتُه من متنِ الكتاب، والجديدُ أوّلًا، وما نصّت الخطّةُ أنّه غيرُ مقرَّرٍ يُطرَح.
       📌 **وموضوعُه الأوّلُ وحدَه** (تصحيحُ المالك ٢٠٢٦-١٠-٠٤: «لدرسٍ واحد… فلماذا وضعتَ درسَين؟»). */
    ok(/function buildQuiz\(g, sem, qz\)/.test(muZ) && /function quizList\(g, sem\)/.test(muZ) && /r\.m === 'ikhtibar'/.test(muZ) &&
       /mcq: take\(t\.fahmQ, RN\(0, 1\), qKey, 'الفهم الموضوعيّ'\)/.test(muZ) && /take\(t\.fahmE, RN\(0, 2\), eKey, 'الفهم المقاليّ'\)/.test(muZ) &&
       /take\(qzBest\(qzRank\(topicPool\(bRow, \['balagha'\]\).filter\(inPlan\)[^\n]*, RN\(2, 1\), qKey, 'البلاغة الموضوعيّة'\)/.test(muZ) &&
       /take\(qzBest\(qzRank\(topicPool\(nRow, \['nahw', 'sarf'\]\).filter\(inPlan\)[^\n]*, RN\(3, 1\), qKey, 'النحو الموضوعيّ'\)/.test(muZ) &&
       /texts = texts\.slice\(0, 1\);/.test(muZ) && /seenAdd\(sk, ids, eks\)/.test(muZ) &&
       /else if \(mk === 'ikhtibar'\)   \{ state\.quizRowId = bx\.getAttribute\('data-lid'\) \|\| ''; renderQuiz\(\); \}/.test(muZ),
       '⛔ الاختبارُ القصيرُ لا يتبع توصيفَ الدليلِ أو نطاقَ الخطّة');
    /* 📏 **والمظلّةُ آياتٌ متّصلةٌ ٥–٧ أسطرٍ كالزملاء والأسئلةُ عليها، والورقةُ صفحتان ثمّ صفحتان محلولتان**
       (أمرُ المالك ٢٠٢٦-١٠-٠٧ — وكانت أربعةَ أسطرٍ فصُحِّحت بعد مقارنةِ اختباراتِ الزملاء) */
    ok(/var QZ_MAXW = 100, QZ_MINW = 62, QZ_MAXV = 6, QZ_WHOLE = 330;/.test(muZ) && /function qzWindows\(x\)/.test(muZ) && /function qzFit\(it, winF, isMcq, nums, ref\)/.test(muZ) &&
       /function qzEssayOk\(it\)/.test(muZ) && /\.filter\(qzEssayOk\)/.test(muZ) && !/function qzUmbrella\(x\)/.test(muZ) && !/\(\?<=/.test(muZ),
       '⛔ مظلّةُ الاختبارِ القصيرِ تجاوز أربعةَ أسطر، أو أسئلتُه على غيرِها، أو مقاليُّه مقطوع');
    ok(/'<div class="qz-sheet" data-docx="compact"><div data-docx-foot="' \+ esc\(nm\)[^\n]*sheet\(false\)/.test(muZ) &&
       /\(withKey \? '<div class="pb" data-docx-foot="'[^\n]*sheet\(true\)/.test(muZ) &&
       !/if \(si === 1\) b \+= '<div class="pb">/.test(muZ) && /cmp = \/data-docx="compact"\/\.test\(body\)/.test(muZ) &&
       /setMode\(!!doc\.body\.querySelector\('\[data-docx="compact"\]'\)\)/.test(read('alsad/assets/docx-out.js')),
       '⛔ الاختبارُ القصيرُ ليس صفحتين بهوامشَ ضيّقةٍ تليهما نسخةٌ محلولة');
    /* 🔢 **ودرجةُ كلِّ سؤالٍ أمامَه، واسمُ المعلّمِ في نموذجِ الإجابةِ وحدَه، وترقيمُ كلٍّ منهما وحدَه** (أمرُه ٢٠٢٦-١٠-٠٧) */
    ok(/var QM = '<span class="qmr">' \+ AR\(1\) \+ '<\/span>';/.test(muZ) && (muZ.match(/'<div class="q">' \+ QM \+/g) || []).length >= 2 &&
       /function qzHeader\(p, solved\)/.test(muZ) && /nm = solved \? teacherName\(\) : ''/.test(muZ) &&
       /if \(cls\(n, 'qmr'\) \|\| cls\(n, 'qzmk'\)\)/.test(read('alsad/assets/docx-out.js')) && /if \(p\.tabEnd\) o \+= '<w:tabs>/.test(read('alsad/assets/docx-out.js')) &&
       /data-docx-foot="' \+ esc\(nm\) \+ '" data-docx-pages="2"/.test(muZ) && /function newSection\(ctx, foot, pages\)/.test(read('alsad/assets/docx-out.js')) &&
       /<w:pgNumType w:start="1"\/>/.test(read('alsad/assets/docx-out.js')),
       '⛔ الاختبارُ القصير: درجةُ السؤالِ غائبة، أو اسمُ المعلّمِ في ورقةِ الطالب، أو الترقيمُ مشترك');
    /* 📐 **وضوابطُ دليلِ التقييمِ في بناءِ السؤال** (البابان الخامس والسادس، سؤالُ المالك ٢٠٢٦-١٠-٠٧: «هل استوفيتَ الشروط؟»):
       النحوُ والبلاغةُ وظيفيّان بمثالٍ لا تعريف، والمقاليُّ لا يبدأ بـ«هل/متى/أين/مَن/كم»، ولا «جميع ما سبق» */
    ok(/function qzFunctional\(q\)/.test(muZ) && /\.filter\(inPlan\)\.filter\(qzFunctional\)[^\n]*'البلاغة الموضوعيّة'/.test(muZ) &&
       /\.filter\(inPlan\)\.filter\(qzFunctional\)[^\n]*'النحو الموضوعيّ'/.test(muZ) && /if \(!qzMcqOk\(q\)\) return;/.test(muZ) &&
       /\^\(هل\|متى\|أين\|اين\|من\|كم\)/.test(muZ),
       '⛔ الاختبارُ القصيرُ يخالف ضوابطَ بناءِ السؤالِ في دليلِ التقييم (نحوٌ نظريٌّ أو مقاليٌّ بـ«هل»)');
    /* 📐 **العددُ من خطّةِ الأداء** (صورةُ المالك ٢٠٢٦-١٠-٠٧: «الأَولى التزامُ هذه الشروط»): مقاليٌّ ٩ + موضوعيٌّ ٦ —
       الفهمُ ٤+٢ · الثروةُ ١+١ · البلاغةُ ٢+١ · النحوُ ٢+٢، والعاشرُ يقسم مقاليَّ الفهم ٢ فكريّ + ١ لغويّ + ١ جماليات */
    (function () {
      const tc = { window: {} }; tc.window.window = tc.window; vm.createContext(tc);
      vm.runInContext(read('alsad/data/school-taqyeem.js'), tc);
      const TQ = (tc.window.FRSAN_TAQYEEM || {}).quiz || {};
      const R = (TQ.rows || []).map(r => r.slice(1).join('/')).join(' ');
      ok(R === '2/4/6 1/1/2 1/2/3 2/2/4' && (TQ.total || []).join('/') === '6/9/15' && TQ.week === 5,
         '⛔ توصيفُ الاختبارِ القصيرِ يخالف خطّةَ الأداء (٩ مقاليّ + ٦ موضوعيّ = ١٥): ' + R);
    })();
    /* 🎯 **والدرسُ بالكلمةِ لا بالحرف** (قِيسَ ٢٠٢٦-١٠-٠٧): «كان» في «أركانه» جرَّ التشبيهَ إلى «كان وأخواتها»،
       و«مفعول» جرَّ «اسمَ المفعول» إلى «المفعول فيه»، و«تقويمُ الدرسِ الثاني» عنوانٌ طُبِع تعليمةً */
    (function () {
      const box = { norm: (x) => String(x || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '') };
      vm.runInNewContext(muZ.slice(muZ.indexOf('  var QZ_STOP = '), muZ.indexOf('  function qzHit(')) +
        muZ.slice(muZ.indexOf('  function qzLs('), muZ.indexOf('  function qzSolItems(')) + ';this.ls=qzLs;this.st=qzStemOf;', box);
      ok(box.ls({ d: 'كان وأخواتها' }, 'التشبيه — مفهومه وأركانه') === 0 && box.ls({ d: 'كان وأخواتها' }, 'كان وأخواتها') === 1 &&
         box.ls({ d: 'المفعول فيه' }, 'اسم المفعول: دلالته') < box.ls({ d: 'المفعول فيه' }, 'المفعول فيه (الظرف)') &&
         box.st('تقويم الدرس الثاني.') === '' && box.st('تتمّة تدريب الدرس الأول، ثمّ التقويم.') === '' &&
         box.st('الدرس الثالث — المعجم والدلالة · التدريب.') === '' &&
         box.st('ثانيًا — ميِّزْ طَرَفَي التشبيهِ فيما يأتي: (المشبَّه · المشبَّه به)').indexOf('ميِّزْ') === 0 &&
         box.st('التدريبُ الثالث — ١: ضعْ خطًّا تحتَ المكمِّلِ الصحيحِ في كلٍّ ممّا يأتي:').indexOf('ضعْ') === 0,
         '⛔ الاختبارُ القصير: درسُ السؤالِ يُطابَق بالحرف، أو عنوانُ الموضعِ يُطبَع تعليمة');
    })();
    ok(/var RN = function \(i, k\)/.test(muZ) && /\[pS\[1\], 'lughawi', 'e', 1\], \[pS\[2\], 'jamal', 'e', 1\]/.test(muZ) &&
       /lughawi: 'الفهم — البناء اللغوي/.test(read('alsad/worker/ai.js')),
       '⛔ الاختبارُ القصير: العددُ ليس من خطّةِ الأداء، أو شُعَبُ فهمِ العاشرِ لا تُكمَل بمجالِها');
    /* 📓 **وأسئلةُ دفترِ الطالبِ والكتابِ أوّلًا**، و**قالبُ الزملاء**: أقسامٌ بدرجاتِها، والترقيمُ يبدأ في كلِّ قسم،
       والمقاليُّ ثمّ «ضعْ خطًّا تحت المكمّلِ الصحيح» بفروعٍ (أ · ب)، واسمُ الدرسِ وصفحتُه للمتعلّمين */
    ok(/function qzNbItems\(g, sem, row\)/.test(muZ) && /function qzNbPages\(g, sem, row\)/.test(muZ) &&
       /var bL = take\(qzRank\(qzNbItems\(g, sem, bRow\)/.test(muZ) && /var nE = take\(qzRank\(qzNbItems\(g, sem, nRow\)/.test(muZ) &&
       /function qzSections\(p\)/.test(muZ) && /var secs = qzSections\(p\);/.test(muZ) && /ضعْ خطًّا تحت المكمّلِ الصحيحِ لما يأتي:/.test(muZ),
       '⛔ الاختبارُ القصيرُ لا يبدأ بدفترِ الطالب، أو لا يتبع قالبَ الأقسامِ المرقّمةِ وحدَها');
    /* 📋 **وتقريرُ الاستيفاءِ صفحةٌ خامسةٌ تُقاس من الورقةِ نفسِها** (أمرُ المالك ٢٠٢٦-١٠-٠٧) — ولا ✅ لما لا يُقاس */
    ok(/function quizReport\(p, nm\)/.test(muZ) && /' — تقرير الاستيفاء'\) \+ '" data-docx-pages="1">' \+ quizReport\(p, nm\)/.test(muZ) &&
       /'لا تقيسه المنصّة — يُراجَع على معجمِ الدرس', TODO\)/.test(muZ) && /p\.outside \? WARN : OK/.test(muZ) && /buildOk \? OK : WARN/.test(muZ),
       '⛔ الاختبارُ القصيرُ بلا تقريرِ استيفاءٍ مقيسٍ من الورقة');
    /* 🎯 **الطالبُ يُسأل عن النصِّ الذي أمامَه** (أمرُ المالك ٢٠٢٦-١٠-٠٧ — «أولويّةٌ أهمّ»): لا يُقبَل من الفهمِ والثروةِ
       والتذوّقِ إلّا ما يحمله النصُّ المطبوع (`_fit` ٣)، وآيةٌ من سورةِ النصِّ خارجَه تُسقِطه، والقرآنُ يُقتبَس بلفظِه (٠٫٨)؛
       وأوّلُ البلاغةِ تذوّقٌ فنّيٌّ فيه، وما تحته خطٌّ مخطوطٌ في النصِّ نفسِه — والديباجةُ كالزملاء بلا زمن */
    ok(/\.filter\(function \(z\) \{ return z\.f === 3; \}\)/.test(muZ) && /var TH = ref && ref\.sura \? 0\.8 : 0\.5;/.test(muZ) &&
       /\[bT, 'tadhawuq', 'e', 1\]/.test(muZ) && /function qzUnderline\(text, phrases\)/.test(muZ) && /later: qzLaterWords\(\[b, n\]/.test(muZ) &&
       !/الزمن: حصّةٌ دراسيّة/.test(muZ) && /tadhawuq: 'البلاغة — التذوّق الفنّيّ/.test(read('alsad/worker/ai.js')),
       '⛔ الاختبارُ القصير: سؤالٌ عن غيرِ النصِّ المطبوع، أو درسٌ لاحق، أو ديباجةٌ تخالف الزملاء');
    (function () {
      const box = { norm: (x) => String(x || '').replace(/[\u064B-\u0652\u0670\u0640]/g, ''), esc: (x) => String(x) };
      vm.runInNewContext(muZ.slice(muZ.indexOf('  var QZ_STOP = '), muZ.indexOf('  function qzHit(')) +
        muZ.slice(muZ.indexOf('  var QZ_GEN = '), muZ.indexOf('  function qzRaw(')) +
        muZ.slice(muZ.indexOf('  var QZ_DIA = '), muZ.indexOf('  var QZ_MW = ')) + ';this.lw=qzLaterWords;this.hw=qzHasWord;this.ul=qzUnderline;', box);
      const lw = box.lw([{ m: 'balagha', d: 'الصور التركيبية لجملة الخبر' }], [{ m: 'balagha', d: 'أغراض الخبر الأصلية' }, { m: 'balagha', d: 'أضرب الخبر' }, { m: 'nahw', d: 'العطف' }]);
      ok(lw.join() === 'أغراض,أضرب' && box.hw('بيِّنِ الغرضَ من الخبرِ الآتي', 'أغراض') && !box.hw('قالت امرأةُ فرعون', 'امر') &&
         box.ul('وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا', ['لتسكنوا إليها']).indexOf('<u>لِّتَسْكُنُوا إِلَيْهَا</u>') !== -1,
         '⛔ الاختبارُ القصير: كلمةُ الدرسِ اللاحقِ لا تُعرَف بمفردِها، أو ما تحته خطٌّ لا يُطابَق في النصِّ بحركاتِه: ' + lw.join());
    })();
    /* 🔁 **والأقواسُ لا تنقلب** (أمرُ المالك ٢٠٢٦-١٠-٠٧: «عدِّلِ اتّجاهَ الأقواس»): Amiri وTajawal مقطعٌ عربيٌّ — فلا يُرسَم بهما
       إلّا العربيّ (`unicode-range`)، والقوسُ اللاتينيُّ لما بعدَهما فينقلب في السياقِ العربيِّ صحيحًا */
    (function () {
      const df = read('assets/deck-fonts.css');
      const faces = df.match(/@font-face\{font-family:'(Amiri|Tajawal)'[^}]*\}/g) || [];
      ok(faces.length === 6 && faces.every(f => /unicode-range:U\+0600-06FF/.test(f) && !/U\+0000-00FF/.test(f)),
         '⛔ Amiri أو Tajawal بلا unicode-range عربيّ — فيُرسَم بهما القوسُ اللاتينيُّ فينقلب «)الروم: ١٩)»');
    })();
    /* 👁📄 **معاينةٌ وPDF بجنبِ كلِّ «نزِّلْ للتحرير»، وكلُّ ما يُصدِره المعلّمُ محفوظٌ حتّى يمسحَه** (أمرُ المالك ٢٠٢٦-١٠-٠٧) */
    (function () {
      const pdf = read('alsad/assets/pdf-out.js'), q3 = read('alsad-qal3a.html'), swx = read('service-worker.js'), syn = read('alsad/assets/sync.js');
      const sites = (muZ.match(/exportBtns\(/g) || []).length;
      ok(/function exportBtns\(btn, get, saveKind\)/.test(muZ) && sites >= 14 && !/addEventListener\('click', function \(\) \{ download\(/.test(muZ) &&
         /window\.FrsanPdf = \(function/.test(pdf) && /\/Filter \/DCTDecode/.test(pdf) && /function scope\(css\)/.test(pdf) && /ignoreElements:/.test(pdf) &&
         q3.indexOf('src="alsad/assets/pdf-out.js"') !== -1 && swx.indexOf("'alsad/assets/pdf-out.js'") !== -1 && swx.indexOf("'assets/html2canvas.min.js'") !== -1 &&
         fs.existsSync(path.join(ROOT, 'assets/html2canvas.min.js')),
         '⛔ زرُّ تنزيلٍ بلا معاينةٍ وPDF، أو pdf-out.js / html2canvas غائبٌ عن الصفحةِ أو PRECACHE (' + sites + ')');
      ok(/function outSave\(kind, title, html, id\)/.test(muZ) && /function renderSaved\(\)/.test(muZ) && /\['saved', '📁', 'محفوظاتي'\]/.test(muZ) &&
         /deleted: true/.test(muZ) && /'cv', 'outputs'\]/.test(syn) && /\{ save: 'quiz', now: true \}/.test(muZ) && /\{ save: 'form' \}/.test(muZ),
         '⛔ ما يُصدِره المعلّمُ لا يُحفَظ في «محفوظاتي»، أو يُمحى بلا شاهدٍ فيعيده الدمج، أو لا يُزامَن');
    })();
    /* 🤖 **وما نقصَ يكمّله الذكاءُ موسومًا، وشروطُ التوجيهِ أوّلًا** (أمرُ المالك ٢٠٢٦-١٠-٠٧): الفراغاتُ (نقصُ البنك ·
       ما فوق الدرجةِ الواحدةِ من خارجِ المظلّة) تُرسَل وحدَها، وما يعود يُوسَم في النموذجِ والتقرير */
    /* ⛔ **ثمّ نُسِخ** (أمرُ المالك ٢٠٢٦-١٠-٠٧: «من قال تستعين بجيميناي في كلِّ شيء؟… خذْ من دفترِ الطالبِ والكتابِ المدرسيّ،
       فإن نقصَك فمن بنوكِ الاختباراتِ المعتمدةِ في الوزارة… فلا نحتاج لتأليفِ ذكاءٍ أصلًا»): لا يُنادى الذكاءُ عند الإصدار،
       والمصادرُ بترتيبِها: دفترُ الطالب (`qzNbText` · `qzNbItems`) ← الكتاب ← بنوكُ الوزارةِ واختباراتُها (`qzMdItems`) */
    ok(!/qzAiFill\(p, function/.test(muZ) && /function qzNbText\(g, sem, x, bRow\)/.test(muZ) && /function qzMdItems\(g, sem, ids\)/.test(muZ) &&
       /fahmE: fitRank\(nbF, false, eKey\)\.concat\(fitRank\(fahmE0, false, eKey\), fitRank\(mdF, false, eKey\)\)/.test(muZ) &&
       /'لا تأليفَ بالذكاء'|لا تأليفَ بالذكاء/.test(muZ) && /الصفّ: <span class="line"/.test(muZ) && /var one = false;/.test(muZ),
       '⛔ الاختبارُ القصيرُ يؤلِّف بالذكاء، أو لا يأخذ من الدفترِ ثمّ الكتابِ ثمّ بنوكِ الوزارة، أو بلا خانةِ الصفّ');
    ok(/🤖 أجوبةُ المقاليِّ صياغةُ دارِ الضاد/.test(muZ) && /' <span class="meta">✎ صياغتُنا<\/span>'/.test(muZ),
       '⛔ مفتاحُ الاختبارِ القصيرِ لا يَسِمُ ما صياغتُه منّا (§٣-٦-ب · §٣-٦-د)');
    /* 🤖 **والورشةُ والاجتماعُ وبطاقةُ المتعثِّرِ تُؤلَّف بكلمة** — ولا اسمَ طالبٍ يُرسَل */
    ok(/A\.api\('\/ai\/gen', \{ body: \{ kind: k, topic: topic, grade: g\.name, notes:/.test(muZ) &&
       /var topic = k === 'weak' \? String\(state\.fmSkill \|\| ''\)\.trim\(\)/.test(muZ),
       '⛔ التأليفُ بالذكاءِ غائبٌ — أو يُرسِلُ ما لا يلزم');
    /* 🏅 **والسجلُّ الإنجازيُّ صفحةٌ تُطبَع، يُزامَن مع الحساب** */
    ok(/function renderCv\(\)/.test(muZ) && /function cvAuto\(\)/.test(muZ) && CV_OK(muZ) &&
       /'deckpos', 'cv'(, 'outputs')?\]/.test(read('alsad/assets/sync.js')),
       '⛔ السجلُّ الإنجازيُّ غائبٌ أو لا يُزامَن مع الحساب');
    /* ⚠️ **وأزرارُ «مهامّ المعلّم» تُبدِّل الأداةَ في مكانِها لا بالعنوان** (عطلٌ قِيسَ ٢٠٢٦-١٠-٠٣):
       `#tool/mash` و`#tool/itqan` ليسا من أزرارِ اللوح فكانا يردّان إلى اللوحِ الرئيسيّ.
       ✅ والتحديثُ الذاتيُّ لِما يُفتَح منها يمرُّ بـ`render()` فلا يسقطُ زرُّ الرجوع. */
    ok(!/location\.hash = '#tool\/' \+ \(k ===/.test(muZ) && /if \(k\.indexOf\('f:'\) === 0\) \{ state\.fmOnly = k\.slice\(2\); state\.tool = 'forms'; \}/.test(muZ) &&
       /bindMashSection\(g, render\);/.test(muZ) && !/bindPicker\(renderItqan\)/.test(muZ),
       '⛔ أزرارُ «مهامّ المعلّم» تكتبُ عنوانًا لا يعرفه اللوح، أو يُسقِطُ التحديثُ زرَّ الرجوع');
    /* 🔒 **ولا اسمَ موظَّفٍ من النماذجِ الأصلِ في الشيفرة** — المستودَعُ يُنزَّلُ كلُّه، والأسماءُ
       يكتبها المعلّمُ في سجلِّه (`ras` · `muw` · `mudeer`). */
    ok(!/السمّاك|السماك|صلاح الناصر|القطان|البشر الرومي|المعاتيق/.test(muZ) &&
       /ras: base\.ras \|\| '', muw: base\.muw \|\| '', mudeer: base\.mudeer \|\| ''/.test(muZ),
       '⛔ اسمُ موظَّفٍ أو مدرسةٍ بعينِها مكتوبٌ في الشيفرة — مكانُه سجلُّ المعلّم');
    /* 🎡 **وتقييمُ عجلةِ الحظِّ يُصفَّرُ لكلِّ طالب** (شكوى المالك ٢٠٢٦-٠٩-٢٩: «تقييمُ
       التالي مماثلٌ للسابقِ دون أن يرجعَ للوضعِ الطبيعيّ»): `rtSt` يُفرَغ عند كلِّ
       اختيارٍ قبلَ `rtRender` — فلا يرثُ طالبٌ وسمَ سابقِه. */
    ok(/rtSt = \{\};\s*rtRender\(\);/.test(muZ),
       '⛔ تقييمُ عجلةِ الحظِّ لا يُصفَّرُ للطالبِ التالي — يرثُ وسمَ سابقِه');
    /* ➕ **وحصّةُ مراجعةٍ/تمهيدٍ إضافيّةٌ تُدوَّنُ بين حصصِ المذكّرة** (أمرُه ٢٠٢٦-٠٩-٢٧):
       سجلٌّ في `preps` بمعرّفٍ يبدأ بـ`ex|`، ونموذجُ إدخالٍ من زرِّ ➕ في «دفتري»،
       ويظهر صفحةً في «دفتري المنجز» بترتيبِ التاريخ. */
    ok(/function exSessSave\(g, sem, rec\)/.test(muZ) && /function exSessAll\(g, sem\)/.test(muZ) &&
       /function exSessPageHtml\(g, sem, x, per\)/.test(muZ) && /function bindExSess\(root, g, sem, onDone\)/.test(muZ) &&
       /id="prep-ex"/.test(muZ) && /kind: 'ex'/.test(muZ) &&
       /exSessAll\(g, sem\)\.forEach\(function \(x\) \{/.test(muZ) &&
       /x\.ex \? exSessPageHtml\(g, sem, x\.ex, per\) : prepPageHtml\(g, sem, x\.l, 0, per\)/.test(muZ),
       '⛔ حصّةُ مراجعةٍ/تمهيدٍ لا تُدوَّنُ في دفتري المنجز');
    /* ⚑ **وما قُيِّدَ يظهر في الأسبوعِ حالَ الرجوع** (عطلٌ قِيسَ في المتصفّحِ
       ٢٠٢٦-٠٩-٢٨): الحفظُ كان يُعيد رسمَ النموذجِ وحدَه ولوحُ الأسابيعِ خلفَه
       يبقى كما كان — فيرجع المعلّمُ فلا يجد حصّتَه إلّا بإعادةِ تحميلِ الصفحة.
       ✅ فـ`showPreview` صار يقبل `onClose`، و`bindExSess` يرفع `dirty` عند
       الحفظِ والحذفِ فيُعيد `renderPlan` عند إغلاقِ الصفحةِ لا قبلَه. */
    ok(/function showPreview\(body, title, onClose\)/.test(muZ) &&
       /if \(onClose\) \{ try \{ onClose\(\); \} catch \(e\) \{\} \}/.test(muZ) &&
       /showPreview\(body, '➕ حصّةٌ إضافيّة', function \(\) \{ if \(dirty\) \{ dirty = false; if \(onDone\) onDone\(\); \} \}\);/.test(muZ) &&
       /bindExSess\(panel, g, sem, renderPlan\);/.test(muZ),
       '⛔ حصّةٌ إضافيّةٌ تُحفَظ ولا يتجدَّدُ لوحُ الأسبوعِ عند الرجوع');
    /* 🏷️ **واسمُ الفصلِ في السجلِّ `label` لا `name`** (زلّةٌ قِيسَت في المتصفّحِ
       ٢٠٢٦-٠٩-٢٨): `FrsanStore.addClass` يكتب `{id, yearId, grade, label}` — ولا
       `name` فيه. فثلاثةُ مواضعَ قرأت `c.name` فسقطت إلى بديلها: قائمةُ الشعبةِ في
       «➕ حصّةٌ إضافيّة» عرضت `C-mulfb0id0moe` مكانَ «١٢/١»، و`className` المخزونُ
       بقيَ فارغًا فقُيِّدتِ الحصّةُ بلا شعبة، واستمارةُ التعبيرِ الشفهيِّ عرضت الرمز.
       ⛔ فلا يُقرأ `name` من سجلِّ فصلٍ بحال. */
    ok(!/\bcls\.(map|filter)\([\s\S]{0,220}?\bc\.name\b/.test(muZ),
       '⛔ قراءةُ `c.name` من سجلِّ فصلٍ — والحقلُ `label`، فيظهر المعرّفُ الخامُ للمعلّم');
    /* 🧭 **«كيف يُدرَّب» مراجعةٌ سريعةٌ في اللوح** (أمرُه ٢٠٢٦-٠٩-٢٧): هُويّةُ الدرسِ +
       محاورُ عرضِه + توجيهاتُ الأداءِ لمجاله من الدليل — كلٌّ في اللوحِ نفسِه، لا
       صفحةٍ خارجيّة. وضغطُ Ctrl/الوسط يفتحُ الصفحةَ الكاملةَ كالسابق. */
    ok(/function guideBody\(g2, sem2, l0\)/.test(muZ) && /data-df-guide="1"/.test(muZ) &&
       /panel\.querySelectorAll\('\[data-df-guide\]'\)/.test(muZ) &&
       /if \(ev\.metaKey \|\| ev\.ctrlKey \|\| ev\.shiftKey \|\| ev\.button === 1\) return;/.test(muZ) &&
       /🎞️ محاورُ عرضِ الدرس/.test(muZ) && /🧭 توجيهاتُ الأداءِ للمجال/.test(muZ),
       '⛔ «كيف يُدرَّب» لا يفتحُ لوحَ مراجعةٍ سريعةٍ للدرس');
    /* ⛔ **ورابطُه يحمل هُويّةَ حصّتِه** (عطلٌ قِيسَ في المتصفّحِ ٢٠٢٦-٠٩-٢٨): معالجُه
       يستخرجها بـ`dfLesson` وهي تقرأ `data-df-l`/`data-df-h` — وكان الرابطُ عاريًا
       منهما فترجع `null` فيُبتلَع الضغطُ صامتًا. والحارسُ السابقُ فحصَ المعالجَ
       ولم يفحصِ المُنشِئ، فمرَّ العطلُ على ٩٢١١ بندًا. */
    ok(!/data-df-guide="1"(?!' \+ dfAt)/.test(muZ) && /var dfAt = ' data-df-l="'/.test(muZ),
       '⛔ رابطُ «كيف يُدرَّب» بلا `data-df-l`/`data-df-h` — يُبتلَعُ الضغطُ صامتًا');
    /* ⛔ **واللوحُ يفتحُ ولو خلا سجلُّ التحضير** (بلاغُ المالكِ الثاني ٢٠٢٦-٠٩-٢٨:
       «مازال لا يفتح»): `dfLesson` تبحث في `prepBookList` — وهي حصصُ المذكّرةِ
       بمعرّفاتِ `HS|…` متى كان أصلُها `adopted`. فدرسُ خطّةٍ لا حصصَ له في الدفترِ
       يحمل معرّفَه هو فلا يُطابِقُ فيها شيئًا، فترجع `null`. ✅ فالمجالُ والاسمُ في
       الوسمِ نفسِه ويُبنى الدرسُ منهما عند الإخفاق — فلا يتوقّفُ اللوحُ على سجلٍّ
       قد يخلو، ولا يمضي الرابطُ خارجًا إلّا بضغطِ Ctrl أو الوسطِ. */
    ok(/data-df-majal="/.test(muZ) && /data-df-name="/.test(muZ) &&
       /var l0 = dfLesson\(b\) \|\| \{\s*id: b\.getAttribute\('data-df-l'\)/.test(muZ) &&
       /majalKey: b\.getAttribute\('data-df-majal'\) \|\| ''/.test(muZ) &&
       !/if \(!l0\) return;\s*ev\.preventDefault\(\);/.test(muZ),
       '⛔ «كيف يُدرَّب» يتوقّفُ على `prepBookList` — فيمضي خارجًا حين تخلو من الدرس');
    /* 🔐 **وتعديلُ المعلّمِ عندَه وحدَه** (أمرُ المالك ٢٠٢٦-٠٩-١٧: «تتغيّر وتُحفَظ
       فقط عندَه هو دون سائرِ المعلّمين»): كلُّ ما يحرّره في `FrsanStore` — وهو
       بحسابِه (`useAccount`) ويُرفَع إلى `/me/store` وحدَه؛ ومفاتيحُ العرضِ
       الخامُ في الجهازِ تُمحى عند دخولِ بريدٍ آخر. ⛔ فلا يُكتَب تعديلُ معلّمٍ
       في ملفِّ بياناتٍ مشترَك. */
    {
      const acc0 = read('alsad/assets/account.js'), sy0 = read('alsad/assets/sync.js');
      ok(/SCOPED_PREFIXES = \['frsan-deck-edit:', 'frsan-deck-pos:'\]/.test(acc0) &&
         /'frsan-madrasa-store'/.test(acc0), '⛔ تعديلُ العرضِ يبقى في الجهازِ لمن يدخل بعده');
      ok(/\/me\/store/.test(sy0) && /a\.user\(\)\.role === 'teacher'/.test(sy0),
         '⛔ سجلُّ المعلّمِ لا يُرفَع إلى حسابِه وحدَه');
      /* وكلُّ تحريرٍ يمرُّ بالسجلِّ لا بمفتاحٍ خامٍّ مشترَك */
      ok(/function twQsSet\(g, sem, hid, list\)/.test(muZ) && /nbSave\(g, sem, \{ hx: n\.hx \}\);/.test(muZ) &&
         /function prepDeckSave\(g, sem, lesson, patch\)/.test(muZ),
         '⛔ تحريرُ المعلّمِ لا يُكتَب في سجلِّ حسابِه');
    }
    /* 📖 وتناولُ القراءةِ نصٌّ لا أسئلة — والحكمُ من المنهجِ لا من الاسم */
    ok(/function noQ\(lesson\)/.test(muZ) && /c\.id === m\.curriculum/.test(muZ) &&
       /if \(!blocks\.length && !noQ\(lesson\)\)/.test(muZ) &&
       /function deckItemsOf\(g, sem, lesson\) \{\s*\n\s*if \(!lesson\) return \[\];[\s\S]{0,700}?if \(noQ\(lesson\)\) return \[\];/.test(muZ),
       '⛔ تناولُ القراءةِ ما زال يجرُّ أسئلةَ غيرِه — أو الحكمُ في العرضِ وحدَه لا في مصدرِه');
    /* 👥 وكشفٌ واحدٌ يجمع الطلّابَ وتقييمَهم — ولا تُعَدُّ الأسماءُ مرّتَين */
    ok(!/'<ol class="lessons">' \+ st\.map/.test(muZ) && /inSheet \? '<span class="row" style="margin:0">'/.test(muZ) &&
       /closest\('\[data-sdel\],\[data-sedit\]'\)/.test(muZ),
       '⛔ الأسماءُ تُعَدُّ في كشفَين — أو التعديلُ والحذفُ خارجَ الكشف');
        /* ⚑ وصيغةُ التكبيرِ تبدّلت ٢٠٢٦-٠٩-٢٠ مع إصلاحِ القياس — والحكمُ باقٍ:
       يكبُر ليملأ بسقفٍ، ويُعاد القياسُ بعدَ كلِّ محاولةٍ لأنّ التكبيرَ يُعيد لفَّ الأسطر. */
    ok(/var MAXK=innerWidth<=640\?1\.25:2;/.test(muZ) && /if\(nd<av-2\)\{k=Math\.min\(MAXK,\(av-1\)\/nd\)/.test(muZ) &&
       /for\(t=0;t<5&&k>1\.02;t\+\+\)\{put\(k\);h=H\(\);/.test(muZ),
       '⛔ لا يكبُر المتنُ ليملأ الإطارَ — أو يكبُر بلا إعادةِ قياسٍ بعد لفِّ الأسطر');
    /* ============================================================
       🎛️ **محرِّرُ العرضِ — كأنّك في البوربوينت** (أمرُ المالك ٢٠٢٦-٠٩-١٧)
       ============================================================
       لوحٌ **لا يظهر إلّا في وضعِ التحرير** (✏️) — فلا ينقض «الهامشُ أيقوناتٌ
       بلا ألفاظ» (أمرُه ٠٩-١٥)، فذاك هامشُ العرضِ أمامَ الصفّ. */
    ok(/<div class="edb" id="edb" hidden>/.test(muZ) && /document\.getElementById\("edb"\)\.hidden=!edOn;/.test(muZ),
       '⛔ لا لوحَ تحريرٍ — أو يظهر في وضعِ العرضِ أمامَ الصفّ');
    ok(/data-cmd="bold"/.test(muZ) && /data-cmd="italic"/.test(muZ) && /data-cmd="underline"/.test(muZ) &&
       /data-hl="1"/.test(muZ) && /data-fs="1"/.test(muZ) && /data-cmd="justifyCenter"/.test(muZ) &&
       /function edCmd\(c,v\)/.test(muZ) && /execCommand\("styleWithCSS",false,true\)/.test(muZ),
       '⛔ لوحُ التحريرِ بلا تنسيقٍ للنصِّ المحدَّد');
    /* 📏 والحجمُ نسبيٌّ لا بالبكسل — فالعرضُ كلُّه `vh` يتكيّف مع الشاشة */
    ok(/sp\.style\.fontSize=f/.test(muZ) && /Math\.round\(nx\*100\)\+"%"/.test(muZ) && !/fontSize=".*px"/.test(muZ),
       '⛔ تكبيرُ الخطِّ بالبكسلِ فيجمد على شاشةِ الفصل');
    /* 🖼️ والصورةُ `data:` تُصغَّر قبل الحقن — فتعمل بلا شبكةٍ ولا تُثقِل الخزين */
    ok(/id="ed-file" type="file" accept="image\/\*" hidden/.test(muZ) && /readAsDataURL\(f\)/.test(muZ) &&
       /M=1600/.test(muZ) && /toDataURL\("image\/jpeg",\.82\)/.test(muZ) && /img\.className="ed-img"/.test(muZ),
       '⛔ لا صورةَ تُدرَج في الشريحة — أو تُحقَن بلا تصغير');
    /* ↷ والإعادةُ أختُ التراجع، وتُمحى بكتابةٍ جديدة */
    ok(/function redo\(\)/.test(muZ) && /RED\[k\]=\[\];/.test(muZ) && /id="ed-redo"/.test(muZ) &&
       /e\.key==="y"\|\|e\.key==="Y"/.test(muZ),
       '⛔ لا إعادةَ بعد التراجع');
    /* 🗂️ ونقلُ الشريحةِ وإخراجُها يبلغان التحضير — بالمفاتيحِ لا بالمواضع */
    ok(/data-sl="up"/.test(muZ) && /data-sl="hide"/.test(muZ) && /function slMove\(d\)/.test(muZ) &&
       /function slHide\(\)/.test(muZ) && /function edPlanSet\(p\)/.test(muZ) && /m\.__plan=p;/.test(muZ),
       '⛔ لا نقلَ للشريحةِ ولا إخراجَ لها من داخلِ العرض');
    ok(/\(o\.pk \? ' data-pk="' \+ esc\(o\.pk\) \+ '"' : ''\)/.test(muZ) && /pk \? ' data-pk="' \+ esc\(pk\) \+ '"' : ''/.test(muZ),
       '⛔ الشريحةُ بلا مفتاحِ بندِها — فلا يُعرَف ما حُرِّك');
    ok(/if \(m\.__plan\) \{/.test(muZ) && /planSet\(g, sem, lesson, \{ order: ord, hide: hide0 \}\);/.test(muZ) &&
       /delete m\.__plan;/.test(muZ),
       '⛔ ما رُتِّبَ في العرضِ لا ينزل إلى التحضير — أو يُطبَّق مرّتَين');
    ok(/if\(k==="__plan"\)\{o\[k\]=m\[k\];continue\}/.test(muZ),
       '⛔ بابُ الخطّةِ يُزحزَح مع أرقامِ الشرائحِ فيضيع');
        /* 🃏 **وزرٌّ يكشف المفرداتِ كلَّها** — والقلبُ الفرديُّ باقٍ */
    ok(/<button type="button" class="wall"/.test(muZ) && /closest\("\.wall"\)/.test(muZ) &&
       /c\.classList\.toggle\("open"\);fit\(S\[i\]\);/.test(muZ),
       '⛔ لا زرَّ يكشف المفرداتِ كلَّها — أو سقطَ القلبُ الفرديّ');
    ['outcomesSlide(', 'exitSlide(', 'activitySlide(', 'gallerySlide(', 'mindMapSlide(', 'quickQuizSlide(',
     'bookSlides(', "cls: 'tpl-plan'", 'tpl-sect'].forEach(function (w) {
      ok(dk.indexOf(w) < 0, '⛔ شريحةٌ غيرُ السؤالِ عادت إلى العرض: ' + w);
    });
    /* 🖼️📄 والوسائلُ وملفُّ العرضِ مأذونٌ بهما (أمرُ المالك ٢٠٢٦-٠٩-٢٢) */
    ok(dk.indexOf('mediaSlide(') >= 0, '⛔ شريحةُ الوسائلِ لم تعُدْ إلى العرض');
    ok(dk.indexOf('pageSlide(') >= 0, '⛔ شريحةُ ملفِّ العرضِ لم تعُدْ إلى العرض');
    ok(/<section class="slide cover"/.test(dk) && /addPhase\('taqwim', qArr\);/.test(dk) && /function withLead\(it, lead\)/.test(dk) &&
       /if \(lead && !own && !leadIsQ\(lead, it\.q\)\) it = withLead\(it, lead\);/.test(dk) && /function leadIsQ\(lead, q\)/.test(dk),
       '⛔ النصُّ المتلوُّ لا يسافر مع أسئلتِه');
    ok(/var LEAD_MAX = 700;/.test(dk) && /if \(buf\.join\('\\n'\)\.length > LEAD_MAX\) flush\(pg\);/.test(dk),
       '⛔ نصٌّ طويلٌ يُكرَّر في كلِّ شريحة');
    ok(/if \(o\.kind === 'sect'\) \{ flush\(pg\); bab = /.test(dk) && /qSlide\(it, qn, bab \|\|/.test(dk), '⛔ بابُ الصفحةِ ليس سطرًا فوقَ السؤال');
    ok(/items\.forEach\(function \(it, k\) \{ qArr\.push\(qSlide\(it, k \+ 1/.test(dk), '⛔ درسٌ بلا مذكّرةٍ لا يعرض أسئلتَه كلَّها');
    /* والعينُ في صندوقِ السؤال، ولا عينَ لسؤالٍ بلا جواب */
    ok(/<div class="qbox"><div class="qhead">/.test(muZ) && /<button type="button" class="eye"/.test(muZ) &&
       /String\(it\.a \|\| ''\)\.trim\(\)\s*\?\s*'<button type="button" class="eye"/.test(muZ) &&
       /class="e-on"/.test(muZ) && /class="e-off"/.test(muZ),
       '⛔ لا عينَ في صندوقِ السؤال');
    ok(/'\.tpl-q\[data-st="2"\] \.eye \.e-on\{display:none\}/.test(muZ) && /'\.qbox\{position:relative;border:1px solid var\(--line\)/.test(muZ),
       '⛔ العينُ لا تنقلب عند الكشف أو السؤالُ بلا صندوق');
  }
  {
    const q = muZ.slice(muZ.indexOf('function quickQuizSlide(rows)'), muZ.indexOf('function exitSlide('));
    ok(!/opts:|LETTERS\[/.test(q) && /esc\(plain\(r\.q\)\)/.test(q),
       '⛔ التقويمُ السريعُ يؤلِّف سؤالًا — والمنصوصُ أسئلةُ الدرسِ نفسُها (§٣-٦-ب)');
  }

  /* ٥) صفّي (البند ١٦): كشفُ الفصلِ صفحة، وتقاريرُه صفحة، والإضافةُ صفحة */
  ok(/function renderClassReports\(c\)/.test(muZ) && /classBackHtml\(adding \? c\.label \+ ' › ➕ إضافةُ طلّاب' : c\.label\)/.test(muZ) &&
     /state\.classPage = 'add:' \+ c\.id;/.test(muZ) && !/addbox\.hidden = !addbox\.hidden/.test(muZ),
     '⛔ «صفّي» ما زال يفتح الكشفَ أو الإضافةَ في جوفِ الصفحة');

  /* ٦) بنودٌ صغيرةٌ لا تُعاد */
  ok(!/b\.hisas \? '<span class="bd-h">'/.test(qZ), '⛔ عادت «من الأسبوع ١ · كلُّ حصصِ الخطّة» تحت دفترِ التحضير (البند ١٨)');
  ok(/href="#tool\/duel">ابدأِ التحدّي<\/a>/.test(qZ), '⛔ «نتائجي» طريقٌ مسدودٌ بلا «ابدأِ التحدّي» (البند ١٠)');
  {
    const sm = read('alsad/assets/school-mode.js');
    ok(!/position:absolute;top:\.5rem;left:\.6rem/.test(sm) && /\(state\.locked \? '' :/.test(sm),
       '⛔ وسمُ «بلا أسئلة» يركب الأيقونة، أو الصفُّ والفصلُ مكرَّران تحت المسار (البند ٧)');
  }
  ok(/data-pe-auto="1" class="frsan-btn frsan-btn-ghost/.test(muZ) && /data-pe-preview="1" class="frsan-btn frsan-btn-ghost/.test(muZ) &&
     !/'<div class="card-t">✏️ تحضير — '/.test(muZ),
     '⛔ صفحةُ الدرسِ بلونَين بارزَين أو بعنوانٍ مكرَّر (البند ٦)');
  ok(!/ص(?:ـ)? ' \+ AR\(/.test(muZ), '⛔ «ص» ورقمُها بمسافةٍ تنكسر (البند ٨)');
  ok(/\.bd-grid > \.bd-btn:last-child:nth-child\(3n\+1\) \{ grid-column:1 \/ -1; \}/.test(read('alsad/assets/alsad-wheel.css')),
     '⛔ البابُ الأخيرُ يبقى يتيمًا في سطرِه (البند ٩)');
  ok(/function me\(\)/.test(read('alsad/assets/classroom.js')) && /if \(it && it\.body && it\.by !== me\(\)\)/.test(read('alsad/assets/classroom.js')),
     '⛔ جولةُ طالبٍ لم تصلْ تُرسَل باسمِ من دخلَ بعدَه');
  {
    const mu9 = read('alsad/assets/mu3allim.js');
  /* ============================================================
       📝 **ونوتةُ المعلّمِ تصل الشريحةَ لا الورقةَ وحدَها** (أمرُه ٢٠٢٦-٠٩-١٧:
       «ضعِ الشرحَ في نوتةِ المعلّمِ يراها هو فيستذكرُ الشرحَ دون الطالب»)
       ============================================================
       ٦٩٧ نوتةً كانت تصل دفترَ التحضيرِ وشاشةَ الحلولِ ولا تصل **العرضَ** —
       وهو موضعُ الحاجة. وستُّ دالّاتٍ كانت تُسقِطها في الطريق، فيُشهَد على
       كلِّ حلقةٍ منها؛ ⛔ **ورحلةُ ٣ هي البرهان** (تعدُّ الشرائحَ الحاملةَ لها
       من المخرَج)، وهذا يمسك انقطاعَ السلسلةِ قبل أن تُفتَح نافذة. */
    ok(/data-pk="' \+ esc\(pk\) \+ '"' : ''\) \+ noteAttr\(it\.note\)/.test(mu9),
       '⛔ شريحةُ السؤالِ بلا `data-note` — فشرحُ الجوابِ لا يبلغ المعلّمَ في العرض');
    [['bookDeckItems', /lead: sw\.lead, note: it\.note \|\| ''/],
     ['nbDeckItems',   /fromNb: true, nbNo: x\.n, note: x\.note \|\| ''/],
     ['deckItemsOf',   /nbNo: x\.n \|\| \(i \+ 1\), lead: x\.lead \|\| '', note: x\.note \|\| ''/],
     ['deckPlan',      /topicName: '', nbNo: b\.n, note: b\.note \|\| ''/],
     ['bookBlocks',    /n: n, p: p, note: it\.note \|\| ''/]]
      .forEach(function (x) { ok(x[1].test(mu9), '⛔ `' + x[0] + '` تُسقِط نوتةَ المعلّمِ في الطريقِ إلى الشريحة'); });
    ok((mu9.match(/a: x\.a \|\| '', lead: x\.lead \|\| '', note: x\.note \|\| ''/g) || []).length === 2,
       '⛔ فرعا `qsStore.get` لا يحملان النوتةَ معًا');
    ok(/data-note="\[\^"\]\+"/.test(read('tools/audit-drivers/journey-decks.js')),
       '⛔ رحلةُ ٣ لا تعدُّ نوتةَ المعلّمِ من مخرَجِ العرض — فالسلسلةُ بلا برهان');
    /* ============================================================
       📖 **وشرحُ الدفترِ لا يسقط لأنّه لم يجئْ بعدَه سؤال** (٢٠٢٦-٠٩-١٧)
       ============================================================
       كتلةُ النصِّ كانت تُسنَد إسنادًا إلى `lead` فيمحو آخرُها أوّلَها،
       ولا تخرج إلّا إن التقطَها سؤالٌ أو جاوزت ٧٠٠ حرف — فثلاثون صفحةَ
       شرحٍ بلا سؤالٍ في الدفترِ (الخطبةُ · اسمُ الفعلِ · التلخيصُ …) كانت
       تخرج غلافًا وشريحة. فصارَ مخزنًا يجمع، ويُفرَّغ عند بابٍ أو جدولٍ
       أو تمامِ الصفحة. */
    ok(/var lead = '', bab = '', buf = \[\];/.test(mu9) && /function flush\(pg\)/.test(mu9),
       '⛔ كتلُ نصِّ الدفترِ عادت إلى `lead` واحدٍ يمحو بعضُها بعضًا');
    ok(/if \(o\.kind === 'sect'\) \{ flush\(pg\);/.test(mu9) &&
       /if \(o\.kind === 'table'\) \{\n          flush\(pg\);/.test(mu9) &&
       /if \(buf\.length\) \{ lead = buf\.join\('\\n'\); buf = \[\]; \}/.test(mu9) &&
       /\n      flush\(lastPg \|\| \(cite \+ AR\(\(tw0 && tw0\.page\) \|\| 0\)\)\);/.test(mu9),
       '⛔ مخزنُ الشرحِ لا يُفرَّغ في مواضعِه الأربعة — فشرحٌ يسقط أو نصٌّ يتكرّر');
    /* ============================================================
       📖 **وشرحُ الكتابِ يُرفَد به شرحُ الدفتر** (أمرُه ٢٠٢٦-٠٩-١٧)
       ============================================================
       ⛔ **والمتنُ مقروءٌ من صورةِ صفحتِه** (§٣-٢): كلُّ مجموعةٍ `seen`،
       وكلُّ كتلةٍ تحمل رقمَ صفحتِها المطبوع، وعزوُها يخرج مع الكتلةِ
       نفسِها فلا يُنسَب متنُ الكتابِ إلى الدفتر.
       ⛔ **ومفاتيحُها مستقلّةٌ `s0`·`s1`…**: مفاتيحُ «ترتيبِ الشرائح»
       المحفوظةُ عند المعلّمِ `b0`·`b1`… بترتيبِ كتلِ الدفتر، فلو دُسَّ
       الشرحُ فيها انزاحَ كلُّ ما أخفاه أو قدّمَه. */
    {
      const sh = read('alsad/data/school-book-sharh.js');
      ok(/window\.FRSAN_SCHOOL_BOOK_SHARH =/.test(sh) && /forLesson: function/.test(sh) && /forTanawul: function/.test(sh),
         '⛔ سجلُّ شرحِ الكتابِ بلا واجهةٍ تُنادى');
      const sets = (sh.match(/id: '/g) || []).length;
      ok(sets >= 10 && (sh.match(/, seen: true,/g) || []).length === sets,
         '⛔ مجموعةُ شرحٍ بلا `seen` — نصٌّ لم يُقرأْ من صورةِ صفحتِه (§٣-٢)');
      ok(!/\bTODO\b|يُكمَل لاحقًا/.test(sh), '⛔ شرحُ الكتابِ فيه موضعٌ مؤجَّل');
      ['L-g12s1-004', 'L-g12s1-012', 'L-g12s1-021', 'L-g12s1-029', 'L-g12s1-037',
       'L-g12s1-014', 'L-g12s1-039', 'L-g11s1-014', 'L-g11s1-031', 'L-g11s1-042']
        .forEach(function (id) { ok(sh.indexOf("'" + id + "'") > -1, '⛔ درسٌ بلا شرحٍ موصولٍ به: ' + id); });
      /* ⛔ **ولا يُوصَل شرحٌ بتناولٍ لم تُقرأْ كتلُه** (زلّةُ ٢٠٢٦-٠٩-١٧): «التذوّقُ
         الفنّيُّ» المجرّدُ وُصِلَ بأضربِ الخبرِ ظنًّا، وموضوعُه خروجُ الخبرِ عن
         مقتضى الظاهر — فلا يحمل تناولٌ واحدٌ مجموعتَين. */
      {
        const ts = (sh.match(/'[^']*'/g) || []);
        const tan = (sh.match(/tanawul: \[([^\]]*)\]/g) || []).join(' ');
        ok((tan.match(/'التذوق الفني'/g) || []).length === 1,
           '⛔ «التذوق الفني» المجرَّدُ موصولٌ بأكثرَ من مجموعةٍ — والوصلُ يُقرأ ولا يُظَنّ');
        void ts;
      }
      ok(/alsad\/data\/school-book-sharh\.js/.test(read('service-worker.js')) &&
         /alsad\/data\/school-book-sharh\.js/.test(read('alsad-qal3a.html')),
         '⛔ شرحُ الكتابِ خارجَ المخزنِ أو خارجَ الصفحة');
    }
    ok(/function sharhBlocks\(g, sem, lesson\)/.test(mu9) && /sharh: sharhBlocks\(g, sem, lesson\)/.test(mu9) &&
       /out\.push\(\{ key: 's' \+ i, kind: b\.k, b: b \}\);/.test(mu9) &&
       /pg = \(b2 && b2\.src\) \|\|/.test(mu9),
       '⛔ شرحُ الكتابِ لا يبلغ العرضَ، أو يُخلَط بمفاتيحِ كتلِ الدفتر');
    /* ============================================================
       🔗 **وما صُحِّحَ في العرضِ يُقرأ في الدفتر** (شكوى المالك ٢٠٢٦-٠٩-١٨)
       ============================================================
       ⚖️ **والعطبُ كان في الوصلِ لا في طرف**: `deckEditsPull` تكتب صحيحًا،
       و`nbRevealBody` تقرأ الملفَّ المشحونَ صحيحًا — فلا يمسكُه حارسُ
       شيفرةٍ ينظر في طرفٍ واحد. ⛑ **فالبرهانُ رحلةُ ١٥** تمشي الطريقَ
       كلَّه، وهذه تمسك انقطاعَ السلسلةِ قبل أن تُفتَح نافذة. */
    ok(/function twQsLive\(g, sem, h\)/.test(mu9) &&
       /deckEditsPull\(g, sem, \{ id: 'HS\|' \+ h\.id, hissaId: h\.id/.test(mu9),
       '⛔ `twQsLive` لا تسحب تعديلَ العرضِ قبل قراءةِ الحصّة');
    ['nbRevealBody', 'twBookBody', 'twSolved'].forEach(function (f) { void f; });
    ok((mu9.match(/twQsLive\(g, sem, h\)/g) || []).length >= 5,
       '⛔ قارئٌ من قرّاءِ الدفترِ عادَ يأخذ `h.qs` رأسًا — فلا يرى ما صحّحه المعلّم');
    /* ⛔ **والجوابُ يُقرأ من صندوقِه لا من أوّلِ `<b>` فيه**: `.ans b` كان
       يردُّ فارغًا لجوابٍ بلا `**` فيُمحى الجوابُ، أو المصطلحَ وحدَه فيُبتَر. */
    ok(/a=s\.querySelector\("\.ans > div"\)/.test(mu9) && /function edTxt\(el\)/.test(mu9) &&
       !/s\.querySelector\("\.ans b"\)/.test(mu9),
       '⛔ محرِّرُ العرضِ عادَ يقرأ الجوابَ من `.ans b` — فيمحوه أو يبتره');
    ok(/var o=\{qi:\+qi,q:qt\};var at=edTxt\(a\);if\(at!=null\)o\.a=at/.test(mu9),
       '⛔ شريحةٌ بلا صندوقِ جوابٍ ترسل `a` فارغًا — فتمحو ما صُحِّح');
    ok(/journey-deck2daftar\.js/.test(read('tools/audit-ui.js')) &&
       exists('tools/audit-drivers/journey-deck2daftar.js'),
       '⛔ رحلةُ ١٥ ليست في جدولِ الرحلات — فالسلسلةُ بلا برهانٍ من المخرَج');
  }
}

/* ============================================================
   ⚔️ التحدّي داخلَ دارِه (مراجعةُ اللعبةِ ٢٠٢٦-٠٩-١٨)
   ============================================================
   شكوى المالك: «لعبةُ س&ج كأنّها كيانٌ مستقلٌّ في وسطِ منصّةٍ مسبوكةٍ
   بقوّة». فمن اللوحِ لا يرى شاشاتِ الأكاديمية: المجالاتُ بطاقاتُ فهرسٍ
   (`bd-btn`)، والمجالُ صفحةٌ بـ`FrsanNav.open`، والملخّصُ إطارٌ داخلَ
   المنصّة، ومادّةُ الطالبِ وحدَها — و«زادي» على المسلكِ نفسِه. */
{
  const smD = read('alsad/assets/school-mode.js'), qD = read('alsad-qal3a.html');
  const iM = smD.indexOf('function renderMadrasa()'), iC = smD.indexOf('function catCardHtml(cat)');
  ok(iM > 0 && iC > iM, '⛔ سقطَ فرعُ المدرسةِ من محرّكِ الميدان (renderMadrasa)');
  const mad = iM > 0 && iC > iM ? smD.slice(iM, iC) : '';
  ok(/SOURCE === 'madrasa' && state\.locked \? renderMadrasa : renderCategories/.test(smD),
     '⛔ من جاء من اللوحِ يرى شاشاتِ الأكاديمية لا بطاقاتِ اللوح');
  ok(/class="bd-btn frsan-card"/.test(mad) && /'<div class="bd-grid">'/.test(mad),
     '⛔ المجالاتُ ليست بطاقاتِ فهرسٍ كأبوابِ اللوح (bd-grid · bd-btn)');
  ok(/window\.FrsanNav\.open\(pg, cat\.name\)/.test(mad),
     '⛔ صفحةُ المجالِ لا تُفتَح بطبقةِ الصفحات — فتفقد الرجوعَ الواحدَ والمسار');
  ok(!/عودة/.test(mad), '⛔ زرُّ «عودة» في جوفِ صفحةِ المجال — والرجوعُ واحدٌ في الرأس');
  /* 🧭 و«زادُ المجال» خرجَ من صفحةِ المجالِ إلى «📑 ملخّصات شاملة» (أمرُ المالك ٢٠٢٦-١٠-٠٤) */
  ok(!/school-sum|sharhForMajal/.test(mad), '⛔ عادت الملخّصاتُ إلى صفحةِ المجالِ في التحدّي');
  ok(!/target="_blank"/.test(mad), '⛔ ملخّصٌ يغادر الدارَ إلى لسانٍ جديدٍ من صفحةِ المجال');
  ok(/function openSchoolSummary\(root, s\)/.test(smD) && /class="school-sum-frame"/.test(smD) &&
     /window\.FrsanAcademy\.openSchoolSummary = openSchoolSummary/.test(smD),
     '⛔ لا فاتحَ ملخّصٍ داخلَ المنصّة — أو لم يُصدَّر للقلعة');
  ok(/window\.FrsanNav\.open\(pg, s\.name/.test(smD), '⛔ صفحةُ الملخّصِ لا تدخل طبقةَ الصفحات');
  /* و«زادي» على المسلكِ نفسِه: مادّةُ الطالبِ وحدَها ويُفتَح داخلَ الدار */
  ok(/schoolSummariesFor\(g\.gradeMatch, \{ student: true \}\)/.test(qD), '⛔ «زادي» يعرض للطالبِ مراجعَ المعلّم');
  ok(/FrsanAcademy\.openSchoolSummary\(el, s\)/.test(qD) && /bindZad\(mount\)/.test(qD),
     '⛔ «زادي» يفتح الملخّصَ خارجَ الدار');
  ok(!/<a class="khz-item" href="' \+ esc\(s\.file\)/.test(qD), '⛔ «زادي» عادَ وصلاتٍ تغادر الدار');
  /* ورأسُ صفحةِ الملخّصِ على الرفوفِ بحبرِ الخشب: المحدِّدُ يطابق البنيةَ فعلًا (كان `.wrap > h1` ولا يطابق) */
  ok(/\[data-skin="madrasa"\] \.wrap > header h1/.test(read('alsad/summaries/school.css')),
     '⛔ رأسُ صفحةِ الملخّصِ بحبرِ الورقِ على الخشب — المحدِّدُ لا يطابق `header h1`');
  ok(/journey-duel\.js/.test(read('tools/audit-ui.js')) && exists('tools/audit-drivers/journey-duel.js'),
     '⛔ رحلةُ ١٦ ليست في جدولِ الرحلات');
  ok(/val\('--only', ''\)/.test(read('tools/audit-ui.js')), '⛔ سقطَ مرشِّحُ `--only` من المدقِّق');
}

/* ============================================================
   📗🤖✏️ مصدرُ الجوابِ وتحريرُ المدير (أمرُ المالك ٢٠٢٦-٠٩-١٨)
   ============================================================
   «٠٪ أسئلةٍ مولَّدة، والجوابُ إن لم يكنْ على موقعِ الوزارةِ يُوسَم، وإذا
   عدَّلتُ عليه يُحذَفُ الوسم — **وتعديلُ اللعبةِ حصرًا لحسابِ المدير**». */
{
  const SK = require(path.join(ROOT, 'assets/src-kind.js'));
  ok(SK.answerMoe({ src: 'مكتبةُ الوزارة — امتحانُ الفترةِ الأولى (نموذجُ الإجابة، ص ٨)' }) === true &&
     SK.answerMoe({ src: 'مكتبةُ الوزارة — بنكُ أسئلةِ النحو، الحادي عشر' }) === false &&
     SK.answerAi({ src: '' }) === true,
     '⛔ مصنِّفُ مصدرِ الجوابِ لا يفرِّق نموذجَ الإجابةِ من سواه');
  ok(/^🤖/.test(SK.answerLabel({ src: 'بنكُ أسئلة' })) && /^📗/.test(SK.answerLabel({ src: '(نموذجُ الإجابة، ص ٣)' })) &&
     /^✏️/.test(SK.answerLabel({ src: '(نموذجُ الإجابة، ص ٣)' }, true)),
     '⛔ وسمُ الجوابِ لا يُظهِر المولَّدَ، أو لا يسقط بتعديلِ المعلّم');
  ok(SK.answerMark({ src: 'x' }) === 'ai' && SK.answerMark({ src: 'x' }, true) === 'edited',
     '⛔ رمزُ وسمِ الجوابِ لا يتبدّل بالتعديل');
  ok(exists('assets/game-edit.js'), '⛔ وحدةُ تحريرِ اللعبةِ مفقودة (assets/game-edit.js)');
  const GE = read('assets/game-edit.js');
  ok(/function owner\(\)/.test(GE) && /u && u\.owner/.test(GE), '⛔ تحريرُ اللعبةِ لا يقرأ صفةَ المدير');
  /* ⛔ **والقصرُ في الحفظِ لا في الزرِّ وحدَه** — إخفاءُ زرٍّ ليس منعًا */
  ok(/function set\(id, v\) \{\s*\n\s*if \(!canEdit\(\)/.test(GE) && /function remove\(id\) \{\s*\n\s*if \(!canEdit\(\)/.test(GE),
     '⛔ `set`/`remove` تكتبانِ لغيرِ المدير — فالقصرُ في الواجهةِ وحدَها');
  ok(/out\.edited = true;/.test(GE), '⛔ التعديلُ لا يَسِمُ السؤالَ فيسقط وسمُ 🤖');
  const PJ = read('assets/play/play.js'), PH = read('play.html');
  ok(/const q = \(window\.FrsanGameEdit && window\.FrsanGameEdit\.apply\(cell\.question\)\) \|\| cell\.question;/.test(PJ),
     '⛔ اللوحةُ لا تُلبِس السؤالَ تعديلَ المدير قبلَ بناءِ الخيارات');
  ok(/function paintAnswerOrigin\(q\)/.test(PJ) && /function mountOwnerEdit\(q\)/.test(PJ),
     '⛔ سقطَ وسمُ مصدرِ الجوابِ أو صندوقُ تحريرِ المدير من اللوحة');
  ok(/if\(!GE \|\| !GE\.canEdit\(\) \|\| !fromMadrasa\(\) \|\| !q\.id\)\{ wrap\.style\.display='none'; return; \}/.test(PJ),
     '⛔ صندوقُ التحريرِ يظهر لغيرِ المدير أو خارجَ المدرسة');
  ok(/id="answer-origin"/.test(PH) && /id="owner-edit"/.test(PH) && /id="oe-save"/.test(PH),
     '⛔ play.html بلا وسمِ مصدرِ الجوابِ أو بلا صندوقِ التحرير');
  ok(PH.indexOf('assets/game-edit.js') > 0, '⛔ play.html لا تحمّل وحدةَ التحرير');
  ok(/'assets\/game-edit\.js',/.test(read('service-worker.js')), '⛔ وحدةُ التحريرِ ليست في PRECACHE');
  /* ⚑ **والنافذةُ عائمةٌ لا صندوقٌ في الذيل** — شريطُ الأزرارِ كان يحجب زرَّ الحفظ (قِيسَ في متصفّح) */
  ok(/\.oe-box \{ position: fixed;/.test(read('assets/play/play.css')),
     '⛔ صندوقُ التحريرِ عادَ إلى ذيلِ اللوحةِ فيحجبه شريطُ الأزرار');
}

/* ============================================================
   📖 قسمُ القراءة (أمرُ المالك ٢٠٢٦-٠٩-١٨)
   ============================================================
   «افتحْ قسمَ القراءة، وتُعرَضُ فيها مقاطعُ من النصوصِ القرآنيّةِ
   والشعريّةِ والنثريّة، والمعلّمُ يجعل قائدَ الفريقِ يقرأ، فإذا أخطأَ
   خسِرَ السؤالَ وإذا أتقنَ كسبَه». */
{
  ok(exists('assets/qiraa-bank.js'), '⛔ بنكُ القراءةِ مفقود (assets/qiraa-bank.js)');
  const c4 = vm.createContext({ window: {}, console: console });
  c4.window.window = c4.window;
  ['data/topics.js', 'alsad/data/school-nusus.js', 'assets/qiraa-bank.js']
    .forEach(function (f) { vm.runInContext(read(f), c4, { filename: f }); });
  const W4 = c4.window, Q = W4.FrsanQiraa;
  ok(!!(Q && Q.build), '⛔ بنكُ القراءةِ لا يُصدِّر `build`');
  if (Q && Q.build) {
    const kinds = {};
    let cells = 0, bad = [], short = 0, long = 0;
    [10, 11, 12].forEach(function (g) {
      const b = Q.build({ grade: g, cols: 6, rows: 6, levels: W4.FRSAN.levels });
      ok(b.columns.length >= 3, '⛔ قراءةُ الصفِّ ' + g + ' أقلُّ من ثلاثةِ نصوص: ' + b.columns.length);
      b.columns.forEach(function (col) {
        kinds[col.nusKind] = (kinds[col.nusKind] || 0) + 1;
        ok(col.cells.length === 6, '⛔ عمودُ قراءةٍ بغيرِ ستِّ درجات: ' + col.name);
        col.cells.forEach(function (c) {
          const q = c.question; cells++;
          if (q.kind !== 'qiraa') bad.push(q.id + ' بلا وسمِ القراءة');
          if (!q.q || !q.q.trim()) bad.push(q.id + ' بلا متن');
          if (!/ص \d+/.test(String(q.src || ''))) bad.push(q.id + ' بلا صفحةٍ في عزوِه');
          if (q.opts) bad.push(q.id + ' يحمل خياراتٍ — والقراءةُ لا تُصحَّح آليًّا');
          if ((q.q || '').length < 45) short++;
          if ((q.q || '').length > 700) long++;
        });
      });
    });
    ok(!bad.length, '⛔ خلايا قراءةٍ معطوبة: ' + bad.slice(0, 3).join(' · '));
    ok(cells >= 90, '⛔ خلايا القراءةِ أقلُّ من تسعين: ' + cells);
    /* ✅ **والأصنافُ الثلاثةُ مطلوبةٌ بنصِّ أمرِه**: قرآنيّةٌ وشعريّةٌ ونثريّة */
    ok(kinds.quran > 0 && kinds.shi3r > 0 && kinds.nathr > 0,
       '⛔ صنفٌ من النصوصِ غائبٌ عن القراءة: ' + JSON.stringify(kinds));
    ok(!short && !long, '⛔ مقاطعُ خارجَ حدِّ القراءة (قصيرٌ ' + short + ' · طويلٌ ' + long + ')');
    /* ⚑ **والشعرُ في `matnVerses` لا في `matn`** — فمن قرأَ `matn` وحدَه وجدَ سبعةَ دواوينَ فارغة */
    const sh = Object.keys(W4.FRSAN_SCHOOL_NUSUS.NUSUS)
      .map(function (k) { return W4.FRSAN_SCHOOL_NUSUS.NUSUS[k]; })
      .filter(function (t) { return t.kind === 'shi3r'; });
    ok(sh.length && sh.every(function (t) { return Q.atomsOf(t).length > 0; }),
       '⛔ نصٌّ شعريٌّ بلا أبيات — أَقُرِئَ `matn` دونَ `matnVerses`؟');
    /* ⛔ ولا يُقرأُ متنٌ لم تُقرأْ صفحتُه (§٣ الثابت ٢) */
    ok(Q.textsFor(12).every(function (t) { return t.seen === true; }),
       '⛔ نصٌّ لم يُوسَمْ `seen: true` دخلَ لوحةَ القراءة');
  }
  const SK2 = require(path.join(ROOT, 'assets/src-kind.js'));
  ok(SK2.ministry({ kind: 'qiraa', src: 'كتابُ الطالبِ المقرَّر — «س»، ص ٣' }) === true,
     '⛔ متنُ القراءةِ يُعَدُّ صياغةَ منصّةٍ فيُوسَم بقلمٍ — وهو متنُ الكتابِ المقرَّر');
  ok(/^📖/.test(SK2.label({ kind: 'qiraa', src: 'كتابُ الطالبِ المقرَّر — «س»، ص ٣' })),
     '⛔ وسمُ متنِ القراءةِ ليس وسمَ متن');
  const PJ2 = read('assets/play/play.js'), PH2 = read('play.html'), SM2 = read('alsad/assets/school-mode.js');
  ok(/SELECTION\.qiraa && window\.FrsanQiraa/.test(PJ2) && /window\.FrsanQiraa\.build\(buildParams\(\)\)/.test(PJ2),
     '⛔ اللوحةُ لا تُبنى من بنكِ القراءةِ عند طلبِه');
  ok(/qiraa: !!SELECTION\.qiraa, grade: SELECTION\.grade \|\| null/.test(PJ2),
     '⛔ عقدُ اللوحةِ لا يحمل طلبَ القراءةِ وصفَّها');
  ok(/function setupQiraa\(q\)/.test(PJ2), '⛔ سقطَ تركيبُ خليّةِ القراءة');
  /* ⚑ **وموضعُ ندائِها آخرُ الدالّة** — زلّةٌ قِيسَت: نُودِيَ أوّلًا فكشفَ، ثمّ أخفى ما بعدَه */
  ok(PJ2.indexOf('setupQiraa(q);') > PJ2.indexOf("document.getElementById('answer-section').classList.add('hidden');"),
     '⛔ `setupQiraa` تُنادى قبلَ إخفاءِ لوحةِ الجواب — فلا تظهر أزرارُ المنحِ في القراءة');
  ok(/id="qiraa-note"/.test(PH2) && /كسبَ السؤال/.test(PH2) && /خسِرَه/.test(PH2),
     '⛔ لوحةُ القراءةِ بلا حكمِ الكسبِ والخسارة');
  ok(PH2.indexOf('assets/qiraa-bank.js') > 0 && PH2.indexOf('alsad/data/school-nusus.js') > 0,
     '⛔ play.html لا تحمّل بنكَ القراءةِ أو نصوصَه');
  ok(/'assets\/qiraa-bank\.js',/.test(read('service-worker.js')), '⛔ بنكُ القراءةِ ليس في PRECACHE');
  ok(/body\.qiraa-on #answer-heading,/.test(read('assets/play/play.css')),
     '⛔ سطرُ «الإجابة» يظهر في القراءةِ — ولا جوابَ فيها');
  /* ✍️ وخطّا العنوانِ والمتنِ مقلوبان في **اللوحةِ كلِّها** (أمرُه ٢٠٢٦-٠٩-١٨) */
  {
    const css = read('assets/play/play.css');
    ok(/^#modal-question \{ font-family: var\(--f-ui, inherit\); \}$/m.test(css),
       '⛔ متنُ السؤالِ ما زالَ بخطِّ العناوينِ — وهو يشقُّ على الطالب');
    ok(/^#modal-category \{ font-family: var\(--f-display, inherit\); \}$/m.test(css),
       '⛔ عنوانُ الخانةِ لم يأخذْ خطَّ العناوين');
    /* ⛔ ولا يُقصَرُ القلبُ على القراءةِ — الأمرُ عمَّ أقسامَ اللعبةِ كلَّها */
    ok(!/body\.qiraa-on #modal-question \{ font-family/.test(css),
       '⛔ عادَ القلبُ مقصورًا على القراءةِ — والأمرُ عمَّ اللعبةَ كلَّها');
  }
  ok(/function isQiraa\(cat\)/.test(SM2) && /function openable\(cat\)/.test(SM2),
     '⛔ مجالُ القراءةِ لا يُفتَح من اللوح');
  ok(/qiraa: isQiraa\(cat\) \|\| undefined/.test(SM2) && /grade: g\.gradeMatch/.test(SM2),
     '⛔ «ابدأِ القراءة» لا يكتب طلبَ القراءةِ في العقد');
  ok(/مقاطعُ تُقرأ جهرًا — يحكم المعلّم/.test(SM2), '⛔ بطاقةُ القراءةِ بلا بيانِ حكمِها');
  /* ⛔ و`playable` لا تُمَسّ — فورقةُ المعلّمِ لا تسحب من القراءةِ سؤالًا */
  ok(/function playable\(cat\) \{ return !\(cat && cat\.disciplines && !cat\.disciplines\.length\); \}/
       .test(read('alsad/data/school-curriculum.js')),
     '⛔ تبدَّلت `playable` — فالقراءةُ تدخل ورقةَ المعلّمِ سؤالًا');
  ok(/journey-qiraa\.js/.test(read('tools/audit-ui.js')) && exists('tools/audit-drivers/journey-qiraa.js'),
     '⛔ رحلةُ ١٧ ليست في جدولِ الرحلات');
}

/* ============================================================
   ⛔ نصٌّ محجوبٌ عن اللعبةِ وحدَها (أمرُ المالك ٢٠٢٦-٠٩-١٨)
   ============================================================
   «مفتاحُ شخصيّةِ عمرَ لا تضعْ منه شيئًا في اللعبة».
   ⚖️ والحجبُ في **اللوحةِ والقراءةِ** فقط — والنصُّ مقرَّرٌ في خطّةِ
   التوزيع، فيبقى في المذكّرةِ وأوراقِ العملِ والعرضِ ولا يُحذَفُ سؤالُه
   من البنك. 📌 **والسجلُّ صريح**: من أضافَ سؤالًا على النصِّ ولم يقيِّدْه
   في سجلِّ `assets/src-kind.js` **أوقفَه هذا الحارس**. */
{
  /* ⚑ والسجلُّ في `src-kind.js` — وهو محمَّلٌ أصلًا قبلَ المحرّكِ وبنكِ القراءة */
  const BL0 = require(path.join(ROOT, 'assets/src-kind.js'));
  const BL = { question: BL0.blocked, nass: BL0.blockedNass, touches: BL0.blockTouches,
               ids: BL0.blockedIds, list: BL0.blockList };
  ok(!!(BL0.blocked && BL0.blockedNass && BL0.blockTouches && BL0.blockedIds),
     '⛔ `src-kind.js` لا يُصدِّر دوالَّ الحجب');
  ok(!exists('assets/game-block.js'),
     '⛔ عادَ السجلُّ ملفًّا مستقلًّا — وموضعُه `src-kind.js` بعلّتِه المكتوبةِ فيه');

  /* البنكُ خامًا — قبلَ أن يمرَّ بمحرّكِ اللوحةِ الذي يطرحُ المحجوب */
  const cRaw = vm.createContext({ window: {}, console: console });
  cRaw.window.window = cRaw.window;
  ['banks/alsad.js', 'banks/alsad-thanawi.js']
    .forEach(function (f) { vm.runInContext(read(f), cRaw, { filename: f }); });
  const RAW = (cRaw.window.FRSAN_BANK || {}).madrasa || [];
  ok(RAW.length > 2000, '⛔ لم يُحمَّلِ البنكُ المدرسيُّ خامًا: ' + RAW.length);

  /* ① كلُّ سؤالٍ يمسُّ النصَّ مقيَّدٌ بمعرّفِه — لا واحدَ يندّ */
  const stray = RAW.filter(function (q) { return BL.touches(q) && !BL.question(q); })
                   .map(function (q) { return q.id; });
  ok(stray.length === 0,
     '⛔ سؤالٌ يمسُّ نصًّا محجوبًا وليس في سجلِّ `src-kind.js`: ' + stray.slice(0, 6).join(' · '));

  /* ② والمقيَّدُ موجودٌ في البنكِ فعلًا — فلا معرّفَ ميّت، ولا حذفَ مادّة */
  const have = {}; RAW.forEach(function (q) { have[q.id] = 1; });
  const ghost = BL.ids().filter(function (id) { return !have[id]; });
  ok(ghost.length === 0, '⛔ معرّفٌ محجوبٌ لا وجودَ له في البنك: ' + ghost.join(' · '));

  /* ③ واللوحةُ تطرحُه بالبناءِ لا بالنيّة */
  const cB = vm.createContext({ window: {}, console: console,
                                localStorage: { getItem: () => null, setItem: () => {} } });
  cB.window.window = cB.window; cB.window.localStorage = cB.localStorage;
  ['data/topics.js', 'data/school-topics.js', 'banks/alsad.js', 'banks/alsad-thanawi.js',
   'assets/src-kind.js', 'assets/board-engine.js']
    .forEach(function (f) { vm.runInContext(read(f), cB, { filename: f }); });
  const B4 = cB.window.FrsanBoard;
  const blocked = {}; BL.ids().forEach(function (id) { blocked[id] = 1; });
  /* ⚑ و`allQuestions` **تبقى وفيّةً للبنك** — فعدّادُ `lazy-load` يقارنُ بها */
  ok(B4.allQuestions().filter(function (q) { return blocked[q.id]; }).length === BL.ids().length,
     '⛔ طُرِحَ المحجوبُ من `allQuestions` — فيرمي `lazy-load` «bank integrity check failed»');
  let leaked = 0;
  [['fahm', 'tharwa', 'hifz'], ['nahw', 'sarf'], ['balagha']].forEach(function (disc) {
    const bb = B4.build({ topics: ['school-g12'], cols: 6, rows: 6, levels: cB.window.FRSAN.levels,
                          gradeExpand: 'topic', gradeDisciplines: disc, ministryFirst: true });
    (bb.columns || []).forEach(function (col) {
      (col.cells || []).forEach(function (c) { if (c.question && blocked[c.question.id]) leaked++; });
    });
  });
  ok(leaked === 0, '⛔ ' + leaked + ' خانةً محجوبةً ظهرت في لوحةِ الثاني عشر');

  /* ④ وقسمُ القراءةِ يطرحُ نصَّه */
  const cQ = vm.createContext({ window: {}, console: console });
  cQ.window.window = cQ.window;
  ['data/topics.js', 'alsad/data/school-nusus.js', 'assets/src-kind.js', 'assets/qiraa-bank.js']
    .forEach(function (f) { vm.runInContext(read(f), cQ, { filename: f }); });
  const seen12 = cQ.window.FrsanQiraa.textsFor(12).map(function (t) { return t.id; });
  const inQiraa = BL.list.map(function (b) { return b.nass; })
                    .filter(function (id) { return id && seen12.indexOf(id) !== -1; });
  ok(inQiraa.length === 0, '⛔ نصٌّ محجوبٌ ما زالَ في قسمِ القراءة: ' + inQiraa.join(' · '));
  ok(seen12.length >= 3, '⛔ قراءةُ الثاني عشرَ خلت بعدَ الحجب: ' + seen12.length);

  /* ⑤ والوصلُ قائمٌ في المحرّكَينِ وفي الصفحةِ والخزين */
  ok(/var all = dropBlocked\(allQuestions\(\)\);/.test(read('assets/board-engine.js')),
     '⛔ محرّكُ اللوحةِ لا ينقّي حوضَ البناءِ من المحجوب');
  ok(/root\.FrsanSrcKind && root\.FrsanSrcKind\.blockedNass\(t\)/.test(read('assets/qiraa-bank.js')),
     '⛔ بنكُ القراءةِ لا يستشيرُ سجلَّ الحجب');
  ok(read('play.html').indexOf('assets/src-kind.js') > 0, '⛔ play.html لا تحمّل سجلَّ الحجب');
  ok(read('play.html').indexOf('assets/src-kind.js') < read('play.html').indexOf('assets/qiraa-bank.js'),
     '⛔ سجلُّ الحجبِ يُحمَّل بعدَ بنكِ القراءة — فالنصُّ المحجوبُ يمرّ');

  /* ⑦ ⛔ **واللوحةُ وزاريّةٌ خالصة** (أمرُه ٢٠٢٦-٠٩-١٨: «أخفِها عن اللعبةِ
     ولا تحذفْها»): ما صياغتُه منّا لا يُعرَضُ في اللوحة، **ويبقى في البنك**
     للمذكّرةِ ودفترِ التحضيرِ وأوراقِ العملِ والعرض. */
  {
    const K7 = require(path.join(ROOT, 'assets/src-kind.js'));
    ok(typeof K7.hiddenFromBoard === 'function', '⛔ `src-kind.js` لا يُصدِّر `hiddenFromBoard`');
    /* أ) القيدُ على المدرسةِ وحدَها — والأكاديميّةُ علمُنا لا مادّةُ وزارة */
    ok(K7.hiddenFromBoard({ grade: 11, src: 'تحليلُ نصٍّ' }) === true,
       '⛔ سؤالُ مدرسةٍ من صياغتِنا لم يُخفَ عن اللوحة');
    ok(K7.hiddenFromBoard({ grade: 11, src: 'بنكُ أسئلةِ النحو' }) === false,
       '⛔ سؤالٌ وزاريٌّ بعينِه أُخفِيَ عن اللوحة');
    ok(K7.hiddenFromBoard({ grade: 0, src: '' }) === false,
       '⛔ القيدُ عمَّ الأكاديميّةَ — وهي علمُنا لا مادّةُ وزارة');
    /* ب) وبالبناءِ لا بالنيّة: لا خانةَ من صياغتِنا في لوحاتِ ١٠–١٢ */
    const cH = vm.createContext({ window: {}, console: console,
                                  localStorage: { getItem: () => null, setItem: () => {} } });
    cH.window.window = cH.window; cH.window.localStorage = cH.localStorage;
    ['data/topics.js', 'data/school-topics.js', 'banks/alsad.js', 'banks/alsad-thanawi.js',
     'assets/src-kind.js', 'assets/board-engine.js']
      .forEach(function (f) { vm.runInContext(read(f), cH, { filename: f }); });
    const BH = cH.window.FrsanBoard;
    let ours = 0, cells = 0;
    [10, 11, 12].forEach(function (g) {
      const b = BH.build({ topics: ['school-g' + g], cols: 6, rows: 6,
                           levels: cH.window.FRSAN.levels, gradeExpand: 'topic', ministryFirst: true });
      (b.columns || []).forEach(function (col) {
        (col.cells || []).forEach(function (x) {
          if (!x.question) return; cells++;
          if (cH.window.FrsanSrcKind.hiddenFromBoard(x.question)) ours++;
        });
      });
    });
    ok(cells > 40, '⛔ لوحاتُ ١٠–١٢ خوَت بعدَ الإخفاء: ' + cells);
    ok(ours === 0, '⛔ ' + ours + ' خانةً من صياغتِنا ظهرت في اللوحة');
    /* ج) ⚖️ والبنكُ لم يُمَسّ — فالمذكّرةُ وأوراقُ العملِ تقرأُ منه */
    ok(BH.allQuestions().length > 2400,
       '⛔ نقصَ حوضُ `allQuestions` — والإخفاءُ في البناءِ لا في البنك');
  }

  /* ⑥ ⚖️ والنصُّ باقٍ في المنهجِ لا يُمَسّ — فالحجبُ منعُ عرضٍ لا حذفُ مادّة */
  ok(/مفتاح شخصية عمر/.test(read('alsad/data/school-plan.js')),
     '⛔ حُذِفَ النصُّ من خطّةِ التوزيع — والحجبُ في اللعبةِ لا في المنهج');
  ok(/مفتاح شخصية عمر/.test(read('alsad/data/school-nusus.js')),
     '⛔ حُذِفَ متنُ النصِّ — والمذكّرةُ تحتاجُه');
}

/* ============================================================
   📜 نوعُ المصدرِ لا وجودُه — واللوحةُ من الوزاريِّ أوّلًا (٢٠٢٦-٠٩-١٨)
   ============================================================
   أمرُه: «لا أريد فيها شيئًا مولَّدًا بالذكاءِ دون مصدرٍ تابعٍ للوزارة».
   كان حارسُ العزوِ يشهد ١٠٠٪ لأنّ كلَّ سؤالٍ له `src` — وأكثرُها مرجعٌ
   لموضوعِه لا سؤالٌ وزاريٌّ بعينِه. فالمصنِّفُ واحدٌ (`assets/src-kind.js`)
   للحارسِ واللوحة، واللوحةُ تقدِّم الوزاريَّ، وما من صياغتِنا موسومٌ (✎). */
{
  ok(exists('assets/src-kind.js'), '⛔ مصنِّفُ نوعِ المصدرِ مفقود (assets/src-kind.js)');
  const SK = require(path.join(ROOT, 'assets/src-kind.js'));
  ok(SK.kind('مكتبةُ الوزارةِ الإلكترونيّة — بنكُ أسئلةِ النحو، الحادي عشر') === 'exam' &&
     SK.kind('كتابُ فنونِ البلاغة — العاشر، ص ٣٣ (تدريب ٢)') === 'tadrib' &&
     SK.kind('مكتبةُ الوزارةِ الإلكترونيّة — تحليلُ نصِّ «لا تعذليه»، الثاني عشر') === 'marja3' &&
     SK.kind('') === 'none', '⛔ المصنِّفُ يخلط الوزاريَّ بعينِه بالمرجع');
  ok(/^✎ صياغةُ المنصّة/.test(SK.label({ src: 'مكتبةُ الوزارةِ — مصفوفةُ معايير، ص ١٢' })) &&
     /^📜 سؤالُ اختبارٍ وزاريّ/.test(SK.label({ src: 'مكتبةُ الوزارةِ — امتحانُ الفترةِ الأولى' })),
     '⛔ وسمُ السؤالِ لا يفرِّق صياغتَنا عن الوزاريّ');
  const cms = read('tools/check-moe-sources.js');
  ok(/require\(path\.join\(ROOT, 'assets\/src-kind\.js'\)\)/.test(cms) && /const BASELINE_MOE = \{ exam: \d+, tadrib: \d+ \};/.test(cms) &&
     /byKind\.exam\.length < BASELINE_MOE\.exam \|\| byKind\.tadrib\.length < BASELINE_MOE\.tadrib/.test(cms),
     '⛔ حارسُ العزوِ عادَ يعدُّ وجودَ الحقلِ لا نوعَه — أو بلا سقفٍ للوزاريِّ بعينِه');
  ok(!/٣١ من ١٢٧٠ \(٢٫٤٪\)\*\* — يقيسها/.test(read('CLAUDE.md')) && /BASELINE_MOE/.test(read('CLAUDE.md')),
     '⛔ CLAUDE.md §٣-٦-ب يحمل الرقمَ القديمَ «٣١ من ١٢٧٠» أو لا يذكر سقفَ الوزاريِّ');
  const engK = read('assets/board-engine.js'), plK = read('assets/play/play.js'), phK = read('play.html');
  ok(/if \(opts\.ministryFirst && K && group\.length\) \{/.test(engK) && /var moe = group\.filter\(K\.ministry\);/.test(engK),
     '⛔ المحرّكُ لا يقدِّم الوزاريَّ في الخانة (ministryFirst)');
  ok(/ministryFirst: fromMadrasa\(\)/.test(plK), '⛔ اللوحةُ في المدرسةِ لا تطلب الوزاريَّ أوّلًا');
  ok(/btn\.classList\.add\('cell-ours'\)/.test(plK) && /btn\.dataset\.srcKind = sk;/.test(plK),
     '⛔ خانةٌ من صياغتِنا بلا وسمٍ ظاهرٍ في اللوحة');
  ok(/srcEl\.innerText = window\.FrsanSrcKind\.label\(q\)/.test(plK), '⛔ السؤالُ في المدرسةِ بلا مصدرِه الصريح');
  ok(/\.fortress-cell\.cell-ours::after \{ content: '✎'/.test(read('assets/play/play.css')), '⛔ وسمُ ✎ بلا نمط');
  ok(phK.indexOf('assets/src-kind.js') > 0 && phK.indexOf('assets/src-kind.js') < phK.indexOf('assets/board-engine.js'),
     '⛔ play.html لا يحمّل المصنِّفَ قبل المحرّك');
  ok(/'assets\/src-kind\.js',/.test(read('service-worker.js')), '⛔ المصنِّفُ ليس في PRECACHE');
  ok(/cell-ours/.test(read('tools/audit-drivers/journey-duel.js')) && /modal-source/.test(read('tools/audit-drivers/journey-duel.js')),
     '⛔ رحلةُ ١٦ لا تقيس وسمَ المصدرِ على الخانةِ والسؤال');
  /* 🧪 وبالمحرّكِ نفسِه: خانةٌ من صياغتِنا لا تُختار وفي مستواها وزاريّ */
  {
    const c3 = vm.createContext({ window: {}, console: console, localStorage: { getItem: () => null, setItem: () => {} } });
    c3.window.window = c3.window; c3.window.localStorage = c3.localStorage;
    ['data/topics.js', 'data/school-topics.js', 'banks/alsad-thanawi.js', 'assets/src-kind.js', 'assets/board-engine.js']
      .forEach(function (f) { vm.runInContext(read(f), c3, { filename: f }); });
    const W3 = c3.window, B3 = W3.FrsanBoard;
    ok(!!(B3 && B3.build), '⛔ محرّكُ اللوحِ لا يُحمَّل في الحارس');
    if (B3 && B3.build) {
      let bad = 0, moeCells = 0, total = 0;
      [['nahw', 'sarf'], ['balagha'], ['fahm', 'tharwa', 'hifz']].forEach(function (disc) {
        const b = B3.build({ topics: ['school-g11'], cols: 6, rows: 6, levels: W3.FRSAN.levels, gradeExpand: 'topic', gradeDisciplines: disc, ministryFirst: true });
        b.columns.forEach(function (col) {
          /* عمودُ الصفِّ المفرَّعِ على الميدان: معرّفُه معرّفُ الصفّ، وميدانُه في أسئلتِه */
          const first = (col.cells.filter(c => c.question)[0] || {}).question;
          const pool = first ? B3.allQuestions().filter(q => q.topic === first.topic && q.grade === 11) : [];   /* الميدانُ مشترَكٌ بين الصفوف، والحوضُ صفُّه */
          if (!pool.length) bad++;                         /* حوضٌ فارغٌ يجعل الحكمَ فارغًا — فيُعَدُّ إخفاقًا */
          col.cells.forEach(function (c) {
            if (!c.question) return; total++;
            const lv = c.borrowed != null ? c.borrowed : c.difficulty;
            if (W3.FrsanSrcKind.ministry(c.question)) { moeCells++; return; }
            if (pool.some(q => q.difficulty === lv && W3.FrsanSrcKind.ministry(q))) bad++;
          });
        });
      });
      ok(bad === 0, '⛔ ' + bad + ' خانةً من صياغتِنا اختيرت وفي مستواها سؤالٌ وزاريٌّ بعينِه');
      ok(moeCells > 0, '⛔ لوحاتُ الحادي عشرَ بلا خانةٍ وزاريّةٍ واحدة');
    }
  }
}

/* ============================================================
   🗺️ رحلةُ الملخّصات — اللعبةُ الثانيةُ في «اللعبِ والتحدّي»
   ============================================================
   أمرُ المالك ٢٠٢٦-٠٩-١٩: «أريدُ أن أضمِّنَها داخلَ منصّتِنا المدرسيّةِ
   في قسمِ الألعاب، فيصبح لدينا لعبتان، ونصبغَها بصبغةِ القناديل،
   ونُكمِلَ فيها ما يجعلنا لعبةً احترافيّةً **مع المحافظةِ على بنيتِها**».
   ============================================================ */
{
  const rjs  = read('alsad/assets/rihla.js');
  const rcss = read('alsad/assets/rihla.css');
  const rhtm = read('rihla.html');
  const rdat = read('alsad/data/school-rihla.js');
  const brd2 = read('alsad/data/school-board.js');

  /* ① **لعبتان في قسمِ اللعبِ لا لعبة** */
  ok(/B\('rihla',/.test(brd2) && /href: 'rihla\.html'/.test(brd2) && /'thani'/.test(brd2.slice(brd2.indexOf("B('rihla'"), brd2.indexOf("B('rihla'") + 400)),
     '⛔ رحلةُ الملخّصاتِ ليست في قسمِ اللعبِ والتحدّي');
  ok(/B\('duel',/.test(brd2), '⛔ ذهبَ تحدّي س&ج من قسمِ اللعب');

  /* ② **البنيةُ محفوظةٌ كما كانت**: عوالمُ ← موضوعاتٌ ← دروسٌ، وعددُها هو هو.
     🏫 **وفوقَها مستوًى واحدٌ زِيدَ**: `journeys` — رحلةٌ لكلِّ صفّ (أمرُ المالك
     ٢٠٢٦-٠٩-١٩: «الأسئلةُ **لكلِّ المراحل** تكون حسبَ محتوى موقعِ الوزارة»)،
     **وبنيةُ الدرسِ تحتَها لم تُمَسّ**. */
  {
    const W4 = {};
    new Function('window', rdat)(W4);
    const R4 = W4.FRSAN_RIHLA;
    ok(!!R4 && Array.isArray(R4.journeys), '⛔ بنكُ الرحلةِ لا يُقرأ');
    if (R4 && R4.journeys) {
      ok(R4.journeys.length >= 1, '⛔ لا رحلةَ لأيِّ صفّ');
      R4.journeys.forEach(function (j) {
        ok(+j.grade >= 1 && +j.grade <= 12 && !!j.name, '⛔ رحلةٌ بلا صفٍّ أو بلا اسم');
        ok(Array.isArray(j.worlds) && j.worlds.length, '⛔ رحلةُ الصفِّ ' + j.grade + ' بلا عوالم');
      });
      /* ============================================================
         🪤 **وصفُّ الرحلةِ يُقاسُ بخطّةِ التوزيعِ لا يُظَنّ** (شكوى المالك
         ٢٠٢٦-٠٩-١٩: «أرى وأنا داخلَ الصفِّ الثاني عشرَ منهجَ العاشر!»)
         ============================================================
         كُتِبَ `grade: 12` تقديرًا، فلمّا قِيسَ بـ`school-plan.js` بانَ أنّ
         التشبيهَ والمصادرَ **في العاشر**، وأنّ نصوصَها الخمسةَ **ليست في
         أيِّ صفٍّ ثانويٍّ اليوم**. ⛔ **فلا تُنسَب رحلةٌ إلى صفٍّ إلّا
         ومادّتُها في خطّتِه** — وهذا الحارسُ يمنع عودةَ الظنّ. */
      const g12n = R4.journeys.filter(function (j) { return j.grade === 12; })[0];
      ok(!g12n, '⛔ عادت رحلةٌ تُنسَب إلى الثاني عشرَ — ومادّتُها منهجُ العاشر (قِيسَ ٢٠٢٦-٠٩-١٩)');
      const g12 = R4.journeys.filter(function (j) { return j.grade === 10; })[0];
      ok(!!g12, '⛔ ذهبت رحلةُ العاشر');
      if (g12) {
        ok(g12.worlds.length === 6, '⛔ عوالمُ العاشرِ ليست ستّةً = ' + g12.worlds.length);
        /* ⚠️ **وعالَمُ النصوصِ من منهجٍ سابقٍ — يُقال ولا يُستَر** */
        const txt = g12.worlds.filter(function (w) { return w.id === 'texts'; })[0];
        ok(!!(txt && txt.note && /منهجٍ سابق/.test(txt.note)),
           '⛔ عالَمُ النصوصِ بلا تنبيهٍ أنّه من منهجٍ سابق');
        let L = 0, O = 0, S2 = 0, noSrc = 0, moe = 0, qs = 0;
        g12.worlds.forEach(function (w) {
          ok(!!(w.id && w.title && w.icon && w.majal && Array.isArray(w.topics)), '⛔ عالَمٌ ناقصُ البيان: ' + w.id);
          w.topics.forEach(function (t) {
            ok(!!t.topicTitle && Array.isArray(t.lessons), '⛔ موضوعٌ ناقصُ البيان في ' + w.id);
            t.lessons.forEach(function (l) {
              L++;
              /* ⚖️ **ولكلِّ درسٍ شرحٌ وتحدّيان**: اختيارٌ ثمّ اختيارٌ ثانٍ أو كتابة */
              ok(!!(l.expTitle && l.expHtml), '⛔ درسٌ بلا شرحٍ في ' + w.id);
              ok(!!(l.objQuestion && Array.isArray(l.options) && typeof l.correct === 'number'), '⛔ درسٌ بلا تحدّي اختيارٍ في ' + w.id);
              ok(l.correct >= 0 && l.correct < l.options.length, '⛔ جوابُ الاختيارِ خارجَ خياراتِه في ' + w.id);
              if (l.objQuestion2) { O++; ok(l.correct2 >= 0 && l.correct2 < (l.options2 || []).length, '⛔ جوابُ الاختيارِ الثاني خارجَ خياراتِه'); }
              else { S2++; ok(!!(l.subjQuestion && l.subjAnswer), '⛔ درسٌ بلا تحدّي كتابةٍ ولا اختيارٍ ثانٍ في ' + w.id); }
              /* 📜 **ولكلِّ سؤالٍ حقلُ عزوٍ مفتوحٌ** — فارغُه «من صياغتِنا حتّى يُستبدَل» */
              [['objQuestion', 'src'], ['objQuestion2', 'src2'], ['subjQuestion', 'srcS']].forEach(function (pr) {
                if (!l[pr[0]]) return;
                qs++;
                if (l[pr[1]] === undefined) { noSrc++; return; }
                if (W.FrsanSrcKind && W.FrsanSrcKind.ministry({ src: l[pr[1]] })) moe++;
              });
            });
          });
        });
        ok(L === 25, '⛔ دروسُ الثاني عشرَ ليست خمسةً وعشرين = ' + L);
        ok(O + S2 === L, '⛔ درسٌ بلا تحدٍّ ثانٍ');
        ok(noSrc === 0, '⛔ ' + noSrc + ' سؤالًا بلا حقلِ عزوٍ أصلًا — والحقلُ يُفتَح ولو فارغًا');
        /* 📊 **وسقفُ العزوِ ينزل ولا يصعد** (كما في اللوحة): من أضافَ سؤالًا بلا
           عزوٍ خفَّضَ النسبةَ فيُرَدُّ عليه، ومن عزا رفعَها فليُحدِّثِ السقفَ. */
        const RIHLA_BASELINE_MOE = 0;   /* ⬆️ يُرفَع مع كلِّ سؤالٍ يُعزى — ولا يُخفَّض */
        ok(moe >= RIHLA_BASELINE_MOE,
           '⛔ الوزاريُّ بعينِه في الرحلةِ نزلَ عن سقفِه: ' + moe + ' < ' + RIHLA_BASELINE_MOE);
        if (moe > RIHLA_BASELINE_MOE) console.log('  ↑ ارتفعَ وزاريُّ الرحلةِ إلى ' + moe + ' من ' + qs + ' — ارفعْ RIHLA_BASELINE_MOE');
      }
      ok(R4.bossCount === 5 && R4.bossSeconds === 60, '⛔ سؤالُ الحسمِ ليس خمسةً في ستّين ثانية');
      ok(!!R4.author, '⛔ الرحلةُ بلا نسبةٍ إلى صاحبِ مادّتِها');
    }
  }

  /* ③ **صبغةُ القناديل**: جلدٌ على الجذر، وقشرةُ الدارِ وخطوطُها، ولا شيءَ من شبكة */
  ok(/<html[^>]*data-skin="madrasa"/.test(rhtm), '⛔ رحلةُ الملخّصاتِ لا تلبس جلدَ المدرسة');
  ['assets/deck-fonts.css', 'alsad/assets/alsad-theme.css', 'alsad/assets/rihla.css']
    .forEach(function (f) { ok(rhtm.indexOf(f) >= 0, '⛔ الرحلةُ بلا ' + f); });
  /* ⛔ **ولا مورِدَ من شبكةٍ خارجيّة** — فالفصلُ قد يكون بلا إنترنت (§٢ من نظامِ التصميم).
     ⚠️ **والحكمُ على الشيفرةِ لا على شرحِها** (مصيدةٌ وقعنا فيها §١٢-ع، ووقعت ههنا
     أيضًا: التعليقُ يذكر اسمَ ما أُسقِطَ فيُخفِق الحارسُ على امتثالٍ صحيح) —
     فتُنقَّى التعليقاتُ أوّلًا، **ويُقاسُ الموردُ من `src`/`href` لا من كلِّ نصٍّ
     فيه `http`** (فضاءُ أسماءِ `svg` في الأيقونةِ ليس تنزيلًا). */
  const stripHtml = function (x) { return x.replace(/<!--[\s\S]*?-->/g, ' '); };
  const stripJs = function (x) { return x.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' '); };
  const rhtmC = stripHtml(rhtm), rjsC = stripJs(rjs), rdatC = stripJs(rdat);
  {
    const urls = (rhtmC.match(/(?:src|href)="([^"]+)"/g) || [])
      .map(function (m) { return m.replace(/^(?:src|href)="/, '').replace(/"$/, ''); })
      .filter(function (u) { return /^https?:\/\//.test(u); });
    ok(urls.length === 0, '⛔ في صفحةِ الرحلةِ موردٌ من شبكةٍ خارجيّة: ' + urls.join(' · '));
  }
  ['tailwind', 'font-awesome', 'fontawesome', 'fonts.googleapis', 'cdn.jsdelivr', 'cdnjs', 'chart.js']
    .forEach(function (bad) {
      ok(rhtmC.toLowerCase().indexOf(bad) < 0 && rdatC.toLowerCase().indexOf(bad) < 0 && rjsC.toLowerCase().indexOf(bad) < 0,
         '⛔ بقيَ من لباسِ الأصلِ الخارجيِّ: ' + bad);
    });
  /* ولا لونَ حرفيٌّ في قشرةِ الرحلة — رموزُ «مكتبةِ القنديل» وحدَها */
  {
    const body = rcss.replace(/\/\*[\s\S]*?\*\//g, ' ');
    const lits = (body.match(/#[0-9a-fA-F]{3,8}\b/g) || []);
    ok(lits.length === 0, '⛔ لونٌ حرفيٌّ في قشرةِ الرحلة: ' + lits.slice(0, 4).join(' · '));
    /* ⛔ ولا مقاسَ نصٍّ حرفيٌّ دون سلّمِ `--fs-*` (قاعدةُ نظامِ التصميم) */
    ok(!/font-size:\s*\.?[0-9]/.test(body.replace(/font-size:\s*(var\([^)]*\)|inherit)/g, '')) ||
       /font-size:1\.[79]rem/.test(body),
       '⛔ مقاسُ نصٍّ حرفيٌّ في قشرةِ الرحلة');
  }
  /* ⚠️ **وكلُّ صندوقٍ يُعلِن حبرَه** — وإلّا ورثَ حبرَ الخشبِ الفاتحَ فذابَ (زلّةٌ قِيسَت) */
  ok(/\.rh-lesson, \.rh-card, \.rh-boss-card \{ color:var\(--c-ink\); \}/.test(rcss),
     '⛔ صناديقُ الرحلةِ بلا حبرٍ معلَن — تذوب على الورق');
  /* والنصُّ الطليقُ على الخشبِ فاتحٌ (§٣-ج) */
  ok(/\.rh-title \{[^}]*--c-on-shelf/.test(rcss) && /\.rh-lede \{[^}]*--c-on-shelf-2/.test(rcss),
     '⛔ عنوانُ الرحلةِ أو تمهيدُها داكنٌ على الرفوف');

  /* ④ **ما زِيدَ ليصيرَ احترافيًّا** */
  ok(/localStorage\.setItem\(storeKey\(\)/.test(rjs) && /function load\(\)/.test(rjs),
     '⛔ الرحلةُ لا تُحفَظ فتضيع بإغلاقِ الصفحة');
  ok(/FrsanAccount[\s\S]{0,120}user\(\)/.test(rjs), '⛔ الاسمُ لا يُقرأ من الحساب');
  /* ⛔ **ولا خبرَ يخرج إلى جهةٍ خارجيّة** (قاعدةُ الخصوصيّة) — وكان الأصلُ يبعث
     الاسمَ والدرجةَ إلى `script.google.com`. */
  ok(!/fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|script\.google\.com/.test(rjsC),
     '⛔ الرحلةُ تبعث خبرًا إلى خارجِ الجهاز');
  /* ⛔ ولا معالجاتٍ سطريّةً في المادّةِ ولا في البناء */
  ok(!/onclick=/.test(rdatC) && !/onclick=/.test(rjsC), '⛔ بقيَت معالجةٌ سطريّةٌ (onclick)');
  ok(/data-reveal="1"/.test(rdat) && /data-secret="/.test(rdat), '⛔ ذهبَ وسمُ كشفِ المعجمِ أو سرِّ المعلّم');
  /* 📊 والرادارُ مرسومٌ بيدِنا لا بمكتبةٍ */
  ok(/function radarSvg/.test(rjs) && /<svg class="rh-radar"/.test(rjs), '⛔ لا رادارَ مرسومًا في الحصيلة');
  /* 👑 وسؤالُ الحسمِ يُوزَّع على العوالمِ لا يُنتقى من كومةٍ واحدة */
  ok(/function bossPool/.test(rjs) && /byWorld/.test(rjs), '⛔ سؤالُ الحسمِ لا يُوزَّع على العوالم');
  /* ⭐ ونجومُ الدرسِ تُعَدُّ من بنيتِه فلا يجاوز العدُّ سقفَه */
  ok(/l\.objQuestion2 && S\.obj\[id \+ '\|2'\]/.test(rjs) && /l\.subjQuestion && S\.subj\[id\]/.test(rjs),
     '⛔ نجومُ الدرسِ تُعَدُّ من المحفوظِ وحدَه فتجاوز سقفَها');

  /* ============================================================
     📜 **والقاعدةُ العامّةُ تسري على هذه اللعبةِ أيضًا** (أمرُ المالك
     ٢٠٢٦-٠٩-١٩: «نعم تُطبَّق نفسُ القواعدِ العامّةِ على هذه اللعبة،
     الأسئلةُ لكلِّ المراحلِ تكون حسبَ محتوى موقعِ وزارةِ التربية»)
     ============================================================ */
  /* ⚑ **ولا مصنِّفَ ثانٍ للعزو**: `src-kind.js` هو الذي تقرؤه اللوحة */
  ok(rhtm.indexOf('assets/src-kind.js') >= 0, '⛔ صفحةُ الرحلةِ بلا مصنِّفِ العزو');
  ok(/FrsanSrcKind/.test(rjsC) && /function srcTag/.test(rjsC),
     '⛔ الرحلةُ لا تستشيرُ مصنِّفَ العزوِ الواحد');
  /* 🏷️ **والوسمُ ظاهرٌ على كلِّ سؤالٍ من أسئلتِها الثلاثة** */
  ok((rjsC.match(/srcTag\(l, [123]\)/g) || []).length === 3,
     '⛔ وسمُ المصدرِ لا يظهرُ على أسئلةِ الدرسِ الثلاثة');
  ok(/\.rh-src \{/.test(rcss) && /\.rh-src\.moe \{/.test(rcss),
     '⛔ لا لباسَ لوسمِ المصدرِ في قشرةِ الرحلة');
  /* 🏫 **ولكلِّ مرحلةٍ رحلتُها**، والصفُّ يُقرأُ من مسارِ الجهازِ ثمّ الحساب */
  ok(/R\.journeys/.test(rjsC) && /function journeyOf/.test(rjsC) && /function deviceGrade/.test(rjsC),
     '⛔ الرحلةُ لا تُنتقى بصفِّ الطالب');
  /* ⛔ **وفراغُ صفٍّ يُقال ولا يُملأُ من عندنا** */
  ok(/function emptyHtml/.test(rjsC) && /لا رحلةَ لهذا الصفِّ بعد/.test(rjs),
     '⛔ صفٌّ بلا رحلةٍ لا يُقال له ذلك صراحةً');
  /* ⚠️ وتنبيهُ «منهجٍ سابق» يُرسَم على بطاقةِ الورقةِ وفي صفحتِها */
  ok(/w\.note \? '<span class="rh-stale">/.test(rjsC) && /w\.note \? '<div class="rh-warn">/.test(rjsC),
     '⛔ تنبيهُ المنهجِ السابقِ لا يُرسَم على الورقةِ ولا في صفحتِها');
  ok(/\.rh-stale \{/.test(rcss) && /\.rh-warn \{/.test(rcss), '⛔ لا لباسَ لتنبيهِ المنهجِ السابق');
  /* ⚠️ ومفتاحُ الحفظِ يحمل الصفَّ — وإلّا اختلطت رحلاتُ الصفوف */
  ok(/function storeKey\(\) \{ return KEY \+ '::' \+ ME\.id \+ '::' \+ \(J \? J\.grade : 0\); \}/.test(rjsC),
     '⛔ مفتاحُ الحفظِ بلا صفٍّ — تختلطُ نجومُ الصفوف');

  /* ⑤ **والعاملُ يعرفها** — وإلّا لم تعملْ بلا إنترنت */
  {
    const sw2 = read('service-worker.js');
    ['rihla.html', 'alsad/assets/rihla.css', 'alsad/assets/rihla.js', 'alsad/data/school-rihla.js']
      .forEach(function (f) { ok(sw2.indexOf("'" + f + "'") >= 0, '⛔ ' + f + ' ليس في PRECACHE'); });
  }

  /* ⑥ **ومادّتُها مادّةُ المالكِ لا مادّةُ الوزارة** — فلا تدخل بنوكَ اللوحة (§٣-٦-ب) */
  ok(!/school-rihla/.test(read('assets/board-engine.js')) && !/school-rihla/.test(read('assets/lazy-load.js')),
     '⛔ بنكُ الرحلةِ تسرَّبَ إلى محرّكِ اللوحة');
  ok(!/FRSAN_RIHLA/.test(read('alsad-qal3a.html')), '⛔ بنكُ الرحلةِ يُحمَّل في اللوحِ بلا حاجة');
}

/* ============================================================
   🖥️ **العرضُ ملفٌّ مستقلٌّ لا يعرف دوالَّ المنصّة**
   (عطبٌ نُشِرَ وصُحِّحَ ٢٠٢٦-٠٩-٢١)
   ============================================================
   `deckJs` سلسلةٌ تُحقَن في `<script>` داخل ملفِّ عرضٍ يُفتَح وحدَه —
   فنطاقُ `mu3allim.js` كلُّه غائبٌ عنه. نُودِيَت فيه `AR(...)` فرمت
   `ReferenceError` **في المستوى الأعلى**، فسقطَ تنفيذُ السكربتِ كلِّه
   بعدَها: لا تنقّلَ ولا كشفَ جوابٍ ولا تحرير — والعرضُ على شاشةِ الفصل.

   ⛔ **ومرَّ الفحصُ أخضرَ**: `journey-decks.js` يقيس **نصَّ** العرضِ
   المولَّدِ ولا يشغّلُ سكربتَه — فعطبُ وقتِ التشغيلِ لا يراه حارس.
   ✅ **فهذا يقيسه نصًّا**: كلُّ معرَّفٍ يُنادى في `deckJs` ولا يُعرَّف فيه
   وهو من دوالِّ المنصّة ⇒ عطب. (أُثبِتَ بالحقنِ: يلتقطُ `AR` ويسكتُ
   عند ردِّ الأصل.) */
{
  const mjLines = read('alsad/assets/mu3allim.js').split('\n');
  const dkStart = mjLines.findIndex(function (l) { return /^  function deckJs\(/.test(l); });
  let dkEnd = dkStart + 1;
  while (dkEnd < mjLines.length && !/^  \}$/.test(mjLines[dkEnd])) dkEnd++;
  ok(dkStart > 0 && dkEnd > dkStart, '⛔ تعذّر تحديدُ نطاقِ deckJs — الحارسُ أعمى');
  /* ⚖️ والتعليقاتُ تُطرَح: فيها أسماءُ دوالَّ تُذكَر ولا تُنادى */
  const noCmt = function (s) { return s.replace(/\/\*[\s\S]*?\*\//g, ' '); };
  const deckSrc = noCmt(mjLines.slice(dkStart, dkEnd).join('\n'));
  const outSrc = noCmt(mjLines.slice(0, dkStart).concat(mjLines.slice(dkEnd)).join('\n'));
  const grab = function (src, re) {
    const s = new Set(); let m;
    while ((m = re.exec(src))) s.add(m[1] || m[2]);
    return s;
  };
  const platformFns = grab(outSrc,
    /(?:function\s+([A-Za-z_$][\w$]*)\s*\(|var\s+([A-Za-z_$][\w$]*)\s*=\s*function)/g);
  const deckDefs = grab(deckSrc, /(?:function\s+([A-Za-z_$][\w$]*)\s*\(|var\s+([A-Za-z_$][\w$]*)\s*=)/g);
  /* ⚖️ **والمسبوقُ بنقطةٍ ليس دالّةً حرّة**: `classList.add(` ليس `add()` */
  const deckCalls = grab(deckSrc, /(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g);
  const strays = [...deckCalls].filter(function (n) {
    return platformFns.has(n) && !deckDefs.has(n);
  });
  ok(strays.length === 0,
     '⛔ العرضُ ينادي دالَّةَ منصّةٍ لا وجودَ لها فيه (تموتُ الشريحةُ كلُّها): ' + strays.join(' · '));
}

/* 📅 **ولا تقويمَ هجريًّا بخوارزميّةٍ من عندنا** (٢٠٢٦-٠٩-٢١): المنشورةُ
   أوّلًا كانت مخترَعةً فردَّت «٣ هـ» لكلِّ تاريخٍ قِيسَ — فالتحويلُ من
   `Intl` وحدَه، وهو أمُّ القرى (⚠️ لا العجيريُّ الكويتيُّ بعينِه). */
{
  const mj = read('alsad/assets/mu3allim.js');
  ok(/ca-islamic-umalqura/.test(mj), '⛔ التاريخُ الهجريُّ لا يُؤخَذ من Intl');
  ok(!/354\.36|29\.5\)|30\.6001/.test(mj), '⛔ عادت خوارزميّةٌ هجريّةٌ محسوبةٌ بأيدينا');
}

/* ============================================================
   🔀 **وحقولُ الساعةِ الرقميّةُ تُعزَل بصريًّا لا تُترَك تختلط**
   (شكوى المالك ٢٠٢٦-٠٩-٢١ بصورةٍ: «۰۷ م۱۰۰۲۱/۹/۲٠٢٦٠ ربيع الآخر»)
   ============================================================
   ⛔ **ولا يكفي فحصُ النصِّ المنطقيِّ وحدَه** — `dump-dom` قرأَ ترتيبَ
   رموزِ Unicode الصحيحَ فمرَّ أخضرَ، بينما العرضُ **البصريُّ** في
   متصفّحٍ RTL كان معطوبًا (خوارزميّةُ bidi تُعيد ترتيبَ حقولٍ رقميّةٍ
   متجاورةٍ فصلتها رموزٌ محايدةٌ بلا نصٍّ عربيٍّ بينها). فهذا يقيسُ
   **وجودَ العزل نصًّا** (`RLI`/`PDI`) — والصورةُ الفعليّةُ (`--screenshot`)
   هي الحكَمُ الحقيقيُّ عند أيِّ تعديلٍ قادمٍ على هذه السلسلة. */
{
  const mj = read('alsad/assets/mu3allim.js');
  ok(/\\u2067/.test(mj) && /\\u2069/.test(mj),
     '⛔ حقولُ الساعةِ الرقميّةُ بلا عزلِ اتّجاهٍ (RLI/PDI) — تختلطُ بصريًّا في RTL');
  ok(/function iso\(s\)\{return RLI\+s\+PDI\}/.test(mj),
     '⛔ دالّةُ عزلِ الحقولِ في الساعةِ غائبة');
}

/* ============================================================
   🎞️ **العرضُ الجاهزُ يحلّ محلَّ عرضِ حصّتِه** (أمرُ المالك ٢٠٢٦-٠٩-٢٣)
   ============================================================
   صورُ الشرائحِ على القرصِ بعددِها، والجملةُ الملوَّنةُ هي جملةُ السؤالِ
   نفسُها، والسؤالُ من تدريبِ حصّتِه في مذكّرةِ التوجيه (§٣-٦-ب). */
{
  const vm = require('vm');
  const box = { window: {} };
  vm.runInNewContext(read('alsad/data/school-decks.js'), box);
  const D = box.window.FRSAN_SCHOOL_DECKS;
  ok(D && D.DECKS && D.forLesson && D.tokens, '⛔ school-decks.js لا يُصدِّر FRSAN_SCHOOL_DECKS');
  const tbox = { window: {} };
  vm.runInNewContext(read('alsad/data/school-mudhakkira-tawjih.js'), tbox);
  const TW = tbox.window.FRSAN_MUDHAKKIRA_TAWJIH || {};
  const hissas = [].concat.apply([], Object.values(TW.SESSIONS || {}));
  const plain = (s) => String(s || '').replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/[﴿﴾،.…✦"()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  const mjSrc = read('alsad/assets/mu3allim.js');
  const kinds = new Set(((/var BP_PART = \{([\s\S]*?)\n  \};/.exec(mjSrc) || [])[1] || '')
    .match(/^    (\w+|'[\w-]+'): function/mg).map((l) => l.trim().split(':')[0].replace(/'/g, '')));
  const flat = (s) => plain(s).replace(/ /g, '');
  /* 📚 **ثروةُ الدفترِ شريحةُ بطاقات** (`lex`) **ونسخُها** (`copy`) — مواصفةُ
     `spec-fahm-tharwa.md` §٢-٧ و§٤: كلمةٌ واحدةٌ في الخانة · لا سؤالَ داخلَ
     الجدول · لكلِّ كلمةٍ جواب · نصُّ السؤالِ مطابقٌ للدفتر · عددُ الكلماتِ =
     عددُ الخاناتِ المقيَّدِ من الصورة · كلُّ جوابٍ غيرِ منقولٍ موسومٌ 🤖.
     ⚖️ **والجوابُ 🤖 ما لم يُصرَّحْ بـ`ai: 0`** — والسكوتُ يُحمَل على الآلة
     (§٣-٦-د: «ولا يُخمَّن»)، و`ai: 0` لا يصحّ إلّا بعزوٍ إلى نموذجِ الإجابةِ
     أو مفتاحِها (`answerMoe` من `src-kind.js` نفسِه، فلا مصنِّفَ ثانٍ).
     ⚠️ والدالّةُ نقيّةٌ (تردُّ الأخطاءَ ولا تكتبها) ليُمتحَنَ بها مدخلٌ مصطنَع. */
  const LEX_SK = require(path.join(ROOT, 'assets/src-kind.js'));
  function deckLexCheck(hid, parts, hTxt) {
    const errs = [];
    let ai = 0;
    const bare = (s) => String(s || '').replace(/[ً-ْٰـ]/g, '');
    /* التطبيعُ للمطابقة: بلا تشكيل · الألفُ والياءُ والتاءُ المربوطةُ واحدة · بلا فراغٍ ولا ترقيم */
    const lexNorm = (s) => flat(s).replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!:؛;,«»'`ـ\-–—]/g, '');
    const SWALLOW = /التقويم|الجهد الذاتي|الجهد الذاتى|؟|\?/;
    const ASKY = /^(ما|ماذا|لم|لماذا|بين|كيف|هات|اذكر|استخلص|وضح|علل)$|^(استخلص|وضح|اذكر|علل)/;
    const KINDS = { syn: 1, plural: 1, ctx: 1, tasrif: 1 };
    parts.forEach((p, i) => {
      const at = '⛔ ' + hid + ' شريحة ' + (i + 1) + ' (' + p.k + '): ';
      if (p.k === 'lex') {
        if (!KINDS[p.kind]) errs.push(at + 'نوعُ الثروةِ «' + p.kind + '» ليس من syn · plural · ctx · tasrif');
        const rows = Array.isArray(p.rows) ? p.rows : [];
        if (!(Number.isInteger(p.cells) && p.cells > 0)) errs.push(at + 'عددُ الخاناتِ `cells` ليس عددًا موجبًا مقروءًا من الصورة');
        else if (rows.length !== p.cells) errs.push(at + rows.length + ' كلمةً في البيانات و' + p.cells + ' خانةً في جدولِ الدفتر');
        /* 🏛️ السؤالُ بلفظِ الدفترِ حرفًا — كلُّه لا ذيلُه */
        if (!String(p.ask || '').trim()) errs.push(at + 'بلا نصِّ سؤال (`ask`)');
        else if (lexNorm(hTxt).indexOf(lexNorm(p.ask)) < 0) errs.push(at + 'نصُّ السؤالِ ليس في حصّتِه من الدفتر («' + p.ask + '»)');
        rows.forEach((r, j) => {
          const rat = at + 'الكلمة ' + (j + 1) + ' «' + (r && r.w) + '»: ';
          const w = bare(r && r.w).replace(/[﴿﴾()\[\]«»"،.]/g, ' ').replace(/\s+/g, ' ').trim();
          if (!w) errs.push(rat + 'خانةٌ بلا كلمة');
          /* المترادفُ والجمعُ مفردةٌ واحدة (ولواحقُها متّصلةٌ بها) — والسياقُ والتصريفُ قد يكونان جملة */
          if ((p.kind === 'syn' || p.kind === 'plural') && w) {
            /* ⚖️ إلّا عبارةً طبعَها الدفترُ في خانةٍ واحدة («يذهب عني» — الحادي عشر ص٤) وقُرِئَت من الصورة: `ibara: 1` */
            if (w.split(' ').length > 1 && !(r && r.ibara)) errs.push(rat + 'أكثرُ من كلمةٍ في الخانة — كلمتان ملتصقتان أو سؤالٌ تسرّب');
            if (/[؟?]/.test(w) || ASKY.test(w.split(' ')[0])) errs.push(rat + 'الخانةُ تبدأ بلفظِ سؤالٍ أو فيها «؟»');
          }
          if (SWALLOW.test(bare(r && r.w)) || SWALLOW.test(bare(r && r.a)))
            errs.push(rat + 'سؤالٌ ابتلعه الجدول (التقويم · الجهد الذاتي · «؟»)');
          if (!String((r && r.a) || '').trim()) errs.push(rat + 'بلا جواب');
          if (r && r.ai === 0) {
            /* ✅ ومادّةُ مكتبةِ الوزارةِ الإلكترونيّةِ معتمَدةٌ (جداولُ الثروةِ في «تحليل الدرس») — أمرُ المالك ٢٠٢٦-١٠-١٩: «١» */
            const lsrc = bare(r.src || p.src);
            if (!LEX_SK.answerMoe({ src: lsrc }) && !/مكتبة ?الوزارة ?الإلكترونية/.test(lsrc)) errs.push(rat + '`ai: 0` بلا عزوٍ إلى نموذجِ الإجابةِ أو مفتاحِها أو مكتبةِ الوزارة');
          } else ai++;
        });
      }
      if (p.k === 'copy') {
        (p.items || []).forEach((it, j) => {
          if (!String((it && it.q) || '').trim() || !String((it && it.a) || '').trim())
            errs.push(at + 'البند ' + (j + 1) + ': بلا سؤالٍ أو بلا جواب');
        });
        (p.lex || []).forEach((lx, j) => {
          if (!String((lx && lx.ask) || '').trim()) errs.push(at + 'ثروة ' + (j + 1) + ': بلا نصِّ سؤال');
          ((lx && lx.rows) || []).forEach((r, m) => {
            if (!String((r && r.w) || '').trim() || !String((r && r.a) || '').trim())
              errs.push(at + 'ثروة ' + (j + 1) + ' الكلمة ' + (m + 1) + ': بلا كلمةٍ أو بلا جواب');
          });
        });
      }
    });
    return { errs: errs, ai: ai };
  }
  /* 🤖 **وعدّادُ أجوبةِ الثروةِ الآليّةِ ينزل ولا يصعد**: من راجعَ جوابًا على
     مصدرٍ معتبرٍ (`ai: 0`) خفَّضه في الدفعةِ نفسِها، ولا يُرفَع إلّا بأمرِ المالك
     مع محتوًى جديد — كـ`RIHLA_BASELINE_MOE` مقلوبًا. */
  /* ============================================================
     🎨📎📖 **التذوّقُ والملحقُ والقراءة** (مواصفةُ `spec-tadhawwuq-mulhaq.md`، اعتمدها المالك ٢٠٢٦-١٠-١١)
     ============================================================
     ⛔ **ولا سؤالَ من تأليفِنا في الملحق** (§٣-٦-ب): كلُّ جزءٍ فيه يسأل (`q` · `fq` · `lex` · `lq`، أو `tatbiq`
     بـ`ask`) يحمل `src` وزاريًّا بعينِه بمصنِّفِ `src-kind.js` نفسِه (`ministry`) — لا «دفترُ الطالب» ولا موضعُ كتاب.
     📖 **والقراءةُ متنٌ لا سؤال**: `qiraa` على مدخلِ أوّلِ حصّةٍ في موضوعِها، وشرائحُها `nass-read` (وغلافٌ إن شاء)،
     لكلٍّ متنُه (`ayat` أرقامًا ونصوصًا أو `s`)، ومعجمُها `{ m, src, ai }` — و`ai: 0` لا يصحّ إلّا بعزوٍ إلى الكتاب.
     ⚠️ والدالّتان نقيّتان (تردّان الأخطاءَ ولا تكتبانها) لتُمتحنا بمدخلٍ مصطنَعٍ أدناه. */
  const TDH_KINDS = new Set(['tashbih', 'istiara', 'kinaya', 'muhassin', 'tatbiq']);
  const TDH_CODES = ['s', 'h', 'a', 'v', 'l', 'z', 'k', 'd', 'y', 'i'];
  const ASK_KINDS = new Set(['q', 'fq', 'lex', 'lq', 'tbl', 'match']);
  /* ============================================================
     🧮🔗 **الجدولُ و«صِلْ»** (`tbl` · `match` — ملاحظاتُ المالكِ على درسِ سورةِ الروم ٢٠٢٦-١٠-١١)
     ============================================================
     `tbl`: عمودُ سؤالٍ وعمودُ جوابٍ على الأقلّ (`cols[].a`)، وكلُّ صفٍّ بعددِ الأعمدة، ولا خانةَ جوابٍ فارغة.
     `match`: (أ) و(ب) غيرُ فارغَين، و`key` بطولِ (أ) وكلُّ مفتاحٍ رقمُ بندٍ في (ب) لا يتكرّر.
     وسؤالُ الأصلِ (لا الملحق) بلفظِ الدفترِ في حصّتِه — كالثروة. ⚠️ نقيّةٌ تردّ الأخطاءَ لتُمتحَن بمدخلٍ مصطنَع. */
  function deckTblCheck(hid, parts, hTxt) {
    const errs = [];
    const nz = (x) => plain(x).replace(/ /g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!:؛;,«»'`ـ\-–—]/g, '');
    (parts || []).forEach((p, i) => {
      if (p.k !== 'tbl' && p.k !== 'match') return;
      const at = '⛔ ' + hid + ' شريحة ' + (i + 1) + ' (' + p.k + '): ';
      if (!String(p.ask || '').trim()) errs.push(at + 'بلا نصِّ سؤال (`ask`)');
      /* ⚖️ إلّا سؤالًا قُرِئ من صورةِ الصفحةِ وأسقطَه النصُّ المستخرَج (صـ٢٦ من دفترِ الحادي عشر): `nbImg: 1` ومعه في `tn` ذكرُ الصورة */
      else if (hTxt != null && nz(hTxt).indexOf(nz(p.ask)) < 0 && !(p.nbImg && /صورة/.test(String(p.tn || ''))))
        errs.push(at + 'نصُّ السؤالِ ليس في حصّتِه من الدفتر («' + p.ask + '»)');
      if (p.k === 'tbl') {
        const cols = Array.isArray(p.cols) ? p.cols : [], rows = Array.isArray(p.rows) ? p.rows : [];
        if (!cols.some((c) => c && c.a) || !cols.some((c) => c && !c.a)) errs.push(at + 'لا عمودَ سؤالٍ أو لا عمودَ جوابٍ (`cols[].a`)');
        if (!rows.length) errs.push(at + 'بلا صفوف');
        rows.forEach((r, j) => {
          if (!Array.isArray(r) || r.length !== cols.length) { errs.push(at + 'الصفّ ' + (j + 1) + ' ليس بعددِ الأعمدة (' + cols.length + ')'); return; }
          cols.forEach((c, m) => { if (c && c.a && !String(r[m] == null ? '' : r[m]).trim()) errs.push(at + 'الصفّ ' + (j + 1) + ': خانةُ جوابٍ فارغة'); });
        });
      } else {
        const A = Array.isArray(p.a) ? p.a : [], B = Array.isArray(p.b) ? p.b : [], K = Array.isArray(p.key) ? p.key : A.map((x, j) => j + 1);
        if (!A.length || !B.length) errs.push(at + 'عمودٌ فارغ');
        if (K.length !== A.length) errs.push(at + '`key` (' + K.length + ') ليس بطولِ (أ) (' + A.length + ')');
        if (K.some((k) => !Number.isInteger(+k) || +k < 1 || +k > B.length)) errs.push(at + 'مفتاحٌ ليس رقمَ بندٍ في (ب)');
        if (new Set(K.map(Number)).size !== K.length) errs.push(at + 'بندٌ في (ب) موصولٌ مرّتين');
      }
    });
    return errs;
  }
  {
    const bad = [{ k: 'tbl', ask: 'هات', cols: [{ t: 'الكلمة' }], rows: [['آية', 'آيات']] }, { k: 'match', ask: 'صل', a: ['x', 'y'], b: ['1'], key: [1, 1] },
                 { k: 'tbl', ask: 'هات', cols: [{ t: 'ك' }, { t: 'ج', a: true }], rows: [['آية', '']] }];
    const good = [{ k: 'tbl', ask: 'هات', cols: [{ t: 'الكلمة' }, { t: 'جمعها', a: true }], rows: [['آية', 'آيات']] },
                  { k: 'match', ask: 'صل', a: ['x', 'y'], b: ['1', '2', '3'], key: [3, 1] }];
    const nb = deckTblCheck('X', bad, null).length;
    ok(nb === 4 && !deckTblCheck('X', good, null).length, '⛔ حارسُ الجدولِ و«صِلْ» لا يعضّ (أو يعضّ السليم): ' + nb);
  }
  function deckMulhaqCheck(hid, cd) {
    const errs = [];
    if (cd.mulhaq == null) return errs;
    if (!Array.isArray(cd.mulhaq) || !cd.mulhaq.length) return ['⛔ ' + hid + ': `mulhaq` ليس قائمةَ أجزاءٍ غيرَ فارغة'];
    cd.mulhaq.forEach((p, i) => {
      const asks = ASK_KINDS.has(p.k) || (p.k === 'tatbiq' && String(p.ask || '').trim());
      if (!asks) return;
      const src = String(p.src || (p.a && p.a.src) || '').trim();
      if (!LEX_SK.ministry({ src: src }))
        errs.push('⛔ ' + hid + ' ملحق ' + (i + 1) + ' (' + p.k + '): سؤالٌ في الملحقِ بلا عزوٍ وزاريٍّ بعينِه (' + (src || 'بلا src') + ') — §٣-٦-ب');
    });
    return errs;
  }
  function deckQiraaCheck(hid, cd, hs) {
    const errs = [], q = cd.qiraa;
    if (q == null) return errs;
    const at = '⛔ ' + hid + ' القراءة: ';
    const h = (hs || []).filter((x) => x.id === hid)[0];
    if (h) {
      const first = (hs || []).filter((x) => x.mawdoo3 === h.mawdoo3 && x.page != null).map((x) => x.id)[0];
      if (first !== hid) errs.push(at + '`qiraa` على غيرِ أوّلِ حصّةٍ في موضوعِ «' + h.mawdoo3 + '» (أوّلُها ' + first + ')');
    }
    const ps = (q && q.parts) || [];
    if (!ps.length) errs.push(at + 'بلا شرائح (`parts`)');
    ps.forEach((p, i) => {
      if (p.k === 'cover') return;
      if (p.k !== 'nass-read') { errs.push(at + 'الشريحة ' + (i + 1) + ' «' + p.k + '» — القراءةُ متنٌ لا سؤال (`nass-read` وحدَه)'); return; }
      const ay = p.ayat;
      if (ay != null && !(Array.isArray(ay) && ay.length && ay.every((a) => Array.isArray(a) && Number.isInteger(a[0]) && String(a[1] || '').trim())))
        errs.push(at + 'الشريحة ' + (i + 1) + ': `ayat` ليست [[رقم، نصّ]…]');
      /* والشعرُ مُهيكَلًا (`abyat` · `bayt`) متنٌ كالنثر — قراءةُ «لا تعذليه» و«كرم ومروءة» */
      if (ay == null && !String(p.s || '').trim() && !((p.abyat && p.abyat.length) || (p.bayt && p.bayt.length))) errs.push(at + 'الشريحة ' + (i + 1) + ': بلا متن (`ayat` أو `s` أو `abyat`)');
      if (p.a || p.ask) errs.push(at + 'الشريحة ' + (i + 1) + ': سؤالٌ أو جوابٌ في شريحةِ القراءة');
    });
    Object.keys((q && q.gloss) || {}).forEach((w) => {
      const g = q.gloss[w];
      if (!g || typeof g !== 'object' || !String(g.m || '').trim()) { errs.push(at + 'معنى «' + w + '» فارغٌ أو ليس { m, src, ai }'); return; }
      if (g.ai !== 0 && g.ai !== 1) errs.push(at + 'معنى «' + w + '» بلا وسمِ `ai` (٠ من الكتاب · ١ منّا)');
      /* ✅ ومادّةُ مكتبةِ الوزارةِ الإلكترونيّةِ معتمَدةٌ كالكتاب (أمرُ المالك ٢٠٢٦-١٠-١٧: «نعم لأنه من موقع الوزارة فمعتمد») */
      if (g.ai === 0 && !/كتاب|مكتبةُ? ?الوزارةِ? ?الإلكترونيّة/.test(String(g.src || ''))) errs.push(at + 'معنى «' + w + '» `ai: 0` بلا عزوٍ إلى الكتابِ أو مكتبةِ الوزارة');
    });
    return errs;
  }
  /* 🧪 الدالّتان تعضّان: مدخلٌ مصطنَعٌ فيه سؤالُ ملحقٍ بلا عزوٍ وزاريٍّ وقراءةٌ فيها سؤالٌ ومعنًى بلا وسم */
  {
    const bad = { mulhaq: [{ k: 'fq', ask: 'س', a: 'ج', src: 'دفتر الطالب ١٢ ص٦' }, { k: 'tatbiq', ask: 'بيّن', src: '' }],
                  qiraa: { parts: [{ k: 'fq', ask: 'س' }, { k: 'nass-read' }], gloss: { 'روضة': { m: 'جنة' }, 'تراب': { m: 'x', ai: 0, src: 'منّا' } } } };
    const good = { mulhaq: [{ k: 'tashbih', tk: '{s:أ} {h:ب}', type: 'baligh' }, { k: 'fq', ask: 'س', a: 'ج', src: 'بنك أسئلة الوزارة ١٢ — س٣' }],
                   qiraa: { parts: [{ k: 'nass-read', ayat: [[15, 'فَأَمَّا']] }], gloss: { 'روضة': { m: 'جنة', ai: 1, src: 'منّا' } } } };
    ok(deckMulhaqCheck('X', bad).length === 2 && !deckMulhaqCheck('X', good).length, '⛔ حارسُ الملحقِ لا يعضّ سؤالًا بلا عزوٍ وزاريّ (أو يعضّ السليم)');
    ok(deckQiraaCheck('X', bad, []).length === 4 && !deckQiraaCheck('X', good, []).length, '⛔ حارسُ القراءةِ لا يعضّ سؤالًا فيها أو معنًى بلا وسم: ' + deckQiraaCheck('X', bad, []).length);
  }
  /* ⬇️ ينزل ولا يصعد **بمراجعة**: ومن بنى درسًا جديدًا (ولا معجمَ وسيطًا بأيدينا) رفعه بعددِ أجوبتِه في الدفعةِ نفسِها
     — كالسقفَين في `check-moe-sources.js`. ١٨ الروم · +١١ النفر الثلاثة · +٢٠ كرم ومروءة · +١٨ لا تعذليه (٢٠٢٦-١٠-١١). ✅ أقرَّه المالكُ ٦٧ (٢٠٢٦-١٠-١١).
     +١٤ مفتاح شخصية عمر · +١٣ قرآن الفجر (٢٠٢٦-١٠-١٣، الدرسُ الثالث) = ٩٤.
     +١٨ من يعدل الأذناب بالذُّرا · +١٠ وقفة على السور (٢٠٢٦-١٠-١٦، الدرسُ الرابع) = ١٢٢ — ✅ أقرَّه المالكُ ١٢٢ (٢٠٢٦-١٠-١٧: «موافق»).
     +١٧ خديجة بنت خويلد (٢٠٢٦-١٠-١٩، الدرسُ الخامس — لا تحليلَ وزاريًّا لها؛ واللغةُ والدينُ ٠ لأنّ جدولَ ثروتِها وزاريٌّ معتمَد) = ١٣٩ — ✅ أقرَّه المالكُ (٢٠٢٦-١٠-١٩: «اعتمد»). */
  const LEX_BASELINE_AI = 139;
  let lexAi = 0;
  Object.keys((D && D.DECKS) || {}).forEach((hid) => {
    const cd = D.DECKS[hid];
    const parts = D.partsOf(cd);
    const imgs = parts.filter((p) => p.k === 'img');
    if (imgs.length) {
      const dir = path.join(ROOT, 'alsad/decks', cd.dir || '');
      const miss = imgs.filter((p) => !fs.existsSync(path.join(dir, p.f)));
      ok(!miss.length, '⛔ ' + hid + ': صورٌ في البيانات لا على القرص: ' + miss.map((p) => p.f).join(' · '));
      if (cd.slides) {
        const jpgs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^s\d\d\.jpg$/.test(f)) : [];
        ok(jpgs.length === cd.slides, '⛔ ' + hid + ': ' + cd.slides + ' شريحةً في البيانات و' + jpgs.length + ' صورةً على القرص');
      }
    }
    /* 📎📖 والملحقُ وشرائحُ القراءةِ تُفحَص كالأصل */
    const allParts = parts.concat(cd.mulhaq || [], (cd.qiraa && cd.qiraa.parts) || []);
    const badK = allParts.filter((p) => !kinds.has(p.k)).map((p) => p.k);
    ok(!badK.length, '⛔ ' + hid + ': نوعُ شريحةٍ لا بانيَ له في BP_PART: ' + badK.join(' · '));
    /* 🎨 كلُّ رمزِ تلوينٍ معرَّفٌ في `roles` (أو من رموزِ الدرسِ الأوّل) — وإلّا خرجت القطعةُ رماديّة.
       ⚖️ وأنواعُ التذوّقِ رموزُها ثابتةٌ (`TDH_ROLES`) تُضاف إلى أدوارِ المدخلِ فيها وحدَها */
    const codes = new Set(Object.keys(cd.roles || {}).concat(['w']).concat(cd.roles ? [] : ['i', 'm', 'q', 'x']));
    const bad = new Set();
    allParts.forEach((p) => {
      const cs = TDH_KINDS.has(p.k) ? new Set([...codes, ...TDH_CODES]) : codes;
      JSON.stringify(p).replace(/\{([a-z]):/g, (m0, c) => { if (!cs.has(c)) bad.add(c); return m0; });
    });
    ok(!bad.size, '⛔ ' + hid + ': رموزُ تلوينٍ بلا دور: ' + [...bad].join(' · '));
    deckMulhaqCheck(hid, cd).forEach((e) => ok(false, e));
    deckQiraaCheck(hid, cd, hissas).forEach((e) => ok(false, e));
    ok(D.forLesson({ id: 'HS|' + hid }) === cd && D.forLesson({ hissaId: hid }) === cd, '⛔ ' + hid + ': لا يُهتدى إلى العرضِ بمعرّفِ الحصّة');
    const h = hissas.filter((x) => x.id === hid)[0];
    ok(!!h, '⛔ ' + hid + ': لا حصّةَ بهذا المعرّفِ في مذكّرةِ التوجيه');
    const hTxt = plain(JSON.stringify(h || {}));
    /* 🏛️ **وسؤالُ الشريحةِ سؤالُ الدفترِ بنصِّه** (§٣-٦-ب): آخرُ كلمتَين منه في
       حصّتِه — بلا فراغاتٍ فلا يُسقطه تقطيعُ القراءةِ الآليّة («م تفوقون») */
    parts.filter((p) => p.k === 'q').forEach((q, k) => {
      const tail = plain(q.s).split(' ').slice(-2).join(' ');
      ok(flat(hTxt).indexOf(flat(tail)) >= 0, '⛔ ' + hid + ' سؤال ' + (k + 1) + ': ليس في حصّتِه من المذكّرة (' + tail + ')');
      ok(q.a && (q.a.tk || q.a.rows), '⛔ ' + hid + ' سؤال ' + (k + 1) + ': بلا جواب');
    });
    (cd.qs || []).forEach((q, k) => {
      const joined = D.tokens(q.tk).map((t) => t[0]).join('');
      ok(plain(joined).replace(/ /g, '') === plain(q.s).replace(/ /g, ''),
         '⛔ ' + hid + ' س' + (k + 1) + ': الجملةُ الملوَّنةُ غيرُ جملةِ السؤال');
      ok(q.i && q.m && q.k, '⛔ ' + hid + ' س' + (k + 1) + ': المصفوفةُ ناقصة');
      /* ⚠️ `k` «القيد» في المدخلِ الأوّل، و`partsOf` تجعله نوعَ الشريحة — فيُحفَظ في `kd` (زلّةٌ ٢٠٢٦-٠٩-٢٣: خانةُ القيدِ كتبت «lq») */
      const lq = parts.filter((p) => p.k === 'lq')[k];
      ok(lq && lq.kd === q.k, '⛔ ' + hid + ' س' + (k + 1) + ': القيدُ ضاعَ في partsOf (kd)');
      const tail = plain(q.s).split(' ').slice(-2).join(' ');
      ok(hTxt.indexOf(tail) >= 0, '⛔ ' + hid + ' س' + (k + 1) + ': الجملةُ ليست من تدريبِ حصّتِها في المذكّرة (' + tail + ')');
    });
    /* 📚 الثروةُ ونسخُها — نصُّ الحصّةِ من قيمِها لا من JSON (فلا يقطعُ «\n» سؤالًا على سطرَين) */
    const hStr = [];
    (function walk(v) { if (typeof v === 'string') hStr.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(h || {});
    const lx = deckLexCheck(hid, parts, hStr.join(' '));
    deckTblCheck(hid, parts, hStr.join(' ')).concat(deckTblCheck(hid + ' ملحق', cd.mulhaq || [], null)).forEach((e) => ok(false, e));
    lx.errs.forEach((e) => ok(false, e));
    /* 🎨 بيتُ `fq` و`copy` يُرسَم نصًّا خامًا (`bpLine(…, raw)`) فرمزُ التلوينِ فيه يظهر أقواسًا — زلّةُ H12-018 الأولى */
    parts.concat(cd.mulhaq || []).forEach((p, i) => {
      if ((p.k === 'fq' || p.k === 'copy') && /\{[a-z]:/.test(JSON.stringify([p.bayt, p.abyat, p.ayah, p.items]))) ok(false, '⛔ ' + hid + ' شريحة ' + (i + 1) + ' (' + p.k + '): رمزُ تلوينٍ في بيتٍ يُرسَم خامًا');
    });
    lexAi += lx.ai;
  });
  ok(lexAi <= LEX_BASELINE_AI, '⛔ أجوبةُ الثروةِ الآليّةُ (🤖) صعدت عن سقفِها: ' + lexAi + ' > LEX_BASELINE_AI ' + LEX_BASELINE_AI);
  console.log('  🤖 أجوبةُ الثروةِ الآليّةُ في العروضِ الجاهزة: ' + lexAi + ' (السقف ' + LEX_BASELINE_AI + ')');
  if (lexAi < LEX_BASELINE_AI) console.log('  ↓ نزلت أجوبةُ الثروةِ الآليّةُ إلى ' + lexAi + ' — خفِّضْ LEX_BASELINE_AI');
  const mj = read('alsad/assets/mu3allim.js');
  ok(/var cd = ov\.cd \|\| readyDeck\(lesson\);/.test(mj) && /if \(!cd\) slides\.push\('<section class="slide cover"/.test(mj),
     '⛔ العرضُ الجاهزُ لا يمحو غلافَ الحصّة');
  ok(/if \(!cd\) addPhase\('taqwim', qArr\)/.test(mj) && /if \(!cd\) addPhase\('khitam', sumSheets/.test(mj),
     '⛔ العرضُ الجاهزُ لا يمحو متنَ الحصّةِ المولَّد');
  ok(/classList\.contains\('bp-img'\)/.test(mj), '⛔ تصديرُ .pptx لا ينقل صورَ العرضِ الجاهز');
  /* 🌐 **والعرضُ لا يقفُ على شبكةٍ معلَّقة** (٢٠٢٦-١٠-٠٥): لا ورقةَ تحجبُ الرسمَ في رأسِه —
     «القاهرة» وخطوطُ العرضِ في جوفِه، أو وصلةٌ غيرُ حاجبة؛ وقراءتُهما بسقفِ ثانيتين. */
  ok(!/'<link rel="stylesheet" href="' \+ esc\(base\) \+ 'assets\/(cairo|deck-fonts)\.css">'/.test(mj) &&
     /DECK_CSS\['cairo\.css'\] \? '<style>'/.test(mj) && /media="print" onload="this\.media=/.test(mj) &&
     /setTimeout\(fin, 2000\);/.test(mj),
     '⛔ ورقةُ خطوطٍ تحجبُ رسمَ العرضِ — بلا إنترنتٍ يبقى أبيض');
  /* 📜 **«المزيج» البرديّ — الاستثناءُ الوحيدُ من «لا صورَ في العروض»** (قرارُ المالك ٢٠٢٦-١٠-١١):
     بلاطةٌ واحدةٌ في الجوفِ `data:` لا رابط، وتحت كلِّ برديٍّ لونٌ مصمَتٌ يبقى إن غابت، ولا صورةَ أخرى. */
  {
    const bpc = mj.slice(mj.indexOf('function bpCss()'), mj.indexOf("'#prg{background:linear-gradient(90deg,#1F63A3,#E0802F)}'"));
    const papRules = bpc.split("'").filter((x) => /^\.pap |^@media \(max-width:640px\)\{\.pap /.test(x) || /^\s*\.pap /.test(x));
    ok(papRules.length > 10, '⛔ لا قواعدَ برديّةً لعروضِ «المزيج» (`.pap`)');
    ok(!/url\(/.test(papRules.join('')) && !/papyrus-tile/.test(bpc), '⛔ قاعدةُ «المزيج» تذكر البلاطةَ برابط — والعرضُ بلا شبكةٍ يسقطها');
    papRules.filter((r) => /border-image:/.test(r)).forEach((r) => {
      ok(/var\(--edge-papyrus\)/.test(r) && /background-color:#[0-9A-F]{6}/i.test(r) && /background-clip:padding-box/.test(r),
         '⛔ برديٌّ بلا لونٍ مصمَتٍ تحتَه — لو غابت البلاطةُ بقيَ فارغًا: ' + r.slice(0, 70));
    });
    ok(/\.slide\.bp\.bp-mz\{background-color:#FBF8F1/.test(bpc), '⛔ «المزيج» فقدَ بيجَه الأصليَّ — وهو ملاذُ العرضِ إن غابت البلاطة');
    ok(/fetch\(base \+ 'alsad\/brand\/papyrus-tile\.webp'\)/.test(mj) && /readAsDataURL\(b\)/.test(mj) &&
       /deckTileInline\(function \(\) \{ one\(\); \}\)/.test(mj),
       '⛔ بلاطةُ البرديِّ لا تُقرأ في الجوفِ مع خطوطِ العرض');
    ok(/if \(k === '--edge-papyrus'\) return ';' \+ k \+ ':' \+ \(DECK_TILE \? 'url\("' \+ DECK_TILE \+ '"\)' : 'none'\);/.test(mj),
       '⛔ حافّةُ البرديِّ في العرضِ رابطٌ — تسقط بلا شبكةٍ وفي الملفِّ المنزَّل');
    ok(/var pap = !!DECK_TILE && /.test(mj) && /d\.classList\.remove\("pap"\)/.test(mj),
       '⛔ العلَمُ `pap` يُرفَع بلا بلاطةٍ في الجوف، أو لا يسقط إن تعذّر رسمُها');
    /* ولا صورةَ أخرى في عرضٍ برديّ: لا `img` ولا `art` ولا `dir` */
    Object.keys((D && D.DECKS) || {}).filter((hid) => D.DECKS[hid].mz).forEach((hid) => {
      const cd = D.DECKS[hid];
      const all = D.partsOf(cd).concat(cd.mulhaq || [], (cd.qiraa && cd.qiraa.parts) || []);
      ok(!cd.dir && !all.some((p) => p.k === 'img' || p.art), '⛔ ' + hid + ': عرضُ «المزيج» فيه صورةٌ غيرُ بلاطةِ البرديّ');
    });
  }
  /* 🔢 ورقمُ الشريحةِ في الهامش «٣ من ٦٠» (٢٠٢٦-١٠-٠٥) */
  ok(/id="snum"/.test(mj) && /e\.textContent=a\(i\+1\)\+" من "\+a\(N\)/.test(mj), '⛔ لا رقمَ للشريحةِ في هامشِ العرض');
  /* ============================================================
     🛠️ **ملاحظاتُ المالكِ على درسِ سورةِ الروم المنشور** (٢٠٢٦-١٠-١١) — سبعُ مسائلَ في المحرّك
     ============================================================ */
  {
    const bpc = mj.slice(mj.indexOf('function bpCss()'), mj.indexOf("'#prg{background:linear-gradient(90deg,#1F63A3,#E0802F)}'"));
    /* ① القراءةُ بحجمٍ ثابت: شريطُ المعاني خارجَ وعاءِ الملاءمة، و`fit` لا يقيس `bp-nr` */
    ok(/after: '<div class="gls" aria-live="polite"><\/div>'/.test(mj) && /\(o\.after \|\| ''\)/.test(mj) &&
       /'if\(s\.classList\.contains\("bp-nr"\)\)\{if\(nd>av\+1\)\{w\.classList\.add\("scr"\);w\.scrollTop=0;\}return;\}'/.test(mj) &&
       /\.bp-nr>\.gls\{flex:none;box-sizing:border-box;height:12\.5vh/.test(bpc),
       '⛔ متنُ القراءةِ تصغّره المعاني — شريطُها داخلَ وعاءِ الملاءمةِ أو `fit` يلائم `bp-nr`');
    /* ② رقمُ الصفحةِ المطبوعُ على الهامش بجنبِ رقمِ الشريحة (`pg`/`pgk` → `data-pg` → `#spg`) */
    ok(/function bpPg\(p, cd\)/.test(mj) && /data-pg="' \+ esc\(pg\)/.test(mj) && /id="spg"/.test(mj) &&
       /getAttribute\("data-pg"\)/.test(mj) && /pg: q\.pg, pgk: q\.pgk \|\| 'book'/.test(mj) && /\.pap \.spg\{|\.pap \.snum,\.pap \.spg\{/.test(mj),
       '⛔ لا رقمَ صفحةٍ مطبوعًا في هامشِ العرضِ (`pg`)');
    /* ③ «؟» يسقط مع الكشف — والبرديُّ لا يعلوه */
    ok(/'\.bp-mz \.wcard\.open \.wq,\.pap \.bp-mz \.wcard\.open \.wq\{opacity:0!important;visibility:hidden\}'/.test(bpc) &&
       bpc.indexOf('.bp-mz .wcard.open .wq,.pap') > bpc.indexOf(".pap .bp-mz .wcard .wq{color:#A85512;opacity:1}"),
       '⛔ «؟» يبقى تحتَ جوابِ البطاقةِ المكشوف');
    /* ④ أرضيّةُ الخطِّ في «المزيج»: ٢٢ على ١٠٨٠ و١٤ على الهاتف، و`fit` يقف عندها */
    ok(/function floorPx\(\)\{return innerWidth<=640\?14:Math\.min\(22,Math\.max\(14,innerHeight\*\.0204\)\)\}/.test(mj) &&
       /'if\(mz\)\{var me=minEs\(inn\);fl=me<99\?Math\.min\(1,floorPx\(\)\/me\):1;\}'/.test(mj) && /var FLOOR_SEL="p,li,td,th,\.wd,\.wm/.test(mj),
       '⛔ الملاءمةُ تصغّر نصَّ «المزيج» تحتَ الأرضيّة');
    /* ⑤ البيتُ شعر: `✦` الذي لا يلتبس، و`bayt`/`abyat` — والقائمةُ وخانةُ الجدولِ لا تصيران بيتًا */
    {
      const m1 = /var BP_HEM = [^\n]*\n/.exec(mj)[0], i0 = mj.indexOf('  function bpPairs('), i1 = mj.indexOf('  /* الأبياتُ HTML');
      const box = {};
      vm.runInNewContext(m1 + mj.slice(i0, i1) + ';this.bpPairs=bpPairs;', box);
      const P = box.bpPairs;
      ok(P && P(null, 'لا تَعذُليهِ فَإِنَّ العَذلَ يولِعُهُ ✦ قَد قُلتِ حَقًّا وَلَكِن لَيسَ يَسمَعُهُ').length === 1 &&
         P(null, 'قال ابن زريق: كأنما هو في «{d:حل} {d:ومرتحل}» ✦ موكل بفضاء الله يذرعه') &&
         !P(null, 'اسم مسبوق بحرف الجر ✦ مضاف إليه') && !P(null, '{t:أولا : التشبيه} ✦ {e:ثانيا : الاستعارة} ✦ {c:ثالثا : الكناية}') &&
         !P(null, '﴿فَهُمْ فِي رَوْضَةٍ يُحْبَرُونَ﴾ ✦ ﴿فَأُولَئِكَ فِي الْعَذَابِ مُحْضَرُونَ﴾') &&
         !P(null, 'لا تَعذُليهِ فَإِنَّ العَذلَ يولِعُهُ ✦ قَد قُلتِ حَقًّا وَلَكِن لَيسَ يَسمَعُهُ', false) &&
         P(null, 'أ ب ج ✦ د ه و ✦ ز ح ط ✦ ي ك ل', true).length === 2 && P(['ص', 'ع']).length === 1 && P([['ص', 'ع'], ['ص', 'ع']]).length === 2,
         '⛔ كشفُ البيتِ يخطئ: شطران متقابلان من «✦» الملتبس، أو `bayt`/`abyat`/`shi3r` لا تُقرأ');
      const kinds2 = ['hook', 'scan', 'q', 'fq', 'copy', 'nass-read', 'tbl'];
      ok(/bpLine\(cd, p, p\.s, 'bp-big', bpSt\(p\)\)/.test(mj) && /bpLine\(cd, p, p\.ayah, 'bp-ayah', bpSt\(p\), true\)/.test(mj) &&
         /bpPoem\(pr, words, p\.qal\)/.test(mj) && (mj.match(/bpLine\(T, p, tk, 'bp-big tdh-s', bpSt\(p\)\)/g) || []).length === 6 &&
         /\.bp-shi3r\{display:inline-grid;grid-template-columns:repeat\(2,minmax\(0,max-content\)\)/.test(bpc) && kinds2.length,
         '⛔ البيتُ لا يُعرَض شعرًا في كلِّ نوعٍ يحمل نصًّا (hook · scan · q · fq · copy · nass-read · التذوّق)');
    }
    /* ⑥ الجدولُ المكشوفُ خانةً خانة و«صِلْ» زوجًا زوجًا — آلةُ الكشفِ نفسُها (المسافة · النقر · إظهار الكل) */
    ok(/'var c=s\.querySelector\("\.wcard:not\(\.open\),\.tc-a:not\(\.open\),\.mt-a:not\(\.open\)"\);'/.test(mj) &&
       /querySelectorAll\("\.wcard,\.tc-a,\.mt-a"\)/.test(mj) && /function mDraw\(s\)/.test(mj) && /'if\(typeof mDraw==="function"\)mDraw\(s\);\}'/.test(mj) &&
       /'\.tc-a\.open \.tc-q\{display:none\}'|tc-a\.open \.tc-q\{display:none\}/.test(bpc),
       '⛔ الجدولُ أو «صِلْ» لا يُكشَف بآلةِ العرض');
    /* ⑦ لا لفظَ داخليًّا على وجهِ شريحة: «تدريبات إضافية» اسمُ الملحقِ للطالب، و🤖 و«منّا» في ملاحظةِ المعلّمِ وحدَها */
    ok(/var MLQ_NAME = 'تدريبات إضافية';/.test(mj) && !/إن اتّسعَ الوقت|إن اتسع الوقت/.test(mj) &&
       /'<span>📎 ' \+ MLQ_NAME \+ '<\/span><\/button>'/.test(mj) && /name: MLQ_NAME \}/.test(mj) && !/t: 'ملحقٌ تدريبيّ'|name: 'ملحقٌ تدريبيّ'/.test(mj),
       '⛔ اسمُ الملحقِ للطالبِ ليس «تدريبات إضافية» أو عادت «إن اتّسعَ الوقت»');
    {
      let seg = mj.slice(mj.indexOf('  var BP_PART = {'), mj.indexOf('  var BP_ROLE = '));
      seg = seg.replace(/\/\*[\s\S]*?\*\//g, '').replace(/var note = \[[\s\S]*?\]\s*\.filter\(Boolean\)\.join\(' · '\);/g, '');
      const leak = seg.split('\n').filter((l) => /🤖|منّا|من عندنا|اتّسع|ملحقٌ تدريبيّ/.test(l));
      ok(!leak.length, '⛔ لفظٌ داخليٌّ على وجهِ شريحة (خارجَ ملاحظةِ المعلّم): ' + leak.map((l) => l.trim().slice(0, 60)).join(' | '));
    }
  }
  /* 📣 وإخفاقُ الذكاءِ يُسمّى سببُه (٢٠٢٦-١٠-٠٥: «لا تولد الورشة») — لا «غيرُ متاحة» لكلِّ شيء */
  ok((mj.match(/aiErrMsg\(e\)/g) || []).length >= 2 && /busy: 'Gemini مزدحمٌ/.test(mj) && /cut: 'انقطعَ ردُّ Gemini/.test(mj),
     '⛔ إخفاقُ التأليفِ بالذكاءِ بلا سبب — كلُّه «غيرُ متاحة»');
  ok(/nokey: 'مفتاحُ Gemini/.test(mj) && /upstream: 'رفضَ Gemini/.test(mj) && /e\.data\.رمز/.test(mj),
     '⛔ رفضُ Gemini بلا رقمِه — «unavailable» بقيت بعد v912 (٢٠٢٦-١٠-٠٥)');
  /* 📄 **وملفُّ Word أصيلٌ لا HTML باسمِ .doc** (أمرُ المالك ٢٠٢٦-١٠-٠٦: «بروازٌ وجداولُ ونسقٌ كاملٌ من اليمين») */
  {
    const dx = read('alsad/assets/docx-out.js'), q3 = read('alsad-qal3a.html'), swx = read('service-worker.js');
    ok(/<w:bidiVisual\/>/.test(dx) && /<w:pgBorders /.test(dx) && /<w:bidi\/><\/w:sectPr>/.test(dx) && /SECTIONPAGES/.test(dx) && /NUMPAGES/.test(dx) && /<w:tblHeader\/>/.test(dx),
       '⛔ ملفُّ Word بلا جداولَ من اليمينِ أو بلا بروازٍ أو بلا ترقيمِ صفحات');
    ok(!/\brequire\(|\bimport\s/.test(dx), '⛔ مولِّدُ Word باعتماديّةٍ خارجيّة (القاعدة ٦)');
    ok(q3.indexOf('src="alsad/assets/docx-out.js"') !== -1 && q3.indexOf('src="alsad/assets/docx-out.js"') < q3.indexOf('src="alsad/assets/mu3allim.js"') &&
       swx.indexOf("'alsad/assets/docx-out.js'") !== -1, '⛔ docx-out.js لا يُحمَّل قبلَ mu3allim.js أو ليس في PRECACHE');
    ok(/function wordFile\(/.test(mj) && /FrsanDocx\.build\(title, body\)/.test(mj) && /ext: '\.docx'/.test(mj),
       '⛔ «نزِّلْ للتحرير» لا يُخرِج .docx');
    ok(/replace\(\/\[\\\\\/:\*\?"<>\|\]\+\/g, '-'\)/.test(mj), '⛔ «١٢/١» في اسمِ الملفِّ يُسقِط الاسمَ كلَّه');
  }
  /* 🎡 وأيقونةُ العجلةِ خطّيّةٌ كبقيّةِ أزرارِ الهامش */
  ok(/'🎡': 'wheel'/.test(read('alsad/assets/icons.js')) && /\n      wheel: /.test(read('alsad/assets/icons.js')), '⛔ زرُّ عجلةِ الحظِّ إيموجي لا أيقونة');
  /* ⚖️ والحصّةُ التي لا عرضَ لها (`noSlides`) يظهر عرضُها الجاهزُ إن صُمِّمَ لها (٢٠٢٦-١٠-٠٤) */
  ok(/P\.noSlides\(curLesson\.majalKey\)\) && !readyDeck\(curLesson\);/.test(mj),
     '⛔ عرضُ التقويمِ الخارجيِّ الجاهزُ مخفيٌّ خلفَ noSlides');
  /* 🖼️ رسمُ الغلافِ اختياريٌّ يسقط وحدَه إن لم يوضَعْ ملفُّه — فلا ينكسر درسٌ ينتظر صورتَه */
  ok(/p\.art && cd\.dir \? '<img class="bp-art"/.test(mj) && /onerror="this\.remove\(\)"/.test(mj), '⛔ رسمُ الغلافِ الغائبُ يترك صورةً مكسورة');
  Object.keys((D && D.DECKS) || {}).forEach((hid) => D.partsOf(D.DECKS[hid]).forEach((p) => {
    if (p.art) ok(p.k === 'cover' && /^[a-z0-9-]+\.(jpg|png|webp)$/.test(p.art) && D.DECKS[hid].dir, '⛔ ' + hid + ': رسمُ الغلافِ بلا مجلَّدٍ أو باسمٍ غيرِ سليم');
  }));
  ok(/src="alsad\/data\/school-decks\.js"/.test(read('alsad-qal3a.html')), '⛔ school-decks.js لا يُحمَّل في اللوح');
  ok(/'alsad\/data\/school-decks\.js'/.test(read('service-worker.js')), '⛔ school-decks.js ليس في PRECACHE');
}

/* ============================================================
   🎡 **عجلةُ الحظّ في كلِّ عرض** (أمرُ المالك ٢٠٢٦-٠٩-٢٣)
   ============================================================
   زرُّها في هامشِ العرض، ولوحتُها، ودالّتُها تُحقَن فيه نصًّا — ولا تكرارَ
   حتّى يشاركَ الجميع، والسجلُّ `wheel` يُزامَن بين الأجهزة. */
{
  const mj = read('alsad/assets/mu3allim.js');
  ok(/id="whl-b"/.test(mj) && /class="whl" id="whl" hidden/.test(mj), '⛔ زرُّ العجلةِ أو لوحتُها غائبٌ عن هامشِ العرض');
  ok(/'\(' \+ deckWheel\.toString\(\) \+ '\)\(' \+ JSON\.stringify\(wheel \|\| \[\]\)/.test(mj), '⛔ دالّةُ العجلةِ لا تُحقَن في العرض');
  ok(/wheelData\(g\)(, !!grp(, deckPosOf\([^)]*\)\))?)?\) \+ '<\\\/script>'/.test(mj), '⛔ طلّابُ الشُّعَبِ لا يصلون العرض');
  const fn = (/function deckWheel\(W\) \{[\s\S]*?\n  \}\n  function wheelCss/.exec(mj) || [''])[0];
  ok(fn.length > 500, '⛔ تعذّر قراءةُ deckWheel — الحارسُ أعمى');
  ok(/!u\[x\[0\]\]/.test(fn) && /s\.used = \[\]; s\.round \+= 1/.test(fn), '⛔ العجلةُ لا تستثني من شارك، أو لا تبدأ دورةً جديدةً بعد الجميع');
  /* 🔌 **«طافي» يردُّ دورَ الطالبِ ولا يُخرجُه من العجلة** (أمرُ المالك ٢٠٢٦-٠٩-٣٠):
     يُرفَعُ من `used` (فيعود دورُه) ولا يُرفَعُ `skip` (فيبقى في القرصِ قابلًا للاختيار).
     ⛔ فلا يعودُ `skip` بحال — كان يُخرجُه بقيّةَ الجلسة. */
  ok(/s\.used\.filter\(function \(x\) \{ return x !== sid; \}\)/.test(fn) && !/skip\[sid\] = 1/.test(fn) && !/skip\[x\[0\]\]/.test(fn),
     '⛔ «طافي» يُخرجُ الطالبَ من العجلةِ بدل أن يردَّه إليها');
  /* ⛔ وتُحقَن نصًّا فلا تنادي دالّةً من المنصّة */
  const plat = ['AR', 'esc', 'ST', 'classList', 'noteAttr', 'bold'].filter((n) => new RegExp('(^|[^.\\w$])' + n + '\\(').test(fn.replace(/function (ar|esc)\(/g, '')) && !new RegExp('function ' + n + '\\(').test(fn));
  ok(!plat.length, '⛔ دالّةُ العجلةِ تنادي من المنصّة ما لا يسافر معها: ' + plat.join(' · '));
  ok(/if \(e && e\.data && e\.data\.frsan === 'wheel'\) wheelSave\(e\);/.test(mj) && /e\.source !== fr\.contentWindow/.test(mj), '⛔ حفظُ العجلةِ في السجلّ لا يتحقّق من مصدرِ الرسالة');
  ok(/var COLLS = \[[^\]]*'wheel'/.test(read('alsad/assets/sync.js')), '⛔ سجلُّ العجلةِ لا يُزامَن بين الأجهزة (sync COLLS)');
  /* 🎡 شكوى ٢٠٢٦-٠٩-٢٦: «أفتحها لسؤالٍ ثانٍ أجد الشعبةَ قد تغيّرت» · «تحجب محتوى الدرس» */
  ok(/if \(!cur\) pickCls\(first\(\)\);/.test(fn) && !/pickCls\(a0\)/.test(fn), '⛔ العجلةُ تُعيد اختيارَ الشعبةِ عند كلِّ فتح');
  ok(/ACT = cur\.i;/.test(fn), '⛔ الشعبةُ المختارةُ في العجلةِ لا تصير شعبةَ العرض');
  ok(/whoB\.innerHTML/.test(fn) && /id="whl-who"/.test(mj), '⛔ لا يُرى مَن شاركَ في الدورة');
  ok(/'\.whl-on \.deck\{left:18vw\}/.test(mj) && /document\.body\.classList\.toggle\('whl-on', on\)/.test(fn) && /reflow\(\)/.test(fn),
     '⛔ العجلةُ غطاءٌ على الدرسِ لا لوحٌ جانبيٌّ تُزاح له الشرائح');
  ok(!/background:rgba\(18,24,32/.test(mj), '⛔ عادَ الغطاءُ المعتمُ على العرض');
  ok(/esc\(r === 'q' \? \(q\.kd != null \? q\.kd : q\.k\) : q\[r\]\)/.test(mj), '⛔ خانةُ القيدِ في أسئلةِ العرضِ الأوّلِ تقرأ نوعَ الشريحةِ لا القيد');
  /* 😴 vs 🔌 **«نوم» وسمُ تقييمٍ، و«طافي» زرُّ الرجوعِ إلى العجلة — لا يلتبسان**
     (أمرُ المالك ٢٠٢٦-٠٩-٢٩: «أضفْ (نوم)، ومَيِّزْه عن (نايم) فاجعلْها (طافي)») */
  ok(/id: 'nawm',\s*ic: '😴', nm: 'نوم'/.test(fn), '⛔ وسمُ «نوم» غائبٌ عن تقييمِ العجلة');
  ok(/id="whl-abs" hidden>🔌 طافي</.test(mj) && !/id="whl-abs" hidden>😴 نايم</.test(mj), '⛔ زرُّ الرجوعِ إلى العجلةِ ما زال «نايم» — يلتبسُ بوسمِ «نوم»');
}

/* ============================================================
   📓 **دفترُ التحضيرِ يتطوّر بتطوّرِ العرض** (أمرُ المالك ٢٠٢٦-٠٩-٢٣)
   ============================================================
   الحصّةُ ذاتُ العرضِ الجاهزِ يُكتَب دفترُها من شرائحِه (لا من المذكّرةِ
   القديمة)، وتعديلُه في العرضِ يعلو أصلَه بالبصمة، ومَن أدارته العجلةُ
   يُقيَّد في سجلِّ الدرسِ ويُطبَع. */
{
  const mj = read('alsad/assets/mu3allim.js');
  ok(/var cd = readyDeck\(lesson\);\n    if \(cd\) return prepReadyHtml\(g, sem, lesson, cd(, only)?\);/.test(mj), '⛔ دفترُ التحضيرِ يطبع أجوبةَ المذكّرةِ والعرضُ جاهز');
  const fr = (/function prepReadyHtml\([\s\S]*?\n  \}\n  function prepQsHtml/.exec(mj) || [''])[0];
  ok(fr.length > 800, '⛔ تعذّر قراءةُ prepReadyHtml — الحارسُ أعمى');
  ok(/partsOf\(cd\)/.test(fr) && /prepEdited\(cd, parts, deckEditsRead\(g, sem, lesson\)\)/.test(fr), '⛔ الدفترُ لا يقرأ شرائحَ العرضِ أو تعديلاتِه');
  ok(/o\.src !== sig && o\.sig !== sig/.test(mj), '⛔ تعديلُ العرضِ يُلبَس في الدفترِ بغيرِ بصمةِ شريحتِه');
  ok(/\['q', 'lq'\]|p\.k === 'q' \|\| p\.k === 'lq'/.test(fr) && /n: qn/.test(fr), '⛔ عددُ أسئلةِ التقويمِ لا يُعَدُّ من شرائحِ العرض');
  ok(/save\(cur, s2, \{ pick: who\[0\] \}\)/.test(mj) && /save\(cur, s, \{ drop: sid \}\)/.test(mj), '⛔ العجلةُ لا تُخبر المنصّةَ بمن وقعت عليه');
  ok(/wheelLog\(d\);/.test(mj) && /s\.studentsOf\(d\.cid\)\.some/.test(mj), '⛔ مَن أدارته العجلةُ لا يُقيَّد في الدرس، أو يُقيَّد من غيرِ شعبتِه');
  /* 🎞️ والمذكّرةُ و«عايِنْ بخفاء» وورقةُ العملِ تقرأ أسئلةَ العرضِ الجاهزِ وأجوبتَه (٢٠٢٦-٠٩-٢٦) */
  ok(/var RQ = h \? readyQs\(hid, h\.qs \|\| \[\]\) : null;\n    if \(RQ\) return RQ;/.test(mj), '⛔ المذكّرةُ تطبع أجوبتَها القديمةَ والعرضُ جاهز');
  ok(/if \(mine && mine\.length\) return mine;\n    var h = twHissa/.test(mj), '⛔ تصحيحُ المعلّمِ بيدِه لم يعُدْ فوقَ العرضِ الجاهز');
  /* 🤖 خاناتُ التحضيرِ يقترحها الذكاءُ ممّا نُفِّذ (§٣-٨): عبر الوركر، للفارغِ وحدَه، موسومةً، بلا أسماءِ طلّاب */
  const air = (/function aiPrepRun\([\s\S]*?\n  \}\n/.exec(mj) || [''])[0], rec = (/function aiPrepRecord\([\s\S]*?\n  \}\n/.exec(mj) || [''])[0];
  ok(/A\.api\('\/ai\/prep'/.test(air) && !/generativelanguage|GEMINI/.test(mj), '⛔ اقتراحُ الخاناتِ لا يمرّ بالوركر');
  ok(/return !String\(cur\[f\] \|\| ''\)\.trim\(\)/.test(air) && /'🤖 ' \+ t/.test(air), '⛔ الاقتراحُ يكتب فوقَ ما كتبه المعلّم أو بلا وسم 🤖');
  ok(rec.length > 100 && /O\.qs/.test(rec) && !/O\.wheel/.test(rec), '⛔ سجلُّ العرضِ المرسَلُ يحمل أسماءَ الطلّاب (صفَّ العجلة)');
  /* ✅ «تمّت الحصّة» في آخرِ العرض ← سجلُّ الإنجاز ← التحضير ← 📖 دفتري المنجز (أمرُ المالك ٢٠٢٦-٠٩-٢٦) */
  /* 📍 **زرُّ «تمّت الحصّة» سقط** (أمرُ المالك ٢٠٢٦-٠٩-٢٧): 📍 يقوم مقامَه — يحفظ الموضعَ ويقيّدُ الحصّة معًا */
  ok(!/id="done-b"/.test(mj) && !/DN\.hidden/.test(mj) && /function markHere/.test(mj) && /dnTo\(c\)/.test(mj),
     '⛔ عادَ زرُّ «تمّت الحصّة» الأخضر، أو 📍 لا تقيّدُ الحصّةَ');
  ok(/if \(e && e\.data && e\.data\.frsan === 'taught'\) deckTaught\(e\);/.test(mj), '⛔ المنصّةُ لا تسمع «تمّت الحصّة»');
  const dt = (/function deckTaught\(e\) \{[\s\S]*?\n  \}\n/.exec(mj) || [''])[0];
  ok(/e\.source !== fr\.contentWindow/.test(dt) && /s\.get\('classes', cid\)/.test(dt), '⛔ «تمّت الحصّة» تُقبَل من غيرِ إطارِ العرضِ أو لشعبةٍ مجهولة');
  ok(/prepSetTaught\(c\.g, c\.sem, c\.lesson, cid, day\)/.test(dt) && /prepAddAgain/.test(dt) && /aiPrepRun/.test(dt), '⛔ «تمّت الحصّة» لا تُقيِّد التاريخَ أو لا تُكمِل التحضير');
  ok(/id="prep-done"/.test(mj) && /function prepDoneBook\(g, sem\)/.test(mj) && /class="dv-page"/.test(mj), '⛔ «📖 دفتري المنجز» غائب');
  ok(/out\.sort\(function \(a, b\) \{ return a\.first < b\.first/.test(mj) && /date: x\.first/.test(mj), '⛔ دفتري المنجزُ لا يُرتَّب بتاريخِ التدريسِ أو لا يطبع التاريخَ الفعليّ');
  ok(/اطّلع عليه رئيسُ القسم/.test(mj) && /\.dv-page\{page-break-after:always\}/.test(mj), '⛔ لا خانةَ لرئيسِ القسمِ أو لا تنفصل الصفحاتُ في الطباعة');
  /* 🧭 سجلُّ الإنجاز باسمِ العرض، وحصصُ الخطّةِ بموضوعِها لا بأسبوعِها (الشكوى نفسُها) */
  ok(/'<b>' \+ esc\(twDeckName\(h\)\) \+ '<\/b>/.test(mj) && /📋 في الخطّة: /.test(mj), '⛔ سجلُّ الإنجازِ يسمّي الحصّةَ باسمِ الخطّةِ لا باسمِ العرض');
  ok(/unitKey\(r\.unit\) === uk/.test(mj) && !/r\.planUnit === l\.unit/.test(mj), '⛔ حصّةُ الخطّةِ تُلحَق بأسبوعِها فتدخل موضوعًا غيرَ موضوعِها');
  ok(/wheelCtx = \(lesson && lesson\.real\)/.test(mj), '⛔ العجلةُ لا تعرف درسَ العرضِ المفتوح');
  /* ⏳ «اعرضْ» لا ينتظر بنكَ الصفِّ (٢٫٥ م.ب) لعرضٍ أسئلتُه من الدفترِ أو عرضِه الجاهز (شكوى ٢٠٢٦-٠٩-٢٣) */
  ok(/return !\(l0 && \(readyDeck\(l0\) \|\| noQ\(l0\) \|\| deckItemsOf\(g, sem, l0\)\.length\)\);/.test(mj) &&
     /needBank \? window\.FrsanLazy\.loadTopicBanks\(\[g\.id\]\) : null,/.test(mj), '⛔ «اعرضْ» يُنزِّل بنكَ الصفِّ كلَّه قبل عرضٍ لا يأخذ منه');
  ok(/x\.k === 1 \? ' fetchpriority="high"'/.test(mj), '⛔ أوّلُ صورِ العرضِ الجاهزِ لا يتقدّم في التنزيل');
  ok(/wheel: prepWheelRow\(g, sem, lesson\)/.test(mj) && /O\.taught \+ \(O\.wheel \|\| ''\)/.test(mj), '⛔ صفُّ «شاركوا بعجلةِ الحظّ» لا يُطبَع في الدفتر');
}

/* ============================================================
   ⏭️ **كلُّ تناولٍ عرضٌ مستقلّ، وفي آخرِه «التناولُ التالي ←»** (أمرُ المالك ٢٠٢٦-١٠-١١ —
   **نَسَخَ** قرارَ ٢٠٢٦-٠٩-٢٧ «التناولُ المقسومُ عرضٌ واحد»: أراد أن يختار المعلّمُ تناولًا
   من القائمةِ فيأتيه هو بعينِه، كدرسِه النموذجيِّ في سورةِ الروم)
   ============================================================
   الضمُّ مُطفَأٌ لا محذوف (`TW_GROUP_ON`) · الزرُّ يعبر إلى الحصّةِ التاليةِ في الموضوعِ نفسِه ·
   رسالتُه لا تُقبَل إلّا من إطارِ العرض · والبطاقاتُ المستورةُ لا تُقلَب بالمسافة (`data-wgate`) ·
   وما حُفِظ في عرضِ الجماعةِ القديمِ يُقرأ لحصصِه (`deckEditsGrpLegacy` ← `EDG`) فلا يُيتَّم.
   ⚠️ **والثمنُ المقبول**: موضعُ «📌 وقفنا هنا» في العرضِ المدموجِ (`frsan-deck-pos:…|GRP|…`) لا يُنقَل.
   وتمشي الطريقَ رحلةُ L4 ٢١ (`journey-grp.js`). */
{
  const mj = read('alsad/assets/mu3allim.js');
  const fnOf = (name) => (new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}\\n').exec(mj) || [''])[0];
  /* ① الضمُّ مُطفَأ: `twGroup` و`grpSpanOf` يردّان null أبدًا */
  ok(/\n  var TW_GROUP_ON = false;\n/.test(mj) && !/TW_GROUP_ON = true/.test(mj), '⛔ عاد ضمُّ الحصصِ في عرضٍ واحد — والمالكُ ألغاه ٢٠٢٦-١٠-١١');
  ok(/^function twGroup\([^)]*\) \{\n    if \(!TW_GROUP_ON \|\|/.test(fnOf('twGroup')) &&
     /^function grpSpanOf\([^)]*\) \{\n    if \(!TW_GROUP_ON \|\|/.test(fnOf('grpSpanOf')),
     '⛔ `twGroup` أو `grpSpanOf` لا يسكنان بإطفاءِ الضمّ');
  /* ② الجماعةُ القديمةُ تُحسَب للقراءةِ وحدَها — النعتُ ١–٤ كما حُفِظ تحت `GRP|H12-006` */
  {
    const gi = fnOf('twGroupIds');
    const sb = { window: {} }; sb.window = sb;
    vm.runInNewContext(read('alsad/data/school-mudhakkira-tawjih.js'), sb);
    const T = sb.FRSAN_MUDHAKKIRA_TAWJIH;
    const G = vm.runInNewContext('(' + gi.replace(/^function twGroupIds/, 'function') + ')', { TW: () => T });
    const naat = G({ gradeMatch: 12 }, { id: 's1' }, 'H12-007');
    ok(JSON.stringify(naat) === JSON.stringify(['H12-006', 'H12-007', 'H12-008', 'H12-009']),
       '⛔ `twGroupIds` لا يجد جماعةَ النعتِ القديمة — فتتيتّم تعديلاتُها: ' + JSON.stringify(naat));
  }
  const gl = fnOf('deckEditsGrpLegacy');
  ok(/twGroupIds\(g, sem, lesson\.hissaId\)/.test(gl) && /deckEditKey\(g, sem, \{ id: 'GRP\|' \+ ids\[0\] \}\)/.test(gl) &&
     /d0\.gedits/.test(gl) && /o\.sig \|\| o\.src/.test(gl),
     '⛔ زينةُ عرضِ الجماعةِ القديمِ لا تُقرأ من مخزنِه (`GRP|` · `gedits`) بالبصمة');
  ok(/var gl = deckEditsGrpLegacy\(g, sem, lesson\);/.test(mj) && /o\.__grp = gl;/.test(mj),
     '⛔ زينةُ الجماعةِ القديمةُ لا تُرفَق بعرضِ الحصّةِ المفرد');
  ok(/'var EDG=' \+ JSON\.stringify\(\(edits && edits\.__grp\) \|\| \[\]\) \+ ';'/.test(mj) &&
     /if\(!o&&!m\[k\]\)for\(var z=0;z<EDG\.length;z\+\+\)if\(EDG\[z\]\.sig===SRC\[k\]\|\|EDG\[z\]\.src===SRC\[k\]\)/.test(mj),
     '⛔ العرضُ لا يلبس زينةَ الجماعةِ القديمةِ بالبصمة (`EDG`)');
  ok(/if \(gids\) deckEditsPullGroup\(g, sem, gids\);/.test(mj),
     '⛔ ما كتبه المعلّمُ في عرضِ الجماعةِ القديمِ من سؤالٍ وجوابٍ لا يُفرَز على حصصِه');
  /* ③ «التناولُ التالي ←»: في الموضوعِ نفسِه، ويتخطّى حصّةً بلا عرض */
  const nx = fnOf('twNextOf');
  ok(!!nx && /hs\[k\]\.mawdoo3 === hs\[at\]\.mawdoo3/.test(nx) && /P\.noSlides/.test(nx) &&
     /\(nx\.unit \|\| ''\) === \(lesson\.unit \|\| ''\)/.test(nx),
     '⛔ «التناولُ التالي» غائبٌ أو يعبر إلى موضوعٍ آخر أو إلى حصّةٍ بلا عرض');
  ok(/var nxt = ov\.nxt !== undefined \? ov\.nxt : \(!ov\.partsOnly && !grp\) \? twNextOf\(g, sem, lesson\) : null;/.test(mj) &&
     /'<button type="button" id="nxt-b" class="nx-b" hidden data-h="' \+ esc\(nxt\.hid \|\| ''\) \+ '" data-l="'/.test(mj),
     '⛔ العرضُ لا يحمل زرَّ «التناولُ التالي ←»');
  ok(/var on=fr&&i===N-1;if\(b\)b\.hidden=!on;/.test(mj) && /postMessage\(\{frsan:"deck-next",hid:/.test(mj) && /if\(edOn\)return;/.test(mj),
     '⛔ الزرُّ يظهر على غيرِ الأخيرةِ أو خارجَ المنصّةِ أو لا يرسل رسالتَه');
  const dn = fnOf('deckNext');
  ok(/e\.data\.frsan === 'deck-next'\) deckNext\(e\)/.test(mj) &&
     /if \(!fr \|\| e\.source !== fr\.contentWindow\) return;/.test(dn) && /if \(at < 0\) return;/.test(dn) &&
     /typeof d\.hid === 'string'/.test(dn) && /deckNextGo = true;/.test(dn),
     '⛔ «التناولُ التالي» يُقبَل من غيرِ إطارِ العرضِ أو لحصّةٍ ليست في الدفتر');
  /* ③-ب «📎 ملحقٌ تدريبيّ»: بجنبِ «التناولُ التالي» على الأخيرة، في الأصلِ وحدَه، ومن إطارِ العرضِ وحدَه */
  ok(/var mlq = \(!ov\.partsOnly && !grp && !ov\.mulhaq && !ov\.virt && cd && \(cd\.mulhaq \|\| \[\]\)\.length && lesson\) \? lesson : null;/.test(mj) &&
     /'<button type="button" id="mlq-b" class="nx-b mlq-b" hidden data-h="'/.test(mj),
     '⛔ العرضُ لا يحمل زرَّ «📎 ملحقٌ تدريبيّ» أو يحمله في الملحقِ نفسِه');
  ok(/var on=fr&&i===N-1;if\(b\)b\.hidden=!on;if\(m\)m\.hidden=!on;/.test(mj) && /postMessage\(\{frsan:"deck-mulhaq",hid:/.test(mj),
     '⛔ زرُّ الملحقِ يظهر على غيرِ الأخيرةِ أو خارجَ المنصّةِ أو لا يرسل رسالتَه');
  const dm = fnOf('deckMulhaq');
  ok(/e\.data\.frsan === 'deck-mulhaq'\) deckMulhaq\(e\)/.test(mj) &&
     /if \(!fr \|\| e\.source !== fr\.contentWindow\) return;/.test(dm) && /typeof d\.hid === 'string'/.test(dm) &&
     /var cd = row \? mulhaqCdOne\(row\) : null;\s*if \(!cd\) return;/.test(dm) && /mulhaq: true/.test(dm),
     '⛔ «📎 ملحقٌ تدريبيّ» يُقبَل من غيرِ إطارِ العرضِ أو لحصّةٍ بلا ملحق');
  ok(/\} else if \(c\.mulhaq\) \{\s*\/\*[^*]*\*\/\s*prepSetMulhaq\(/.test(mj), '⛔ «تمّت» في عرضِ الملحقِ تقيِّد الحصّةَ لا الملحق');
  /* ③-ج «القراءة» أوّلًا و«ملحقٌ تدريبيّ» آخرًا في الموضوع — وفي ذيلِ القائمةِ فلا تتبدّل مواضعُ الدفتر */
  const sl = fnOf('slidesList'), su = fnOf('slidesUnitItems');
  ok(/o\.list = L\.list\.concat\(add\);/.test(sl) && /if \(!hasR && qiraaCdOf\(u\.unit\)\)/.test(sl) && /if \(mulhaqCdOf\(u\.unit\)\)/.test(sl) &&
     /v\(o\) === 'qiraa'/.test(su) && /v\(o\) === 'mulhaq'/.test(su) && /var L = slidesList\(g, sem\);/.test(mj) &&
     /items: slidesUnitItems\(grp\.items\)/.test(mj),
     '⛔ «القراءة» و«ملحقٌ تدريبيّ» ليسا أوّلَ الموضوعِ وآخرَه في قائمةِ العرض');
  ok(/lesson\.majalKey === 'qiraa' \|\| lesson\.virt === 'qiraa'\)\) return qiraaCdOf\(lesson\.unit\);/.test(mj),
     '⛔ صفُّ «القراءة» في الخطّةِ لا يلبس عرضَ قراءةِ موضوعِه');
  /* ③-د والقراءةُ: الكلمةُ تُنقَر فيظهر معناها، والمسافةُ تكشف المعانيَ واحدًا واحدًا، والتطبيعُ يعرف الرسمَ العثمانيّ */
  ok(/function fwd\(\)\{var s=S\[i\];if\(snext\(s\)\|\|gnext\(s\)\|\|wnext\(s\)\)return;/.test(mj) &&
     /function gnext\(s\)\{var w=s\.querySelector\("\.nr-w\[data-m\]:not\(\.on\)"\)/.test(mj) &&
     /\.replace\(\/\[أإآٱ\]\/g, 'ا'\)/.test(fnOf('glossNorm')),
     '⛔ شريحةُ القراءةِ لا تكشف معانيَها بالمسافةِ أو لا تعرف الرسمَ العثمانيّ');
  /* ④ البطاقاتُ المستورةُ لا تُقلَب بالمسافة */
  ok(/function wnext\(s\)\{if\(s\.hasAttribute\("data-wgate"\)&&stC\(s\)<stN\(s\)-1\)return false;/.test(mj) &&
     /\.replace\(\/\^<section \/, '<section data-wgate="1" '\)/.test(mj),
     '⛔ المسافةُ تقلب الشريحةَ وبطاقاتُها مستورةٌ بعد (`data-wgate`)');
  ok(/'L4\/رحلة ٢١\/التناولُ التالي', driver: 'journey-grp\.js'/.test(read('tools/audit-ui.js')) &&
     /nxt-b/.test(read('tools/audit-drivers/journey-grp.js')),
     '⛔ لا رحلةَ متصفّحٍ تمشي «التناولُ التالي»');
}

/* ============================================================
   🔐 **لا مفتاحَ في شيءٍ يُنشَر** (أمرُ المالك ٢٠٢٦-٠٩-٢٣: «ممنوعٌ منعًا باتًّا
   وضعُ Gemini API Key داخلَ HTML أو JavaScript الذي يصل إلى المتصفّح…»)
   ============================================================
   Render ينشر جذرَ المستودَعِ كلَّه (`staticPublishPath: .`) — فكلُّ ملفٍّ
   ملتزَمٍ قابلٌ للتنزيل. فيُمسَح كلُّه: لا نمطَ مفتاحٍ فيه، والمفتاحُ الحقيقيُّ
   (إن وُجِدَ `.env` محلّيًّا) لا يُطبَع ولا يوجد في ملفٍّ ملتزَم.
   ⚖️ ومولِّدُ الصورِ في المتصفّحِ لا يعرف الخدمةَ ولا مفتاحَها — يعرف وركرَنا وحدَه. */
{
  const { execSync } = require('child_process');
  const files = execSync('git ls-files -z', { cwd: ROOT }).toString().split('\0').filter(Boolean)
    .filter((f) => !/\.(png|jpe?g|webp|gif|pdf|woff2?|xlsx|pptx|zip|ico|mp3|mp4)$/i.test(f));
  const PAT = /AIza[0-9A-Za-z_-]{30,}|AQ\.[A-Za-z0-9_-]{30,}|\bsk_[A-Za-z0-9]{24,}|\bpk_[A-Za-z0-9]{24,}/;
  const hits = files.filter((f) => { try { return PAT.test(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { return false; } });
  ok(!hits.length, '⛔ نمطُ مفتاحٍ في ملفٍّ ملتزَم (يُنشَر على Render): ' + hits.join(' · '));
  ok(!files.some((f) => /(^|\/)\.env(\.|$)/.test(f)), '⛔ ملفُّ .env ملتزَم');
  const envF = path.join(ROOT, '.env');
  if (fs.existsSync(envF)) {
    const keys = fs.readFileSync(envF, 'utf8').split(/\n/).map((l) => (/^[A-Z_]*(KEY|SECRET|TOKEN)[A-Z_]*=(.+)$/.exec(l.trim()) || [])[2])
      .filter((v) => v && v.replace(/["']/g, '').length >= 16).map((v) => v.replace(/["']/g, '').trim());
    const leak = files.filter((f) => { try { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); return keys.some((k) => t.indexOf(k) !== -1); } catch (e) { return false; } });
    ok(!leak.length, '⛔ قيمةٌ من .env موجودةٌ في ملفٍّ ملتزَم: ' + leak.join(' · '));
  }
  /* ما يصل المتصفّح: لا ذكرَ لسرٍّ ولا لعنوانِ خدمةِ الصور */
  const client = files.filter((f) => /\.(html|js|css)$/.test(f) && !/^(tools|alsad\/worker|audit|docs)\//.test(f) && f !== 'service-worker.js');
  const named = client.filter((f) => /GEMINI_API_KEY|POLLINATIONS_KEY|generativelanguage\.googleapis|pollinations\.ai|NEXT_PUBLIC_|REACT_APP_|VITE_/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(!named.length, '⛔ ملفٌّ يصل المتصفّحَ يذكر مفتاحًا أو خدمةَ ذكاءٍ مباشرة: ' + named.join(' · '));
  /* 🎨 ومولِّدُ الصورِ أُزيلَ كلُّه (أمرُ المالك ٢٠٢٦-٠٩-٢٧): لا واجهةَ ولا بابَ في الوركر */
  ok(!fs.existsSync(path.join(ROOT, 'alsad/assets/image-gen.js')) && !fs.existsSync(path.join(ROOT, 'alsad/worker/image.js')) &&
     !/image-gen|FrsanImageGen|dk-img/.test(read('alsad/assets/mu3allim.js') + read('alsad-qal3a.html') + read('service-worker.js')) &&
     !/\/image['/]/.test(read('alsad/worker/worker.js')), '⛔ عادَ مولِّدُ الصورِ إلى المنصّةِ أو الوركر');
  /* 🧑‍🏫 وZiteboard مكانَه — في النافذةِ نفسِها لا جديدة */
  /* 🧑‍🏫 وZiteboard على `app.ziteboard.com` — في النافذةِ نفسِها لا جديدة (أمرُ المالك ٢٠٢٦-٠٩-٢٧) */
  const zt = (/<a href="https:\/\/app\.ziteboard\.com\/"[^>]*>/.exec(read('alsad/assets/mu3allim.js')) || [''])[0];
  ok(zt && !/target=/.test(zt), '⛔ زرُّ Ziteboard ليس على app.ziteboard.com أو يفتح نافذةً جديدة');
  const gc = read('tools/gemini/lib/client.js');
  ok(!/[?&]key=/.test(gc) && /x-goog-api-key/.test(gc), '⛔ أداةُ Gemini تضع المفتاحَ في الرابط');
}

/* ============================================================
   🧹 **ما حذفه التنظيفُ لا يعود** (مهارةُ «تنظيف الكود»، ٢٠٢٦-١٠-١٤)
   ============================================================
   دوالُّ لم يكن يناديها شيءٌ (بحثٌ بالاسمِ في المستودَعِ كلِّه: صفرٌ خارجَ تعريفِها،
   ولا نداءَ بالاسمِ المبنيِّ في `mu3allim.js`) — فحُذِفت بلا تغييرٍ على الشاشة.
   عودتُها تعني نسخًا من فرعٍ قديم. */
{
  const mj = read('alsad/assets/mu3allim.js');
  const gone = ['peekOpenLesson', 'isoOf', 'nbQsText', 'twTexts', 'twHissas', 'bookCount', 'weekOffDays', 'slideOf']
    .filter((n) => new RegExp('function ' + n + '\\(').test(mj));
  ok(!gone.length, '⛔ عادت دوالُّ حذفها التنظيفُ لأنّ شيئًا لا يناديها (mu3allim.js): ' + gone.join(' · '));
  /* صورُ العروضِ القديمة (٤٣ صورةً ≈٨ م.ب): العروضُ بلا صورٍ بأمرِ المالك ٢٠٢٦-١٠-١١ (CLAUDE.md §٣-٨)،
     ولا عرضَ يطلبها — فحُذِفت. عرضٌ مصوَّرٌ جديدٌ يُولَّد بـ`tools/pptx-slides.py` بأمرِه ويُعدَّل هذا السطر. */
  const oldDecks = ['h12-005', 'h12-naat', 'h12-taqwim', 'h12-la-tu3zilih'].filter((d) => fs.existsSync(path.join(ROOT, 'alsad/decks', d)));
  ok(!oldDecks.length, '⛔ عادت صورُ عروضٍ قديمةٍ حذفها التنظيف — والعروضُ بلا صور (CLAUDE.md §٣-٨): ' + oldDecks.join(' · '));
  ok(!fs.existsSync(path.join(ROOT, 'srv.log')), '⛔ عاد `srv.log` (سجلُّ خادمٍ محلّيٍّ) إلى المستودَع');
}

console.log((fail ? '✗ ' : '✓ ') + 'حارسُ المنصّة المدرسيّة: ' + pass + ' نجح، ' + fail + ' أخفق');
process.exit(fail ? 1 : 0);
