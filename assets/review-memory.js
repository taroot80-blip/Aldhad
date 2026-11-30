/* ============================================================
   ذاكرةُ المراجعة المتباعدة — منصة فرسان العربية
   ============================================================
   كان سُلَّمُ المراجعة (١، ٣، ٧، ١٦، ٣٥ يومًا) في «ساحة الإعراب» وحدَها،
   وبقيت أربعةُ آلاف سؤالٍ في سائر الأقسام بلا ذاكرة: يخطئ اللاعبُ في
   السؤال فلا يعود إليه إلا مصادفةً.

   فهذه طبقةٌ **واحدة** تخدم الأقسامَ كلَّها:
     • تُقيّد كلَّ خطأٍ بمعرّف سؤاله (`miss`)،
     • وترفعه في السُّلَّم إذا أُتقِن (`hit`)،
     • وتُخرج ما حان موعدُه (`queue`) لوضع «الإعادة».

   ثلاثةُ حُرّاس، وهي شرطُ صحّة ما تُخرج:
     ١) **لا تُقيَّد إلا أسئلةٌ موجودةٌ في البنوك المحمَّلة.** فالسؤالُ
        الذي حُذف أو غُيِّر معرّفُه لا يُعاد على اللاعب، ولا يُخرَج من
        السجلّ نصٌّ محفوظٌ عنده — يُقرأ من البنك في كل مرّة، فما صُوِّب
        في المصدر ظهر مصوَّبًا في الإعادة.
     ٢) **الميدانُ المدرسيّ خارجَها** بقرار المالك: يبقى معزولًا يعمل
        بالاختيار من متعدد كما هو.
     ٣) **لا يُخترع حكمٌ ههنا**: لا تعرف هذه الطبقةُ نحوًا ولا صرفًا،
        وإنما معرّفاتٍ وتواريخ. والصوابُ والخطأُ يأتيانها من مُشغِّلها.
   ============================================================ */
window.FrsanReview = (function () {
  'use strict';

  var KEY = 'frsan-review';
  /* السُّلَّم نفسُه المعتمَد في ساحة الإعراب — والوحدةُ لأنّ الذاكرةَ
     واحدةٌ عند اللاعب وإن تعدّدت الأقسام. */
  var LADDER = [1, 3, 7, 16, 35];
  var DAY = 86400000;

  function now() { return Date.now(); }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return (raw && typeof raw === 'object' && raw.items && typeof raw.items === 'object')
        ? raw : { items: {} };
    } catch (e) { return { items: {} }; }
  }
  function save(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }

  /* ---------- الحارسُ الأول: السؤالُ موجودٌ في بنكٍ محمَّل ---------- */
  var index = null, indexAt = 0;
  function bankIndex() {
    /* تُحمَّل البنوكُ كسولًا، فيُعاد البناءُ إن تغيّر عددُ الأراضي. */
    var B = window.FRSAN_BANK || {};
    var keys = Object.keys(B), sig = keys.length;
    if (index && indexAt === sig) return index;
    var out = {};
    keys.forEach(function (land) {
      if (isSchool(land)) return;                 // الحارسُ الثاني
      (B[land] || []).forEach(function (q) {
        if (q && q.id) out[q.id] = { land: land, topic: q.topic || null };
      });
    });
    index = out; indexAt = sig;
    return out;
  }

  /* ---------- الحارسُ الثاني: الميدانُ المدرسيّ معزول ---------- */
  function isSchool(land) {
    if (land === 'madrasa' || land === 'school') return true;
    var F = window.FRSAN;
    if (!F || !F.topicById) return false;
    return false;
  }
  function schoolTopic(topic) {
    var F = window.FRSAN;
    if (!F || !F.topicById || !topic) return false;
    var t = F.topicById(topic);
    return !!(t && (t.sci || t.land) === 'madrasa');
  }

  /* السؤالُ كما هو في البنك الآن — لا نسخةَ محفوظة. */
  function questionOf(id) {
    var meta = bankIndex()[id];
    if (!meta) return null;
    var arr = (window.FRSAN_BANK || {})[meta.land] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function known(id) {
    if (!id) return false;
    var meta = bankIndex()[id];
    if (!meta) return false;
    return !schoolTopic(meta.topic);
  }

  function dueAt(step, at) {
    var i = Math.max(0, Math.min(step, LADDER.length - 1));
    return (at || now()) + LADDER[i] * DAY;
  }

  /* ---------- التقييد ---------- */
  /* خطأ: يعود السؤالُ إلى أوّل السُّلَّم، فيُعاد غدًا. */
  function miss(id) {
    if (!known(id)) return false;
    var st = load(), r = st.items[id] || { misses: 0, hits: 0, step: 0 };
    r.step = 0;
    r.misses = (+r.misses || 0) + 1;
    r.at = now();
    r.due = dueAt(0, r.at);
    st.items[id] = r;
    save(st);
    return true;
  }

  /* إصابة: ترفعه درجةً — ولا تُدخله السجلَّ ابتداءً. فالسجلُّ سجلُّ
     تعثّرٍ، ومن لم يتعثّر فيه فلا شأنَ للإعادة به. */
  function hit(id) {
    if (!known(id)) return false;
    var st = load(), r = st.items[id];
    if (!r) return false;
    r.hits = (+r.hits || 0) + 1;
    r.step = Math.min((+r.step || 0) + 1, LADDER.length - 1);
    r.at = now();
    r.due = dueAt(r.step, r.at);
    st.items[id] = r;
    save(st);
    return true;
  }

  /* ---------- الإخراج ---------- */
  /* ما حان موعدُه: الأقدمُ استحقاقًا أوّلًا، ثم الأكثرُ تعثّرًا. */
  function queue(limit) {
    var st = load(), t = now(), out = [];
    Object.keys(st.items).forEach(function (id) {
      var r = st.items[id];
      if (!r || !r.due || r.due > t) return;
      var q = questionOf(id);
      if (!q) return;                       // حُذف أو غُيِّر معرّفُه
      out.push({ id: id, q: q, step: +r.step || 0, misses: +r.misses || 0, due: r.due });
    });
    out.sort(function (a, b) { return (a.due - b.due) || (b.misses - a.misses); });
    return limit ? out.slice(0, limit) : out;
  }

  function tally() {
    var st = load(), t = now();
    var o = { total: 0, due: 0, later: 0, mastered: 0, orphan: 0 };
    Object.keys(st.items).forEach(function (id) {
      var r = st.items[id];
      if (!questionOf(id)) { o.orphan++; return; }
      o.total++;
      if (r.due && r.due <= t) o.due++; else o.later++;
      if (r.step >= LADDER.length - 1) o.mastered++;
    });
    return o;
  }

  /* موعدُ أقرب مراجعةٍ قادمة (لعرضه حين يفرغ الطابور). */
  function nextDue() {
    var st = load(), t = now(), best = null;
    Object.keys(st.items).forEach(function (id) {
      var r = st.items[id];
      if (!r || !r.due || r.due <= t || !questionOf(id)) return;
      if (best === null || r.due < best) best = r.due;
    });
    return best;
  }

  /* تنظيفُ ما لم يعد له سؤالٌ في البنوك — يُستدعى بعد تحميلها كلِّها. */
  function prune() {
    var st = load(), n = 0;
    Object.keys(st.items).forEach(function (id) {
      if (!questionOf(id)) { delete st.items[id]; n++; }
    });
    if (n) save(st);
    return n;
  }

  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  return {
    LADDER: LADDER, KEY: KEY,
    miss: miss, hit: hit, known: known, questionOf: questionOf,
    queue: queue, tally: tally, nextDue: nextDue, prune: prune, clear: clear
  };
})();
