/* ============================================================
   📦 دفعاتُ الدفتر — إخراجُ الأسئلةِ للمدقّق، وردُّ جوابِه إلى مكانه
   ============================================================
   ⚖️ **ولِمَ دفعاتٌ؟** ٤٥٨ جوابًا لا تُراجَع في جلسةٍ ولا تُقرَأ بعينٍ
   واحدة. فالنصُّ الواحدُ (الموضوع) دفعةٌ: ٨ حصصٍ و٣٥ جوابًا تُراجَع
   وتُعرَض على المالكِ ثمّ تُقفَل.

   ▶️ node tools/daftar-batch.js list              النصوصُ وأحوالُها
      node tools/daftar-batch.js pick "كرم ومروءة" ملفُّ الدفعةِ للمدقّق
      node tools/daftar-batch.js merge <file>      ردُّ المراجَعةِ إلى الأجوبة
      node tools/daftar-batch.js merge <file> --dry  عرضٌ بلا كتابة

   ⛔ **ولا يُحرَّر `school-mudhakkira-tawjih.js` بيد** (§٣ الثابت ١):
      هذه تكتب في `knowledge/tawjih/answers-*.json` وحدَها، ثمّ:
      `python3 tools/tawjih-notebook.py --emit`
   ============================================================ */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..');
var APS = { '11-s1': 'answers-g11-s1.json', '12-s1': 'answers-g12-s1.json' };
var LIMIT = { a: 25, aMax: 45, note: 80 };

function sessions() {
  var w = {}, ctx = { window: w }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'), 'utf8'), ctx);
  return w.FRSAN_MUDHAKKIRA_TAWJIH.SESSIONS;
}
function ansPath(key) { return path.join(ROOT, 'knowledge', 'tawjih', APS[key]); }
function loadAns(key) { return JSON.parse(fs.readFileSync(ansPath(key), 'utf8')); }
function words(t) { return (String(t || '').match(/[ء-ْ]+/g) || []).length; }

/* 📚 النصوصُ (المواضيع) وأحوالُها — أيُّها رُوجِع وأيُّها ينتظر */
function list() {
  var S = sessions(), rows = {};
  Object.keys(S).forEach(function (key) {
    /* 🎫 والمعذورُ ليس طويلًا: سؤالٌ متعدّدُ المطاليبِ عذرُه في `long` */
    var A = fs.existsSync(ansPath(key)) ? loadAns(key) : {};
    S[key].forEach(function (h) {
      var rec = A[h.id] || { qs: [] };
      var k = key + ' · ' + (h.mawdoo3 || '—');
      var r = rows[k] = rows[k] || { key: key, mawdoo3: h.mawdoo3, hissas: 0, qs: 0, long: 0, done: 0, noAns: 0, excused: 0 };
      r.hissas++;
      (h.qs || []).forEach(function (q, i) {
        r.qs++;
        if (!String(q.a || '').trim()) { r.noAns++; return; }
        if (words(q.a) <= LIMIT.a) { r.done++; return; }
        if (String(((rec.qs || [])[i] || {}).long || '').trim()) { r.excused++; r.done++; return; }
        r.long++;
      });
    });
  });
  Object.keys(rows).forEach(function (k) {
    var r = rows[k];
    console.log((r.long ? '✗ ' : '✓ ') + k + ' — ' + r.hissas + ' حصّة · ' + r.qs + 'س · ' +
      'طويلٌ ' + r.long + ' · قصيرٌ ' + r.done +
      (r.excused ? ' (منها ' + r.excused + ' معذورٌ بتعدُّدِ المطاليب)' : '') +
      (r.noAns ? ' · بلا جواب ' + r.noAns : ''));
  });
}

/* 📤 ملفُّ دفعةٍ للمدقّق: سؤالٌ وجوابُه المطوَّلُ ونوتتُه إن كانت */
function pick(mawdoo3, out) {
  var S = sessions(), batch = [];
  Object.keys(S).forEach(function (key) {
    var A = fs.existsSync(ansPath(key)) ? loadAns(key) : {};
    S[key].forEach(function (h) {
      if (h.mawdoo3 !== mawdoo3) return;
      var rec = A[h.id] || { qs: [] };
      (h.qs || []).forEach(function (q, i) {
        var src = (rec.qs || [])[i] || {};
        batch.push({
          id: h.id, n: q.n || (i + 1), i: i, tanawul: h.tanawul, page: h.page,
          q: q.q, lead: q.lead || '', a: q.a || '', note: src.note || '',
          len: words(q.a)
        });
      });
    });
  });
  if (!batch.length) { console.error('⛔ لا حصصَ لهذا الموضوع: ' + mawdoo3); process.exit(1); }
  fs.writeFileSync(out, JSON.stringify(batch, null, 1));
  console.log('📤 ' + batch.length + ' سؤالًا ← ' + out +
    ' · معدّلُ الطول ' + Math.round(batch.reduce(function (a, b) { return a + b.len; }, 0) / batch.length) + ' كلمة');
}

/* 📥 ردُّ المراجَعة: الجوابُ القصيرُ مكانَه، والمطوَّلُ نوتةَ معلّمٍ إن لم تكن */
function merge(file, dry) {
  var rev = JSON.parse(fs.readFileSync(file, 'utf8'));
  var S = sessions(), byId = {};
  Object.keys(S).forEach(function (key) {
    S[key].forEach(function (h) { byId[h.id] = key; });
  });
  /* 🗂️ ونصوصُ الأسئلةِ من السجلِّ — تُبنى بها الحصّةُ الجديدةُ في ملفِّ الأجوبة */
  var qsOf = {};
  Object.keys(S).forEach(function (key) {
    S[key].forEach(function (h) { qsOf[h.id] = h; });
  });
  var loaded = {}, n = 0, bad = [], seenIn = {};
  rev.forEach(function (r) {
    var key = byId[r.id];
    if (!key) { bad.push(r.id + ': حصّةٌ لا وجودَ لها'); return; }
    /* ⚖️ **والسؤالُ متعدّدُ المطاليبِ يُعذَر** (٢٠٢٦-٠٩-١٧): «اذكرْ خمسةَ
       أغراضٍ» جوابُه خمسةٌ، وحذفُ واحدٍ منها إفقارٌ لا اختصار (§١ من
       دستورِ المدقّق: لا يُحذَف ما يُطلَب في الامتحان).
       ⛔ **والعذرُ بنصِّه لا بالسكوت**: يُكتَب في `long` سببُه، وسقفُه
       ٤٥ كلمةً — وما جاوزَه فليس تعدُّدَ مطاليبَ بل إطنابًا. */
    var wa = words(r.a);
    if (wa > LIMIT.a && !String(r.long || '').trim()) {
      bad.push(r.id + '#' + r.n + ': جوابٌ ' + wa + ' كلمةً بلا عذرٍ في `long`'); return;
    }
    if (wa > LIMIT.aMax) { bad.push(r.id + '#' + r.n + ': جوابٌ ' + wa + ' كلمةً — فوقَ العذر'); return; }
    if (!String(r.a || '').trim()) { bad.push(r.id + '#' + r.n + ': جوابٌ فارغ'); return; }
    if (words(r.note) > LIMIT.note) { bad.push(r.id + '#' + r.n + ': نوتةٌ ' + words(r.note) + ' كلمة'); return; }
    var A = loaded[key] = loaded[key] || loadAns(key);
    /* ➕ **وحصّةٌ لم تُحَلَّ بعدُ تُنشَأ** (٢٠٢٦-٠٩-١٧): إصلاحُ التصنيفِ
       أخرجَ أسئلةً لم تكن معروفةً فلا سجلَّ لها في ملفِّ الأجوبة — فلا
       يُرَدُّ جوابُها لأنّ البيتَ لم يُبنَ بعد، بل يُبنى البيت. */
    var rec = A[r.id];
    if (!rec) {
      var hh = qsOf[r.id];
      if (!hh) { bad.push(r.id + ': حصّةٌ لا وجودَ لها في السجلّ'); return; }
      rec = A[r.id] = { page: hh.page, mawdoo3: hh.mawdoo3, tanawul: hh.tanawul, qs: [] };
    }
    /* ⚖️ **والمقابلةُ بالموضعِ لا بالرقم** (مراجعةُ ٢٠٢٦-٠٩-١٧): رقمُ السؤالِ
       يتكرّر في الحصّةِ الواحدةِ (قراءتانِ لصفحةٍ واحدةٍ تُخرِجان «١» مرّتَين)،
       فالمقابلةُ به تكتبُ المراجعاتِ كلَّها في أوّلِ سؤالٍ وتترك ما بعدَه
       على حالِه — وقعَ فعلًا في «وقفة على السور» فبقيَ ١١ جوابًا طويلًا.
       ✅ فالموضعُ داخلَ الحصّةِ هو المفتاح، وهو ترتيبُ المخرَجِ نفسِه. */
    var pos = (r.i != null) ? r.i : (seenIn[r.id] = (seenIn[r.id] == null ? 0 : seenIn[r.id] + 1));
    if (r.i != null) seenIn[r.id] = r.i;
    /* ⚠️ **ونصُّ السؤالِ يُؤخَذ من السجلِّ دائمًا** (٢٠٢٦-٠٩-١٧): ملفُّ
       الأجوبةِ كُتِبَ حين كان التصنيفُ غيرَ ما هو اليوم، فترتيبُ صفوفِه
       قد يخالف ترتيبَ الحصّة — فلو أُبقيَ نصُّه القديمُ لصارَ الصفُّ
       جوابًا جديدًا على سؤالٍ قديم، ثمّ يسقط عند التوليدِ لاختلافِ النصّ
       (وقعَ في أربعةِ أسئلةٍ فعلًا). ✅ فالسجلُّ هو الحَكَم: `q` منه. */
    var src = ((qsOf[r.id] || {}).qs || [])[pos];
    if (!src) { bad.push(r.id + '#' + r.n + ': سؤالٌ ليس في السجلّ'); return; }
    while (rec.qs.length <= pos) rec.qs.push({ n: rec.qs.length + 1, q: '', a: '' });
    var it = rec.qs[pos];
    it.n = r.n;
    it.q = src.q;
    if (!it.note && it.a && words(it.a) > words(r.a)) it.note = it.a;   /* المطوَّلُ نوتةً */
    if (r.note) it.note = r.note;
    it.a = r.a;
    if (r.fix) it.fix = r.fix;
    if (r.long) it.long = r.long;
    n++;
  });
  if (bad.length) {
    console.error('⛔ رُدَّت ' + bad.length + ' مراجعةً:');
    bad.slice(0, 12).forEach(function (b) { console.error('   · ' + b); });
    if (!n) process.exit(1);
  }
  if (dry) { console.log('🔎 (تجربةٌ بلا كتابة) ' + n + ' جوابًا يصلح'); return; }
  Object.keys(loaded).forEach(function (key) {
    fs.writeFileSync(ansPath(key), JSON.stringify(loaded[key], null, 1) + '\n');
  });
  console.log('📥 ' + n + ' جوابًا رُدَّ إلى ' + Object.keys(loaded).map(function (k) { return APS[k]; }).join(' · '));
  console.log('▶️ ثمّ: python3 tools/tawjih-notebook.py --emit');
}

var a = process.argv.slice(2), cmd = a[0];
if (cmd === 'list') list();
else if (cmd === 'pick') pick(a[1], a[2] || '/tmp/daftar-batch.json');
else if (cmd === 'merge') merge(a[1], a.indexOf('--dry') >= 0);
else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
