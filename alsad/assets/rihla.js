/* ============================================================
   🗺️ رحلةُ الملخّصات — محرّكُها
   ============================================================
   اللعبةُ الثانيةُ في «اللعبِ والتحدّي» (أمرُ المالك ٢٠٢٦-٠٩-١٩)، ومادّتُها
   في `alsad/data/school-rihla.js` ببنيتِها الأصليّةِ لم تُمَسّ.

   ⚖️ **وما زِيدَ عليها ليصيرَ لعبةً احترافيّةً** — وكلُّه خارجَ البنية:
   ① **الرحلةُ تُستأنَف**: كانت تضيع بإغلاقِ الصفحة، فصارت تُحفَظ في
      الجهازِ درسًا درسًا (`rihla-*`) فيعود الطالبُ إلى حيث وقف.
   ② **الاسمُ من الحساب** لا من استمارةِ دخولٍ ثانية — فالطالبُ داخلٌ
      أصلًا، ولا يُسأل ما تعرفه المنصّة.
   ③ **لا خبرَ يخرج إلى جهةٍ خارجيّة**: كان الأصلُ يبعث الاسمَ والدرجةَ
      إلى `script.google.com`. ⛔ **فسقطَ** (قاعدةُ الخصوصيّة) —
      والحصيلةُ في الجهازِ وحدَه، ومع حسابِ صاحبِها إن شاء.
   ④ **زرُّ رجوعٍ واحدٌ ومسارٌ في السطرِ العلويّ** (قاعدةُ المنصّةِ الأولى).
   ⑤ **بلا اعتمادياتٍ من شبكة**: الرادارُ مرسومٌ `SVG` بيدِنا بدلَ
      `Chart.js`، والاحتفاءُ من `FrsanCelebrate`، والصوتُ من `FrsanAudio`،
      واللونُ من «مكتبةِ القنديل» — فتعملُ الرحلةُ بلا إنترنت.
   ⑥ **المعالجاتُ السطريّةُ سقطت**: مستمعٌ واحدٌ مفوَّضٌ على الجذر.
   ⑦ **سؤالُ الحسمِ يُوزَّع على العوالمِ الستّة** لا يُنتقى عشوائيًّا من
      كومةٍ واحدة — فلا تقع خمستُه في عالَمٍ واحد.

   ⛔ **ولا تُخلَط بلوحةِ التحدّي**: بنكُها مادّةُ المالكِ لا مادّةُ
   الوزارة، فلا يدخل `banks/*` ولا يُحسَب في نسبةِ العزو (§٣-٦-ب).
   ============================================================ */
(function () {
  'use strict';

  var R = window.FRSAN_RIHLA;
  var root = document.getElementById('rihla-app');
  if (!R || !root) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function AR(v) { return window.FrsanNum ? window.FrsanNum.ar(v) : String(v); }
  function snd(n) { try { if (window.FrsanAudio) window.FrsanAudio.emit(n); } catch (e) {} }
  function cheer(t) { try { if (window.FrsanCelebrate) window.FrsanCelebrate.fire(t); } catch (e) {} }
  /* ⚠️ **والبحثُ في المستندِ لا في جوفِ الرحلةِ وحدَه** (زلّةٌ بانت بالفحص
     ٢٠٢٦-٠٩-١٩): سؤالُ الحسمِ وبطاقةُ الحصيلةِ نافذتانِ خارجَ `#rihla-app`
     — فبحثٌ محصورٌ في الجوفِ يردُّ فراغًا، ثمّ ترمي `null.hidden`
     فتقفُ اللعبةُ بلا سؤالِ حسمٍ ولا حصيلة. */
  function $(sel, el) { return (el || document).querySelector(sel); }

  /* ============================================================
     🏫 **رحلةٌ لكلِّ مرحلةٍ لا رحلةٌ واحدة** (أمرُ المالك ٢٠٢٦-٠٩-١٩:
     «الأسئلةُ **لكلِّ المراحل** تكون حسبَ محتوى موقعِ وزارةِ التربية»)
     ============================================================
     كانت الرحلةُ للثاني عشرَ وحدَه، فصارت `journeys` — لكلِّ صفٍّ رحلتُه.
     والصفُّ يُقرأُ من مسارِ الجهازِ ثمّ من الحساب، ⚖️ **ومن لا رحلةَ
     لصفِّه يُقال له ذلك صراحةً** ولا يُملأُ فراغُه بمادّةٍ مؤلَّفة. */
  var JS = (R.journeys || []).slice().sort(function (a, b) { return a.grade - b.grade; });
  function deviceGrade() {
    try {
      var p = JSON.parse(localStorage.getItem('frsan-madrasa-path') || 'null');
      if (p && +p.grade) return +p.grade;
    } catch (e) {}
    try {
      var u = window.FrsanAccount && window.FrsanAccount.user && window.FrsanAccount.user();
      if (u && +u.grade) return +u.grade;
    } catch (e) {}
    return 0;
  }
  var GR = deviceGrade();
  function journeyOf(g) {
    for (var i = 0; i < JS.length; i++) if (JS[i].grade === g) return JS[i];
    return null;
  }
  var J = journeyOf(GR) || (JS.length === 1 ? JS[0] : null);

  /* ---------- مُعرِّفاتُ الدروسِ وعدُّ نجومِها ---------- */
  /* 🔑 **المعرّفُ من موضعِه في البنية** — عالَمٌ/موضوعٌ/درس، فلا يتبدّل
     ما دامت البنيةُ لم تتبدّل، ويصلح مفتاحَ حفظ. */
  function lessonId(w, t, l) { return 'l' + w + '_' + t + '_' + l; }
  function walk(fn) {
    if (!J) return;
    J.worlds.forEach(function (w, wi) {
      w.topics.forEach(function (t, ti) {
        t.lessons.forEach(function (l, li) { fn(l, wi, ti, li, w, t); });
      });
    });
  }
  /* نجومُ الدرس: سؤالا اختيارٍ، أو سؤالُ اختيارٍ وتحدّي كتابة — اثنتان دائمًا */
  function starsOf(l) { return (l.objQuestion ? 1 : 0) + (l.objQuestion2 ? 1 : 0) + (l.subjQuestion ? 1 : 0); }
  var MAX_LESSON = 0, PER_WORLD = {};
  walk(function (l, wi) { MAX_LESSON += starsOf(l); PER_WORLD[wi] = (PER_WORLD[wi] || 0) + starsOf(l); });
  var BOSS = R.bossCount || 5;
  var MAX_ALL = MAX_LESSON + BOSS;
  /* ⚑ **وسقوفُ كلِّ رحلةٍ سقوفُها** — فتُعادُ عند تبديلِ الصفّ */
  function recount() {
    MAX_LESSON = 0; PER_WORLD = {};
    walk(function (l, wi) { MAX_LESSON += starsOf(l); PER_WORLD[wi] = (PER_WORLD[wi] || 0) + starsOf(l); });
    MAX_ALL = MAX_LESSON + BOSS;
  }

  /* ============================================================
     📜 **وسمُ مصدرِ السؤال — بالمصنِّفِ الواحدِ الذي تقرؤه اللوحة**
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٩: «نعم تُطبَّق نفسُ القواعدِ العامّةِ على هذه
     اللعبة». فما في §٣-٦-ب حكمُ الرحلةِ أيضًا: ما ليس وزاريًّا بعينِه
     **يحمل وسمًا ظاهرًا** (✎) حتّى يُستبدَل.
     ⚑ **ولا مصنِّفَ ثانٍ**: `assets/src-kind.js` هو هو — فمن بدّلَ قواعدَ
     العزوِ هناك تبدّلت ههنا، ولا يفترق حكمُ اللوحةِ عن حكمِ الرحلة. */
  function srcOf(l, n) { return (n === 2 ? l.src2 : n === 3 ? l.srcS : l.src) || ''; }
  function srcTag(l, n) {
    var K = window.FrsanSrcKind;
    if (!K || !K.label) return '';
    var q = { src: srcOf(l, n) };
    return '<div class="rh-src' + (K.ministry(q) ? ' moe' : '') + '">' + esc(K.label(q)) + '</div>';
  }

  /* ============================================================
     💾 الحفظُ — الرحلةُ تُستأنَف ولا تضيع بإغلاقِ الصفحة
     ============================================================
     ⚖️ **والمخزنُ الجهازُ وحدَه**: لا خادمَ ولا جهةَ خارجيّة. ومفتاحُه
     يحمل البريدَ إن كان حسابٌ، فيفترق طالبانِ على جهازٍ واحد. */
  var KEY = 'frsan-rihla-v1';
  /* 👤 **والاسمُ من الحسابِ لا من استمارةٍ ثانية**: كان الأصلُ يسأل
     الطالبَ اسمَه وصفَّه في شاشةِ دخولٍ قبل الرحلة — وهو داخلٌ بحسابِه
     أصلًا. ⚖️ ومن لا حسابَ له (الوركرُ غيرُ منشور) تمضي رحلتُه بلا اسمٍ
     ولا تُحجَب عنه. */
  function who() {
    try {
      var u = window.FrsanAccount && window.FrsanAccount.user && window.FrsanAccount.user();
      if (u && (u.email || u.name)) {
        return {
          id: String(u.email || u.name),
          name: u.name || u.email || '',
          cls: +u.grade ? 'الصفُّ ' + AR(+u.grade) : ''
        };
      }
    } catch (e) {}
    return { id: '_', name: '', cls: '' };
  }
  var ME = who();
  /* ⚠️ **ومفتاحُ الحفظِ يحمل الصفَّ أيضًا** (وإلّا اختلطت الرحلات):
     معرّفُ الدرسِ موضعُه في البنيةِ (`l0_0_0`) وهو هو في كلِّ رحلةٍ —
     فلولا الصفُّ في المفتاحِ لقرأَ طالبُ الحاديَ عشرَ نجومَ الثاني عشر. */
  function storeKey() { return KEY + '::' + ME.id + '::' + (J ? J.grade : 0); }
  var S = { obj: {}, subj: {}, opened: {}, boss: 0, crown: false, seconds: 0, started: 0 };
  function load() {
    try {
      var raw = localStorage.getItem(storeKey());
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        S.obj = d.obj || {}; S.subj = d.subj || {}; S.opened = d.opened || {};
        S.boss = +d.boss || 0; S.crown = !!d.crown; S.seconds = +d.seconds || 0;
      }
    } catch (e) {}
  }
  var saveT = null;
  function save() {
    if (saveT) return;
    saveT = setTimeout(function () {
      saveT = null;
      try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {}
    }, 180);
  }
  load();
  S.started = Date.now() - (S.seconds * 1000);
  function elapsed() { return Math.max(0, Math.round((Date.now() - S.started) / 1000)); }
  setInterval(function () { S.seconds = elapsed(); save(); }, 15000);

  /* الدرسُ من معرّفِه — فالمحفوظُ يُقابَل بالبنيةِ الجاريةِ لا بنفسِه */
  function lessonOf(id) {
    var p = String(id).slice(1).split('_');
    var w = J.worlds[+p[0]], t = w && w.topics[+p[1]];
    return (t && t.lessons[+p[2]]) || null;
  }
  /* ============================================================
     ⭐ نجومُ الدرسِ — **تُعَدُّ من بنيتِه لا من المحفوظِ وحدَه**
     ============================================================
     ⚠️ **وإلّا جاوزَ العدُّ سقفَه** (زلّةٌ بانت بالقياس ٢٠٢٦-٠٩-١٩: ورقةٌ
     سقفُها ٦ قُيِّدَ لها ٩): المحفوظُ في الجهازِ يبقى وقد تتبدّلُ المادّة
     — فدرسٌ كان له سؤالا اختيارٍ فصارَ له سؤالٌ وتحدّي كتابةٍ يُبقي في
     الجهازِ مفتاحًا لا موضعَ له. ✅ **فلا تُعَدُّ نجمةٌ إلّا لموضعٍ
     قائمٍ في الدرسِ اليوم**، ويُطرَح ما سواه. */
  function lessonStars(id) {
    var l = lessonOf(id);
    if (!l) return 0;
    return (l.objQuestion && S.obj[id + '|1'] ? 1 : 0) +
           (l.objQuestion2 && S.obj[id + '|2'] ? 1 : 0) +
           (l.subjQuestion && S.subj[id] ? 1 : 0);
  }
  function worldStars(wi) {
    var n = 0;
    J.worlds[wi].topics.forEach(function (t, ti) {
      t.lessons.forEach(function (l, li) { n += lessonStars(lessonId(wi, ti, li)); });
    });
    return n;
  }
  function totalStars() {
    var n = 0;
    for (var i = 0; i < J.worlds.length; i++) n += worldStars(i);
    /* وسؤالُ الحسمِ لا يجاوز عددَ أسئلتِه مهما كان في المحفوظ */
    return n + Math.min(Math.max(0, S.boss), BOSS);
  }

  /* ============================================================
     🧭 الشاشاتُ — مسارٌ واحدٌ وزرُّ رجوعٍ واحد
     ============================================================ */
  var view = { name: 'menu', world: 0 };

  function crumbHtml() {
    var p = '<b>🗺️ رحلةُ الملخّصات</b>';
    if (J && view.name === 'world') p += ' › ' + esc(J.worlds[view.world].title);
    return p;
  }
  function topHtml() {
    var got = totalStars();
    return '<div class="rh-top">' +
      '<div class="rh-bar">' +
        '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm" data-back="1" ' +
          'title="رجوع" aria-label="رجوع">⬅ رجوع</button>' +
        '<span class="rh-crumb">' + crumbHtml() + '</span>' +
        '<span class="rh-stars" id="rh-stars" aria-live="polite" ' +
          'title="نجومُك من نجومِ الرحلة">⭐ ' + AR(got) + ' / ' + AR(MAX_ALL) + '</span>' +
      '</div>' +
      '<div class="rh-rail"><i id="rh-rail" style="width:' + ((got / MAX_ALL) * 100) + '%"></i></div>' +
    '</div>';
  }

  /* 🏫 **شريطُ المراحل** — رحلةُ كلِّ صفٍّ بابُها، وما لم يُفرَّغْ له
     بعدُ يُقال صراحةً ولا يُملأُ من عندنا. */
  function gradeBarHtml() {
    if (JS.length < 2) return '';
    return '<div class="rh-grades">' + JS.map(function (j) {
      return '<button type="button" class="frsan-btn frsan-btn-sm ' +
        (J && j.grade === J.grade ? 'frsan-btn-gold' : 'frsan-btn-ghost') +
        '" data-grade="' + j.grade + '">' + esc(j.name) + '</button>';
    }).join('') + '</div>';
  }
  function emptyHtml() {
    return topHtml() +
      '<h1 class="rh-title">رحلةُ الملخّصات</h1>' +
      gradeBarHtml() +
      /* ⛔ **ولا يُملأُ فراغُ صفٍّ بمادّةٍ مؤلَّفة** (§٣-٦-ب) — يُقال الحقُّ
         ويُنتظَر التفريغُ من موقعِ الوزارة. */
      '<div class="rh-empty">لا رحلةَ لهذا الصفِّ بعد.<br>' +
        'مادّتُها تُفرَّغُ من <b>موقعِ وزارةِ التربية</b> سؤالًا سؤالًا — ' +
        'ولا تُملأُ من عندنا.</div>';
  }

  /* ---------- الشاشةُ الأولى: العوالمُ بطاقاتُ فهرس ---------- */
  function menuHtml() {
    if (!J) return emptyHtml();
    var got = totalStars(), done = got >= MAX_LESSON;
    return topHtml() +
      '<h1 class="rh-title">' + (ME.name ? 'مرحبًا ' + esc(ME.name) : 'رحلةُ الملخّصات') + '</h1>' +
      gradeBarHtml() +
      '<p class="rh-lede">' + esc(J.name) + ' — ' + AR(J.worlds.length) + ' أوراقٍ من ملخّصِ المنهج: ' +
        'تفتح الورقةَ فتقرأ الشرحَ ثمّ تنال نجمتَها. ' +
        'وإذا تمَّت الأوراقُ فُتِحَ لك <b>سؤالُ الحسم</b>.<br>' +
        '<span class="rh-by">إعدادُ ' + esc(R.author) + '</span></p>' +
      '<div class="bd-grid">' +
        J.worlds.map(function (w, i) {
          var n = worldStars(i), all = PER_WORLD[i];
          return '<button type="button" class="bd-btn' + (n >= all ? ' full' : '') + '" data-world="' + i + '" ' +
            'title="' + esc(w.title) + '">' +
            '<span class="bd-ic" aria-hidden="true">' + w.icon + '</span>' +
            '<span class="bd-t">' + esc(w.title) + '</span>' +
            /* ⚠️ **وما كان من منهجٍ سابقٍ يُقال على وجهِ ورقتِه** — لا يُستَر */
            (w.note ? '<span class="rh-stale">⚠️ منهجٌ سابق</span>' : '') +
            '<span class="rh-cnt">⭐ ' + AR(n) + '/' + AR(all) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="rh-foot">' +
        '<div class="rh-row mid">' +
          '<button type="button" class="frsan-btn frsan-btn-gold" data-boss="1"' +
            (done ? '' : ' disabled aria-disabled="true"') +
            ' title="' + (done ? 'خمسةُ أسئلةٍ في ' + AR(R.bossSeconds || 60) + ' ثانية' : 'يُفتَح بعد إتمامِ الأوراقِ الستّ') + '">' +
            '👑 سؤالُ الحسم</button>' +
          (got ? '<button type="button" class="frsan-btn frsan-btn-ghost" data-result="1">📊 حصيلتي</button>' : '') +
          (got ? '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm" data-reset="1">♻️ ابدأْ من جديد</button>' : '') +
        '</div>' +
        (done ? '' : '<p class="rh-meta" style="margin-top:.6rem">سؤالُ الحسمِ يُفتَح بعد ' +
          AR(MAX_LESSON) + ' نجمةً — بقيَ لك ' + AR(MAX_LESSON - got) + '</p>') +
      '</div>';
  }

  /* ---------- الشاشةُ الثانية: أوراقُ العالَم ---------- */
  function lessonHtml(l, wi, ti, li) {
    var id = lessonId(wi, ti, li), open = !!S.opened[id], got = lessonStars(id), all = starsOf(l);
    var q = '<div class="rh-quiz">' +
      '<p class="rh-q"><span aria-hidden="true">⭐</span><span>تحدّي الاختيار: ' + esc(l.objQuestion) + '</span></p>' +
      srcTag(l, 1) +
      '<div class="rh-opts" data-opts="' + id + '|1"></div>' +
      '<div class="rh-fb" id="fb-' + id + '-1" role="status" aria-live="polite"></div>';
    if (l.objQuestion2) {
      q += '<hr class="rh-sep">' +
        '<p class="rh-q"><span aria-hidden="true">⭐</span><span>تحدّي الاختيار (٢): ' + esc(l.objQuestion2) + '</span></p>' +
        srcTag(l, 2) +
        '<div class="rh-opts" data-opts="' + id + '|2"></div>' +
        '<div class="rh-fb" id="fb-' + id + '-2" role="status" aria-live="polite"></div>';
    } else if (l.subjQuestion) {
      q += '<hr class="rh-sep">' +
        '<p class="rh-q"><span aria-hidden="true">✍️</span><span>تحدّي الكتابة: ' + esc(l.subjQuestion) + '</span>' +
          (l.hint ? '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm rh-hint-btn" ' +
            'data-hint="' + id + '" title="تلميحة">💡 تلميحة</button>' : '') + '</p>' +
        srcTag(l, 3) +
        (l.hint ? '<div class="rh-hint" id="hint-' + id + '"><b>تلميحةُ ' + esc(R.author) + ':</b> ' + l.hint + '</div>' : '') +
        '<textarea class="rh-ta" id="ta-' + id + '" rows="2" placeholder="اكتبْ إجابتَك هنا…" ' +
          'aria-label="إجابتُك">' + esc(S.subj[id] || '') + '</textarea>' +
        '<button type="button" class="frsan-btn frsan-btn-gold frsan-btn-sm" data-subj="' + id + '">قابِلْ بالنموذج</button>' +
        '<div class="rh-model' + (S.subj[id] ? ' on' : '') + '" id="mo-' + id + '">' +
          '<b>الإجابةُ النموذجيّة:</b> ' + l.subjAnswer +
          '<div style="margin-top:.4rem;font-weight:700;color:var(--c-spark-ink)">⭐ نجمةُ المحاولة — قابِلْ إجابتَك بالنموذجِ وصحِّحْ لنفسك.</div>' +
        '</div>';
    }
    q += '</div>';
    return '<section class="rh-lesson' + (open ? ' on' : '') + '" id="card-' + id + '">' +
      '<button type="button" class="rh-cover" data-open="' + id + '">' +
        '<span class="rh-seal" aria-hidden="true">🔒</span>' +
        '<h3>' + esc(l.expTitle) + '</h3>' +
        '<span class="rh-open-tag">افتحِ الورقة</span>' +
      '</button>' +
      '<div class="rh-body">' +
        '<div class="rh-head"><h3>' + esc(l.expTitle) + '</h3>' +
          '<span class="rh-done" id="ds-' + id + '">⭐ ' + AR(got) + '/' + AR(all) + '</span></div>' +
        '<div class="rh-exp">' + l.expHtml + '</div>' + q +
      '</div>' +
    '</section>';
  }

  function worldHtml() {
    var wi = view.world, w = J.worlds[wi], out = '';
    w.topics.forEach(function (t, ti) {
      out += '<h2 class="rh-title rh-topic">' + esc(t.topicTitle) + '</h2>';
      t.lessons.forEach(function (l, li) { out += lessonHtml(l, wi, ti, li); });
    });
    var next = wi + 1 < J.worlds.length ? J.worlds[wi + 1] : null;
    return topHtml() +
      '<h1 class="rh-title">' + w.icon + ' ' + esc(w.title) + '</h1>' +
      '<p class="rh-lede">⭐ ' + AR(worldStars(wi)) + ' من ' + AR(PER_WORLD[wi]) + ' نجمةً في هذه الورقة.</p>' +
      (w.note ? '<div class="rh-warn">⚠️ ' + esc(w.note) + '</div>' : '') +
      out +
      '<div class="rh-foot"><div class="rh-row mid">' +
        (next
          ? '<button type="button" class="frsan-btn frsan-btn-gold" data-world="' + (wi + 1) + '">' +
              next.icon + ' الورقةُ التالية — ' + esc(next.title) + '</button>'
          : '<button type="button" class="frsan-btn frsan-btn-gold" data-menu="1">🗺️ عُدْ إلى الأوراق</button>') +
        '<button type="button" class="frsan-btn frsan-btn-ghost" data-menu="1">🗺️ كلُّ الأوراق</button>' +
      '</div></div>';
  }

  /* ---------- الرسمُ ---------- */
  function render(keepY) {
    var y = keepY ? window.scrollY : 0;
    root.innerHTML = (J && view.name === 'world') ? worldHtml() : menuHtml();
    if (J && view.name === 'world') paintOptions();
    window.scrollTo(0, y);
  }

  /* الخياراتُ تُرسَم بعد البناء — ترتيبُها يُخلَط مرّةً ويثبت للجلسة،
     فلا يتبدّل تحتَ يدِ الطالبِ كلَّما أُعيد الرسم. */
  var shuffled = {};
  function opts(l, n) {
    var key = n === 2 ? 'options2' : 'options', ck = n === 2 ? 'correct2' : 'correct';
    return (l[key] || []).map(function (t, i) { return { t: t, ok: i === l[ck] }; });
  }
  function orderFor(id, list) {
    if (!shuffled[id]) {
      var a = list.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
      shuffled[id] = a.map(function (o) { return o.t; });
    }
    var by = {};
    list.forEach(function (o) { by[o.t] = o; });
    return shuffled[id].map(function (t) { return by[t]; }).filter(Boolean);
  }
  function paintOptions() {
    [].forEach.call(root.querySelectorAll('[data-opts]'), function (box) {
      var k = box.getAttribute('data-opts').split('|'), id = k[0], n = +k[1];
      var l = lessonOf(id);
      if (!l) return;
      var list = orderFor(id + '|' + n, opts(l, n));
      var answered = S.obj[id + '|' + n];
      box.innerHTML = list.map(function (o) {
        var cls = 'rh-opt', mark = '○';
        if (answered) {
          if (o.ok) { cls += answered === o.t ? ' good' : ' was'; mark = '✔'; }
          else if (answered === o.t) { cls += ' bad'; mark = '✘'; }
        }
        return '<button type="button" class="' + cls + '"' + (answered ? ' disabled' : '') +
          ' data-ans="' + esc(id + '|' + n) + '" data-t="' + esc(o.t) + '" data-ok="' + (o.ok ? '1' : '') + '">' +
          '<span class="rh-mark" aria-hidden="true">' + mark + '</span><span>' + esc(o.t) + '</span></button>';
      }).join('');
      if (answered) {
        var fb = $('#fb-' + id + '-' + n);
        if (fb) {
          var right = answered === list.filter(function (o) { return o.ok; })[0].t;
          fb.className = 'rh-fb ' + (right ? 'good' : 'bad');
          fb.textContent = right ? '✔ إجابةٌ صحيحة — نلتَ نجمة.' : '✘ إجابةٌ خاطئة — تأمّلِ الشرحَ ثمّ الصحيحة.';
        }
      }
    });
  }

  /* ---------- النجمةُ تطير إلى العدّاد ---------- */
  function flyStar(x, y) {
    var c = $('#rh-stars');
    if (!c) return;
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var s = document.createElement('span');
    s.className = 'rh-fly'; s.textContent = '⭐'; s.setAttribute('aria-hidden', 'true');
    s.style.left = x + 'px'; s.style.top = y + 'px';
    document.body.appendChild(s);
    setTimeout(function () {
      var r = c.getBoundingClientRect();
      s.style.transform = 'translate(' + (r.left + r.width / 2 - x) + 'px,' + (r.top + 8 - y) + 'px) scale(.4)';
      s.style.opacity = '0';
    }, 20);
    setTimeout(function () { s.remove(); }, 820);
  }
  /* وعدّادُ نجومِ الدرسِ في رأسِه يُحدَّث موضعيًّا — فلا يُعاد رسمُ الصفحة */
  function markDone(id) {
    var dn = $('#ds-' + id), l = lessonOf(id);
    if (dn && l) dn.textContent = '⭐ ' + AR(lessonStars(id)) + '/' + AR(starsOf(l));
  }
  function bumpCounter() {
    var c = $('#rh-stars'), rail = $('#rh-rail'), got = totalStars();
    if (c) {
      c.textContent = '⭐ ' + AR(got) + ' / ' + AR(MAX_ALL);
      c.classList.add('pop'); setTimeout(function () { c.classList.remove('pop'); }, 220);
    }
    if (rail) rail.style.width = ((got / MAX_ALL) * 100) + '%';
  }

  /* ============================================================
     👑 سؤالُ الحسم — خمسةٌ في دقيقة، والتاجُ لمن أصابَها كلَّها
     ============================================================
     ⚖️ **وتُوزَّع على العوالمِ الستّة** لا تُنتقى من كومةٍ واحدة، فلا
     تقع خمستُها في بابٍ واحدٍ فيظلمَ القياسُ صاحبَه. */
  var boss = { on: false, qs: [], i: 0, score: 0, left: 0, timer: null };
  function bossPool() {
    var byWorld = J.worlds.map(function () { return []; });
    walk(function (l, wi) {
      if (l.objQuestion && l.options) byWorld[wi].push({ q: l.objQuestion, o: l.options, c: l.correct });
      if (l.objQuestion2 && l.options2) byWorld[wi].push({ q: l.objQuestion2, o: l.options2, c: l.correct2 });
    });
    byWorld.forEach(function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    });
    /* دورةٌ على العوالمِ تأخذ من كلٍّ واحدًا حتى تتمَّ الخمسة */
    var out = [], guard = 0;
    while (out.length < BOSS && guard++ < 60) {
      for (var w = 0; w < byWorld.length && out.length < BOSS; w++) if (byWorld[w].length) out.push(byWorld[w].pop());
    }
    return out;
  }
  function bossOpen() {
    boss.qs = bossPool(); boss.i = 0; boss.score = 0; boss.on = true;
    boss.left = R.bossSeconds || 60;
    $('#rh-boss').hidden = false;
    snd('battleStarted');
    bossTick(); bossPaint();
    boss.timer = setInterval(function () {
      boss.left--;
      var t = $('#rh-timer');
      if (t) { t.textContent = AR(boss.left); t.classList.toggle('low', boss.left <= 10); }
      if (boss.left <= 0) bossEnd();
    }, 1000);
  }
  function bossTick() {
    var t = $('#rh-timer');
    if (t) { t.textContent = AR(boss.left); t.classList.toggle('low', boss.left <= 10); }
  }
  function bossPaint() {
    if (boss.i >= boss.qs.length) { bossEnd(); return; }
    var d = boss.qs[boss.i];
    var list = d.o.map(function (t, i) { return { t: t, ok: i === d.c }; });
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = list[i]; list[i] = list[j]; list[j] = x; }
    $('#rh-boss-q').innerHTML =
      '<p class="rh-q" style="margin-bottom:.7rem"><span>' + esc(d.q) + '</span></p>' +
      '<div class="rh-opts" id="rh-boss-opts">' + list.map(function (o) {
        return '<button type="button" class="rh-opt" data-boss-ans="' + (o.ok ? '1' : '') + '" data-t="' + esc(o.t) + '">' +
          '<span class="rh-mark" aria-hidden="true">○</span><span>' + esc(o.t) + '</span></button>';
      }).join('') + '</div>';
    $('#rh-boss-n').innerHTML = 'السؤال ' + AR(boss.i + 1) + ' من ' + AR(BOSS);
  }
  function bossAnswer(btn) {
    var box = $('#rh-boss-opts');
    if (!box) return;
    var ok = btn.getAttribute('data-boss-ans') === '1';
    [].forEach.call(box.querySelectorAll('button'), function (b) {
      b.disabled = true;
      if (b.getAttribute('data-boss-ans') === '1') { b.classList.add(b === btn ? 'good' : 'was'); b.querySelector('.rh-mark').textContent = '✔'; }
    });
    if (ok) { boss.score++; snd('correctAnswer'); }
    else { btn.classList.add('bad'); btn.querySelector('.rh-mark').textContent = '✘'; snd('wrongAnswer'); }
    setTimeout(function () { boss.i++; bossPaint(); }, 1300);
  }
  function bossEnd() {
    if (!boss.on) return;
    boss.on = false;
    clearInterval(boss.timer); boss.timer = null;
    $('#rh-boss').hidden = true;
    /* ⚖️ **والأعلى يبقى**: من أعادَ سؤالَ الحسمِ لا تُحَطُّ درجتُه السابقة */
    if (boss.score > S.boss) S.boss = boss.score;
    if (boss.score >= BOSS) S.crown = true;
    save(); bumpCounter();
    showResult();
  }

  /* ============================================================
     📊 الحصيلةُ ورادارُ الإتقان — مرسومٌ `SVG` بلا مكتبةٍ من شبكة
     ============================================================ */
  function radarSvg() {
    var n = J.worlds.length, cx = 150, cy = 140, rad = 96;
    function pt(i, f) {
      var a = -Math.PI / 2 + (i * 2 * Math.PI / n);
      return [cx + Math.cos(a) * rad * f, cy + Math.sin(a) * rad * f];
    }
    var rings = '', axes = '', labels = '', area = [];
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      var p = [];
      for (var i = 0; i < n; i++) p.push(pt(i, f).map(Math.round).join(','));
      rings += '<polygon class="web" points="' + p.join(' ') + '"/>';
    });
    for (var i = 0; i < n; i++) {
      var e = pt(i, 1);
      axes += '<line class="ax" x1="' + cx + '" y1="' + cy + '" x2="' + Math.round(e[0]) + '" y2="' + Math.round(e[1]) + '"/>';
      var lp = pt(i, 1.2), anch = lp[0] > cx + 6 ? 'start' : (lp[0] < cx - 6 ? 'end' : 'middle');
      labels += '<text class="lbl" x="' + Math.round(lp[0]) + '" y="' + Math.round(lp[1] + 3) + '" text-anchor="' + anch + '">' +
        esc(J.worlds[i].icon) + '</text>';
      var f = PER_WORLD[i] ? worldStars(i) / PER_WORLD[i] : 0;
      area.push(pt(i, Math.max(0.04, f)));
    }
    var poly = area.map(function (p) { return Math.round(p[0]) + ',' + Math.round(p[1]); }).join(' ');
    var dots = area.map(function (p) { return '<circle class="dot" cx="' + Math.round(p[0]) + '" cy="' + Math.round(p[1]) + '" r="3.5"/>'; }).join('');
    return '<svg class="rh-radar" viewBox="0 0 300 280" role="img" aria-label="رادارُ الإتقانِ في العوالمِ الستّة">' +
      rings + axes + '<polygon class="area" points="' + poly + '"/>' + dots + labels + '</svg>';
  }
  function verdict(got) {
    if (got >= MAX_ALL) return 'أتممتَ الرحلةَ كلَّها ونلتَ التاج — هنيئًا.';
    if (got >= MAX_LESSON * 0.8) return 'مستوًى عالٍ — أتْمِمِ الباقيَ وخُذِ التاج.';
    if (got >= MAX_LESSON * 0.5) return 'مستوًى جيّدٌ جدًّا — انظرِ الرادارَ تعرفْ أينَ تُعيد.';
    return 'راجعِ الرادارَ وافتحِ الأوراقَ ثانيةً، وركّزْ على أضعفِ ضلعٍ فيه.';
  }
  function showResult() {
    var got = totalStars(), mins = Math.floor(S.seconds / 60), secs = S.seconds % 60;
    $('#rh-res-body').innerHTML =
      '<div class="rh-crown' + (S.crown ? ' on' : '') + '">👑 متوَّجٌ بسؤالِ الحسم</div>' +
      '<div class="rh-who"><b>' + esc(ME.name || 'رحلتُك') + '</b>' +
        (ME.cls ? '<span>' + esc(ME.cls) + '</span>' : '') + '</div>' +
      '<div class="rh-score">' +
        '<div><span class="rh-score-n">' + AR(got) + '</span> ' +
          '<span class="rh-score-of">/ ' + AR(MAX_ALL) + '</span></div>' +
        '<p class="rh-score-msg">' + verdict(got) + '</p>' +
      '</div>' +
      '<p class="rh-meta">⏱ زمنُ الرحلة: ' + AR(mins) + ' دقيقةً و' + AR(secs) + ' ثانية · ' +
        '👑 سؤالُ الحسم: ' + AR(S.boss) + '/' + AR(BOSS) + '</p>' +
      radarSvg() +
      '<div class="rh-legend">' + J.worlds.map(function (w, i) {
        return '<span class="rh-leg">' + w.icon + ' ' + esc(w.title) + ' ' + AR(worldStars(i)) + '/' + AR(PER_WORLD[i]) + '</span>';
      }).join('') + '</div>';
    $('#rh-result').hidden = false;
    if (S.crown) { snd('hallUnlocked'); cheer('quest'); }
    else if (got >= MAX_LESSON * 0.8) cheer('round');
  }

  /* ============================================================
     🖱️ مستمعٌ واحدٌ مفوَّض — لا `onclick` في مادّةٍ ولا في بناء
     ============================================================ */
  function on(sel, el) { return el.closest ? el.closest(sel) : null; }
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var b;

    /* ① كشفُ معنًى محجوبٍ في المعجم */
    b = on('.rh-blur', t);
    if (b) { b.classList.toggle('on'); snd('gateOpened'); return; }

    /* ② مفتاحُ سرِّ المعلّم */
    b = on('.rh-magic', t);
    if (b) {
      var sid = b.getAttribute('data-secret');
      var card = on('.rh-lesson', b) || root;
      var sec = sid && card.querySelector('#' + sid);
      if (sec) { sec.classList.toggle('on'); snd('gateOpened'); }
      return;
    }

    /* ③ فضُّ ختمِ الورقة */
    b = on('[data-open]', t);
    if (b) {
      var oid = b.getAttribute('data-open');
      S.opened[oid] = 1; save(); snd('journeySelected');
      var c = $('#card-' + oid);
      if (c) { c.classList.add('on'); paintOptions(); }
      return;
    }

    /* ④ جوابُ اختيار */
    b = on('[data-ans]', t);
    if (b && !b.disabled) {
      var k = b.getAttribute('data-ans'), ok = b.getAttribute('data-ok') === '1';
      if (S.obj[k]) return;
      S.obj[k] = b.getAttribute('data-t'); save();
      var part = k.split('|'), lid = part[0], nn = part[1];
      var fb = $('#fb-' + lid + '-' + nn);
      if (fb) {
        fb.className = 'rh-fb ' + (ok ? 'good' : 'bad');
        fb.textContent = ok ? '✔ إجابةٌ صحيحة — نلتَ نجمة.' : '✘ إجابةٌ خاطئة — تأمّلِ الشرحَ ثمّ الصحيحة.';
      }
      [].forEach.call(b.parentNode.querySelectorAll('button'), function (x) {
        x.disabled = true;
        if (x.getAttribute('data-ok') === '1') { x.classList.add(x === b ? 'good' : 'was'); x.querySelector('.rh-mark').textContent = '✔'; }
      });
      if (!ok) { b.classList.add('bad'); b.querySelector('.rh-mark').textContent = '✘'; }
      /* ⭐ **والنجمةُ على الإجابةِ الصحيحةِ وحدَها** — كما كانت في الأصل */
      if (ok) {
        snd('correctAnswer');
        var r = b.getBoundingClientRect();
        flyStar(r.left + r.width / 2, r.top + r.height / 2);
      } else snd('wrongAnswer');
      bumpCounter();
      markDone(lid);
      return;
    }

    /* ⑤ تلميحةُ تحدّي الكتابة */
    b = on('[data-hint]', t);
    if (b) { var h = $('#hint-' + b.getAttribute('data-hint')); if (h) h.classList.toggle('on'); return; }

    /* ⑥ مقابلةُ إجابةِ الكتابةِ بالنموذج — ونجمةُ المحاولةِ لمن كتب */
    b = on('[data-subj]', t);
    if (b) {
      var sidL = b.getAttribute('data-subj'), ta = $('#ta-' + sidL);
      if (!ta || !ta.value.trim()) {
        var mo0 = $('#mo-' + sidL);
        if (mo0) { mo0.classList.remove('on'); }
        if (ta) { ta.focus(); ta.setAttribute('placeholder', 'اكتبْ إجابتَك أوّلًا ثمّ قابِلْها بالنموذج…'); }
        return;
      }
      var first = !S.subj[sidL];
      S.subj[sidL] = ta.value.trim(); save();
      var mo = $('#mo-' + sidL); if (mo) mo.classList.add('on');
      if (first) {
        snd('correctAnswer');
        var rr = ta.getBoundingClientRect();
        flyStar(rr.left + rr.width / 2, rr.top + 20);
        bumpCounter();
        markDone(sidL);
      }
      return;
    }

    /* ⑦ التنقّل */
    b = on('[data-grade]', t);
    if (b) {
      var g2 = +b.getAttribute('data-grade');
      if (!J || g2 !== J.grade) {
        S.seconds = elapsed();
        try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {}
        J = journeyOf(g2); recount();
        S = { obj: {}, subj: {}, opened: {}, boss: 0, crown: false, seconds: 0, started: 0 };
        shuffled = {}; load(); S.started = Date.now() - (S.seconds * 1000);
        view = { name: 'menu', world: 0 }; snd('journeySelected'); render();
      }
      return;
    }
    b = on('[data-world]', t);
    if (b) { view = { name: 'world', world: +b.getAttribute('data-world') }; snd('journeySelected'); render(); return; }
    b = on('[data-menu]', t);
    if (b) { view = { name: 'menu', world: 0 }; render(); return; }
    b = on('[data-back]', t);
    if (b) {
      if (!$('#rh-result').hidden) { $('#rh-result').hidden = true; return; }
      if (view.name === 'world') { view = { name: 'menu', world: 0 }; render(); return; }
      location.href = 'alsad-qal3a.html';
      return;
    }
    b = on('[data-boss]', t);
    if (b && !b.disabled) { bossOpen(); return; }
    b = on('[data-boss-ans]', t);
    if (b && !b.disabled) { bossAnswer(b); return; }
    b = on('[data-boss-quit]', t);
    if (b) { bossEnd(); return; }
    b = on('[data-result]', t);
    if (b) { showResult(); return; }
    b = on('[data-res-close]', t);
    if (b) { $('#rh-result').hidden = true; view = { name: 'menu', world: 0 }; render(); return; }
    b = on('[data-print]', t);
    if (b) { window.print(); return; }

    /* ⑧ إعادةُ الرحلةِ من أوّلها — بتأكيدٍ، فالجهدُ لا يُمحى بنقرة */
    b = on('[data-reset]', t);
    if (b) {
      if (!window.confirm('ستُمحى نجومُك كلُّها وتبدأُ الرحلةَ من أوّلِها. أمتأكِّد؟')) return;
      S = { obj: {}, subj: {}, opened: {}, boss: 0, crown: false, seconds: 0, started: Date.now() };
      shuffled = {};
      try { localStorage.removeItem(storeKey()); } catch (e) {}
      view = { name: 'menu', world: 0 }; render();
      return;
    }
  });

  /* المفاتيح: `Esc` يُغلق ما فُتِح — ولا يخرج من الرحلةِ بغتةً */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (!$('#rh-result').hidden) { $('#rh-result').hidden = true; return; }
    if (boss.on) { bossEnd(); return; }
    if (view.name === 'world') { view = { name: 'menu', world: 0 }; render(); }
  });

  /* حفظُ إجابةِ الكتابةِ وهي تُكتَب — فلا يضيع نصٌّ بإغلاقٍ مفاجئ */
  document.addEventListener('input', function (ev) {
    var ta = ev.target;
    if (!ta || !ta.id || ta.id.indexOf('ta-') !== 0) return;
    var id = ta.id.slice(3);
    if (S.subj[id] !== undefined) { S.subj[id] = ta.value; save(); }
  });
  window.addEventListener('beforeunload', function () {
    S.seconds = elapsed();
    try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {}
  });

  render();
  window.FrsanRihla = {
    stats: function () {
      return { grade: J ? J.grade : 0, stars: totalStars(), max: MAX_ALL, lessonMax: MAX_LESSON, boss: S.boss, crown: S.crown,
               worlds: J ? J.worlds.map(function (w, i) { return { id: w.id, got: worldStars(i), max: PER_WORLD[i] }; }) : [] };
    }
  };
})();
