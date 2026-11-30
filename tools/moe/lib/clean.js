/* ============================================================
   تنظيفُ النصِّ العربيِّ — تنظيفٌ لا تحريف
   ============================================================
   أمرُ المالك: «لا تُغيّرِ النصَّ الأصليَّ تغييرًا جوهريًّا، وإذا كان
   هناك شكٌّ في كلمةٍ فلا تخمّنْ، واحتفظْ بإمكانيّة الرجوع إلى الخام».
   فهذه الطبقةُ **لا تصحِّح كلمةً ولا تحذف حرفًا من متنٍ**؛ إنّما:

     ✔ تُرجِعُ الأشكالَ العرضيّةَ (Presentation Forms) إلى حروفها
       (ﺍ ﻟ ﺎ ← ا ل ا) — استرجاعٌ للمعلومة لا إتلافٌ لها.
     ✔ تحذف محارفَ التحكّم وعلاماتِ الاتّجاه والفراغَ الزائد.
     ✔ تُسقِط الترويسةَ والتذييلَ **المتكرّرَين** عبر الصفحات، وأسطرَ
       أرقام الصفحات وحدَها.
     ✔ تُعيد بناءَ الفقرات من الأسطر المكسورة.
     ⚠ وتَسِمُ ما اشتُبه فيه في `suspects` **ولا تغيّره**.

   ✋ ولا تُمَسُّ: التشكيلُ، ولا الهمزاتُ، ولا الألفُ المقصورةُ، ولا
      التاءُ المربوطة، ولا علاماتُ الترقيم العربيّة، ولا الآياتُ.
      والتطبيعُ (normalization) للبحث وحدَه — في عمودٍ منفصلٍ لا في
      النصِّ المحفوظ.
   ============================================================ */

const PRESENTATION = /[ﭐ-﷿ﹰ-﻿]/;
const TASHKEEL = /[ً-ْٰـ]/g;          // حركاتٌ وتطويل
const BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\u00AD]/g;
const CONTROLS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/* ١) تسويةُ المحارف — بلا مساسٍ بالبنية اللغويّة */
function normalizeChars(s) {
  let t = String(s).replace(/\r\n?/g, '\n').replace(CONTROLS, '').replace(BIDI, '');
  t = PRESENTATION.test(t) ? t.normalize('NFKC') : t.normalize('NFC');
  return t.replace(/[ \t ]+/g, ' ');
}

const isPageNumberLine = (line) => /^[\s.،؛:*_-]*[٠-٩0-9]{1,4}[\s.،؛:*_-]*$/.test(line);

/* ٢) الترويسةُ والتذييلُ المتكرّران: يُستخرجان بالإحصاء لا بالحدس */
function repeatedEdges(pages, { minShare = 0.35, maxLen = 70 } = {}) {
  const top = new Map(), bottom = new Map();
  const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const p of pages) {
    const lines = p.text.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const t = lines[0], b = lines[lines.length - 1];
    if (t.length <= maxLen) bump(top, keyOf(t));
    if (b.length <= maxLen) bump(bottom, keyOf(b));
  }
  const need = Math.max(3, Math.ceil(pages.length * minShare));
  const pick = (m) => new Set([...m.entries()].filter(([, c]) => c >= need).map(([k]) => k));
  return { top: pick(top), bottom: pick(bottom) };
}
/* مفتاحُ المقارنة: بلا أرقامٍ ولا تشكيل — فالترويسةُ تتغيّر برقم الصفحة */
function keyOf(line) {
  return normalizeForSearch(line).replace(/[٠-٩0-9]+/g, '#').replace(/\s+/g, ' ').trim();
}

/* ٣) إعادةُ بناء الفقرات: يُوصَل السطرُ بما بعده إلّا أن يكون منتهيًا
   بعلامةِ وقفٍ، أو قصيرًا جدًّا (آخرُ سطرٍ في فقرة)، أو عنوانًا، أو بيتَ شعر. */
const ENDERS = /[.؟!:؛…»"']\s*$/;
const VERSE_SEP = /\s(\*{1,3}|؟|\.{3})\s|\s{4,}/;    // فاصلُ الصدر والعجز في الشعر

function rebuildParagraphs(lines, { isHeading = () => false, keepLines = false } = {}) {
  if (keepLines) return lines.join('\n');
  const widths = lines.filter(l => l.length > 10).map(l => l.length).sort((a, b) => a - b);
  const median = widths.length ? widths[Math.floor(widths.length / 2)] : 60;
  const out = [];
  let buf = '';
  const flush = () => { if (buf.trim()) out.push(buf.trim()); buf = ''; };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (isHeading(line)) { flush(); out.push(line); continue; }
    if (VERSE_SEP.test(line) && line.length < median * 1.2) { flush(); out.push(line); continue; }
    buf = buf ? buf + ' ' + line : line;
    if (ENDERS.test(line) || line.length < median * 0.55) flush();
  }
  flush();
  return out.join('\n\n');
}

/* ٤) وسمُ المشتبه — ولا يُغيَّر شيء */
function suspectsOf(pageNo, text) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    const letters = (line.match(/\p{L}/gu) || []).length;
    if (!letters) return;
    const arabic = (line.match(/[؀-ۿ]/g) || []).length;
    const latin = (line.match(/[A-Za-z]/g) || []).length;
    if (arabic && latin / letters > 0.25) out.push({ page: pageNo, line: i + 1, why: 'مزيجُ لاتينيٍّ وعربيّ', sample: line.slice(0, 60) });
    else if (!arabic && letters > 8) out.push({ page: pageNo, line: i + 1, why: 'سطرٌ بلا عربيّة', sample: line.slice(0, 60) });
    if (/(.)\1{5,}/.test(line)) out.push({ page: pageNo, line: i + 1, why: 'تكرارُ محرفٍ مريب', sample: line.slice(0, 60) });
  });
  return out;
}

/* التطبيعُ **للبحث وحدَه** — لا يُكتَب في النصِّ المحفوظ */
function normalizeForSearch(s) {
  return String(s).normalize('NFKC')
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* المدخلُ: [{n, text}] — والمخرجُ: صفحاتٌ منقّاةٌ وتقريرُ ما أُسقط */
function cleanPages(pagesIn, opts = {}) {
  const pages = pagesIn.map(p => ({ n: p.n, text: normalizeChars(p.text || '') }));
  const edges = pages.length >= 5 ? repeatedEdges(pages, opts) : { top: new Set(), bottom: new Set() };
  const dropped = { headers: 0, footers: 0, pageNumbers: 0, blank: 0 };
  const suspects = [];

  const out = pages.map(p => {
    let lines = p.text.split('\n').map(l => l.trim());
    // الحوافُّ المتكرّرة
    while (lines.length && !lines[0]) { lines.shift(); dropped.blank++; }
    while (lines.length && !lines[lines.length - 1]) { lines.pop(); dropped.blank++; }
    if (lines.length && edges.top.has(keyOf(lines[0]))) { lines.shift(); dropped.headers++; }
    if (lines.length && edges.bottom.has(keyOf(lines[lines.length - 1]))) { lines.pop(); dropped.footers++; }
    // أرقامُ الصفحات وحدَها
    lines = lines.filter(l => {
      if (isPageNumberLine(l)) { dropped.pageNumbers++; return false; }
      return true;
    });
    const text = lines.join('\n');
    suspects.push(...suspectsOf(p.n, text));
    return { n: p.n, lines, text };
  });

  return { pages: out, dropped, suspects, edges: { top: [...edges.top], bottom: [...edges.bottom] } };
}

module.exports = {
  cleanPages, normalizeChars, normalizeForSearch, rebuildParagraphs,
  repeatedEdges, suspectsOf, isPageNumberLine, keyOf,
};
