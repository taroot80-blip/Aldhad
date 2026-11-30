#!/usr/bin/env node
/* ============================================================
   حارسُ التداخل في المنصّة المدرسيّة — بنظرِ معلّمٍ قديم
   ============================================================
   أمرُ المالك ٢٠٢٦-٠٩-٠٩: «وجدتُ تداخلًا بين العاشر والحادي عشر
   والثاني عشر في المصادر والإرجاعات، وتداخلًا بين التناولات مثل
   الفهم والاستيعاب والسلامة اللغوية — فامنع التداخل».

   ⚖️ **والتداخلُ ثلاثةُ أنواعٍ لا نوعٌ**، ولكلٍّ حكم:

   ١) **تكرارُ السؤالِ نفسِه بين صفَّين** — ⛔ لا يُحتمَل: الثاني عشر
      يُسأل ما سُئله العاشرُ بنصِّه، فأيُّ تدرُّجٍ بقي؟ **يُرصَد بالنصّ
      لا بالمعرّف** (المعرّفاتُ تختلف g10_/g11_/g12_ والنصُّ واحد).

   ٢) **تسرُّبُ مجالٍ إلى مجال** — سؤالُ صرفٍ خالصٍ في «الثروة
      اللغوية»، أو سؤالُ إعرابٍ في «التذوّق الفنّيّ». يُرصَد ببصمةِ
      صيغةِ السؤال، **وهو ظنٌّ لا قطع**: فسؤالُ الصرفِ قد يسأل عن
      الإعراب تطبيقًا. فالحكمُ للمعلّم، والأداةُ تعرض ولا تُسقط.

   ٣) **ميدانانِ في مجالٍ واحدٍ يتداخلان** — «الفهم: مدخل النصّ» و
      «الفهم: استيعاب النصّ»: الأوّلُ للمنشئِ والمناسبةِ والقائل،
      فإذا امتلأ بأسئلةِ متنِ النصِّ صارا واحدًا باسمَين.

   ⛔ **والسقفُ لا يُرفَع إلّا بإصلاح**: `OVERLAP_BASELINE` أدناه هو
   المرصودُ يومَ كُتِبَ الحارس؛ فمن زاد تداخلًا رُدَّ عليه، ومن أصلح
   أنقصَ السقفَ في الدفعةِ نفسِها.

   التشغيل: node tools/check-school-overlap.js  [--tafseel]
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TAFSEEL = process.argv.indexOf('--tafseel') !== -1;

global.window = {};
global.localStorage = { getItem: () => null, setItem: () => {} };
function load(rel) { require(path.join(ROOT, rel)); }
load('data/topics.js');
load('data/school-topics.js');
load('alsad/data/school-registry.js');
load('alsad/data/school-curriculum.js');
fs.readdirSync(path.join(ROOT, 'banks')).forEach(f => load('banks/' + f));

const F = window.FRSAN, BANK = window.FRSAN_BANK || {};
let all = [];
Object.keys(BANK).forEach(k => { if (Array.isArray(BANK[k])) all = all.concat(BANK[k]); });
const THANAWI = all.filter(q => q.grade >= 10);

function subjOf(q) { const t = F.topicById(q.topic); return (t && t.subject) || q.discipline || '?'; }
function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

/* ══ السقفُ المرصودُ يومَ كُتِبَ الحارس (٢٠٢٦-٠٩-٠٩) ══
   ولكلِّ رقمٍ سببُه في `memory/madrasa-platform.md` §١٢-ه ⑤. */
const OVERLAP_BASELINE = {
  karrar: 29,   /* نصوصٌ مكرَّرةٌ بين صفَّين فأكثر — كلُّها التعبير */
  tasarrub: 25, /* أسئلةٌ بصمتُها غيرُ مجالها — **أقرَّها المالكُ ٢٠٢٦-٠٩-٠٩**:
                   «لعلّ تداخلَ بعضِ الموضوعاتِ متعمَّدٌ من خطّة المنهج،
                   فهذا نتركه موافقًا للخطّة». فالسقفُ يمنع الزيادةَ ولا
                   يُطالِب بالنقص. */
  madkhal: 0,   /* دُمِج «مدخلُ النصّ» في «استيعابِ النصّ» — فلا مدخلَ يُقاس */
};

let fails = 0;
function say(x) { console.log(x); }
function bad(x) { fails++; console.log('  ✗ ' + x); }

/* ── ١) تكرارُ السؤالِ بين الصفوف ── */
const byText = {};
THANAWI.forEach(q => { const k = norm(q.q); (byText[k] = byText[k] || []).push(q); });
const karrar = Object.keys(byText).filter(k => new Set(byText[k].map(q => q.grade)).size > 1);
say('\n① تكرارُ السؤالِ نفسِه بين صفَّين فأكثر: ' + karrar.length + ' نصًّا (السقف ' + OVERLAP_BASELINE.karrar + ')');
const karrarByTopic = {};
karrar.forEach(k => {
  const q = byText[k][0], t = q.topic || '(بلا ميدان)';
  (karrarByTopic[t] = karrarByTopic[t] || []).push({ k, grades: [...new Set(byText[k].map(x => x.grade))] });
});
Object.keys(karrarByTopic).forEach(t => {
  say('   ▸ ' + t + ' — ' + karrarByTopic[t].length + ' نصًّا · الصفوف ' +
      [...new Set(karrarByTopic[t].flatMap(x => x.grades))].join('/'));
  if (TAFSEEL) karrarByTopic[t].slice(0, 5).forEach(x => say('       · ' + x.k.slice(0, 80)));
});
if (karrar.length > OVERLAP_BASELINE.karrar) bad('تكرارٌ زائدٌ على السقف: ' + karrar.length);

/* ── ٢) تسرُّبُ مجالٍ إلى مجال ── */
const SIG = [
  ['sarf',    /مصدرُ الفعل|اسمُ الفاعل من|اسمُ المفعول من|الأمرُ من|صغْ من|وزنُ /],
  ['nahw',    /إعراب|المفعولُ (به|فيه|معه)|الحالُ في|التمييزُ في|اسمُ إنّ|خبرُ كان|البدلُ|النعتُ|المعطوفُ|التوكيدُ/],
  ['balagha', /التشبيه|المشبَّه|وجهُ الشبه|الاستعارة|الكناية|الأسلوبُ الخبريُّ|الإنشاء|الاستفهامُ في|غرضُ /],
  ['tharwa',  /معنى «|مرادفُ|جمعُ «|مفردُ «|ضدُّ «/],
  ['hifz',    /أكملْ:/],
];
function sigOf(q) { const t = norm(q.q); for (const [k, re] of SIG) if (re.test(t)) return k; return null; }
const tasarrub = {};
let tasarrubN = 0;
THANAWI.forEach(q => {
  const s = subjOf(q), g = sigOf(q);
  if (g && g !== s) { tasarrubN++; const k = s + ' ← بصمةُ ' + g; (tasarrub[k] = tasarrub[k] || []).push(q); }
});
say('\n② تسرُّبُ مجالٍ إلى مجال: ' + tasarrubN + ' سؤالًا (السقف ' + OVERLAP_BASELINE.tasarrub + ')');
Object.keys(tasarrub).sort((a, b) => tasarrub[b].length - tasarrub[a].length).forEach(k => {
  const tops = {};
  tasarrub[k].forEach(q => { tops[q.topic] = (tops[q.topic] || 0) + 1; });
  say('   ▸ ' + k + ' = ' + tasarrub[k].length + ' · ' +
      Object.keys(tops).map(t => t + '×' + tops[t]).join(' · '));
  if (TAFSEEL) tasarrub[k].slice(0, 3).forEach(q => say('       · صف' + q.grade + ': ' + norm(q.q).slice(0, 80)));
});
if (tasarrubN > OVERLAP_BASELINE.tasarrub) bad('تسرُّبٌ زائدٌ على السقف: ' + tasarrubN);

/* ── ٣) «مدخلُ النصّ» وهو استيعابُ متنٍ ── */
const MADKHAL = /قائل|صاحبُ النصّ|الشاعر|الكاتب|مناسبة|ديوان|وُلِد|تُوفّي|عصر|منشئ|نسبةُ النصّ/;
const mad = THANAWI.filter(q => q.topic === 'school-fahm-madkhal');
const madBad = mad.filter(q => !MADKHAL.test(norm(q.q)));
say('\n③ «الفهم: مدخل النصّ» = ' + mad.length + ' سؤالًا، منها ' + madBad.length +
    ' استيعابُ متنٍ لا مدخل (السقف ' + OVERLAP_BASELINE.madkhal + ')');
[10, 11, 12].forEach(g => {
  const m = mad.filter(q => q.grade === g), b = m.filter(q => !MADKHAL.test(norm(q.q)));
  const nass = THANAWI.filter(q => q.topic === 'school-fahm-nass' && q.grade === g);
  say('   ▸ صف' + g + ': مدخل=' + m.length + ' (متداخلٌ ' + b.length + ') · استيعاب=' + nass.length);
});
if (TAFSEEL) madBad.slice(0, 6).forEach(q => say('       · صف' + q.grade + ': ' + norm(q.q).slice(0, 80)));
if (madBad.length > OVERLAP_BASELINE.madkhal) bad('تداخلُ «المدخل» زائدٌ على السقف: ' + madBad.length);

/* ── ٥) التعبيرُ: البنكُ مقابلَ خطّةِ التوزيع الرسميّة ──
   ⚖️ **والخطّةُ حَكَمٌ على ما تعرضه المنصّة** (CLAUDE.md §٣-٧): فإن
   قرَّرت للصفِّ فنًّا فلا بدَّ له من أسئلة، وإن لم تُقرِّرْه فأسئلتُه
   تُعرَض على صفٍّ لم يدرسْه. وبانَ بالجرد أنّ **الثاني عشرَ يُسأل في
   القصّةِ وليست في خطّته، ولا يُسأل في الخطبةِ وهي ستُّ حصصٍ فيها**. */
(function () {
  load('alsad/data/school-plan.js');
  load('alsad/data/school-ta3beer.js');
  const P = window.FRSAN_SCHOOL_PLAN, T = window.FRSAN_SCHOOL_TA3BEER;
  if (!P || !T || !P.rowsOf) { say('\n⑤ خطّةُ التعبير: السجلُّ غيرُ محمَّل'); return; }
  const MAP = { 'القصة': 'qissa', 'القصة القصيرة': 'qissa', 'المقال': 'maqal', 'التلخيص': 'talkhees', 'الخطبة': 'khutba' };
  /* ⏳ **معلومٌ ينتظر بناءَ المحتوى** (٢٠٢٦-٠٩-٠٩): بناءُ أسئلةِ الخطبةِ
     وطرحُ أسئلةِ القصّةِ من الثاني عشرَ **يحتاج قراءةَ صفحاتِ كتابِه**
     (القاعدة ٢)، ومكتبةُ الوزارة لا تُبلَغ من بيئةِ العمل. فيُعلَن ولا
     يُسقِط الحارس، ويُحذَف من ههنا يومَ يُبنى. */
  const MA3LUM = [
    { g: 12, fann: 'khutba' },   /* ٦ حصصٍ في الخطّةِ بلا سؤال */
    { g: 12, fann: 'qissa' },    /* ١٥ سؤالًا وليست في خطّةِ الثاني عشر */
  ];
  say('\n⑤ فنونُ التعبير: خطّةُ الصفِّ مقابلَ بنكِه');
  [10, 11, 12].forEach(g => {
    const plan = {};
    (P.rowsOf(g, 'ta3beer', 's1') || []).forEach(r => {
      const f = MAP[r.row.d]; if (f) plan[f] = (plan[f] || 0) + (+r.row.h || 0);
    });
    const bank = {};
    THANAWI.filter(q => q.grade === g && /school-ta3bir/.test(q.topic || ''))
      .forEach(q => { const f = q.topic.replace('school-ta3bir-', ''); bank[f] = (bank[f] || 0) + 1; });
    /* ⚠️ **الفنُّ غيرُ النصِّ من جنسِه**: لصفِّ الثاني عشرَ ثمانيةُ أسئلةٍ
       على **نصِّ خطبةٍ** (كلمةُ الأميرِ الراحل) موسومةٌ `school-fahm-nass`
       — وهي فهمُ نصٍّ لا فنُّ الخطبة (بناؤها وأقسامُها وكيف تُنشَأ).
       فكان التقريرُ يقول «لا سؤالَ في البنك» فيُوهِمُ أنّ تلك الثمانيةَ
       ضاعت — وقد ضاعت مرّةً فعلًا بمزامنةِ الشيت (§٥-أ)، فالوهمُ
       قريب. فيُذكَرُ ما في بنكِ الفهمِ من جنسِه تمييزًا (٢٠٢٦-٠٩-١٠). */
    const GENRE = { khutba: /khutba/, qissa: /qissa|qisa/, maqal: /maqal/, talkhees: /talkhees|talkhis/ };
    const nassOf = k => (GENRE[k] ? THANAWI.filter(q => q.grade === g && /fahm-nass/.test(q.topic || '') && GENRE[k].test(q.id || '')).length : 0);
    const keys = [...new Set(Object.keys(plan).concat(Object.keys(bank)))];
    keys.forEach(k => {
      const h = plan[k] || 0, n = bank[k] || 0;
      const known = MA3LUM.some(x => x.g === g && x.fann === k);
      const nass = nassOf(k);
      const tamyiz = nass ? ' (وفي بنكِ **الفهم** ' + nass + ' سؤالًا على نصٍّ من جنسِه — وهو غيرُ الفنّ)' : '';
      const wasf = h && !n ? h + ' حصصٍ في الخطّةِ و**لا سؤالَ في بنكِ الفنّ**' + tamyiz
                 : !h && n ? n + ' سؤالًا في البنكِ و**ليس في خطّةِ الصفّ**' : '';
      if (!wasf) say('   ▸ صف' + g + ' · ' + k + ': خطّة ' + h + ' حصّة · بنك ' + n + ' سؤالًا' + tamyiz);
      else if (known) say('   ⏳ صف' + g + ' · «' + k + '»: ' + wasf + ' — **معلومٌ ينتظر بناءَ المحتوى**');
      else bad('صف' + g + ' · «' + k + '»: ' + wasf);
    });
  });
})();

/* ── ٤) المصادرُ: مصدرُ مجالٍ لا يُعرَض في مجالٍ آخر ── */
const C = window.FRSAN_CURRICULUM;
say('\n④ مصادرُ المجالات — ما يراه من اختار كلَّ مجال:');
if (!C.sharhForMajal) bad('`sharhForMajal` مفقودة — فشاشةُ الملخّصات تعرض كلَّ مصادرِ الصفّ');
else [10, 11, 12].forEach(g => {
  (C.TANAWULAT || C.MAJALAT_THANAWI).forEach(m => {
    const r = C.sharhForMajal(g, m.id);
    if (m.id === 'majal-taqweem' || m.id === 'majal-kul') return;
    const strayed = r.khassa.filter(x => x.majal && x.majal !== m.id.replace(/^majal-/, ''));
    if (strayed.length) bad('صف' + g + ' · ' + m.name + ': مصدرٌ من مجالٍ آخرَ معروضٌ كأنّه منه');
  });
  const kul = C.sharhForMajal(g, 'majal-taqweem');
  say('   ▸ صف' + g + ': «التقويم الخارجي» = ' + kul.khassa.length + ' مصدرًا · ' + kul.amma.length + ' مرجعًا عامًّا');
});

say('\n' + (fails ? '✗ حارسُ التداخل: ' + fails + ' إخفاقًا' : '✓ حارسُ التداخل: لا تداخلَ زائدًا على السقف'));
process.exit(fails ? 1 : 0);
