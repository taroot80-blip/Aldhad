/* ============================================================
   سجلُّ المعلّم المحلّيّ — FrsanStore (المرحلة ٢ من الخطّة المعماريّة)
   ============================================================
   العلّةُ (`ARCHITECTURE_AUDIT.md` §١٠): بياناتُ المعلّم كانت مفاتيحَ
   متفرّقةً في localStorage بلا نسخةٍ ولا مرحِّلٍ ولا نسخٍ احتياطيّ
   (`frsan-teacher-info` · `frsan-madrasa-nawatij`)، ومفتاحُ النواتج
   اسمُ الدرس. فهذا **سجلٌّ واحدٌ مهيكل** بنسخةٍ (`v`) ومرحِّلاتٍ متسلسلة:

     frsan-madrasa-store = {
       v: 1, at: ISO,
       teacher: { name, school, area },
       nawatij: { '<year>|g<grade>-<sem>|<lessonId>': [outcomeIds] },
       // مجموعاتٌ عامّة تُضاف مع كلّ مرحلة: preps · classes · students · …
       preps: {}, classes: {}, students: {}, sessions: {}, assessments: {}, grades: {}, evidence: {}, remedies: {},
       migrated: { info: true, nawatij: true },
     }

   ⚖️ **المبادئ**:
   ▸ كلُّ سجلٍّ في مجموعةٍ يحمل `id` و`updatedAt` و`rev` — عدّةُ المزامنة لاحقًا.
   ▸ الترحيلُ **ينسخ ولا يمحو**: المفاتيحُ القديمة تبقى في الجهاز، فلو
     أخفق شيءٌ بقيت البياناتُ حيث كانت.
   ▸ النسخةُ الاحتياطيّة ملفُّ JSON يحفظه المعلّمُ بنفسه ويعيده متى شاء
     (كما في سجلّ الفارس بالأكاديميّة)، ويُستأذَن قبل الاستعادة.
   ▸ الحدُّ: localStorage (≈٥ م.ب). حين تقترب البياناتُ منه أو تدخل
     الملفّاتُ (وسائلُ الدرس) يُنقَل الخزنُ إلى IndexedDB خلف الواجهة
     نفسِها — فلا يعرف ركنُ المعلم أين تُكتَب.
   ============================================================ */
window.FrsanStore = (function () {
  'use strict';

  var KEY = 'frsan-madrasa-store';
  var VERSION = 2;
  var listeners = [];

  function now() { return new Date().toISOString(); }
  function yearId() {
    var R = window.FRSAN_SCHOOL_REGISTRY;
    return (R && R.YEAR && R.YEAR.id) || '';
  }
  function readRaw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* ⚖️ وزنُ الدليل بحسب نوعه — **من البيانات** (`THRESHOLDS.weights`) لا من
     المحرّك: دليلُ ورقةِ المسحِ الرسميّةِ سؤالٌ إنشائيٌّ يحكم فيه المعلّمُ
     حكمًا كلّيًّا، فهو أثقلُ من خيارٍ من أربعةٍ يُصاب بالحظّ. وما جُهِل نوعُه
     فوزنُه ١ — لا يُرفَع بلا نصّ. */
  function WEIGHT_OF(kind) {
    var D = window.FRSAN_SCHOOL_DIAGNOSTIC;
    var w = D && D.THRESHOLDS && D.THRESHOLDS.weights;
    return (w && w[kind]) || 1;
  }
  function parse(s, fb) { try { var v = JSON.parse(s); return v == null ? fb : v; } catch (e) { return fb; } }

  function empty() {
    return { v: VERSION, at: now(), teacher: {}, nawatij: {}, preps: {}, classes: {}, students: {}, sessions: {}, assessments: {}, grades: {}, evidence: {}, remedies: {}, diagnostics: {}, plans: {}, achievements: {}, migrated: {} };
  }

  /* ---- المرحِّلات: v0 (مفاتيحُ متفرّقة) → v1 ---- */
  /* ============================================================
     ⛔ مفاتيحُ عهدِ الجهازِ تُمحى ولا تُستورَد (أمرُ المالك ٢٠٢٦-٠٩-١٢)
     ============================================================
     «المشكلةُ في حفظِ البياناتِ بين الطريقةِ القديمةِ والجديدة — احذفِ
     القديمةَ التي تعتمد على الجهاز، واعتمدْ فقط الجديدةَ التي تعتمد
     الحفظَ السحابيَّ على الحساب».

     وكانت هذه المرحِّلةُ تستورد مفتاحَي ما قبل السجلّ
     (`frsan-teacher-info` · `frsan-madrasa-nawatij`) إلى السجلِّ في
     **كلِّ إقلاعٍ على كلِّ جهاز** — فيعود ما كان في الجهازِ ويزاحم ما
     في الحساب. ✅ **فصارت تمحوهما**: بياناتُك من حسابِك وحدَه. */
  var LEGACY_KEYS = ['frsan-teacher-info', 'frsan-madrasa-nawatij'];
  function migrateV0(s) {
    LEGACY_KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    s.migrated.legacyDropped = true;
    return s;
  }
  /* ---- v1 → v2: التشخيصُ دورةَ تعلُّم (المرحلة ١١) ----
     يُضاف `diagnostics` و`plans`، ويُوسَم كلُّ دليلٍ قديمٍ بوزنِه وأصلِه.
     وكلُّ ما كان قبلَ هذه النسخةِ من البنك (`kind: 'exam'`) فوزنُه ١.
     **ينسخ ولا يمحو**: لا يُحذَف حقلٌ ولا سجلّ. */
  function migrateV1(s) {
    if (!s.diagnostics || typeof s.diagnostics !== 'object') s.diagnostics = {};
    if (!s.plans || typeof s.plans !== 'object') s.plans = {};
    Object.keys(s.evidence || {}).forEach(function (k) {
      var e = s.evidence[k];
      if (e.weight == null) e.weight = WEIGHT_OF(e.kind);
      if (!e.origin) e.origin = 'ours';
    });
    s.migrated.v2 = true;
    return s;
  }
  var MIGRATIONS = [migrateV0, migrateV1];   // MIGRATIONS[i] ينقل من v=i إلى v=i+1 (v0 = لا سجلّ)

  var cache = null;
  function load() {
    if (cache) return cache;
    var s = parse(readRaw(KEY), null);
    var fresh = !s || typeof s !== 'object';
    if (fresh) s = empty();
    s.v = +s.v || 0;
    ['teacher', 'nawatij', 'preps', 'classes', 'students', 'sessions', 'assessments', 'grades', 'evidence', 'remedies', 'diagnostics', 'plans', 'achievements', 'migrated'].forEach(function (c) { if (!s[c] || typeof s[c] !== 'object') s[c] = {}; });
    var before = JSON.stringify(s);
    if (fresh) { s.v = 0; }
    while (s.v < VERSION) { s = MIGRATIONS[s.v](s); s.v++; }
    if (fresh || JSON.stringify(s) !== before) save(s);
    cache = s;
    return s;
  }
  /* ============================================================
     ⚠️ **وإخفاقُ الكتابةِ يُصرَّح به لا يُبتلَع** (مراجعةُ ٢٠٢٦-٠٩-١٥)
     ============================================================
     `save` كانت تردُّ `false` إذا امتلأ خزينُ المتصفّح، **ولا أحدَ من
     نداءاتِها الاثنَين والعشرين يفحص الرد** — فيكتب المعلّمُ تحضيرَه
     ويرى الشاشةَ كما كتب، ثمّ يجد العملَ ذاهبًا إذا حدّث الصفحة.
     ⚖️ **وهو نظيرُ ما شكا منه المالك** («محذوفةٌ الأجوبةُ اليدويّةُ التي
     كنتُ حاطها») بابًا آخرَ يُفضي إلى الضياعِ نفسِه — ووسائلُ الدرسِ
     وملفّاتُ HTML (١٥٠ ك.ب × ٣ لكلِّ درس) تقرّب الامتلاءَ لا تُبعدُه.
     ✅ **فالعلاجُ في المصدرِ لا في النداءات**: شريطٌ أحمرُ ثابتٌ يقول
     إنّ الكتابةَ أخفقت وما العمل — فلا يمضي المعلّمُ ساعةً على ضياع. */
  var fullBar = null;
  function warnFull() {
    if (fullBar || typeof document === 'undefined' || !document.body) return;
    fullBar = document.createElement('div');
    fullBar.id = 'frsan-store-full';
    fullBar.setAttribute('role', 'alert');
    fullBar.style.cssText = 'position:fixed;inset-inline:0;bottom:0;z-index:99999;background:#7f1d1d;' +
      'color:#fff;padding:.7rem 1rem;font:600 .95rem/1.7 system-ui,sans-serif;text-align:center;' +
      'box-shadow:0 -2px 12px rgba(0,0,0,.35)';
    fullBar.textContent = '⚠️ لم يُحفَظْ! ذاكرةُ هذا المتصفّحِ امتلأت — ' +
      'انسخْ ما كتبتَه الآنَ قبل أن تغادر، ثمّ احذفْ ملفَّ عرضٍ أو وسيلةً من دروسٍ قديمةٍ ليتّسع.';
    document.body.appendChild(fullBar);
    try { document.dispatchEvent(new CustomEvent('frsan-store-full')); } catch (e) {}
  }
  function save(s) {
    s.at = now();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { warnFull(); return false; }
    if (fullBar && fullBar.parentNode) { fullBar.parentNode.removeChild(fullBar); fullBar = null; }
    cache = s;
    listeners.forEach(function (f) { try { f(s); } catch (e2) {} });
    return true;
  }

  /* ============================================================
     🔐 السجلُّ مربوطٌ بحسابِ صاحبِه (٢٠٢٦-٠٩-١٢)
     ============================================================
     ⚠️ **خللٌ خطيرٌ بلّغ عنه المالك**: دخل بحسابِ معلّمٍ على جهازٍ سبقَ
     أن دخلَ فيه بحسابِ المالك، **فرأى ما يراه المالك**. والعلّةُ أنّ
     السجلَّ في الجهازِ كان **بلا مالكٍ معلوم**: مفتاحٌ واحدٌ لكلِّ من
     يجلس على الجهاز. فإذا دخل الثاني وجد `FrsanSync` سجلًّا محلّيًّا
     غيرَ فارغٍ فدمَجه بسجلِّ حسابِه الجديدِ **ورفعه إلى حسابه** — فصارت
     فصولُ الأوّلِ وطلّابُه وتحضيرُه عند الثاني.

     ⚖️ **فالعلاجُ في السجلِّ لا في الواجهة**: يحمل السجلُّ بريدَ صاحبِه
     (`acct`)، فإذا دخل غيرُه **مُحِيَ السجلُّ من الجهازِ قبل أيِّ مزامنة**
     ثمّ جُلِب سجلُّ الداخلِ من حسابه. ⛔ ولا يُدمَج سجلُّ حسابٍ بحساب.

     ⚖️ **والخادمُ كان سليمًا**: أبوابُ المالكِ (`/owner/*`) محروسةٌ
     بـ`isOwner` فتردُّ ٤٠٣ لغيره — فلم يُقرأ من الخادمِ ما ليس له، وإنّما
     بقيَ في الجهازِ ما كان فيه. */
  function acct() { return load().acct || ''; }
  /* ⚖️ **ولا يُنادى المستمعون** (٢٠٢٦-٠٩-١٢): المزامِنُ يسمع كلَّ تغييرٍ
     فيرفع؛ ومحوُ السجلِّ عند تبديلِ الحسابِ لو نادى المستمعين **لرفع
     سجلًّا فارغًا** فمحا ما على الخادمِ من عملِ صاحبه. فالمحوُ صامتٌ،
     والجلبُ بعدَه (`pull` ← `adopt`) هو الذي يُعلِن. */
  function clearAll() {
    cache = null;
    try { localStorage.removeItem(KEY); } catch (e) {}
    load();
    return true;
  }
  /* يُنادى قبل المزامنة: 'switched' إن كان السجلُّ لغيرِ الداخلِ فمُحي */
  function useAccount(email) {
    email = String(email || '').trim().toLowerCase();
    if (!email) return 'none';
    var s = load();
    if (s.acct && s.acct !== email) {
      clearAll();
      var fresh = load();
      fresh.acct = email;
      save(fresh);
      return 'switched';
    }
    if (s.acct === email) return 'same';
    s.acct = email;
    save(s);
    return 'tagged';
  }

  /* ---- المعلّم ---- */
  function teacher() { return load().teacher || {}; }
  function setTeacher(patch) {
    var s = load();
    Object.keys(patch || {}).forEach(function (k) { s.teacher[k] = patch[k]; });
    s.teacher.updatedAt = now();
    return save(s);
  }

  /* ---- النواتجُ المختارة: المفتاحُ سنةٌ وصفٌّ وفصلٌ ومعرّفُ درس ---- */
  function nawKey(grade, sem, lessonKey) { return yearId() + '|g' + grade + '-' + sem + '|' + lessonKey; }
  function nawGet(grade, sem, lessonKey) {
    var s = load(), k = nawKey(grade, sem, lessonKey);
    if (s.nawatij[k]) return s.nawatij[k].slice();
    /* ما رُحِّل بلا سنةٍ (السجلُّ حُمِّل قبل سجلّ الهويّات) */
    var old = s.nawatij['|g' + grade + '-' + sem + '|' + lessonKey];
    return old ? old.slice() : [];
  }
  function nawSet(grade, sem, lessonKey, ids) {
    var s = load(), k = nawKey(grade, sem, lessonKey);
    if (ids && ids.length) s.nawatij[k] = ids.slice(); else delete s.nawatij[k];
    return save(s);
  }
  function nawRename(grade, sem, fromKey, toKey) {
    var s = load(), a = nawKey(grade, sem, fromKey), b = nawKey(grade, sem, toKey);
    if (!s.nawatij[a] || s.nawatij[b]) return false;
    s.nawatij[b] = s.nawatij[a]; delete s.nawatij[a];
    return save(s);
  }

  /* ---- مجموعاتٌ عامّة (للمراحل التالية: التحضير، الفصول، الطلّاب…) ---- */
  function coll(name) { var s = load(); if (!s[name]) s[name] = {}; return s[name]; }
  function get(name, id) { return coll(name)[id] || null; }
  function all(name) { var c = coll(name); return Object.keys(c).map(function (k) { return c[k]; }); }
  function put(name, rec) {
    if (!rec || !rec.id) return false;
    var s = load(); if (!s[name]) s[name] = {};
    var prev = s[name][rec.id];
    rec.rev = (prev && prev.rev ? prev.rev : 0) + 1;
    rec.updatedAt = now();
    if (!rec.createdAt) rec.createdAt = (prev && prev.createdAt) || rec.updatedAt;
    s[name][rec.id] = rec;
    return save(s);
  }
  function remove(name, id) { var s = load(); if (!s[name] || !s[name][id]) return false; delete s[name][id]; return save(s); }

  /* ---- الفصولُ والطلّاب — يملكهما المعلّم (المرحلة ٥) ----
     الفصلُ {id, yearId, grade, label, code?} — و`code` رمزُ الخادم إن رُبط،
     طبقةٌ اختياريّةٌ لا شرط. والطالبُ {id, classId, no, name, account?}. */
  function newId(prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ============================================================
     🏆 سجلُّ إنجازِ المعلّم — يظهر في دفتر التحضير (أمرُ المالك ٢٠٢٦-٠٩-٠٩)
     ============================================================
     «أيُّ إنجازٍ ينجزه المعلّمُ يجب أن يكون موجودًا في دفتر التحضير» —
     ورقةٌ طُبِعت · اختبارٌ وُلِّد · مسحٌ فُرِّغ · ملاحظاتُ حصّةٍ · تقرير.
     ⚖️ **سجلٌّ عامٌّ لا يخصّ أداةً** (كمجموعاتِ الفصولِ والطلّاب): يُقيَّد
     من أيِّ أداةٍ بنداءٍ واحد، ويُقرأ في دفتر التحضير بصفٍّ وفصلٍ —
     ومَن كان له درسٌ بعينِه (`lessonId`) ظهر في بطاقةِ درسِه أيضًا. */
  var ACH_KIND = {
    print: { icon: '🖨️', name: 'طباعة' }, download: { icon: '⬇️', name: 'تنزيل' },
    mash: { icon: '🔍', name: 'مسحٌ فُرِّغ' }, hissa: { icon: '⏱️', name: 'ملاحظاتُ حصّة' },
  };
  function logAchievement(kind, label, o) {
    o = o || {};
    var rec = {
      id: newId('A'), kind: kind, label: String(label || ''),
      grade: o.grade ? +o.grade : null, sem: o.sem || null,
      lessonId: o.lessonId || null, lessonName: o.lessonName || null,
      refId: o.refId || null,
    };
    return put('achievements', rec) ? rec : null;
  }
  /* آخرُ الإنجازات لصفٍّ وفصلٍ — الأحدثُ أوّلًا؛ بلا صفٍّ = كلُّ الإنجازات */
  function achievementsFor(grade, sem, limit) {
    var list = all('achievements').filter(function (a) {
      return (!grade || +a.grade === +grade) && (!sem || a.sem === sem);
    }).sort(function (a, b) { return (b.updatedAt || '').localeCompare(a.updatedAt || ''); });
    return limit ? list.slice(0, limit) : list;
  }
  function achievementsOfLesson(grade, sem, lessonId) {
    return achievementsFor(grade, sem).filter(function (a) { return a.lessonId === lessonId; });
  }
  /* لمنع تكرار تسجيلِ الإنجازِ نفسِه (مثل «مسحٌ فُرِّغ» عند كلِّ نقرةِ خليّة) */
  function hasAchievement(kind, refId) {
    return refId != null && all('achievements').some(function (a) { return a.kind === kind && a.refId === refId; });
  }
  function classes(year) {
    var y = year || yearId();
    return all('classes').filter(function (c) { return !y || c.yearId === y; })
      .sort(function (a, b) { return (a.grade - b.grade) || String(a.label).localeCompare(String(b.label), 'ar'); });
  }
  function addClass(label, grade) {
    label = String(label || '').trim(); if (!label) return null;
    var c = { id: newId('C'), yearId: yearId(), grade: +grade || 0, label: label.slice(0, 60) };
    return put('classes', c) ? c : null;
  }
  function studentsOf(classId) {
    return all('students').filter(function (s) { return s.classId === classId; })
      .sort(function (a, b) { return (a.no - b.no) || String(a.name).localeCompare(String(b.name), 'ar'); });
  }
  /* يقبل سطرًا لكلّ طالب: «الاسم» أو «الرقم، الاسم» أو «الرقم<tab>الاسم» — والمكرَّرُ في الفصل نفسِه لا يُضاف */
  function addStudents(classId, text) {
    if (!get('classes', classId)) return [];
    var have = {}; studentsOf(classId).forEach(function (s) { have[s.name] = 1; });
    var next = studentsOf(classId).reduce(function (m, s) { return Math.max(m, s.no || 0); }, 0);
    var added = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var t = line.trim(); if (!t) return;
      var m = /^([0-9٠-٩]+)\s*[،,;\t:.\-–]?\s*(.+)$/.exec(t);
      var no = 0, name = t;
      if (m) { no = parseInt(m[1].replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10); name = m[2].trim(); }
      name = name.replace(/\s+/g, ' ').slice(0, 60);
      if (!name || have[name]) return;
      have[name] = 1;
      if (!no) no = ++next; else next = Math.max(next, no);
      var s = { id: newId('S'), classId: classId, no: no, name: name };
      if (put('students', s)) added.push(s);
    });
    return added;
  }
  function removeStudent(id) { return remove('students', id); }
  function removeClass(id) {
    studentsOf(id).forEach(function (s) { remove('students', s.id); });
    return remove('classes', id);
  }

  /* ---- التقويمُ والأدلّة (المرحلة ٧) ----
     Assessment {id, yearId, grade, sem, kind, catId, classId?, items[{qId, topic, skillId?, q, a, opts, key, difficulty}], max}
       — الورقةُ **كما أُصدرت** (لقطةٌ)، فتبديلُ البنك لاحقًا لا يغيّر ورقةً صُحِّحت.
     Grade {id: assessmentId|studentId, assessmentId, studentId, score, max, wrong[أرقامُ الأسئلة]}
     Session {id, classId, lessonId, date, quick{studentId: [وسوم]}, note}
     Evidence {id, studentId, skillId, ok, kind, refId, at} — الدليلُ الواحدُ الذي يُبنى
       عليه الإتقانُ (المرحلة ٨): من اختبارٍ صُحِّح سؤالًا سؤالًا، أو من المسح. */
  function evidenceOf(studentId, skillId) {
    return all('evidence').filter(function (e) { return e.studentId === studentId && (!skillId || e.skillId === skillId); })
      .sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
  }
  function addEvidence(list) {
    var s = load(); if (!s.evidence) s.evidence = {};
    var n = 0;
    (list || []).forEach(function (e) {
      if (!e || !e.studentId || !e.skillId) return;
      var id = e.id || newId('E');
      var kind = e.kind || 'exam';
      s.evidence[id] = { id: id, studentId: e.studentId, skillId: e.skillId, ok: !!e.ok, kind: kind, refId: e.refId || null,
                         weight: e.weight != null ? +e.weight : WEIGHT_OF(kind),
                         origin: e.origin || (kind === 'mash' ? 'moe' : 'ours'),
                         at: e.at || now(), rev: 1, createdAt: now(), updatedAt: now() };
      n++;
    });
    if (n) save(s);
    return n;
  }
  function removeEvidenceBy(refId, studentId) {
    var s = load(); if (!s.evidence) return 0;
    var n = 0;
    Object.keys(s.evidence).forEach(function (k) {
      var e = s.evidence[k];
      if (e.refId === refId && (!studentId || e.studentId === studentId)) { delete s.evidence[k]; n++; }
    });
    if (n) save(s);
    return n;
  }
  function gradesOf(assessmentId) { return all('grades').filter(function (g) { return g.assessmentId === assessmentId; }); }
  function setGrade(assessmentId, studentId, score, max, wrong) {
    var g = { id: assessmentId + '|' + studentId, assessmentId: assessmentId, studentId: studentId,
              score: +score, max: +max, wrong: (wrong || []).slice() };
    return put('grades', g) ? g : null;
  }

  /* ---- الإتقانُ والعلاج (المرحلة ٨) ----
     الإتقانُ **يُحسَب من الأدلّة ولا يُخزَّن**: فلا يتقادم رقمٌ محفوظٌ إذا
     زِيد دليل. والترجيحُ بالحداثة (نصفُ عمرٍ ٤٥ يومًا)، و**عددُ الأدلّة
     يُعرَض مع النسبة** كي لا يدّعي المؤشّرُ دقّةً لا تحملها البيانات.
     Remedy {id: studentId|skillId, studentId, skillId, at, note, done, doneAt} */
  var HALF_LIFE_DAYS = 45;
  function weightAt(at, ref) {
    var t = Date.parse(at), r = ref ? Date.parse(ref) : Date.now();
    if (!t || !r) return 1;
    var days = Math.max(0, (r - t) / 86400000);
    return Math.pow(0.5, days / HALF_LIFE_DAYS);
  }
  /* opts.since / opts.until: نافذةٌ زمنيّةٌ لمقارنة «قبل العلاج» بـ«بعده».
     ⚖️ والحدُّ يتبع «قبل»: دليلٌ سُجِّل في اللحظة نفسِها التي سُجِّل فيها
     العلاجُ هو **ما دعا إليه** لا أثرٌ له — فـ`until` شاملةٌ و`since`
     خالصةٌ لما بعدَها. (كان الحدُّ معكوسًا فوقع دليلُ الميلي ثانية
     نفسِها في «بعد»، فبدا العلاجُ ذا أثرٍ قبل أن يُنفَّذ.) */
  function masteryOf(studentId, skillId, opts) {
    opts = opts || {};
    var ev = evidenceOf(studentId, skillId).filter(function (e) {
      if (opts.since && String(e.at) <= String(opts.since)) return false;
      if (opts.until && String(e.at) > String(opts.until)) return false;
      return true;
    });
    if (!ev.length) return { n: 0, score: null, state: 'none', last: null };
    /* الوزنُ حاصلُ ضربِ الحداثةِ في ثقلِ نوعِ الدليل — فمسحٌ قديمٌ لا يغلبُ
       اختبارًا حديثًا، واختبارٌ حديثٌ لا يمحو مسحًا حديثًا. */
    var sw = 0, sok = 0;
    ev.forEach(function (e) {
      var w = weightAt(e.at, opts.until) * (e.weight != null ? +e.weight : WEIGHT_OF(e.kind));
      sw += w; if (e.ok) sok += w;
    });
    var score = sw ? sok / sw : 0;
    var D = window.FRSAN_SCHOOL_DIAGNOSTIC;
    var minN = (D && D.THRESHOLDS && D.THRESHOLDS.minEvidence) || 3;
    var state = ev.length < minN ? 'tentative' : (score >= 0.8 ? 'mastered' : (score >= 0.5 ? 'shaky' : 'weak'));
    var kinds = {}; ev.forEach(function (e) { kinds[e.kind || 'exam'] = 1; });
    return { n: ev.length, score: score, state: state, last: ev[ev.length - 1].at, kinds: Object.keys(kinds) };
  }
  function remedyId(studentId, skillId) { return studentId + '|' + skillId; }
  function remedyOf(studentId, skillId) { return get('remedies', remedyId(studentId, skillId)); }
  function setRemedy(studentId, skillId, patch) {
    var id = remedyId(studentId, skillId);
    var r = get('remedies', id) || { id: id, studentId: studentId, skillId: skillId, at: now(), note: '', done: false, doneAt: null };
    Object.keys(patch || {}).forEach(function (k) { r[k] = patch[k]; });
    if (patch && patch.done && !r.doneAt) r.doneAt = now();
    if (patch && patch.done === false) r.doneAt = null;
    return put('remedies', r) ? r : null;
  }
  function dropRemedy(studentId, skillId) { return remove('remedies', remedyId(studentId, skillId)); }
  /* أثرُ العلاج: ما قبل تاريخِه وما بعده — من الأدلّة نفسِها لا من رقمٍ ثانٍ */
  function remedyEffect(studentId, skillId) {
    var r = remedyOf(studentId, skillId); if (!r) return null;
    var pivot = r.doneAt || r.at;
    return { before: masteryOf(studentId, skillId, { until: pivot }), after: masteryOf(studentId, skillId, { since: pivot }), pivot: pivot, done: !!r.done };
  }

  /* ============================================================
     التشخيصُ والخطّة (المرحلة ١١) — `ARCHITECTURE_DIAGNOSTIC.md`
     ============================================================
     ⚖️ **مبدآن**:
     ▸ **التشخيصُ لقطةٌ كالاختبار**: بنودُه تُحفَظ كما أُصدرت، فتبديلُ
       الورقةِ الرسميّةِ سنةً قادمةً لا يغيّر تشخيصًا فُرِّغ.
     ▸ **ولا كيانَ لنتيجته**: النتيجةُ **أدلّةٌ** (`evidence`) بـ`refId`
       معرّفُ التشخيص — فلا يُنسَخ رقمٌ في مكانين، ويقرؤها مؤشّرُ الإتقان
       والتقاريرُ بما هي أدلّةٌ لا استثناء.

     Diagnostic { id, yearId, grade, classId, kind, source{type,id,year},
                  origin, skillIds[], items[{n,text,skills[]}], reof, at }
       kind: bidaya · mahara · qabl-dars · ilaji · i3ada  — **وسمٌ لا بنية**
     Plan { id, yearId, classId, skillId, mode, studentIds[], from, to,
            activities[], status, suggestedBy, at, doneAt }
       status: muqtarah → mu3tamad → munaffadh → muqas
     ============================================================ */
  var DIAG_KINDS = ['bidaya', 'mahara', 'qabl-dars', 'ilaji', 'i3ada'];
  var PLAN_STATUS = ['muqtarah', 'mu3tamad', 'munaffadh', 'muqas'];

  /* فحصُ سلامةِ التشخيصِ قبل حفظه — يردُّ {errors[], warnings[]} */
  function validateDiagnostic(d) {
    var D = window.FRSAN_SCHOOL_DIAGNOSTIC;
    var errors = [], warnings = [];
    if (!d || typeof d !== 'object') return { errors: ['لا تشخيصَ'], warnings: [] };
    if (!d.yearId) errors.push('تشخيصٌ بلا سنةٍ دراسيّة');
    if (!d.grade) errors.push('تشخيصٌ بلا صفّ');
    if (DIAG_KINDS.indexOf(d.kind) < 0) errors.push('نوعُ تشخيصٍ غيرُ معروف: ' + d.kind);
    var items = d.items || [];
    if (!items.length) errors.push('تشخيصٌ بلا بنود');
    var measured = {};
    items.forEach(function (it, i) {
      if (!it.skills || !it.skills.length) { errors.push('بندٌ بلا مهارة: ' + (it.n || i + 1)); return; }
      it.skills.forEach(function (id) {
        if (D && !D.skillById(id)) errors.push('بندٌ يحيل إلى مهارةٍ مفقودة: ' + id);
        measured[id] = (measured[id] || 0) + 1;
      });
    });
    (d.skillIds || []).forEach(function (id) {
      if (!measured[id]) errors.push('مهارةٌ بلا بندٍ يقيسها: ' + id);
    });
    Object.keys(measured).forEach(function (id) {
      if ((d.skillIds || []).indexOf(id) < 0) errors.push('بندٌ يقيس مهارةً ليست في التشخيص: ' + id);
      /* ⚠️ تحذيرٌ لا رفض: الورقةُ الرسميّةُ نفسُها تقيس بعضَ المهاراتِ ببندٍ
         واحد — فلا نُحرِّم ما تفعلُه الوزارة، بل نُصرِّح بقدرِ الدليل. */
      if (measured[id] === 1) warnings.push('مهارةٌ تُقاس ببندٍ واحد: ' + id);
    });
    return { errors: errors, warnings: warnings };
  }

  function diagnosticsOf(classId, opts) {
    opts = opts || {};
    return all('diagnostics').filter(function (d) {
      return (!classId || d.classId === classId) && (!opts.kind || d.kind === opts.kind);
    }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function saveDiagnostic(d) {
    var v = validateDiagnostic(d);
    if (v.errors.length) return { ok: false, errors: v.errors, warnings: v.warnings };
    if (!d.id) d.id = newId('D');
    if (!d.at) d.at = now();
    return put('diagnostics', d)
      ? { ok: true, id: d.id, errors: [], warnings: v.warnings }
      : { ok: false, errors: ['تعذّر الحفظُ — المخزنُ ممتلئ؟'], warnings: v.warnings };
  }
  /* تفريغُ ورقةٍ: خريطةُ {studentId: {skillId: true|false}} ← أدلّةٌ موزونة.
     و«—» (غيرُ المرصود) لا يُنتج دليلًا: السكوتُ ليس حكمًا. */
  function enterDiagnostic(diagId, marks) {
    var d = get('diagnostics', diagId); if (!d) return 0;
    var kind = d.kind === 'i3ada' ? 'reassess' : 'mash';
    removeEvidenceBy(diagId);
    var ev = [];
    Object.keys(marks || {}).forEach(function (sid) {
      var row = marks[sid] || {};
      Object.keys(row).forEach(function (skillId) {
        if (row[skillId] !== true && row[skillId] !== false) return;
        ev.push({ studentId: sid, skillId: skillId, ok: row[skillId], kind: kind,
                  refId: diagId, origin: d.origin || 'moe', at: d.at });
      });
    });
    var n = addEvidence(ev);
    var s = load(); s.diagnostics[diagId].enteredAt = now(); save(s);
    return n;
  }
  /* ما رُصد في تشخيصٍ بعينه — لإعادةِ فتحِ شاشةِ التفريغ */
  function diagnosticMarks(diagId) {
    var out = {};
    all('evidence').filter(function (e) { return e.refId === diagId; }).forEach(function (e) {
      (out[e.studentId] = out[e.studentId] || {})[e.skillId] = e.ok;
    });
    return out;
  }

  /* ---- الخطّة: المجموعةُ هي الخطّة، فلا كيانَ «مجموعة» ---- */
  function plansOf(classId, opts) {
    opts = opts || {};
    return all('plans').filter(function (p) {
      return (!classId || p.classId === classId) && (!opts.status || p.status === opts.status) &&
             (!opts.skillId || p.skillId === opts.skillId);
    }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  /* ⚖️ **حاجةُ الطالبِ إلى تدخُّلٍ ليست حكمًا بعدمِ الإتقان**:
     الحكمُ الفرديُّ يلزمه ثلاثةُ أدلّةٍ (`minEvidence`)، وتشخيصٌ واحدٌ لا
     يبلغها — فلو اشترطناها لَما اقتُرِح علاجٌ من المسحِ أبدًا، وهو نقضُ
     مقصودِه. والقاعدة:
       ▸ `qat3i`  — ثلاثةُ أدلّةٍ فأكثرُ تدلُّ على ضعفٍ أو تذبذب.
       ▸ `mabda2i` — أدلّةٌ قليلةٌ أخطأ فيها أكثرَ ممّا أصاب.
     وكلاهما يكفي **لقرارِ تدخُّلٍ**، ولا يكفي **لحكمٍ في السجلّ**: فالحالةُ
     تبقى «مبدئيّ» ويُعرَض معها عددُ الأدلّة. */
  function needsHelp(m) {
    if (!m || !m.n) return null;
    if (m.state === 'weak' || m.state === 'shaky') return 'qat3i';
    if (m.state === 'tentative' && m.score < 0.5) return 'mabda2i';
    return null;
  }
  /* اقتراحٌ محضٌ لا يُخزَّن: يُحسَب من الأدلّة كلَّ مرّة، والعتباتُ في البيانات */
  function suggestPlans(classId) {
    var D = window.FRSAN_SCHOOL_DIAGNOSTIC; if (!D) return [];
    var TH = D.THRESHOLDS || { jama3i: 0.5, saghira: 3 };
    var studs = studentsOf(classId); if (!studs.length) return [];
    var seen = {};
    studs.forEach(function (x) { evidenceOf(x.id).forEach(function (e) { seen[e.skillId] = 1; }); });
    var open = {};
    plansOf(classId).forEach(function (p) { if (p.status !== 'muqas') open[p.skillId] = p; });
    return Object.keys(seen).map(function (id) {
      var sk = D.skillById(id); if (!sk) return null;
      var basis = 'qat3i';
      var weak = studs.filter(function (x) {
        var why = needsHelp(masteryOf(x.id, id));
        if (why === 'mabda2i') basis = 'mabda2i';
        return !!why;
      });
      if (!weak.length) return null;
      var ratio = weak.length / studs.length;
      var mode = ratio >= TH.jama3i ? 'jama3i' : (weak.length >= TH.saghira ? 'saghira' : 'fardi');
      return { skillId: id, skill: sk, mode: mode, ratio: ratio, basis: basis,
               studentIds: weak.map(function (x) { return x.id; }),
               students: weak, existing: open[id] || null };
    }).filter(Boolean).sort(function (a, b) { return b.studentIds.length - a.studentIds.length; });
  }
  /* اعتمادُ الخطّة يُنشئ علاجًا لكلِّ طالبٍ فيها — فآليّةُ قبل/بعد تعمل كما هي */
  function savePlan(p) {
    if (!p || !p.skillId || !p.classId) return null;
    if (!p.id) p.id = newId('P');
    if (!p.at) p.at = now();
    if (PLAN_STATUS.indexOf(p.status) < 0) p.status = 'muqtarah';
    if (!p.yearId) p.yearId = yearId();
    if (!Array.isArray(p.activities)) p.activities = [];
    if (!put('plans', p)) return null;
    if (p.status !== 'muqtarah') {
      (p.studentIds || []).forEach(function (sid) {
        setRemedy(sid, p.skillId, { planId: p.id, note: p.note || 'من خطّةٍ معتمَدة' });
      });
    }
    return p;
  }
  function setPlanStatus(planId, status) {
    var p = get('plans', planId); if (!p || PLAN_STATUS.indexOf(status) < 0) return null;
    p.status = status;
    if (status === 'munaffadh') {
      p.doneAt = p.doneAt || now();
      (p.studentIds || []).forEach(function (sid) { setRemedy(sid, p.skillId, { planId: p.id, done: true }); });
    }
    if (status === 'mu3tamad') {
      (p.studentIds || []).forEach(function (sid) { setRemedy(sid, p.skillId, { planId: p.id }); });
    }
    return put('plans', p) ? p : null;
  }
  function dropPlan(planId) {
    var p = get('plans', planId); if (!p) return false;
    (p.studentIds || []).forEach(function (sid) {
      var r = remedyOf(sid, p.skillId);
      if (r && r.planId === planId) dropRemedy(sid, p.skillId);
    });
    return remove('plans', planId);
  }
  /* أثرُ الخطّة على مجموعتها: من تحسّن · من لم يستجب · من لم يُقَسْ بعد.
     ⛔ ولا يُحكَم بالفشلِ بلا دليلٍ بعديّ — «لم يُقَسْ» ليست «لم يستجب». */
  function planEffect(planId) {
    var p = get('plans', planId); if (!p) return null;
    var pivot = p.doneAt || p.at;
    var rows = (p.studentIds || []).map(function (sid) {
      var before = masteryOf(sid, p.skillId, { until: pivot });
      var after = masteryOf(sid, p.skillId, { since: pivot });
      var verdict = !after.n ? 'lam-yuqas'
        : (after.state === 'mastered' ? 'atqan'
          : (before.score != null && after.score > before.score + 0.1 ? 'tahassan' : 'lam-yastajib'));
      return { studentId: sid, before: before, after: after, verdict: verdict };
    });
    var tally = { atqan: 0, tahassan: 0, 'lam-yastajib': 0, 'lam-yuqas': 0 };
    rows.forEach(function (r) { tally[r.verdict]++; });
    return { plan: p, pivot: pivot, rows: rows, tally: tally };
  }

  /* ---- النسخةُ الاحتياطيّة ---- */
  function exportObject() { return { app: 'frsan-madrasa', v: VERSION, at: now(), year: yearId(), store: load() }; }
  function importObject(o) {
    if (!o || o.app !== 'frsan-madrasa' || !o.store || typeof o.store !== 'object') return false;
    var s = o.store; s.v = +s.v || VERSION;
    if (s.v > VERSION) return false;   // من نسخةٍ أحدثَ من التطبيق
    cache = null;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { warnFull(); return false; }
    load();   // يُرحِّل إن كانت النسخةُ أقدم
    listeners.forEach(function (f) { try { f(cache); } catch (e2) {} });
    return true;
  }
  function size() { var r = readRaw(KEY); return r ? r.length : 0; }

  return {
    VERSION: VERSION, KEY: KEY,
    load: load, teacher: teacher, setTeacher: setTeacher,
    acct: acct, useAccount: useAccount, clearAll: clearAll,
    nawGet: nawGet, nawSet: nawSet, nawRename: nawRename, nawKey: nawKey,
    get: get, all: all, put: put, remove: remove,
    classes: classes, addClass: addClass, removeClass: removeClass,
    studentsOf: studentsOf, addStudents: addStudents, removeStudent: removeStudent,
    evidenceOf: evidenceOf, addEvidence: addEvidence, removeEvidenceBy: removeEvidenceBy,
    gradesOf: gradesOf, setGrade: setGrade, newId: newId,
    masteryOf: masteryOf, remedyOf: remedyOf, setRemedy: setRemedy, dropRemedy: dropRemedy, remedyEffect: remedyEffect,
    DIAG_KINDS: DIAG_KINDS, PLAN_STATUS: PLAN_STATUS, weightOf: WEIGHT_OF,
    validateDiagnostic: validateDiagnostic, saveDiagnostic: saveDiagnostic, diagnosticsOf: diagnosticsOf,
    enterDiagnostic: enterDiagnostic, diagnosticMarks: diagnosticMarks,
    plansOf: plansOf, suggestPlans: suggestPlans, savePlan: savePlan, needsHelp: needsHelp,
    setPlanStatus: setPlanStatus, dropPlan: dropPlan, planEffect: planEffect,
    ACH_KIND: ACH_KIND, logAchievement: logAchievement, achievementsFor: achievementsFor,
    achievementsOfLesson: achievementsOfLesson, hasAchievement: hasAchievement,
    exportObject: exportObject, importObject: importObject, size: size,
    onChange: function (f) { listeners.push(f); },
    _reset: function () { cache = null; },
  };
})();
