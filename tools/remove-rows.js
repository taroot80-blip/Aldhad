#!/usr/bin/env node
/* ============================================================
   حذفُ أسئلةٍ من مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   البنوكُ مولَّدةٌ من content/*.xlsx، فحذفُ سؤالٍ من banks/ لا يبقى.
   هذه الأداة تحذفه حيث يجب: **صفوفًا من الإكسل** — إمّا بالميدان
   (--topics=a,b) أو بالصفحة كلِّها (--sheets=اسم الصفحة).

     node tools/remove-rows.js --topics=seerat-nabi,seerat-fatima --dry-run
     node tools/remove-rows.js --sheets='تفسير القرآن الكريم'

   ثم يُعاد التوليد: node tools/xlsx-to-banks.js && node tools/gen-counts.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const TOPICS = arg('topics').split(',').map(s => s.trim()).filter(Boolean);
const SHEETS = arg('sheets').split(',').map(s => s.trim()).filter(Boolean);
if (!TOPICS.length && !SHEETS.length) {
  console.error('✖ لا شيءَ يُحذف: استعمل --topics= أو --sheets='); process.exit(1);
}

let removed = 0;
const log = [];
fs.readdirSync(path.join(ROOT, CONTENT_DIR))
  .filter(f => f.endsWith('.xlsx') && !f.startsWith('~$')).sort()
  .forEach(file => {
    const full = path.join(ROOT, CONTENT_DIR, file);
    const wb = XLSX.readFile(full, { cellStyles: true });
    let touched = false;

    /* صفحةٌ كاملة تُنزَع من الفهرس */
    SHEETS.forEach(name => {
      if (wb.SheetNames.indexOf(name) === -1) return;
      const ws = wb.Sheets[name];
      const rows = ws && ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).e.r : 0;
      wb.SheetNames = wb.SheetNames.filter(s => s !== name);
      delete wb.Sheets[name];
      removed += rows; touched = true;
      log.push('صفحةٌ كاملة: «' + name + '» (' + rows + ' صفًّا) من ' + file);
    });

    /* صفوفٌ بميدانها — تُبنى الصفحةُ من جديدٍ بما بقي */
    if (TOPICS.length) wb.SheetNames.forEach(sheetName => {
      const ws = wb.Sheets[sheetName];
      if (!ws || !ws['!ref']) return;
      const rowsAoA = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      if (!rowsAoA.length) return;
      const head = rowsAoA[0].map(h => String(h || '').trim());
      const ci = head.indexOf('الميدان');
      if (ci === -1) return;
      const keep = [head];
      let cut = 0;
      for (let i = 1; i < rowsAoA.length; i++) {
        const t = String(rowsAoA[i][ci] || '').trim();
        if (TOPICS.indexOf(t) !== -1) { cut++; continue; }
        keep.push(rowsAoA[i]);
      }
      if (!cut) return;
      const next = XLSX.utils.aoa_to_sheet(keep);
      if (ws['!cols']) next['!cols'] = ws['!cols'];
      wb.Sheets[sheetName] = next;
      removed += cut; touched = true;
      log.push(cut + ' صفًّا من صفحة «' + sheetName + '» (' + file + ')');
    });

    if (touched && !DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true });
  });

log.forEach(l => console.log('  • ' + l));
console.log((DRY ? '— عرضٌ بلا كتابة — ' : '✅ ') + 'المجموع: ' + removed + ' صفًّا.');
if (!DRY) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js && node tools/gen-counts.js');
