/* ============================================================
   بانيةُ بياناتِ المذكّرة — مرآةُ خطّةِ التوزيعِ درسًا درسًا
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩-١٢): «مذكّرةٌ نموذجيّةٌ ومرآةٌ لخطّةِ المنهج —
   عددُ دروسِها كعددِ دروسِ المنهجِ المقسَّمِ على الأسابيعِ الدراسيّة»،
   أسئلتُها موضوعيّةٌ ومقاليّةٌ **وبالأخصِّ من بنوكِ الاختباراتِ السابقة**،
   ولكلِّ درسٍ بلا متنٍ (مسحٌ · تعبيرٌ · خارجيٌّ · اختبارٌ) صفحتُه.

   ⛔ **ولا سؤالَ من عندنا**: كلُّه إمّا من أوراقِ التوجيهِ المفرَّغةِ
   (`school-exam-bank.js`) وإمّا من بنوكِ الوزارةِ (`banks/`) — ومع كلٍّ
   عزوُه. وما لا يُوجَد له سؤالٌ يُترَك فراغًا مُعلَّمًا لا يُملأ بتأليف.

   شغّلْه: node tools/mudhakkira-data.js 11 s1 > out.json
   ============================================================ */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

function load(files) {
  const ctx = { window: {}, console: { log() {}, warn() {}, error() {} } };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  files.forEach(f => {
    try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); }
    catch (e) { console.error('⚠️', f, e.message); }
  });
  return ctx.window;
}

const W = load([
  'data/topics.js', 'data/school-topics.js', 'data/counts.js',
  'banks/alsad.js', 'banks/alsad-thanawi.js',
  'alsad/data/school-registry.js', 'alsad/data/school-plan.js',
  'alsad/data/school-curriculum.js', 'alsad/data/school-outcomes.js',
  'alsad/data/school-solutions.js', 'alsad/data/school-books.js',
  'alsad/data/school-exam-bank.js',
]);

const P = W.FRSAN_SCHOOL_PLAN, XB = W.FRSAN_SCHOOL_EXAM_BANK;
const SOL = W.FRSAN_SCHOOL_SOLUTIONS;
const BANK = [].concat.apply([], Object.keys(W.FRSAN_BANK || {}).map(k => W.FRSAN_BANK[k]));
const TOPICS = (W.FRSAN || {}).topics || [];

/* ميدانُ السؤالِ باسمه — ليُوزَّع على الدروس */
function topicName(id) {
  const t = TOPICS.filter(x => x.id === id)[0];
  return t ? t.name : '';
}
/* تطبيعُ النصِّ للمطابقةِ بالكلمات */
function norm(s) {
  return String(s || '').replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
const STOP = new Set(['في','من','على','الى','عن','ما','هو','هي','التي','الذي','و','أو','ثم','قد','لا','إن','أن','كان','مع','بين','كل','هذا','هذه','درس','الدرس','باب','تدريب','تدريبات','حل','على','النص','نص']);
function words(s) { return norm(s).split(' ').filter(x => x.length > 2 && !STOP.has(x)); }
function score(a, b) {
  const A = new Set(words(a)), B = words(b);
  if (!A.size || !B.length) return 0;
  let hit = 0; B.forEach(w => { if (A.has(w)) hit++; });
  return hit / Math.sqrt(A.size * B.length);
}

/* ============================================================
   أسئلةُ درسٍ: الأولويّةُ لأوراقِ التوجيه، ثمّ لبنوكِ الوزارة
   ============================================================ */
function examQsFor(grade, lesson, majalKey) {
  const all = XB ? XB.itemsFor(grade) : [];
  const key = lesson.d + ' ' + (lesson.n || []).join(' ');
  return all.map(q => {
    let s = score(key, (q.ctx || '') + ' ' + q.q);
    /* موافقةُ المجالِ ترفع، ومخالفتُه تخفض */
    const m = { qiraa: 'fahm', fahm: 'fahm', balagha: 'balagha', nahw: 'nahw',
                ta3beer: 'ta3beer', kharji: 'kharji' }[majalKey];
    if (m && q.topic === m) s += 0.35;
    else if (m && q.topic !== m && q.topic !== 'tharwa') s -= 0.15;
    return { q, s };
  }).filter(x => x.s > 0.12).sort((a, b) => b.s - a.s).map(x => x.q);
}
function bankQsFor(grade, lesson) {
  const key = lesson.d + ' ' + (lesson.n || []).join(' ');
  return BANK.filter(q => +q.grade === +grade)
    .map(q => ({ q, s: score(key, q.q + ' ' + topicName(q.topic)) + 0.3 * score(key, topicName(q.topic)) }))
    .filter(x => x.s > 0.16).sort((a, b) => b.s - a.s).map(x => x.q);
}
function solQsFor(grade, lesson) {
  if (!SOL) return [];
  const key = lesson.d + ' ' + (lesson.n || []).join(' ');
  const out = [];
  (SOL.setsFor(grade) || []).forEach(st => {
    const s = score(key, st.dars || '');
    if (s < 0.2) return;
    (st.tamarin || []).forEach(t => (t.items || []).forEach(it => {
      out.push({ q: it.q, a: it.a || '', insha: !!it.insha, kind: 'maqali',
        src: (SOL.BOOKS[st.book] || {}).name + ' — ص ' + st.pages + ' (' + st.dars + ')' });
    }));
  });
  return out;
}

/* ============================================================
   🔑 **ترتيبُ المذكّرةِ وخلطُ بدائلِها ههنا وحدَه**
   ============================================================
   كان الترتيبُ في بانيةِ Word والخلطُ فيها أيضًا — فلو قرأتِ المنصّةُ
   الأسئلةَ من مكانٍ آخرَ لانحرفَ «س ٣» على الشاشةِ عن «٣» في يدِ
   الطالب. فصار الترتيبُ والخلطُ **في البيانات**: تقرؤهما بانيةُ Word
   والمنصّةُ معًا، فلا مصفوفتان تختلفان.

   ⛔ **ولا يكون الصوابُ (أ) أبدًا**: خلطٌ **ثابتٌ** ببصمةِ معرّفِ
   السؤالِ — فالطبعتان تتطابقان، ولا يُعرَف الجوابُ بموضعِه. */
function shuffledOpts(q) {
  var opts = (q.opts || []).filter(Boolean);
  if (q.a && opts.indexOf(q.a) < 0) opts = [q.a].concat(opts);
  opts = opts.slice(0, 4);
  if (opts.length < 2) return opts;
  var key = String(q.id || q.q).slice(0, 60), seed = 0;
  for (var i = 0; i < key.length; i++) seed += key.charCodeAt(i);
  return opts.map(function (_, k) { return opts[(k + seed) % opts.length]; });
}
/* ترتيبُ صفحةِ الدرس: الموضوعيُّ أوّلًا ثمّ المقاليّ — والترقيمُ متّصل */
function lessonQs(L) {
  const exM = L.ex.filter(q => q.kind === 'mawdoo3i');
  const exQ = L.ex.filter(q => q.kind !== 'mawdoo3i');
  const out = [];
  const add = (q, part, k) => out.push({
    n: out.length + 1, part: part, k: k,
    q: q.q, a: q.a || '', opts: k === 'm' ? shuffledOpts(q) : [],
    src: q.src || '', topic: q.topic || ''
  });
  exM.forEach(q => add(q, 'mawdoo3i', 'm'));
  L.bank.forEach(q => add(q, 'mawdoo3i', 'm'));
  exQ.forEach(q => add(q, 'maqali', 'e'));
  L.sol.forEach(q => add(q, 'maqali', 'e'));
  return out;
}

function build(grade, sem) {
  const weeks = P.weeksFor(grade, sem) || [];
  const majalName = k => (P.MAJALAT.filter(m => m.key === k)[0] || {}).name || k;
  const noText = new Set(['mash', 'ikhtibar', 'ta3beer', 'kharji', 'shafahi', 'ta3meeq']);
  const usedExam = new Set(), usedBank = new Set();
  const out = { grade, sem, year: (P.YEAR || ''), weeks: [] };

  weeks.forEach(w => {
    const W2 = { id: w.id, from: w.from, to: w.to, lessons: [] };
    (w.rows || []).forEach(r => {
      const kind = noText.has(r.m) ? r.m : 'dars';
      const L = { id: r.id, name: r.d, majal: r.m, majalName: majalName(r.m),
                  hisas: r.h || 1, plan: r.n || [], kind: kind, ex: [], bank: [], sol: [] };
      if (kind === 'dars') {
        examQsFor(grade, r, r.m).forEach(q => {
          if (L.ex.length >= 4 || usedExam.has(q.id)) return;
          usedExam.add(q.id); L.ex.push(q);
        });
        bankQsFor(grade, r).forEach(q => {
          if (L.bank.length >= 6 || usedBank.has(q.id)) return;
          usedBank.add(q.id);
          L.bank.push({ q: q.q, a: q.a, opts: q.opts || [], src: q.src || '', topic: topicName(q.topic) });
        });
        L.sol = solQsFor(grade, r).slice(0, 4);
      }
      L.qs = lessonQs(L);
      W2.lessons.push(L);
    });
    out.weeks.push(W2);
  });
  /* ترقيمُ الدروسِ في المذكّرةِ كلِّها — وبه تعزو المنصّةُ في الشرائح */
  let no = 0;
  const all = [].concat.apply([], out.weeks.map(w => w.lessons));
  all.forEach(L => { L.no = ++no; L.of = all.length; });
  return out;
}

/* ============================================================
   📤 `--emit`: حقنُ المذكّرةِ في المنصّة
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩-١٢): «اعتمدْهما داخل المنصّة». فما كان
   `ours` يُولَّد ارتجالًا من أسئلةِ العرضِ الحاضرة — وذاك عزوٌ كاذبٌ:
   «س ٤» على الشاشةِ ليس «٤» في يدِ الطالب — صار يُقرأ من **الملفِّ
   المولَّد**: أسئلةُ المذكّرةِ المطبوعةِ بترتيبها وترقيمِها.

   ⛔ **ملفٌّ مولَّدٌ لا يُحرَّر بيد** (§٣ الثابت ١):
       node tools/mudhakkira-data.js --emit
   ============================================================ */
const GRADES = [11, 12], SEMS = ['s1'];

function emitText() {
  const L = {};
  let nq = 0, nl = 0;
  GRADES.forEach(g => SEMS.forEach(sem => {
    const d = build(g, sem);
    d.weeks.forEach(w => w.lessons.forEach(x => {
      L['g' + g + '-' + sem + '|' + x.id] = {
        g: g, sem: sem, no: x.no, of: x.of, week: w.id, name: x.name,
        kind: x.kind, qs: x.qs.map(q => ({ n: q.n, part: q.part, k: q.k,
          q: q.q, a: q.a, opts: q.opts, src: q.src }))
      };
      nl++; nq += x.qs.length;
    }));
  }));
  const head = [
    '/* ============================================================',
    '   📒 مذكّرةُ الطالب — المطبوعةُ بعينِها، في متناولِ المنصّة',
    '   ============================================================',
    '   ⛔ **مولَّدٌ لا يُحرَّر بيد** (§٣ الثابت ١):',
    '       node tools/mudhakkira-data.js --emit',
    '',
    '   ⚖️ **ولِمَ يُشحَن؟** لأنّ العزوَ لا يصدق إلّا بمطابقة: ما تقوله',
    '   الشريحةُ «المذكّرة: الدرس ٧ · س ٣» هو السؤالُ الثالثُ في صفحةِ',
    '   الدرسِ السابعِ من الملفِّ الذي في يدِ الطالب — لا سؤالٌ آخرُ',
    '   وُلِّد في حينِه. والترتيبُ والخلطُ من `tools/mudhakkira-data.js`،',
    '   فبانيةُ Word والمنصّةُ يقرآن المصفوفةَ نفسَها.',
    '',
    '   ⛔ **ولا تدخل هذه الأسئلةُ بنوكَ اللعبِ ولا عدّاداتِه** — إنّما',
    '   تُعرَض في شرائحِ درسِها وتُطبَع في مذكّرتِه، ومع كلِّ سؤالٍ عزوُه.',
    '   ============================================================ */',
    '(function (w) {',
    /* سطرٌ لكلِّ درسٍ — فالفرقُ بين توليدَين يُقرأ درسًا درسًا */
    '  var LESSONS = {\n' + Object.keys(L).map(function (k) {
      return '   ' + JSON.stringify(k) + ': ' + JSON.stringify(L[k]);
    }).join(',\n') + '\n  };',
    '  w.FRSAN_SCHOOL_MUDHAKKIRA = {',
    '    YEAR: ' + JSON.stringify(String((P.YEAR && P.YEAR.id) || P.YEAR || '')) + ',',
    '    LESSONS: LESSONS,',
    '    /* درسُ المذكّرةِ بمعرّفِ درسِ الخطّة — أو لا شيءَ إن لم يُبنَ له */',
    '    lessonFor: function (g, sem, lessonId) {',
    '      if (!g || !sem || !lessonId) return null;',
    '      return LESSONS["g" + g + "-" + sem + "|" + lessonId] || null;',
    '    },',
    '    has: function (g, sem) {',
    '      var pre = "g" + g + "-" + sem + "|";',
    '      return Object.keys(LESSONS).some(function (k) { return k.indexOf(pre) === 0; });',
    '    },',
    '    stats: function () {',
    '      var ks = Object.keys(LESSONS);',
    '      return { lessons: ks.length,',
    '        questions: ks.reduce(function (a, k) { return a + LESSONS[k].qs.length; }, 0) };',
    '    }',
    '  };',
    '}(window));',
    ''
  ].join('\n');
  return { text: head, lessons: nl, questions: nq };
}
const EMIT_PATH = path.join(ROOT, 'alsad/data/school-mudhakkira.js');
module.exports = { build, emitText, EMIT_PATH };

if (require.main !== module) return;

if (process.argv[2] === '--emit') {
  const e = emitText();
  fs.writeFileSync(EMIT_PATH, e.text, 'utf8');
  console.error('✅ alsad/data/school-mudhakkira.js — ' + e.lessons + ' درسًا · ' + e.questions + ' سؤالًا');
  process.exit(0);
}

const g = +(process.argv[2] || 11), sem = process.argv[3] || 's1';
const data = build(g, sem);
const n = data.weeks.reduce((a, w) => a + w.lessons.length, 0);
const withEx = data.weeks.reduce((a, w) => a + w.lessons.filter(l => l.ex.length).length, 0);
const withQ = data.weeks.reduce((a, w) => a + w.lessons.filter(l => l.ex.length + l.bank.length + l.sol.length).length, 0);
console.error('صف ' + g + ' | أسابيع ' + data.weeks.length + ' | دروس ' + n +
  ' | فيها أسئلةُ اختبارات: ' + withEx + ' | فيها أسئلةٌ ما: ' + withQ);
process.stdout.write(JSON.stringify(data, null, 1));
