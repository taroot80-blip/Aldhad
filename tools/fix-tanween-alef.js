#!/usr/bin/env node
/* ============================================================
   تصحيح رسم تنوين الفتح في مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   الفتحتان تُرسمان على الحرف **قبل** ألف التنوين: «ترتيلًا» لا
   «ترتيلاً». الأمر هيّنٌ في غير هذه اللعبة — أمّا هنا، وفيها بنكٌ اسمه
   «الإملاء والرسم الكتابي» يعلّم الطالب الرسم، فهو نقضٌ للغرض.

   الاستبدال «اً» ← «ًا» مأمونٌ مطلقًا: تنوين الفتح لا يقع على الألف
   نفسها في الرسم الصحيح البتّة، فكل موضعٍ فيه ألفٌ تليها فتحتان هو
   الصورة المرجوحة عينها.

   يعمل على كل خلايا كل صفحات content/*.xlsx.

   التشغيل:
     node tools/fix-tanween-alef.js            # تطبيق
     node tools/fix-tanween-alef.js --dry-run  # إحصاءٌ بلا كتابة
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, COLUMNS, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
const WRONG = /اً/g;          // ألفٌ ثم فتحتان
const RIGHT = 'ًا';           // فتحتان ثم ألف

let cells = 0, hits = 0;
const samples = [];
const perSheet = {};

/* التعديل يجري على **الخلايا في مواضعها** لا بإعادة بناء الصفحة من
   كائناتٍ (json_to_sheet)، إذ إنّ إعادة البناء تُفقد الملفَّ تنسيقَه
   وعروضَ أعمدته وتضاعف حجمه أضعافًا — وهذا ملفٌّ يحمّله المالك ويحرّره
   في Excel، فلا يجوز أن يعود إليه أخشنَ ممّا أعطاه. */
fs.readdirSync(path.join(ROOT, CONTENT_DIR))
  .filter(f => f.endsWith('.xlsx') && !f.startsWith('~$')).sort()
  .forEach(file => {
    const full = path.join(ROOT, CONTENT_DIR, file);
    const wb = XLSX.readFile(full, { cellStyles: true });
    let touched = false;

    wb.SheetNames.forEach(sheetName => {
      const ws = wb.Sheets[sheetName];
      if (!ws || !ws['!ref']) return;
      const range = XLSX.utils.decode_range(ws['!ref']);

      for (let R = range.s.r; R <= range.e.r; R++) {
        for (let C = range.s.c; C <= range.e.c; C++) {
          const addr = XLSX.utils.encode_cell({ r: R, c: C });
          const cell = ws[addr];
          if (!cell || cell.t !== 's' || typeof cell.v !== 'string') continue;
          if (cell.v.indexOf('اً') === -1) continue;

          const n = (cell.v.match(WRONG) || []).length;
          if (samples.length < 6) samples.push(`${sheetName}!${addr}: ${cell.v.slice(0, 70)}`);
          cell.v = cell.v.replace(WRONG, RIGHT);
          if (cell.w) delete cell.w;   // النصّ المعروض المخزَّن يبطل بتغيّر القيمة
          if (cell.h) delete cell.h;
          if (cell.r) delete cell.r;   // النصّ الغنيّ (rich text) لو وُجد
          cells++; hits += n;
          perSheet[sheetName] = (perSheet[sheetName] || 0) + n;
          touched = true;
        }
      }
    });

    if (touched && !DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true, bookSST: true, compression: true });
  });

console.log(`${DRY ? '🔎 عرضٌ فقط' : '✅ صُحّح'} — ${hits} موضعًا في ${cells} خليّة.`);
Object.entries(perSheet).sort((a, b) => b[1] - a[1])
  .forEach(([s, n]) => console.log(`   ${s}: ${n}`));
if (samples.length) { console.log('\nنماذج (قبل التصحيح):'); samples.forEach(s => console.log('   ' + s)); }
if (!DRY && hits) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js');
