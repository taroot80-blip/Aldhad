#!/usr/bin/env node
/* ============================================================
   حارسُ المرآة (شغّله: node tools/test-memory.js)
   ============================================================
   العلّةُ (المراجعة الشاملة ٢٠٢٦-٠٩): `MEMORY.md` بلغ ٣٥٠٦ أسطر وهو
   **يُقرأ في كلِّ جلسة** — فكلُّ سطرٍ كلفةٌ تتكرّر، وكلَّما طال زاد
   احتمالُ أن ينجرف عن الواقع. فقُسِّم: يبقى فيه ما يُقرأ دائمًا،
   ويخرج إلى `memory/` سجلُّ بناءِ بابٍ بعينه.

   وهذا الحارسُ يمنع أن يعود فيطول، ويمنع أن يُخرَج مقطعٌ فيُنسى:
     ١) `MEMORY.md` دون السقف، وكلُّ ملفٍّ في `memory/` دونه.
     ٢) كلُّ ملفٍّ في `memory/` مُحال إليه من `MEMORY.md` — فلا يضيع.
     ٣) وكلُّ إحالةٍ في `MEMORY.md` إلى `memory/` لها ملفُّها.
     ٤) و`memory/README.md` يذكر كلَّ ملفٍّ بجانبه.

   ⚠️ حارسُ بنيةٍ لا حارسُ صدق: يعرف أنّ المقطعَ موجودٌ مُحالٌ إليه،
   ولا يعرف أنّ ما فيه يطابق الواقع — وذاك مراجعةُ المالك.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const MAX_MEMORY = 2600;   // سقفُ الأصل — إن جاوزه فأخرِجْ منه بابًا
const MAX_PART = 1400;     // سقفُ الجزء

let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } }
function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function lines(f) { return read(f).split('\n').length; }

const mem = read('MEMORY.md');
const nMem = mem.split('\n').length;
ok(nMem <= MAX_MEMORY,
   'MEMORY.md ' + nMem + ' سطرًا — جاوز السقفَ ' + MAX_MEMORY + '. أخرِجْ بابًا إلى memory/ (راجع memory/README.md)');

const dir = path.join(ROOT, 'memory');
ok(fs.existsSync(dir), 'مجلَّدُ memory/ مفقود');
if (!fs.existsSync(dir)) { console.log('✗ حارسُ المرآة'); process.exit(1); }

const parts = fs.readdirSync(dir).filter(function (f) { return /\.md$/.test(f) && f !== 'README.md'; });
ok(parts.length > 0, 'لا جزءَ في memory/ — أهو تقسيمٌ نُقض؟');

const idx = read('memory/README.md');
parts.forEach(function (f) {
  const rel = 'memory/' + f;
  const n = lines(rel);
  ok(n <= MAX_PART, rel + ' ' + n + ' سطرًا — جاوز سقفَ الجزء ' + MAX_PART);
  ok(mem.indexOf(rel) !== -1, rel + ' لا يُحال إليه من MEMORY.md — يضيع على من قرأ الأصلَ وحدَه');
  ok(idx.indexOf(f) !== -1, rel + ' غيرُ مذكورٍ في memory/README.md');
  /* وكلُّ جزءٍ يذكر أنّه مرآةٌ تُحدَّث — لئلّا يُعامَل أرشيفًا */
  ok(/مرآةُ الواقع/.test(read(rel)), rel + ' لا ينصّ على أنّه مرآةُ الواقع فيُعامَل أرشيفًا');
});

/* وكلُّ إحالةٍ في الأصل إلى memory/ لها ملفُّها */
const refs = mem.match(/memory\/[A-Za-z0-9._-]+\.md/g) || [];
refs.filter(function (r, i) { return refs.indexOf(r) === i; }).forEach(function (r) {
  ok(fs.existsSync(path.join(ROOT, r)), 'MEMORY.md يحيل إلى ملفٍّ مفقود: ' + r);
});

console.log((fail ? '✗ ' : '✓ ') + 'حارسُ المرآة: ' + pass + ' نجح، ' + fail + ' أخفق  ' +
            '(MEMORY.md ' + nMem + ' سطرًا · ' + parts.length + ' جزءًا)');
process.exit(fail ? 1 : 0);
