/* ============================================================
   حالة العالم — منصة فرسان العربية
   ============================================================
   احتلال جماعي واحد يتراكم عبر الأيام (لا فِرق متنافسة على الخريطة).
   ميدان يُعدّ «مُلتقَطًا» إذا أُنهيت كل خلاياه المتاحة في لوحة واحدة
   بنسبة إجابات صحيحة ≥ 60% (المحرك في play.html هو من يستدعي conquer()).
   يُستخدم من index.html (العرض والاختيار) وplay.html (تسجيل الفتح).

   حالات الميدان (الخطوة ٣ من مرحلة تقدّم العالم):
     مقفل locked      — لم يُفتح بعد، لا يمكن اللعب فيه.
     مكتشَف discovered — ظاهر ومتاح للتحدي (أول ميدان في كل أرض مكتشَف دومًا،
                          وبقية الميادين تُكتشف تِباعًا بعد التقاط سابقتها).
     مُلتقَط captured   — انتصر فيه اللاعب مرة (نفس شرط conquer القديم).
     مُتقَن mastered    — إتقان عالٍ (تُحسب في الخطوة ٢ من نسبة الدقة المتراكمة).
   الحالتان الأخيرتان تُحفظان صراحة في w.fields[id].state؛ اللتان قبلهما
   تُحسبان عند القراءة من ترتيب الميادين داخل الأرض. الترحيل من الشكل
   القديم (w.conquered فقط) يتم تلقائيًا وبأمان داخل load() دون أي فقد بيانات.
   ============================================================ */
window.FrsanWorld = (function () {
  var KEY = 'frsan-world';
  var THRESHOLD = 0.6;
  var MASTERY_THRESHOLD = 0.85; // تُستخدم في الخطوة ٢ (نظام الإتقان)

  var STATES = { LOCKED: 'locked', DISCOVERED: 'discovered', CAPTURED: 'captured', MASTERED: 'mastered' };

  function load() {
    var w;
    try { w = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { w = {}; }
    return migrate(w);
  }
  // ترحيل آمن: أي ميدان قديم بصيغة conquered=true يصبح Captured دون فقد بياناته.
  function migrate(w) {
    w.conquered = w.conquered || {};
    w.fields = w.fields || {};
    w.crowns = w.crowns || {}; // تُملأ في خطوة زعماء القارات (الخطوة ٤)
    var changed = false;
    Object.keys(w.conquered).forEach(function (id) {
      if (!w.fields[id] || !w.fields[id].state) {
        w.fields[id] = w.fields[id] || {};
        w.fields[id].state = STATES.CAPTURED;
        w.fields[id].at = w.fields[id].at || w.conquered[id].at;
        changed = true;
      }
    });
    if (changed) save(w);
    return w;
  }
  function save(w) {
    try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {}
  }

  function landTopicIds(landId) {
    if (!(window.FRSAN && window.FRSAN.topics)) return [];
    return window.FRSAN.topics.filter(function (t) { return t.land === landId; }).map(function (t) { return t.id; });
  }

  // الحالة الفعلية للميدان: مُتقَن/مُلتقَط محفوظتان، مكتشَف/مقفل تُحسبان من ترتيب الأرض.
  function state(id) {
    var w = load();
    var f = w.fields[id];
    if (f && (f.state === STATES.CAPTURED || f.state === STATES.MASTERED)) return f.state;
    var topic = (window.FRSAN && window.FRSAN.topicById) ? window.FRSAN.topicById(id) : null;
    if (!topic) return STATES.LOCKED;
    var order = landTopicIds(topic.land);
    var idx = order.indexOf(id);
    if (idx <= 0) return STATES.DISCOVERED;
    var prevF = w.fields[order[idx - 1]];
    var prevCaptured = prevF && (prevF.state === STATES.CAPTURED || prevF.state === STATES.MASTERED);
    return prevCaptured ? STATES.DISCOVERED : STATES.LOCKED;
  }
  function isUnlocked(id) { return state(id) !== STATES.LOCKED; }

  // متوافقة مع الكود القديم: تعني الآن مُلتقَط أو مُتقَن.
  function isConquered(id) {
    var s = state(id);
    return s === STATES.CAPTURED || s === STATES.MASTERED;
  }
  // يسجل الالتقاط إن لم يكن مسجّلاً (لا يُنزّل ميدانًا مُتقَنًا)؛ يُرجع true إن كان فتحًا جديدًا.
  function conquer(id) {
    var w = load();
    w.fields[id] = w.fields[id] || {};
    if (w.fields[id].state === STATES.CAPTURED || w.fields[id].state === STATES.MASTERED) return false;
    w.fields[id].state = STATES.CAPTURED;
    w.fields[id].at = new Date().toISOString();
    w.conquered[id] = { at: w.fields[id].at };
    save(w);
    return true;
  }
  function conqueredIds() {
    var w = load();
    return Object.keys(w.fields).filter(function (id) {
      var s = w.fields[id].state;
      return s === STATES.CAPTURED || s === STATES.MASTERED;
    });
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
  function totalFields() {
    return (window.FRSAN && window.FRSAN.topics) ? window.FRSAN.topics.length : 0;
  }

  // ===== الخطوة ٢: نظام الإتقان — إحصاءات تراكمية لكل ميدان =====
  // attempts/correct تتراكمان عبر كل الألعاب (لا تُعاد لكل جولة)، والدقة
  // (accuracy) هي correct/attempts. الالتقاط يبقى بشرط الجولة الواحدة (٦٠٪
  // فأكثر لإنهاء اللوحة كاملة كما اعتُمد سابقًا)، أمّا الإتقان فيُحسب من
  // الدقة التراكمية (افتراضيًا ≥ ٨٥٪) بعد أن يكون الميدان مُلتقَطًا أصلاً.
  function recordAttempt(id, opened, correctCount) {
    var w = load();
    w.fields[id] = w.fields[id] || {};
    var f = w.fields[id];
    f.attempts = (f.attempts || 0) + opened;
    f.correct = (f.correct || 0) + correctCount;
    f.lastPlayed = new Date().toISOString();
    save(w);
  }
  function fieldStats(id) {
    var w = load();
    var f = w.fields[id] || {};
    return {
      state: state(id),
      attempts: f.attempts || 0,
      correct: f.correct || 0,
      accuracy: f.attempts ? (f.correct / f.attempts) : null,
      lastPlayed: f.lastPlayed || null,
    };
  }
  // يُرقّي ميدانًا مُلتقَطًا إلى مُتقَن إذا بلغت دقّته التراكمية الحدّ الأدنى؛ لا يُنزّل مُتقَنًا أبدًا.
  function maybeMaster(id, threshold) {
    var w = load();
    var f = w.fields[id];
    if (!f || f.state !== STATES.CAPTURED || !f.attempts) return false;
    if ((f.correct / f.attempts) >= (threshold || MASTERY_THRESHOLD)) {
      f.state = STATES.MASTERED;
      save(w);
      return true;
    }
    return false;
  }

  // opened/correct لكل ميدان (topicId) من سجل الأسئلة، مقارنة بإجمالي خلايا اللوحة لذلك الميدان.
  // history: [{topicId, ok}], totalByTopic: {topicId: N} → يُرجع مصفوفة معرفات الميادين المُلتقَطة حديثًا
  // (مع خاصية إضافية .mastered لمعرفات الميادين التي أُتقنت حديثًا — امتداد متوافق خلفيًا، المصفوفة نفسها لم تتغيّر).
  function applyBoardResult(history, totalByTopic) {
    var perTopic = {};
    history.forEach(function (h) {
      if (!h.topicId) return;
      perTopic[h.topicId] = perTopic[h.topicId] || { opened: 0, correct: 0 };
      perTopic[h.topicId].opened++;
      if (h.ok) perTopic[h.topicId].correct++;
    });
    var newlyConquered = [];
    var newlyMastered = [];
    Object.keys(perTopic).forEach(function (id) {
      var total = totalByTopic[id] || 0;
      var st = perTopic[id];
      recordAttempt(id, st.opened, st.correct);
      if (total > 0 && st.opened >= total && (st.correct / total) >= THRESHOLD) {
        if (conquer(id)) newlyConquered.push(id);
      }
      if (maybeMaster(id)) newlyMastered.push(id);
    });
    newlyConquered.mastered = newlyMastered;
    return newlyConquered;
  }

  // ===== الخطوة ٤: زعماء القارات =====
  // القارة «مكتملة» إذا كانت كل ميادينها مُلتقَطة أو مُتقَنة؛ عندها يُفتح تحدّي
  // الزعيم. الانتصار على الزعيم (يُسجَّل من play.html عبر crownContinent)
  // يمنح تاجًا دائمًا لتلك القارة — لا يُنزَع، وتكرار المعركة لا يضرّ.
  function continentComplete(landId) {
    var ids = landTopicIds(landId);
    if (!ids.length) return false;
    return ids.every(function (id) { return isConquered(id); });
  }
  function isBossDefeated(landId) {
    var w = load();
    return !!w.crowns[landId];
  }
  // بيانات التاج كاملة (تاريخ الفوز) لعرضها على الخريطة — الخطوة ٥.
  function crownInfo(landId) {
    var w = load();
    return w.crowns[landId] || null;
  }
  function crownContinent(landId) {
    var w = load();
    if (w.crowns[landId]) return false;
    w.crowns[landId] = { at: new Date().toISOString() };
    save(w);
    return true;
  }
  function crownsCount() {
    var w = load();
    return Object.keys(w.crowns).length;
  }

  // ===== الخطوة ٣: نظام الرتب =====
  // الرتبة تُحسب من ثلاثة أبعاد مستقلة: نسبة الميادين المُلتقَطة، نسبة
  // المُتقَنة، وعدد تيجان القارات (زعماء القارات — تصفر حتى تُنفَّذ الخطوة ٤).
  // كل رتبة تتطلب بلوغ الحدود الثلاثة معًا؛ نختار أعلى رتبة تتحقق شروطها.
  var RANKS = [
    { id: 'student',    name: 'طالب العربية', captured: 0,    mastered: 0,    bosses: 0 },
    { id: 'researcher', name: 'باحث اللغة',   captured: .15,  mastered: 0,    bosses: 0 },
    { id: 'scholar',    name: 'عالم العربية', captured: .40,  mastered: .10,  bosses: 0 },
    { id: 'knight',     name: 'فارس العربية', captured: .70,  mastered: .25,  bosses: 1 },
    { id: 'guardian',   name: 'حارس البيان',  captured: 1,    mastered: .50,  bosses: 7 },
  ];

  function masteredCount() {
    var w = load();
    return Object.keys(w.fields).filter(function (id) { return w.fields[id].state === STATES.MASTERED; }).length;
  }

  function rank() {
    var total = totalFields();
    var capturedCount = conqueredIds().length;
    var mCount = masteredCount();
    var bosses = crownsCount();
    var capturedPct = total ? capturedCount / total : 0;
    var masteredPct = total ? mCount / total : 0;
    var best = RANKS[0], bestIdx = 0;
    RANKS.forEach(function (r, i) {
      if (capturedPct >= r.captured && masteredPct >= r.mastered && bosses >= r.bosses) { best = r; bestIdx = i; }
    });
    return {
      id: best.id, name: best.name, index: bestIdx, total: RANKS.length,
      capturedCount: capturedCount, masteredCount: mCount, bosses: bosses, totalFields: total,
    };
  }

  // ما ينقص لبلوغ الرتبة التالية — لعرض «مهمتك القادمة» في الواجهة.
  function nextRankInfo() {
    var r = rank();
    if (r.index >= RANKS.length - 1) return null;
    var nxt = RANKS[r.index + 1];
    return {
      name: nxt.name,
      neededCaptured: Math.max(0, Math.ceil(nxt.captured * r.totalFields) - r.capturedCount),
      neededMastered: Math.max(0, Math.ceil(nxt.mastered * r.totalFields) - r.masteredCount),
      neededBosses: Math.max(0, nxt.bosses - r.bosses),
    };
  }

  // ============================================================
  // المرحلة ٦: تقدّم القاعات (رحلة الفارس الفردي) — طبقة جديدة فوق حالة
  // الميدان الحالية، بلا أي تعديل على دالة قائمة أعلاه. الباب = مجموعة
  // ميادين الأرض بحسب topic.sec (نفس منطق التجميع الاحتياطي المعتمد في
  // assets/academy/hall-registry.js، مكرَّر هنا عمدًا بدل استيراده: هذا
  // الملف مصدر حقيقة أساسي تستهلكه الخريطة القديمة أيضًا، فيبقى مستقلًّا
  // عن وحدات الأكاديمية الجديدة بدل أن يعتمد عليها).
  //
  // باب «مُلتقَط» = كل ميادينه مُلتقَطة أو مُتقَنة (isConquered لكل ميدان) —
  // لا حساب دقة جديد على مستوى الباب، تجميع بحت لحالة محسوبة أصلًا.
  //
  // حالة الأرض (القاعة) نفسها: نفس نمط state(topicId) أعلاه بالضبط مرفوعًا
  // درجة واحدة — أول أرض في ترتيب window.FRSAN.lands مكتشَفة دومًا، وبقية
  // الأراضي تُكتشف بعد التقاط بابين على الأقل من الأرض السابقة (أو كل
  // أبوابها إن كانت أقل من بابين — عتبة مرنة لا تفترض عددًا ثابتًا من
  // الأبواب ولا من الأراضي؛ تعمل بأي عدد لأنها تُشتق من البيانات وقت
  // القراءة، لا من تعداد مكتوب). لا شرط برمجي مربوط بمعرّف أرض بعينه.
  var HALL_UNLOCK_GATES = 2;

  function landGateGroups(landId) {
    if (!(window.FRSAN && window.FRSAN.topics)) return [];
    var topics = window.FRSAN.topics.filter(function (t) { return t.land === landId; });
    var order = [];
    var byLabel = {};
    topics.forEach(function (t) {
      var label = t.sec || landId;
      if (!byLabel[label]) { byLabel[label] = []; order.push(label); }
      byLabel[label].push(t.id);
    });
    return order.map(function (label) { return byLabel[label]; });
  }

  function isGateCaptured(topicIds) {
    return !!(topicIds && topicIds.length) && topicIds.every(function (id) { return isConquered(id); });
  }

  function landCapturedGateCount(landId) {
    return landGateGroups(landId).filter(isGateCaptured).length;
  }

  function landOrder() {
    return (window.FRSAN && window.FRSAN.lands) ? window.FRSAN.lands.map(function (l) { return l.id; }) : [];
  }

  function hallState(landId) {
    var order = landOrder();
    var idx = order.indexOf(landId);
    if (idx < 0) return STATES.LOCKED;
    if (idx === 0) return STATES.DISCOVERED;
    var prevLandId = order[idx - 1];
    var prevGates = landGateGroups(prevLandId);
    var needed = Math.min(HALL_UNLOCK_GATES, prevGates.length);
    return landCapturedGateCount(prevLandId) >= needed ? STATES.DISCOVERED : STATES.LOCKED;
  }

  function isHallUnlocked(landId) { return hallState(landId) !== STATES.LOCKED; }

  return {
    THRESHOLD: THRESHOLD, MASTERY_THRESHOLD: MASTERY_THRESHOLD, STATES: STATES, RANKS: RANKS,
    load: load, save: save, state: state, isUnlocked: isUnlocked,
    isConquered: isConquered, conquer: conquer,
    conqueredIds: conqueredIds, reset: reset, totalFields: totalFields,
    fieldStats: fieldStats, maybeMaster: maybeMaster,
    crownsCount: crownsCount, rank: rank, nextRankInfo: nextRankInfo,
    continentComplete: continentComplete, isBossDefeated: isBossDefeated, crownContinent: crownContinent, crownInfo: crownInfo,
    applyBoardResult: applyBoardResult,
    landGateGroups: landGateGroups, isGateCaptured: isGateCaptured, landCapturedGateCount: landCapturedGateCount,
    hallState: hallState, isHallUnlocked: isHallUnlocked,
  };
})();
