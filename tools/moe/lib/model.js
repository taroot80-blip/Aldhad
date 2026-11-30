/* ============================================================
   نموذجُ البيانات — هُويّةُ كلِّ سجلٍّ ومصدرُه
   ============================================================
   القرارُ المعماريُّ (٢٠٢٦-٠٩): **لا يُبنى السجلُّ على `grade` وحدَه**.
   أعلنت الوزارةُ نظامًا ثانويًّا جديدًا (المقرَّرات/المسارات) يبدأ
   تطبيقُه تدريجًا، فمن بنى الصفوفَ ١٠–١٢ على «صفٌّ ← منهج» ورَّث
   المشروعَ دَينًا يُرقَّع بعدُ. فهُويّةُ كلِّ سجلٍّ سبعةُ حقول:

     academicYear · educationSystem · path · stage · grade · semester · subject

   و`curriculumVersion` معها لتمييز إصدارَي المنهج في العام الواحد.

   ⚠️ **الفراغُ ليس قيمة**: ما لم يُوجَد في المصدر يبقى `''`، ولا
   يُخترَع ولا يُملأ من عامٍ آخر. و«لم يُكتشَف» تُسجَّل صراحةً
   (`yearStatus`) ولا تُسَدُّ ببيانات عامٍ سابقٍ سدًّا صامتًا.

   وكلُّ معلومةٍ مستخرَجةٍ من كتابٍ تحمل مصدرَها:
     { bookId, page, source: 'official', extractionMethod: 'text' | 'ocr' }
   وما جاء من OCR غيرِ يقينيٍّ يبقى موسومًا `uncertain` ولا يصير حقيقة.
   ============================================================ */

const SYSTEMS = ['general', 'paths'];
const STAGES = ['kindergarten', 'primary', 'intermediate', 'secondary'];
const STAGE_AR = { kindergarten: 'رياض الأطفال', primary: 'الابتدائية', intermediate: 'المتوسطة', secondary: 'الثانوية' };
const METHODS = ['text', 'ocr', 'manual'];

/* «2026/2027» و«2026-2027» و«٢٠٢٦/٢٠٢٧» ← «2026-2027» */
function normalizeYear(y) {
  if (!y) return '';
  const latin = String(y).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660));
  const m = /(\d{4})\s*[\/\-–—]\s*(\d{2,4})/.exec(latin);
  if (m) {
    const a = m[1];
    const b = m[2].length === 2 ? String(+a.slice(0, 2) * 100 + +m[2]) : m[2];
    return a + '-' + b;
  }
  const one = /(\d{4})/.exec(latin);
  return one ? one[1] + '-' + String(+one[1] + 1) : '';
}
const yearsMatch = (a, b) => !!a && !!b && normalizeYear(a) === normalizeYear(b);

/* ============================================================
   العامُ الدراسيُّ من تاريخِ الرفع — حيلةٌ اضطرَّنا إليها المصدر
   ============================================================
   ⚠️ **علّةُ المصدر** (فُحصت حيًّا ٢٠٢٦-٠٩-٠٤): واجهةُ المكتبة
   الإلكترونيّة تحمل حقلًا اسمُه `MoeYear`، وظاهرُه أنّه العامُ
   الدراسيّ — **وليس كذلك**. قيمتُه مكتوبةٌ ثابتةً في جافاسكربت
   الصفحة (`MoeYear: 2023`) لا يغيّرها المستخدم، وكلُّ ما سواها
   (٢٠٢٤ · ٢٠٢٥ · ٢٠٢٦ · ٢٠٢٧) يردُّ صفرًا من الكتب. والكتابُ
   الذي أعادته تحت `moeYear: 2023` تاريخُ رفعه `2026-08-31` — أي
   كتابُ العام الجاري موسومًا بوسمٍ إداريٍّ جامد.
   ولا واجهةَ لتعداد الأعوام (`/MoeYears` ← ٤٠٤).

   فالدلالةُ الوحيدةُ المتاحةُ على العام هي **تاريخُ الرفع**
   (`createdDate`)، والسنةُ الدراسيّةُ في الكويت تبدأ في أغسطس/سبتمبر،
   فما رُفع في أغسطسَ فصاعدًا فهو للعام (س ← س+١)، وما قبلَه للعام
   السابق. والحدُّ يُبدَّل بـ`MOE_YEAR_START_MONTH`.

   ⚠️ **وهذا استنباطٌ لا نصُّ مصدر**: كلُّ عامٍ جاء من هذا الطريق
   يُوسَم `academicYearSource: 'uploadedAt'` ويبقى ظنًّا مُعلَنًا،
   ولا يُقدَّم على عامٍ صرَّح به المصدرُ نفسُه.
   ============================================================ */
const YEAR_START_MONTH = Math.min(12, Math.max(1, +(process.env.MOE_YEAR_START_MONTH || 8)));

function academicYearOfDate(input, startMonth = YEAR_START_MONTH) {
  if (!input) return '';
  let y, m;
  const iso = /^(\d{4})-(\d{2})/.exec(String(input));   // نصٌّ ISO: يُقرأ حرفيًّا فلا تُزحزحه المناطقُ الزمنيّة
  if (iso) { y = +iso[1]; m = +iso[2]; }
  else {
    const d = input instanceof Date ? input : new Date(String(input));
    if (Number.isNaN(d.getTime())) return '';
    y = d.getUTCFullYear(); m = d.getUTCMonth() + 1;
  }
  if (!(m >= 1 && m <= 12)) return '';
  const a = m >= startMonth ? y : y - 1;
  return a + '-' + (a + 1);
}

/* العامُ المعتمَدُ لسجلٍّ ومن أين جاء — الترتيبُ: تصريحُ المصدر ثمّ
   تاريخُ الرفع. ولا يُخترَع عامٌ من عدم. */
function resolveAcademicYear(rec = {}) {
  const declared = normalizeYear(rec.academicYear);
  if (declared) return { academicYear: declared, academicYearSource: rec.academicYearSource || 'declared' };
  const inferred = academicYearOfDate(rec.uploadedAt);
  if (inferred) return { academicYear: inferred, academicYearSource: 'uploadedAt' };
  return { academicYear: '', academicYearSource: '' };
}

/* اسمُ المرحلة كما يكتبه المصدرُ ← رمزُها. والمصدرُ يكتبها على وجوهٍ:
   «الإبتدائية» و«المرحلة الابتدائية» و«المتوسط » — فتُطبَّع الهمزةُ
   والتاءُ والمسافات ثمّ يُطابَق. وما لم يُعرَفْ يبقى فارغًا لا يُخمَّن. */
const STAGE_WORDS = [
  ['kindergarten', /رياض\s*الاطفال|روضه/],
  ['primary', /ابتدائ/],
  ['intermediate', /متوسط/],
  ['secondary', /ثانو/],
];
function normalizeStage(v) {
  if (!v) return '';
  const s = String(v).trim();
  if (STAGES.includes(s)) return s;
  const flat = s.replace(/[ًٌٍَُِّْٰ]/g, '').replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ');
  for (const [code, re] of STAGE_WORDS) if (re.test(flat)) return code;
  return '';
}

function stageOfGrade(g) {
  const n = +String(g).replace(/[^\d]/g, '');
  if (!n) return '';
  if (n <= 5) return 'primary';
  if (n <= 9) return 'intermediate';
  return 'secondary';
}

/* سجلُّ الكتاب — المخطَّطُ الذي اعتُمد، بحقول الهُويّة السبعة */
function emptyBook() {
  return {
    title: '', subject: '', stage: '', grade: '', semester: '',
    academicYear: '', academicYearSource: '', uploadedAt: '',
    educationSystem: '', path: '', curriculumVersion: '',
    author: '', publisher: '',
    officialSource: '', source_url: '', download_url: '',
    local_file: '', markdown_file: '', sha256: '',
    discovered_at: '', downloaded_at: '', processed_at: '',
    ocr_required: false, pdf_kind: '', pages: null,
    provenance: 'official',      // official | mirror | manual
  };
}

/* عقدةُ منهجٍ مطبَّعة: من التوصيف/مصفوفة المدى والتتابع */
function emptyNode() {
  return {
    id: '',
    academicYear: '', educationSystem: '', path: '', curriculumVersion: '',
    stage: '', grade: '', semester: '', subject: '',
    majal: '',        // مجالُ التعلّم
    unit: '',         // الوحدة
    lesson: '',       // الدرس
    standards: [],    // معاييرُ الأداء / مؤشّراتُه كما وردت نصًّا
    periods: null,    // عددُ الحصص إن ورد
    source: { url: '', file: '', page: null, method: '' },
    uncertain: false,
  };
}

/* وصلُ عقدةِ منهجٍ بكتابٍ — **لا يُقبَل بلا دليلٍ من الكتاب نفسِه** */
function emptyLink() {
  return {
    curriculumId: '', bookId: '',
    pages: [],                 // [من، إلى]
    evidence: { page: null, snippet: '', method: '', matched: '' },
    confidence: 0,             // ٠..١ — دلالةٌ لا حكم
    createdAt: '',
  };
}

function identityOf(o) {
  return [
    normalizeYear(o.academicYear), o.educationSystem || '', o.path || '',
    o.stage || stageOfGrade(o.grade), String(o.grade || ''), String(o.semester || ''), o.subject || '',
  ].join('|');
}

function validateBook(b) {
  const errs = [], warns = [];
  if (!b.title) errs.push('بلا عنوان');
  if (!b.download_url && !b.local_file) errs.push('بلا رابطٍ ولا ملفٍّ محلّيّ');
  if (!b.academicYear) warns.push('بلا عامٍ دراسيّ — الهُويّةُ ناقصة');
  else if (!/^\d{4}-\d{4}$/.test(normalizeYear(b.academicYear))) errs.push('عامٌ دراسيٌّ غيرُ مفهوم: ' + b.academicYear);
  if (b.educationSystem && !SYSTEMS.includes(b.educationSystem)) errs.push('نظامٌ غيرُ معروف: ' + b.educationSystem);
  if (b.stage && !STAGES.includes(b.stage)) errs.push('مرحلةٌ غيرُ معروفة: ' + b.stage);
  return { errs, warns };
}

function validateNode(n) {
  const errs = [], warns = [];
  if (!n.academicYear) errs.push('عقدةُ منهجٍ بلا عامٍ دراسيّ');
  if (!n.grade && !n.stage) warns.push('بلا صفٍّ ولا مرحلة');
  if (!n.unit && !n.lesson && !n.majal) errs.push('بلا وحدةٍ ولا درسٍ ولا مجال');
  if (n.source && n.source.method && !METHODS.includes(n.source.method)) errs.push('طريقةُ استخراجٍ غيرُ معروفة: ' + n.source.method);
  return { errs, warns };
}

function validateLink(l) {
  const errs = [];
  if (!l.curriculumId || !l.bookId) errs.push('وصلٌ ناقصُ الطرفَين');
  if (!l.evidence || !l.evidence.page || !l.evidence.snippet) {
    errs.push('وصلٌ بلا دليلٍ من الكتاب — ولا يُقبَل ادّعاءُ صفحةٍ بلا إثبات');
  }
  if (l.evidence && l.evidence.method && !METHODS.includes(l.evidence.method)) errs.push('طريقةُ استخراجٍ غيرُ معروفة');
  return { errs, warns: [] };
}

/* وسمُ الاستخراج الذي يُلصَق بكلِّ معلومةٍ من كتاب */
function provenanceOf(bookId, page, method, extra = {}) {
  return { bookId, page: page || null, source: 'official', extractionMethod: METHODS.includes(method) ? method : 'manual', ...extra };
}

module.exports = {
  SYSTEMS, STAGES, STAGE_AR, METHODS,
  normalizeYear, yearsMatch, stageOfGrade, normalizeStage, identityOf,
  YEAR_START_MONTH, academicYearOfDate, resolveAcademicYear,
  emptyBook, emptyNode, emptyLink,
  validateBook, validateNode, validateLink, provenanceOf,
};
