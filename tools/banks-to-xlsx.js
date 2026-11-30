#!/usr/bin/env node
/* ============================================================
   بناء ملفَّي العمل: banks/*.js → content/school.xlsx + content/rest.xlsx
   ============================================================
   يبني ملفَّي الإكسل المفصولين (صفحة عربية لكل بنك، بترتيب
   WORKBOOK_ORDER) من محتوى بنوك الأسئلة المولَّدة الحالية: بنك المدرسة
   في school.xlsx وبقية البنوك في rest.xlsx. يُستخدم للتهيئة الأولى أو
   لإعادة البذر بعد أي تغيير برمجي مقصود في البنوك — **ليس** جزءًا من
   دورة التحرير اليومية (تلك اتجاهها المعاكس: الإكسل هو مصدر الحقيقة
   وxlsx-to-banks.js يولّد البنوك منه).

   ⚠️ أداة تهيئة لا تحفظ أعمدة المشتّتات (خيار خاطئ) — لا تُشغَّل على
   محتوًى حيٍّ فيه أسئلة اختيار من متعدد إلا بعد إدراك ذلك.

   الاستخدام: node tools/banks-to-xlsx.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const XLSX = require('xlsx');
const { ROOT, COLUMNS, SHEETS, WORKBOOK_ORDER, loadIntoSandbox, bankFileInfo, writeWorkbook} = require('./xlsx-bank-lib');

// فصل ١٥-٣: بنك المدرسة → school.xlsx، وسائر البنوك → rest.xlsx.
const SCHOOL_BANKS = new Set(['madrasa']);
const wbSchool = XLSX.utils.book_new();
const wbRest = XLSX.utils.book_new();
let total = 0;

for (const fileId of WORKBOOK_ORDER) {
  const info = bankFileInfo(fileId);
  // كل بنك يُحمَّل في صندوق مستقل كي لا تختلط بنوك نفس الأرض (concat):
  // صفحة كل ملف تحمل أسئلته هو وحدها، لا مجموع أرضه.
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.console = console;
  vm.createContext(sandbox);
  loadIntoSandbox(sandbox, 'data/topics.js');
  // ميادين الصفوف معزولةٌ في ملفّها (المناهج تتغيّر سنويًّا) وتُدمج بعده.
  loadIntoSandbox(sandbox, 'data/school-topics.js');
  loadIntoSandbox(sandbox, `banks/${fileId}.js`);
  const questions = sandbox.FRSAN_BANK && sandbox.FRSAN_BANK[info.land];
  if (!questions || !questions.length) {
    console.error(`❌ banks/${fileId}.js: لا أسئلة بعد التحميل`);
    process.exit(1);
  }
  const rows = questions.map(q => ({
    'المعرف': q.id,
    'الميدان': q.topic,
    'الصف': q.grade || 0,
    'الصعوبة': q.difficulty,
    'السؤال': q.q,
    'الجواب': q.a,
    'الشرح': q.exp,
    'التلميح': q.hint,
  }));
  const ws = XLSX.utils.json_to_sheet(rows, { header: COLUMNS });
  ws['!cols'] = [{ wch: 14 }, { wch: 16 }, { wch: 6 }, { wch: 8 }, { wch: 60 }, { wch: 40 }, { wch: 60 }, { wch: 35 }];
  XLSX.utils.book_append_sheet(SCHOOL_BANKS.has(fileId) ? wbSchool : wbRest, ws, SHEETS[fileId]);
  total += rows.length;
  console.log(`  📄 ${SHEETS[fileId]}: ${rows.length} سؤالًا`);
}

fs.mkdirSync(path.join(ROOT, 'content'), { recursive: true });
writeWorkbook(XLSX, wbSchool, path.join(ROOT, 'content/school.xlsx'));
writeWorkbook(XLSX, wbRest, path.join(ROOT, 'content/rest.xlsx'));
console.log(`\n✅ ${total} سؤالًا في ${WORKBOOK_ORDER.length} صفحة → content/school.xlsx + content/rest.xlsx`);
