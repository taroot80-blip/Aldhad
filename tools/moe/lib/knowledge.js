/* ============================================================
   طبقةُ المعرفة — `manifest.json` و`MOE_INDEX.md`
   ============================================================
   الغرضُ أن يعرف **كلود كود** (وأنت) ما عندنا محلّيًّا بلا تفتيش:
   ملفٌّ واحدٌ يُقرأ فيه الكتبُ مرتَّبةً على الصفِّ ثمّ المادّةِ ثمّ الفصل،
   وفي كلِّ سطرٍ مسارُ الـMarkdown ومصدرُه الأصليُّ وتاريخُ آخر تحديث.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const catalog = require('./catalog');
const { writeJSON, writeText, nowISO, toArabicDigits, human } = require('./util');
const { normalizeYear } = require('./model');
const curriculum = require('./curriculum');
const linkLib = require('./link');
const searchindex = require('./searchindex');

const GRADE_NAMES = {
  1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع', 5: 'الخامس', 6: 'السادس',
  7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر',
};
const gradeLabel = (g) => (GRADE_NAMES[+g] ? 'الصف ' + GRADE_NAMES[+g] : (g ? 'الصف ' + g : 'غيرُ محدَّد'));
const semLabel = (s) => (String(s) === '1' ? 'الفصل الأول' : String(s) === '2' ? 'الفصل الثاني' : (s || ''));

function buildManifest() {
  const books = catalog.all().map(b => ({
    id: b.id,
    title: b.title, subject: b.subject, grade: b.grade, stage: b.stage,
    semester: b.semester, academicYear: b.academicYear,
    author: b.author, publisher: b.publisher,
    source_url: b.source_url, download_url: b.download_url,
    local_file: b.local_file, markdown_file: b.markdown_file,
    sha256: b.sha256, downloaded_at: b.downloaded_at, processed_at: b.processed_at,
    ocr_required: !!b.ocr_required, pdf_kind: b.pdf_kind || '', pages: b.pages || null,
  }));
  const man = {
    source: 'وزارة التربية — دولة الكويت (المكتبة الإلكترونيّة)',
    generated: nowISO(),
    home: P.home,
    index: searchindex.stats(),
    count: books.length,
    books,
  };
  writeJSON(P.manifest, man);
  return man;
}

function buildIndexMd() {
  const books = catalog.all();
  /* الترتيبُ: العامُ الدراسيُّ أوّلًا — فهُويّةُ كلِّ سجلٍّ تبدأ به،
     ولا يُخلَط إصدارُ عامٍ بإصدار آخر. */
  const byYear = new Map();
  for (const b of books) {
    const y = normalizeYear(b.academicYear) || 'بلا عام';
    if (!byYear.has(y)) byYear.set(y, new Map());
    const byGrade0 = byYear.get(y);
    const g = String(b.grade || '');
    if (!byGrade0.has(g)) byGrade0.set(g, new Map());
    const bySubject0 = byGrade0.get(g);
    const s0 = b.subject || 'غيرُ مصنَّف';
    if (!bySubject0.has(s0)) bySubject0.set(s0, []);
    bySubject0.get(s0).push(b);
  }
  const L = [];
  L.push('# وزارة التربية الكويتيّة — مصادرُ المعرفة المحلّيّة');
  L.push('');
  L.push('> يُولَّد آليًّا بـ`node tools/moe/moe.js knowledge build` — لا يُحرَّر بيد.');
  L.push('> الكتبُ ملفّاتٌ محلّيّةٌ لا تُرفَع ولا تُنشَر (استعمالٌ شخصيٌّ تعليميّ).');
  L.push('');
  const st = searchindex.stats();
  L.push('- الكتب: **' + toArabicDigits(books.length) + '**');
  L.push('- الفهرس: ' + st.engine + ' · قطعٌ مفهرسة: ' + toArabicDigits(st.chunks || 0));
  const cst = curriculum.stats();
  if (cst.length) L.push('- المنهجُ المطبَّع: ' + cst.map(c => c.year + ' (' + toArabicDigits(c.nodes) + ' عقدة)').join(' · '));
  const lks = linkLib.load();
  if ((lks.links || []).length || (lks.unmatched || []).length) {
    L.push('- الوصلُ منهجٌ↔كتاب: موصولٌ ' + toArabicDigits((lks.links || []).length) + ' · بلا وصلٍ ' + toArabicDigits((lks.unmatched || []).length));
  }
  L.push('- آخرُ تحديث: ' + new Date().toISOString().slice(0, 10));
  L.push('- الجذر: `' + path.relative(P.repo, P.home) + '/`');
  L.push('');
  L.push('## البحثُ في المعرفة');
  L.push('');
  L.push('```bash');
  L.push('node tools/moe/moe.js knowledge search "المفعول به"');
  L.push('```');
  L.push('');

  for (const y of [...byYear.keys()].sort().reverse()) {
  const byGrade = byYear.get(y);
  L.push('## العام الدراسيّ ' + y);
  L.push('');
  const grades = [...byGrade.keys()].sort((a, b) => (+a || 99) - (+b || 99));
  for (const g of grades) {
    L.push('### ' + gradeLabel(g));
    L.push('');
    const bySubject = byGrade.get(g);
    for (const s of [...bySubject.keys()].sort()) {
      L.push('#### ' + s);
      L.push('');
      for (const b of bySubject.get(s).sort((x, y) => String(x.semester).localeCompare(String(y.semester)))) {
        const md = b.markdown_file && fs.existsSync(b.markdown_file) ? path.relative(P.repo, b.markdown_file) : null;
        const bits = [];
        bits.push(md ? '[' + (semLabel(b.semester) || b.title || b.id) + '](' + md.split(path.sep).join('/') + ')' : (semLabel(b.semester) || b.title || b.id) + ' — *لم يُعالَج بعد*');
        if (b.educationSystem) bits.push('نظام ' + (b.educationSystem === 'paths' ? 'المسارات' : 'عامّ'));
        if (b.pages) bits.push(toArabicDigits(b.pages) + ' صفحة');
        if (b.pdf_kind) bits.push(b.pdf_kind === 'text' ? 'نصّيّ' : b.pdf_kind === 'scanned' ? 'مصوَّر (OCR)' : b.pdf_kind === 'garbled' ? 'نصٌّ معطوبُ الترميز (OCR)' : 'مختلط');
        if (b.source_url) bits.push('[المصدر](' + b.source_url + ')');
        if (b.processed_at) bits.push('حُدِّث ' + b.processed_at.slice(0, 10));
        L.push('- ' + bits.join(' · '));
      }
      L.push('');
    }
  }
  }
  if (!books.length) {
    L.push('_لا كتبَ بعد. ابدأْ بـ`node tools/moe/moe.js discover` ثمّ `search` و`download`،');
    L.push('أو أضِفْ ملفًّا عندك بـ`node tools/moe/moe.js add <file.pdf> --grade 11 --subject "اللغة العربية"`._');
    L.push('');
  }
  writeText(P.indexMd, L.join('\n'));
  return P.indexMd;
}

function build() {
  const man = buildManifest();
  const md = buildIndexMd();
  return { manifest: P.manifest, indexMd: md, count: man.count };
}

module.exports = { build, buildManifest, buildIndexMd, gradeLabel, semLabel };
