#!/usr/bin/env node
/* ============================================================
   إضافةُ أسئلةٍ إلى مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   البنوكُ مولَّدةٌ من content/*.xlsx، فما يُكتب في banks/ يُفقَد. هذه
   الأداة تكتب الصفوفَ حيث يجب: **صفحةً في الإكسل**، وتُنشئها إن لم
   تكن. والمدخَلُ ملفُّ JSON مصفوفةَ صفوفٍ على الترتيب:

     [id, topic, difficulty, q, a, opt1, opt2, opt3, exp, hint]

     node tools/add-rows.js --sheet='اسم الصفحة' --file=rows.json [--dry-run]

   ثم: node tools/xlsx-to-banks.js && node tools/gen-counts.js
   ولا تكتب صفًّا معرّفُه موجودٌ سلفًا — فالتكرارُ يكسر عدّادات الظهور.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, COLUMNS, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const SHEET = arg('sheet');
const FILE = arg('file');
const BOOK = arg('book') || 'rest.xlsx';
if (!SHEET || !FILE) { console.error('✖ يلزم --sheet= و --file='); process.exit(1); }

const rows = JSON.parse(fs.readFileSync(path.isAbsolute(FILE) ? FILE : path.join(ROOT, FILE), 'utf8'));
if (!Array.isArray(rows) || !rows.length) { console.error('✖ لا صفوف'); process.exit(1); }
rows.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 10) {
    console.error('✖ الصفّ ' + (i + 1) + ': يجب أن يكون عشرةَ حقول (وجدتُ ' + (r && r.length) + ')');
    process.exit(1);
  }
});

const full = path.join(ROOT, CONTENT_DIR, BOOK);
const wb = XLSX.readFile(full, { cellStyles: true });

/* المعرّفاتُ المستعملةُ في الملفّ كلِّه — فلا يتكرّر معرّف */
const used = {};
wb.SheetNames.forEach(function (n) {
  const ws = wb.Sheets[n];
  if (!ws || !ws['!ref']) return;
  XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }).slice(1)
    .forEach(function (r) { if (r[0]) used[String(r[0]).trim()] = n; });
});
const dup = rows.filter(r => used[r[0]]);
if (dup.length) {
  console.error('✖ معرّفاتٌ مكرّرة: ' + dup.map(r => r[0] + ' (في «' + used[r[0]] + '»)').join('، '));
  process.exit(1);
}

/* صفٌّ بترتيب الأعمدة: المعرف، الميدان، الصف، الصعوبة، السؤال… */
/* الصفُّ يُستنبَط من صدر المعرّف (g10_ · g11_ · g12_) — فميادينُ
   المدرسة تُسحَب بالصفِّ لا بالوسم (gradeMatch)، وصفٌّ صفرٌ يُخرج
   السؤالَ من لوحة صفِّه. وما لا صدرَ له فصفُّه صفر. */
const gradeOfId = id => { const m = /^g(\d{1,2})_/.exec(String(id || '')); return m ? Number(m[1]) : 0; };
const toRow = r => [r[0], r[1], gradeOfId(r[0]), r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9]];

let aoa;
if (wb.SheetNames.indexOf(SHEET) === -1) {
  aoa = [COLUMNS.slice()].concat(rows.map(toRow));
  if (!DRY) {
    wb.SheetNames.push(SHEET);
    wb.Sheets[SHEET] = XLSX.utils.aoa_to_sheet(aoa);
  }
  console.log('  • صفحةٌ جديدة: «' + SHEET + '» بـ' + rows.length + ' صفًّا');
} else {
  const ws = wb.Sheets[SHEET];
  aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  rows.forEach(r => aoa.push(toRow(r)));
  if (!DRY) {
    const next = XLSX.utils.aoa_to_sheet(aoa);
    if (ws['!cols']) next['!cols'] = ws['!cols'];
    wb.Sheets[SHEET] = next;
  }
  console.log('  • أُضيف ' + rows.length + ' صفًّا إلى «' + SHEET + '»');
}
if (!DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true });
console.log((DRY ? '— عرضٌ بلا كتابة —' : '✅ كُتب') + ' في ' + BOOK);
if (!DRY) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js && node tools/gen-counts.js');
