#!/usr/bin/env node
/* ============================================================
   ترحيل محتوى المرحلة الثانوية إلى بنك المدرسة — عمليةٌ لمرّة واحدة
   ============================================================
   **لماذا**: مناهج دولة الكويت تتغيّر كل سنة، فتبديل المحتوى المدرسي
   عملٌ متكرّر. وكانت أسئلة الصفوف ١٠–١٢ (٨٦٥ سؤالًا) تعيش داخل صفحات
   «النحو» و«الصرف» و«البلاغة» من content/rest.xlsx، ويسحبها الميدان
   المدرسي بالصف (gradeMatch) — فكان تبديل منهج الثانوية يقتضي تحرير
   بنوك العلوم نفسها، وهو ما يجب منعه.

   **ما تفعله الأداة**: تنقل كل صفٍّ عمودُ «الصف» فيه ١٠ فأكثر من صفحات
   العلوم الثلاث في content/rest.xlsx إلى صفحة «المدرسة (الصفوف ١٠-١٢)»
   في content/school.xlsx، وتُبدّل عمود «الميدان» إلى نظيره المدرسيّ
   (`school-<الميدان>`) المعرَّف في data/school-topics.js.

   **ما لا تفعله**: لا تمسّ سؤالًا واحدًا لا صفَّ له — فتلك أسئلة العلوم
   نفسها وتبقى في مكانها. ولا تغيّر معرّفًا ولا نصًّا ولا جوابًا: النقل
   نقلُ موضعٍ ووسمٍ فقط، فعدّادات الظهور المحفوظة عند اللاعبين سليمة
   (مفتاحُها المعرّف وحده).

   ثمانيةٌ من الميادين الثمانية والعشرين تبقى قائمةً في أراضي العلوم
   أيضًا، لأنّ فيها أسئلةً غير مدرسية (كـ«القصر» و«التوابع») — فلها في
   المدرسة نظيرٌ باسمها لا نقلٌ تامّ.

   التشغيل:
     node tools/migrate-school-thanawi.js --dry-run
     node tools/migrate-school-thanawi.js
   ثم: node tools/xlsx-to-banks.js && node tools/gen-counts.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const vm = require('vm');
const { ROOT, COLUMNS, CONTENT_DIR, SHEETS, writeWorkbook} = require('./xlsx-bank-lib');

const DRY = process.argv.includes('--dry-run');
const SRC_SHEETS = ['النحو', 'الصرف', 'البلاغة'];
const DEST_SHEET = SHEETS['madrasa-thanawi'];
const MIN_GRADE = 10;

function fail(m) { console.error('✖ ' + m); process.exit(1); }

// خريطة الوسم القديم (بما فيه البدائل) → الوسم المدرسيّ الجديد.
const sb = { window: {} }; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'data/topics.js'), 'utf8'), sb);
const F = sb.window.FRSAN;
const canon = {};
F.topics.forEach(t => { canon[t.id] = t.id; (t.aliases || []).forEach(a => { canon[a] = t.id; }); });

vm.runInContext(fs.readFileSync(path.join(ROOT, 'data/school-topics.js'), 'utf8'), sb);
const schoolIds = new Set((sb.window.FRSAN.schoolTopics || []).map(t => t.id));

function newTag(oldTag) {
  const c = canon[oldTag] || oldTag;
  const n = 'school-' + c;
  return schoolIds.has(n) ? n : null;
}

// ===== ١) استخراج الصفوف من rest.xlsx =====
const restPath = path.join(ROOT, CONTENT_DIR, 'rest.xlsx');
const schoolPath = path.join(ROOT, CONTENT_DIR, 'school.xlsx');
const rest = XLSX.readFile(restPath, { cellStyles: true });
const school = XLSX.readFile(schoolPath, { cellStyles: true });

const moved = [];
const unmapped = new Set();

SRC_SHEETS.forEach(name => {
  const ws = rest.Sheets[name];
  if (!ws) fail('لا صفحة باسم "' + name + '" في rest.xlsx');
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  const keep = [];
  rows.forEach(r => {
    const g = Number(r['الصف']);
    if (!(g >= MIN_GRADE)) { keep.push(r); return; }
    const tag = newTag(String(r['الميدان']).trim());
    if (!tag) { unmapped.add(String(r['الميدان']).trim()); keep.push(r); return; }
    moved.push({ ...r, 'الميدان': tag, _from: name });
  });
  if (!DRY && keep.length !== rows.length) {
    rest.Sheets[name] = XLSX.utils.json_to_sheet(keep, { header: COLUMNS });
  }
});

if (unmapped.size) fail('وسومٌ بلا نظيرٍ مدرسيّ: ' + [...unmapped].join('، '));

// ===== ٢) الإلحاق بصفحة المدرسة الثانوية (تُنشأ إن لم تكن) =====
if (!DRY) {
  const existing = school.Sheets[DEST_SHEET]
    ? XLSX.utils.sheet_to_json(school.Sheets[DEST_SHEET], { defval: '' }) : [];
  const all = existing.concat(moved.map(r => {
    const o = {}; COLUMNS.forEach(c => { o[c] = r[c] == null ? '' : String(r[c]); }); return o;
  }));
  school.Sheets[DEST_SHEET] = XLSX.utils.json_to_sheet(all, { header: COLUMNS });
  if (!school.SheetNames.includes(DEST_SHEET)) school.SheetNames.push(DEST_SHEET);
  writeWorkbook(XLSX, school, schoolPath, { cellStyles: true, bookSST: true, compression: true });
  writeWorkbook(XLSX, rest, restPath, { cellStyles: true, bookSST: true, compression: true });
}

const bySrc = {}, byTag = {};
moved.forEach(r => { bySrc[r._from] = (bySrc[r._from] || 0) + 1; byTag[r['الميدان']] = (byTag[r['الميدان']] || 0) + 1; });
console.log(`${DRY ? '🔎 عرضٌ فقط (لم يُكتب شيء)' : '✅ رُحّل'} — ${moved.length} سؤالًا إلى «${DEST_SHEET}».`);
Object.entries(bySrc).forEach(([k, n]) => console.log(`   من «${k}»: ${n}`));
console.log(`   ميادين مدرسية مستعملة: ${Object.keys(byTag).length}`);
if (!DRY) console.log('\nالخطوة التالية: node tools/xlsx-to-banks.js && node tools/gen-counts.js');
