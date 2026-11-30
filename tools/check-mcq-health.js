#!/usr/bin/env node
/* ============================================================
   فحص سلامة الاختيار من متعدد — منصة فرسان العربية
   ============================================================
   يقيس ما لا يقيسه مولِّد البنوك: **هل يستطيع الطالب أن يربح دون أن
   يعرف؟** فالسؤال قد يكون صحيح المتن سليم الوسم، ثم يفضح جوابَه شكلُه.

   ثلاثة أدواء يرصدها:

   1) **الجواب أطول الخيارات** (طُعم الطول): إن اطّردت هذه العادة تعلّم
      الطالب النبيه أن يختار الأطول دون قراءة السؤال، فيقيس الاختبارُ
      الفطنةَ لا العربية. تُصنَّف الفجوة طبقات، والمقياس المعتمد هو
      الطبقة الأفحش (≥ ٢٥ حرفًا).
   2) **الجواب مكرّر حرفيًّا في مشتّتاته** — خياران صحيحان على الشاشة.
      والمقارنة هنا **بالشكل** لا بدونه، فبعض الأسئلة مبناها على تمييز
      الحركة عمدًا («كان الجوُّ جميلًا» / «كان الجوَّ جميلٌ»)، فإسقاط
      الشكل يجعلها خياراتٍ متطابقة وليست كذلك. وتُعدّ هذه على حدة
      بوصفها إشارةً لا خطأً: هي مقصودة، لكنها تقتضي خطًّا كبيرًا مشكولًا.
   3) **التلميح يُفشي جوابه** — واللاعب يدفع نصف النقاط ثمنًا له.

   التشغيل:
     node tools/check-mcq-health.js               # تقرير
     node tools/check-mcq-health.js --max-tell=N  # يفشل إن تجاوزت الطبقة الأفحش N

   يُقرأ من banks/*.js المولَّدة (لا من الإكسل)، فيُشغَّل بعد التوليد.
   ============================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const arg = (name) => {
  const a = process.argv.find(x => x.startsWith('--' + name + '='));
  return a ? a.slice(name.length + 3) : null;
};
const MAX_TELL = arg('max-tell') == null ? null : Number(arg('max-tell'));

const w = {};
fs.readdirSync(path.join(ROOT, 'banks')).filter(f => f.endsWith('.js')).forEach(f => {
  new Function('window', fs.readFileSync(path.join(ROOT, 'banks', f), 'utf8'))(w);
});
const all = [];
Object.entries(w.FRSAN_BANK || {}).forEach(([bank, arr]) => arr.forEach(q => all.push({ ...q, bank })));
if (!all.length) { console.error('✖ لا أسئلة — شغّل tools/xlsx-to-banks.js أولًا.'); process.exit(1); }

const clean = s => String(s || '').replace(/<[^>]*>/g, '').replace(/[ً-ْٰ]/g, '').replace(/\s+/g, ' ').trim();
// مع الشكل — للمقارنة التي يعوَّل عليها في كشف «خيارين صحيحين».
const exact = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const norm = s => clean(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[،.؟!:()«»'"]/g, '');

const tiers = { severe: [], high: [], mild: [], none: 0 };
const twoCorrect = [], leakyHints = [], tashkeelOnly = [];
const gaps = [];   // فجوةُ كل سؤال — تغذّي سقّاطةَ الطُّعم أدناه

all.forEach(q => {
  const opts = q.opts || [];
  const gap = clean(q.a).length - Math.max(0, ...opts.map(o => clean(o).length));
  if (opts.length) gaps.push(gap);
  if (gap >= 25) tiers.severe.push({ q, gap });
  else if (gap >= 15) tiers.high.push({ q, gap });
  else if (gap >= 8) tiers.mild.push({ q, gap });
  else tiers.none++;

  if (opts.map(exact).includes(exact(q.a))) twoCorrect.push(q);
  else if (opts.map(clean).includes(clean(q.a))) tashkeelOnly.push(q);

  const h = norm(q.hint), a = norm(q.a);
  if (h && a && a.length > 3 && h.includes(a)) leakyHints.push(q);
});

const pct = n => (100 * n / all.length).toFixed(1) + '٪';
console.log(`إجمالي الأسئلة: ${all.length}\n`);
console.log('١) طُعم الطول — الجواب أطول من أطول مشتّت بـ:');
console.log(`   ≥ ٢٥ حرفًا (أفحش): ${tiers.severe.length} (${pct(tiers.severe.length)})`);
console.log(`   ١٥–٢٤ حرفًا      : ${tiers.high.length} (${pct(tiers.high.length)})`);
console.log(`   ٨–١٤ حرفًا       : ${tiers.mild.length} (${pct(tiers.mild.length)})`);
console.log(`   أقلّ أو لا فجوة   : ${tiers.none} (${pct(tiers.none)})`);

const byBank = {};
tiers.severe.forEach(t => { byBank[t.q.bank] = (byBank[t.q.bank] || 0) + 1; });
if (tiers.severe.length) {
  console.log('\n   الطبقة الأفحش حسب البنك:');
  Object.entries(byBank).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`     ${k}: ${n}`));
  console.log('\n   أفحش خمسة:');
  tiers.severe.sort((a, b) => b.gap - a.gap).slice(0, 5)
    .forEach(t => console.log(`     +${t.gap} [${t.q.bank}/${t.q.id}] ${clean(t.q.q).slice(0, 60)}`));
}

console.log(`\n٢) الجواب مكرّر حرفيًّا في مشتّتاته (بالشكل): ${twoCorrect.length}`);
twoCorrect.slice(0, 5).forEach(q => console.log(`     [${q.bank}/${q.id}] ${clean(q.q).slice(0, 60)}`));
console.log(`   ومنها ما لا يفترق إلا بالحركة (مقصودٌ، لكنه يقتضي خطًّا مشكولًا واضحًا): ${tashkeelOnly.length}`);

console.log(`\n٣) تلميحات تُفشي جوابها: ${leakyHints.length}`);
leakyHints.slice(0, 5).forEach(q => console.log(`     [${q.bank}/${q.id}] «${clean(q.hint).slice(0, 50)}»`));

/* ============================================================
   سقّاطةُ الطُّعم (ratchet): «اختر الأطول» كانت تربح ٣٤٪ والعشوائيُّ
   ٢٥٪ — فبلاغُ المالك كان صحيحًا. ثم عُولجت حتى نزلت **دون** العشوائيّ،
   فنشأ ميلٌ مضادّ: «اختر الأقصر» تربح أكثرَ من حقّها.

   فالحارسُ لا يقيس العدد الخام (وإلا عدَّ التصحيحَ نحو ٢٥٪ ارتدادًا)،
   بل يقيس **بُعد كل استراتيجيةٍ عن العشوائيّ**: مجموعُ |الأطول−٢٥| و
   |الأقصر−٢٥|. فكلُّ خطوةٍ تُقرّب الطرفين من ٢٥٪ مقبولة، وكلُّ خطوةٍ
   تُبعِدهما مرفوضة. ومعه حارسٌ ثانٍ على الفجوات الفاحشة (≥٨ حرفًا) فلا
   يمرّ تحسّنٌ في المجمل يُخفي تراجعًا في التفصيل.
   الخطُّ محفوظ في tools/tell-baseline.json ويُحدَّث تلقائيًّا عند التحسّن.
   ============================================================ */
const BASE_PATH = path.join(__dirname, 'tell-baseline.json');
const gap8 = gaps.filter(g => g >= 8).length;

/* نسبةُ ربح استراتيجيةٍ تختار الطرف (الأطول/الأقصر)، مع قسمة التعادل
   على عدد المتساوين — فسؤالٌ خياراته متساويةُ الطول لا يُحسب فوزًا. */
/* القياسُ على غير المدرسة وحدها: الميدانُ المدرسيّ مؤجَّلٌ بقرار المالك
   ولا تسحب منه «منارة الضاد»، فخلطُه في المتوسّط يُخفي حالَ ما يُلعب
   فعلًا (أظهر ٣٫٦ نقطة بينما بركةُ المنارة عند ١١). */
const SCHOOL = new Set();
try {
  const wd = {};
  ['data/topics.js', 'data/school-topics.js'].forEach(f =>
    new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(wd));
  const FR = wd.FRSAN;
  all.forEach(q => { const t = FR.topicById(q.topic); if (t && (t.sci || t.land) === 'madrasa') SCHOOL.add(q.id); });
} catch (e) { console.error('تنبيه: تعذّر استثناء الميدان المدرسي — ' + e.message); }
let winLong = 0, winShort = 0, nQ = 0;
all.forEach(q => {
  const opts = q.opts || [];
  if (!opts.length || !q.a) return;
  if (SCHOOL.has(q.id)) return;
  const L = [clean(q.a).length].concat(opts.map(o => clean(o).length));
  const mx = Math.max(...L), mn = Math.min(...L);
  const li = L.filter(v => v === mx).length, si = L.filter(v => v === mn).length;
  nQ++;
  if (L[0] === mx) winLong += 1 / li;
  if (L[0] === mn) winShort += 1 / si;
});
const pLong = 100 * winLong / nQ, pShort = 100 * winShort / nQ;
const bias = Math.abs(pLong - 25) + Math.abs(pShort - 25);

let base = null;
try { base = JSON.parse(fs.readFileSync(BASE_PATH, 'utf8')); } catch (e) { base = null; }

console.log(`\n٤) طُعمُ الطول في بركة المنارة (غير المدرسة، ${nQ} سؤالًا) — ربحُ من يخمّن بالطرف (العشوائيّ ٢٥٪):`);
console.log(`   «اختر الأطول»: ${pLong.toFixed(1)}٪   |   «اختر الأقصر»: ${pShort.toFixed(1)}٪`);
console.log(`   مجموعُ البُعد عن العشوائيّ: ${bias.toFixed(1)} نقطة (وفجوة ≥٨: ${gap8})`);
if (base && base.bias != null) console.log(`   خطّ الأساس: ${base.bias.toFixed(1)} نقطة (وفجوة ≥٨: ${base.gap8})`);

let bad = false;
if (base && base.bias != null && (bias > base.bias + 0.05 || gap8 > base.gap8)) {
  console.error(`\n✖ ارتدّ طُعم الطول: ${bias.toFixed(1)}/${gap8} بعد أن كان ${base.bias.toFixed(1)}/${base.gap8}.`);
  bad = true;
} else if (!base || base.bias == null || bias < base.bias || gap8 < base.gap8) {
  fs.writeFileSync(BASE_PATH, JSON.stringify({ bias: +bias.toFixed(2), gap8, pLong: +pLong.toFixed(2), pShort: +pShort.toFixed(2), total: nQ }, null, 2) + '\n');
  if (base) console.log('   ↓ تحسَّن — حُدِّث خطّ الأساس.');
}

if (twoCorrect.length) { console.error(`\n✖ ${twoCorrect.length} سؤالًا فيه خياران صحيحان — يجب إصلاحها.`); bad = true; }
if (MAX_TELL != null && tiers.severe.length > MAX_TELL) {
  console.error(`\n✖ الطبقة الأفحش ${tiers.severe.length} تجاوزت الحدّ المسموح ${MAX_TELL}.`);
  bad = true;
}
if (!bad) console.log('\n✅ لا عائق.');
process.exit(bad ? 1 : 0);
