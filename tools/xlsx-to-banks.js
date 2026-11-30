#!/usr/bin/env node
/* ============================================================
   التوليد: content/*.xlsx (school.xlsx + rest.xlsx) → banks/*.js كلها
   ============================================================
   يشغّله سير عمل GitHub Actions تلقائيًّا عند أي دفع يمسّ content/ —
   المالك يحمّل الملف من GitHub، يعدّل في Excel، يعيد رفعه، وينتهي.
   يدويًّا: node tools/xlsx-to-banks.js

   ⚠️ التحقق ذرّي على الملف كله: أي خطأ في أي صفحة (صفحة باسم غير
   معروف، صفحة بنك مفقودة، معرّف مكرر — حتى عبر الصفحات، ميدان غير
   موجود، صعوبة خارج ١٠٠-٦٠٠، حقل فارغ، وسوم <span> غير متوازنة)
   يُفشِل العملية كاملة (exit 1) **قبل كتابة أي ملف بنك** — فلا يصل
   نصف تحديث ولا خطأ كتابي إلى المنصة الحيّة أبدًا.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const {
  ROOT, DIFFICULTIES, DISTRACTOR_COLUMNS, WORKBOOK, CONTENT_DIR, SHEETS, WORKBOOK_ORDER,
  validTagsForLand, topicNameByTag, bankFileInfo, bankIdBySheetName,
} = require('./xlsx-bank-lib');

// فصل ١٥-٣: المصدر صار عدّة ملفّات content/*.xlsx بدل ملف موحَّد. نقرأ
// كلّها ونبني ملف عملٍ افتراضيًّا موحَّدًا { SheetNames, Sheets } كي يبقى
// بقية التحقّق كما هو دون تغيير (تحقّق ذرّيّ واحد عبر كل الملفّات).
const contentDir = path.join(ROOT, CONTENT_DIR);
const xlsxFiles = fs.existsSync(contentDir)
  ? fs.readdirSync(contentDir).filter(f => f.endsWith('.xlsx') && !f.startsWith('~$')).sort()
  : [];
if (xlsxFiles.length === 0) {
  console.error(`❌ لا يوجد أي ملف ${WORKBOOK} — ابنه أولًا عبر node tools/banks-to-xlsx.js`);
  process.exit(1);
}
const wb = { SheetNames: [], Sheets: {} };
const sheetSourceFile = {}; // اسم الصفحة → الملف الذي جاءت منه (للرسائل)
const preErrors = [];
for (const file of xlsxFiles) {
  const one = XLSX.readFile(path.join(contentDir, file));
  for (const sheetName of one.SheetNames) {
    if (wb.Sheets[sheetName]) {
      preErrors.push(`صفحة "${sheetName}" مكرّرة في ملفَّين: ${sheetSourceFile[sheetName]} و${file}`);
      continue;
    }
    wb.SheetNames.push(sheetName);
    wb.Sheets[sheetName] = one.Sheets[sheetName];
    sheetSourceFile[sheetName] = file;
  }
}

const errors = [...preErrors];
const warnings = [];
const seenIdsGlobal = new Map(); // معرّف السؤال → الصفحة التي ظهر فيها أولًا (التفرّد عالمي: frsan-usage يعتمد عليه)

function spanBalanced(s) {
  const opens = (String(s).match(/<span\b/g) || []).length;
  const closes = (String(s).match(/<\/span>/g) || []).length;
  return opens === closes;
}

// ١) كل صفحة في الملف يجب أن تكون بنكًا معروفًا (حماية من صفحة أُنشئت خطأً)
const foundBankIds = new Set();
const sheetOfBank = {};
for (const sheetName of wb.SheetNames) {
  const bankId = bankIdBySheetName(sheetName);
  if (!bankId) {
    errors.push(`صفحة "${sheetName}": اسم غير معروف — الأسماء المقبولة: ${WORKBOOK_ORDER.map(id => SHEETS[id]).join('، ')}`);
    continue;
  }
  if (foundBankIds.has(bankId)) errors.push(`صفحة "${sheetName}": بنك "${bankId}" مكرر في أكثر من صفحة`);
  foundBankIds.add(bankId);
  sheetOfBank[bankId] = sheetName;
}
// ٢) ولا يجوز غياب أي بنك (حماية من حذف صفحة بالخطأ = فقدان محتوى حيّ)
for (const bankId of WORKBOOK_ORDER) {
  if (!foundBankIds.has(bankId)) errors.push(`الصفحة "${SHEETS[bankId]}" مفقودة من الملف — حذفها يعني فقدان بنك حيّ كامل`);
}

// ٣) التحقق الصفّي وبناء الأسئلة لكل بنك
const banksOut = {}; // bankId → [questions]
for (const bankId of WORKBOOK_ORDER) {
  if (!sheetOfBank[bankId]) continue;
  const info = bankFileInfo(bankId);
  const validTopicIds = validTagsForLand(info.land);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetOfBank[bankId]], { defval: '' });
  const label = SHEETS[bankId];

  banksOut[bankId] = rows.map((r, i) => {
    const rowNum = i + 2;
    const where = `[${label}] صف ${rowNum}`;
    const id = String(r['المعرف'] || '').trim();
    const topic = String(r['الميدان'] || '').trim();
    const grade = r['الصف'] === '' || r['الصف'] == null ? 0 : Number(r['الصف']);
    const difficulty = Number(r['الصعوبة']);
    const q = String(r['السؤال'] || '').trim();
    const a = String(r['الجواب'] || '').trim();
    const exp = String(r['الشرح'] || '').trim();
    const hint = String(r['التلميح'] || '').trim();
    /* عزوُ السؤال إلى مادّة الوزارة — اختياريٌّ يُملأ على التدريج
       (CLAUDE.md §٣-٦-ب). الفارغُ = من عندنا حتّى يُستبدَل. */
    const src = String(r['المصدر'] || '').trim();
    // مشتّتات الاختيار من متعدد (اختيارية): إمّا الثلاثة معًا أو لا شيء.
    const distractors = DISTRACTOR_COLUMNS.map(c => String(r[c] || '').trim());
    const filledDistractors = distractors.filter(Boolean);

    // صف فارغ تمامًا في ذيل الجدول يُتجاهل بصمت
    if (!id && !topic && !q && !a && !exp && !hint && !filledDistractors.length) return null;

    if (!id) errors.push(`${where}: المعرف فارغ`);
    else if (seenIdsGlobal.has(id)) errors.push(`${where}: المعرف "${id}" مكرر (ظهر أولًا في ${seenIdsGlobal.get(id)})`);
    else seenIdsGlobal.set(id, label);

    if (!topic) errors.push(`${where} (${id}): الميدان فارغ`);
    else if (!validTopicIds.has(topic)) errors.push(`${where} (${id}): الميدان "${topic}" غير موجود ضمن ميادين أرض "${info.land}" في data/topics.js`);

    if (!DIFFICULTIES.includes(difficulty)) errors.push(`${where} (${id}): الصعوبة "${r['الصعوبة']}" يجب أن تكون واحدة من ${DIFFICULTIES.join('/')}`);
    if (!q) errors.push(`${where} (${id}): السؤال فارغ`);
    if (!a) errors.push(`${where} (${id}): الجواب فارغ`);
    if (!exp) errors.push(`${where} (${id}): الشرح فارغ`);
    if (!hint) errors.push(`${where} (${id}): التلميح فارغ`);

    [['السؤال', q], ['الجواب', a], ['الشرح', exp], ['التلميح', hint], ['المصدر', src]].forEach(([lbl, val]) => {
      if (!spanBalanced(val)) errors.push(`${where} (${id}): وسوم <span> غير متوازنة في "${lbl}"`);
    });
    if (a && hint && a.length > 3 && hint.includes(a)) {
      warnings.push(`${where} (${id}): التلميح قد يُسرّب الجواب حرفيًا (استرشادي، لا يوقف التوليد)`);
    }

    // التحقق من مشتّتات الاختيار من متعدد: إمّا ثلاثة كاملة أو لا شيء.
    let opts = null;
    if (filledDistractors.length > 0) {
      if (filledDistractors.length < 3) {
        errors.push(`${where} (${id}): خيارات الاختيار من متعدد ناقصة (${filledDistractors.length}/3) — يجب ملء المشتّتات الثلاثة كاملةً أو تركها كلها فارغة`);
      } else {
        distractors.forEach((d, di) => {
          if (!spanBalanced(d)) errors.push(`${where} (${id}): وسوم <span> غير متوازنة في "${DISTRACTOR_COLUMNS[di]}"`);
          if (a && d === a) errors.push(`${where} (${id}): "${DISTRACTOR_COLUMNS[di]}" يطابق الجواب الصحيح — المشتّت يجب أن يخالف الجواب`);
        });
        if (new Set(distractors).size !== distractors.length) {
          errors.push(`${where} (${id}): مشتّتان متطابقان — يجب أن تكون المشتّتات الثلاثة مختلفة`);
        }
        opts = distractors;
      }
    }

    /* ✍️ **الصورةُ المقاليّة** (CLAUDE.md §٣-٦-ب: «الصورتان مطلوبتان»)
       صفٌّ بلا مشتّتاتٍ ليس ناقصًا — هو **سؤالٌ مقاليٌّ**: يُسأل ويُجاب
       بالكتابةِ لا بالاختيار. وكان يخرج إلى البنك بلا `opts` وحدَها،
       فيقع في لوحةِ اللعبِ بطاقةً لا تُصحَّح آليًّا. فصار يُوسَم
       `kind: 'maqali'` صراحةً: يستثنيه المحرّكُ من اللوح، وتقرؤه ورقةُ
       المعلّمِ في قسمِها المقاليّ. */
    const kind = opts ? null : 'maqali';
    return { id, topic, grade, difficulty, q, a, exp, hint, opts, src, kind };
  }).filter(Boolean);

  if (banksOut[bankId].length === 0) errors.push(`[${label}]: الصفحة موجودة لكنها بلا أي سؤال`);
}

if (errors.length) {
  console.error(`\n❌ فشل التحقق — ${errors.length} خطأ. لن يُكتَب أي بنك ولن يُدفَع أي تغيير:\n`);
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}
if (warnings.length) {
  console.warn(`\n⚠️ تحذيرات (لا توقف التوليد):\n`);
  warnings.forEach(w => console.warn('  - ' + w));
}

// ٤) الكتابة — فقط بعد نجاح التحقق على الملف كله
function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
function qLiteral(q) {
  // opts (مشتّتات الاختيار من متعدد) يُدرَج فقط حين توفّره — فالأسئلة بلا
  // خيارات تبقى بنفس شكلها القديم تمامًا (فرق أدنى، وسلوك احتياطي في play.html).
  const optsLiteral = q.opts
    ? `, opts: [${q.opts.map(o => `'${esc(o)}'`).join(', ')}]`
    : '';
  /* `src` لا يُكتَب إلّا إن وُجد — فلا يُثقَل البنكُ بحقلٍ فارغٍ في
     سبعةِ آلافِ سؤال، ووجودُه نفسُه دلالةُ العزوِ الوزاريّ. */
  const srcLiteral = q.src ? `, src: '${esc(q.src)}'` : '';
  /* `kind` لا يُكتَب إلّا للمقاليّ — فالموضوعيُّ هو الأصلُ وسكوتُه دلالتُه */
  const kindLiteral = q.kind ? `, kind: '${esc(q.kind)}'` : '';
  return `{ id: '${esc(q.id)}', topic: '${esc(q.topic)}', grade: ${q.grade}, difficulty: ${q.difficulty}, q: '${esc(q.q)}', a: '${esc(q.a)}'${optsLiteral}, exp: '${esc(q.exp)}', hint: '${esc(q.hint)}'${srcLiteral}${kindLiteral} }`;
}

let total = 0;
for (const bankId of WORKBOOK_ORDER) {
  const info = bankFileInfo(bankId);
  const questions = banksOut[bankId];
  let body = '';
  let lastTopic = null;
  questions.forEach(q => {
    if (q.topic !== lastTopic) {
      body += `\n    // ===== ${topicNameByTag(q.topic)} =====\n`;
      lastTopic = q.topic;
    }
    body += `    ${qLiteral(q)},\n`;
  });
  const note = info.note ? `\n   ${info.note}` : '';
  const out = `/* ============================================================
   ${info.title} — منصة فرسان العربية${note}
   ============================================================
   ⚠️ ملف مولَّد آليًا من صفحة «${SHEETS[bankId]}» في ${CONTENT_DIR}/${sheetSourceFile[sheetOfBank[bankId]]} —
   لا تُعدِّله يدويًا هنا، فأي تعديل يدوي يُفقَد عند أول توليد لاحق.
   عدِّل ملف الإكسل (حمّله من GitHub، عدِّل، أعد رفعه) — سير عمل
   GitHub Actions يعيد توليد كل البنوك والعدّادات تلقائيًا
   (أو يدويًا: node tools/xlsx-to-banks.js).
   ============================================================ */
(function () {
  var B = window.FRSAN_BANK = window.FRSAN_BANK || {};
  B['${info.land}'] = (B['${info.land}'] || []).concat([
${body}  ]);
})();
`;
  fs.writeFileSync(path.join(ROOT, `banks/${bankId}.js`), out, 'utf8');
  console.log(`  ✅ ${SHEETS[bankId]}: ${questions.length} سؤالًا → banks/${bankId}.js`);
  total += questions.length;
}
console.log(`\n✅ ${total} سؤالًا عبر ${WORKBOOK_ORDER.length} بنكًا — اكتمل التوليد.`);
