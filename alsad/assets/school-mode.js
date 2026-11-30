/* ============================================================
   ميدان مدرسي — منصة فرسان العربية
   ============================================================
   بوابة «منصّة الضاد» (م٦): صف — الثانويةُ ١٠–١٢ مُقدَّمة والصفوفُ
   ١–٩ خلف سطرٍ مطويّ — → فصل دراسي (أول/ثاني) → مجال من مجالات
   المنهج الكويتي الستة (للثانوية، MAJALAT_THANAWI) أو تناول من
   تناولات السقالة (لما دونها) → بدء التحدّي مباشرة. لا مُنتقي
   حجم ولا مُنتقي فردي/جماعي (اللوحة موحَّدة ملحمة، والوضع صفّي جماعي).

   البنية معطياتية بالكامل: الصفوف تُقرأ من ميادين المدرسة في
   data/topics.js (land === 'madrasa')، والفصول/التناولات من
   alsad/data/school-curriculum.js — لا تعداد صفوف ولا تناولات مكتوب هنا.

   ⚠️ محتوى التناولات: انظر رأس alsad/data/school-curriculum.js — التناولات
   سقالة كاملة، وكل تناول يبدأ حاليًا من لوحة الصف الكاملة (topics:[صف])
   حتى تربطه مرحلة وسم المحتوى بمحتواه الدقيق، دون لمس board-engine.js.
   ============================================================ */
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* opts.source: من أين جاء اللاعب — 'academy' (المدخل التخصصيّ) أو
     'madrasa' (المنصّة المدرسيّة المستقلّة، ٢٠٢٦-٠٩). يُكتَب في عقد
     frsan-selection فيعرف play.html إلى أين يعيده بعد الجولة. */
  // ملخّصات كل مرحلةٍ داخل رحلتها (٣-٥): الابتدائية والمتوسطة ملخّصٌ شاملٌ
  // للمرحلة، والثانوية (١٠–١٢) ملخّصاتٌ خاصّة بكل صفّ. على مستوى الوحدة
  // لأنّ قلعةَ المدرسة (alsad-qal3a.html) تقرؤها أيضًا.
  /* ملخّصاتُ الصفّ ومراجعُه — من `school-curriculum.js` (المرحلة ٩):
     لا رقمَ صفٍّ ولا اسمَ ملفٍّ في هذا المحرّك. */
  function summariesForGrade(gm, opts) {
    var C = window.FRSAN_CURRICULUM;
    return (C && C.summariesFor) ? C.summariesFor(gm, opts) : [];
  }

  /* 📖 **الملخّصُ صفحةٌ داخلَ المنصّة** (مراجعةُ اللعبةِ ٢٠٢٦-٠٩-١٨): كان
     يُفتَح في لسانٍ جديدٍ فيخرج الطالبُ من دارِه ليقرأ. فصار إطارًا على
     صفحتِه، يُفتَح بـ`FrsanNav.open` فيحمل زرَّ الرجوعِ الواحدَ وعنوانَه في
     المسار. والقلعةُ («زادي») تناديه كما يناديه التحدّي — مصدرٌ واحدٌ ومسلكٌ
     واحد. `root` جوفُ الأداة، والصفحةُ تُنشأ فيه مرّةً وتُعاد. */
  var SUM_ID = 'school-summary-page';
  function openSchoolSummary(root, s) {
    if (!root || !s || !s.file) return false;
    var pg = root.querySelector('#' + SUM_ID);
    if (!pg) { pg = document.createElement('div'); pg.id = SUM_ID; pg.hidden = true; root.appendChild(pg); }
    pg.setAttribute('data-pg-title', s.name || 'ملخّص');
    pg.innerHTML =
      '<iframe class="school-sum-frame" src="' + esc(s.file) + '" title="' + esc(s.name || '') + '" ' +
        'style="width:100%;min-height:calc(100vh - 8rem);border:0;background:transparent;display:block"></iframe>';
    /* والإطارُ يطول بطولِ صفحتِه (المصدرُ واحد) — فلا تمريرَ داخلَ تمرير */
    var fr = pg.querySelector('iframe');
    fr.addEventListener('load', function () {
      try { var h = fr.contentDocument && fr.contentDocument.documentElement.scrollHeight; if (h) fr.style.height = (h + 24) + 'px'; } catch (e) {}
    });
    if (window.FrsanNav && window.FrsanNav.open(pg, s.name, function (el) { el.innerHTML = ''; })) return true;
    /* بلا طبقةِ الصفحات (خارجَ اللوح): الملفُّ في لسانٍ جديد */
    pg.innerHTML = '';
    window.open(s.file, '_blank', 'noopener');
    return false;
  }

  function mountSchoolMode(container, opts) {
    opts = opts || {};
    var SOURCE = opts.source === 'madrasa' ? 'madrasa' : 'academy';
    var F = window.FRSAN || {};
    var C = window.FRSAN_CURRICULUM || { SEMESTERS: [], categoriesFor: function () { return []; } };
    var counts = window.FRSAN_COUNTS || null;

    // كل صفوف المدرسة (١–١٢) مرتّبة، من data/topics.js مباشرة.
    var grades = (F.topics || [])
      .filter(function (t) { return t.land === 'madrasa' && t.gradeMatch; })
      .sort(function (a, b) { return a.gradeMatch - b.gradeMatch; });

    /* ⚖️ الصفُّ والفصلُ يُمرَّرانِ من اللوح (إعادةُ الترتيب ٢٠٢٦-٠٩-٠٦):
       التحدّي اندمجت في اللوح، والاختيارُ سبقَها — **فلا تُعادُ خطوتان
       اختيرَتا**. ومن جاء بلا تمريرٍ (المدخلُ التخصصيّ) بدأ من الصفّ. */
    var pre = { grade: +opts.grade || 0, sem: opts.sem || '' };
    var preTopic = pre.grade ? grades.filter(function (g) { return g.gradeMatch === pre.grade; })[0] : null;
    var preSem = pre.sem && (C.SEMESTERS || []).some(function (s) { return s.id === pre.sem; }) ? pre.sem : '';
    var state = preTopic && preSem
      ? { view: 'categories', gradeTopicId: preTopic.id, semesterId: preSem, catId: null, locked: true }
      : { view: 'grades', gradeTopicId: null, semesterId: null, catId: null, locked: false };

    function gradeById(id) { return grades.filter(function (g) { return g.id === id; })[0]; }
    function semById(id) { return (C.SEMESTERS || []).filter(function (s) { return s.id === id; })[0]; }
    function catById(id) {
      var g = gradeById(state.gradeTopicId), sem = semById(state.semesterId);
      if (!g || !sem) return null;
      return (C.categoriesFor(g.gradeMatch, sem.id) || []).filter(function (c) { return c.id === id; })[0];
    }

    function render() {
      if (state.view === 'semesters') renderSemesters();
      else if (state.view === 'categories') (SOURCE === 'madrasa' && state.locked ? renderMadrasa : renderCategories)();
      else if (state.view === 'catopts') renderCatOptions();
      else renderGrades();
    }

    // ===== الخطوة ١: المراحلُ وصفوفُها =====
    /* نمطُ القلعة (قرارُ المالك ٢٠٢٦-٠٩): **كلُّ مرحلةٍ صندوقٌ وتحتها
       صفوفُها مباشرةً** — ابتدائيةٌ ومتوسطةٌ وثانوية — كما تُعرَض دورُ
       القلعة وخزائنُها وساحاتُ التحدّيات. وكانت الثانويةُ وحدَها ظاهرةً
       والصفوفُ ١–٩ خلف سطرٍ مطويّ. */
    /* المراحلُ من سجلّ الهويّات — مصدرٌ واحدٌ للمدخل والقلعة (المرحلة ٩) */
    var R = window.FRSAN_SCHOOL_REGISTRY;
    var MARAHIL = ((R && R.STAGES) || []).map(function (st) {
      return { id: st.id, icon: st.icon, name: st.name, from: st.from, to: st.to, accent: st.accent };
    });

    function renderGrades() {
      container.innerHTML =
        '<div class="school-mode">' +
          '<h2 class="frsan-ink" style="font-weight:700;font-size:1.3rem;margin-bottom:.3rem">' +
            (SOURCE === 'madrasa' ? '⚔️ تحدّيات المدرسة' : 'ض دارُ الضاد') + '</h2>' +
          '<div style="margin-bottom:1rem"></div>' +
          MARAHIL.map(marhalaHtml).join('') +
        '</div>';
      grades.forEach(function (g) {
        var btn = container.querySelector('[data-grade="' + esc(g.id) + '"]');
        if (btn) btn.addEventListener('click', function () { state.gradeTopicId = g.id; state.view = 'semesters'; render(); });
      });
    }

    function marhalaHtml(m) {
      var list = grades.filter(function (g) { return g.gradeMatch >= m.from && g.gradeMatch <= m.to; });
      if (!list.length) return '';
      return (
        '<section class="frsan-card frsan-enter" style="padding:1rem 1rem 1.1rem;margin-bottom:1rem;' +
          'position:relative;overflow:hidden;border:2px solid var(--line)">' +
          '<span style="position:absolute;inset-inline:0;top:0;height:4px;background:' + m.accent + ';opacity:.85"></span>' +
          '<div style="display:flex;align-items:center;gap:.6rem;margin:.2rem 0 .8rem">' +
            '<span style="font-size:1.8rem">' + m.icon + '</span>' +
            '<span class="frsan-ink" style="font-weight:700;font-size:1.16rem">' + esc(m.name) + '</span>' +
          '</div>' +
          '<div style="display:grid;gap:.55rem;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' +
            list.map(gradeCardHtml).join('') +
          '</div>' +
        '</section>'
      );
    }

    function gradeCardHtml(g) {
      var n = counts ? counts[g.id] : null;
      return (
        '<button type="button" data-grade="' + esc(g.id) + '" class="frsan-card" ' +
          'style="padding:.75rem .7rem;text-align:center;cursor:pointer;font-family:inherit;' +
          'border:1px solid var(--line);background:var(--vellum-card)">' +
          '<div class="frsan-ink" style="font-weight:700;font-size:var(--fs-ui)">' + esc(g.name) + '</div>' +
          (n ? '<div class="frsan-ink-faint" style="font-size:var(--fs-caption);margin-top:.2rem">' + window.FrsanNum.tamyiz(n, 'سؤال', 'أسئلة') + '</div>'
             : '<div class="frsan-ink-faint" style="font-size:var(--fs-caption);margin-top:.2rem">قيد الإعداد</div>') +
        '</button>'
      );
    }

    // ===== الخطوة ٢: الفصل الدراسي =====
    function renderSemesters() {
      var g = gradeById(state.gradeTopicId);
      if (!g) { state.view = 'grades'; render(); return; }
      var sems = C.SEMESTERS || [];
      container.innerHTML =
        '<div class="school-mode">' +
          '<button type="button" id="school-back-grades" class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="margin-bottom:1rem">⬅ عودة للصفوف</button>' +
          '<h2 class="frsan-ink" style="font-weight:700;font-size:1.2rem;margin-bottom:.3rem">' + esc(g.name) + '</h2>' +
          '<div style="margin-bottom:1rem"></div>' +
          '<div class="school-semesters-grid" style="display:grid;gap:.9rem;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">' +
            sems.map(semCardHtml).join('') +
          '</div>' +
        '</div>';
      var back = container.querySelector('#school-back-grades');
      if (back) back.addEventListener('click', function () { state.view = 'grades'; render(); });
      sems.forEach(function (s) {
        var btn = container.querySelector('[data-sem="' + esc(s.id) + '"]');
        if (btn) btn.addEventListener('click', function () { state.semesterId = s.id; state.view = 'categories'; render(); });
      });
    }

    function semCardHtml(s) {
      return (
        '<button type="button" data-sem="' + esc(s.id) + '" class="frsan-card" ' +
          'style="padding:1.3rem 1rem;text-align:center;cursor:pointer;border:none;font-family:inherit">' +
          '<div style="font-size:1.6rem;margin-bottom:.3rem">📅</div>' +
          '<div class="frsan-ink" style="font-weight:700;font-size:1.05rem">' + esc(s.name) + '</div>' +
        '</button>'
      );
    }

    // ===== الخطوة ٣: التناولات =====
    function renderCategories() {
      var g = gradeById(state.gradeTopicId);
      var sem = semById(state.semesterId);
      if (!g || !sem) { state.view = state.locked ? 'categories' : 'grades'; if (!state.locked) { render(); return; } }
      var cats = C.categoriesFor(g.gradeMatch, sem.id) || [];
      container.innerHTML =
        '<div class="school-mode">' +
          /* مقفلٌ من اللوح: لا رجوعَ إلى الفصولِ ههنا — الرجوعُ سهمُ اللوح */
          (state.locked ? '' : '<button type="button" id="school-back-sems" class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="margin-bottom:1rem">⬅ عودة للفصول</button>') +
          /* 🧭 **ولا يُكرَّر الصفُّ والفصلُ تحت السطرِ العلويّ** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ٧):
             إذا فُتِح البابُ من اللوحِ فالصفُّ والفصلُ في سطرِ اللوحِ نفسِه، فلا عنوانَ ههنا. */
          (state.locked ? '' :
            '<h2 class="frsan-ink" style="font-weight:700;font-size:1.2rem;margin-bottom:.2rem">' + esc(g.name) + '</h2>' +
            '<p class="frsan-ink-soft" style="margin-bottom:1.2rem">' + esc(sem.name) + '</p>') +
          '<div class="school-cats-grid" style="display:grid;gap:.8rem;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">' +
            cats.map(catCardHtml).join('') +
          '</div>' +
        '</div>';
      var back = container.querySelector('#school-back-sems');
      if (back) back.addEventListener('click', function () { state.view = 'semesters'; render(); });
      cats.forEach(function (cat) {
        var btn = container.querySelector('[data-cat="' + esc(cat.id) + '"]');
        if (btn && !(C.playable && !C.playable(cat))) {
          btn.addEventListener('click', function () { state.catId = cat.id; state.view = 'catopts'; render(); });
        }
      });
    }

    // ===== الخطوة ٤: بعد اختيار التناول — مراجعة الملخّصات أو بدء التحدّي (٦-١) =====
    function renderCatOptions() {
      var g = gradeById(state.gradeTopicId), sem = semById(state.semesterId), cat = catById(state.catId);
      if (!g || !sem || !cat) { state.view = 'categories'; render(); return; }
      container.innerHTML =
        '<div class="school-mode">' +
          '<button type="button" id="school-back-cats" class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="margin-bottom:1rem">⬅ عودة للتناولات</button>' +
          '<h2 class="frsan-ink" style="font-weight:700;font-size:1.2rem;margin-bottom:.2rem">' + esc(cat.name) + '</h2>' +
          '<p class="frsan-ink-soft" style="margin-bottom:1.4rem">' + esc(g.name) + ' — ' + esc(sem.name) + '</p>' +
          '<div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">' +
            '<button type="button" id="school-start" class="frsan-card frsan-journey-card" style="padding:1.6rem 1rem;text-align:center;cursor:pointer;border:none;font-family:inherit">' +
              '<div style="font-size:2rem;margin-bottom:.4rem">⚔️</div>' +
              '<div class="frsan-ink" style="font-weight:700;font-size:1.1rem">بدء التحدّي</div>' +
              '<div class="frsan-ink-faint" style="font-size:var(--fs-caption);margin-top:.3rem">لوحة الصفّ</div>' +
            '</button>' +
          '</div>' +
          '<div class="frsan-card" style="margin-top:1.2rem;padding:.9rem 1.1rem;display:flex;justify-content:center">' +
            window.FrsanPrefs.modeToggleHtml() +
          '</div>' +
        '</div>';
      window.FrsanPrefs.bindModeToggle(container, renderCatOptions);
      var back = container.querySelector('#school-back-cats');
      if (back) back.addEventListener('click', function () { state.view = 'categories'; render(); });
      var start = container.querySelector('#school-start');
      if (start) start.addEventListener('click', function () { startBattle(g, sem, cat); });
    }

    /* 📑 **وخرجت «مراجعةُ الملخّصات» من التحدّي** (أمرُ المالك ٢٠٢٦-١٠-٠٤: «ننقلُ فقط الملخّصاتِ من
       الألعابِ ونُبقي اللعبةَ كما هي … قصدي مثلُ الملخّصاتِ الموجودةِ داخلَ لعبةِ س&ج»): صارت صورًا
       في «📑 ملخّصات شاملة» من لوحِ المعلّمِ والطالب، فالتحدّي لعبٌ لا غير. */

    /* ============================================================
       🏫 **التحدّي على ورقِ المنصّة** (مراجعةُ اللعبةِ ٢٠٢٦-٠٩-١٨)
       ============================================================
       شكوى المالك: «لعبةُ س&ج كأنّها كيانٌ مستقلٌّ في وسطِ منصّةٍ مسبوكةٍ
       بقوّة». فمن جاء من اللوحِ (`source:'madrasa'` والصفُّ والفصلُ
       مقفلان) لا يرى شاشاتِ المدخلِ التخصصيّ، بل:
         ▸ **المجالاتُ الستّةُ بطاقاتِ فهرسٍ** كأبوابِ اللوحِ نفسِه
           (`bd-grid` · `bd-btn`) — لا بطاقاتِ الأكاديمية.
         ▸ **والمجالُ صفحةٌ** تُفتَح بـ`FrsanNav.open`: زرُّ الرجوعِ واحدٌ في
           رأسِ الصفحةِ والمسارُ بجنبِه (القاعدتان العامّتان ٢٠٢٦-٠٩-١٦) —
           لا أزرارَ «⬅ عودة» في الجوف.
         ▸ **والملخّصُ يُفتَح داخلَ المنصّة** في صفحةٍ (إطارٌ) لا في لسانٍ
           جديدٍ — فلا يخرج الطالبُ من دارِه ليقرأ.
         ▸ **ومادّةُ الطالبِ وحدَها**: مراجعُ المعلّمِ (`audience:'teacher'`)
           لا تُعرَض له (`{student:true}`).
       ⚑ والمدخلُ التخصصيُّ (`source:'academy'`) على شاشاتِه كما كان.
       ============================================================ */
    var SUB_ID = 'school-majal-page';
    /* 📖 **ومجالُ القراءةِ يُلعَب وإن لم يكنْ له سؤال** (أمرُ المالك ٢٠٢٦-٠٩-١٨):
       كان موسومًا «قراءةٌ وشرحٌ — بلا أسئلة» لأنّ `disciplines: []`، وهو حقٌّ في
       **بنكِ الأسئلة**؛ فأمّا اللعبُ فيه فمقاطعُ تُقرأ جهرًا ويحكم المعلّم.
       ⛔ و`C.playable` تبقى على حالِها — فورقةُ المعلّمِ لا تسحب منه سؤالًا. */
    var QIRAA = 'majal-qiraa';
    function isQiraa(cat) { return !!cat && cat.id === QIRAA; }
    function openable(cat) { return isQiraa(cat) || !(C.playable && !C.playable(cat)); }

    function renderMadrasa() {
      var g = gradeById(state.gradeTopicId), sem = semById(state.semesterId);
      if (!g || !sem) { container.innerHTML = '<div class="note">الصفُّ أو الفصلُ غيرُ معروف.</div>'; return; }
      var cats = C.categoriesFor(g.gradeMatch, sem.id) || [];
      container.innerHTML =
        '<div class="school-mode school-madrasa">' +
          '<div class="bd-grid">' + cats.map(majalBtnHtml).join('') + '</div>' +
          '<div id="' + SUB_ID + '" hidden></div>' +
        '</div>';
      cats.forEach(function (cat) {
        var btn = container.querySelector('[data-cat="' + esc(cat.id) + '"]');
        if (btn && openable(cat)) {
          btn.addEventListener('click', function () { openMajal(g, sem, cat); });
        }
      });
    }

    function majalBtnHtml(cat) {
      var off = !openable(cat);
      if (isQiraa(cat)) {
        return (
          '<button type="button" data-cat="' + esc(cat.id) + '" class="bd-btn frsan-card" title="مقاطعُ من النصوصِ المقرَّرةِ تُقرأ جهرًا">' +
            '<span class="bd-ic" aria-hidden="true">' + (cat.icon || '📖') + '</span>' +
            '<span class="bd-t">' + esc(cat.name) + '</span>' +
            '<span class="bd-d">مقاطعُ تُقرأ جهرًا — يحكم المعلّم</span>' +
          '</button>'
        );
      }
      return (
        '<button type="button" data-cat="' + esc(cat.id) + '" class="bd-btn frsan-card"' +
          (off ? ' disabled aria-disabled="true" style="cursor:not-allowed;opacity:.55"' : '') +
          (cat.desc ? ' title="' + esc(cat.desc) + '"' : '') + '>' +
          '<span class="bd-ic" aria-hidden="true">' + (cat.icon || '📘') + '</span>' +
          '<span class="bd-t">' + esc(cat.name) + '</span>' +
          (off ? '<span class="bd-d">قراءةٌ وشرحٌ — بلا أسئلة</span>'
               : cat.pending ? '<span class="bd-d">قيد الإعداد</span>' : '') +
        '</button>'
      );
    }

    /* صفحةُ المجال: ابدأْ · وضعُ اللعب */
    function openMajal(g, sem, cat) {
      var pg = container.querySelector('#' + SUB_ID);
      if (!pg) return;
      state.catId = cat.id;
      pg.setAttribute('data-pg-title', cat.name);
      var qr = isQiraa(cat);
      var nQ = qr && window.FrsanQiraa ? window.FrsanQiraa.count(g.gradeMatch) : 0;
      pg.innerHTML =
        '<div class="frsan-card" style="padding:1rem 1.1rem;margin-bottom:.9rem">' +
          '<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.8rem">' +
            '<span style="font-size:1.8rem">' + (cat.icon || '📘') + '</span>' +
            '<span class="frsan-ink" style="font-weight:700;font-size:1.16rem">' + esc(cat.name) + '</span>' +
          '</div>' +
          (qr ? '<p class="frsan-ink-soft" style="margin:0 0 .8rem;line-height:1.9">' +
                  'مقاطعُ من نصوصِ الصفِّ المقرَّرةِ — قرآنيّةٍ وشعريّةٍ ونثريّة. ' +
                  '<b>يقرأُ قائدُ الفريقِ المقطعَ جهرًا</b>: فإنْ أتقنَ كسبَ السؤال، وإنْ أخطأَ خسِرَه — والحكمُ للمعلّم.</p>' : '') +
          '<div class="row" style="display:flex;flex-wrap:wrap;gap:.7rem;align-items:center">' +
            '<button type="button" id="school-start" class="frsan-btn frsan-btn-gold">' + (qr ? '📖 ابدأِ القراءة' : '⚔️ ابدأِ التحدّي') + '</button>' +
            '<span class="frsan-ink-faint" style="font-size:var(--fs-caption)">' +
              (qr ? window.FrsanNum.tamyiz(nQ, 'نصٌّ مقرَّر', 'نصوصٍ مقرَّرة') + ' — عمودٌ لكلِّ نصّ' : 'لوحةُ ٦×٦ من أسئلةِ هذا المجال') +
            '</span>' +
          '</div>' +
          '<div style="margin-top:.9rem;display:flex;justify-content:center">' + window.FrsanPrefs.modeToggleHtml() + '</div>' +
        '</div>';
      /* 🧭 و«زادُ المجال» خرجَ إلى «📑 ملخّصات شاملة» صورًا (أمرُ المالك ٢٠٢٦-١٠-٠٤) — فالصفحةُ لعبٌ لا غير */
      window.FrsanPrefs.bindModeToggle(pg, function () {});
      var start = pg.querySelector('#school-start');
      if (start) start.addEventListener('click', function () { startBattle(g, sem, cat); });
      if (window.FrsanNav && window.FrsanNav.open(pg, cat.name)) return;
      /* بلا طبقةِ الصفحات (لا يقع في اللوح): تُكشَف الصفحةُ في مكانِها */
      pg.hidden = false;
    }

    function catCardHtml(cat) {
      return (
        '<button type="button" data-cat="' + esc(cat.id) + '" class="frsan-card"' +
          (C.playable && !C.playable(cat) ? ' disabled aria-disabled="true"' : '') +
          ' style="padding:1.2rem 1rem;text-align:center;font-family:inherit;position:relative;border:none;' +
            'cursor:' + (C.playable && !C.playable(cat) ? 'not-allowed;opacity:.55' : 'pointer') + '">' +
          '<div style="font-size:1.7rem;margin-bottom:.3rem">' + (cat.icon || '📘') + '</div>' +
          '<div class="frsan-ink" style="font-weight:700;font-size:1rem">' + esc(cat.name) + '</div>' +
          /* 🏷️ **والوسمُ تحت الاسم** لا فوقَ الأيقونة (البند ٧ — كان يتداخل معها) */
          (C.playable && !C.playable(cat)
            ? '<div class="frsan-ink-faint" style="margin-top:.3rem;font-size:var(--fs-caption);font-weight:500">قراءةٌ وشرحٌ — بلا أسئلة</div>'
            : cat.pending ? '<div class="frsan-ink-faint" style="margin-top:.3rem;font-size:var(--fs-caption);font-weight:500">قيد الإعداد</div>' : '') +
        '</button>'
      );
    }

    // ===== بدء التحدّي: نفس عقد sessionStorage['frsan-selection'] القائم =====
    // لوحة موحَّدة ٦×٦ (٦ فصول من دروس الصف تُنتقى عشوائيًا عبر gradeExpand:'topic')
    // ووضعُ اللعب من FrsanPrefs (فرديٌّ افتراضًا، ويُحوَّل من زرّ المدخل —
    // قرارُ المالك ٢٠٢٦-٠٩؛ وكان مثبَّتًا على الجماعيّ).
    // تناول المنهج يقصر المحتوى على مجالاته (gradeDisciplines):
    // النحو والصرف ← [nahw,sarf]، البلاغة ← [balagha]، كل التناولات ← كل الصف.
    function startBattle(g, sem, cat) {
      var sel = {
        topics: [g.id],
        cols: 6,
        rows: 6,
        /* 📖 القراءةُ لوحةٌ من النصوصِ — والصفُّ يُمرَّر لأنّ النصوصَ صفّيّة */
        qiraa: isQiraa(cat) || undefined,
        grade: g.gradeMatch,
        mode: (window.FrsanPrefs && window.FrsanPrefs.playMode()) || 'solo',
        gradeExpand: 'topic',
        gradeDisciplines: (cat.disciplines && cat.disciplines.length) ? cat.disciplines : null,
        title: g.name + ' — ' + sem.name + ' — ' + cat.name,
        source: SOURCE,
      };
      if (window.FrsanAudio) window.FrsanAudio.emit('battleStarted');
      sessionStorage.setItem('frsan-selection', JSON.stringify(sel));
      location.href = 'play.html';
    }

    render();
    return { render: render };
  }

  window.FrsanAcademy = window.FrsanAcademy || {};
  window.FrsanAcademy.mountSchoolMode = mountSchoolMode;
  window.FrsanAcademy.schoolSummariesFor = summariesForGrade;
  window.FrsanAcademy.openSchoolSummary = openSchoolSummary;
})();
