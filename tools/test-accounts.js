/* حارسُ الحسابات (شغّله: node tools/test-accounts.js)
   ============================================================
   العلّة التي وُلد منها (بلاغُ المالك ٢٠٢٦-٠٩-١٢):
   «وجدتُ مشكلةً وهي إذا استخدمتُ حسابَين على جهازٍ واحدٍ تتداخل
   المعلوماتُ بين الحسابَين».

   وكان الربطُ بالحسابِ في **السجلِّ وحدَه** ولا يقع إلّا عند المزامنة،
   وفي الجهازِ مفاتيحُ أخرى تحمل هويّةَ صاحبِه (اسمُه المطبوعُ في ترويسةِ
   أوراقه، ومرحلتُه، وجولاتُ طلّابٍ لم تصل). فصار المحوُ عند الدخولِ
   نفسِه (`FrsanAccount.remember`) لا عند المزامنة.

   ⚖️ **وهذا الحارسُ يُشغِّلُ الملفّاتِ الثلاثةَ بالفعل** — `store.js`
   و`account.js` و`sync.js` في سياقِ `vm` بجهازٍ واحدٍ (localStorage
   مشتركٍ) وخادمٍ وهميٍّ يحفظ لكلِّ بريدٍ سجلَّه — ثمّ يُحاكي معلّمَين
   يتناوبان: أ يعمل ويُرفَع، ثمّ ب يدخل، ثمّ يعود أ.
   فلا يفحص نصَّ المصدر بل **حكمَه**: أيرى ب عملَ أ؟ أيصل عملُ ب إلى
   حساب أ؟ أيعود عملُ أ إليه سالمًا؟

   ⛔ **والأخطرُ فيه** الحالةُ السادسة: جهازٌ فارغٌ وحسابٌ له سجلٌّ —
   فلو رُفِع سجلُّ الجهازِ الفارغُ قبل الجلبِ لمُحيَ عملُ سنةٍ من الحساب.
   ============================================================ */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('  ✗ ' + msg); } }

/* ---- جهازٌ واحد: لا يُعاد إنشاءُ مخزنِه بين الدخولَين ---- */
function mkStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => m.set(String(k), String(v)),
    removeItem: k => m.delete(String(k)),
    clear: () => m.clear(),
    get length() { return m.size; },
    key: i => Array.from(m.keys())[i] || null,
    _keys: () => Array.from(m.keys()),
  };
}
const LS = mkStorage(), SS = mkStorage();

/* ---- خادمٌ وهميٌّ: سجلٌّ لكلِّ بريدٍ كما في الوركر (`/me/store`) ---- */
const SERVER = {};
/* رموزٌ أسقطَها الخادم — يردّ عليها 401 كما يفعل الوركرُ بجلسةٍ منتهية */
const KILLED = new Set();
const A_EM = 'a@moe.edu.kw', B_EM = 'b@moe.edu.kw';
const USERS = {
  [A_EM]: { email: A_EM, name: 'أحمد', role: 'teacher', school: 'ثانويّةُ أ', area: 'منطقة العاصمة التعليمية' },
  [B_EM]: { email: B_EM, name: 'بدرٌ', role: 'teacher', school: 'ثانويّةُ ب', area: 'منطقة حولي التعليمية' },
};

/* صفحةٌ جديدةٌ على الجهازِ نفسِه: السياقُ يتغيّر والمخزنُ لا يتغيّر */
function newPage() {
  const timers = [];
  const ctx = {
    console, localStorage: LS, sessionStorage: SS,
    setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: () => {},
    Promise, JSON, Object, Array, String, Number, Boolean, Date, Math, RegExp, Error,
    isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
    fetch(url, opt) {
      opt = opt || {};
      const body = opt.body ? JSON.parse(opt.body) : null;
      const em = String((opt.headers && opt.headers.Authorization) || '').replace('Bearer tok:', '');
      let data = {}, status = 200;
      if (/\/auth\/login$/.test(url)) {
        const u = USERS[body.email];
        if (!u) { status = 401; data = { 'خطأ': 'لا حساب' }; }
        else data = { token: 'tok:' + u.email, user: u };
      } else if (/\/auth\/logout$/.test(url)) data = { ok: 1 };
      else if (/\/me\/store$/.test(url)) {
        if (!em || KILLED.has(em)) { status = 401; data = { 'خطأ': 'لا رمز' }; }
        else if ((opt.method || 'GET') === 'PUT') { SERVER[em] = { store: body.store, at: body.at }; data = { at: body.at }; }
        else data = SERVER[em] ? { store: SERVER[em].store, at: SERVER[em].at } : { store: null, at: '' };
      }
      return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });
    },
    document: { readyState: 'complete', addEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [] },
    location: { origin: 'https://alsad.onrender.com', href: 'https://alsad.onrender.com/',
                pathname: '/', hash: '', hostname: 'alsad.onrender.com', reload: () => {} },
    navigator: { onLine: true },
    addEventListener: () => {},
    _timers: timers,
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.FRSAN_MADRASA_ENDPOINT = 'https://wandering.example';
  ['alsad/assets/store.js', 'alsad/assets/account.js', 'alsad/assets/sync.js']
    .forEach(f => vm.runInContext(read(f), ctx, { filename: f }));
  return ctx;
}
/* إرجاءُ الرفعِ مبنيٌّ على setTimeout — فيُستوفى ههنا */
const settle = async ctx => {
  for (let i = 0; i < 8; i++) {
    ctx._timers.splice(0).forEach(f => { try { f(); } catch (e) {} });
    await new Promise(r => setImmediate(r));
  }
};

/* عملُ معلّمٍ: فصلٌ في السجلّ، واسمُه المطبوعُ ومرحلتُه في الجهاز */
function work(ctx, tag) {
  ctx.FrsanStore.put('classes', { id: 'cls-' + tag, name: 'فصلُ ' + tag, grade: 11 });
  ctx.FrsanStore.setTeacher({ name: 'معلّمُ ' + tag });
  LS.setItem('frsan-knight-name', 'معلّمُ ' + tag);
  LS.setItem('frsan-madrasa-path', JSON.stringify({ grade: 11, cls: tag }));
}
const clsIds = ctx => Object.keys(ctx.FrsanStore.load().classes || {});
const srvCls = em => Object.keys(((SERVER[em] || {}).store || {}).classes || {});

(async function () {
  /* ═══ ١) أ يدخل ويعمل ويُرفَع عملُه ═══ */
  const p1 = newPage();
  await p1.FrsanAccount.login(A_EM, 'x');
  await p1.FrsanSync.pull();
  work(p1, 'أ');
  await settle(p1);
  await p1.FrsanSync.push(true); await settle(p1);
  ok(srvCls(A_EM).join() === 'cls-أ', 'عملُ أ لم يصلْ حسابَه');
  ok(p1.FrsanStore.acct() === A_EM, 'السجلُّ لم يُوسَم ببريدِ أ');

  /* ═══ ٢) خروجُ أ: يُمحى أثرُه من الجهازِ وحدَه ═══ */
  await p1.FrsanAccount.logout(); await settle(p1);
  ok(!clsIds(p1).length, 'الخروجُ أبقى فصولَ أ في الجهاز');
  ok(!LS.getItem('frsan-knight-name'), 'الخروجُ أبقى اسمَ أ المطبوعَ في الجهاز');
  ok(!LS.getItem('frsan-madrasa-path'), 'الخروجُ أبقى مرحلةَ أ في الجهاز');
  ok(srvCls(A_EM).join() === 'cls-أ', 'الخروجُ مسَّ ما على حسابِ أ');

  /* ═══ ٣) ب يدخل على الصفحةِ نفسِها بعد خروجِ أ ═══ */
  await p1.FrsanAccount.login(B_EM, 'x');
  await p1.FrsanSync.pull(); await settle(p1);
  ok(!clsIds(p1).includes('cls-أ'), 'ب يرى فصلَ أ');
  ok(!srvCls(B_EM).includes('cls-أ'), 'فصلُ أ رُفِع إلى حسابِ ب');
  work(p1, 'ب'); await settle(p1);
  await p1.FrsanSync.push(true); await settle(p1);
  ok(srvCls(B_EM).join() === 'cls-ب', 'حسابُ ب فيه غيرُ فصلِه');
  ok(srvCls(A_EM).join() === 'cls-أ', 'حسابُ أ تلوّثَ بعملِ ب');

  /* ═══ ٤) دخولُ ب بلا خروجِ أ — التبديلُ بالبريدِ في `remember` ═══ */
  const p2 = newPage();
  LS.clear(); SS.clear(); delete SERVER[A_EM]; delete SERVER[B_EM];
  await p2.FrsanAccount.login(A_EM, 'x');
  await p2.FrsanSync.pull();
  work(p2, 'أ'); await settle(p2);
  await p2.FrsanSync.push(true); await settle(p2);
  ok(srvCls(A_EM).join() === 'cls-أ', 'عملُ أ لم يصلْ حسابَه (٤)');
  await p2.FrsanAccount.login(B_EM, 'x');
  ok(!clsIds(p2).length, 'الدخولُ ببريدٍ آخرَ أبقى سجلَّ سابقِه');
  ok(!LS.getItem('frsan-madrasa-path'), 'الدخولُ ببريدٍ آخرَ أبقى مرحلةَ سابقِه');
  ok(LS.getItem('frsan-knight-name') === USERS[B_EM].name, 'الاسمُ المطبوعُ لم يصرْ اسمَ الداخلِ الجديد');
  await p2.FrsanSync.pull(); await settle(p2);
  work(p2, 'ب'); await settle(p2);
  await p2.FrsanSync.push(true); await settle(p2);
  ok(srvCls(B_EM).join() === 'cls-ب', 'حسابُ ب فيه غيرُ فصلِه (٤)');
  ok(srvCls(A_EM).join() === 'cls-أ', 'حسابُ أ تلوّثَ بعملِ ب (٤)');

  /* ═══ ٥) عودةُ أ: يسترجع عملَه من حسابِه ═══ */
  await p2.FrsanAccount.logout(); await settle(p2);
  await p2.FrsanAccount.login(A_EM, 'x');
  await p2.FrsanSync.pull(); await settle(p2);
  ok(clsIds(p2).join() === 'cls-أ', 'أ لم يسترجعْ فصلَه من حسابِه');
  ok((p2.FrsanStore.load().teacher || {}).name === 'معلّمُ أ', 'أ لم يسترجعْ اسمَه من حسابِه');

  /* ═══ ٦) ⛔ جهازٌ فارغٌ: لا يُرفَع فراغُه قبل الجلب ═══ */
  const p3 = newPage();
  LS.clear(); SS.clear();
  await p3.FrsanAccount.login(A_EM, 'x');
  p3.FrsanStore.setTeacher({ name: 'لمسةٌ قبل الجلب' });   // تغييرٌ يسبق `pull`
  await settle(p3);
  ok(clsIds(p3).join() === 'cls-أ', 'الرفعُ سبقَ الجلبَ فلم يعدْ فصلُ أ');
  ok(srvCls(A_EM).join() === 'cls-أ', '⛔ سجلٌّ فارغٌ رُفِع فمحا عملَ أ من حسابِه');

  /* ═══ ٧) ⛔ جلسةٌ أسقطَها الخادمُ (401) ثمّ دخلَ غيرُه (فحصُ المنشورِ ٢٠٢٦-٠٩-١٦) ═══
     كان 401 يمحو الحسابَ وحدَه فلا يبقى «سابقٌ» يُقارَن به — فيرث الداخلُ سجلَّ من قبلَه
     ومرحلتَه وجولاتِه. فآخرُ بريدٍ يُحفَظ، ويُمحى الأثرُ إن دخلَ غيرُه. */
  const p4 = newPage();
  LS.clear(); SS.clear(); delete SERVER[A_EM]; delete SERVER[B_EM]; KILLED.clear();
  await p4.FrsanAccount.login(A_EM, 'x');
  await p4.FrsanSync.pull(); work(p4, 'أ'); await settle(p4);
  LS.setItem('frsan-deck-edit:12|s1|L-1', '{"x":1}');
  KILLED.add(A_EM);
  await p4.FrsanAccount.api('/me/store').catch(() => null); await settle(p4);
  ok(!p4.FrsanAccount.user(), 'الـ401 لم يُسقطِ الجلسة');
  ok(clsIds(p4).includes('cls-أ'), '⛔ الـ401 في جلسةٍ كاملةٍ محا عملًا لم يُرفَع');
  ok(LS.getItem('frsan-account-last') === A_EM, 'الـ401 لم يحفظْ آخرَ بريد');
  await p4.FrsanAccount.login(B_EM, 'x');
  ok(!clsIds(p4).includes('cls-أ'), '⛔ ب يرث سجلَّ أ بعد 401');
  ok(!LS.getItem('frsan-madrasa-path'), '⛔ ب يرث مرحلةَ أ بعد 401');
  ok(!LS.getItem('frsan-deck-edit:12|s1|L-1'), '⛔ ب يرث تعديلاتِ عرضِ أ');
  ok(!LS.getItem('frsan-account-last'), 'آخرُ بريدٍ بقيَ بعد دخولِ غيرِه');
  /* والعائدُ نفسُه بعد 401 لا يُمحى عملُه */
  KILLED.clear();
  await p4.FrsanAccount.logout(); await settle(p4);
  await p4.FrsanAccount.login(A_EM, 'x'); await p4.FrsanSync.pull(); work(p4, 'أ2'); await settle(p4);
  KILLED.add(A_EM);
  await p4.FrsanAccount.api('/me/store').catch(() => null); await settle(p4);
  KILLED.clear();
  await p4.FrsanAccount.login(A_EM, 'x');
  ok(clsIds(p4).includes('cls-أ2'), '⛔ عودةُ أ نفسِه بعد 401 محت عملَه');

  /* ═══ ٨) 🏫 جلسةُ حصّةٍ أنهاها الخادمُ: شاشةُ الفصلِ تُمحى كما لو انتهى مؤقّتُها ═══ */
  const p5 = newPage();
  LS.clear(); SS.clear(); KILLED.clear();
  await p5.FrsanAccount.login(A_EM, 'x');
  await p5.FrsanSync.pull(); work(p5, 'حصّة'); await settle(p5);
  const acc5 = JSON.parse(LS.getItem('frsan-account')); acc5.kind = 'class'; LS.setItem('frsan-account', JSON.stringify(acc5));
  KILLED.add(A_EM);
  await p5.FrsanAccount.api('/me/store').catch(() => null); await settle(p5);
  ok(!clsIds(p5).length, '⛔ جلسةُ حصّةٍ أنهاها الخادمُ أبقت سجلَّ المعلّمِ على شاشةِ الفصل');
  ok(!LS.getItem('frsan-knight-name'), '⛔ جلسةُ حصّةٍ أنهاها الخادمُ أبقت اسمَ المعلّم');

  /* ═══ ٩) والخروجُ يمحو تعديلاتِ العرضِ ومواضعَه (مفاتيحُ بالبادئة) ═══ */
  LS.setItem('frsan-deck-pos:12|s1|L-1', '3');
  await p5.FrsanAccount.login(B_EM, 'x'); await p5.FrsanAccount.logout(); await settle(p5);
  ok(!LS.getItem('frsan-deck-pos:12|s1|L-1'), '⛔ الخروجُ أبقى موضعَ العرضِ لمن بعدَه');

  console.log((fail ? '✗ ' : '✓ ') + 'حارسُ الحسابات: ' + pass + ' نجح، ' + fail + ' أخفق');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('✗ حارسُ الحسابات انكسر:', e); process.exit(1); });
