/* ============================================================
   كشفُ بنية الكتاب: الوحداتُ والدروسُ والعناوين
   ============================================================
   دليلان لا واحد:
     ١) **صيغةُ العنوان** (وحدة/باب/مجال/درس/تمرين/نشاط…) — ينفع في
        الكتب المصوَّرة بعد الـOCR حيث لا مقاييسَ للخطّ.
     ٢) **قياسُ الخطّ** في الكتب النصّيّة: الكتلةُ التي خطُّها أكبرُ من
        خطِّ المتن بنسبةٍ ظاهرةٍ وهي قصيرةٌ ⇐ عنوان.
   وإن اختلف الدليلان قُدِّمت الصيغةُ — فهي أقربُ إلى قصد المؤلِّف.
   وإن خلا الكتابُ منهما جميعًا رجعنا إلى فهرس الـPDF (`toc`) إن وُجد.
   ============================================================ */

const AR_ORD = 'الأولى|الأول|الثانية|الثاني|الثالثة|الثالث|الرابعة|الرابع|الخامسة|الخامس|السادسة|السادس|السابعة|السابع|الثامنة|الثامن|التاسعة|التاسع|العاشرة|العاشر|الحادية عشرة|الحادي عشر|الثانية عشرة|الثاني عشر';
const NUM = '[٠-٩0-9]{1,3}';

/* ⚠️ لا يُستعمَل `\b` مع العربيّة: حدُّ الكلمة في جافاسكربت لاتينيٌّ
   (`\w` = [A-Za-z0-9_])، فـ«المجال الثالث» لا يطابق `…الثالث\b`.
   فالبديلُ لحاقٌ نافٍ للحرف: `(?!\p{L})` مع الرايةِ `u`. */
const NOT_LETTER = '(?!\\p{L})';
const PATTERNS = [
  { level: 1, re: new RegExp('^\\s*(?:ال)?(?:وحدة|الوحدة)\\s*(?::|-)?\\s*(?:' + AR_ORD + '|' + NUM + ')' + NOT_LETTER, 'u') },
  { level: 1, re: new RegExp('^\\s*(?:الباب|الفصل|المجال|المحور)\\s*(?::|-)?\\s*(?:' + AR_ORD + '|' + NUM + ')' + NOT_LETTER, 'u') },
  { level: 2, re: new RegExp('^\\s*(?:الدرس|درس)\\s*(?::|-)?\\s*(?:' + AR_ORD + '|' + NUM + ')?' + NOT_LETTER, 'u') },
  { level: 2, re: /^\s*(?:الموضوع|النص|القراءة|المطالعة|النشاط)\s*(?::|-)?\s*/ },
  { level: 3, re: /^\s*(?:تمرينات|تمرين|تدريبات|تدريب|أنشطة|نشاط|أسئلة|التقويم|أهداف الدرس|الأهداف)(?!\p{L})/u },
  { level: 3, re: /^\s*(?:قواعد|القاعدة|فائدة|تنبيه|خلاصة|ملخص|إضاءة|أتذكر|أتعلم)(?!\p{L})/u },
];

function headingOf(line) {
  const t = line.trim();
  if (!t || t.length > 90) return null;
  for (const p of PATTERNS) if (p.re.test(t)) return { level: p.level, title: t };
  return null;
}
const isHeadingLine = (l) => !!headingOf(l);

/* عناوينُ الكتب النصّيّة بقياس الخطّ: الوسيطُ خطُّ المتن */
function headingsBySize(pages, { factor = 1.18, maxChars = 90 } = {}) {
  const sizes = [];
  for (const p of pages) for (const b of p.blocks || []) if (b.size) sizes.push(b.size);
  if (!sizes.length) return new Map();
  sizes.sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)];
  const found = new Map();
  for (const p of pages) {
    for (const b of p.blocks || []) {
      const line = (b.text || '').split('\n')[0].trim();
      if (!line || line.length > maxChars) continue;
      if (b.size >= body * factor) {
        const level = b.size >= body * (factor + 0.35) ? 1 : 2;
        found.set(p.n + '|' + line, { page: p.n, title: line, level, size: b.size, body });
      }
    }
  }
  return found;
}

/* يبني الشجرةَ: [{level, title, page, lines:[]}] */
function buildOutline(cleanPages, { sizeHints = new Map(), toc = [] } = {}) {
  const nodes = [];
  for (const p of cleanPages) {
    for (const line of p.lines) {
      const h = headingOf(line);
      if (h) { nodes.push({ ...h, page: p.n, by: 'pattern' }); continue; }
      const hint = sizeHints.get(p.n + '|' + line.trim());
      if (hint) nodes.push({ level: hint.level, title: line.trim(), page: p.n, by: 'font' });
    }
  }
  if (!nodes.length && toc.length) {
    for (const t of toc) nodes.push({ level: Math.min(3, t.level), title: t.title, page: t.page, by: 'toc' });
  }
  return nodes;
}

/* توزيعُ نصِّ الصفحات على العناوين — كلُّ عنوانٍ يأخذ ما بعده حتى التالي.
   وكلُّ سطرٍ يحمل رقمَ صفحتِه `{ t, p }` ليبقى الموضعُ دقيقًا في
   الـMarkdown والفهرس، فقسمٌ يمتدُّ على ستِّ صفحاتٍ لا تُنسَب نتائجُه
   كلُّها إلى أولاها. */
function sectionize(cleanPages, outline) {
  const marks = new Map(); // page -> [titles...]
  for (const n of outline) {
    if (!marks.has(n.page)) marks.set(n.page, []);
    marks.get(n.page).push(n);
  }
  const sections = [];
  let cur = { level: 0, title: '', page: cleanPages.length ? cleanPages[0].n : 1, lines: [], pages: [] };
  const push = () => { if (cur.lines.length || cur.title) sections.push(cur); };
  for (const p of cleanPages) {
    const heads = marks.get(p.n) || [];
    let idx = 0;
    for (const line of p.lines) {
      const isHead = heads[idx] && heads[idx].title === line.trim();
      if (isHead) {
        push();
        cur = { level: heads[idx].level, title: line.trim(), page: p.n, lines: [], pages: [p.n], by: heads[idx].by };
        idx++;
        continue;
      }
      cur.lines.push({ t: line, p: p.n });
      if (!cur.pages.includes(p.n)) cur.pages.push(p.n);
    }
  }
  push();
  return sections;
}

module.exports = { headingOf, isHeadingLine, headingsBySize, buildOutline, sectionize, PATTERNS };
