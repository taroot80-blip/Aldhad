/* ============================================================
   مزامنةُ سجلِّ المعلّم مع حسابه — FrsanSync (أمرُ المالك ٢٠٢٦-٠٩-١٠)
   ============================================================
   «الحين بعد أن أصبح لكلِّ معلّمٍ يوزر، أريد أن تُحفَظ البياناتُ على
   حسابهم لا على جهازهم».

   الجهازُ يبقى **ذاكرةً عاملة** (localStorage عبر `FrsanStore`) فتعمل
   الأدواتُ بلا انتظارِ الشبكة، والحسابُ هو **الأصلُ**: كلُّ حفظٍ في
   السجلّ يُرفَع إلى `PUT /me/store` بعد ثوانٍ من آخرِ تغييرٍ (إرجاءٌ
   يجمع الضرباتِ المتتابعةَ في كتابةٍ واحدةٍ — فالكتابةُ في KV محدودة)،
   وعند الدخولِ يُسحَب `GET /me/store` فيُقارَن بالمحلّيّ.

   ⚖️ **الأحدثُ يغلب، ولا يُمحى شيءٌ بلا مقارنة**:
     - الخادمُ أحدثُ أو الجهازُ فارغ ← يُستورَد سجلُّ الخادم.
     - الجهازُ أحدثُ ← يُرفَع.
     - `PUT` رُدَّ 409 (سبقه جهازٌ آخر) ← يُؤخَذ ما على الخادم.
   والمقياسُ `at` — وقتُ آخرِ حفظٍ في السجلّ (`FrsanStore.load().at`).

   والانقطاعُ لا يُوقِف العمل: يُرفَع ما فات عند عودةِ الشبكة (`online`)
   وعند إغلاقِ الصفحة (`pagehide` بـ`keepalive`).

   ⚠️ **طبقةٌ زائدةٌ لا شرط**: بلا وركرٍ (`FrsanAccount.enabled()`) أو
   بلا حسابِ معلّمٍ لا تفعل شيئًا — فالمنصّةُ تعمل كما كانت.

   الواجهة:
     FrsanSync.enabled()          — أَتعمل؟
     FrsanSync.pull()             — سحبٌ ومقارنة (Promise<'server'|'local'|'same'|'off'>)
     FrsanSync.push(now)          — رفعٌ (مُرجأٌ، أو فوريٌّ بـnow)
     FrsanSync.state()            — {status, at, error}
     FrsanSync.onState(f)         — لسطرِ الحالة في الواجهة
   ============================================================ */
window.FrsanSync = (function () {
  'use strict';

  var DELAY = 4000;                 // إرجاءُ الرفع بعد آخرِ تغيير
  var timer = null, inflight = null, dirty = false;
  var st = { status: 'off', at: '', error: '' };
  var listeners = [];

  function A() { return window.FrsanAccount || null; }
  function S() { return window.FrsanStore || null; }
  function enabled() {
    var a = A(), s = S();
    return !!(a && s && a.enabled() && a.user() && a.user().role === 'teacher');
  }
  function set(patch) {
    Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    listeners.forEach(function (f) { try { f(st); } catch (e) {} });
  }
  function localAt() { var s = S(); try { return (s.load().at) || ''; } catch (e) { return ''; } }

  /* ---- الرفع ---- */
  function doPush() {
    if (!enabled()) return Promise.resolve('off');
    if (inflight) { dirty = true; return inflight; }
    var s = S(), snap = s.load(), at = snap.at || new Date().toISOString();
    set({ status: 'saving', error: '' });
    inflight = A().api('/me/store', { method: 'PUT', body: { store: snap, at: at } })
      .then(function (d) {
        set({ status: 'saved', at: d.at || at });
        return 'local';
      }, function (er) {
        if (er && er.status === 409 && er.data && er.data.store) {
          /* سبقنا جهازٌ آخر: يُدمَجُ سجلًّا سجلًّا ثمّ يُرفَعُ المدموجُ —
             فلا يسقط عملُ أحدِ الجهازَين. */
          mergeAdopt(er.data.store, true);
          dirty = true;
          set({ status: 'saved', at: er.data.at || '' });
          return 'server';
        }
        set({ status: 'error', error: (er && er.msg) || 'تعذّر الحفظُ على الحساب' });
        dirty = true;
        return 'error';
      })
      .then(function (r) {
        inflight = null;
        if (dirty && r !== 'error') { dirty = false; return doPush(); }
        return r;
      });
    return inflight;
  }
  function push(now) {
    /* أوّلُ تغييرٍ قبل الجلب: يُجلَب أوّلًا ثمّ يُرفَع من داخلِ الجلب */
    if (enabled() && !pulledFor(whoami())) { dirty = true; return pull(); }
    if (!enabled()) return Promise.resolve('off');
    if (now) { if (timer) { clearTimeout(timer); timer = null; } return doPush(); }
    set({ status: 'pending' });
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; doPush(); }, DELAY);
    return Promise.resolve('queued');
  }

  /* يستورد لقطةَ الخادم بلا إطلاقِ رفعٍ مضادّ */
  var adopting = false;
  function adopt(store) {
    var s = S(); if (!s || !store) return false;
    adopting = true;
    var ok;
    try { ok = s.importObject({ app: 'frsan-madrasa', v: store.v || s.VERSION, store: store }); }
    finally { adopting = false; }
    /* ⚖️ والسجلُّ المجلوبُ يُوسَم بحسابِ صاحبِه فورًا — وإلّا عُدَّ في
       المرّةِ التاليةِ سجلَّ جهازٍ بلا حساب (بقيّةَ الطريقةِ القديمة). */
    try {
      var u = A() && A().user();
      if (ok && u && u.email && s.useAccount) s.useAccount(u.email);
    } catch (e) {}
    return ok;
  }

  /* ============================================================
     الدمجُ سجلًّا سجلًّا (٢٠٢٦-٠٩-١٠)
     ============================================================
     كان التعارضُ يُحسَم باللقطةِ كلِّها: الأحدثُ يغلب فيسقط عملُ الجهازِ
     الآخرِ كلُّه ولو كان في فصلٍ لم يمسَّه الأوّل. وذاك مقبولٌ لمعلّمٍ
     على جهازٍ واحد، **ونادرٌ لا مستحيل** أن يفتح جهازَين.

     ⚖️ **فصار الدمجُ بالسجلّ**: كلُّ سجلٍّ في المجموعات يحمل `id`
     و`updatedAt` (عدّةُ المزامنةِ التي وُضِعت يومَ بُني السجلُّ، §١٢-ز)
     — فتُجمَع المجموعتان، وما تعارضَ فيه سجلٌّ بعينِه رجّحَ `updatedAt`.
     فلا يضيع فصلٌ فتحه في المدرسةِ لأنّه حضّرَ درسًا في البيت.

     ⚠️ **وما لا `updatedAt` له يبقى على الأحدثِ لقطةً**: `teacher`
     و`nawatij` خرائطُ بلا طوابعَ لكلِّ مفتاح — فيُؤخَذُ جانبُ اللقطةِ
     الأحدثِ فيهما، وهو ما كان يقع في الحالَين قبلُ. */
  /* ⚠️ **وكلُّ مجموعةٍ تُضاف إلى السجلِّ تُضاف ههنا** — وإلّا حُسِمَ
     تعارضُها باللقطةِ كلِّها فسقط عملُ أحدِ الجهازَين. سقطت `calendar`
     و`timetable` حين بُنيتا (٢٠٢٦-٠٩-١٢): فمن عطَّل يومًا في البيتِ
     وأدخلَ جدولَه في المدرسةِ ضاع أحدُهما. */
  var COLLS = ['preps', 'classes', 'students', 'sessions', 'assessments', 'grades', 'wheel',
               'evidence', 'remedies', 'diagnostics', 'plans', 'achievements',
               'calendar', 'timetable', 'notebooks', 'deckpos', 'cv', 'outputs'];
  function newer(a, b) {
    return String((b && b.updatedAt) || '') > String((a && a.updatedAt) || '') ? b : a;
  }
  function mergeStores(local, server, serverNewer) {
    var out = {}, i;
    var flat = serverNewer ? server : local, other = serverNewer ? local : server;
    /* الأصلُ جانبُ اللقطةِ الأحدثِ، ثمّ تُدمَجُ المجموعاتُ فوقَه */
    Object.keys(flat || {}).forEach(function (k) { out[k] = flat[k]; });
    Object.keys(other || {}).forEach(function (k) { if (!(k in out)) out[k] = other[k]; });
    for (i = 0; i < COLLS.length; i++) {
      var name = COLLS[i];
      var A = (local && local[name]) || {}, B = (server && server[name]) || {};
      var m = {}, ids = Object.keys(A);
      Object.keys(B).forEach(function (id) { if (ids.indexOf(id) === -1) ids.push(id); });
      ids.forEach(function (id) {
        if (!A[id]) m[id] = B[id];
        else if (!B[id]) m[id] = A[id];
        else m[id] = newer(A[id], B[id]);
      });
      out[name] = m;
    }
    out.v = Math.max(+(local && local.v) || 0, +(server && server.v) || 0) || (S() && S().VERSION);
    return out;
  }
  /* يُدمَجُ ثمّ يُكتَبُ ثمّ يُرفَعُ المدموجُ — فالجهازانِ يستويانِ عليه */
  function mergeAdopt(server, serverNewer) {
    var s = S(); if (!s) return false;
    var merged = mergeStores(s.load(), server, serverNewer);
    return adopt(merged);
  }

  /* ---- السحب عند الدخول ---- */
  /* ⛔ **لا رفعَ قبل جلبٍ ناجح** (٢٠٢٦-٠٩-١٢): كان يمكن أن يُرفَع سجلُّ
     الجهازِ قبل أن يُعرَف ما في الحساب — فيمحو عملَ صاحبِه. فأوّلُ ما
     يقع هو الجلبُ، وما قبلَه من تغييراتٍ يُؤجَّل إليه.
     ⚖️ **والشرطُ بالبريدِ لا بالصفحة**: جهازٌ خرج منه فلانٌ ودخل غيرُه
     في الصفحةِ نفسِها ⇒ جلبُ الأوّلِ لا يُجيز الرفعَ لحسابِ الثاني. */
  var pulledEmail = '';
  function whoami() { var u = A() && A().user(); return (u && u.email) || ''; }
  function pulledFor(em) { return !!em && pulledEmail === em; }
  function pull() {
    if (!enabled()) { set({ status: 'off' }); return Promise.resolve('off'); }
    /* ⛔ **قبل كلِّ شيء: أَلهذا الداخلِ سجلُّ الجهاز؟** فإن كان السجلُّ
       لحسابٍ آخرَ مُحيَ (`useAccount`) فلا يُدمَج عملُ فلانٍ بحسابِ
       غيرِه ولا يُرفَع إليه (بلاغُ المالك ٢٠٢٦-٠٩-١٢). */
    var u0 = A() && A().user();
    var untagged = false;
    if (u0 && u0.email && S() && S().useAccount) {
      try { untagged = !S().acct(); S().useAccount(u0.email); } catch (e) {}
    }
    set({ status: 'loading', error: '' });
    return A().api('/me/store').then(function (d) {
      pulledEmail = whoami();
      var mine = localAt();
      var s = S(), local = s.load();
      var localEmpty = !Object.keys(local.classes || {}).length && !Object.keys(local.preps || {}).length
        && !Object.keys(local.students || {}).length && !Object.keys(local.diagnostics || {}).length;
      /* ⛔ **سجلٌّ في الجهازِ بلا حساب** = بقيّةُ الطريقةِ القديمة: إن كان
         للحسابِ سجلٌّ على الخادمِ فهو المعتمَد ويُمحى المحلّيُّ؛ وإن لم
         يكن (أوّلُ رفعةٍ) رُفِع مرّةً واحدةً ثمّ صار الحسابُ هو الأصل. */
      if (untagged && !localEmpty && d && d.store) {
        s.clearAll();
        adopt(d.store);
        if (u0 && u0.email) s.useAccount(u0.email);
        set({ status: 'saved', at: d.at });
        return 'server';
      }
      if (d && d.store && d.at && (localEmpty || d.at > mine)) {
        /* الجهازُ فارغٌ ⇒ يُؤخَذُ الخادمُ كما هو؛ وإلّا دُمِجَ فلا يسقط
           ما عمله ههنا بين رفعةٍ وأخرى. */
        if (localEmpty) adopt(d.store);
        else { mergeAdopt(d.store, true); doPush(); }
        set({ status: 'saved', at: d.at });
        return 'server';
      }
      if (!d || !d.store || (mine && mine > d.at)) {
        if (!localEmpty) {
          if (d && d.store) mergeAdopt(d.store, false);   // المحلّيُّ أحدثُ، ومع ذلك لا يُهدَرُ سجلٌّ من الخادم
          return doPush().then(function () { return 'local'; });
        }
      }
      set({ status: 'saved', at: (d && d.at) || mine });
      return 'same';
    }, function (er) {
      set({ status: 'error', error: (er && er.msg) || 'تعذّر جلبُ السجلّ من الحساب' });
      return 'error';
    });
  }

  /* ---- الربط ---- */
  function bind() {
    var s = S(); if (!s) return;
    s.onChange(function () { if (!adopting) push(false); });
    window.addEventListener('online', function () { if (dirty || st.status === 'error') push(true); });
    /* عند مغادرةِ الصفحة: ما لم يُرفَع بعدُ يُرفَع الآن بـkeepalive */
    window.addEventListener('pagehide', function () {
      if (!enabled() || !(timer || dirty)) return;
      try {
        var a = A(), snap = s.load();
        fetch(a.endpoint() + '/me/store', {
          method: 'PUT', keepalive: true,
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + a.token() },
          body: JSON.stringify({ store: snap, at: snap.at || new Date().toISOString() }),
        });
      } catch (e) {}
    });
  }
  if (S()) bind(); else document.addEventListener('DOMContentLoaded', bind);

  /* ---- سطرُ الحالة (للواجهة) ---- */
  var LABEL = {
    off: '', loading: '⏳ يُجلَب سجلُّك من حسابك…', pending: '✎ تغييرٌ لم يُحفَظ بعد…',
    saving: '☁️ يُحفَظ على حسابك…', saved: '☁️ محفوظٌ على حسابك', error: '⚠️ لم يُحفَظ على الحساب — يُعاد عند عودة الشبكة',
  };
  /* ============================================================
     ⛔ **ورسالةُ الخطأِ الثابتةُ كانت تُخفي رسالةَ الخادمِ الحقيقيّة**
     (مراجعةُ ٢٠٢٦-٠٩-٢٢، مع رفعِ سقفِ ملفِّ العرضِ إلى ١م.ب)
     ============================================================
     `doPush`/`pull` يقيِّدان `st.error` من `A().api` — وهي **دائمًا**
     رسالةٌ عربيّةٌ مفيدةٌ (نصُّ الخادمِ `d.خطأ`، أو رسالتا انقطاعِ
     الشبكةِ في `account.js api()`) لا نصًّا تقنيًّا خامًا. وكان `label`
     يطرحها ويعرض «يُعاد عند عودة الشبكة» **دائمًا** — فمعلّمٌ فشلت
     مزامنتُه لأنّ سجلَّه جاوز سقفَ الخادمِ (٤١٣ «السجلُّ أكبرُ من
     الحدّ») يرى رسالةَ شبكةٍ لا تصفُ عِلّتَه، فينتظر عودةَ شبكةٍ لن
     تُصلِح شيئًا. ✅ **فتُفضَّل رسالةُ الخادمِ إن وُجدت**، والنصُّ
     الثابتُ احتياطٌ لا أصل. */
  function label() { return (st.status === 'error' && st.error) ? ('⚠️ ' + st.error) : (LABEL[st.status] || ''); }

  return {
    enabled: enabled, pull: pull, push: push,
    state: function () { return { status: st.status, at: st.at, error: st.error }; },
    label: label, onState: function (f) { listeners.push(f); },
    mergeStores: mergeStores,     // مكشوفةٌ ليجرّبَها الحارسُ فعلًا
    DELAY: DELAY,
  };
})();
