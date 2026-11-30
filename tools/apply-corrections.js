#!/usr/bin/env node
/* ============================================================
   تطبيق تصويبات المدقّقين على مصدر الحقيقة — منصة فرسان العربية
   ============================================================
   بنوك banks/*.js مولَّدة آليًّا، فأيّ تصويبٍ يُكتب فيها يُفقَد عند أول
   توليدٍ لاحق. هذه الأداة تكتب التصويب حيث يجب أن يُكتب: **في ملفّات
   content/*.xlsx** — ثم يُعاد التوليد بـ tools/xlsx-to-banks.js كالمعتاد.

   المُدخَل: content/corrections.json — مصفوفة كائنات:

     [{ "id": "sa_3ll_5",
        "why": "تناقض في حكم تاء الافتعال بعد الزاي (تدقيق الصرف)",
        "set": { "الجواب": "…", "الشرح": "…", "خيار خاطئ ١": "…" } }]

   مفاتيح "set" هي **عناوين أعمدة الإكسل العربية** كما هي في COLUMNS.
   يُبحث عن الصفّ بمعرّفه في كل صفحات كل ملفّات content/*.xlsx.

   التشغيل:
     node tools/apply-corrections.js                              # تطبيق
     node tools/apply-corrections.js --dry-run                    # عرضٌ بلا كتابة
     node tools/apply-corrections.js --file=corrections-lugha.json
     node tools/apply-corrections.js --allow-topic-change   # يسمح بتغيير «الميدان»

   الأداة **لا تُنشئ صفوفًا ولا تحذفها** — تعدّل خلايا قائمة فقط، ولا
   تمسّ عمودَي «المعرف» و«الميدان» (فتغييرهما يكسر عدّادات الظهور
   المحفوظة عند اللاعبين في localStorage). الحذف والإضافة يبقيان بيد
   المالك في الإكسل نفسه.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { ROOT, ALL_COLUMNS, CONTENT_DIR, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
// ملفُّ التصويبات: الافتراضي content/corrections.json، ويُبدَّل بـ
// --file=corrections-jaafari.json ليُطبَّق كل مصدرٍ على حدة فيبقى أثره بيّنًا.
const argFile = (process.argv.find(a => a.startsWith('--file=')) || '').slice(7);
const FILE = path.join(ROOT, CONTENT_DIR, argFile || 'corrections.json');

/* «المعرف» محميّ دائمًا: عدّاد الظهور المحفوظ عند اللاعبين
   (localStorage['frsan-usage']) مفتاحُه معرّفُ السؤال وحدَه
   (assets/board-engine.js) — فتغييرُه يُنسي الجهازَ ما عرضه.

   و«الميدان» محميّ افتراضًا لا قطعًا: تغييرُه لا يمسّ عدّاد الظهور، لكنه
   ينقل السؤال من عمودٍ إلى عمود ويغيّر ما يحتسبه تقدّمُ الميادين — فهو
   قرارٌ تحريريّ لا تصويبٌ عابر. يُفتح بـ --allow-topic-change عند
   قصدِه، ويظلّ المولِّد يرفض أيّ وسمٍ غير معروف في أرضه. */
const ALLOW_TOPIC = process.argv.includes('--allow-topic-change');
const LOCKED = ALLOW_TOPIC ? ['المعرف'] : ['المعرف', 'الميدان'];

function fail(msg) { console.error('✖ ' + msg); process.exit(1); }

if (!fs.existsSync(FILE)) fail('لا يوجد ' + path.relative(ROOT, FILE));

let corrections;
try { corrections = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch (e) { fail('تعذّرت قراءة corrections.json: ' + e.message); }
if (!Array.isArray(corrections)) fail('corrections.json يجب أن يكون مصفوفة.');

/* عناصرُ `skip` تُطرَح قبل التحقّق: حين نكلّف مُعينًا خارجيًّا بدفعةٍ من
   التصويبات نطلب منه ألّا يحذف سؤالًا عجز عنه بل يضع مكانه
   { "id": "…", "skip": true, "why": "…" } — فنعرف أنه رآه ووقف عنده،
   ولا يُحسب سهوًا. تُطبَع أسبابُها ثم تُهمَل. */
const skipped = corrections.filter(c => c && c.skip);
corrections = corrections.filter(c => !(c && c.skip));
if (skipped.length) {
  console.log(`⏭️  ${skipped.length} سؤالًا وقف عندها المُعين (لم تُطبَّق):`);
  skipped.slice(0, 12).forEach(c => console.log(`   • ${c.id}: ${c.why || 'بلا سبب'}`));
  if (skipped.length > 12) console.log(`   … و${skipped.length - 12} غيرها`);
  console.log('');
}

// تحقّق من صحّة المدخل قبل لمس أي ملف — إمّا أن يمرّ كلُّه أو لا شيء.
const seen = new Set();
corrections.forEach((c, i) => {
  const at = `العنصر ${i + 1}`;
  if (!c || typeof c !== 'object') fail(`${at}: ليس كائنًا.`);
  if (!c.id) fail(`${at}: بلا "id".`);
  if (seen.has(c.id)) fail(`${at}: المعرّف "${c.id}" مكرّر في ملف التصويبات.`);
  seen.add(c.id);
  if (!c.set || typeof c.set !== 'object' || !Object.keys(c.set).length)
    fail(`${at} (${c.id}): بلا "set" فيه خلية واحدة على الأقل.`);
  Object.keys(c.set).forEach(col => {
    if (!ALL_COLUMNS.includes(col)) fail(`${at} (${c.id}): العمود "${col}" غير معروف. الأعمدة: ${ALL_COLUMNS.join('، ')}`);
    if (LOCKED.includes(col)) fail(`${at} (${c.id}): العمود "${col}" محميّ — لا يُعدَّل بهذه الأداة.`);
    if (typeof c.set[col] !== 'string') fail(`${at} (${c.id}): قيمة "${col}" يجب أن تكون نصًّا.`);
  });
});

const byId = new Map(corrections.map(c => [c.id, c]));
const applied = new Map();   // id → [ملف/صفحة]
const changes = [];

const books = fs.readdirSync(path.join(ROOT, CONTENT_DIR))
  .filter(f => f.endsWith('.xlsx') && !f.startsWith('~$')).sort();
if (!books.length) fail('لا ملفّات إكسل في ' + CONTENT_DIR);

books.forEach(file => {
  const full = path.join(ROOT, CONTENT_DIR, file);
  const wb = XLSX.readFile(full, { cellStyles: true });
  let touched = false;

  /* التعديل يجري على **الخلايا في مواضعها**، لا بإعادة بناء الصفحة من
     كائنات (json_to_sheet) — فإعادة البناء تُفقد الملفَّ عروضَ أعمدته
     وتنسيقَه، وهذا ملفٌّ يحمّله المالك ويحرّره في Excel. */
  wb.SheetNames.forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    if (!ws || !ws['!ref']) return;
    const range = XLSX.utils.decode_range(ws['!ref']);

    // خريطة عنوان العمود العربي ← رقم عموده، من صفّ الترويسة.
    const colOf = {};
    for (let C = range.s.c; C <= range.e.c; C++) {
      const h = ws[XLSX.utils.encode_cell({ r: range.s.r, c: C })];
      if (h && typeof h.v === 'string') colOf[String(h.v).trim()] = C;
    }
    if (colOf['المعرف'] == null) return;   // صفحةٌ ليست بنكَ أسئلة

    for (let R = range.s.r + 1; R <= range.e.r; R++) {
      const idCell = ws[XLSX.utils.encode_cell({ r: R, c: colOf['المعرف'] })];
      const id = idCell ? String(idCell.v || '').trim() : '';
      if (!id || !byId.has(id)) continue;
      const c = byId.get(id);
      if (applied.has(id)) fail(`المعرّف "${id}" موجود في أكثر من موضع: ${applied.get(id)} و${file}/${sheetName}`);

      Object.entries(c.set).forEach(([col, val]) => {
        const C = colOf[col];
        if (C == null) fail(`[${id}] الصفحة "${sheetName}" ليس فيها عمود "${col}".`);
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        const before = cell ? String(cell.v == null ? '' : cell.v) : '';
        if (before === val) return;            // لا شيء يتغيّر
        if (cell) { cell.t = 's'; cell.v = val; delete cell.w; delete cell.h; delete cell.r; }
        else ws[addr] = { t: 's', v: val };
        touched = true;
        changes.push({ id, file, sheet: sheetName, col, before, after: val, why: c.why || '' });
      });
      applied.set(id, `${file}/${sheetName}`);
    }
  });

  if (touched && !DRY) writeWorkbook(XLSX, wb, full, { cellStyles: true, bookSST: true, compression: true });
});

const missing = corrections.filter(c => !applied.has(c.id));
if (missing.length) fail('معرّفات لم تُوجَد في أي صفحة: ' + missing.map(c => c.id).join('، '));

console.log(`${DRY ? '🔎 عرضٌ فقط (لم يُكتب شيء)' : '✅ طُبّقت'} — ${applied.size} سؤالًا، ${changes.length} خليّة.`);
const byBank = {};
changes.forEach(ch => { byBank[ch.sheet] = (byBank[ch.sheet] || 0) + 1; });
Object.entries(byBank).sort((a, b) => b[1] - a[1])
  .forEach(([s, n]) => console.log(`   ${s}: ${n} خليّة`));
if (DRY) changes.slice(0, 40).forEach(ch =>
  console.log(`\n[${ch.id}] ${ch.sheet} · ${ch.col}${ch.why ? '\n  السبب: ' + ch.why : ''}\n  قبل: ${ch.before.slice(0, 110)}\n  بعد: ${ch.after.slice(0, 110)}`));
if (!DRY) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js && node tools/gen-counts.js');
