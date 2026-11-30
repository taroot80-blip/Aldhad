/* ============================================================
   مدير الصوت البيئي — منصة فرسان العربية
   ============================================================
   فلسفة الصوت (ثابتة، تحكم كل قرار هنا):
   • الصمت هو الأصل. الصوت ردّ فعل قصير لا خلفية دائمة.
   • أصوات طبيعية بيئية فقط — لا موسيقى، لا ألحان، لا آلات، لا إيقاع.
     كل صوت هنا مُركَّب من «ضجيج طبيعي مُرشَّح» (رياح، حفيف ورق، طرق خشب،
     فتح باب حجري) — لا نغمات موسيقية ولا أوتار. هذا تصميم صوت بيئي،
     ليس تأليفًا موسيقيًّا.
   • لا يعطّل اللعب أبدًا، ولا يُشغَّل شيء دون تفاعل المستخدم (احترام
     قيود التشغيل التلقائي في المتصفحات)، ويعمل دون اتصال (لا أصول
     خارجية افتراضيًّا — كل شيء مُركَّب لحظيًّا عبر Web Audio).
   • اختياري بالكامل، افتراضيًّا مُفعَّل، مع كتم/مستوى محفوظين.

   الفصل عن اللعب: طبقة اللعب/الأكاديمية تُطلق «أحداثًا دلالية» فقط
   (enterHall، mentorAppears، gateOpened، journeySelected...) عبر
   window.FrsanAudio.emit('...'). هذه الطبقة وحدها تقرّر ما يُسمَع.
   لا تعرف الأكاديمية شيئًا عن كيفية تركيب الصوت، والعكس صحيح.

   استبدال الأصول لاحقًا (دون افتراضات مثبَّتة): إن عُرِّف
   window.FRSAN_AUDIO_MANIFEST[eventName] = 'assets/audio/x.ogg' فإن
   الملف الحقيقي يُحمَّل كسولًا ويحلّ محل النسخة المُركَّبة لذلك الحدث
   وحده — بلا أي تعديل على الكود. غياب المانيفست = تركيب لحظي (الوضع
   الافتراضي المشحون، صفر أصول ثنائية).
   ============================================================ */
window.FrsanAudio = (function () {
  var KEY = 'frsan-audio'; // مفتاح مستقل جديد، لا يمسّ frsan-muted (صوت اللعب) ولا أي عقد قائم
  var supported = typeof (window.AudioContext || window.webkitAudioContext) === 'function';
  var reducedMotion = false;
  try { reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // الحالة الافتراضية: مُفعَّل. تحت تفضيل «تقليل الحركة/التشتيت» يبدأ المستوى أخفض.
  var state = { enabled: true, volume: reducedMotion ? 0.4 : 0.7 };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p.enabled === 'boolean') state.enabled = p.enabled;
      if (p && typeof p.volume === 'number') state.volume = clamp(p.volume, 0, 1);
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var ctx = null, master = null, noiseBuf = null;
  var lastPlay = {}; // اسم الحدث → آخر وقت تشغيل (لمنع تكدّس الأصوات)

  function ensureCtx() {
    if (!supported) return null;
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = state.volume;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') { ctx.resume(); } // آمن داخل إيماءة المستخدم؛ يبقى مكتومًا خارجها بلا خطأ
    } catch (e) { ctx = null; master = null; }
    return ctx;
  }

  // مخزَّن مؤقت واحد لضجيج أبيض (ثانيتان) يُشكَّل لكل صوت عبر المرشِّحات — لا حاجة لأي ملف.
  function noise(c) {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(c.sampleRate * 2);
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  // تشغيل «نسيج» صوتي واحد: ضجيج مُرشَّح بظرف صعود/هبوط قصير — لبنة كل صوت بيئي هنا.
  function texture(spec) {
    var c = ensureCtx();
    if (!c || !master) return;
    try {
      var t0 = c.currentTime + (spec.delay || 0);
      var dur = spec.dur || 0.3;

      var src = c.createBufferSource();
      src.buffer = noise(c);
      src.loop = false;

      var node = src;
      var f = c.createBiquadFilter();
      f.type = spec.type || 'lowpass';
      f.frequency.setValueAtTime(spec.freq || 800, t0);
      f.Q.value = spec.Q || 0.7;
      if (spec.freqTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, spec.freqTo), t0 + dur);
      node.connect(f); node = f;

      if (spec.hp) { // مرشِّح تمرير عالٍ اختياري يزيل الطنين المنخفض فيبقى الصوت «ورقيًّا/هوائيًّا»
        var hp = c.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = spec.hp;
        node.connect(hp); node = hp;
      }

      var g = c.createGain();
      var lvl = Math.max(0.0002, spec.level || 0.35);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(lvl, t0 + (spec.attack || 0.02));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      node.connect(g); g.connect(master);

      src.start(t0);
      src.stop(t0 + dur + 0.05);
    } catch (e) { /* فشل صامت — لا يعطّل شيئًا */ }
  }

  // ===== سجلّ الأصوات المُركَّبة: حدث دلالي → طبقة نسيج أو أكثر =====
  // كلها مُصمَّمة طبيعية وقصيرة وخافتة عمدًا. ambient:true = تُكتَم تحت «تقليل الحركة».
  var REGISTRY = {
    // اختيار رحلة: حفيف قماش/رقّ ناعم قصير
    journeySelected: [{ type: 'lowpass', freq: 1300, Q: 0.6, hp: 320, dur: 0.22, attack: 0.03, level: 0.26 }],
    // دخول قاعة: بابٌ خشبيّ/بوابة حجرية — دفعة منخفضة تهبط ترددًا
    enterHall: [{ type: 'lowpass', freq: 520, freqTo: 180, Q: 1.0, dur: 0.42, attack: 0.008, level: 0.5 }],
    // ظهور المرشد: فتح لفافة رقّ — حفيف ورقيّ هادئ، مؤجَّل قليلًا ليتبع صوت الباب
    mentorAppears: [{ type: 'bandpass', freq: 2600, Q: 0.8, dur: 0.5, attack: 0.05, level: 0.2, delay: 0.2, ambient: true }],
    // اختيار باب: قلبة صفحة كتاب — نقرة ورقية قصيرة مقرمشة
    gateOpened: [{ type: 'bandpass', freq: 3200, Q: 0.9, dur: 0.13, attack: 0.004, level: 0.26 }],
    // ===== أحداث اللعب (مُسجَّلة وجاهزة، توصيلها داخل play.html مؤجَّل حفاظًا على عدم لمسه) =====
    battleStarted: [{ type: 'lowpass', freq: 420, freqTo: 150, Q: 1.1, dur: 0.55, attack: 0.01, level: 0.5 }],
    correctAnswer: [{ type: 'bandpass', freq: 900, freqTo: 2200, Q: 1.2, hp: 400, dur: 0.3, attack: 0.02, level: 0.3 }],
    wrongAnswer: [{ type: 'lowpass', freq: 300, freqTo: 140, Q: 0.9, dur: 0.26, attack: 0.005, level: 0.32 }],
    // فتح قاعة جديدة: بوابة حجرية ثقيلة + كشفة هوائية ناعمة (توصيله مؤجَّل)
    hallUnlocked: [
      { type: 'lowpass', freq: 400, freqTo: 150, Q: 1.1, dur: 0.5, attack: 0.01, level: 0.45 },
      { type: 'bandpass', freq: 1800, Q: 0.7, hp: 500, dur: 0.7, attack: 0.15, level: 0.16, delay: 0.28, ambient: true },
    ],
    /* ===== قطع الإعراب (assets/nahw/game-*.js) =====
       نفسُ الفلسفة: ضجيجٌ طبيعيٌّ مُرشَّح، لا نغمةَ ولا لحن. القطعةُ
       حجرٌ يُلمَس ثم يستقرّ في مكانه، والاتصالُ نقرةُ إحكام، والسلسلةُ
       تعلو طبقتُها قليلًا لا حجمُها — فلا إزعاج. */
    nahwQuestionAppear: [{ type: 'bandpass', freq: 1800, Q: 0.6, hp: 500, dur: 0.2, attack: 0.04, level: 0.16, ambient: true }],
    // لمسُ قطعة: نقرةُ حجرٍ خفيفة
    nahwPieceSelect: [{ type: 'bandpass', freq: 2400, Q: 1.4, hp: 700, dur: 0.07, attack: 0.002, level: 0.2 }],
    // استقرارُ القطعة: نقرةٌ أدفأ تهبط قليلًا — إحساسُ الوضع في المكان
    nahwPieceSnap: [{ type: 'lowpass', freq: 1400, freqTo: 600, Q: 1.3, hp: 260, dur: 0.16, attack: 0.003, level: 0.32 }],
    /* قطعةٌ استقرّت من نفسها لأنها لزمت: نسيجٌ صاعدٌ خفيفٌ بعد الاستقرار
       — لا نغمةَ فيه، وإنما ضوءُ ضجيجٍ يرتفع كأنّ شيئًا انكشف. */
    nahwPieceReveal: [
      { type: 'lowpass', freq: 1400, freqTo: 600, Q: 1.3, hp: 260, dur: 0.16, attack: 0.003, level: 0.28 },
      { type: 'bandpass', freq: 900, freqTo: 2600, Q: 5, hp: 500, dur: 0.34, attack: 0.02, level: 0.2, delay: 0.1 }
    ],
    // اتصالُ قطعتين: نقرةٌ مزدوجة قصيرة كإحكام مِزلاج
    nahwConnectorSnap: [
      { type: 'lowpass', freq: 1500, freqTo: 700, Q: 1.3, hp: 280, dur: 0.14, attack: 0.003, level: 0.3 },
      { type: 'bandpass', freq: 3000, Q: 1.6, hp: 900, dur: 0.06, attack: 0.002, level: 0.14, delay: 0.05 }
    ],
    // قطعةٌ لا تناسب: صوتٌ منخفضٌ مكتوم، لا جرسَ إنذار
    nahwWrongPiece: [{ type: 'lowpass', freq: 260, freqTo: 130, Q: 0.9, dur: 0.2, attack: 0.006, level: 0.24 }],
    // تلميح: حفيفُ ورقةٍ تُقلَب
    nahwHint: [{ type: 'bandpass', freq: 2800, Q: 0.8, hp: 600, dur: 0.16, attack: 0.02, level: 0.16 }],
    // السلسلة: نسيجٌ هوائيّ صاعد — يتدرّج بالطبقة لا بالحجم (انظر comboSpec)
    nahwCombo: [{ type: 'bandpass', freq: 1200, freqTo: 2400, Q: 0.9, hp: 400, dur: 0.22, attack: 0.02, level: 0.2 }],
    // اكتمالُ الإعراب: دفعةٌ هوائية تتّسع ثم رنينُ حجرٍ خافت
    nahwParseComplete: [
      { type: 'bandpass', freq: 700, freqTo: 2600, Q: 0.7, hp: 300, dur: 0.5, attack: 0.04, level: 0.26 },
      { type: 'lowpass', freq: 900, freqTo: 300, Q: 1.4, dur: 0.6, attack: 0.02, level: 0.2, delay: 0.18 }
    ],
    // إعرابٌ متقن: ثلاثُ طبقاتٍ متتابعة قصيرة — احتفاءٌ بلا صخب
    nahwPerfect: [
      { type: 'bandpass', freq: 900, freqTo: 2800, Q: 0.7, hp: 350, dur: 0.4, attack: 0.03, level: 0.26 },
      { type: 'bandpass', freq: 1400, freqTo: 3400, Q: 0.8, hp: 500, dur: 0.4, attack: 0.03, level: 0.2, delay: 0.14 },
      { type: 'lowpass', freq: 1000, freqTo: 260, Q: 1.5, dur: 0.7, attack: 0.02, level: 0.22, delay: 0.3 }
    ],

    /* ===== ساحة الصرف (assets/sarf/) — هويةٌ صوتيةٌ مستقلّة =====
       صوتُ الإعراب تركيبٌ: قِطَعٌ تُشبَك، فطبقاتُه عاليةٌ صاعدةٌ حادّة.
       وصوتُ الصرف وزنٌ: كفّةٌ تهبط فتستقرّ، فطبقاتُه أخفضُ وهابطةٌ
       تنتهي إلى سكون. فيُعرَف البابُ من صوته قبل أن يُقرأ اسمُه. */
    // قرارٌ في خطوة: كفّةٌ تميل وتستقرّ
    sarfStepSet: [{ type: 'lowpass', freq: 1100, freqTo: 620, Q: 1.2, hp: 220, dur: 0.19, attack: 0.004, level: 0.28 }],
    // حرفٌ استقرّ موقعُه من الميزان: نقرةٌ قصيرةٌ خافتة
    sarfRoleLock: [{ type: 'bandpass', freq: 1500, freqTo: 900, Q: 1.5, hp: 400, dur: 0.09, attack: 0.002, level: 0.22 }],
    // خطوةٌ لم تُصَب: هبوطٌ مكتومٌ بلا إنذار — الطالبُ باقٍ على خطوته
    sarfWrongStep: [{ type: 'lowpass', freq: 340, freqTo: 150, Q: 1.0, dur: 0.22, attack: 0.006, level: 0.26 }],
    // تمامُ المهمّة: كفّتان تتعادلان — طبقتان تلتقيان عند سكون
    sarfTaskDone: [
      { type: 'lowpass', freq: 820, freqTo: 380, Q: 1.3, hp: 200, dur: 0.42, attack: 0.02, level: 0.28 },
      { type: 'bandpass', freq: 1300, freqTo: 760, Q: 1.0, hp: 380, dur: 0.46, attack: 0.03, level: 0.2, delay: 0.12 }
    ],
    // إتقانُ قاعدة: ثلاثُ طبقاتٍ هابطةٍ تستقرّ — احتفاءٌ بلا صخب
    sarfRuleMastered: [
      { type: 'bandpass', freq: 1600, freqTo: 900, Q: 0.9, hp: 400, dur: 0.4, attack: 0.03, level: 0.24 },
      { type: 'bandpass', freq: 1100, freqTo: 640, Q: 1.0, hp: 300, dur: 0.42, attack: 0.03, level: 0.2, delay: 0.13 },
      { type: 'lowpass', freq: 700, freqTo: 220, Q: 1.5, dur: 0.66, attack: 0.02, level: 0.22, delay: 0.28 }
    ],
    // استكشافٌ: حفيفٌ أخفضُ من حفيف الإعراب، فلا يُلتبس به
    sarfHint: [{ type: 'bandpass', freq: 2100, freqTo: 1500, Q: 0.9, hp: 500, dur: 0.17, attack: 0.02, level: 0.15 }],
    // فتحُ التحدّي: كفّةٌ تُرفَع
    sarfChallenge: [{ type: 'lowpass', freq: 400, freqTo: 980, Q: 1.1, hp: 180, dur: 0.5, attack: 0.05, level: 0.3 }],

    // ===== المشهد الافتتاحي (assets/intro.js) — أصوات طبيعية بيئية فقط، مرة واحدة لكل زائر جديد =====
    // بداية القصة: نسمة ريح خافتة تفتتح المشهد — ضجيج مُرشَّح طويل هادئ.
    introWinds: [{ type: 'lowpass', freq: 260, Q: 0.5, hp: 60, dur: 1.6, attack: 0.5, level: 0.14, ambient: true }],
    // كشف "الغاية في ذاتها": حفيف لفافة/رقّ تُفتح — أدفأ وأطول قليلًا من gateOpened.
    introGoalRevealed: [{ type: 'bandpass', freq: 2200, Q: 0.7, hp: 400, dur: 0.35, attack: 0.03, level: 0.22 }],
    // كشف "الوسيلة إلى ما هو أعظم": دفعة هواء أعمق توحي باتساع أفق جديد.
    introPathRevealed: [{ type: 'lowpass', freq: 340, freqTo: 140, Q: 0.9, dur: 0.6, attack: 0.04, level: 0.3 }],
    // ظهور الفارس (مشهد العزم): سحبة منخفضة تصعد قليلًا — كنبض عزمٍ أو سلٍّ للسيف.
    introResolve: [{ type: 'lowpass', freq: 180, freqTo: 320, Q: 1.2, dur: 0.5, attack: 0.08, level: 0.32 }],
    // نداء الانطلاق (المشهد الختامي): كشفة هوائية صاعدة تتّسع — دعوةٌ للمضيّ.
    introCall: [{ type: 'bandpass', freq: 600, freqTo: 2400, Q: 0.8, hp: 300, dur: 0.7, attack: 0.06, level: 0.24 }],
  };

  // حدّ أدنى بين تشغيلين لنفس الحدث (ms) — يمنع تكدّس/تقطّع الصوت عند النقر السريع أو إعادة الرسم.
  var COOLDOWN = { mentorAppears: 500, gateOpened: 110, enterHall: 200, journeySelected: 150,
    nahwPieceSelect: 60, nahwPieceSnap: 80, nahwPieceReveal: 90, nahwConnectorSnap: 80, nahwWrongPiece: 120,
    nahwQuestionAppear: 200,
    sarfStepSet: 70, sarfRoleLock: 55, sarfWrongStep: 120, sarfHint: 100 };

  // ===== مسار الأصول الحقيقية (اختياري، كسول، مُخزَّن، مع فشل صامت) =====
  var fileBufs = {};
  function playFile(url) {
    var c = ensureCtx();
    if (!c || !master) return;
    var cached = fileBufs[url];
    if (cached && cached.length) { playBuffer(c, cached); return; }
    if (cached === 'pending' || cached === 'failed') return;
    fileBufs[url] = 'pending';
    try {
      fetch(url).then(function (r) { if (!r.ok) throw new Error('bad'); return r.arrayBuffer(); })
        .then(function (ab) { return c.decodeAudioData(ab); })
        .then(function (b) { fileBufs[url] = b; playBuffer(c, b); })
        .catch(function () { fileBufs[url] = 'failed'; });
    } catch (e) { fileBufs[url] = 'failed'; }
  }
  function playBuffer(c, b) {
    try { var s = c.createBufferSource(); s.buffer = b; s.connect(master); s.start(); } catch (e) {}
  }

  // ===== الواجهة الدلالية العامة =====
  /* السلسلةُ تتدرّج: كلّما طالت ارتفعت طبقةُ النسيج قليلًا — ولا
     يرتفع الحجمُ إطلاقًا (طلبُ المالك: تدرّجٌ بلا إزعاج). */
  function comboSpec(step) {
    var n = Math.max(1, Math.min(5, +step || 1));
    var base = REGISTRY.nahwCombo[0];
    var lift = 1 + (n - 1) * 0.18;
    return [{
      type: base.type, Q: base.Q, hp: base.hp, dur: base.dur,
      attack: base.attack, level: base.level,
      freq: base.freq * lift, freqTo: base.freqTo * lift
    }];
  }

  function emit(name) {
    if (!state.enabled || !supported) return;
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var cd = COOLDOWN[name] || 80;
    if (lastPlay[name] && (now - lastPlay[name]) < cd) return;
    lastPlay[name] = now;

    var manifest = window.FRSAN_AUDIO_MANIFEST;
    if (manifest && manifest[name]) { playFile(manifest[name]); return; }

    var specs = REGISTRY[name];
    if (!specs) return;
    ensureCtx();
    specs.forEach(function (s) {
      if (reducedMotion && s.ambient) return; // احترام تقليل التشتيت: تُكتَم الطبقات البيئية الأطول فقط
      texture(s);
    });
  }

  function setEnabled(v) {
    state.enabled = !!v; save();
    if (state.enabled) { ensureCtx(); emit('gateOpened'); } // تأكيد مسموع لطيف عند التفعيل (داخل إيماءة)
  }
  function isEnabled() { return !!state.enabled; }
  function toggle() { setEnabled(!state.enabled); return state.enabled; }
  function setVolume(v) {
    state.volume = clamp(typeof v === 'number' ? v : parseFloat(v) || 0, 0, 1); save();
    if (master) { try { master.gain.value = state.volume; } catch (e) {} }
  }
  function getVolume() { return state.volume; }
  function isSupported() { return supported; }
  function eventNames() { return Object.keys(REGISTRY); }

  // استئناف السياق عند أول إيماءة (حزام أمان إضافي لقواعد التشغيل التلقائي).
  if (supported) {
    var once = function () {
      ensureCtx();
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
        document.removeEventListener(ev, once, true);
      });
    };
    try {
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
        document.addEventListener(ev, once, true);
      });
    } catch (e) {}
  }

  return {
    emit: emit,
    /* حدثٌ متدرّج: يُطلَق بدرجةٍ (١-٥) فتتغيّر طبقتُه لا حجمُه. */
    emitCombo: function (step) {
      if (!state.enabled) return;
      try { comboSpec(step).forEach(function (sp) { texture(sp); }); } catch (e) {}
    },
    setEnabled: setEnabled, isEnabled: isEnabled, toggle: toggle,
    setVolume: setVolume, getVolume: getVolume,
    isSupported: isSupported, eventNames: eventNames,
  };
})();
