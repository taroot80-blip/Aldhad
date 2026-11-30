/* ============================================================
   ترقيعُ ملفِّ JS في موضعه — بلا إعادةِ توليده
   ============================================================
   ملفّاتُ `data/**` ليست بياناتٍ محضة: فيها شرحٌ عربيٌّ مطوَّلٌ لعقد
   كلِّ ملفّ، ودوالُّ اختصارٍ (`majrur('kasra')`)، وتعليقاتٌ على كلِّ
   مدخل. فلو وُلِّدت من جدولٍ لضاع ذلك كلُّه. فالسبيلُ **التعديلُ
   الموضعيّ**: يُعثَر على المدخل بمعرِّفه، ثمّ على الحقل باسمه في عمقه
   الأوّل، ثمّ يُستبدَل نصُّه الحرفيُّ بنصٍّ حرفيٍّ — ولا يُمَسُّ حرفٌ
   سواه.

   **ولا يُرقَّع إلّا ما كان نصًّا حرفيًّا صِرفًا** (`'…'` أو `'…' + '…'`).
   فما كان متغيِّرًا (`quote: HASR_QUOTE`) أو نداءَ دالّةٍ فليس للجدول
   عليه سبيل، ويُقال ذلك صراحةً.

   ماسحٌ صغيرٌ لا مُعرِبٌ كامل: يتخطّى النصوصَ والتعليقات، ويعدُّ
   الأقواس. وهو كافٍ لملفّاتِ البيانات، ويُتحقَّق من صحّته بمقابلة
   القيمةِ المقروءةِ حرفيًّا بالقيمةِ الحيّةِ من السجلّ المحمَّل —
   فإن اختلفتا امتنع الترقيع.
   ============================================================ */
'use strict';

function skipWs(src, i) {
  for (;;) {
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) { var j = src.indexOf('*/', i + 2); i = j < 0 ? src.length : j + 2; continue; }
    return i;
  }
}

/* من علامة الاقتباس إلى ما بعد قرينتها */
function skipString(src, i) {
  var q = src[i];
  for (var k = i + 1; k < src.length; k++) {
    if (src[k] === '\\') { k++; continue; }
    if (src[k] === q) return k + 1;
  }
  throw new Error('نصٌّ لم يُغلَق عند ' + i);
}

/* من قوسٍ فاتحٍ إلى ما بعد قرينته — يتخطّى النصوصَ والتعليقات */
function matchBracket(src, i) {
  var open = src[i], close = { '{': '}', '[': ']', '(': ')' }[open];
  if (!close) throw new Error('ليس قوسًا عند ' + i);
  var depth = 0;
  for (var k = i; k < src.length;) {
    var c = src[k];
    if (c === '\'' || c === '"' || c === '`') { k = skipString(src, k); continue; }
    if (src.startsWith('//', k) || src.startsWith('/*', k)) { k = skipWs(src, k); continue; }
    if (c === '{' || c === '[' || c === '(') depth++;
    else if (c === '}' || c === ']' || c === ')') { depth--; if (depth === 0) return k + 1; }
    k++;
  }
  throw new Error('قوسٌ لم يُغلَق عند ' + i);
}

/* مدخلٌ بمعرِّفه: `{ id: 'X',` — والمعرِّفُ أوّلُ حقوله، وقد يسبقه
   تعليقٌ داخل القوس (`{ /* ثغرةٌ ظهرت… *\/ id: 'X'`)، فيُرجَع من المعرِّف
   إلى القوس الفاتح متخطِّيًا الفراغَ والتعليقات. */
function findEntryById(src, id, idKey) {
  var key = idKey || 'id';
  var re = new RegExp('\\b' + key + ':\\s*([\'"])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\1\\s*,', 'g');
  var m;
  while ((m = re.exec(src))) {
    var i = m.index - 1;
    for (;;) {
      while (i >= 0 && /\s/.test(src[i])) i--;
      if (i >= 1 && src[i] === '/' && src[i - 1] === '*') {
        var o = src.lastIndexOf('/*', i - 1);
        if (o < 0) break;
        i = o - 1; continue;
      }
      break;
    }
    if (i >= 0 && src[i] === '{') return { start: i, end: matchBracket(src, i) };
  }
  return null;
}

/* مصفوفةٌ باسمها: `var NUSUS = [` */
function findArrayVar(src, name) {
  var re = new RegExp('\\b(?:var|const|let)\\s+' + name + '\\s*=\\s*\\[');
  var m = re.exec(src);
  if (!m) return null;
  var start = m.index + m[0].length - 1;
  return { start: start, end: matchBracket(src, start) };
}

/* عنصرُ خريطةٍ بمفتاحه: `'nsh.x': [` */
function findMapEntry(src, key) {
  var re = new RegExp('([\'"])' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\1\\s*:\\s*\\[');
  var m = re.exec(src);
  if (!m) return null;
  var start = m.index + m[0].length - 1;
  return { start: start, end: matchBracket(src, start) };
}

/* حقلٌ في العمق الأوّل من مدخل: `key: <قيمة>` — يُرجع موضعَ القيمة */
function findField(src, span, key) {
  var i = span.start + 1, end = span.end - 1, depth = 0;
  while (i < end) {
    i = skipWs(src, i);
    if (i >= end) break;
    var c = src[i];
    if (c === '\'' || c === '"' || c === '`') {
      /* مفتاحٌ مقتبَس كـ`'case': …` — أو نصٌّ قيمةً */
      var j = skipString(src, i);
      var k2 = skipWs(src, j);
      if (depth === 0 && src[k2] === ':' && src.slice(i + 1, j - 1) === key) return valueAt(src, skipWs(src, k2 + 1), end);
      i = j; continue;
    }
    if (c === '{' || c === '[' || c === '(') { depth++; i++; continue; }
    if (c === '}' || c === ']' || c === ')') { depth--; i++; continue; }
    if (depth === 0) {
      var m = /^([A-Za-z_$][\w$]*)\s*:/.exec(src.slice(i, Math.min(end, i + 80)));
      if (m) {
        if (m[1] === key) return valueAt(src, skipWs(src, i + m[0].length), end);
        i += m[0].length; continue;
      }
    }
    i++;
  }
  return null;
}

/* القيمةُ عند موضع: إن كانت نصًّا حرفيًّا (أو نصوصًا موصولةً بـ+)
   أُرجعت بحدودها ومعناها، وإلّا أُرجع `literal: false` */
function valueAt(src, i, limit) {
  var start = i, parts = [], k = i, last = i;
  /* و`null` نصٌّ فارغٌ في الجدول — يُرقَّع إلى نصٍّ، ويُردُّ إلى `null` إن فُرِّغ */
  if (src.startsWith('null', i) && !/[\w$]/.test(src[i + 4] || '')) {
    return { start: i, end: i + 4, value: '', literal: true, wasNull: true };
  }
  for (;;) {
    k = skipWs(src, k);
    var c = src[k];
    if (c !== '\'' && c !== '"') break;
    var j = skipString(src, k);
    parts.push(unescape(src.slice(k + 1, j - 1)));
    last = j;
    k = skipWs(src, j);
    if (src[k] === '+') { k++; continue; }
    /* بعد النصّ فاصلةٌ أو إغلاق — وإلّا فليس نصًّا صِرفًا. والمدى ينتهي
       عند آخر علامةِ اقتباس، فلا يُؤكَل الفراغُ الذي بعدها. */
    if (src[k] === ',' || src[k] === '}' || src[k] === ']') return { start: start, end: last, value: parts.join(''), literal: true };
    break;
  }
  /* قيمةٌ ليست نصًّا: نأخذ مداها إلى الفاصلة في عمقها لنعرف حدَّها */
  var d = 0, e = start;
  while (e < limit) {
    var ch = src[e];
    if (ch === '\'' || ch === '"' || ch === '`') { e = skipString(src, e); continue; }
    if (ch === '{' || ch === '[' || ch === '(') d++;
    else if (ch === '}' || ch === ']' || ch === ')') { if (d === 0) break; d--; }
    else if (ch === ',' && d === 0) break;
    e++;
  }
  return { start: start, end: e, value: null, literal: false };
}

function unescape(s) {
  /* وهروبُ يونيكود (`\u0FD3` — الأقواسُ القرآنيّة في مباحث التفسير) يُفَكّ */
  return s.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, function (_, c) {
    if (c[0] === 'u' && c.length === 5) return String.fromCharCode(parseInt(c.slice(1), 16));
    if (c[0] === 'x' && c.length === 3) return String.fromCharCode(parseInt(c.slice(1), 16));
    var m = { n: '\n', t: '\t', r: '\r', '0': '\0' };
    return m[c] !== undefined ? m[c] : c;
  });
}
function literal(s) {
  return '\'' + String(s).replace(/\\/g, '\\\\').replace(/'/g, '\\\'').replace(/\n/g, '\\n').replace(/\r/g, '') + '\'';
}

/* العنصرُ n في مصفوفةٍ — كائناتُها في عمقها الأوّل */
function nthObject(src, arrSpan, n) {
  var i = arrSpan.start + 1, end = arrSpan.end - 1, count = 0;
  while (i < end) {
    i = skipWs(src, i);
    if (i >= end) break;
    var c = src[i];
    if (c === '{') {
      var e = matchBracket(src, i);
      if (count === n) return { start: i, end: e };
      count++; i = e; continue;
    }
    if (c === '\'' || c === '"' || c === '`') { i = skipString(src, i); continue; }
    if (c === '[' || c === '(') { i = matchBracket(src, i); continue; }
    i++;
  }
  return null;
}

/* استبدالُ قيمةِ حقلٍ نصّيٍّ داخل مدى — يُرجع النصَّ الجديد أو يرمي */
function replaceField(src, span, key, newValue) {
  var f = findField(src, span, key);
  if (!f) throw new Error('لا حقلَ باسم «' + key + '» في المدخل');
  if (!f.literal) throw new Error('حقلُ «' + key + '» ليس نصًّا حرفيًّا — فلا يُرقَّع من الجدول');
  return src.slice(0, f.start) + (newValue === '' && f.wasNull ? 'null' : literal(newValue)) + src.slice(f.end);
}

module.exports = {
  skipWs: skipWs, skipString: skipString, matchBracket: matchBracket,
  findEntryById: findEntryById, findArrayVar: findArrayVar, findMapEntry: findMapEntry,
  findField: findField, nthObject: nthObject, replaceField: replaceField, literal: literal
};
