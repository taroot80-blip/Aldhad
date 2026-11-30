#!/usr/bin/env node
/* ============================================================
   تعريب الأرقام في مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   المشروعُ كلُّه يعرض أرقامَه هنديّةً (assets/arabic-num.js يفعل ذلك
   في الواجهات، وteacher.html وplay.html صفرُ أرقامٍ لاتينية فيهما).
   لكن نصوصَ الأسئلة نفسها بقي فيها ٩٤ موضعًا بالأرقام اللاتينية:
   أرقامُ الآيات «(البقرة: 234)»، ونطاقاتُ الأعداد «3-10» و«11-99»،
   وتعداداتٌ «1- ... 2- ...»، وأعدادٌ مثل «28 حرفًا».

   فيقرأ الطالبُ في السطر الواحد رقمًا هنديًّا من الواجهة ولاتينيًّا من
   السؤال — وهذا في منصّةٍ تعلّم العربية تناقضٌ ظاهر.

   الأمانُ: التحويل يجري في أعمدة النصّ وحدها
   (السؤال/الجواب/الخيارات/الشرح/التلميح)، ولا يقترب من الأعمدة
   البنيوية (المعرف/الميدان/الصف/الصعوبة) — فمعرّفاتُ الأسئلة لاتينيةٌ
   بطبيعتها، والصعوبةُ رقمٌ يُقرأ برمجيًّا (١٠٠-٦٠٠).
   ويُستثنى ما داخل وسوم HTML (تُحقِّق: لا رقم في وسمٍ اليوم، والحارس
   يبقى لما يأتي).

   التشغيل:
     node tools/fix-latin-digits.js            # تطبيق
     node tools/fix-latin-digits.js --dry-run  # إحصاءٌ بلا كتابة
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');

/* أعمدةُ النصّ وحدها. المعرف/الميدان/الصف/الصعوبة تُترك كما هي. */
const TEXT_COLUMNS = ['السؤال', 'الجواب', 'خيار خاطئ ١', 'خيار خاطئ ٢', 'خيار خاطئ ٣', 'الشرح', 'التلميح'];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/* يحوّل خارج الوسوم فقط: يُقسّم النصَّ على الوسوم ويحوّل ما بينها. */
function arabize(s) {
  return String(s).split(/(<[^>]*>)/).map(function (part) {
    if (part.charAt(0) === '<') return part;         // وسمٌ: لا يُمَسّ
    return part.replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }).join('');
}

/* خريطةُ العمود → حرفُه في الصفحة، تُقرأ من صفّ العناوين. */
function headerCols(sheet) {
  const ref = XLSX.utils.decode_range(sheet['!ref']);
  const map = {};
  for (let c = ref.s.c; c <= ref.e.c; c++) {
    const cell = sheet[XLSX.utils.encode_cell({ r: ref.s.r, c: c })];
    if (cell && typeof cell.v === 'string') map[cell.v.trim()] = c;
  }
  return { map: map, range: ref };
}

let cells = 0, hits = 0;
const perSheet = {};
const samples = [];

fs.readdirSync(path.join(ROOT, CONTENT_DIR))
  .filter(function (f) { return f.endsWith('.xlsx') && !f.startsWith('~$'); }).sort()
  .forEach(function (file) {
    const full = path.join(ROOT, CONTENT_DIR, file);
    /* التعديل في مواضع الخلايا لا بإعادة بناء الصفحة: الملفُّ يحمّله
       المالك ويحرّره في Excel، فلا يجوز أن يعود إليه بلا تنسيقه. */
    const wb = XLSX.readFile(full, { cellStyles: true });
    let touched = false;

    wb.SheetNames.forEach(function (name) {
      const sheet = wb.Sheets[name];
      if (!sheet || !sheet['!ref']) return;
      const h = headerCols(sheet);
      const cols = TEXT_COLUMNS.map(function (c) { return h.map[c]; })
        .filter(function (c) { return c !== undefined; });
      if (!cols.length) return;

      for (let r = h.range.s.r + 1; r <= h.range.e.r; r++) {
        cols.forEach(function (c) {
          const addr = XLSX.utils.encode_cell({ r: r, c: c });
          const cell = sheet[addr];
          if (!cell || typeof cell.v !== 'string') return;
          cells++;
          if (!/[0-9]/.test(cell.v)) return;
          const next = arabize(cell.v);
          if (next === cell.v) return;
          hits++;
          perSheet[name] = (perSheet[name] || 0) + 1;
          if (samples.length < 8) samples.push(name + '!' + addr + ': ' + cell.v.slice(0, 80));
          if (!DRY) {
            cell.v = next;
            if (cell.w !== undefined) delete cell.w;   // النصّ المعروض يُعاد حسابه
            touched = true;
          }
        });
      }
    });

    if (touched && !DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true });
  });

console.log((DRY ? '🔎 عرضٌ فقط — ' : '✅ ') + hits + ' خليّة من ' + cells + ' خليّة نصّ.');
Object.keys(perSheet).forEach(function (s) { console.log('   ' + s + ': ' + perSheet[s]); });
if (samples.length) {
  console.log('\nنماذج (قبل التعريب):');
  samples.forEach(function (s) { console.log('   ' + s); });
}
if (!DRY && hits) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js');
