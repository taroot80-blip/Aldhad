#!/usr/bin/env node
/* ============================================================
   حارسُ الفصلِ بين المنصّتين — دارُ الصاد (المدرسيّة)
   ============================================================
   العلّةُ التي وُلد منها (قِيسَت ٢٠٢٦-٠٩-٢٠ بعد انفصالِ دار الصادق):
   حُذفت بنوكُ الحوزةِ من هذا المستودَعِ **وبقيت أراضيها في
   `data/topics.js` و`data/bank-manifest.js`** — ثلاثون أرضًا معروضةً
   في اللوح، تسعٌ وعشرون منها بلا بنكٍ على القرص (اثنان وثلاثون ملفًّا
   مفقودًا). فمن اختار «أرضَ النحو» سقطَ اللوحُ عنده بـ«bank integrity
   check failed» بلا خطأٍ ظاهرٍ في الصفحة. ولم يمسك ذلك حارسٌ، لأنّ
   الحرّاسَ كلَّها كانت تقيس ما **وُجد** لا ما **بقيَ معروضًا وقد ذهب**.

   فهذا يقيس ثلاثة أشياء، وكلُّها تُوقف الدفعة:

   ١) **لا أرضَ بلا بنك**: كلُّ أرضٍ في `FRSAN.lands` لها مدخلٌ في
      `bank-manifest`، وكلُّ ملفٍّ فيه موجودٌ على القرص.
   ٢) **لا عدّادَ بلا ميدان**: كلُّ مفتاحٍ في `data/counts.js` يقابله
      ميدانٌ في `FRSAN.topics` (بعد دمج ميادين الصفوف)، والعكس.
   ٣) **لا اسمَ حوزويًّا في هذا المستودَع**: أسماءُ علومِ دار الصادقِ
      وملفّاتُها لا تعود إلى الجذر ولا إلى `data/` ولا `banks/`.

   ⚖️ وليس حارسَ أسلوبٍ ولا محتوًى — إنّما يمنع أن يعرض اللوحُ بابًا
   لا شيءَ خلفه، وأن تعود مادّةُ الحوزةِ إلى بيتِ المدرسة.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }

/* ---- تحميلُ السجلّات كما يحمّلها المتصفّح ---- */
const ctx = { window: {}, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
['data/topics.js', 'data/school-topics.js', 'data/counts.js', 'data/bank-manifest.js'].forEach(function (f) {
  vm.runInContext(read(f), ctx, { filename: f });
});
const FRSAN = ctx.FRSAN || {};
const MAN = ctx.FRSAN_BANK_FILES || {};
const COUNTS = ctx.FRSAN_COUNTS || {};
const countsByTopic = COUNTS.byTopic || COUNTS;

/* ============================================================
   ١) لا أرضَ بلا بنك
   ============================================================ */
const lands = FRSAN.lands || [];
ok(lands.length > 0, 'لا أرضَ واحدةً في FRSAN.lands');
lands.forEach(function (l) {
  const files = (MAN.byLand || {})[l.id];
  ok(Array.isArray(files) && files.length > 0,
     '⛔ أرضٌ معروضةٌ بلا مدخلٍ في bank-manifest: ' + l.id + ' (' + l.name + ')');
  (files || []).forEach(function (f) {
    ok(exists(f), '⛔ أرضُ «' + l.name + '» تُحيل إلى بنكٍ مفقود: ' + f);
  });
});

/* وعكسُه: لا مدخلَ في المانيفست لأرضٍ غيرِ معروضة (بقيّةٌ من منصّةٍ ذهبت) */
const landIds = lands.map(function (l) { return l.id; });
Object.keys(MAN.byLand || {}).forEach(function (id) {
  ok(landIds.indexOf(id) !== -1, '⛔ مدخلٌ في bank-manifest لأرضٍ ليست في الشجرة: ' + id);
});
Object.keys(MAN.byLand || {}).forEach(function (id) {
  (MAN.byLand[id] || []).forEach(function (f) {
    ok(exists(f), '⛔ bank-manifest يُحيل إلى ملفٍّ مفقود: ' + f);
  });
});

/* وكلُّ ملفِّ بنكٍ على القرصِ مذكورٌ في المانيفست — فلا بنكَ يُنسى فلا يُحمَّل */
const onDisk = fs.readdirSync(path.join(ROOT, 'banks')).filter(function (f) { return /\.js$/.test(f); });
const inManifest = [];
Object.keys(MAN.byLand || {}).forEach(function (id) {
  (MAN.byLand[id] || []).forEach(function (f) { inManifest.push(f.replace(/^banks\//, '')); });
});
onDisk.forEach(function (f) {
  ok(inManifest.indexOf(f) !== -1, '⛔ بنكٌ على القرصِ لا يذكره bank-manifest فلا يُحمَّل: banks/' + f);
});

/* ============================================================
   ٢) لا عدّادَ بلا ميدان (ولا ميدانَ بلا عدّاد)
   ============================================================ */
const topicIds = (FRSAN.topics || []).map(function (t) { return t.id; });
Object.keys(countsByTopic).forEach(function (k) {
  ok(topicIds.indexOf(k) !== -1, '⛔ عدّادٌ لميدانٍ ليس في الشجرة: ' + k);
});
ok(topicIds.length > 0, 'لا ميدانَ واحدًا في FRSAN.topics بعد دمج ميادين الصفوف');

/* وكلُّ ميدانٍ في الشجرةِ أرضُه معروضة */
(FRSAN.topics || []).forEach(function (t) {
  ok(landIds.indexOf(t.land) !== -1, '⛔ ميدانٌ يتبع أرضًا ليست في الشجرة: ' + t.id + ' → ' + t.land);
});

/* ============================================================
   ٣) لا اسمَ حوزويًّا في بيتِ المدرسة
   ============================================================
   أسماءُ صفحاتِ دار الصادقِ وبنوكِها وبياناتِها — إن عاد واحدٌ منها
   إلى هنا فقد عاد الاختلاط. */
const SEMINARY_PAGES = ['index.html', 'qal3a.html', 'teacher.html', 'tower.html', 'sahat.html',
  'kitab.html', 'qatr.html', 'sarf.html', 'balagha.html', 'tafsir.html', 'review.html',
  'sarf-duel.html', 'balagha-duel.html', 'i3rab-duel.html', 'manifest.json'];
SEMINARY_PAGES.forEach(function (f) {
  ok(!exists(f), '⛔ صفحةٌ من دار الصادقِ عادت إلى جذرِ المدرسة: ' + f);
});

const SEMINARY_DIRS = ['summaries', 'books', 'data/nahw', 'data/sarf', 'data/balagha',
  'data/mantiq', 'data/tafsir', 'data/usul', 'assets/nahw', 'assets/sarf', 'assets/tafsir',
  'assets/balagha'];
SEMINARY_DIRS.forEach(function (d) {
  ok(!exists(d), '⛔ مجلَّدٌ من دار الصادقِ عاد إلى المدرسة: ' + d + '/');
});

const SEMINARY_BANK_RE = /^(nahw|sarf|balagha|imla|mantiq|usul|tafsir|tawil|suwar)/;
onDisk.forEach(function (f) {
  ok(!SEMINARY_BANK_RE.test(f), '⛔ بنكٌ حوزويٌّ في banks/: ' + f);
});

/* وأرضُ المدرسةِ وحدَها — فلا تعود أرضُ علمٍ حوزويٍّ إلى الشجرة */
lands.forEach(function (l) {
  ok(!SEMINARY_BANK_RE.test(l.id), '⛔ أرضٌ حوزويّةٌ عادت إلى شجرةِ المدرسة: ' + l.id);
});

/* ============================================================
   الختام
   ============================================================ */
if (fail) {
  console.log('\n✗ حارسُ الفصل: ' + pass + ' نجح، ' + fail + ' أخفق');
  process.exit(1);
}
console.log('✓ حارسُ الفصل: ' + pass + ' فحصًا — لا بابَ بلا بنك، ولا أثرَ لدار الصادق');
