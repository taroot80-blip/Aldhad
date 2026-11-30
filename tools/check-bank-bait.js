#!/usr/bin/env node
/* ============================================================
   طُعمُ الطول — **في كلِّ بنكٍ على حدة**
   ============================================================
   لِمَ حارسٌ ثانٍ وفي `check-mcq-health.js` واحدٌ؟ لأنّ ذاك يقيس
   **البركةَ كلَّها** (ستّةَ آلاف سؤال)، فبنكٌ جديدٌ فيه تسعون سؤالًا
   نصفُها مصابٌ يُحرِّك المتوسّطَ نصفَ نقطةٍ فحسب — عيبٌ فاحشٌ يظهر
   هيّنًا، وإصلاحُه يصير مطاردةً: كلَّما عُولج بنكٌ ظهر آخرُ.

   فهذا يقيس **كلَّ بنكٍ وحدَه**، فيُوقَف الداءُ عند بابه.

   ============================================================
   المقياس
   ============================================================
   نسبةُ الأسئلة التي يكون فيها الجوابُ **أطولَ خياراته وحدَه** (أو
   أقصرَها وحدَه). والعشوائيُّ ٢٥٪، والبنوكُ السليمةُ عندنا بين ١٢٪
   و٢٨٪ ومتوسّطُها ٢٠٪. فالحدُّ **٣٥٪** — فوقه لا يكون صدفةً.

   وإذا جاوز بنكٌ الحدَّ فذلك يعني أنّ اللاعبَ يربح بالتخمين بالطرف
   ضعفَ ما يستحقّ، ولو لم يقرأِ السؤال.

   ============================================================
   والقائمُ لا يُهدَم بحارسٍ جديد
   ============================================================
   بنوكٌ سبقت الحارسَ وفيها العيب. فلها **إمهالٌ** في
   `tools/bank-bait-waiver.json`: يُقيَّد فيه البنكُ ونسبتُه يومَ
   الإمهال، ثمّ **لا يُقبَل أن تزيد**. فالقديمُ يُصلَح على مهل، والجديدُ
   لا يدخل مصابًا.

   ⛔ ولا يُزاد في الإمهال بنكٌ جديدٌ إلّا بأمر المالك — وإلّا صار
   الحارسُ زينةً.

     node tools/check-bank-bait.js            # فحصٌ
     node tools/check-bank-bait.js --أمهِلْ   # يُقيّد الحالَ إمهالًا (بيد المالك)
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BANKS = path.join(ROOT, 'banks');
const WAIVER = path.join(__dirname, 'bank-bait-waiver.json');
const LIMIT = 35;      // النسبةُ التي لا تُجاوَز
const MIN_N = 30;      // بنكٌ أصغرُ من هذا لا يُحكَم عليه — العيّنةُ لا تكفي
const SET = process.argv.includes('--أمهِلْ');

const clean = s => String(s || '')
  .replace(/<[^>]*>/g, '').replace(/[ً-ْٰ]/g, '').replace(/\s+/g, ' ').trim();

/* البنوكُ ملفّاتٌ مولَّدة، والقراءةُ منها بالتعبير النمطيّ أخفُّ من
   تحميلها كلِّها في صندوقٍ — والشكلُ ثابتٌ يكتبه مولِّدٌ واحد. */
function scan(file) {
  const t = fs.readFileSync(path.join(BANKS, file), 'utf8');
  const re = /\{ id: '([^']+)',[^\n]*?a: '([^']*)', opts: \[([^\]]*)\]/g;
  let m, n = 0, lo = 0, sh = 0;
  while ((m = re.exec(t))) {
    const opts = m[3].split("', '").map(x => x.trim().replace(/^'|'$/g, ''));
    if (!opts.length || !opts[0]) continue;
    const L = [clean(m[2]).length].concat(opts.map(x => clean(x).length));
    const mx = Math.max.apply(null, L), mn = Math.min.apply(null, L);
    n++;
    if (L[0] === mx && L.filter(v => v === mx).length === 1) lo++;
    if (L[0] === mn && L.filter(v => v === mn).length === 1) sh++;
  }
  return { n, lo: n ? 100 * lo / n : 0, sh: n ? 100 * sh / n : 0 };
}

let waiver = {};
try { waiver = JSON.parse(fs.readFileSync(WAIVER, 'utf8'))['الممهَل'] || {}; } catch (e) {}

const files = fs.readdirSync(BANKS).filter(f => f.endsWith('.js')).sort();
const bad = [], warn = [], fresh = {};

files.forEach(function (f) {
  const r = scan(f);
  if (r.n < MIN_N) return;
  const worst = Math.max(r.lo, r.sh);
  fresh[f] = +worst.toFixed(1);
  const w = waiver[f];

  if (worst <= LIMIT) return;                       // سليم
  if (w == null) { bad.push({ f, r, worst, why: 'بنكٌ يجاوز الحدَّ ولا إمهالَ له' }); return; }
  if (worst > w + 0.05) {
    bad.push({ f, r, worst, why: 'ممهَلٌ ازداد سوءًا: ' + w.toFixed(1) + '٪ ← ' + worst.toFixed(1) + '٪' });
  } else {
    warn.push({ f, r, worst, w });
  }
});

console.log('\n🎣 طُعمُ الطول في كلِّ بنكٍ (الحدُّ ' + LIMIT + '٪، والعشوائيُّ ٢٥٪):\n');
files.forEach(function (f) {
  const r = scan(f);
  if (r.n < MIN_N) return;
  const worst = Math.max(r.lo, r.sh);
  const mark = worst > LIMIT ? (waiver[f] != null ? '⏳' : '❌') : '✓';
  if (mark !== '✓' || process.argv.includes('--كلّ')) {
    console.log('   ' + mark + ' ' + f.replace(/\.js$/, '').padEnd(26) +
                ' ن=' + String(r.n).padEnd(5) +
                ' أطول=' + r.lo.toFixed(0) + '٪  أقصر=' + r.sh.toFixed(0) + '٪');
  }
});

if (SET) {
  const keep = {};
  Object.keys(fresh).forEach(function (f) { if (fresh[f] > LIMIT) keep[f] = fresh[f]; });
  fs.writeFileSync(WAIVER, JSON.stringify({
    '_شرح': 'بنوكٌ سبقت حارسَ «طُعم الطول لكلِّ بنك» وفيها العيب. القيمةُ نسبتُها يومَ الإمهال — ولا يُقبَل أن تزيد. تُصلَح على مهل ثمّ تُحذَف من ههنا.',
    '_الحدّ': LIMIT,
    'الممهَل': keep
  }, null, 2) + '\n');
  console.log('\n📝 قُيِّد الإمهالُ لـ' + Object.keys(keep).length + ' بنكًا في tools/bank-bait-waiver.json');
  process.exit(0);
}

if (warn.length) {
  console.log('\n⏳ ممهَلٌ (لا يزداد سوءًا، ويُصلَح على مهل):');
  warn.forEach(w => console.log('   • ' + w.f.replace(/\.js$/, '') + ' — ' + w.worst.toFixed(0) + '٪'));
}

if (bad.length) {
  console.error('\n✖ ' + bad.length + ' بنكًا يربح فيه التخمينُ بالطرف أكثرَ ممّا يستحقّ:\n');
  bad.forEach(function (b) {
    console.error('   ' + b.f.replace(/\.js$/, '') + ' — ' + b.why);
    console.error('      أطول=' + b.r.lo.toFixed(0) + '٪ · أقصر=' + b.r.sh.toFixed(0) + '٪ · ن=' + b.r.n);
  });
  console.error('\n   العلاجُ: أطِلْ أحدَ المموِّهات إطالةً **معنويّةً لا حشوًا** —');
  console.error('   تُكمَّل الفكرةُ التي يحمله (قيدٌ، أو نظيرٌ، أو تتمّةُ تعليل)');
  console.error('   حتّى يستويَ مع الجواب وزنًا ويبقى خطأً بيّنًا لمن فهم.\n');
  process.exit(1);
}

console.log('\n✅ لا بنكَ يجاوز الحدَّ' + (warn.length ? ' (سوى الممهَل)' : '') + '.\n');
