/* ============================================================
   📗 دفعاتُ حلِّ الكتاب — إخراجُ التمارين للمدقّق، وردُّ جوابِه إلى مكانه
   ============================================================
   ⚖️ **وحلُّ الكتابِ غيرُ الدفتر**: أسئلتُه من الكتابِ المقرَّر (`seen`)
   وحلُّه من عندنا (`by: فرسان العربية`) — فالتقصيرُ مأذونٌ فيه كالدفتر،
   ⛔ لكنّ **الطولَ ليس عيبًا في كلِّ موضع**:
     • `insha: true` — نموذجُ مقالٍ، فطولُه مطلوب.
     • **تعدادٌ** (إعرابُ ستِّ كلماتٍ · عشرةُ مترادفات) — حذفُ بندٍ إفقار.
     • **وسؤالٌ يطلب التفصيلَ بنصِّه** («اشرحْ شرحًا وافيًا») — طولُه جوابُه.
   ✅ **فالمقصودُ متنٌ متّصلٌ طويلٌ لا تعدادَ فيه** — وهو ما يُقاس هنا.

   ⚠️ **والملفُّ يُحرَّر بيد** (ليس في قائمةِ المولَّدِ §٣ الثابت ١)، فالردُّ
   **تبديلُ نصِّ الجوابِ في موضعِه بعينِه** — لا إعادةَ توليدٍ تمحو التعليقات.

   ▶️ node tools/solutions-batch.js list
      node tools/solutions-batch.js pick a10-wasiyya <ملفّ>
      node tools/solutions-batch.js merge <ملفّ> [--dry]
   ============================================================ */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..');
var SRC = path.join(ROOT, 'alsad/data/school-solutions.js');
var LIMIT = { a: 25, aMax: 60, note: 80 };

function load() {
  var w = {}, ctx = { window: w }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(SRC, 'utf8'), ctx, { filename: 'school-solutions.js' });
  return w.FRSAN_SCHOOL_SOLUTIONS;
}
function words(t) { return (String(t || '').match(/[ء-ْ]+/g) || []).length; }
/* 🔢 عددُ بنودِ الجواب — سطرًا أو فاصلَ «·» أو ترقيمًا عربيًّا */
function parts(a) {
  var t = String(a || '');
  return Math.max(
    t.split('\n').filter(function (x) { return x.trim(); }).length,
    (t.match(/ · /g) || []).length + 1,
    (t.match(/[١٢٣٤٥٦٧٨٩][)\-–]/g) || []).length);
}
/* 📏 سؤالٌ يطلب التفصيلَ بنصِّه — فطولُ جوابِه مطلوبٌ لا حشو */
var WANTS_LONG = /(وافي|مفصَّ|مفصل|بالتفصيل|اشرح|حلِّل|حلل |وازِن|وازن |قارن)/;
function candidate(it) {
  if (it.insha) return false;
  if (words(it.a) <= LIMIT.a) return false;
  if (parts(it.a) >= 3) return false;
  if (WANTS_LONG.test(String(it.q || ''))) return false;
  return true;
}

function list() {
  var S = load(), rows = [];
  S.SETS.forEach(function (s) {
    var n = 0, cand = 0, long = 0;
    s.tamarin.forEach(function (t) {
      t.items.forEach(function (it) { n++; if (words(it.a) > LIMIT.a) long++; if (candidate(it)) cand++; });
    });
    rows.push({ id: s.id, book: s.book, n: n, long: long, cand: cand });
  });
  rows.sort(function (a, b) { return b.cand - a.cand; });
  rows.forEach(function (r) {
    console.log((r.cand ? '✗ ' : '✓ ') + r.id + ' (' + r.book + ') — ' + r.n + ' بندًا · طويلٌ ' + r.long +
      ' · **مرشَّحٌ للتقصير ' + r.cand + '**');
  });
  console.log('— المجموع: ' + rows.reduce(function (a, r) { return a + r.cand; }, 0) + ' بندًا مرشَّحًا من ' +
    rows.reduce(function (a, r) { return a + r.n; }, 0));
}

/* 📦 ويُؤخَذ في الدفعةِ الواحدةِ جملةُ مجموعاتٍ بفاصلةٍ — فالمتبقّي بنودٌ
   متفرّقةٌ في مجموعاتٍ صغيرة، ودفعةٌ لكلِّ واحدةٍ إسرافٌ في الطريق. */
function pick(setIds, out) {
  var S = load(), ids = String(setIds || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  var batch = [];
  ids.forEach(function (setId) {
    var s = S.byId(setId);
    if (!s) { console.error('⛔ لا مجموعةَ بهذا المعرّف: ' + setId); process.exit(1); }
    s.tamarin.forEach(function (t, ti) {
      t.items.forEach(function (it, ii) {
        if (!candidate(it)) return;
        batch.push({ set: s.id, t: ti, i: ii, page: t.page, nass: String(t.nass || '').slice(0, 300),
          q: it.q, a: it.a, len: words(it.a) });
      });
    });
  });
  if (!batch.length) { console.error('✅ لا مرشَّحَ في ' + setIds); process.exit(0); }
  fs.writeFileSync(out, JSON.stringify(batch, null, 1));
  console.log('📤 ' + batch.length + ' بندًا ← ' + out + ' · معدّلُ الطول ' +
    Math.round(batch.reduce(function (a, b) { return a + b.len; }, 0) / batch.length) + ' كلمة');
}

/* 🔎 **فهرسُ نصوصِ الأجوبةِ في الملفِّ بمواضعِها** — لأنّ الردَّ تبديلُ
   نصٍّ في موضعِه. ويُبنى بتقويمِ كلِّ حرفيّةٍ نصّيّةٍ بعد `a:` فيُقابَل
   نصُّها المقوَّمُ بالقيمةِ المطلوبة، فلا يُخطئ الهربَ ولا الاقتباسَ. */
function answerIndex(src) {
  var idx = {}, re = /\ba:\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g, m;
  while ((m = re.exec(src))) {
    var val;
    try { val = vm.runInNewContext('(' + m[1] + ')'); } catch (e) { continue; }
    (idx[val] = idx[val] || []).push({ start: m.index + m[0].length - m[1].length, end: m.index + m[0].length });
  }
  return idx;
}
function jsStr(t) {
  /* ⚠️ وفاصلا السطرِ الخفيّان (U+2028/29) يكسران حرفيّةَ JS — فيُهرَبان */
  return JSON.stringify(String(t))
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

function merge(file, dry) {
  var rev = JSON.parse(fs.readFileSync(file, 'utf8'));
  var S = load(), src = fs.readFileSync(SRC, 'utf8'), idx = answerIndex(src);
  var edits = [], bad = [];
  rev.forEach(function (r) {
    var s = S.byId(r.set), t = s && s.tamarin[r.t], it = t && t.items[r.i];
    if (!it) { bad.push(r.set + '#' + r.t + '/' + r.i + ': بندٌ لا وجودَ له'); return; }
    var wa = words(r.a);
    if (!String(r.a || '').trim()) { bad.push(r.set + '#' + r.t + '/' + r.i + ': جوابٌ فارغ'); return; }
    if (wa > LIMIT.a && !String(r.long || '').trim()) {
      bad.push(r.set + '#' + r.t + '/' + r.i + ': ' + wa + ' كلمةً بلا عذرٍ في `long`'); return;
    }
    if (wa > LIMIT.aMax) { bad.push(r.set + '#' + r.t + '/' + r.i + ': ' + wa + ' كلمةً — فوقَ العذر'); return; }
    if (words(r.note) > LIMIT.note) { bad.push(r.set + '#' + r.t + '/' + r.i + ': نوتةٌ ' + words(r.note) + ' كلمة'); return; }
    var hits = idx[it.a] || [];
    if (hits.length !== 1) { bad.push(r.set + '#' + r.t + '/' + r.i + ': مواضعُ النصِّ ' + hits.length + ' — لا يُبدَّل إلّا الواحد'); return; }
    /* 📝 والمطوَّلُ يصير نوتةَ معلّمٍ إن لم يكتبْ لها المدقّقُ نصًّا */
    var note = String(r.note || '').trim() || String(it.a).trim();
    edits.push({ at: hits[0], a: r.a, note: note, fix: r.fix || '', long: r.long || '' });
  });
  if (bad.length) {
    console.error('⛔ رُدَّت ' + bad.length + ' مراجعةً:');
    bad.slice(0, 12).forEach(function (b) { console.error('   · ' + b); });
    if (!edits.length) process.exit(1);
  }
  if (dry) { console.log('🔎 (تجربةٌ بلا كتابة) ' + edits.length + ' بندًا يصلح'); return; }
  /* ⚠️ ويُبدَّل من آخرِ الملفِّ إلى أوّلِه — وإلّا أزاحَ كلُّ تبديلٍ ما بعدَه */
  edits.sort(function (x, y) { return y.at.start - x.at.start; });
  edits.forEach(function (e) {
    var tail = jsStr(e.a) + ', note: ' + jsStr(e.note) +
      (e.long ? ', long: ' + jsStr(e.long) : '') + (e.fix ? ', fix: ' + jsStr(e.fix) : '');
    src = src.slice(0, e.at.start) + tail + src.slice(e.at.end);
  });
  fs.writeFileSync(SRC, src);
  console.log('📥 ' + edits.length + ' بندًا رُدَّ إلى ' + path.relative(ROOT, SRC));
}

/* 📊 إحصاءٌ للحارس — كم بندًا ما زال متنًا متّصلًا طويلًا */
function stats() {
  var S = load(), n = 0, cand = 0, long = 0, noNote = 0;
  S.SETS.forEach(function (s) {
    s.tamarin.forEach(function (t) {
      t.items.forEach(function (it) {
        n++;
        if (words(it.a) > LIMIT.a) long++;
        if (candidate(it)) cand++;
        if (words(it.a) <= LIMIT.a && !it.note && !it.insha) noNote++;
      });
    });
  });
  return { items: n, cand: cand, long: long };
}
module.exports = { stats: stats, LIMIT: LIMIT };
if (require.main !== module) return;

var a = process.argv.slice(2), cmd = a[0];
if (cmd === 'list') list();
else if (cmd === 'pick') pick(a[1], a[2] || '/tmp/sol-batch.json');
else if (cmd === 'merge') merge(a[1], a.indexOf('--dry') >= 0);
else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
