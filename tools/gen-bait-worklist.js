#!/usr/bin/env node
/* ============================================================
   قائمةُ عملِ طُعم الطول (شغّله: node tools/gen-bait-worklist.js [بنك])
   ============================================================
   `check-bank-bait.js` يقول **كم** بنكًا تجاوز الحدّ، وهذا يقول **أيَّ
   سؤالٍ** بعينه وبكم حرفًا — فيعمل المصحِّحُ على بيانٍ لا على تخمين.

   ويُخرِج لكلِّ سؤالٍ: نصَّه، وجوابَه، ومموِّهاتِه بأطوالها، والفرقَ
   بين الجواب وأطولِ مموِّه. ويُرتَّب بالفرق تصاعديًّا — فالأقربُ فرقًا
   أهونُ إصلاحًا (قيدٌ صغيرٌ يكفي).

   ⚖️ **والعلاجُ إطالةُ المموِّه معنًى لا حشوًا** (CLAUDE.md §٤-٣):
   يُكمَّل بقيدٍ أو نظيرٍ أو تتمّةِ تعليل، أو يُستبدَل بمموِّهٍ أقربَ
   إغراءً وأطولَ لفظًا — فيستوي الوزنُ ويبقى الخطأُ بيّنًا. ⚠️ ولا
   يُطال حتى يصير الجوابُ **أقصرَ** الخيارات، فتُستبدَل عِلّةٌ بعلّة
   (الدرسُ المقيَّد في MEMORY §١٠٫٩): المقياسُ أن يبقى مموِّهٌ أقصرَ
   من الجواب وآخرُ أطولَ منه.

   الناتج: content/bait-worklist-<البنك>.json — يُقرأ ويُصاغ منه
   corrections-*.json ثمّ يُطبَّق بـ tools/apply-corrections.js.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const WANT = process.argv[2] || 'madrasa-thanawi';

const ctx = { window: {} };
ctx.window.window = ctx.window;
vm.createContext(ctx);
['data/topics.js', 'data/school-topics.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
});
/* البنكُ المطلوبُ وحدَه — وأرضُ المدرسة تُحمَّل كلُّها لأنّ ملفَّيها
   يتراكمان على مفتاحٍ واحد، ثمّ يُميَّز الثانويُّ بالصفّ. */
const FILES = { 'madrasa-thanawi': ['banks/alsad.js', 'banks/alsad-thanawi.js'] };
(FILES[WANT] || ['banks/' + WANT + '.js']).forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
});

const B = ctx.window.FRSAN_BANK || {};
let rows = [];
Object.keys(B).forEach(function (land) { rows = rows.concat(B[land] || []); });
if (WANT === 'madrasa-thanawi') rows = rows.filter(function (q) { return q.grade >= 10; });

function plain(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').trim(); }
function L(s) { return plain(s).length; }

const out = [];
rows.forEach(function (q) {
  const a = plain(q.a), opts = (q.opts || []).map(plain);
  if (!opts.length) return;
  const lens = opts.map(L), mx = Math.max.apply(null, lens);
  if (L(a) <= mx) return;                       // ليس فيه طُعم
  const iLongest = lens.indexOf(mx);
  out.push({
    id: q.id, topic: q.topic, grade: q.grade, difficulty: q.difficulty,
    فرق: L(a) - mx,
    السؤال: plain(q.q),
    الجواب: a, طول_الجواب: L(a),
    المموهات: opts.map(function (o, i) { return { ن: i + 1, نص: o, طول: lens[i], أطولها: i === iLongest }; }),
    اقتراح: 'أطِلْ مموِّهًا واحدًا (الأقربَ طولًا) بأكثرَ من ' + (L(a) - mx) + ' حرفًا — قيدًا أو نظيرًا أو تتمّةَ تعليل، أو استبدلْه بمموِّهٍ أقربَ إغراءً وأطولَ لفظًا.',
  });
});
out.sort(function (x, y) { return x.فرق - y.فرق; });

const dest = path.join(ROOT, 'content', 'bait-worklist-' + WANT + '.json');
fs.writeFileSync(dest, JSON.stringify({
  _شرح: 'أسئلةٌ جوابُها أطولُ خياراتها في بنك «' + WANT + '» — مولَّدةٌ من tools/gen-bait-worklist.js. تُصاغ منها corrections-*.json ثمّ يُطبَّق بـ apply-corrections.js. ولا تُحرَّر البنوكُ يدًا.',
  _تاريخ: new Date().toISOString().slice(0, 10),
  البنك: WANT, المجموع: rows.length, المطعوم: out.length,
  النسبة: (100 * out.length / rows.length).toFixed(1) + '٪',
  الأسئلة: out,
}, null, 1), 'utf8');

console.log('\n🎣 قائمةُ عمل طُعم الطول — ' + WANT);
console.log('   ' + out.length + ' من ' + rows.length + ' = ' + (100 * out.length / rows.length).toFixed(0) + '٪');
const b = { '≤٣': 0, '٤–٨': 0, '٩–٢٠': 0, '>٢٠': 0 };
out.forEach(function (x) { b[x.فرق <= 3 ? '≤٣' : x.فرق <= 8 ? '٤–٨' : x.فرق <= 20 ? '٩–٢٠' : '>٢٠']++; });
console.log('   الفروقُ بالحروف: ' + Object.keys(b).map(function (k) { return k + '=' + b[k]; }).join(' · '));
console.log('   ← ' + path.relative(ROOT, dest) + '\n');
