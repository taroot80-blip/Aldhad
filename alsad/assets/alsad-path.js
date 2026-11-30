/* ============================================================
   مسارُ الدخول — من أنا؟ وماذا أنظر؟ (إعادةُ الترتيب ٢٠٢٦-٠٩-٠٦)
   ============================================================
   أمرُ المالك: «أوّلَ الدخولِ بعد القصّة أختار (معلّمٌ لوحده / طالبٌ
   لوحده / معلّمٌ في الفصل / مجموعةُ طلّاب) على شكل عجلةٍ مقسَّمة، ثمّ
   تنتقل الصفحةُ لاختيار المرحلةِ والفصل، ثمّ إلى لوحٍ كبير».

   ⚖️ **وأربعةُ الأرباعِ هي بعينها حاصلُ ضربِ السويتشَين القائمَين**:
   الدورُ (معلّم/متعلّم) × وضعُ اللعب (فرديّ/جماعيّ). فلا حالةَ جديدةً
   تُخزَّن ولا بياناتٍ تُرحَّل — إنّما **مفتاحٌ واحدٌ يقرأ الاثنين ويكتبهما**:

     frsan-madrasa-role   = 'teacher' | 'student'   (كما كان)
     FrsanPrefs playMode  = 'solo'    | 'group'     (كما كان)

   فمن بدّل من العجلةِ وجدَ الأثرَ في القلعةِ والمبارزةِ سواءً بسواء،
   ومن دخل بوصلةٍ عميقةٍ قديمة (`#mu3allim/exam`) عمل كما كان.

   والمرحلةُ والصفُّ والفصلُ تُحفَظ ههنا (`frsan-madrasa-path`) كي لا
   يُعادَ اختيارُها في كلِّ شاشة — وهي **تفضيلُ جهازٍ لا بياناتِ معلّم**،
   فلا تدخل `FrsanStore`.
   ============================================================ */
window.FrsanPath = (function () {
  'use strict';

  var ROLE_KEY = 'frsan-madrasa-role';
  var PATH_KEY = 'frsan-madrasa-path';

  /* أرباعُ العجلة — إضافةُ ربعٍ عنصرٌ ههنا لا تعديلٌ في العرض */
  var MODES = [
    { id: 'teacher-solo',  role: 'teacher', play: 'solo',
      icon: '👨‍🏫', name: 'معلّمٌ لوحده',   desc: 'أُعِدُّ وأحضّر وأصحّح',
      accent: 'var(--gold)' },
    { id: 'teacher-class', role: 'teacher', play: 'group',
      icon: '🧑‍🏫', name: 'معلّمٌ في الفصل', desc: 'واللوحُ أمام طلّابي',
      accent: 'var(--royal)' },
    { id: 'student-solo',  role: 'student', play: 'solo',
      icon: '🎒', name: 'طالبٌ لوحده',    desc: 'أتعلّمُ وأتدرّبُ وحدي',
      accent: 'var(--k-madrasa)' },
    { id: 'student-group', role: 'student', play: 'group',
      icon: '👥', name: 'مجموعةُ طلّاب',  desc: 'نتبارى معًا في الصفّ',
      accent: 'var(--k-sarf)' },
  ];

  function read(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function account() { return (window.FrsanAccount && window.FrsanAccount.user()) || null; }

  /* من دخل بحسابِ طالبٍ فلا يرى ربعَي المعلّم — قفلُ الحساب لا العجلة */
  function canBeTeacher() { var a = account(); return !a || a.role === 'teacher'; }
  function modes() {
    return canBeTeacher() ? MODES.slice() : MODES.filter(function (m) { return m.role === 'student'; });
  }
  function modeById(id) { for (var i = 0; i < MODES.length; i++) if (MODES[i].id === id) return MODES[i]; return null; }

  function role() {
    var a = account();
    if (a && a.role === 'student') return 'student';
    var v = read(ROLE_KEY);
    if (v === 'teacher' || v === 'student') return v;
    return (a && a.role === 'teacher') ? 'teacher' : 'student';
  }
  function play() { return (window.FrsanPrefs && window.FrsanPrefs.isGroup()) ? 'group' : 'solo'; }

  /* الربعُ الحاليُّ مشتقٌّ من المفتاحَين — لا يُخزَّن ثالثًا */
  function mode() {
    var r = role(), p = play();
    for (var i = 0; i < MODES.length; i++) if (MODES[i].role === r && MODES[i].play === p) return MODES[i];
    return MODES[0];
  }
  function setMode(id) {
    var m = modeById(id); if (!m) return null;
    if (m.role === 'teacher' && !canBeTeacher()) return null;
    write(ROLE_KEY, m.role);
    if (window.FrsanPrefs && window.FrsanPrefs.setPlayMode) window.FrsanPrefs.setPlayMode(m.play);
    return m;
  }
  function isTeacher() { return mode().role === 'teacher'; }
  function isGroup() { return mode().play === 'group'; }

  /* ============================================================
     ---- المرحلةُ والصفُّ والفصل — **من الحسابِ لا من الجهاز** ----
     ============================================================
     ⚠️ بلاغُ المالك (٢٠٢٦-٠٩-١٢): «لماذا في العرضِ التقديميِّ وفي دفترِ
     التحضيرِ ما زال المعلّمُ يختار الصفَّ والفصلَ وهذا نقلناه لإعداداتِ
     الحساب؟». والعلّةُ أنّ الاختيارَ نُقِل إلى **شاشةِ** الإعداداتِ ولم
     يُنقَلْ إلى **بياناتِ** الحساب: كان يُكتَب في `frsan-madrasa-path`
     وحدَه — تفضيلَ جهازٍ — فمن دخل بجهازٍ آخرَ (أو بعد تبديلِ حسابٍ،
     إذ يُمحى مع سائرِ أثرِ السابق) وجدَه فارغًا، **فعادت قائمتا الصفِّ
     والفصلِ في الأدوات** (`pathLocked` في `mu3allim.js` يسقط بسقوطه).

     ✅ **فصار يُحفَظ في سجلِّ المعلّم** (`FrsanStore.teacher.path`) —
     وهو المزامَنُ مع الحساب — ويتبعه إلى أيِّ جهازٍ يدخل به.
     ⚖️ و`localStorage` يبقى **مخزنًا عاملًا** يُقرأ منه فورًا بلا انتظارِ
     شبكةٍ، و`adopt()` تُسوِّيه بما في الحساب عند كلِّ تغيُّرٍ في السجلّ.
     ⛔ **والطالبُ على حالِه**: صفُّه في حسابه أصلًا، وسجلُّ المعلّمِ ليس له. */
  function ST() { return window.FrsanStore || null; }
  function teacherAcct() {
    var a = account();
    return (a && a.role === 'teacher') ? a : null;
  }
  /* ============================================================
     📒 **أصلُ المذكّرةِ تفضيلُ حسابٍ لا إعدادَ أداة** (أمرُ المالك
     ٢٠٢٦-٠٩-١٢: «اختيارُ مذكّرةِ المطوّر / مذكّرةِ القسم اجعلْه داخلَ
     إعداداتِ الحساب، واجعلِ الافتراضيَّ مذكّرةَ القسم»).
     ------------------------------------------------------------
     فموضعُه ههنا مع الصفِّ والفصل: يُكتَب في الجهازِ ويُرفَع إلى سجلِّ
     المعلّمِ فيتبعه إلى كلِّ جهازٍ يدخل به — كما صنع الصفُّ والفصل.
     ⛔ ولا يُخزَّن في سجلِّ المذكّرةِ (`notebooks`) فيتكرّر لكلِّ صفٍّ
        وفصلٍ على حدة. */
  var NB_DEFAULT = 'adopted';

  function devPath() {
    var o = {};
    try { o = JSON.parse(read(PATH_KEY) || '{}') || {}; } catch (e) { o = {}; }
    return { stageId: o.stageId || '', grade: +o.grade || 0, sem: o.sem || '', nb: o.nb || '' };
  }
  function samePath(a, b) {
    return a.grade === b.grade && a.sem === b.sem && a.stageId === b.stageId;
  }
  /* اختيارُ الحسابِ من سجلِّ المعلّم — فارغٌ لغيرِ معلّمٍ أو قبل الجلب */
  function acctPath() {
    if (!teacherAcct()) return { stageId: '', grade: 0, sem: '' };
    var s = ST(), o = {};
    try { o = (s && s.teacher && s.teacher().path) || {}; } catch (e) { o = {}; }
    return { stageId: o.stageId || '', grade: +o.grade || 0, sem: o.sem || '', nb: o.nb || '' };
  }
  /* ⚖️ **الحسابُ أوّلًا** ثمّ الجهاز — ولا يُنتظَر `adopt` ولا ترتيبُ
     نصوصٍ في الصفحة: كلُّ قارئٍ يرى ما في الحساب متى وُجِد. */
  function path() {
    var a = acctPath();
    if (a.grade && a.sem) {
      /* ⚠️ الأصلُ قد يكون في الجهازِ ولمّا يُرفَع — فلا يضيع */
      if (!a.nb) a.nb = devPath().nb;
      return a;
    }
    return devPath();
  }
  /* أصلُ مذكّرةِ الطالب: ما اختاره في حسابه، وإلّا فمذكّرةُ القسم */
  function nb() { return path().nb || NB_DEFAULT; }
  function setNb(v) { return setPath({ nb: v || '' }); }
  function setPath(patch) {
    var p = devPath();
    Object.keys(patch || {}).forEach(function (k) { p[k] = patch[k]; });
    p.grade = +p.grade || 0;
    write(PATH_KEY, JSON.stringify(p));
    mirror(p);
    return p;
  }
  /* يُكتَب في سجلِّ المعلّمِ فيُرفَع إلى حسابه — ولا يُكتَب لغيرِ معلّم */
  function mirror(p) {
    if (!teacherAcct()) return false;
    var s = ST(); if (!s || !s.setTeacher || !s.teacher) return false;
    try {
      var cur = (s.teacher() || {}).path || {};
      if (+cur.grade === p.grade && (cur.sem || '') === p.sem &&
          (cur.stageId || '') === p.stageId && (cur.nb || '') === (p.nb || '')) return false;
      s.setTeacher({ path: { stageId: p.stageId, grade: p.grade, sem: p.sem, nb: p.nb || '' } });
      return true;
    } catch (e) { return false; }
  }
  /* تسويةُ الجهازِ بالحساب: الحسابُ هو الأصلُ متى كان فيه اختيار، وإلّا
     رُفِع اختيارُ الجهازِ إليه مرّةً. تُنادى عند الإقلاعِ وعند كلِّ
     تغيُّرٍ في السجلّ (فالجلبُ من الحسابِ تغيُّرٌ). */
  function adopt() {
    if (!teacherAcct()) return 'guest';
    var s = ST(); if (!s || !s.teacher) return 'nostore';
    var acc = {};
    try { acc = (s.teacher() || {}).path || {}; } catch (e) { acc = {}; }
    var a = { stageId: acc.stageId || '', grade: +acc.grade || 0, sem: acc.sem || '' };
    var d = devPath();   /* ملاحظة: `devPath` لا `path` — وإلّا سوّى نفسَه بنفسِه */
    if (a.grade && a.sem) {
      if (!samePath(a, d)) write(PATH_KEY, JSON.stringify(a));
      return samePath(a, d) ? 'same' : 'account';
    }
    if (d.grade && d.sem) return mirror(d) ? 'device' : 'same';
    return 'none';
  }
  function clearPath() { try { localStorage.removeItem(PATH_KEY); } catch (e) {} }
  /* أتمَّ الاختيارَ؟ (صفٌّ وفصلٌ — والمرحلةُ تُشتقُّ منهما) */
  function ready() { var p = path(); return !!(p.grade && p.sem); }

  var R = function () { return window.FRSAN_SCHOOL_REGISTRY || null; };
  function stage() { var r = R(); return r ? r.stageOf(path().grade) : null; }
  function gradeTopic() {
    var g = path().grade; if (!g) return null;
    return ((window.FRSAN || {}).topics || []).filter(function (t) {
      return t.land === 'madrasa' && t.gradeMatch === g;
    })[0] || null;
  }
  function semester() {
    var C = window.FRSAN_CURRICULUM;
    if (!C) return null;
    return (C.SEMESTERS || []).filter(function (s) { return s.id === path().sem; })[0] || null;
  }
  /* سطرُ الحال: «الصف العاشر · الفصل الأول»
     ⛔ **ووجهُ الدخولِ سقط منه** (أمرُ المالك ٢٠٢٦-٠٩-١٣: «(👨‍🏫 معلّمٌ
     لوحده) … هذه العبارتان في لوحِ الصادِ احذفْهما»). فحُذِف عنوانُ
     الوجهِ من اللوح أوّلًا وبقيَ ههنا، فسقط ههنا أيضًا — والوجهُ
     يُبدَّل من «⚙️ إعداداتُ حسابي» وحدَها. */
  function line() {
    var g = gradeTopic(), s = semester();
    return [g && g.name, s && s.name].filter(Boolean).join(' · ');
  }

  return {
    MODES: MODES, modes: modes, modeById: modeById, canBeTeacher: canBeTeacher,
    role: role, play: play, mode: mode, setMode: setMode,
    isTeacher: isTeacher, isGroup: isGroup,
    path: path, setPath: setPath, clearPath: clearPath, ready: ready, adopt: adopt,
    nb: nb, setNb: setNb, NB_DEFAULT: NB_DEFAULT,
    stage: stage, gradeTopic: gradeTopic, semester: semester, line: line,
    ROLE_KEY: ROLE_KEY, PATH_KEY: PATH_KEY,
  };
}());

/* ⚙️ **والتسويةُ تلقائيّةٌ**: السجلُّ يُجلَب من الحسابِ بعد رسمِ الصفحةِ
   (`FrsanSync.pull`) فيُنادي مستمعيه — فههنا يُسوَّى المسارُ بما جاء،
   ولا يحتاج كلُّ مستهلكٍ أن يتذكّرَ نداءَ `adopt`. */
(function () {
  function bind() {
    try {
      if (window.FrsanStore && window.FrsanStore.onChange)
        window.FrsanStore.onChange(function () { try { window.FrsanPath.adopt(); } catch (e) {} });
      window.FrsanPath.adopt();
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
}());
