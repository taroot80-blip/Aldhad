#!/usr/bin/env node
/* ============================================================
   حارسُ العزوِ الوزاريّ — كم من البنكِ من الوزارة؟
   ============================================================
   أمرُ المالك (CLAUDE.md §٣-٦-ب، ٢٠٢٦-٠٩-٠٩): «كلُّ أسئلة المنصّة يجب
   أن تكون من بنوك أسئلة الوزارة — اختباراتٌ قديمة، تدريباتُ الكتب،
   أيُّ سؤالٍ في موقع الوزارة».

   ⚖️ **والتنفيذُ تدرُّجٌ لا انقلاب**: البنكُ سبعةُ آلافٍ ومئةٌ وثلاثةٌ
   وستّون سؤالًا، أكثرُها مؤلَّفٌ من عندنا قبل هذا الأمر. فلا يُطرَح
   جملةً — بل يُوسَم كلُّ سؤالٍ بمصدرِه (عمودُ «المصدر» في
   `content/*.xlsx` ← حقلُ `src` في البنك)، فيُعرَف الوزاريُّ من غيره،
   **وتُقاس النسبةُ فتتقدّم ولا تتراجع**.

   ⛔ **والسقفُ ينزل ولا يصعد**: `BASELINE` أدناه أدنى مقبولٍ اليوم؛
   فمن أضاف سؤالًا بلا عزوٍ خفَّض النسبةَ فرُدَّ عليه، ومن عزا رفعها
   **فليُحدِّثِ الرقمَ في الدفعةِ نفسِها** — وإلّا فالحارسُ يذكّره.

   التشغيل: node tools/check-moe-sources.js  [--tafseel]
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
fs.readdirSync(path.join(ROOT, 'banks')).forEach(f => load('banks/' + f));

const BANK = window.FRSAN_BANK || {};
let all = [];
Object.keys(BANK).forEach(k => { if (Array.isArray(BANK[k])) all = all.concat(BANK[k]); });

/* أسئلةُ المدرسة وحدَها هي موضوعُ الأمر — فموادُّ الوزارةِ هي المدرسيّة.
   وبنوكُ العلومِ (النحو · المنطق · الأصول) مصادرُها كتبُها المعتبَرةُ
   لا الوزارة، فلا يشملها الأمرُ ولا تُحسَب في النسبة. */
const school = all.filter(q => q.grade >= 1);
const withSrc = school.filter(q => q.src && String(q.src).trim());
/* 📜 **ونوعُ العزوِ لا وجودُه** (أمرُ المالك ٢٠٢٦-٠٩-١٨: «لا أريد شيئًا مولَّدًا
   بالذكاءِ دون مصدرٍ تابعٍ للوزارة»): كان الحارسُ يشهد بمئةٍ في المئة لأنّ
   كلَّ سؤالٍ له `src` — وأكثرُها **مرجعٌ لموضوعِه** لا سؤالٌ وزاريٌّ بعينِه.
   فالمصنِّفُ واحدٌ للحارسِ واللوحة: `assets/src-kind.js`. */
const K = require(path.join(ROOT, 'assets/src-kind.js'));
const byKind = { exam: [], tadrib: [], marja3: [], none: [] };
school.forEach(q => byKind[K.kind(q.src)].push(q));
const moe = byKind.exam.length + byKind.tadrib.length;

/* ══ أدنى مقبولٍ اليوم (٢٠٢٦-٠٩-٠٩) — يُرفَع مع كلِّ دفعةِ عزو ══ */
const BASELINE = { count: 2567, total: 2567 };
/* ══ وأدنى مقبولٍ من الوزاريِّ بعينِه (قِيسَ ٢٠٢٦-٠٩-١٨) — ينزل ولا يصعد ══ */
const BASELINE_MOE = { exam: 644, tadrib: 69 };

let fails = 0;
function bad(x) { fails++; console.log('  ✗ ' + x); }
function say(x) { console.log(x); }

const pct = school.length ? (100 * withSrc.length / school.length) : 0;
say('\n▶ العزوُ الوزاريُّ في أسئلة المدرسة');
say('   معزوٌّ: ' + withSrc.length + ' من ' + school.length + ' — ' + pct.toFixed(1) + '%' +
    '   (السقفُ الأدنى: ' + BASELINE.count + ')');
say('\n▶ نوعُ العزو — الوزاريُّ بعينِه أم صياغتُنا بمرجع؟');
say('   📜 سؤالُ اختبارٍ/بنكٍ وزاريّ : ' + String(byKind.exam.length).padStart(5));
say('   📜 تدريبُ كتابٍ / ورقةُ عمل  : ' + String(byKind.tadrib.length).padStart(5));
say('   ✎ صياغةُ المنصّةِ بمرجعٍ     : ' + String(byKind.marja3.length).padStart(5));
say('   ✎ صياغةُ المنصّةِ بلا مرجع   : ' + String(byKind.none.length).padStart(5));
say('   ⚖️ الوزاريُّ بعينِه: ' + moe + ' من ' + school.length + ' — ' + (school.length ? (100 * moe / school.length).toFixed(1) : '0.0') + '%' +
    '   (السقفُ الأدنى: ' + (BASELINE_MOE.exam + BASELINE_MOE.tadrib) + ')');
{
  const g = {};
  school.forEach(q => { const k = q.grade; g[k] = g[k] || { n: 0, m: 0 }; g[k].n++; if (K.ministry(q)) g[k].m++; });
  say('   بالصفوف: ' + Object.keys(g).map(Number).sort((a, b) => a - b).map(k => 'ص' + k + ' ' + g[k].m + '/' + g[k].n).join(' · '));
}

/* ── بالصفوف ── */
say('\n▶ بالصفوف');
const byGrade = {};
school.forEach(q => {
  const g = q.grade;
  byGrade[g] = byGrade[g] || { n: 0, src: 0 };
  byGrade[g].n++;
  if (q.src) byGrade[g].src++;
});
Object.keys(byGrade).map(Number).sort((a, b) => a - b).forEach(g => {
  const r = byGrade[g];
  say('   صف' + String(g).padEnd(3) + ' ' + String(r.src).padStart(4) + ' من ' + String(r.n).padStart(5) +
      '   ' + (r.n ? (100 * r.src / r.n).toFixed(1) : '0.0') + '%');
});

/* ── مصادرُ العزو: أين الوزاريُّ الموجود؟ ── */
say('\n▶ المصادرُ المعزوُّ إليها');
const bySrc = {};
withSrc.forEach(q => { const k = String(q.src).replace(/\(.*\)/, '').trim(); bySrc[k] = (bySrc[k] || 0) + 1; });
Object.keys(bySrc).sort((a, b) => bySrc[b] - bySrc[a]).forEach(k => say('   ' + String(bySrc[k]).padStart(4) + ' — ' + k));
if (TAFSEEL) {
  say('\n▶ تفصيلُ المعزوّ');
  withSrc.forEach(q => say('   ' + q.id.padEnd(18) + ' ' + q.src));
}

/* ── الحكم ── */
if (withSrc.length < BASELINE.count) {
  bad('العزوُ تراجَع: ' + withSrc.length + ' وكان ' + BASELINE.count + ' — سؤالٌ معزوٌّ فُقِدَ عزوُه أو حُذف');
}
if (withSrc.length > BASELINE.count) {
  say('\n⬆️  ارتفع العزوُ إلى ' + withSrc.length + ' (كان ' + BASELINE.count + ')' +
      ' — **حدِّثْ `BASELINE.count` في هذا الملفّ في الدفعةِ نفسِها**.');
}

if (byKind.exam.length < BASELINE_MOE.exam || byKind.tadrib.length < BASELINE_MOE.tadrib) {
  bad('الوزاريُّ بعينِه تراجَع: اختبارٌ ' + byKind.exam.length + ' (كان ' + BASELINE_MOE.exam + ') · تدريبٌ ' +
      byKind.tadrib.length + ' (كان ' + BASELINE_MOE.tadrib + ') — سؤالٌ وزاريٌّ حُذِف أو بُدِّل عزوُه');
}
if (byKind.exam.length > BASELINE_MOE.exam || byKind.tadrib.length > BASELINE_MOE.tadrib) {
  say('\n⬆️  ارتفع الوزاريُّ بعينِه (اختبارٌ ' + byKind.exam.length + ' · تدريبٌ ' + byKind.tadrib.length + ')' +
      ' — **حدِّثْ `BASELINE_MOE` في هذا الملفّ في الدفعةِ نفسِها**.');
}

/* ── وسلامةُ ما عُزِيَ: لا عزوَ بلا موضعٍ يُرجَع إليه ── */
withSrc.forEach(q => {
  const s = String(q.src);
  if (!/ص ?[٠-٩\d]/.test(s) && !/نموذج/.test(s)) {
    bad('عزوٌ بلا موضعٍ يُرجَع إليه (لا صفحةَ ولا نموذج): ' + q.id + ' — «' + s + '»');
  }
});

say('\n' + (fails ? '✗ حارسُ العزو: ' + fails + ' إخفاقًا' : '✓ حارسُ العزو: لا تراجُعَ، وكلُّ عزوٍ له موضعُه'));
process.exit(fails ? 1 : 0);
