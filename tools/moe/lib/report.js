/* ============================================================
   تقريرُ الاكتشاف — ما ثبت، وما لم يثبتْ، ومن أين
   ============================================================
   يُكتَب في `knowledge/moe/discovery-report-<العام>.md`، ويُبنى من
   السجلّات وحدَها (`sources-discovered.json` · `catalog.json` ·
   `curriculum/` · `links.json`). فما لم يُكتشَفْ يُذكَر أنّه **لم
   يُكتشَفْ** ولا يُملأ بتخمين، وكلُّ سطرٍ يحمل مصدرَه.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const { writeText, nowISO, toArabicDigits, human } = require('./util');
const { normalizeYear, STAGE_AR } = require('./model');
const sources = require('./sources');
const catalog = require('./catalog');
const curriculum = require('./curriculum');
const linkLib = require('./link');
const searchindex = require('./searchindex');

const yes = (b) => (b ? '✅' : '—');

function build(yearIn) {
  const year = normalizeYear(yearIn) || 'unknown';
  const disc = sources.loadDiscovered();
  const ys = sources.yearStatus(year, disc);
  const books = catalog.all();
  const ofYear = books.filter(b => normalizeYear(b.academicYear) === year);
  const nodes = curriculum.list({ year });
  const links = linkLib.list({ year });
  const store = linkLib.load();
  const unmatched = (store.unmatched || []).filter(u => u.year === year);

  const L = [];
  const R = (s) => L.push(s);

  R('# تقريرُ اكتشافِ مصادرِ وزارة التربية — العام ' + year);
  R('');
  R('- وُلِّد: ' + nowISO());
  R('- يُبنى من السجلّات وحدَها؛ وما لم يُكتشَفْ مذكورٌ صراحةً.');
  R('');

  /* ١ */
  R('## ١ — حالُ العام المطلوب');
  R('');
  if (ys.status === 'found') {
    R('✅ **وُجد إصدارُ العام ' + year + '**: ملفّاتٌ موسومةٌ به في المصادر المفحوصة.');
    R('');
    for (const e of ys.evidence || []) R('- [' + (e.text || e.href) + '](' + e.href + ') — `' + (e.hint || 'ملفّ') + '` من `' + e.seed + '`');
  } else if (ys.status === 'mentioned') {
    R('🟡 **ذُكر العام ' + year + ' ولم يُوجَدْ له إصدار.**');
    R('');
    R('- ذُكر في: ' + ((ys.mentionedIn || []).join(' · ') || '—'));
    R('- **والذكرُ ليس إصدارًا**: خبرٌ أو صفحةٌ تذكر العامَ شيءٌ، وملفُّ منهجٍ أو كتابٍ موسومٌ به شيءٌ آخر.');
    R('  ولا يُبنى على هذا الذكرِ عملٌ حتى يُوجَدَ الملفّ.');
  } else if (ys.status === 'not_found') {
    R('⚠️ **لم يُوجَدِ العام ' + year + '** في المصادر المفحوصة.');
    R('');
    R('- ما وُجد بدلًا منه: ' + (ys.seenInstead && ys.seenInstead.length ? ys.seenInstead.join(' · ') : 'لا شيء'));
    R('- ولا يُعَدُّ عامٌ آخرُ بديلًا عنه: السجلّاتُ منفصلةٌ بالعام، ولا يُسَدُّ ناقصُ عامٍ بآخر.');
  } else {
    R('⛔ **لم يُشغَّلْ فحصُ المصادر بعد** (`moe sources probe`) — فلا حكمَ على العام.');
  }
  R('');

  /* ٢ */
  R('## ٢ — المصادرُ المفحوصة');
  R('');
  if (!disc) R('_لم يُشغَّلِ الفحصُ بعد._');
  else {
    R('| المصدر | الرابط | الحال | ملفّات | أعوامٌ ذُكرت | ملاحظة |');
    R('|---|---|---|---|---|---|');
    for (const s of disc.seeds) {
      const state = s.blockedByRobots ? '⛔ منعه robots'
        : s.error ? '✗ ' + s.error
          : s.status === 200 ? '✅ ' + s.status : '⚠️ ' + s.status;
      R('| `' + s.id + '` | ' + s.url + ' | ' + state + ' | ' + toArabicDigits(s.files.length) + ' | '
        + (s.years.join(' · ') || '—') + ' | ' + (s.title || s.origin || '') + ' |');
    }
    R('');
    R('- بلغنا منها: **' + toArabicDigits(disc.reached) + '** من ' + toArabicDigits(disc.seeds.length) + '.');
    const notReached = disc.seeds.filter(s => s.status !== 200);
    if (notReached.length) {
      R('- **ولم نبلغ**: ' + notReached.map(s => '`' + s.id + '`').join(' · ') + ' — وهذه لا يُبنى عليها شيء.');
    }
    const reachedEmpty = disc.seeds.filter(s => s.status === 200 && !s.files.length);
    if (reachedEmpty.length) {
      R('');
      R('> ℹ️ بُلغت ' + toArabicDigits(reachedEmpty.length) + ' صفحةً ولم يظهر فيها ملفٌّ واحد.');
      R('> **وهذا ليس نفيًا لوجود الكتب**: الجلبُ ههنا ساكنٌ، فما تبنيه الجافاسكربت');
      R('> بعد التحميل لا يراه. الخطوةُ الصحيحة: فحصُ الصفحة أهي تبني قوائمَها');
      R('> بطلبٍ داخليٍّ (XHR) يمكن استدعاؤه مباشرةً — وإلّا فمتصفّحٌ آليّ.');
    }
  }
  R('');

  /* ٣ */
  R('## ٣ — النطاقاتُ التي ظهرت في صفحاتٍ رسميّة');
  R('');
  if (!disc || !disc.hosts.length) R('_لا شيء — لم يُفحَصْ بعد._');
  else {
    R('| النطاق | رسميّ؟ | ظهر في |');
    R('|---|---|---|');
    for (const h of disc.hosts) R('| `' + h.host + '` | ' + yes(h.official) + ' | ' + h.seenOn.join(' · ') + ' |');
    R('');
    R('> نطاقٌ لم يظهر ههنا لم يدخلِ النظامَ ولو ذُكر في بحثٍ خارجيّ.');
  }
  R('');

  /* ٤ */
  R('## ٤ — ملفّاتُ التوصيفِ والمناهجِ المرشَّحة');
  R('');
  if (!disc) R('_لم يُفحَصْ بعد._');
  else {
    const cur = disc.files.curriculum || [];
    if (!cur.length) R('_لم يُعثَرْ على ملفِّ توصيفٍ أو مصفوفةِ مدًى وتتابعٍ في الصفحات المفحوصة._');
    for (const f of cur.slice(0, 60)) {
      R('- [' + (f.text || path.basename(f.href)) + '](' + f.href + ')'
        + (f.years.length ? ' — ' + f.years.join('/') : '') + (f.official ? '' : ' ⚠️ خارجَ نطاق الوزارة'));
    }
  }
  R('');

  /* ٥ */
  R('## ٥ — الكتبُ في السجلّ');
  R('');
  if (!books.length) R('_لا كتبَ بعد._');
  else {
    R('| الكتاب | العام | النظام | المرحلة | الصف | المادة | الفصل | نوعُ الملفّ | OCR | الحجم |');
    R('|---|---|---|---|---|---|---|---|---|---|');
    for (const b of books) {
      R('| ' + (b.title || b.id) + ' | ' + (b.academicYear || '—') + ' | ' + (b.educationSystem || '—')
        + ' | ' + (STAGE_AR[b.stage] || b.stage || '—') + ' | ' + (b.grade || '—') + ' | ' + (b.subject || '—')
        + ' | ' + (b.semester || '—') + ' | ' + (b.pdf_kind || '—') + ' | ' + yes(b.ocr_required)
        + ' | ' + (b.size_bytes ? human(b.size_bytes) : '—') + ' |');
    }
    R('');
    R('- كتبُ العام ' + year + ': **' + toArabicDigits(ofYear.length) + '** من ' + toArabicDigits(books.length) + '.');
    const noYear = books.filter(b => !b.academicYear);
    if (noYear.length) R('- ⚠️ بلا عامٍ دراسيٍّ في بياناتها: ' + toArabicDigits(noYear.length) + ' — هُويّتُها ناقصةٌ حتى يُملأ.');
  }
  R('');

  /* ٦ */
  R('## ٦ — المنهجُ المطبَّع');
  R('');
  const st = curriculum.stats().find(s => s.year === year);
  if (!st) R('_لم يُستورَدْ توصيفٌ لهذا العام بعد (`moe curriculum import`)._');
  else {
    R('- عقدٌ: **' + toArabicDigits(st.nodes) + '** · صفوف: ' + toArabicDigits(st.grades) + ' · موادّ: ' + toArabicDigits(st.subjects));
    R('- فيها معاييرُ أداءٍ منصوصة: ' + toArabicDigits(st.withStandards));
    if (st.uncertain) R('- ⚠️ مستخرَجٌ بـOCR (غيرُ يقينيّ): ' + toArabicDigits(st.uncertain));
  }
  R('');

  /* ٧ */
  R('## ٧ — الوصلُ بين المنهج والكتاب');
  R('');
  R('- موصولٌ بدليلٍ من الكتاب: **' + toArabicDigits(links.length) + '**');
  R('- بلا وصل: **' + toArabicDigits(unmatched.length) + '**');
  if (links.length) {
    R('');
    R('| الدرس | الكتاب | الصفحة | الطريقة | الثقة |');
    R('|---|---|---|---|---|');
    for (const l of links.slice(0, 40)) {
      R('| ' + ((l.node && (l.node.lesson || l.node.unit)) || l.curriculumId) + ' | ' + l.bookId
        + ' | ' + toArabicDigits(l.evidence.page) + ' | ' + l.evidence.method + ' | ' + l.confidence + ' |');
    }
  }
  if (unmatched.length) {
    R('');
    R('**ولم يُوصَلْ** (ولا يُدَّعى لها صفحةٌ):');
    for (const u of unmatched.slice(0, 30)) R('- ' + u.title + ' — ' + u.reason);
  }
  R('');

  /* ٨ */
  R('## ٨ — القيودُ والحمايةُ التي واجهت النظام');
  R('');
  const limits = [];
  if (disc) {
    for (const s of disc.seeds) {
      if (s.blockedByRobots) limits.push('`' + s.id + '`: منعه `robots.txt` — ولم نتجاوزْه.');
      else if (s.error) limits.push('`' + s.id + '`: ' + s.error);
    }
  }
  if (!limits.length) R('_لا قيدَ مسجَّل._');
  for (const l of limits) R('- ' + l);
  /* إخفاقٌ شاملٌ بالنمط نفسِه ⇐ الأرجحُ أنّ الحجبَ من الشبكة لا من الموقع */
  if (disc && disc.reached === 0 && disc.seeds.length) {
    const codes = [...new Set(disc.seeds.map(s2 => s2.error || String(s2.status)))];
    if (codes.length <= 2) {
      R('');
      R('> ⚠️ **أخفقت المصادرُ كلُّها بالنمط نفسِه** (' + codes.join(' · ') + ').');
      R('> الأرجحُ أنّ المنعَ من شبكتك أو من بروكسيها لا من موقع الوزارة —');
      R('> فأعِدْ `moe sources probe` على شبكةٍ تبلغ `moe.edu.kw` قبل الحكم على المصدر.');
    }
  }
  R('');
  R('> ولم يُجرَّبْ تجاوزُ دخولٍ ولا CAPTCHA ولا حمايةِ ملفّ. وما تعذّر آليًّا يُنزَّل يدويًّا ويُدخَل بـ`moe add`.');
  R('');

  /* ٩ */
  R('## ٩ — ما بقي');
  R('');
  const todo = [];
  if (!disc) todo.push('تشغيلُ `moe sources probe` على جهازٍ يبلغ نطاقات الوزارة.');
  if (ys.status === 'mentioned') todo.push('العثورُ على **ملفِّ** إصدار ' + year + ' — الذكرُ وحدَه لا يكفي.');
  else if (ys.status === 'not_found') todo.push('العثورُ على إصدار ' + year + ' — ولا يُستبدَل بغيره.');
  if (!st) todo.push('استيرادُ التوصيف: `moe curriculum import`.');
  if (!ofYear.length) todo.push('تنزيلُ كتبِ العام ' + year + '.');
  if (!links.length && st) todo.push('الوصلُ: `moe link auto --year ' + year + '`.');
  if (!todo.length) todo.push('لا شيءَ عالقٌ في هذا الطور.');
  for (const t of todo) R('- ' + t);
  R('');
  R('---');
  R('');
  R('_الفهرسُ: `' + searchindex.stats().engine + '` · قطعٌ: ' + toArabicDigits(searchindex.stats().chunks || 0) + '_');

  const file = path.join(P.home, 'discovery-report-' + year + '.md');
  writeText(file, L.join('\n') + '\n');
  return { file, year, status: ys.status, books: ofYear.length, nodes: nodes.length, links: links.length, unmatched: unmatched.length };
}

module.exports = { build };
