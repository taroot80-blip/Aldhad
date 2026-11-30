#!/usr/bin/env node
/* ============================================================
   🤖 حارسُ أجوبةِ مذكّرةِ القسم — المولَّدةِ بإذنِ المالك
   ============================================================
   `node tools/check-tawjih-answers.js`

   أمرُ المالك ٢٠٢٦-٠٩-١٥: «أريدك بالذكاء الاصطناعيِّ تحلَّ مذكّرةَ
   القسمِ للصفِّ الثاني عشر، وتُبقي خيارَ التحرير حتى يعدّل المعلّمُ على
   الجواب يدويًّا إن لزم، وتضع وسمًا صريحًا بأنّ الجوابَ مولَّدٌ بالذكاء
   الاصطناعيّ، وهذا الوسمُ يظهر فقط عند المعلّمِ أثناءَ التحضير، ولا
   يظهر للطالبِ أو داخلَ العرضِ التقديميِّ للدرس… وكسرُ القاعدةِ مستثنًى
   **فقط لحلِّ المذكّرة** دون سائرِ محتوياتِ المنصّة».

   فيحرس ههنا أربعة:
     ١) **المحلُّ محصورٌ**: لا وسمَ `ai` إلّا في مذكّرةِ التوجيهِ للصفِّ
        الثاني عشر — فلا يتسرّب الاستثناءُ إلى بنكٍ ولا إلى صفٍّ آخر.
     ٢) **لا جوابَ بلا سؤالِه**: كلُّ جوابٍ في ملفِّ الأجوبةِ مقرونٌ بنصِّ
        سؤالِه، ويُقابَل بنصِّه في السجلّ — فإن تبدّلت القراءةُ بانَ.
     ٣) **وكلُّ موسومٍ له جوابٌ** — فلا وسمَ على فراغ.
     ٤) **والتغطيةُ سقفٌ يصعد ولا ينزل**: من حذفَ جوابًا خفَّضها فرُدَّ
        عليه (نظيرُ `check-moe-sources.js`).
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

/* 📊 أرضيّةُ التغطيةِ — تُرفَع في الدفعةِ التي ترفع العددَ ولا تُخفَض */
const FLOOR = 481;

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };

function load() {
  const w = { window: null };
  global.window = w;
  eval(fs.readFileSync(path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'), 'utf8'));
  return w.FRSAN_MUDHAKKIRA_TAWJIH;
}
/* ⚚ **ويُطرَح نصُّ الآيةِ وموضعُها من المقابلة**: مقابلةُ المصحفِ تختار
   شطرًا أطولَ أو أقصرَ بين تشغيلٍ وآخرَ لتشابهِ الشطور — فتُقابَل
   **هيكلُ السؤالِ** دونَ ما بين القوسَين المزخرفَين (نظيرُ `_norm` في
   `tools/tawjih-notebook.py`، ولا يفترقان). */
const norm = (t) => String(t || '')
  .replace(/\uFD3F[^\uFD3E]*\uFD3E/g, ' ◇ ')
  .replace(/\uFD3E[^\uFD3F]*\uFD3F/g, ' ◇ ')
  .replace(/\[[^\]]*\]/g, ' ')
  .replace(/[\u064B-\u0652\u0670\u06DD\uFE3F\uFE40]/g, '').replace(/\s+/g, ' ').trim();

const T = load();
const APATH = 'knowledge/tawjih/answers-g12-s1.json';
const A = fs.existsSync(path.join(ROOT, APATH))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, APATH), 'utf8')) : {};

/* ١) المحلُّ محصورٌ: الثاني عشرَ من مذكّرةِ التوجيهِ لا غير */
let tagged = 0, taggedElsewhere = 0, total12 = 0;
Object.keys(T.SESSIONS).forEach((k) => {
  T.SESSIONS[k].forEach((h) => {
    (h.qs || []).forEach((q) => {
      /* 📒 **والإذنُ صار للحادي عشرَ أيضًا** (أمرُ المالك ٢٠٢٦-٠٩-١٥:
         «الآن كما حلَّيتَ مذكّرةَ القسمِ ١٢ حُلَّ ١١») — والمحلُّ محصورٌ
         في مذكّرةِ التوجيهِ لهذين الصفَّين لا يتعدّاهما. */
      if (k === '12-s1' || k === '11-s1') { total12++; if (q.ai) tagged++; }
      else if (q.ai) taggedElsewhere++;
    });
  });
});
ok(taggedElsewhere === 0, '⛔ وسمُ الذكاء الاصطناعيِّ خارجَ الثاني عشر — والإذنُ محصورٌ فيه (' + taggedElsewhere + ')');
{
  /* ولا يتسرّب إلى بنوكِ الأسئلة (§٣-٦-ب: لا يُؤلَّف سؤالٌ من عندنا) */
  const banks = fs.readdirSync(path.join(ROOT, 'banks')).filter((f) => /\.js$/.test(f));
  const bad = banks.filter((f) => /"ai"\s*:|'\s*ai\s*'\s*:|\bai:\s*(1|true)/.test(
    fs.readFileSync(path.join(ROOT, 'banks', f), 'utf8')));
  ok(!bad.length, '⛔ وسمُ الذكاء الاصطناعيِّ في بنكِ أسئلة: ' + bad.join(' · '));
}

/* ٢+٣) كلُّ جوابٍ مقرونٌ بسؤالِه، وكلُّ موسومٍ له جواب */
let mismatch = [], empty = [], inFile = 0;
const AA = ['12-s1', '11-s1'].map((k) => ({
  k: k,
  rec: fs.existsSync(path.join(ROOT, 'knowledge/tawjih/answers-g' + k.slice(0, 2) + '-s1.json'))
    ? JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge/tawjih/answers-g' + k.slice(0, 2) + '-s1.json'), 'utf8')) : {},
}));
AA.forEach(({ k, rec: A }) => (T.SESSIONS[k] || []).forEach((h) => {
  const rec = A[h.id];
  (h.qs || []).forEach((q, i) => {
    if (q.ai && !String(q.a || '').trim()) empty.push(h.id + '#' + (i + 1));
    if (!rec) return;
    const it = (rec.qs || [])[i];
    if (!it || !String(it.a || '').trim()) return;
    inFile++;
    if (norm(it.q) !== norm(q.q)) mismatch.push(h.id + '#' + (i + 1));
  });
}));
ok(!mismatch.length, '⛔ جوابٌ لا يطابق نصُّ سؤالِه ما في السجلّ (' + mismatch.length + '): ' + mismatch.slice(0, 6).join(' · '));
ok(!empty.length, '⛔ سؤالٌ موسومٌ بلا جواب (' + empty.length + '): ' + empty.slice(0, 6).join(' · '));
ok(inFile === tagged, '⛔ ما في ملفِّ الأجوبةِ (' + inFile + ') لا يساوي ما وُسِمَ في السجلّ (' + tagged + ') — أعِدْ `--emit`');

/* ٤) التغطيةُ سقفٌ يصعد */
ok(tagged >= FLOOR, '⛔ التغطيةُ نزلت: ' + tagged + ' وكانت ' + FLOOR + ' — والسقفُ يصعد ولا ينزل');
if (tagged > FLOOR) console.log('  ⬆️ ارتفعت التغطيةُ إلى ' + tagged + ' — ارفعِ `FLOOR` في هذا الملفِّ بالدفعةِ نفسِها.');

/* ٥) والوسمُ لا يخرج إلى الطالبِ ولا إلى العرض */
{
  const mu = fs.readFileSync(path.join(ROOT, 'alsad/assets/mu3allim.js'), 'utf8');
  const i0 = mu.indexOf('function qsEditorHtml');
  const ed = mu.slice(i0, mu.indexOf('function nbOrSelHtml', i0) > i0 ? mu.indexOf('function nbOrSelHtml', i0) : i0 + 4000);
  ok(/ai-tag/.test(mu.slice(mu.indexOf('function planRowHtml'), mu.indexOf('function planRowHtml') + 1800)),
     '⛔ لا وسمَ في سطرِ السؤالِ بمحرِّرِ التحضير');
  /* ⛔ **ولا يسقط الوسمُ في الطريق**: `deckItemsOf` تُغذّي المحرِّرَ،
     فإن لم تحمل `ai` غابَ الوسمُ عن كلِّ سؤال (وقعَ ٢٠٢٦-٠٩-١٥). */
  ok(/q: x\.q, a: x\.a \|\| '', ai: !!x\.ai,/.test(mu),
     '⛔ `deckItemsOf` لا تحمل وسمَ الذكاء الاصطناعيِّ إلى المحرِّر');
  /* ⚖️ **وموضعان لا ثلاثة**: رسمُه في سطرِ السؤال، ونزعُه عند التحرير —
     وكلاهما في محرِّرِ التحضير. ⛔ ولا ثالثَ له في المنصّة. */
  ok(mu.split('ai-tag').length - 1 === 2, '⛔ وسمُ `ai-tag` في غيرِ موضعَيه — وموضعُه التحضيرُ وحدَه');
  const i1 = mu.indexOf('function deckHtml');
  const deck = mu.slice(i1, mu.indexOf('function deckPosKey', i1) > i1 ? mu.indexOf('function deckPosKey', i1) : i1 + 60000);
  ok(!/ai-tag/.test(deck) && !/\bit\.ai\b/.test(deck), '⛔ الوسمُ تسرّبَ إلى العرضِ التقديميّ');
  const i2 = mu.indexOf('function notebookBody');
  const nb = mu.slice(i2, i2 + 12000);
  ok(!/ai-tag/.test(nb), '⛔ الوسمُ تسرّبَ إلى ورقةِ المذكّرةِ المطبوعة');
  ok(/fromNb: true, nbNo: x\.n/.test(mu) && /q: x\.q, a: x\.a \|\| ''/.test(mu),
     '⛔ جوابُ مذكّرةِ القسمِ لا يبلغ العرض');
  ok(/if \(String\(list\[i\]\.a \|\| ''\) !== el\.value\.trim\(\)\) \{\s*list\[i\]\.ai = false;/.test(mu) &&
     /var tg0 = row0 \? row0\.querySelector\('\.ai-tag'\) : null;\s*if \(tg0\) tg0\.remove\(\);/.test(mu),
     '⛔ تحريرُ المعلّمِ للجوابِ لا يرفع الوسمَ عنه — سجلًّا وشاشةً');
}

console.log((fail ? '⛔' : '✅') + ' حارسُ أجوبةِ المذكّرة: ' + AR(pass) + ' نجحت، ' + AR(fail) + ' أخفقت' +
            ' · موسومةٌ ' + AR(tagged) + ' من ' + AR(total12));
process.exit(fail ? 1 : 0);
