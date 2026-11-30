#!/usr/bin/env node
/* ============================================================
   تغطيةُ مقرَّرِ الفصلِ الثاني — سقّاطةٌ تمنعُ اتّساعَ الفجوة
   ============================================================
   العلّة: خطّةُ الفصلِ الثاني وكتبُه **لم تُنشَرْ بعد**، ومقرَّرُه
   مستخرَجٌ من متونِ النماذجِ التجريبيّة (`MUQARRAR_F2`). وبنكُ الأسئلةِ
   مبنيٌّ على كتبِ الفصلِ الأوّلِ وحدَها — فأكثرُ موضوعاتِ الثاني بلا
   أسئلة. **وهذا يُقالُ ولا يُسكَتُ عنه.**

   وهذه الأداةُ تعدُّ الفجوةَ وتقارنُها بخطِّ الأساسِ المحفوظِ في
   `tools/school-coverage-baseline.json`:
     ▸ إن نقصت الفجوةُ (أي غُطِّيَ موضوعٌ) حُدِّثَ خطُّ الأساسِ تلقائيًّا.
     ▸ وإن زادت أخفقتِ الأداةُ — فلا يُحذَفُ ميدانٌ ولا يُضاف موضوعٌ بلا
       أسئلةٍ من غيرِ أن يُرى.

   ⚖️ **ولا تُخترَعُ التغطية**: `topics` في `MUQARRAR_F2` يجب أن تكون
   ميادينَ موجودةً في `data/school-topics.js` وفيها أسئلةٌ فعلًا في
   `data/counts.js` — وإلّا فهي تغطيةٌ على الورقِ لا في البنك.

   الاستعمال: node tools/check-school-coverage.js [--seed]
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BASE = path.join(__dirname, 'school-coverage-baseline.json');
const SEED = process.argv.includes('--seed');

const win = {};
['data/topics.js', 'data/school-topics.js', 'data/counts.js',
 'alsad/data/school-registry.js', 'alsad/data/school-exams.js'].forEach(function (f) {
  new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(win);
});
const EXM = win.FRSAN_SCHOOL_EXAMS, C = win.FRSAN_COUNTS, F = win.FRSAN;
if (!EXM || !C || !F) { console.error('✖ تعذّر تحميلُ السجلّات'); process.exit(1); }

const KNOWN = {};
(F.topics || []).forEach(function (t) { KNOWN[t.id] = 1; });

let bad = false;
const now = {};
console.log('\n📚 تغطيةُ مقرَّرِ الفصلِ الثاني (مستخرَجٌ من النماذج):\n');

[10, 11, 12].forEach(function (g) {
  const M = EXM.MUQARRAR_F2[g];
  if (!M) return;
  const rows = (M.balagha || []).concat(M.nahw || []);
  const gaps = [];
  rows.forEach(function (x) {
    (x.topics || []).forEach(function (t) {
      if (!KNOWN[t]) { console.error('  ✖ ميدانٌ لا وجودَ له: ' + t + ' (' + x.name + ')'); bad = true; }
      else if (!C[t]) { console.error('  ✖ ميدانٌ بلا أسئلة: ' + t + ' (' + x.name + ')'); bad = true; }
    });
    const n = (x.topics || []).reduce(function (a, t) { return a + (C[t] || 0); }, 0);
    if (!n) gaps.push(x.name);
  });
  now[g] = gaps.length;
  console.log('  الصفّ ' + g + ': ' + (rows.length - gaps.length) + '/' + rows.length +
              ' مغطّى، والفجوةُ ' + gaps.length);
  gaps.forEach(function (n) { console.log('     ⚠️ ' + n); });
});

let base = null;
try { base = JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { base = null; }

if (SEED || !base) {
  fs.writeFileSync(BASE, JSON.stringify({ gaps: now, at: new Date().toISOString().slice(0, 10) }, null, 2) + '\n');
  console.log('\n📝 كُتِبَ خطُّ الأساس.');
  process.exit(bad ? 1 : 0);
}

let worse = false, better = false;
[10, 11, 12].forEach(function (g) {
  const b = (base.gaps || {})[g];
  if (b == null) return;
  if (now[g] > b) { console.error('\n✖ اتّسعت فجوةُ الصفِّ ' + g + ': ' + now[g] + ' بعد أن كانت ' + b); worse = true; }
  else if (now[g] < b) better = true;
});
if (better && !worse) {
  fs.writeFileSync(BASE, JSON.stringify({ gaps: now, at: new Date().toISOString().slice(0, 10) }, null, 2) + '\n');
  console.log('\n↓ ضاقتِ الفجوة — حُدِّثَ خطُّ الأساس.');
}
if (!bad && !worse) console.log('\n✅ الفجوةُ لم تتّسع.');
process.exit(bad || worse ? 1 : 0);
