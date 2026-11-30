#!/usr/bin/env node
/* ============================================================
   اختبارُ حالة العالم — assets/world-state.js
   ============================================================
   يُشغَّل بلا متصفّح: يُبنى `window` و`localStorage` صوريّان، ثم
   يُنفَّذ الملفُّ في سياقٍ معزول. والمقصودُ حراسةُ ستّةِ أشياء:
   آلةِ الحالات (مقفل/مكتشَف/مُلتقَط/مُتقَن)، والرتب، وفتح القارات
   (التيجان)، والانتقالات (الالتقاط والإتقان ونتيجة اللوحة)، وحالاتِ
   القاعات الحدّية (بواباتٌ فارغة أو واحدة)، والحالات غير المتوقَّعة
   (تخزينٌ تالف، بياناتٌ غائبة، استدعاءٌ خارج الترتيب).

     node tools/test-world-state.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; return; }
  fail++;
  console.log('  ✗ ' + name + (extra ? '  → ' + extra : ''));
}

/* بيئةٌ نظيفة: تُعاد بناؤها لكل مجموعة، فلا تتسرّب حالةٌ بين الاختبارات.
   `topics` بصيغة {id, land, sec}، و`lands` بصيغة [{id}, ...] بترتيب الاكتشاف. */
function fresh(topics, lands) {
  const store = {};
  const ctx = {
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    window: {
      FRSAN: {
        topics: topics || [],
        lands: lands || [],
        topicById: id => (topics || []).find(t => t.id === id) || null
      }
    },
    Date: Date, JSON: JSON, Object: Object
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/world-state.js'), 'utf8'), ctx);
  return { W: ctx.window.FrsanWorld, store, ctx };
}

/* أرضٌ نموذجية: خمسةُ ميادين بلا أقسامٍ فرعية (sec) — للحالة الأساسية */
const LAND_A = ['a1', 'a2', 'a3', 'a4', 'a5'].map(id => ({ id, land: 'ardA' }));
const TOPICS_1 = LAND_A;
const LANDS_1 = [{ id: 'ardA' }];

console.log('\n=== حالةُ العالم ===\n');

/* تسجيلُ محاولاتٍ عبر الواجهة العامة وحدَها — recordAttempt داخليةٌ
   عمدًا، فالمدخلُ الحقيقيُّ الوحيد applyBoardResult. ونِصابٌ فارغٌ
   (totalByTopic={}) يمنع أيَّ التقاطٍ جانبيٍّ أثناء التسجيل، فتُعزَل
   إحصاءاتُ المحاولات عن أثر الالتقاط. */
function feed(W, id, opened, correct) {
  const hist = [];
  for (let i = 0; i < correct; i++) hist.push({ topicId: id, ok: true });
  for (let i = 0; i < opened - correct; i++) hist.push({ topicId: id, ok: false });
  W.applyBoardResult(hist, {});
}


/* ============================================================
   ١) آلةُ الحالات: مقفل ↔ مكتشَف ↔ مُلتقَط ↔ مُتقَن
   ============================================================ */
{
  const { W } = fresh(TOPICS_1, LANDS_1);
  ok(W.state('a1') === 'discovered', 'أوّلُ ميدانٍ في الأرض مكتشَفٌ دومًا');
  ok(W.state('a2') === 'locked', 'وما بعده مقفلٌ حتى يُلتقَط ما قبله');
  ok(W.state('a5') === 'locked', 'وآخرُ الأرض مقفلٌ كذلك');
  ok(W.isUnlocked('a1') === true, 'المكتشَفُ غيرُ مقفل');
  ok(W.isUnlocked('a2') === false, 'والمقفلُ مقفل');
  ok(W.isConquered('a1') === false, 'والمكتشَفُ ليس مُلتقَطًا');

  W.conquer('a1');
  ok(W.state('a1') === 'captured', 'الالتقاطُ يرفع الحالة');
  ok(W.state('a2') === 'discovered', 'ويكتشف الميدانَ الذي يليه');
  ok(W.state('a3') === 'locked', 'ولا يتجاوز الذي يليه إلى ما بعده');

  W.conquer('a2'); W.conquer('a3');
  ok(W.state('a4') === 'discovered', 'الاكتشافُ يتسلسل ميدانًا بعد ميدان');

  ok(W.state('لا-وجود-له') === 'locked', 'معرّفٌ غيرُ موجودٍ مقفلٌ لا يُكسر شيئًا');
}

/* ---- الترحيل من الصيغة القديمة (conquered فقط) ---- */
{
  const { W, store } = fresh(TOPICS_1, LANDS_1);
  store['frsan-world'] = JSON.stringify({ conquered: { a1: { at: '2024-01-01' }, a2: { at: '2024-01-02' } } });
  ok(W.state('a1') === 'captured', 'القديمُ يُرحَّل إلى مُلتقَط دون فقدٍ');
  ok(W.state('a2') === 'captured', 'وكذلك ما جاوره');
  const raw = JSON.parse(store['frsan-world']);
  ok(raw.fields.a1.at === '2024-01-01', 'ويحتفظ بتاريخ الالتقاط الأصليّ');
  ok(raw.fields.a1.state === 'captured', 'ويُكتب الترحيلُ فورًا لا يبقى ضمنيًّا');
}

/* ---- ميدانٌ له سجلُّ حقولٍ بلا حالةٍ صريحة (مثل attempts فقط) — لا يُطمَس ---- */
{
  const { W, store } = fresh(TOPICS_1, LANDS_1);
  store['frsan-world'] = JSON.stringify({
    conquered: { a1: { at: '2024-01-01' } },
    fields: { a1: { attempts: 9, correct: 7 } }
  });
  W.state('a1');   // يستدعي load() فيُرحَّل
  const raw = JSON.parse(store['frsan-world']);
  ok(raw.fields.a1.attempts === 9 && raw.fields.a1.correct === 7, 'الترحيلُ لا يمحو إحصاءاتٍ سابقة');
  ok(raw.fields.a1.state === 'captured', 'ويضيف الحالةَ الناقصة');
}

/* ============================================================
   ٢) الالتقاطُ: لا يتراجع، ولا يُحدَّث تاريخُه مرّتين
   ============================================================ */
{
  const { W, store } = fresh(TOPICS_1, LANDS_1);
  ok(W.conquer('a1') === true, 'أوّلُ التقاطٍ يُرجع صوابًا');
  const at1 = JSON.parse(store['frsan-world']).fields.a1.at;
  ok(W.conquer('a1') === false, 'وتكرارُه لا يُحسَب فتحًا جديدًا');
  const at2 = JSON.parse(store['frsan-world']).fields.a1.at;
  ok(at1 === at2, 'ولا يُحدَّث تاريخُ الالتقاط الأصليّ');

  W.load().fields.a1.state = 'mastered';
  const w2 = W.load(); w2.fields.a1.state = 'mastered'; W.save(w2);
  ok(W.conquer('a1') === false, 'ولا يُنزَّل مُتقَنٌ بإعادة الالتقاط');
  ok(W.state('a1') === 'mastered', 'ويبقى مُتقَنًا');
}

/* ============================================================
   ٣) الإتقانُ: يُبنى على الدقّة التراكمية، ولا يتراجع
   ============================================================ */
{
  const { W } = fresh(TOPICS_1, LANDS_1);
  ok(W.maybeMaster('a1') === false, 'لا إتقانَ لميدانٍ لم يُلتقَط');

  W.conquer('a1');
  ok(W.maybeMaster('a1') === false, 'ولا لمُلتقَطٍ بلا محاولات');

  /* ضبطُ الإحصاءات مباشرةً عبر load/save المُصدَّرتين — فتُختبَر
     maybeMaster وحدَها، بمعزلٍ عن استدعائها التلقائيّ داخل
     applyBoardResult (المُختبَر على حدةٍ في القسم الرابع). */
  function setStats(id, attempts, correct) {
    var w = W.load();
    w.fields[id] = w.fields[id] || {};
    w.fields[id].attempts = attempts;
    w.fields[id].correct = correct;
    W.save(w);
  }

  setStats('a1', 20, 16);   // 80%
  ok(W.maybeMaster('a1') === false, 'ولا لمن دقّتُه دون الحدّ الافتراضي (٨٥٪)');
  ok(W.state('a1') === 'captured', 'ويبقى مُلتقَطًا لا أكثر');

  setStats('a1', 20, 18);   // 90%
  ok(W.maybeMaster('a1') === true, 'وتبلغ الدقّةُ الحدَّ فيُتقَن');
  ok(W.state('a1') === 'mastered', 'وتصير الحالةُ مُتقَنًا');

  ok(W.maybeMaster('a1') === false, 'ولا يُعاد إتقانُ المُتقَن (state ليس captured)');

  W.conquer('a2'); setStats('a2', 10, 5);   // 50%
  ok(W.maybeMaster('a2', 0.5) === true, 'وحدُّ الإتقان يُخصَّص بوسيطٍ صريح');

  W.conquer('a3'); setStats('a3', 4, 4);   // 100%
  ok(W.maybeMaster('a3', 2) === false, 'وحدٌّ يفوق الواحد الصحيح يمتنع تحقُّقُه دومًا');
}

/* ---- fieldStats: دقّةٌ محسوبةٌ أو null بلا محاولات ---- */
{
  const { W } = fresh(TOPICS_1, LANDS_1);
  const s0 = W.fieldStats('a1');
  ok(s0.attempts === 0 && s0.correct === 0 && s0.accuracy === null, 'ميدانٌ لم يُلعَب: إحصاءٌ صفريّ ودقّةٌ مجهولة');
  ok(s0.state === 'discovered', 'وحالتُه محسوبةٌ من الترتيب لا من سجلٍّ غائب');

  feed(W, 'a1', 4, 3);
  const s1 = W.fieldStats('a1');
  ok(Math.abs(s1.accuracy - 0.75) < 1e-9, 'والدقّةُ محاولاتٌ صحيحةٌ على مجموعها');
  ok(!!s1.lastPlayed, 'ويُسجَّل تاريخُ آخر لعبٍ');

  const sX = W.fieldStats('لا-وجود-له');
  ok(sX.state === 'locked' && sX.attempts === 0, 'معرّفٌ غيرُ معروفٍ يُعطى إحصاءً فارغًا لا خطأ');
}

/* ============================================================
   ٤) نتيجةُ اللوحة: تجميعٌ، والتقاطٌ مشروطٌ بالنِّصاب والاكتمال
   ============================================================ */
{
  const { W } = fresh(TOPICS_1, LANDS_1);
  const hist = [
    { topicId: 'a1', ok: true }, { topicId: 'a1', ok: true },
    { topicId: 'a1', ok: false }, { topicId: 'a1', ok: true },
    { topicId: 'a2', ok: true }, { topicId: 'a2', ok: true }
  ];
  const totals = { a1: 4, a2: 2 };
  const res = W.applyBoardResult(hist, totals);
  ok(res.indexOf('a1') !== -1, 'a1 التقطته اللوحةُ (٣/٤ = ٧٥٪ ≥ ٦٠٪ واكتملت خلاياه)');
  ok(res.indexOf('a2') !== -1, 'وa2 كذلك (٢/٢ = ١٠٠٪)');
  ok(W.fieldStats('a1').attempts === 4 && W.fieldStats('a1').correct === 3, 'وسُجِّلت محاولاتُ a1');

  const { W: W2 } = fresh(TOPICS_1, LANDS_1);
  const res2 = W2.applyBoardResult(
    [{ topicId: 'a1', ok: true }, { topicId: 'a1', ok: true }],
    { a1: 4 }
  );
  ok(res2.length === 0, 'لا التقاطَ إن لم تُستوفَ خلايا الميدان كلُّها (٢ من ٤)');
  ok(W2.fieldStats('a1').attempts === 2, 'مع أنّ المحاولاتِ سُجِّلت');

  const { W: W3 } = fresh(TOPICS_1, LANDS_1);
  const res3 = W3.applyBoardResult(
    [{ topicId: 'a1', ok: false }, { topicId: 'a1', ok: false }, { topicId: 'a1', ok: true }, { topicId: 'a1', ok: false }],
    { a1: 4 }
  );
  ok(res3.length === 0, 'ولا التقاطَ إن اكتملت الخلايا بدقّةٍ دون النِّصاب (٢٥٪ < ٦٠٪)');

  const { W: W4 } = fresh(TOPICS_1, LANDS_1);
  const res4 = W4.applyBoardResult([{ topicId: 'a1', ok: true }], {});
  ok(res4.length === 0, 'وميدانٌ غيرُ مذكورٍ في totalByTopic (نِصابُه صفر) لا يُلتقَط أبدًا');
  ok(W4.fieldStats('a1').attempts === 1, 'مع تسجيل محاولته');

  const { W: W5 } = fresh(TOPICS_1, LANDS_1);
  const res5 = W5.applyBoardResult([{ ok: true }, { topicId: 'a1', ok: true }], { a1: 1 });
  ok(res5.indexOf('a1') !== -1, 'وصفٌّ بلا topicId يُتجاهَل بأمان ولا يُكسر التجميع');

  /* الإتقانُ عبر لوحاتٍ متعدّدة — تلقائيٌّ داخل applyBoardResult نفسِها،
     ويُبنى على الدقّة التراكمية لا دقّة اللوحة الواحدة. واللوحةُ الأولى
     هنا ٧٥٪ عمدًا (لا ١٠٠٪) لتلتقط دون أن تُتقِن فورًا، فيظهر أثرُ
     التراكم في اللوحة الثانية بوضوح. */
  const { W: W6 } = fresh(TOPICS_1, LANDS_1);
  const r1 = W6.applyBoardResult(
    [{ topicId: 'a1', ok: true }, { topicId: 'a1', ok: true },
     { topicId: 'a1', ok: true }, { topicId: 'a1', ok: false }],
    { a1: 4 });
  ok(r1.indexOf('a1') !== -1 && (r1.mastered || []).indexOf('a1') === -1,
    'لوحةٌ أولى: ٣/٤ = ٧٥٪ تلتقط الميدان (≥٦٠٪) ولا تُتقنه بعد (دون ٨٥٪)');
  const r2 = W6.applyBoardResult(
    Array.from({ length: 4 }, () => ({ topicId: 'a1', ok: true })), { a1: 4 });
  ok((r2.mastered || []).indexOf('a1') !== -1, 'ولوحةٌ ثانيةٌ تراكميةٌ (٧/٨ = ٨٧٫٥٪) تُتمّم النِّصابَ فيُتقَن');
  ok(W6.fieldStats('a1').attempts === 8, 'والإحصاءُ تراكميٌّ عبر اللوحتين');
}

/* ============================================================
   ٥) القارّاتُ والتيجان
   ============================================================ */
{
  const { W } = fresh(TOPICS_1, LANDS_1);
  ok(W.continentComplete('ardA') === false, 'أرضٌ لم تُلتقَط كاملةً غيرُ مكتملة');
  ['a1', 'a2', 'a3', 'a4'].forEach(id => W.conquer(id));
  ok(W.continentComplete('ardA') === false, 'وتبقى ناقصةً بميدانٍ واحد');
  W.conquer('a5');
  ok(W.continentComplete('ardA') === true, 'واكتمالُ الميادين كلِّها يُكمل الأرض');

  ok(W.isBossDefeated('ardA') === false, 'ولا يُهزَم الزعيمُ تلقائيًّا باكتمال الأرض');
  ok(W.crownInfo('ardA') === null, 'ولا تاجَ قبل الانتصار');
  ok(W.crownContinent('ardA') === true, 'والانتصارُ يمنح التاج');
  ok(W.isBossDefeated('ardA') === true, 'ويُسجَّل هزيمةُ الزعيم');
  ok(W.crownInfo('ardA') !== null, 'ومعلوماتُ التاج تصير متاحة');

  const at1 = W.crownInfo('ardA').at;
  ok(W.crownContinent('ardA') === false, 'وتكرارُ المعركة لا يمنح تاجًا ثانيًا');
  ok(W.crownInfo('ardA').at === at1, 'ولا يُبدَّل تاريخُ التتويج الأصليّ');
  ok(W.crownsCount() === 1, 'وعدُّ التيجان صحيح');

  ok(W.continentComplete('لا-أرض') === false, 'أرضٌ غيرُ موجودةٍ (لا ميادينَ لها) غيرُ مكتملةٍ أبدًا');
  ok(W.crownContinent('أرضٌ-وهمية') === true, 'ويمكن تتويجُ أرضٍ لا وجودَ لها برمجيًّا (لا تحقّقَ من العضوية) — سلوكٌ موثَّقٌ لا خطأ');
}

/* ============================================================
   ٦) الرتب — حدودٌ وتقاطعُ الأبعاد الثلاثة
   ============================================================ */
{
  /* عشرةُ ميادين لتسهيل حساب النسب المئوية */
  const T10 = Array.from({ length: 10 }, (_, i) => ({ id: 't' + i, land: 'ardA' }));
  const { W } = fresh(T10, LANDS_1);

  /* إتقانٌ مباشر — يفصل اختبارَ حدود الرتب عن منطق حساب الإتقان
     نفسِه (مُختبَرٌ على حدةٍ في القسم الثالث). */
  function master(id) {
    W.conquer(id);
    var w = W.load();
    w.fields[id].state = 'mastered';
    W.save(w);
  }

  ok(W.rank().id === 'student', 'يبدأ اللاعبُ طالبًا');
  ok(W.rank().index === 0, 'وفهرسُه صفر');

  W.conquer('t0'); W.conquer('t1');   // 20% > 15%
  ok(W.rank().id === 'researcher', 'التقاطُ ٢٠٪ يبلغ رتبة الباحث (نصابُها ١٥٪)');

  W.conquer('t2'); W.conquer('t3');   // 40% بالضبط، بلا إتقان
  ok(W.rank().id === 'researcher', 'وعند ٤٠٪ التقاطٍ بلا إتقانٍ يبقى باحثًا — الشروطُ الثلاثةُ تُشترَط معًا');

  master('t0');   // إتقانُ ميدانٍ واحد = ١٠٪
  ok(W.rank().id === 'scholar', 'وإتقانُ ١٠٪ يُتمّم نصابَ العالم (نصابُه ١٠٪) فيبلغه');

  W.conquer('t4'); W.conquer('t5'); W.conquer('t6');   // 70% التقاط
  ok(W.rank().id === 'scholar',
     'وسبعون بالمئة التقاطًا لا تكفي وحدَها — الإتقانُ ما زال ١٠٪ دون نصاب الفارس (٢٥٪)');

  master('t1'); master('t2');   // 30% إتقان
  W.crownContinent('ardA');     // زعيمٌ واحد
  ok(W.rank().id === 'knight', 'التقاطُ ٧٠٪ وإتقانُ ٣٠٪ (فوق نصاب ٢٥٪) وتاجٌ واحد يبلغ الفارس');

  W.conquer('t7'); W.conquer('t8'); W.conquer('t9');   // 100% التقاط
  master('t3'); master('t4'); master('t5'); master('t6'); master('t7');   // 80% إتقان
  ok(W.rank().capturedCount === 10 && W.rank().masteredCount === 8, 'التقاطٌ كاملٌ وإتقانٌ ٨٠٪');
  ok(W.rank().id === 'knight', 'ويبقى فارسًا رغم ذلك — حارسُ البيان يشترط سبعة تيجان');

  for (let i = 0; i < 6; i++) W.crownContinent('أرض' + i);
  ok(W.crownsCount() === 7, 'سبعةُ تيجانٍ الآن');
  ok(W.rank().id === 'guardian', 'فيبلغ أعلى الرتب: حارس البيان');
  ok(W.nextRankInfo() === null, 'ولا رتبةَ بعد الأعلى');
}

/* ---- nextRankInfo: ما ينقص محسوبٌ صحيحًا ---- */
{
  const T10 = Array.from({ length: 10 }, (_, i) => ({ id: 't' + i, land: 'ardA' }));
  const { W } = fresh(T10, LANDS_1);
  const n0 = W.nextRankInfo();
  ok(n0.name === 'باحث اللغة', 'أقربُ رتبةٍ من البداية هي الباحث');
  ok(n0.neededCaptured === 2, 'ويلزمه التقاطُ ميدانين (١٥٪ من عشرة = ١٫٥ → ٢ بالتقريب لأعلى)');
  ok(n0.neededMastered === 0 && n0.neededBosses === 0, 'ولا يلزمه إتقانٌ ولا تاجٌ لهذه الرتبة');

  W.conquer('t0'); W.conquer('t1');
  const n1 = W.nextRankInfo();
  ok(n1.name === 'عالم العربية', 'وبعد بلوغ الباحث يصير الهدفُ العالم');
  ok(n1.neededMastered === 1, 'ويلزمه إتقانُ ميدانٍ واحد (١٠٪ من عشرة)');
}

/* ---- الرتبةُ حين لا ميادين في المنصة (total = 0) ---- */
{
  const { W } = fresh([], []);
  ok(W.rank().id === 'student', 'بلا ميادينَ يبقى طالبًا مهما فُعل');
  W.crownContinent('أيّ-أرض');
  ok(W.rank().id === 'student', 'حتى مع تاجٍ — لأنّ نسبةَ الالتقاط صفرٌ من صفر ولا تبلغ نصاب ما فوق الطالب');
  ok(W.totalFields() === 0, 'وإجماليُّ الميادين صفرٌ لا يرمي خطأ');
}

/* ============================================================
   ٧) القاعاتُ (الأبواب داخل الأرض) — حدودُ عدد البوّابات
   ============================================================ */
{
  /* أرضٌ فيها ثلاثةُ أبوابٍ (sec) كلٌّ منها ميدانان */
  const gated = [];
  ['g1', 'g2', 'g3'].forEach(sec => {
    gated.push({ id: sec + '-x', land: 'ardG', sec });
    gated.push({ id: sec + '-y', land: 'ardG', sec });
  });
  const { W } = fresh(gated, [{ id: 'ardG' }]);
  const groups = W.landGateGroups('ardG');
  ok(groups.length === 3, 'ثلاثةُ أبوابٍ بحسب sec');
  ok(groups[0].length === 2, 'كلُّ بابٍ يجمع ميادينه');
  ok(W.isGateCaptured(groups[0]) === false, 'بابٌ لم يُلتقَط ميدانُه كلاهما غيرُ مُلتقَط');
  ok(W.isGateCaptured([]) === false, 'وبابٌ فارغٌ ليس مُلتقَطًا (لا وجودَ له لا اكتمال)');

  W.conquer('g1-x'); W.conquer('g1-y');
  ok(W.isGateCaptured(groups[0]) === true, 'التقاطُ الميدانين كليهما يُتمّ البابَ');
  ok(W.landCapturedGateCount('ardG') === 1, 'وعدُّ الأبواب المُلتقَطة صحيح');
}

/* ---- بلا أقسامٍ فرعية: البابُ الواحد هو الأرضُ كلُّها ---- */
{
  const { W } = fresh(TOPICS_1, LANDS_1);   // بلا sec
  const groups = W.landGateGroups('ardA');
  ok(groups.length === 1, 'بلا أقسامٍ فرعية: بابٌ واحدٌ يضمّ الأرضَ كلَّها');
  ok(groups[0].length === 5, 'وفيه الميادينُ الخمسة كلُّها');
}

/* ============================================================
   ٨) القاعاتُ بين الأراضي — حالاتٌ حدّية في عدد البوّابات
   ============================================================ */
{
  /* ثلاثُ أراضٍ: الأولى بابان، الثانية بابٌ واحد، الثالثة تعتمد عليها */
  const t = [
    { id: 'p1', land: 'ardP', sec: 's1' }, { id: 'p2', land: 'ardP', sec: 's2' },
    { id: 'q1', land: 'ardQ', sec: 's1' }
  ];
  const lands = [{ id: 'ardP' }, { id: 'ardQ' }, { id: 'ardR' }];
  const { W } = fresh(t, lands);

  ok(W.hallState('ardP') === 'discovered', 'أوّلُ أرضٍ في الترتيب مكتشَفةٌ دومًا');
  ok(W.hallState('ardQ') === 'locked', 'والثانيةُ مقفلةٌ حتى يُلتقَط بابان من الأولى (لها بابان: النصابُ ٢)');

  W.conquer('p1');
  ok(W.hallState('ardQ') === 'locked', 'وبابٌ واحدٌ لا يكفي حين النصابُ اثنان');
  W.conquer('p2');
  ok(W.hallState('ardQ') === 'discovered', 'واكتمالُ البابين يفتح ما بعدها');

  /* ardQ بابٌ واحدٌ فقط: النصابُ = أدنى(٢، ١) = ١ */
  ok(W.hallState('ardR') === 'locked', 'والثالثةُ مقفلةٌ حتى يُلتقَط البابُ الوحيدُ في الثانية');
  W.conquer('q1');
  ok(W.hallState('ardR') === 'discovered', 'وبابٌ واحدٌ يكفي حين أبوابُ السابقة أقلُّ من النصاب المعتاد');

  ok(W.hallState('أرضٌ-غيرُ-موجودة') === 'locked', 'أرضٌ خارج الترتيب مقفلةٌ لا خطأ');
  ok(W.isHallUnlocked('ardP') === true && W.isHallUnlocked('ardQ') === true, 'isHallUnlocked يوافق hallState');
}

/* ---- أرضٌ سابقةٌ بلا ميادينَ أصلًا (نصابٌ صفريّ) ---- */
{
  const t = [{ id: 'z1', land: 'ardZ' }];
  const lands = [{ id: 'ardEmpty' }, { id: 'ardZ' }];
  const { W } = fresh(t, lands);
  ok(W.landGateGroups('ardEmpty').length === 0, 'أرضٌ بلا ميادين: صفرُ أبواب');
  ok(W.hallState('ardZ') === 'discovered', 'فتُفتح الأرضُ التي تليها تلقائيًّا — نصابُها صفر');
}

/* ============================================================
   ٩) حالاتٌ غير متوقَّعة
   ============================================================ */
{
  const { W, store } = fresh(TOPICS_1, LANDS_1);
  store['frsan-world'] = 'ليس جيسون صالحًا {{{';
  ok(W.state('a1') === 'discovered', 'تخزينٌ تالفٌ لا يُسقط القراءة');
  W.conquer('a1');
  ok(W.state('a1') === 'captured', 'ويُستأنف العملُ سليمًا بعده');
}

{
  const store = {};
  const ctx = {
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    window: {},   // بلا FRSAN إطلاقًا
    Date: Date, JSON: JSON, Object: Object
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/world-state.js'), 'utf8'), ctx);
  const W = ctx.window.FrsanWorld;
  ok(W.totalFields() === 0, 'بلا FRSAN: إجماليُّ الميادين صفرٌ لا استثناء');
  ok(W.state('أيّ-شيء') === 'locked', 'والحالةُ مقفلةٌ بأمان');
  ok(W.landGateGroups('أيّ-أرض').length === 0, 'وقائمةُ الأبواب فارغةٌ بأمان');
  ok(W.hallState('أيّ-أرض') === 'locked', 'وحالةُ القاعة مقفلةٌ بأمان');
  let threw = false;
  try { W.rank(); } catch (e) { threw = true; }
  ok(!threw, 'وحساب الرتبة لا يرمي استثناءً بلا بياناتٍ إطلاقًا');
}

{
  /* setItem يرمي (كوتا ممتلئة) — يجب ألّا يُسقط أيَّ استدعاء */
  const store = {};
  const ctx = {
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: () => { throw new Error('QuotaExceededError'); },
      removeItem: k => { delete store[k]; }
    },
    window: { FRSAN: { topics: TOPICS_1, lands: LANDS_1, topicById: id => TOPICS_1.find(t => t.id === id) || null } },
    Date: Date, JSON: JSON, Object: Object
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/world-state.js'), 'utf8'), ctx);
  const W = ctx.window.FrsanWorld;
  let threw = false;
  try { W.conquer('a1'); feed(W, 'a1', 3, 2); W.crownContinent('ardA'); }
  catch (e) { threw = true; }
  ok(!threw, 'امتلاءُ التخزين لا يُسقط الالتقاطَ ولا التسجيلَ ولا التتويج');
}

{
  /* topicById موجودةٌ لكنها بلا خاصية land، والميدانُ نفسُه غيرُ مذكورٍ
     في القائمة الرئيسية — لا انهيار، ويُعامَل بمنطق «أوّل الترتيب». */
  const t = [{ id: 'weird' }];   // بلا land
  const { W } = fresh(t, []);
  ok(W.state('weird') === 'discovered', 'ميدانٌ بلا أرضٍ معروفة: أوّلُ ترتيبٍ فارغٍ ⇐ مكتشَف');
}

{
  const { W } = fresh(TOPICS_1, LANDS_1);
  W.reset();
  const w = W.load();
  ok(Object.keys(w.fields).length === 0 && Object.keys(w.crowns).length === 0, 'المحوُ يُعيد كلَّ شيءٍ إلى أوّله');
}

console.log('\n' + (fail ? '❌' : '✅') + ' حالةُ العالم — نجح ' + pass + '، فشل ' + fail + '\n');
process.exit(fail ? 1 : 0);
