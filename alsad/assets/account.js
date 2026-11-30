/* ============================================================
   الحساب — قفلُ المنصّة المدرسيّة (قرارُ المالك ٢٠٢٦-٠٩-٠٥)
   ============================================================
   «قفلٌ كاملٌ بحساب»: لا يفتح مدخلَ المدرسة ولا قلعتَها ولا اللوحَ
   إلّا من سجّل بريدَه وكلمةَ مرورٍ ودخل بهما. والخادمُ وركرُ
   `alsad/worker/` (Cloudflare Workers + KV).

   ⚠️ **وطبقةٌ لا تعمل إلّا بعنوانها**: ما لم يُضبَط
   `window.FRSAN_MADRASA_ENDPOINT` (في `alsad/data/alsad-endpoint.js`)
   فـ`enabled()` كاذبةٌ، و`gate()` تفتح الصفحةَ رأسًا كما كانت المنصّةُ
   قبل القفل. فالقفلُ يقع بنشر الوركر لا بهذا الملفّ وحدَه.

   العقدُ في الجهاز (§١٤): `frsan-account` =
     { token, email, name, role: 'student'|'teacher', grade, classes:[{code,label}], temp }
   ويُكتَب معه `frsan-knight-name` باسم الحساب، فيظهر اسمُ الطالب في
   اللوح وسجلّاته كما كان يظهر حين كان يكتبه بيده.

   واجهةُ الاستعمال:
     FrsanAccount.gate(container, onReady) — إن لزم الدخولُ رسمت شاشتَه
       في الحاوية ثمّ نادت onReady بعد نجاحه؛ وإلّا نادتها فورًا.
     FrsanAccount.api(path, {method, body}) — نداءٌ بالجلسة، يعيد Promise
       بالـJSON، ويرفض بـ{status, msg}؛ و401 تُسقِط الجلسةَ محلّيًّا.
     FrsanAccount.barHtml() + bindBar(root, onChange) — سطرُ الحساب
       (الاسم والدور والخروج وتغيير كلمة المرور).
   ============================================================ */
window.FrsanAccount = (function () {
  'use strict';

  var KEY = 'frsan-account';
  var NAME_KEY = 'frsan-knight-name';
  var BANNER_KEY = 'frsan-madrasa-banner';        // آخرُ إعلانٍ جاء من الخادم
  var BANNER_SEEN = 'frsan-madrasa-banner-seen';  // `at` آخرِ إعلانٍ أخفاه صاحبُ الجهاز
  var CS_WHY = 'frsan-class-why';                 // سببُ خروجِ شاشةِ الفصلِ — يُقرأ مرّةً عند الباب

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function AR(v) { return window.FrsanNum ? window.FrsanNum.ar(v) : String(v); }
  /* تمييزُ العدد: «طالبٌ واحد · طالبان · ٥ طلّاب · ١٥ طالبًا» —
     ⛔ ولا يُكتَب المعدودُ بيدٍ بعد الرقم، فقد كُتِب «٥ طالبًا» ههنا
     دهرًا (مراجعةُ ٢٠٢٦-٠٩-١٣) والصوابُ «٥ طلّاب». */
  function TAM(n, a, b, c) { return window.FrsanNum ? window.FrsanNum.tamyiz(n, a, b, c) : AR(n) + ' ' + a; }

  function endpoint() {
    var e = window.FRSAN_MADRASA_ENDPOINT || '';
    return e ? String(e).replace(/\/+$/, '') : '';
  }
  function enabled() { return !!endpoint(); }

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return (v && v.token) ? v : null; }
    catch (e) { return null; }
  }
  function write(acc) {
    try {
      if (acc) {
        localStorage.setItem(KEY, JSON.stringify(acc));
        if (acc.name) localStorage.setItem(NAME_KEY, acc.name);
      } else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  /* ============================================================
     🧹 تبديلُ الحسابِ على جهازٍ واحدٍ يمحو ما كان لصاحبِه (٢٠٢٦-٠٩-١٢)
     ============================================================
     بلاغُ المالك: «إذا استخدمتُ حسابَين على جهازٍ واحدٍ تتداخل
     المعلوماتُ بينهما». وكان الربطُ بالحسابِ في **السجلِّ وحدَه**
     (`FrsanStore.useAccount`) ولا يقع إلّا عند المزامنة — وفي الجهازِ
     مفاتيحُ أخرى تحمل هويّةَ صاحبِه: اسمُه الذي يُطبَع في ترويسةِ
     أوراقِه، وإعلانُ المالك، وجولاتُ طلّابٍ لم تصلْ، ومرحلتُه وصفُّه.

     ✅ **فصار المحوُ عند الدخولِ نفسِه** (`remember`) لا عند المزامنة:
     من دخل ببريدٍ غيرِ بريدِ من سبقَه مُحيَ ما يخصُّ السابقَ من الجهاز.
     ⛔ **ولا يُمسّ سجلُّ اللعبِ في الجهاز** (الفارسُ والرتبةُ والجولات) —
     فذاك هويّةُ الجهازِ لا هويّةُ الحساب (§٢-ب). */
  var SCOPED_KEYS = [
    'frsan-madrasa-store',      /* سجلُّ المعلّم — يُمحى عبر FrsanStore */
    'frsan-knight-name',        /* الاسمُ المطبوعُ في ترويسةِ الأوراق */
    'frsan-madrasa-banner',     /* إعلانُ المالكِ ومتى أُخفي */
    'frsan-madrasa-banner-seen',
    'frsan-class-queue',        /* جولاتُ طلّابٍ لم تصلِ الخادمَ بعد */
    'frsan-madrasa-path',       /* مرحلتُه وصفُّه وفصلُه */
    'frsan-madrasa-role'
  ];
  /* 🎞️ **وتعديلاتُ العرضِ ومواضعُه باسمِ الدرسِ لا باسمِ صاحبِه** (فحصُ المنشورِ ٢٠٢٦-٠٩-١٦):
     `frsan-deck-edit:<صف|فصل|درس>` كان يبقى بعد الخروج، فيبني المعلّمُ التالي عرضَ الدرسِ
     نفسِه **بتعديلاتِ سابقِه وأسئلتِه** ثمّ تُرفَع إلى حسابِه. فتُمحى بالبادئة. */
  var SCOPED_PREFIXES = ['frsan-deck-edit:', 'frsan-deck-pos:'];
  /* 🪪 **وآخرُ بريدٍ في الجهازِ يُحفَظ إذا أسقطَ الخادمُ الجلسة (٤٠١)** — فكان الداخلُ بعدها
     لا يجد «سابقًا» يقارنه به، فلا يُمحى شيءٌ ويَرِث سجلَّ من قبلَه وجولاتِه. */
  var LAST_KEY = 'frsan-account-last';
  function lastEmail() { try { return localStorage.getItem(LAST_KEY) || ''; } catch (e) { return ''; } }
  function wipeScoped() {
    try { if (window.FrsanStore && window.FrsanStore.clearAll) window.FrsanStore.clearAll(); } catch (e) {}
    SCOPED_KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i) || '';
        if (SCOPED_PREFIXES.some(function (p) { return k.indexOf(p) === 0; })) localStorage.removeItem(k);
      }
    } catch (e) {}
    try { sessionStorage.removeItem('frsan-open-lesson'); } catch (e) {}
  }
  function sameEmail(a, b) {
    return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  }
  function user() { return enabled() ? read() : null; }
  function token() { var u = read(); return u ? u.token : ''; }
  function isTeacher() { var u = user(); return !!(u && u.role === 'teacher'); }
  function isStudent() { var u = user(); return !!(u && u.role === 'student'); }

  /* ------------------------------------------------------------
     النداء
     ------------------------------------------------------------ */
  function api(path, opts) {
    opts = opts || {};
    var h = {};
    if (opts.body) h['Content-Type'] = 'application/json';
    var t = token();
    if (t) h['Authorization'] = 'Bearer ' + t;
    return fetch(endpoint() + path, {
      method: opts.method || (opts.body ? 'POST' : 'GET'),
      headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        /* ⛔ **ولا يمحو ردٌّ متأخِّرٌ جلسةً جديدة** (شكوى المالك
           ٢٠٢٦-٠٩-١٥): طلبٌ أُرسِل برمزٍ سابقٍ قد يعود بـ401 **بعد** أن
           فُتِحت جلسةُ حصّةٍ جديدة، فيمحوها وهي سليمة. فلا يُمحى إلّا
           إن كان الرمزُ الرادُّ هو رمزَ الجهازِ الآن.
           📣 ويُقيَّد سببُ الردِّ ليُقرأ في شاشةِ الدخول — فالارتدادُ
           الصامتُ يحيّر المعلّمَ أمام طلّابه. */
        if (r.status === 401 && t && !opts.keep && t === token()) {
          var was = read();
          try {
            if (was && was.kind === 'class') localStorage.setItem(CS_WHY, JSON.stringify(
              { text: (d && d.خطأ) || 'انتهت جلسةُ الحصّة', at: Date.now() }));
            if (was && was.email) localStorage.setItem(LAST_KEY, was.email);
          } catch (e) {}
          write(null);
          /* 🏫 **وجلسةُ الحصّةِ إن أنهاها الخادمُ مُحِيَ أثرُها كما لو انتهى مؤقّتُها**
             (فحصُ المنشورِ ٢٠٢٦-٠٩-١٦): شاشةُ الفصلِ جهازٌ مشترك، وكان سجلُّ المعلّمِ
             (أسماءُ طلّابِه ودرجاتُهم) يبقى فيها إذا أُنهِيَت الجلسةُ من هاتفه.
             ⚖️ ولا يُمحى في الجلسةِ الكاملة — فعملٌ لم يُرفَع لا يضيع بانتهاءِ رمز. */
          if (was && was.kind === 'class') wipeScoped();
        }
        /* `data` مع الخطأ: فردُّ 409 من `/me/store` يحمل اللقطةَ الأحدثَ
           ليأخذها المزامِن (`sync.js`) بدل أن يمحوها بالأقدم. */
        if (!r.ok) throw { status: r.status, msg: (d && d.خطأ) || ('خطأٌ ' + r.status), data: d };
        return d;
      });
    }, function () {
      /* `fetch` لا يُخفِق إلّا قبل الردّ: انقطاعُ شبكةٍ، أو عنوانٌ لا
         يُترجَم، أو منعُ CORS. وكانت الرسالةُ تُلقي اللومَ على الشبكةِ
         وحدَها فتُضلِّل — والعلّةُ التي وقعت فعلًا (٢٠٢٦-٠٩-٠٩) أنّ
         أصلَ الصفحةِ غيرُ مأذونٍ في الوركر. فتُفرَّقُ الحالان،
         ويُذكَرُ الأصلُ في الحالةِ الثانيةِ ليُضافَ. */
      var offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      throw { status: 0, msg: offline
        ? 'لا اتصالَ بالشبكة — تحقّقْ من الإنترنت ثمّ أعِدِ المحاولة'
        : 'تعذّر الوصولُ إلى خادمِ الحسابات. إن تكرّر فالأرجحُ أنّ أصلَ '
          + 'هذه الصفحةِ (' + location.origin + ') غيرُ مأذونٍ في الخادم '
          + '— أَبلِغْ به المعلّمَ المسؤول' };
    });
  }

  /* ⚠️ ما لا يُكتَب هنا لا يراه سائرُ الملفّات وإن أرسله الخادم: كان
     `owner` يسقط ههنا، فيرسله الوركرُ صادقًا وتبقى بطاقةُ «🔑 طلباتُ
     المعلّمين» خفيّةً عن المالك نفسِه (٢٠٢٦-٠٩-١٠). فمن زاد حقلًا في
     `publicUser` بالوركر فليزِدْه ههنا. */
  function remember(d) {
    var u = d.user || {};
    /* ⚖️ بريدٌ غيرُ بريدِ من في الجهاز ⇒ يُمحى ما كان له قبل أن يُكتَبَ
       الجديد — فلا يرى الداخلُ شيئًا من عملِ سابقِه ولا يُرفَع إلى حسابه. */
    var prev = read();
    if (prev && prev.email && u.email && !sameEmail(prev.email, u.email)) wipeScoped();
    else if (!prev && u.email && lastEmail() && !sameEmail(lastEmail(), u.email)) wipeScoped();
    try { localStorage.removeItem(LAST_KEY); } catch (e) {}
    /* 🏫 **وصفةُ الجلسةِ تبقى مع التجديد**: `refresh` يمرّ بههنا في كلِّ
       فتحة، فلولا حملُ `kind`/`until` لعادت جلسةُ الحصّةِ جلسةً كاملةً
       في الشاشةِ وحدَها — والخادمُ يردّها، فيقع المعلّمُ في حيرة. */
    var was = prev && prev.kind === 'class' && (!u.email || sameEmail(prev.email, u.email)) ? prev : null;
    write({ token: d.token || token(), email: u.email, name: u.name, role: u.role, grade: u.grade || 0,
            classes: u.classes || [], temp: !!d.مؤقّتة, owner: !!u.owner,
            school: u.school || '', area: u.area || '',
            kind: d['حصّة'] ? 'class' : (was ? 'class' : ''), until: d['حتى'] || (was ? was.until : 0) });
    /* الإعلانُ يجيء مع الحسابِ (لا بطلبٍ زائد) ويُحفَظ ليُعرَض في أيِّ
       صفحةٍ فتحها المعلّم، حتى إن جاءت قبل تمامِ التجديد. */
    try {
      if (d.banner && d.banner.text) localStorage.setItem(BANNER_KEY, JSON.stringify(d.banner));
      else localStorage.removeItem(BANNER_KEY);
    } catch (e) {}
    return read();
  }
  /* ---- إعلانُ المالكِ (٢٠٢٦-٠٩-١٠) ----
     يُخفيه المعلّمُ فيُكتَب `at` المخفيُّ في جهازه؛ فإن جاء إعلانٌ أحدثُ
     ظهرَ من جديد. فلا كتابةَ في الخادم عند كلِّ قراءة. */
  function banner() {
    try {
      var b = JSON.parse(localStorage.getItem(BANNER_KEY) || 'null');
      if (!b || !b.text) return null;
      return localStorage.getItem(BANNER_SEEN) === b.at ? null : b;
    } catch (e) { return null; }
  }
  function dismissBanner() {
    try { var b = JSON.parse(localStorage.getItem(BANNER_KEY) || 'null'); if (b && b.at) localStorage.setItem(BANNER_SEEN, b.at); } catch (e) {}
  }
  function login(email, password) {
    return api('/auth/login', { body: { email: email, password: password } }).then(remember);
  }
  /* المعلّمُ بلا رمزٍ لا يُفتَح له حسابٌ الآن: يردّ الخادمُ `pending`
     فلا جلسةَ تُكتَب، وتُعرَض له رسالةُ الانتظار. */
  function register(o) {
    return api('/auth/register', { body: o }).then(function (d) {
      if (d && d.pending) return { pending: true, رسالة: d.رسالة || '' };
      return remember(d);
    });
  }
  /* والخروجُ يمحو سجلَّ الجهازِ أيضًا — فالجهازُ قد يكون مشتركًا (شاشةُ
     صفٍّ أو تلفازُ بيت)، وسجلُّك محفوظٌ في حسابِك يعود إليك عند دخولك.
     ⚖️ ولا يقع هذا عند انتهاءِ الجلسةِ (٤٠١) — إنّما عند خروجٍ بأمرِك،
     فلا يضيع عملٌ لم يُرفَع بعدُ لانقطاعِ شبكة. */
  function logout() {
    var p = token() ? api('/auth/logout', { method: 'POST', body: {} }).catch(function () {}) : Promise.resolve();
    write(null);
    wipeScoped();
    return p;
  }
  /* ============================================================
     🏫 وضعُ الحصّة (أمرُ المالك ٢٠٢٦-٠٩-١٣)
     ============================================================
     «إذا أردتُ دخولَ المنصّةِ في شاشةِ الفصلِ ولا أريد الطلبةَ أن
     يطّلعوا على الباسورد» — فاختار: **الرمزُ يُولَّد على هاتفه**
     ويُكتَب على شاشةِ الفصل، والمسموحُ في تلك الجلسةِ أربعةٌ لا غير:
     العرضُ · الكتابُ · المذكّرةُ · التحدّي.

     ⚖️ **وثلاثُ طبقاتٍ لا طبقة**: رمزٌ لمرّةٍ واحدةٍ يموت بعد عشرِ
     دقائق (فلا يُخزَّن سلفًا فيُرى)، وجلسةٌ **مقيَّدةٌ في الخادمِ**
     لا في الشاشةِ وحدَها (فلا كلمةَ مرورٍ تُبدَّل ولو عبثَ بها أحد)،
     ونهايةٌ نظيفةٌ بعد ساعةٍ: خروجٌ **ومحوُ سجلِّ الجهاز** — فلا تبقى
     درجاتُ طلّابِه على حاسوبِ المدرسة. */
  function classCode() { return api('/auth/class-code', { body: {} }); }
  function classOpen(c) {
    return api('/auth/class-open', { body: { 'رمز': String(c || '').replace(/\D/g, '') } })
      .then(function (d) { var u = remember(d); markClass(d['حتى']); return u; });
  }
  function classExtend() {
    return api('/auth/class-extend', { method: 'POST', body: {} })
      .then(function (d) { markClass(d['حتى']); return d; });
  }
  function classEnd() { return api('/auth/class-end', { method: 'POST', body: {} }); }
  function markClass(until) {
    var u = read(); if (!u) return;
    u.kind = 'class'; u.until = +until || 0;
    write(u);
  }
  function isClass() { var u = read(); return !!(u && u.kind === 'class'); }
  /* ⚖️ **و«لا أعرف» ليست «انتهت»**: كانت تردُّ صفرًا إن غابَ `until`،
     فيقرؤها شريطُ الحصّةِ انتهاءً ويُخرِج المعلّمَ بعد ثانيةٍ من دخولِه.
     فصار الصفرُ = لا عدَّ، والشريطُ يصمت ولا يُخرِج. */
  function classUntil() { var u = read(); return (u && u.kind === 'class' && +u.until) || 0; }
  function classWhy() {
    try {
      var w = JSON.parse(localStorage.getItem(CS_WHY) || 'null');
      localStorage.removeItem(CS_WHY);
      return (w && w.text && (Date.now() - (+w.at || 0)) < 6 * 60 * 60 * 1000) ? w.text : '';
    } catch (e) { return ''; }
  }
  /* ⏳ **وانتهاءُ الحصّةِ يمحو الجهاز** خلافًا لانتهاءِ الجلسةِ العاديّة:
     شاشةُ الفصلِ مشتركةٌ، وسجلُّه محفوظٌ في حسابِه يعود إليه. */
  function classFinish() {
    return logout().catch(function () { return null; });
  }

  /* يُجدِّد الحسابَ من الخادم (الاسمُ والصفوف) — والفشلُ الشبكيُّ صامت */
  function refresh() {
    if (!token()) return Promise.resolve(null);
    return api('/auth/me').then(remember).catch(function () { return read(); });
  }
  function setClasses(list) {
    var u = read(); if (!u) return;
    u.classes = list || []; write(u);
  }

  /* ------------------------------------------------------------
     شاشةُ الدخول والتسجيل
     ------------------------------------------------------------ */
  var GRADES = [];
  function gradesList() {
    if (GRADES.length) return GRADES;
    var F = window.FRSAN || {};
    GRADES = (F.topics || []).filter(function (t) { return t.land === 'madrasa' && t.gradeMatch; })
      .sort(function (a, b) { return a.gradeMatch - b.gradeMatch; })
      .map(function (t) { return { n: t.gradeMatch, name: t.name }; });
    if (!GRADES.length) for (var i = 1; i <= 12; i++) GRADES.push({ n: i, name: 'الصف ' + AR(i) });
    return GRADES;
  }

  /* المناطقُ التعليميّةُ الستُّ في دولة الكويت — تُختار ولا تُكتَب
     (أمرُ المالك ٢٠٢٦-٠٩-١٢: «حتّى منطقتَه التعليميّةَ يختارها لا حاجةَ
     لكتابتها»). و«أخرى» تبقى لمن كانت إدارتُه خارجَها، فلا يُحبَس أحد. */
  /* ⚖️ بالاسمِ الرسميِّ كاملًا كما تُكتَب في المخاطبات (أمرُ المالك
     ٢٠٢٦-٠٩-١٢): «منطقة العاصمة التعليمية» لا «العاصمة» — فما يُطبَع في
     ترويسةِ الدفترِ يُقرأ عند الموجّهِ كما يكتبه أهلُ الميدان. */
  var AREAS = [
    'منطقة العاصمة التعليمية', 'منطقة حولي التعليمية', 'منطقة الفروانية التعليمية',
    'منطقة الأحمدي التعليمية', 'منطقة الجهراء التعليمية', 'منطقة مبارك الكبير التعليمية'
  ];
  /* ومن سجَّل قبل اليومِ بالاسمِ المجرَّد («حولي») يُرقّى إلى الرسميِّ
     تلقائيًّا عند فتحِ الإعدادات — فلا يقع في «أخرى…» بلا سبب. */
  function areaFull(cur) {
    cur = String(cur || '').trim();
    if (!cur || AREAS.indexOf(cur) >= 0) return cur;
    var hit = AREAS.filter(function (a) { return a === 'منطقة ' + cur + ' التعليمية'; })[0];
    return hit || cur;
  }
  function areaSelHtml(id, cur) {
    cur = areaFull(cur);
    var known = AREAS.indexOf(cur) >= 0;
    return '<label class="acc-f"><span>المنطقة التعليمية</span>' +
      '<select id="' + id + '">' +
        '<option value=""' + (!cur ? ' selected' : '') + '>— اخترْ منطقتَك —</option>' +
        AREAS.map(function (a) { return '<option value="' + esc(a) + '"' + (cur === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') +
        '<option value="__other"' + (cur && !known ? ' selected' : '') + '>أخرى…</option>' +
      '</select>' +
      '<input id="' + id + '-other" type="text" maxlength="120" placeholder="اكتبِ اسمَ إدارتك" value="' +
        (cur && !known ? esc(cur) : '') + '"' + (cur && !known ? '' : ' hidden') + '>' +
    '</label>';
  }
  function areaValue(root, id) {
    var sel = root.querySelector('#' + id);
    if (!sel) return '';
    if (sel.value === '__other') {
      var o = root.querySelector('#' + id + '-other');
      return o ? o.value.trim() : '';
    }
    return sel.value;
  }
  function bindAreaSel(root, id) {
    var sel = root.querySelector('#' + id), other = root.querySelector('#' + id + '-other');
    if (!sel || !other) return;
    sel.addEventListener('change', function () { other.hidden = sel.value !== '__other'; if (!other.hidden) other.focus(); });
  }

  function field(id, label, type, extra) {
    return '<label class="acc-f"><span>' + label + '</span><input id="' + id + '" type="' + type + '" ' + (extra || '') + '></label>';
  }

  /* ------------------------------------------------------------
     🎓 مرحلتُك وصفُّك وفصلُك — انتقلت إلى هنا (أمرُ المالك ٢٠٢٦-٠٩-١٢):
     كانت شاشةً مستقلّةً بين العجلة واللوح، فصار اللوحُ الصفحةَ الأولى
     بعد القصّة، وما كان خطوةً قبله يُبدَّل الآن من إعداداتِ الحساب —
     من `alsad/assets/alsad-shell.js` بحروفها (`.mp-pick`/`.mp-grid`
     في `alsad-wheel.css` مشتركةٌ بين الملفّين).
     ------------------------------------------------------------ */
  function pathGradesLabel(st) {
    var nums = window.FRSAN_SCHOOL_REGISTRY.gradesOfStage(st.id);
    return 'الصفوف ' + AR(nums[0]) + '–' + AR(nums[nums.length - 1]);
  }
  function optHtml(v, label, on) {
    return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(label) + '</option>';
  }
  function selField(id, label, inner, hint) {
    return '<label class="acc-f"><span>' + label + (hint ? ' <small>' + hint + '</small>' : '') + '</span>' +
      '<select id="' + id + '">' + inner + '</select></label>';
  }
  /* ⚖️ **نسقٌ واحد: الاختيارُ من قائمة** (أمرُ المالك ٢٠٢٦-٠٩-١٢:
     «رتّبْ إعداداتِ الحساب على نسقٍ واحدٍ نسقِ الاختيار من القوائم
     المنسدلة») — فما كان شبكةَ أزرارٍ صار قوائمَ، وما كان يُكتَب
     (المنطقةُ التعليميّة) صار يُختار. */
  function pathStagesSel(cur) {
    var R = window.FRSAN_SCHOOL_REGISTRY;
    var inner = optHtml('', '— اخترْ مرحلتَك —', !cur.stageId) +
      ((R && R.STAGES) || []).map(function (st) {
        return optHtml(st.id, st.icon + ' ' + st.name + (st.hasContent ? ' (' + pathGradesLabel(st) + ')' : ' — 🚧 قريبًا'), cur.stageId === st.id);
      }).join('');
    return selField('acc-stage', 'مرحلتُك', inner);
  }
  function pathGradesSel(stageId, cur) {
    var R = window.FRSAN_SCHOOL_REGISTRY;
    var st = (R.STAGES || []).filter(function (x) { return x.id === stageId; })[0];
    if (!st) return '';
    var nums = R.gradesOfStage(stageId);
    var topics = ((window.FRSAN || {}).topics || []).filter(function (t) {
      return t.land === 'madrasa' && nums.indexOf(t.gradeMatch) >= 0;
    }).sort(function (a, b) { return a.gradeMatch - b.gradeMatch; });
    var inner = optHtml('', '— اخترْ صفَّك —', !cur.grade) +
      topics.map(function (t) { return optHtml(String(t.gradeMatch), t.name, cur.grade === t.gradeMatch); }).join('');
    return selField('acc-grade-p', 'صفُّك', inner);
  }
  function pathSemsSel(cur) {
    var C = window.FRSAN_CURRICULUM;
    var sems = (C && C.SEMESTERS) || [];
    if (!sems.length) return '';
    var inner = optHtml('', '— اخترِ الفصل —', !cur.sem) +
      sems.map(function (sm) { return optHtml(sm.id, sm.name, cur.sem === sm.id); }).join('');
    return selField('acc-sem', 'فصلُك الدراسيّ', inner);
  }
  /* 🚪 طريقةُ الدخول — كانت «العجلةَ» شاشةً مستقلّةً فحُذفت (أمرُ المالك
     ٢٠٢٦-٠٩-١٢: «العجلةَ احذفْها واجعلْ نمطَ اختيارِ طريقةِ دخولِ
     المنصّة داخلَ إعداداتِ الحساب»). والأرباعُ هي هي من `FrsanPath.MODES`
     — دورٌ × وضعُ لعب، لا حالةَ جديدةً تُخزَّن. */
  function modeSel() {
    var P = window.FrsanPath;
    if (!P) return '';
    var list = P.modes(), cur = P.mode();
    if (list.length < 2) return '';
    var inner = list.map(function (m) { return optHtml(m.id, m.icon + ' ' + m.name + ' — ' + m.desc, m.id === cur.id); }).join('');
    return selField('acc-mode', 'طريقةُ دخولك', inner);
  }
  /* 📒 **أصلُ مذكّرةِ الطالب — تفضيلُ حسابٍ كالصفِّ والفصل**
     (أمرُ المالك ٢٠٢٦-٠٩-١٢: «اختيارُ مذكّرةِ المطوّر / مذكّرةِ القسم
      اجعلْه داخلَ إعداداتِ الحساب، واجعلِ الافتراضيَّ مذكّرةَ القسم»).
     ⚖️ وهو للمعلّمِ وحدَه: الطالبُ لا يختار مذكّرةً، إنّما يقرأ ما
        اختاره معلّمُه. */
  /* 🔒 **ودفترُ المطوّرِ لحسابِ المديرِ وحدَه** (أمرُ المالك ٢٠٢٦-٠٩-١٧) — يُوسَم
     `owner` ويُسقَط من قائمةِ غيرِه، وإلّا اختارَه من إعداداتِ حسابِه فعادَ
     الاسمُ يظهر له في التحضيرِ والعرضِ من بابٍ آخر. */
  var NB_CHOICES = [
    { id: 'adopted', name: '🏛️ الدفتر', desc: 'المعتمَدُ في القسم — عليه العرضُ والتحضير' },
    { id: 'ours',    owner: true, name: '📒 دفترُ المطوّر', desc: 'مبنيٌّ على خطّةِ المنهجِ وبنوكِ الوزارة' },
    { id: 'book',    name: '📘 الكتابُ المقرَّر', desc: 'الكتابُ هو الدفتر' }
  ];
  function isOwnerUser() { var u = user(); return !!(u && u.owner); }
  function nbSel() {
    var P = window.FrsanPath;
    if (!P || !P.nb || !isTeacher()) return '';
    var cur = P.nb();
    var inner = NB_CHOICES.filter(function (c) { return !c.owner || isOwnerUser(); }).map(function (c) {
      return optHtml(c.id, c.name + ' — ' + c.desc, c.id === cur);
    }).join('');
    return selField('acc-nb', 'دفترُ طلّابك', inner, '(عليه يُبنى العرضُ والتحضير)');
  }
  /* ============================================================
     📒 **ومذكّرةُ الطالبِ كلُّها ههنا** (أمرُ المالك ٢٠٢٦-٠٩-١٣)
     ============================================================
     «مذكّرةُ الطالبِ قلنا تنتقل بالكامل إلى الإعدادات» — فكان الاختيارُ
     وحدَه ههنا وبقيَت بطاقتُها في رأسِ دفترِ التحضيرِ تخبِر وتأخذ
     اسمَها ومُعِدَّها ورابطَها. فانتقلَ الباقي، وخلا رأسُ الدفترِ لعمله.
     ⚖️ **والبياناتُ من ركنِ المعلّمِ لا من ههنا** (`FrsanMu3allim.nbMeta`)
     — فالإعداداتُ لا تعرف سجلَّ المذكّراتِ ولا تُنشئه. */
  function txtField(id, label, val, ph) {
    return '<label class="acc-f"><span>' + label + '</span>' +
      '<input id="' + id + '" type="text" maxlength="300" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"></label>';
  }
  function nbFields() {
    var MU = window.FrsanMu3allim;
    if (!MU || !MU.nbMeta || !isTeacher()) return '';
    var m = MU.nbMeta();
    if (!m) return '';
    /* 📘 **والكتابُ أصلٌ حقيقيٌّ لا سطرَ عزوٍ** (٢٠٢٦-٠٩-١٤): أسئلةُ
       العرضِ والتحضيرِ تصير تدريباتِ الكتابِ المقروءةَ من صفحاتِه — فيُقال
       كم درسًا منها مقروءٌ قبل أن يختار. */
    if (m.origin === 'book') return '<div class="acc-pend">📘 الكتابُ المقرَّرُ هو الدفتر — ' +
      'فأسئلةُ العرضِ والتحضيرِ <b>تدريباتُه</b> بنصِّها وصفحتِها، والحلُّ من دارِ الصاد لا من الكتاب.' +
      (m.bookItems
        ? '<br>📚 المقروءُ لهذا الفصل: <b>' + AR(m.bookItems) + '</b> تدريبًا في <b>' + AR(m.bookLessons) + '</b> من ' + AR(m.plan) + ' درسًا.' +
          '<br>✍️ وما لا تدريبَ له تُؤخَذ أسئلتُه من بنكِ الوزارة — ويُبدَّل أصلُ الدرسِ وحدَه من محرِّرِ أسئلتِه.'
        : '<br>⚠️ ولم تُقرَأْ تدريباتُ هذا الفصلِ بعد — فالأسئلةُ من بنكِ الوزارة.') +
      (m.ownOr ? '<br>🔀 ولك <b>' + AR(m.ownOr) + '</b> درسًا بأصلٍ خاصٍّ يخالف هذا الاختيار.' : '') +
      '</div>';
    if (m.origin === 'ours') return '<div class="acc-pend">📒 دفترُ المطوّرِ مبنيٌّ في المنصّة — أسئلتُها من أوراقِ التوجيهِ وبنوكِ الوزارة، ومع كلِّ سؤالٍ موضعُه.' +
      (m.ownOr ? '<br>🔀 ولك <b>' + AR(m.ownOr) + '</b> درسًا بأصلٍ خاصٍّ يخالف هذا الاختيار.' : '') + '</div>';
    return (m.saved
        ? '<div class="acc-pend">🏛️ الدفترُ محفوظٌ عندنا — ' + AR(m.count) + ' درسًا بمواضعها وأسئلتها، ' +
          'مقروءةً من صفحاتِ ملفّها. فلا يُطلَب منك نقلٌ، وعليها يُبنى العرضُ والدفتر.' +
          (m.plan ? '<br>⚠️ وهي لا تغطّي كلَّ دروسِ الخطّة (' + AR(m.count) + ' من ' + AR(m.plan) + ') — ' +
                    'وما لا موضعَ له فيها يظهر في بابِ «📋 من الخطّة» في ذيلِ الدفتر.' : '') +
          '<br>✍️ وما أخطأت فيه قراءتُنا تصحّحه في محرِّر تحضيرِ درسِه.' +
          (m.ownOr ? '<br>🔀 ولك <b>' + AR(m.ownOr) + '</b> درسًا بأصلٍ خاصٍّ يخالف هذا الاختيار.' : '') + '</div>'
        : '<div class="acc-pend">🏛️ لا دفترَ محفوظًا لهذا الصفّ — أدخلْ موضعَ كلِّ درسٍ وأسئلتَه من محرِّر تحضيرِه.</div>') +
      txtField('acc-nb-title', 'اسمُ الدفتر', m.title, 'الدفتر — ' + m.gradeName) +
      txtField('acc-nb-by', 'مُعِدُّها', m.by, 'أ. فلان') +
      txtField('acc-nb-url', 'رابطُها', m.url, 'رابطٌ إن وُجِد');
  }

  /* ============================================================
     🗂️ **وفصولُك تُبرمَج ههنا** (أمرُ المالك ٢٠٢٦-٠٩-١٣)
     ============================================================
     «افتحْ فصلًا يجب أن يكون داخلَ الإعدادات، المعلّمُ يبرمج فصولَه
     هناك، فلا داعيَ لوجوده هنا [في صفّي]».
     ⚖️ وحذفُ الفصلِ يبقى في «👥 صفّي» مع قائمتِه — فالحذفُ يُرى مع ما
     يُحذَف ومعه عددُ طلّابه. */
  function classFields() {
    var MU = window.FrsanMu3allim;
    if (!MU || !MU.classList || !isTeacher()) return '';
    var d = MU.classList();
    if (!d) return '';
    /* ⚖️ **والفصلُ يأخذ صفَّ مسارِك** (أمرُ المالك ٢٠٢٦-٠٩-١٤: «عند
       اختيارِ الفصلِ لا أحتاج اختيارَ الصفِّ بعد اختيارِ مرحلتي، فقط
       أحتاج كتابةَ اسمِ الفصل») — فالصفُّ يُختار مرّةً في «🎓 مرحلتُك
       وصفُّك»، ولا يُسأل عنه مرّتين. ومن أراد فصلًا لصفٍّ آخرَ بدَّل
       صفَّه أعلاه ثمّ فتحَه. */
    var P0 = window.FrsanPath, gNow = (P0 && P0.path().grade) || 0;
    var gName = (d.grades.filter(function (x) { return x.n === gNow; })[0] || {}).name || '';
    return '<div class="acc-sec" style="margin-top:1rem">🗂️ فصولُك</div>' +
      (gNow
        ? '<label class="acc-f"><span>اسمُ الفصل <small>(في ' + esc(gName) + ')</small></span>' +
            '<input id="acc-cl-label" type="text" maxlength="60" placeholder="مثال: ١٢/ع٤"></label>'
        : '<div class="acc-note">اخترْ صفَّك أعلاه أوّلًا، ثمّ افتحْ فصولَه.</div>') +
      '<div class="row" style="margin:.2rem 0 .6rem">' +
        '<button type="button" id="acc-cl-make" class="frsan-btn frsan-btn-gold frsan-btn-sm">➕ افتحِ الفصل</button>' +
        '<span id="acc-cl-msg" class="acc-msg" style="min-height:0" aria-live="polite"></span></div>' +
      (d.list.length
        ? '<div class="acc-pend">' + d.list.map(function (c) {
            return '🗂️ <b>' + esc(c.label) + '</b> — ' + esc(c.gradeName) +
              ' — ' + TAM(c.n, 'طالب', 'طلّاب', 'طالبًا') + (c.code ? ' — الرمز: ' + esc(c.code) : '');
          }).join('<br>') + '</div>'
        : '<div class="acc-note">لا فصلَ بعد — افتحْ فصولَك ثمّ أضفْ طلّابَهم من «👥 صفّي».</div>');
  }

  function pathPickHtml() {
    var P = window.FrsanPath;
    if (!P || !window.FRSAN_SCHOOL_REGISTRY) return '';
    var cur = P.path();
    /* المرحلةُ تُشتقُّ من الصفِّ المحفوظ إن لم تُختَرْ صراحةً */
    if (!cur.stageId && cur.grade) {
      var st0 = window.FRSAN_SCHOOL_REGISTRY.stageOf(cur.grade);
      if (st0) { P.setPath({ stageId: st0.id }); cur = P.path(); }
    }
    /* ⚖️ والعنوانُ في `sec()` الحاضنةِ وحدَها — كان ههنا أيضًا فظهر مرّتَين */
    return modeSel() +
      pathStagesSel(cur) +
      (cur.stageId ? pathGradesSel(cur.stageId, cur) : '') +
      (cur.grade ? pathSemsSel(cur) : '') +
      nbSel() +
      nbFields() +
      classFields();
      /* 🎬 **والقصّةُ في ذيلِ الإعداداتِ مع زرِّ الحفظ** (أمرُ المالك
         ٢٠٢٦-٠٩-١٤) — فما يُفعَل مرّةً في العمرِ لا يتصدَّر الشاشة. */
  }
  function bindPathPick(mount, rerender) {
    var P = window.FrsanPath; if (!P) return;
    var md = mount.querySelector('#acc-mode');
    if (md) md.addEventListener('change', function () { P.setMode(md.value); rerender(); });
    var st = mount.querySelector('#acc-stage');
    if (st) st.addEventListener('change', function () {
      var id = st.value, same = P.path().stageId === id;
      P.setPath({ stageId: id, grade: same ? P.path().grade : 0, sem: same ? P.path().sem : '' });
      rerender();
    });
    var gr = mount.querySelector('#acc-grade-p');
    if (gr) gr.addEventListener('change', function () { P.setPath({ grade: +gr.value || 0 }); rerender(); });
    var sm = mount.querySelector('#acc-sem');
    if (sm) sm.addEventListener('change', function () { P.setPath({ sem: sm.value }); rerender(); });
    var nb = mount.querySelector('#acc-nb');
    if (nb) nb.addEventListener('change', function () { P.setNb(nb.value); rerender(); });
    /* 📒 اسمُ المذكّرةِ ومُعِدُّها ورابطُها — تُكتَب في سجلِّ المذكّراتِ عبرَ ركنِ المعلّم */
    [['#acc-nb-title', 'title'], ['#acc-nb-by', 'by'], ['#acc-nb-url', 'url']].forEach(function (pair) {
      var el = mount.querySelector(pair[0]);
      if (el) el.addEventListener('change', function () {
        var MU = window.FrsanMu3allim;
        if (!MU || !MU.nbMetaSet) return;
        var o = {}; o[pair[1]] = el.value.trim(); MU.nbMetaSet(o);
      });
    });
    /* 🗂️ فتحُ الفصل — ثمّ يُعاد رسمُ الإعداداتِ فتظهر قائمتُه */
    var mk = mount.querySelector('#acc-cl-make');
    if (mk) mk.addEventListener('click', function () {
      var MU = window.FrsanMu3allim, lb = mount.querySelector('#acc-cl-label'),
          ms = mount.querySelector('#acc-cl-msg'),
          P2 = window.FrsanPath, g2 = (P2 && P2.path().grade) || 0;
      if (!MU || !MU.classAdd || !lb) return;
      var v = (lb.value || '').trim();
      if (!v) { if (ms) { ms.style.color = 'var(--warn)'; ms.textContent = 'اكتبْ اسمَ الفصل أوّلًا.'; } return; }
      if (!g2) { if (ms) { ms.style.color = 'var(--warn)'; ms.textContent = 'اخترْ صفَّك أعلاه أوّلًا.'; } return; }
      var c = MU.classAdd(v, g2);
      if (ms) { ms.style.color = c ? 'var(--ok)' : 'var(--warn)'; ms.textContent = c ? '✅ فُتِح — أضفْ طلّابَه من «👥 صفّي».' : 'تعذّر الفتح.'; }
      if (c) rerender();
    });
  }

  function screenHtml(tab) {
    var isNew = tab === 'new';
    return (
      '<div class="acc-wrap frsan-fade-in">' +
        '<div class="acc-card frsan-card">' +
          '<div class="acc-ic" aria-hidden="true">🔐</div>' +
          '<h2 class="acc-h">' + (isNew ? 'حسابٌ جديد' : 'الدخولُ إلى المنصّة المدرسيّة') + '</h2>' +
          '<div class="acc-tabs" role="tablist">' +
            /* ⚖️ والعنوانُ يقول إنّه اختيارٌ لا أمرُ دخول — فلا يُظنَّ زرًّا */
            '<button type="button" role="tab" data-tab="in" class="acc-tab' + (isNew ? '' : ' on') + '" aria-selected="' + (!isNew) + '"' + (isNew ? '' : ' aria-disabled="true"') + '>لي حسابٌ</button>' +
            '<button type="button" role="tab" data-tab="new" class="acc-tab' + (isNew ? ' on' : '') + '" aria-selected="' + isNew + '"' + (isNew ? ' aria-disabled="true"' : '') + '>حسابٌ جديد</button>' +
          '</div>' +
          '<form id="acc-form" autocomplete="on">' +
            field('acc-email', 'البريد الإلكتروني', 'email', 'required autocomplete="username" inputmode="email" dir="ltr"') +
            field('acc-pass', 'كلمة المرور', 'password', 'required minlength="6" autocomplete="' + (isNew ? 'new-password' : 'current-password') + '" dir="ltr"') +
            (isNew ?
              field('acc-name', 'اسمك (كما يراه معلّمُك)', 'text', 'required maxlength="40" autocomplete="name"') +
              '<div class="acc-roles" role="radiogroup" aria-label="الدور">' +
                '<label class="acc-role on"><input type="radio" name="acc-role" value="student" checked> 🎒 طالب</label>' +
                '<label class="acc-role"><input type="radio" name="acc-role" value="teacher"> 👨‍🏫 معلّم</label>' +
              '</div>' +
              '<label class="acc-f" id="acc-grade-f"><span>صفّك</span><select id="acc-grade">' +
                gradesList().map(function (g) { return '<option value="' + g.n + '">' + esc(g.name) + '</option>'; }).join('') +
              '</select></label>' +
              /* مدرسةُ المعلّمِ ومنطقتُه تُطلبانِ مرّةً ههنا فتملآنِ ترويسةَ
                 أوراقِه بعدُ — «حتى لا يحتاج إلى تسجيلها في أثناء عمله كلَّ
                 مرّة» (أمرُ المالك ٢٠٢٦-٠٩-١٠). ويبدّلهما من إعداداتِ حسابه. */
              '<div id="acc-teach-f" hidden>' +
                field('acc-school', 'مدرستك', 'text', 'maxlength="120" autocomplete="organization"') +
                areaSelHtml('acc-area', '') +
              '</div>' +
              '<div class="acc-f" id="acc-code-f" hidden><div class="acc-pend">📨 يصلُ طلبُك إلى مديرِ المنصّة، ويُفعَّل حسابُك بعد موافقتِه.</div>' +
                '<span>رمزُ المعلّمين <small>(اختياريٌّ — إن أعطاك المديرُ رمزًا فُعِّل حسابُك فورًا)</small></span>' +
                '<input id="acc-code" type="text" dir="ltr" autocomplete="off"></div>'
            : '') +
            '<div id="acc-msg" class="acc-msg" role="alert" aria-live="polite"></div>' +
            '<button type="submit" id="acc-go" class="frsan-btn frsan-btn-gold" style="width:100%">' + (isNew ? '✨ أنشئِ الحساب' : '➜ ادخلْ') + '</button>' +
          '</form>' +
          (isNew
            ? '<p class="acc-note">لا يُخزَّن عنك غيرُ بريدك واسمك وصفّك ونتائجِ جولاتك، ولا يراها إلّا معلّمُ صفّك.</p>'
            /* «نسيتُ كلمتي» صار بابًا في المنصّة (٢٠٢٦-٠٩-١٠): كان يُقال
               للمعلّمِ خارجَها فيُنسى، فصار طلبًا يراه المالكُ في لوحته. */
            : '<p class="acc-note">نسيتَ كلمةَ المرور؟ <button type="button" id="acc-forgot" class="acc-link">أرسِلْ طلبًا لمديرِ المنصّة</button> — يعطيك كلمةً مؤقّتةً تُبدِّلها عند دخولك.</p>' +
              '<div id="acc-forgot-msg" class="acc-msg" aria-live="polite"></div>') +
          classDoorHtml() +
        '</div>' +
      '</div>'
    );
  }

  /* ============================================================
     🏫 بابُ شاشةِ الفصلِ — **في كلا التبويبَين لا في «لي حسابٌ» وحدَه**
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٥: «يجب أن تضع في صفحةِ الدخولِ رمزَ الحصّةِ
     **دائمًا** حتى لا أضطرَّ لتحديثِ الصفحة».

     ⚖️ **والعلّةُ**: كان البابُ في شقِّ `isNew` الآخرِ وحدَه، فمن وقف
     على «حسابٌ جديد» لم يرَه — ولا سبيلَ إليه إلّا بإعادةِ تحميلِ
     الصفحةِ أو نقرِ التبويب. **فخرج من الشرطِ كلِّه** فصار في الشاشةِ
     على كلِّ حالٍ: رقمٌ يُملى، لا كلمةَ مرورٍ تُكتَب أمام الطلّاب.
     (وربطُه في `bindScreen` مشروطٌ بوجودِ خانتِه أصلًا، فلا يتغيّر.) */
  /* 📣 **والخروجُ يقول سببَه**: يُقرأ مرّةً واحدةً ثمّ يُمحى، فلا يبقى
     معلّقًا على الباب بعد أن عُلِم. */
  function classDoorHtml() {
    var why = classWhy();
    return '<div id="acc-cs-door" style="margin-top:.9rem;border-top:1px dashed var(--line);padding-top:.7rem">' +
        '<div class="acc-sec">🏫 شاشةُ الفصل</div>' +
        (why ? '<div class="acc-msg" id="acc-cs-why" style="color:var(--warn)">⚠️ ' + esc(why) + '</div>' : '') +
        '<label class="acc-f"><span>رمزُ الحصّة <small>(ستُّ خاناتٍ من هاتفِ المعلّم)</small></span>' +
          '<input id="acc-cs-in" type="text" inputmode="numeric" maxlength="6" dir="ltr" autocomplete="off" placeholder="______"></label>' +
        '<button type="button" id="acc-cs-open" class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="width:100%">➜ ادخلْ للحصّة</button>' +
        '<div id="acc-cs-msg" class="acc-msg" aria-live="polite"></div>' +
      '</div>';
  }

  var CSS =
    '.acc-wrap{display:flex;justify-content:center;padding:1rem 0 2rem}' +
    '.acc-card{width:100%;box-sizing:border-box;max-width:420px;padding:1.4rem 1.3rem 1.1rem;border:1px solid var(--line);text-align:center}' +
    '.acc-ic{font-size:2.4rem;line-height:1}' +
    '.acc-h{font-weight:700;font-size:1.25rem;margin:.4rem 0 .8rem;color:var(--ink)}' +
    '.acc-tabs{display:flex;gap:.3rem;background:var(--vellum-deep);border-radius:999px;padding:.2rem;margin-bottom:1rem}' +
    '.acc-tab{flex:1;border:none;background:transparent;font-family:inherit;font-weight:700;font-size:var(--fs-ui);min-height:40px;padding:.45rem;border-radius:999px;cursor:pointer;color:var(--ink-faint)}' +
    '.acc-tab.on{background:var(--vellum-card);color:var(--ink);box-shadow:var(--shadow-soft)}' +
    '.acc-f{display:block;text-align:right;margin-bottom:.7rem}.acc-f[hidden]{display:none}' +
    '.acc-f>span{display:block;font-weight:500;font-size:var(--fs-caption);color:var(--ink-soft);margin-bottom:.2rem}' +
    '.acc-f small{font-weight:700;color:var(--ink-faint)}' +
    '.acc-f input,.acc-f select{width:100%;box-sizing:border-box;font-family:inherit;font-weight:500;font-size:var(--fs-ui);padding:.5rem .7rem;border:1px solid var(--c-border-strong,var(--line));border-radius:var(--r-sm,.6rem);background:var(--vellum-card);color:var(--ink)}' +
    '.acc-f input:focus,.acc-f select:focus{outline:none;border-color:var(--gold)}' +
    '.acc-roles{display:flex;gap:.5rem;margin-bottom:.7rem}' +
    '.acc-role{flex:1;border:1px solid var(--c-border-strong,var(--line));border-radius:.6rem;padding:.45rem;font-weight:700;font-size:var(--fs-ui);cursor:pointer;background:var(--vellum-card)}' +
    '.acc-role.on{border-color:var(--gold);background:var(--gold-tint)}' +
    '.acc-role input{position:absolute;opacity:0;width:0;height:0}' +
    '.acc-pend{border-right:4px solid var(--gold);background:var(--gold-tint);padding:.45rem .6rem;border-radius:.5rem;font-size:var(--fs-caption);line-height:1.7;font-weight:500;color:var(--ink-soft);margin-bottom:.5rem}' +
    '.acc-msg{min-height:1.3rem;font-weight:500;font-size:var(--fs-small);color:var(--warn);margin:.2rem 0 .6rem}' +
    '.acc-note{color:var(--ink-faint);font-size:var(--fs-caption);line-height:1.8;margin:.8rem 0 0}' +
    '.acc-sec{font-weight:700;font-size:var(--fs-h3);color:var(--gold-deep);margin-bottom:.5rem}' +
    '.acc-link{border:none;background:none;padding:0;font-family:inherit;font-size:inherit;font-weight:700;color:var(--gold-deep);text-decoration:underline;cursor:pointer}' +
    '.acc-link[disabled]{opacity:.5;cursor:default}' +
    /* 🏫 رمزُ الحصّة: كبيرٌ يُقرأ من آخرِ الفصلِ ويُملى صوتًا */
    '.acc-code{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:800;font-size:2.1rem;letter-spacing:.28em;' +
      'text-align:center;direction:ltr;background:var(--gold-tint);border:2px dashed var(--gold);border-radius:.7rem;padding:.5rem;margin:.5rem 0}' +
    '.acc-cs-bar{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center;background:var(--gold-tint);' +
      'border:1px solid var(--c-brand,var(--gold));border-radius:var(--r-sm,.7rem);padding:.4rem .7rem;margin:0 auto .8rem;max-width:560px;font-weight:700;font-size:var(--fs-caption)}' +
    '.acc-cs-bar.warn{background:var(--c-danger-soft,#fdecea);border-color:var(--warn)}' +
    '.acc-bar{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center;font-size:var(--fs-caption);font-weight:500;color:var(--ink-soft);margin:0 auto 1rem;max-width:560px}' +
    '.acc-bar .who{color:var(--ink)}.acc-bar .role{color:var(--gold-deep)}' +
    '.acc-acts{display:inline-flex;gap:.35rem;flex:none}' +
    '.acc-sets{display:grid;gap:.75rem;max-width:560px;margin:0 auto}' +
    '.acc-set{text-align:right;padding:1rem;max-width:none;margin:0}' +
    '.acc-set .acc-note{margin:.2rem 0 .6rem}' +
    '.acc-save-row{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}.acc-save-row .frsan-btn{order:-1}' +
    '.acc-save-row .acc-msg{margin:0;flex:1}' +
    /* 🔀 **سويتشُ النمطِ — خانتانِ لا أكثر** (أمرُ المالك ٢٠٢٦-٠٩-١٥):
       «بجنبِ زرِّ إعداداتِ حسابي… سويتشٌ سريعٌ يحوّل بين نمطِ معلّمٍ
       لوحدَه ومعلّمٍ في الفصل، فقط هذان الخياران». فهو شريطٌ مقسومٌ
       يُرى النمطُ الجاري فيه بلمحة، لا قائمةُ اختيار. */
    '.acc-md{display:inline-flex;border:1px solid var(--c-brand,var(--gold));border-radius:999px;overflow:hidden;background:var(--vellum, #fff)}' +
    '.acc-md-b{border:none;background:transparent;font-family:inherit;font-size:var(--fs-caption);font-weight:700;color:var(--ink-soft);' +
      'padding:.28rem .7rem;cursor:pointer;line-height:1.6;white-space:nowrap}' +
    '.acc-md-b + .acc-md-b{border-inline-start:1px solid var(--c-brand,var(--gold))}' +
    '.acc-md-b[aria-pressed="true"]{background:var(--c-brand,var(--gold));color:#fff}' +
    '.acc-md-b:focus-visible{outline:2px solid var(--royal, #1f3a6e);outline-offset:-2px}' +
    '.acc-warn{border-right:4px solid var(--gold);background:var(--gold-tint);padding:.5rem .7rem;border-radius:.5rem;font-size:var(--fs-caption);line-height:1.8;margin:0 auto 1rem;max-width:560px;text-align:right}' +
    /* 📣 إعلانُ المالك — سطرٌ يعلو الصفحةَ ويُخفيه صاحبُه بضغطة */
    '.acc-banner{display:flex;align-items:flex-start;gap:.5rem;border-right:4px solid var(--gold-deep);background:var(--vellum-deep);padding:.55rem .8rem;border-radius:.5rem;font-size:var(--fs-small);font-weight:500;line-height:1.9;margin:0 auto 1rem;max-width:560px;text-align:right;color:var(--ink);white-space:pre-wrap}' +
    '.acc-banner span{flex:1;min-width:0}' +
    '.acc-banner-x{border:none;background:transparent;font-family:inherit;font-size:1rem;font-weight:700;cursor:pointer;color:var(--ink-faint);padding:0 .2rem;line-height:1}';
  var cssDone = false;
  function ensureCss() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  }

  /* ما كتبه الداخلُ قبل تبديلِ التبويب — يُعاد إليه بعد إعادةِ الرسم */
  function keepValues(root) {
    var out = {};
    /* ⚑ و`acc-cs-in` معها: البابُ في التبويبَين، فرمزٌ كُتِبَ ثمّ بُدِّل
       التبويبُ لا يُعاد كتابتُه — وعمرُه عشرُ دقائقَ لا أكثر. */
    ['acc-email', 'acc-pass', 'acc-name', 'acc-school', 'acc-cs-in'].forEach(function (id) {
      var el = root.querySelector('#' + id);
      if (el && el.value) out[id] = el.value;
    });
    return out;
  }
  function renderScreen(container, tab, onReady, keep) {
    ensureCss();
    container.innerHTML = screenHtml(tab);
    if (keep) Object.keys(keep).forEach(function (id) {
      var el = container.querySelector('#' + id);
      if (el) el.value = keep[id];
    });
    /* ============================================================
       ⚠️ ضغطُ التبويبِ الحاليِّ كان يمسح ما كُتِب (٢٠٢٦-٠٩-١٢)
       ============================================================
       بلاغُ المالكِ من تلفازٍ ذكيّ: «أضغط على كلمة دخول فيمسح البريدَ
       دون أن يدخل». **والعلّةُ بيّنة**: «دخول» تبويبٌ لا زرُّ دخول،
       وكان ضغطُه — ولو كان هو المفتوحَ — يُعيد رسمَ الشاشةِ من الصفرِ
       فتُفرَّغ الخانات. وعلى الحاسوبِ لا يُلحَظ لأنّ الفأرةَ تقصِد
       الزرَّ الأزرق، أمّا بريموتِ التلفازِ فالتنقّلُ يمرُّ بالتبويبِ
       أوّلًا فيُضغَط ظنًّا أنّه الدخول.

       ✅ **فعلاجان**: التبويبُ المفتوحُ لا يُعيد الرسم، والمكتوبُ يُحمَل
       معك إلى التبويبِ الآخرِ فلا تُعيد كتابتَه. */
    container.querySelectorAll('.acc-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        var want = b.getAttribute('data-tab');
        if (want === tab) { var e0 = container.querySelector('#acc-email'); if (e0) e0.focus(); return; }
        renderScreen(container, want, onReady, keepValues(container));
      });
    });
    var form = container.querySelector('#acc-form');
    var msg = container.querySelector('#acc-msg');
    bindAreaSel(container, 'acc-area');
    var roles = container.querySelectorAll('input[name="acc-role"]');
    roles.forEach(function (r) {
      r.addEventListener('change', function () {
        container.querySelectorAll('.acc-role').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
        var teacher = container.querySelector('input[name="acc-role"]:checked').value === 'teacher';
        container.querySelector('#acc-grade-f').hidden = teacher;
        container.querySelector('#acc-code-f').hidden = !teacher;
        container.querySelector('#acc-teach-f').hidden = !teacher;
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var go = container.querySelector('#acc-go');
      go.disabled = true; msg.textContent = 'لحظة…'; msg.style.color = 'var(--ink-faint)';
      var email = container.querySelector('#acc-email').value.trim();
      var pass = container.querySelector('#acc-pass').value;
      var p;
      if (tab === 'new') {
        var role = container.querySelector('input[name="acc-role"]:checked').value;
        p = register({
          email: email, password: pass, name: container.querySelector('#acc-name').value.trim(), role: role,
          grade: role === 'student' ? +container.querySelector('#acc-grade').value : 0,
          teacherCode: role === 'teacher' ? container.querySelector('#acc-code').value.trim() : '',
          school: role === 'teacher' ? container.querySelector('#acc-school').value.trim() : '',
          area: role === 'teacher' ? areaValue(container, 'acc-area') : '',
        });
      } else p = login(email, pass);
      p.then(function (r) {
         if (r && r.pending) {
           go.disabled = false; msg.style.color = 'var(--gold-deep)';
           msg.textContent = '📨 ' + (r.رسالة || 'وصل طلبُك — يُفعَّل حسابُك بعد موافقةِ المدير.');
           return;
         }
         onReady();
       })
       .catch(function (er) { go.disabled = false; msg.style.color = 'var(--warn)'; msg.textContent = (er && er.msg) || 'تعذّر'; });
    });
    var fg = container.querySelector('#acc-forgot');
    if (fg) fg.addEventListener('click', function () {
      var em = (container.querySelector('#acc-email').value || '').trim();
      var fm = container.querySelector('#acc-forgot-msg');
      if (!em) { fm.style.color = 'var(--warn)'; fm.textContent = 'اكتبْ بريدَك في الخانةِ أعلاه أوّلًا.'; return; }
      fg.disabled = true; fm.style.color = 'var(--ink-faint)'; fm.textContent = 'لحظة…';
      api('/auth/forgot', { body: { email: em } })
        .then(function (d) { fm.style.color = 'var(--ok)'; fm.textContent = '📨 ' + (d.رسالة || 'وصل طلبُك.'); })
        .catch(function (er) { fg.disabled = false; fm.style.color = 'var(--warn)'; fm.textContent = (er && er.msg) || 'تعذّر'; });
    });
    /* 🏫 دخولُ شاشةِ الفصلِ برمزٍ — لا بريدَ ولا كلمةَ مرور */
    var csIn = container.querySelector('#acc-cs-in'), csGo = container.querySelector('#acc-cs-open');
    if (csIn && csGo) {
      var csMsg = container.querySelector('#acc-cs-msg');
      csIn.addEventListener('input', function () { csIn.value = csIn.value.replace(/\D/g, '').slice(0, 6); });
      var enter = function () {
        var c = (csIn.value || '').replace(/\D/g, '');
        if (c.length !== 6) { csMsg.style.color = 'var(--warn)'; csMsg.textContent = 'الرمزُ ستُّ خانات.'; return; }
        csGo.disabled = true; csMsg.style.color = 'var(--ink-faint)'; csMsg.textContent = 'لحظة…';
        classOpen(c).then(function () { onReady(); }, function (er) {
          csGo.disabled = false; csMsg.style.color = 'var(--warn)';
          csMsg.textContent = (er && er.msg) || 'رمزٌ غيرُ صالح';
        });
      };
      csGo.addEventListener('click', enter);
      csIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); enter(); } });
    }
    var first = container.querySelector('#acc-email');
    if (first) first.focus();
  }

  /* البوّابة: إن لم يلزم الدخولُ فتحت رأسًا؛ وإلّا رسمت شاشتَه.
     والعائدُ بحسابٍ يُفتَح له فورًا ويُجدَّد حسابُه في الخلفيّة — فإن
     ردّ الخادمُ 401 (جلسةٌ انتهت) أُعيد إلى شاشة الدخول. */
  function gate(container, onReady) {
    if (!enabled()) { onReady(); return; }
    var u = read();
    if (u) {
      onReady();
      refresh().then(function (r) { if (!read() && !r) renderScreen(container, 'in', onReady); });
      return;
    }
    renderScreen(container, 'in', onReady);
  }

  /* ------------------------------------------------------------
     🔀 سويتشُ النمطِ في سطرِ الحساب
     ------------------------------------------------------------
     أمرُ المالك ٢٠٢٦-٠٩-١٥: «أريد إضافةً بجنبِ زرِّ إعداداتِ حسابي في
     اللوح، عبارةً عن سويتشٍ سريعٍ يحوّل بين نمطِ معلّمٍ لوحدَه ومعلّمٍ
     في الفصل، **فقط هذان الخياران**».

     ⚖️ **وهو طريقٌ ثانٍ لا حالةٌ ثانية**: يكتب بـ`FrsanPath.setMode`
     نفسِها التي تكتب بها قائمةُ «طريقةُ دخولك» في الإعدادات — فلا
     مفتاحَ جديدٌ في الجهاز، وما يُبدَّل ههنا يظهر هناك والعكس.
     ⛔ **وللمعلّمِ وحدَه**: الطالبُ لا ربعَ له ههنا، فيسقط الشريطُ
     من سطرِه أصلًا (وربعا الطالبِ ليسا من «هذين الخيارَين»). */
  var MD_SWITCH = [
    { id: 'teacher-solo',  icon: '👨‍🏫', short: 'لوحدي',   title: 'معلّمٌ لوحده — أُعِدُّ وأحضّر وأصحّح' },
    { id: 'teacher-class', icon: '🧑‍🏫', short: 'في الفصل', title: 'معلّمٌ في الفصل — واللوحُ أمام طلّابي' },
  ];
  function modeSwitchHtml() {
    var P = window.FrsanPath, u = user();
    if (!P || !u || u.role !== 'teacher') return '';
    var cur = P.mode().id;
    return '<span class="acc-md" id="acc-md" role="group" aria-label="نمطُ دخولك">' +
      MD_SWITCH.map(function (m) {
        var on = m.id === cur;
        return '<button type="button" class="acc-md-b" data-md="' + m.id + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(m.title) + '">' +
          m.icon + ' ' + esc(m.short) + '</button>';
      }).join('') + '</span>';
  }

  /* ------------------------------------------------------------
     سطرُ الحساب
     ------------------------------------------------------------ */
  function barHtml() {
    var u = user();
    if (!u) return '';
    ensureCss();
    var role = u.role === 'teacher' ? '👨‍🏫 معلّم' : '🎒 طالب';
    /* 🏫 **وشاشةُ الفصلِ لا إعداداتٍ فيها**: الجلسةُ المقيَّدةُ تُخفي
       «إعداداتُ حسابي» (والخادمُ يردُّها أصلًا)، ويبقى «خروج» — فهو
       إنهاءُ الحصّةِ بيدِه متى شاء. ومكانَها شريطُ الوقتِ الباقي. */
    if (isClass()) {
      return (
        '<div class="acc-cs-bar" id="acc-cs-bar">' +
          '<span>🏫 وضعُ الحصّة</span>' +
          '<span id="acc-cs-left">—</span>' +
          '<button type="button" id="acc-cs-more" class="frsan-btn frsan-btn-ghost frsan-btn-sm">➕ مدِّدْ ١٥ دقيقة</button>' +
          '<button type="button" id="acc-sync" class="frsan-btn frsan-btn-ghost frsan-btn-sm fhint" title="حدِّثِ الصفحة" aria-label="تحديث">🔄</button>' +
          '<button type="button" id="acc-out" class="frsan-btn frsan-btn-ghost frsan-btn-sm fhint" title="أنهِ الحصّةَ واخرج" aria-label="أنهِ الحصّة">🚪</button>' +
        '</div>' +
        bannerHtml() +
        '<div id="acc-pass-box" hidden></div>'
      );
    }
    return (
      '<div class="acc-bar">' +
        '<span class="who">👤 ' + esc(u.name || u.email) + '</span>' +
        '<span class="role">' + role + '</span>' +
        modeSwitchHtml() +
        /* ⚙️ **إيموجي دالٌّ يكفي** (أمرُ المالك ٢٠٢٦-٠٩-١٥): «أيقونةُ
           الإعداداتِ يكفي جعلُها إيموجي دالًّا — إعداداتُ حسابي اجعلها
           ⚙️». والاسمُ يبقى في `title` و`aria-label` فلا يضيع على قارئِ
           الشاشةِ ولا على من وقفَ عليه. */
        /* 🧩 **والأزرارُ الثلاثةُ مجموعةٌ لا تنفصل** (نظامُ الصاد ٢٠٢٦-٠٩-١٦): كانت
           تلتفُّ على الهاتفِ فيبقى ⚙️ في سطرٍ و🔄🚪 في آخر. */
        '<span class="acc-acts">' +
        '<button type="button" id="acc-pass-btn" class="frsan-btn frsan-btn-ghost frsan-btn-sm fhint" title="إعداداتُ حسابي" aria-label="إعدادات حسابي">⚙️</button>' +
        /* 🔄 **تحديثٌ يجلب ما أُنجِزَ في جهازٍ آخرَ أو ما طوّرناه** (أمرُ
           المالك ٢٠٢٦-٠٩-١٤: «زرٌّ صغيرٌ… يكفي إيموجي يعبّر»). فلا
           ينتظر المعلّمُ عاملَ الخدمةِ ولا يبحث عن «أعِدِ التحميل». */
        '<button type="button" id="acc-sync" class="frsan-btn frsan-btn-ghost frsan-btn-sm fhint" title="حدِّثِ الصفحة: اجلبْ سجلَّك من حسابك وآخرَ تطويرٍ للمنصّة" aria-label="تحديث">🔄</button>' +
        '<button type="button" id="acc-out" class="frsan-btn frsan-btn-ghost frsan-btn-sm fhint" title="خروجٌ من حسابك" aria-label="خروج">🚪</button>' +
        '</span>' +
      '</div>' +
      (u.temp ? '<div class="acc-warn">⚠️ دخلتَ بكلمةٍ مؤقّتة — بدِّلْها الآن من «⚙️ إعداداتُ حسابي».</div>' : '') +
      bannerHtml() +
      '<div id="acc-pass-box" hidden></div>'
    );
  }
  /* 🏫 بطاقةُ «وضعِ الحصّة» في إعداداتِ المعلّم — الرمزُ يُولَّد ههنا */
  function classCodeHtml() {
    return '<section id="acc-cs" class="acc-card frsan-card acc-set">' +
      '<div class="acc-sec">🏫 وضعُ الحصّة</div>' +
      '<p class="acc-note" style="margin:0 0 .6rem">ولِّدِ الرمزَ <b>على هاتفك</b> واكتبْه في شاشةِ الفصل — فلا تُكتَب كلمةُ مرورِك أمام الطلّاب. ' +
        'رمزٌ لمرّةٍ واحدةٍ يموت بعد عشرِ دقائق، والجلسةُ ساعةٌ لا ترى إلّا: العرضَ والكتابَ والدفترَ والتحدّي.</p>' +
      '<div class="row" style="display:flex;gap:.4rem;flex-wrap:wrap">' +
        '<button type="button" id="acc-cs-go" class="frsan-btn frsan-btn-gold frsan-btn-sm">🔐 ولِّدْ رمزَ حصّة</button>' +
        '<button type="button" id="acc-cs-end" class="frsan-btn frsan-btn-ghost frsan-btn-sm">🔒 أغلقْ جلساتِ الحصّةِ الآن</button>' +
      '</div>' +
      '<div id="acc-cs-out" aria-live="polite"></div>' +
    '</section>';
  }
  function bindClassCode(box) {
    var go = box.querySelector('#acc-cs-go'), end = box.querySelector('#acc-cs-end'), out = box.querySelector('#acc-cs-out');
    if (!go || !out) return;
    var tick = null;
    function stop() { if (tick) { clearInterval(tick); tick = null; } }
    go.addEventListener('click', function () {
      go.disabled = true; out.innerHTML = '<div class="acc-msg">⏳ يُولَّد…</div>';
      classCode().then(function (d) {
        go.disabled = false;
        var left = +d['ثوانٍ'] || 600;
        out.innerHTML = '<div class="acc-code">' + esc(String(d['رمز'])) + '</div>' +
          '<div class="acc-note" style="text-align:center">يبطل بعد <b id="acc-cs-t"></b> أو باستعمالِه مرّةً واحدة.</div>';
        stop();
        var el = out.querySelector('#acc-cs-t');
        var show = function () {
          var m = Math.floor(left / 60), sx = left % 60;
          if (el) el.textContent = AR(m) + ':' + (sx < 10 ? '٠' : '') + AR(sx);
          if (left-- <= 0) { stop(); out.innerHTML = '<div class="acc-note">انتهى الرمز — ولِّدْ غيرَه.</div>'; }
        };
        show(); tick = setInterval(show, 1000);
      }, function (e) {
        go.disabled = false;
        out.innerHTML = '<div class="acc-msg">' + esc((e && e.msg) || 'تعذّر توليدُ الرمز') + '</div>';
      });
    });
    if (end) end.addEventListener('click', function () {
      end.disabled = true;
      classEnd().then(function () {
        end.disabled = false;
        out.innerHTML = '<div class="acc-note">🔒 أُغلِقت كلُّ جلساتِ الحصّة.</div>';
      }, function (e) {
        end.disabled = false;
        out.innerHTML = '<div class="acc-msg">' + esc((e && e.msg) || 'تعذّر الإغلاق') + '</div>';
      });
    });
  }

  function bannerHtml() {
    var b = banner();
    if (!b) return '';
    return '<div class="acc-banner" id="acc-banner">📣 <span>' + esc(b.text) + '</span>' +
      '<button type="button" id="acc-banner-x" class="acc-banner-x" aria-label="أخفِ الإعلان">✕</button></div>';
  }
  /* ⏳ **ونهايةُ الحصّةِ لا تُفاجئ**: عدٌّ ظاهرٌ، وتنبيهٌ أحمرُ قبل
     خمسِ دقائق، وتمديدُ ربعِ ساعةٍ بضغطة — ثمّ خروجٌ ومحوٌ للجهاز. */
  function bindClassBar(root, onChange) {
    var bar = root.querySelector('#acc-cs-bar'); if (!bar) return;
    var left = root.querySelector('#acc-cs-left'), more = root.querySelector('#acc-cs-more');
    var tick = null, done = false;
    function stop() { if (tick) { clearInterval(tick); tick = null; } }
    function show() {
      var u0 = classUntil();
      if (!u0) { if (left) left.textContent = 'وضعُ الحصّة'; return; }
      var ms = u0 - Date.now();
      if (ms <= 0) {
        if (done) return;
        done = true; stop();
        classFinish().then(function () { if (onChange) onChange(); else location.reload(); });
        if (left) left.textContent = 'انتهت الحصّة — يُغلَق…';
        return;
      }
      var m = Math.floor(ms / 60000), sx = Math.floor((ms % 60000) / 1000);
      if (left) left.textContent = 'تبقّى ' + AR(m) + ':' + (sx < 10 ? '٠' : '') + AR(sx);
      bar.classList.toggle('warn', ms <= 5 * 60 * 1000);
    }
    show(); tick = setInterval(show, 1000);
    if (more) more.addEventListener('click', function () {
      more.disabled = true;
      classExtend().then(function () { more.disabled = false; show(); }, function (e) {
        more.disabled = false;
        if (left) left.textContent = (e && e.msg) || 'تعذّر التمديد';
      });
    });
  }

  function bindBar(root, onChange) {
    bindClassBar(root, onChange);
    var bx = root.querySelector('#acc-banner-x');
    if (bx) bx.addEventListener('click', function () {
      dismissBanner();
      var el = root.querySelector('#acc-banner'); if (el) el.remove();
    });
    /* 🔄 التحديث: يُنزَّل السجلُّ من الحساب، ويُسقَط خزينُ عاملِ الخدمةِ
       فتُجلَب آخرُ شيفرةٍ — ثمّ تُعاد الصفحة. */
    var syb = root.querySelector('#acc-sync');
    if (syb) syb.addEventListener('click', function () {
      syb.disabled = true; syb.textContent = '⏳';
      var jobs = [];
      try { if (window.FrsanSync && window.FrsanSync.pull) jobs.push(window.FrsanSync.pull()); } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
            return Promise.all(rs.map(function (r) { return r.update(); }));
          }));
        }
      } catch (e) {}
      Promise.all(jobs.map(function (p) { return Promise.resolve(p).catch(function () { return null; }); }))
        .then(function () { setTimeout(function () { location.reload(true); }, 150); });
    });
    /* 🔀 السويتش: يكتب بـ`setMode` ثمّ يُعاد رسمُ اللوحِ وحدَه —
       ⛔ **ولا إعادةُ تحميلٍ للصفحة**: تبديلُ النمطِ حركةٌ في أثناءِ
       الحصّةِ لا خروجٌ منها. */
    root.querySelectorAll('[data-md]').forEach(function (b) {
      b.addEventListener('click', function () {
        var P = window.FrsanPath, id = b.getAttribute('data-md');
        if (!P || P.mode().id === id) return;
        if (!P.setMode(id)) return;
        if (onChange) onChange('mode');
      });
    });
    var out = root.querySelector('#acc-out');
    if (out) out.addEventListener('click', function () {
      logout().then(function () { if (onChange) onChange(); else location.reload(); });
    });
    /* ⚙️ إعداداتُ الحساب (أمرُ المالك ٢٠٢٦-٠٩-١٠): كانت كلمةَ المرورِ
       وحدَها، فصارت **بياناتُه ثمّ كلمتُه** — اسمُه ومدرستُه ومنطقتُه
       تُملأ مرّةً وتُعدَّل ههنا، فلا يكتبها في كلِّ ورقةٍ يطبعها. */
    var pb = root.querySelector('#acc-pass-btn'), box = root.querySelector('#acc-pass-box');
    if (pb && box) pb.addEventListener('click', function () {
      /* 🧭 **والإعداداتُ صفحةٌ مستقلّة** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ١١
         والقاعدةُ الأولى: «لا فتحَ داخلَ الصفحة»): من كان له مضيفٌ ينقله
         إلى صفحتِها (`onChange('settings')`)، وإلّا بقيَ الصندوقُ كما كان. */
      if (onChange && onChange('settings') === true) return;
      box.hidden = !box.hidden;
      if (box.hidden) return;
      fillSettings(box, function () { box.hidden = true; if (onChange) onChange(); });
    });
  }

  /* ============================================================
     ⚙️ **صفحةُ الإعدادات: أقسامٌ وزرُّ حفظٍ واحد** (أمرُ المالك ٢٠٢٦-٠٩-١٦)
     ============================================================
     «صفحةٌ مستقلّةٌ للإعدادات، مقسَّمةٌ أقسامًا، بزرِّ حفظٍ واحد». كان
     للصفحةِ زرّان: «💾 احفظْ» للبيانات و«💾 بدِّلْها» لكلمةِ المرور — فصارت
     كلمةُ المرورِ **حقلَين في قسمِها يُحفَظان مع البياناتِ بالزرِّ نفسِه**
     إن مُلِئا، ويُتركان فارغَين لمن لا يريد تبديلَها.
     ⚖️ **وما يُحفَظ بتبديلِه يبقى كذلك**: المرحلةُ والصفُّ والفصلُ وطريقةُ
     الدخولِ قوائمُ تُكتَب ساعةَ تُبدَّل (`bindPathPick`) — ورمزُ الحصّةِ فعلٌ
     لا حفظ. فزرُّ الحفظِ للحقولِ المكتوبةِ وحدَها. */
  function fillSettings(box, done) {
    ensureCss();
    var me = read() || {}, isT = me.role === 'teacher';
    function sec(title, inner, id) {
      return '<section class="acc-card frsan-card acc-set"' + (id ? ' id="' + id + '"' : '') + '>' +
        '<div class="acc-sec">' + title + '</div>' + inner + '</section>';
    }
    box.innerHTML =
      '<div class="acc-sets">' +
        sec('👤 بياناتُك',
          '<form id="acc-pf-form">' +
            field('acc-pf-name', 'اسمك' + (isT ? ' <small>(كما يظهر في ترويسة أوراقك)</small>' : ''), 'text', 'required maxlength="40" value="' + esc(me.name || '') + '"') +
            (isT
              ? field('acc-pf-school', 'مدرستك', 'text', 'maxlength="120" value="' + esc(me.school || '') + '"') +
                areaSelHtml('acc-pf-area', me.area || '') +
                '<p class="acc-note">تُكتَب مرّةً ثمّ تظهر في ترويسة كلِّ ورقةٍ تطبعها — دفترِ التحضير والاختباراتِ وأوراقِ العمل.</p>'
              : '') +
          '</form>') +
        sec('🎓 مرحلتُك وصفُّك وفصلُك', '<div id="acc-path-mount"></div>') +
        (isT ? classCodeHtml() : '') +
        sec('🔑 كلمةُ المرور',
          '<p class="acc-note">اتركْهما فارغتَين إن لم تُرِدْ تبديلَها.</p>' +
          field('acc-old', 'الحاليّة', 'password', 'autocomplete="current-password" dir="ltr" form="acc-pf-form"') +
          field('acc-new', 'الجديدة (٦ محارف فأكثر)', 'password', 'minlength="6" autocomplete="new-password" dir="ltr" form="acc-pf-form"')) +
        '<div class="acc-save-row">' +
          '<div id="acc-pf-msg" class="acc-msg" aria-live="polite"></div>' +
          '<button type="submit" form="acc-pf-form" class="frsan-btn frsan-btn-gold">💾 احفظْ</button>' +
        '</div>' +
        sec('🎬 القصّةُ الافتتاحيّة',
          '<button type="button" id="acc-story" class="frsan-btn frsan-btn-ghost frsan-btn-sm">أعِدْ عرضَ القصّة</button>') +
      '</div>';
    var pathMount = box.querySelector('#acc-path-mount');
    function renderPath() {
      if (!pathMount) return;
      pathMount.innerHTML = pathPickHtml();
      bindPathPick(pathMount, renderPath);
    }
    renderPath();
    bindClassCode(box);
    var pf = box.querySelector('#acc-pf-form'), pm = box.querySelector('#acc-pf-msg');
    bindAreaSel(pf, 'acc-pf-area');
    pf.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = { name: pf.querySelector('#acc-pf-name').value.trim() };
      if (isT) {
        body.school = pf.querySelector('#acc-pf-school').value.trim();
        body.area = areaValue(pf, 'acc-pf-area');
      }
      var oldP = box.querySelector('#acc-old').value, newP = box.querySelector('#acc-new').value;
      if ((oldP || newP) && (!oldP || newP.length < 6)) {
        pm.style.color = 'var(--warn)';
        pm.textContent = !oldP ? 'اكتبْ كلمةَ المرورِ الحاليّةَ لتبديلِها.' : 'الجديدةُ ستّةُ محارفَ فأكثر.';
        return;
      }
      pm.style.color = 'var(--ink-faint)'; pm.textContent = 'لحظة…';
      api('/auth/profile', { body: body }).then(function (d) {
        /* ⚠️ لا `remember` ههنا: ردُّ الملفِّ لا يحمل الإعلانَ، فتمحوه
           (رأيتُه قبل أن يقع). فتُكتَب الحقولُ المتبدّلةُ وحدَها. */
        var cur = read(), nu = d.user || {};
        if (cur) { cur.name = nu.name; cur.school = nu.school || ''; cur.area = nu.area || ''; write(cur); }
        if (!oldP) return 'profile';
        return api('/auth/password', { body: { old: oldP, new: newP } }).then(function () {
          var u = read(); if (u) { u.temp = false; write(u); }
          return 'both';
        });
      }).then(function (what) {
        pm.style.color = 'var(--ok)';
        pm.textContent = what === 'both' ? '✅ حُفِظت البياناتُ وبُدِّلت الكلمة' : '✅ حُفِظت';
        setTimeout(function () { if (done) done(); }, 700);
      }).catch(function (er) { pm.style.color = 'var(--warn)'; pm.textContent = (er && er.msg) || 'تعذّر'; });
    });
    var sty = box.querySelector('#acc-story');
    if (sty) sty.addEventListener('click', function () {
      /* ⚖️ تصفيرٌ زوجيٌّ لا حذف: فالفتحةُ التالية فرديّةٌ فتُعرَض يقينًا
         (`intro-alsad.js` يرفعه إلى ١ ثمّ يعرض) — لا كسرَ لتناوبِ سائرِ الفتحات. */
      try { localStorage.setItem('frsan-madrasa-intro-n', '0'); } catch (e) {}
      location.href = 'alsad.html';
    });
  }

  return {
    enabled: enabled, endpoint: endpoint, user: user, token: token,
    isTeacher: isTeacher, isStudent: isStudent,
    api: api, login: login, register: register, logout: logout, refresh: refresh, setClasses: setClasses,
    classCode: classCode, classOpen: classOpen, classExtend: classExtend, classEnd: classEnd,
    classFinish: classFinish, isClass: isClass, classUntil: classUntil,
    banner: banner, dismissBanner: dismissBanner,
    gate: gate, barHtml: barHtml, bindBar: bindBar, renderScreen: renderScreen,
    /* ⚙️ صفحةُ الإعداداتِ يركّبها المضيفُ في صفحتِه (`#page/settings`) */
    mountSettings: fillSettings,
  };
})();
