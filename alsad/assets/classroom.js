/* ============================================================
   صفّي — انضمامُ الطالب إلى صفّه وإرسالُ جولاته (المنصّة المدرسيّة)
   ============================================================
   العلّةُ (المراجعة الشاملة ٢٠٢٦-٠٩): تقدُّمُ الطالب كلُّه في جهازه،
   فلا يبلغ معلّمَه شيءٌ — والوعدُ المدرسيُّ أن تكون نتائجُ الفصل بين
   يدَي معلّمه.

   ومنذ القفل بحساب (٢٠٢٦-٠٩-٠٥) **الهويّةُ الحسابُ لا اسمٌ يُكتَب**:
   الجولةُ تُرسَل بجلسة الطالب (`FrsanAccount`)، فتُحفَظ له في «نتائجي»
   على كلِّ حال، وتبلغ معلّمَه إن كان في صفّه. والانضمامُ برمز الفصل
   عند الخادم، وصفوفُه مع حسابه لا في هذا الجهاز وحدَه.

   ⚠️ **وطبقةٌ لا تعمل بلا حساب**: ما لم يُضبَط عنوانُ الوركر
   (`alsad/data/alsad-endpoint.js`) ويدخل الطالبُ بحسابه، فـ`enabled()`
   كاذبةٌ ولا يُرسَل شيء — تعمل المنصّةُ كما كانت.

   ⚖️ ولا يُرسَل من الجولة إلّا ما يحتاجه المعلّم: عنوانُها وصفُّها ·
   كم أجاب وكم أصاب · ومواطنُ تعثّره (ميدانُها ونصُّ سؤالها). **لا
   مُعرِّفَ جهازٍ ولا موقع.**

   العقدُ في الجهاز (§١٤): `frsan-class-queue` = جولاتٌ لم تصل بعد
   (تُعاد المحاولةُ لاحقًا، فانقطاعُ شبكة المدرسة لا يُضيّع جولة).
   ============================================================ */
window.FrsanClassroom = (function () {
  'use strict';

  var KEY_QUEUE = 'frsan-class-queue';
  var MAX_QUEUE = 40;

  function acc() { return window.FrsanAccount || null; }
  function enabled() { var A = acc(); return !!(A && A.enabled() && A.user()); }

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* صفُّ الطالب: أوّلُ صفوف حسابه (وقد يكون في أكثرَ من صفٍّ) */
  function classes() { var A = acc(); var u = A && A.user(); return (u && u.classes) || []; }
  function joined() { var c = classes(); return c.length ? c[0] : null; }

  function join(code) {
    if (!enabled()) return Promise.reject({ msg: 'سجِّلِ الدخولَ أوّلًا' });
    code = String(code || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
    if (!/^[A-Z2-9]{6,8}$/.test(code)) return Promise.reject({ msg: 'رمزٌ غيرُ سليم — ستّةُ محارف' });
    return acc().api('/class/' + code + '/join', { method: 'POST', body: {} }).then(function (d) {
      var list = classes().filter(function (c) { return c.code !== d.code; });
      list.unshift({ code: d.code, label: d.label, grade: d.grade, teacher: d.teacher });
      acc().setClasses(list);
      return d;
    });
  }
  function leave(code) {
    if (!enabled()) return Promise.resolve();
    var cur = code || (joined() || {}).code;
    if (!cur) return Promise.resolve();
    return acc().api('/class/' + cur + '/leave', { method: 'POST', body: {} }).then(function () {
      acc().setClasses(classes().filter(function (c) { return c.code !== cur; }));
    });
  }

  /* ============================================================
     الطابور: ما لم يصل يُحفَظ ويُعاد إرسالُه
     ============================================================
     شبكةُ المدرسة تنقطع، والطالبُ يُغلق اللوحَ قبل أن تصل الجولة.
     فتُقيَّد في الجهاز وتُرسَل عند أوّل فرصةٍ تالية (فتحُ المدخل، أو
     نهايةُ جولةٍ أخرى). */
  function queue() { var q = read(KEY_QUEUE, []); return Array.isArray(q) ? q : []; }
  /* 🪪 **والجولةُ تحمل صاحبَها** (فحصُ المنشورِ ٢٠٢٦-٠٩-١٦): كانت جولةُ طالبٍ لم تصلْ تُرسَل
     برمزِ من دخلَ بعدَه على الجهاز. فتُقيَّد باسمِ بريدِه، ولا يُرسِلها إلّا هو. */
  function me() { var u = acc() && acc().user ? acc().user() : null; return u && u.email ? String(u.email).trim().toLowerCase() : ''; }
  function enqueue(payload) { var q = queue(); q.push({ by: me(), body: payload }); write(KEY_QUEUE, q.slice(-MAX_QUEUE)); }

  /* يُرسِل ما في الطابور واحدةً واحدة، ويقف عند أوّل إخفاقِ شبكةٍ
     فيبقى الباقي مقيَّدًا. وطلبٌ مرفوضٌ (٤٠٠) يُسقَط وحدَه — لا معنى
     لإعادته. */
  function flush() {
    if (!enabled()) return Promise.resolve(0);
    var q = queue();
    if (!q.length) return Promise.resolve(0);
    var sent = 0;
    function step() {
      if (!q.length) { write(KEY_QUEUE, q); return sent; }
      var it = q[0], body = it && it.body ? it.body : it;
      /* ⛔ جولةُ غيرِك تُسقَط ولا تُرسَل باسمِك */
      if (it && it.body && it.by !== me()) { q.shift(); return step(); }
      return acc().api('/round', { body: body }).then(function () {
        q.shift(); sent++; write(KEY_QUEUE, q);
        return step();
      }).catch(function (er) {
        if (er && er.status >= 400 && er.status < 500 && er.status !== 401 && er.status !== 429) { q.shift(); write(KEY_QUEUE, q); return step(); }
        write(KEY_QUEUE, q); return sent;
      });
    }
    return Promise.resolve(step());
  }

  /* يُستدعى من اللوح عند تمام الجولة — بسجلّ الجولة نفسِه
     (`frsan-games`) لا بعقدٍ جديد. */
  function sendRound(rec, gradeName) {
    if (!enabled()) return Promise.resolve(false);
    var missed = (rec && rec.missed) || [];
    var cls = joined();
    var payload = {
      code: cls ? cls.code : '',
      title: (rec && rec.title) || '',
      grade: gradeName || '',
      answered: (rec && rec.answered) || 0,
      total: (rec && rec.total) || 0,
      correct: Math.max(0, ((rec && rec.answered) || 0) - missed.length),
      missed: missed.map(function (m) { return { field: m.col || '', q: m.q || '' }; }),
    };
    enqueue(payload);
    return flush().then(function (n) { return n > 0; });
  }

  return {
    enabled: enabled, joined: joined, classes: classes, join: join, leave: leave,
    sendRound: sendRound, flush: flush,
    pending: function () { return queue().length; },
  };
})();
