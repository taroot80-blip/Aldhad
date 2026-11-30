/* ============================================================
   🧹 كنسُ الدفتر — كلُّ حصّةٍ تُقاس قبل أن تُعرَض
   ============================================================
   ⚖️ **لِمَ؟** حرّاسُنا يفحصون الشيفرةَ لا مخرجاتِها؛ فخطأٌ في
   التخريجِ يظهر في مئةِ حصّةٍ ولا يوقظُ حارسًا. وهذه تبني كلَّ
   حصّةٍ من `school-mudhakkira-tawjih.js` وتقيسها بأربعةِ موازين:
     ① التخريج  — أحرفُ عرضٍ · تطويلٌ · كلماتٌ مبتورةٌ · مسافةٌ قبل ترقيم
     ② التصنيف  — عنوانٌ · شرحٌ · سؤالٌ · جدولٌ (`k` في الكتلة)
     ③ الجواب   — أموجودٌ؟ أمنقولٌ أم منّا (`ai`)؟
     ④ البساطة  — طولُ الجواب وطولُ جملِه ومفرداتُه (ابنُ سبعةَ عشرَ يفهمُه؟)

   ▶️ node tools/sweep-daftar.js            جدولُ الحصصِ كلِّها
      node tools/sweep-daftar.js --bad      ما فيه خللٌ وحدَه
      node tools/sweep-daftar.js --json     للأدواتِ لا للعين
   ============================================================ */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..');

/* 📥 تحميلُ ملفَّي البياناتِ في نافذةٍ وهميّة */
function load() {
  var w = {}, ctx = { window: w }; vm.createContext(ctx);
  ['alsad/data/school-mudhakkira-tawjih.js', 'alsad/data/school-mudhakkira.js']
    .forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); });
  return w;
}

/* ✂️ **شظايا الكلمةِ المبتورة** — دقّةٌ لا سعة (مراجعةُ ٢٠٢٦-٠٩-١٧)
   ⚖️ عدُّ كلِّ كلمةٍ من حرفَين بترًا يُخطئ كثيرًا: «ضعْ» و«خذْ» و«قلْ»
   كلماتٌ تامّة. فلا يُعَدُّ بترًا إلّا ما كان **لاحقةً أو سابقةً**
   انفصلت عن كلمتِها: «مختلف ة» · «سياق ات» · «با لحديث» · «ماذ ا».
   📌 **وهو حدٌّ أدنى لا أقصى**: «الخ بر» يفوتُه، فالرقمُ أقلُّ من الواقع. */
var SUFFIX = /^(ة|ات|ية|ين|ون|ان|تان|ا|ًا|هُ)$/;
var PREFIX = /^(ال|بال|وال|فال|كال|لل|با|فا|و|ف|ا|ل)$/;

var AR = '\u0621-\u064A';
var RE = {
  /* ⚖️ **وليس كلُّ حرفِ عرضٍ خللًا** (مراجعةُ ٢٠٢٦-٠٩-١٧): ﴿ ﴾ و ﷺ
     مقصودةٌ في متنِنا — ١٤٣ و١٤٢ و٢٩ موضعًا — فتُستثنى، وإلّا صارَ
     المقياسُ يشكو من صوابٍ ويُغرِق الخللَ الحقيقيّ. */
  pres: /[\uFB50-\uFD3D\uFD40-\uFDF9\uFDFB-\uFDFF\uFE70-\uFEFF]/g,
  /* ⚖️ **والتطويلُ ههنا فراغُ إجابةٍ لا فسادَ ترميز**: «القداح: ـــ» سطرٌ
     يكتب عليه الطالب. فلا يُعَدُّ خللًا إلّا إن كان **داخلَ كلمة**. */
  tatweel: /[\u0621-\u064A]\u0640+[\u0621-\u064A]/g,
  spBefore: /\s+[؟!،.:]/g,                                /* مسافةٌ قبل ترقيم */
  latinGlued: new RegExp('[' + AR + ']\\d|\\d[' + AR + ']', 'g'),
  harakat: /[\u064B-\u0652]/g,
  /* ⚠️ **والحركةُ من الكلمةِ لا فاصلٌ بينها** (مراجعةُ ٢٠٢٦-٠٩-١٧):
     أوّلُ قياسٍ قطعَ الكلمةَ عند كلِّ حركةٍ، فخرجَت ﴿وَنَبْلُوكُمْ﴾ ستَّ
     شظايا وشكا المقياسُ من آيةٍ سليمة. فالكلمةُ حروفٌ وحركاتٌ معًا. */
  arWord: /[\u0621-\u0652]+/g
};

function cut(t) {
  /* الكلماتُ العربيّةُ المتجاورةُ وحدَها — ما فصلَ بينَه ترقيمٌ فليس بترًا */
  var runs = String(t || '').split(/[^\u0621-\u0652\s]+/), n = 0;
  runs.forEach(function (run) {
    var ws = (run.match(RE.arWord) || []).map(function (x) { return x.replace(RE.harakat, ''); });
    if (ws.length < 2) return;
    ws.forEach(function (x, i) {
      if (i > 0 && SUFFIX.test(x)) n++;
      else if (i < ws.length - 1 && PREFIX.test(x)) n++;
    });
  });
  return n;
}

function words(t) { return (String(t || '').match(RE.arWord) || []).length; }
function sentences(t) {
  return String(t || '').split(/[.!؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
}
function count(t, re) { return (String(t || '').match(re) || []).length; }

/* 📏 موازينُ البساطة — أمرُ المالك ٢٠٢٦-٠٩-١٧: «جوابٌ بسيطٌ مباشرٌ لابنِ سبعةَ عشرة» */
/* ⚖️ **والحدُّ ٢٥ كلمةً بأمرِه ٢٠٢٦-٠٩-١٧** («أريدُ الأجوبةَ بسيطةً مباشرة…
   بأسلوبِ وعقلِ طالبٍ عمرُه ١٧»): كان ٤٠ حين كان القياسُ استكشافًا، فلمّا
   صار الحدُّ معيارًا نزلَ إليه — والسقفُ في `daftar-ceilings.json` يُعاد
   ضبطُه مرّةً واحدةً عند تبديلِ المعيار، ثمّ لا ينزل إلّا بإصلاح. */
var LIMIT = { ansWords: 25, sentWords: 20 };

function judgeAnswer(a) {
  var w = words(a), ss = sentences(a);
  var longest = ss.reduce(function (m, s) { return Math.max(m, words(s)); }, 0);
  var bad = [];
  if (!String(a || '').trim()) bad.push('بلا جواب');
  else {
    if (w > LIMIT.ansWords) bad.push('طويل (' + w + ' كلمة)');
    if (longest > LIMIT.sentWords) bad.push('جملة ' + longest + ' كلمة');
  }
  return { words: w, longest: longest, bad: bad };
}

function judgeText(t) {
  var bad = [];
  var p = count(t, RE.pres), tw = count(t, RE.tatweel), c = cut(t),
    sp = count(t, RE.spBefore), lg = count(t, RE.latinGlued);
  if (p) bad.push('أحرفُ عرض ×' + p);
  if (tw) bad.push('تطويل ×' + tw);
  if (c) bad.push('بترٌ ×' + c);
  if (sp) bad.push('مسافةُ ترقيم ×' + sp);
  if (lg) bad.push('رقمٌ ملتصق ×' + lg);
  return bad;
}

/* 🏷️ **التصنيفُ يُراجَع لا يُصدَّق**: كتلةُ `text` وعاءٌ جامعٌ، فيها
   شرحٌ حقيقيٌّ، وفيها فراغُ إجابةٍ في المذكّرةِ («منطق الجاحد:»)،
   وفيها أسئلةٌ لم تُعرَف. فهذه تميّزُها بعلامتَين ظاهرتَين. */
var ASK = /^[-•\s]*(أعرب|استخرج|بيّ?ن|وضّ?ح|اذكر|علّ?ل|ما |مَن |هات|صغ|أكمل|صوّ?ب|عبّ?ر|اشرح|قارن|ضع|استخلص|حدّ?د|كوّ?ن|وظّ?ف|اقرأ|هل )/;
function looksAsk(t) { return ASK.test(String(t || '').trim()); }
function looksBlank(t) {
  var x = String(t || '').trim();
  return x.length < 30 && /[:：]$/.test(x);        /* «منطق الجاحد:» فراغُ إجابة */
}

function run(opts) {
  var w = load(), T = w.FRSAN_MUDHAKKIRA_TAWJIH;
  var rows = [], sum = {
    hissas: 0, qs: 0, ansOurs: 0, ansSrc: 0, noAns: 0,
    blocks: {}, badText: 0, longAns: 0, longSent: 0, clean: 0, misAsk: 0, blank: 0
  };
  Object.keys(T.SESSIONS).forEach(function (key) {
    T.SESSIONS[key].forEach(function (h) {
      sum.hissas++;
      var flags = [], qs = h.qs || [], bl = h.blocks || [];
      bl.forEach(function (b) { sum.blocks[b.k] = (sum.blocks[b.k] || 0) + 1; });

      var tb = 0;
      [h.mawdoo3, h.tanawul].concat(qs.map(function (q) { return q.q; }),
        bl.map(function (b) { return b.t; })).forEach(function (t) {
          if (judgeText(t).length) tb++;
        });
      if (tb) { flags.push('تخريج: ' + tb + ' نصًّا'); sum.badText += tb; }

      var la = 0, ls = 0;
      qs.forEach(function (q) {
        sum.qs++;
        if (q.ai) sum.ansOurs++; else if (String(q.a || '').trim()) sum.ansSrc++;
        var j = judgeAnswer(q.a);
        if (!String(q.a || '').trim()) sum.noAns++;
        if (j.words > LIMIT.ansWords) { la++; sum.longAns++; }
        if (j.longest > LIMIT.sentWords) { ls++; sum.longSent++; }
      });
      var mis = 0, blank = 0;
      bl.forEach(function (b) {
        if (b.k !== 'text') return;
        if (looksAsk(b.t)) mis++; else if (looksBlank(b.t)) blank++;
      });
      if (mis) { flags.push('شرحٌ هو سؤال ×' + mis); sum.misAsk += mis; }
      sum.blank += blank;

      if (la) flags.push('جوابٌ طويل ×' + la);
      if (ls) flags.push('جملةٌ طويلة ×' + ls);
      if (!qs.length && !bl.length) flags.push('حصّةٌ فارغة');
      if (!flags.length) sum.clean++;

      rows.push({
        id: h.id, g: key, page: h.page, mawdoo3: h.mawdoo3, tanawul: h.tanawul,
        qs: qs.length, blocks: bl.length, flags: flags
      });
    });
  });
  return { rows: rows, sum: sum };
}

/* 📤 وتُستعمَل أداةً ووحدةً معًا — فالحارسُ يستدعي `run()` بلا تشغيلِ طرفيّة */
module.exports = { run: run, LIMIT: LIMIT };
if (require.main !== module) return;

var argv = process.argv.slice(2), onlyBad = argv.indexOf('--bad') >= 0;
var r = run();
if (argv.indexOf('--json') >= 0) { console.log(JSON.stringify(r, null, 1)); process.exit(0); }

/* ⛔ **السقفُ ينزل ولا يصعد** (كقاعدةِ عزوِ الوزارة في `CLAUDE.md` §٣-٦-ب):
   من أدخلَ جوابًا طويلًا أو نصًّا مكسورًا رُدَّ عليه، ومن أصلحَ فليُنزِلِ
   السقفَ في الدفعةِ نفسِها — وإلّا لم يُحرَسْ ما أصلح. */
if (argv.indexOf('--check') >= 0) {
  var CEIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'daftar-ceilings.json'), 'utf8'));
  var s0 = r.sum, over = [];
  Object.keys(CEIL).forEach(function (k) {
    if (k.charAt(0) === '_') return;
    if (s0[k] > CEIL[k]) over.push(k + ': ' + s0[k] + ' > ' + CEIL[k]);
    else if (s0[k] < CEIL[k]) console.log('↓ ' + k + ': ' + s0[k] + ' (السقف ' + CEIL[k] + ') — أنزِلِ السقف');
  });
  if (over.length) {
    console.error('⛔ الدفترُ تراجع:\n   · ' + over.join('\n   · '));
    process.exit(1);
  }
  console.log('✅ الدفترُ في سقفِه — ' + Object.keys(CEIL).filter(function (k) { return k.charAt(0) !== '_'; })
    .map(function (k) { return k + '=' + s0[k]; }).join(' · '));
  process.exit(0);
}

console.log('🧹 كنسُ الدفتر — ' + r.sum.hissas + ' حصّةً · ' + r.sum.qs + ' سؤالًا\n');
r.rows.forEach(function (x) {
  if (onlyBad && !x.flags.length) return;
  console.log((x.flags.length ? '✗ ' : '✓ ') + x.id + ' صـ' + x.page + ' · ' +
    (x.tanawul || '—') + ' · ' + x.qs + 'س' +
    (x.flags.length ? '\n    ' + x.flags.join(' · ') : ''));
});
var s = r.sum;
console.log('\n— الخلاصة —');
console.log('حصصٌ سليمةٌ تمامًا: ' + s.clean + ' من ' + s.hissas);
console.log('الكتل: ' + Object.keys(s.blocks).map(function (k) { return k + '=' + s.blocks[k]; }).join(' · '));
console.log('الأجوبة: ' + s.ansOurs + ' منّا · ' + s.ansSrc + ' منقولة · ' + s.noAns + ' بلا جواب');
console.log('الطول: ' + s.longAns + ' جوابًا فوق ' + LIMIT.ansWords + ' كلمة · ' +
  s.longSent + ' فيه جملةٌ فوق ' + LIMIT.sentWords + ' كلمة');
console.log('التخريج: ' + s.badText + ' نصًّا فيه خللُ حروف');
console.log('التصنيف: ' + s.misAsk + ' كتلةَ «شرحٍ» هي سؤالٌ · ' + s.blank + ' كتلةً هي فراغُ إجابةٍ لا شرح');
