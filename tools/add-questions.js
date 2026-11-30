#!/usr/bin/env node
/* ============================================================
   إضافة أسئلة جديدة إلى مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   رفيقةُ tools/apply-corrections.js: تلك تعدّل خلايا قائمة، وهذه تُلحق
   صفوفًا جديدة بآخر صفحةِ بنكها في content/*.xlsx — ثم يُعاد التوليد
   بـ tools/xlsx-to-banks.js كالمعتاد.

   المُدخَل: content/new-questions.json — مصفوفة كائنات، مفاتيحها
   عناوين أعمدة الإكسل العربية الأحد عشر، وفيها زيادةً "الصفحة" (اسم
   صفحة الإكسل التي يُلحق بها الصفّ):

     [{ "الصفحة": "علوم القرآن الكريم",
        "المعرف": "qr_jam-quran_300e", "الميدان": "jam-quran",
        "الصف": "0", "الصعوبة": "300",
        "السؤال": "…", "الجواب": "…",
        "خيار خاطئ ١": "…", "خيار خاطئ ٢": "…", "خيار خاطئ ٣": "…",
        "الشرح": "…", "التلميح": "…" }]

   التشغيل:
     node tools/add-questions.js            # إضافة
     node tools/add-questions.js --dry-run  # عرضٌ بلا كتابة

   الحمايات: يرفض معرّفًا موجودًا في أي صفحة (فتكرار المعرّف يفسد عدّاد
   الظهور)، ويرفض صعوبةً خارج ١٠٠–٦٠٠، ويرفض صفحةً غير موجودة، ويشترط
   الأعمدة الأحد عشر كلها — وإمّا أن يمرّ المُدخَل كلُّه أو لا يُكتب شيء.
   والتحقّق من صحّة «الميدان» يتولّاه المولِّد نفسه بعد ذلك فيوقف النشر
   عند أي وسمٍ غير معروف.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, COLUMNS, OPTIONAL_COLUMNS, DIFFICULTIES, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
const argFile = (process.argv.find(a => a.startsWith('--file=')) || '').slice(7);
const FILE = path.join(ROOT, CONTENT_DIR, argFile || 'new-questions.json');

function fail(msg) { console.error('✖ ' + msg); process.exit(1); }

if (!fs.existsSync(FILE)) fail('لا يوجد ' + path.relative(ROOT, FILE));
let rows;
try { rows = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch (e) { fail('تعذّرت قراءة الملف: ' + e.message); }
if (!Array.isArray(rows) || !rows.length) fail('الملف يجب أن يكون مصفوفةً غير فارغة.');

// ١) تحقّق من شكل المُدخَل.
const wanted = new Set();
rows.forEach((r, i) => {
  const at = `الصفّ ${i + 1}`;
  if (!r || typeof r !== 'object') fail(`${at}: ليس كائنًا.`);
  if (!r['الصفحة']) fail(`${at}: بلا "الصفحة".`);
  COLUMNS.forEach(col => {
    if (r[col] == null || String(r[col]).trim() === '')
      fail(`${at} (${r['المعرف'] || '؟'}): العمود "${col}" فارغ — الأعمدة الأحد عشر كلها مطلوبة.`);
  });
  const d = Number(r['الصعوبة']);
  if (!DIFFICULTIES.includes(d)) fail(`${at}: صعوبة "${r['الصعوبة']}" غير مقبولة (المقبول: ${DIFFICULTIES.join('، ')}).`);
  const id = String(r['المعرف']).trim();
  if (wanted.has(id)) fail(`${at}: المعرّف "${id}" مكرّر داخل الملف نفسه.`);
  wanted.add(id);
});

// ٢) امسح كل الصفحات: أين الصفحات المقصودة، وهل المعرّف مستعمل؟
const books = fs.readdirSync(path.join(ROOT, CONTENT_DIR))
  .filter(f => f.endsWith('.xlsx') && !f.startsWith('~$')).sort();
const sheetHome = {};   // اسم الصفحة → اسم الملف
const takenIds = new Set();
books.forEach(file => {
  const wb = XLSX.readFile(path.join(ROOT, CONTENT_DIR, file));
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name];
    if (!ws || !ws['!ref']) return;
    sheetHome[name] = file;
    XLSX.utils.sheet_to_json(ws, { defval: '' })
      .forEach(r => { const id = String(r['المعرف'] || '').trim(); if (id) takenIds.add(id); });
  });
});

const clashes = [...wanted].filter(id => takenIds.has(id));
if (clashes.length) fail('معرّفات مستعمَلة سلفًا: ' + clashes.join('، '));
const noSheet = [...new Set(rows.map(r => r['الصفحة']))].filter(s => !sheetHome[s]);
if (noSheet.length) fail('صفحات غير موجودة: ' + noSheet.join('، ') + '\n  الموجود: ' + Object.keys(sheetHome).join('، '));

// ٣) الإلحاق — صفًّا صفًّا في آخر الصفحة، بمواضع أعمدة ترويستها.
const byFile = {};
rows.forEach(r => { (byFile[sheetHome[r['الصفحة']]] ||= []).push(r); });

let added = 0;
Object.entries(byFile).forEach(([file, list]) => {
  const full = path.join(ROOT, CONTENT_DIR, file);
  const wb = XLSX.readFile(full, { cellStyles: true });

  list.forEach(r => {
    const ws = wb.Sheets[r['الصفحة']];
    const range = XLSX.utils.decode_range(ws['!ref']);
    const colOf = {};
    for (let C = range.s.c; C <= range.e.c; C++) {
      const h = ws[XLSX.utils.encode_cell({ r: range.s.r, c: C })];
      if (h && typeof h.v === 'string') colOf[String(h.v).trim()] = C;
    }
    const missing = COLUMNS.filter(c => colOf[c] == null);
    if (missing.length) fail(`الصفحة "${r['الصفحة']}" ينقصها عمود: ${missing.join('، ')}`);

    const R = range.e.r + 1;
    /* الاختياريُّ (المصدر) يُكتَب إن كان في الصفحةِ عمودُه — وإلّا سقط
       بلا خطأ، فالصفحاتُ القديمةُ لا عمودَ فيها. */
    COLUMNS.concat(OPTIONAL_COLUMNS.filter(c => colOf[c] != null)).forEach(col => {
      const addr = XLSX.utils.encode_cell({ r: R, c: colOf[col] });
      ws[addr] = { t: 's', v: String(r[col] == null ? '' : r[col]) };
    });
    range.e.r = R;
    ws['!ref'] = XLSX.utils.encode_range(range);
    added++;
  });

  if (!DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true, bookSST: true, compression: true });
});

console.log(`${DRY ? '🔎 عرضٌ فقط (لم يُكتب شيء)' : '✅ أُضيفت'} — ${added} سؤالًا.`);
rows.forEach(r => console.log(`   [${r['المعرف']}] ${r['الصفحة']} · ${r['الميدان']} · ${r['الصعوبة']} — ${String(r['السؤال']).slice(0, 60)}`));
if (!DRY) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js && node tools/gen-counts.js');
