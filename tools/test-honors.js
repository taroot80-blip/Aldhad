/* اختبار مراتب الشرف — م٧ (شغّله: node tools/test-honors.js)
   يحمّل assets/honors.js في سياق vm بذاكرة تخزين وهمية، ويفحص:
     ١) نقاط الهمّة: onRound تجمع الصحيحَ فقط (المُجاب ناقص المُخطأ)،
        وتصمد أمام سجلٍّ فاسد، ولا تنقص بجولةٍ كلُّها خطأ.
     ٢) سُلَّم الألقاب: أولُه «ساعي العلم»، وعتباتُه بأسمائها، وبعد
        آخر الأسماء درجاتٌ لا تتوقف («منارة العربية — الدرجة …»)
        واللقبُ التالي دائمًا موجودٌ بحاجةٍ موجبة.
     ٣) الأوسمة تُحسَب من السجلات القائمة (جولة تامة بلا خطأ، قلوب
        كاملة، مبارزة إعراب، جولة مدرسية…) لا من عدّاد مكتوب.
     ٤) المشاهد تُفتح ببلوغ ألقابها ولا يُفتح ما لم يُبلَغ. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

const store = {};
const ctx = {
  console, JSON, Math, Object, Array, String, Number, RegExp, Date,
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  }
};
ctx.window = ctx;
vm.createContext(ctx);
const load = rel => vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });

load('assets/arabic-num.js');
load('assets/honors.js');
const H = ctx.FrsanHonors;

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };

/* ---------- ١) نقاط الهمّة ---------- */
(function () {
  delete store['frsan-honors'];
  ok(H.xp() === 0, 'البداية صفر');
  H.onRound({ answered: 10, missed: [{}, {}] });
  ok(H.xp() === 8, 'الجولة تضيف المُجاب ناقص المُخطأ (١٠−٢=٨)');
  H.onRound({ answered: 5, missed: [] });
  ok(H.xp() === 13, 'وتتراكم (٨+٥=١٣)');
  H.onRound({ answered: 3, missed: [{}, {}, {}] });
  ok(H.xp() === 13, 'جولةٌ كلُّها خطأ لا تزيد ولا تنقص');
  H.onRound(null);
  H.onRound({});
  ok(H.xp() === 13, 'المدخلات الفاسدة تُهمَل');
  store['frsan-honors'] = '{{{تالف';
  ok(H.xp() === 0, 'السجل التالف يُقرأ صفرًا لا انهيارًا');
  H.onRound({ answered: 2, missed: [] });
  ok(H.xp() === 2, 'ويُكتَب فوقه من جديد');
})();

/* ---------- ٢) سُلَّم الألقاب لا يتوقف ---------- */
(function () {
  function setXp(x) { store['frsan-honors'] = JSON.stringify({ xp: x }); }
  setXp(0);
  let t = H.title();
  ok(t.name === 'ساعي العلم', 'أول السُّلَّم ساعي العلم');
  ok(t.next.name === 'راوي الأمثلة' && t.next.need === 60, 'واللقب التالي راوي الأمثلة بعد ٦٠');
  setXp(60);
  ok(H.title().name === 'راوي الأمثلة', 'بلوغ العتبة يمنح اللقب');
  setXp(59);
  ok(H.title().name === 'ساعي العلم', 'ودونها لا يمنحه');
  setXp(3000);
  t = H.title();
  ok(t.name === 'منارة العربية' && t.degree === 1, 'آخر الأسماء منارة العربية');
  ok(t.next.need === 800, 'وبعده درجةٌ كل ٨٠٠');
  setXp(3800);
  t = H.title();
  ok(t.name.indexOf('منارة العربية — الدرجة الثانية') === 0, 'الدرجة الثانية باسمها');
  setXp(3000 + 800 * 11);
  t = H.title();
  ok(t.degree === 12 && t.name.indexOf('منارة العربية — الدرجة') === 0, 'وما بعد أسماء الدرجات يستمر بالرقم');
  ok(t.next.need > 0 && t.next.need <= 800, 'واللقب التالي موجودٌ دائمًا بحاجةٍ موجبة — لا سقف');
})();

/* ---------- ٣) الأوسمة من السجلات القائمة ---------- */
(function () {
  delete store['frsan-games'];
  delete store['frsan-review'];
  let byId = {};
  H.medals().forEach(m => { byId[m.id] = m; });
  ok(byId.first && !byId.first.earned, 'بلا جولات: لا وسام أول فتح');
  ok(!byId.perfect.earned && !byId.hearts.earned, 'ولا لوحة بيضاء ولا قلوب');

  store['frsan-games'] = JSON.stringify([
    { title: 'مبارزة الإعراب التطبيقي — مثال', mode: 'group', answered: 5, total: 5, missed: [], teams: [] },
    { title: 'الصف العاشر — الفصل الدراسي الأول — السلامة اللغوية', mode: 'group', answered: 30, total: 36, missed: [{}], teams: [] },
    { title: 'تحدٍّ مركّب', mode: 'solo', answered: 36, total: 36, missed: [], solo: { known: 36, review: 0, score: 100, hearts: 3 } },
  ]);
  store['frsan-review'] = JSON.stringify({ items: Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['q' + i, { step: 0 }])) });
  byId = {};
  H.medals().forEach(m => { byId[m.id] = m; });
  ok(byId.first.earned, 'جولةٌ واحدة تمنح أول فتح');
  ok(!byId.ten.earned, 'وثلاثٌ لا تمنح عشر جولات');
  ok(byId.perfect.earned, 'الجولة التامة بلا خطأ تمنح اللوحة البيضاء');
  ok(byId.hearts.earned, 'والفردية التامة بقلوبها تمنح وسام القلوب');
  ok(byId.i3rab.earned, 'وجولة الإعراب التطبيقي تمنح وسامها');
  ok(byId.school.earned, 'وجولة المدرسة تمنح وسامها');
  ok(byId.review.earned, 'واثنا عشر قيدًا في الإعادة تمنح وسام الوفاء');
})();

/* ---------- ٤) المشاهد تُفتح بالألقاب ---------- */
(function () {
  function setXp(x) { store['frsan-honors'] = JSON.stringify({ xp: x }); }
  setXp(0);
  ok(H.scenes().every(s => !s.unlocked), 'في البداية كل المشاهد مقفلة');
  ok(H.scenes().every(s => s.atName), 'ولكل مشهدٍ مقفل اسمُ لقبِ فتحه');
  setXp(60); // راوي الأمثلة (اللقب ١)
  let s = H.scenes();
  ok(s[0].unlocked && !s[1].unlocked, 'اللقب الأول يفتح المشهد الأول وحده');
  setXp(3000); // منارة العربية (اللقب ٩)
  ok(H.scenes().every(x => x.unlocked), 'وبلوغ آخر الأسماء يفتحها كلها');
  ok(H.scenes().every(x => x.text && x.text.length > 40), 'ولكل مشهدٍ نصُّه القصصي');
})();

console.log((fail ? '❌' : '✅') + ' مراتبُ الشرف — نجح ' + pass + '، فشل ' + fail);
if (fail) process.exit(1);
