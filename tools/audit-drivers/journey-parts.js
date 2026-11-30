(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ============================================================
     🧩 L4/رحلة ٩: **أجزاءُ الواجهاتِ تُعَدُّ من مخرَجِها لا من شيفرتِها**
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٥: «ما زالت أشياءُ طوّرناها وأنت حذفتَنا، مثلُ
     رابطِ صفحةِ الدرسِ من الكتابِ المدرسيِّ في أوّلِ عرضِ الدرس!!» — ثمّ:
     «تأكّدْ من إصلاحِ كلِّ العلل، لا أريد أن أكتشفَ علّةً أخرى».

     ⚖️ **والعلّةُ التي كشفها لم تكن حذفًا**: `bookLinkHtml` قائمةٌ في
     مكانِها وحرّاسُها الستّةُ خضراء — **وكانت تردُّ فراغًا في كلِّ درس**.
     ⛔ **فحارسُ الوجودِ لا يكفي**: يشهد أنّ الدالّةَ في الشيفرة، لا أنّ
     المعلّمَ يراها. ✅ **وهذا السائقُ يفتح كلَّ أداةٍ ويعدُّ ما أمر به
     المالكُ أن يكون فيها** — فإن ماتَ جزءٌ بانَ بعددِه لا بظنٍّ.

     ⚑ **وكلُّ بندٍ ههنا أمرٌ موثَّقٌ في `memory/`** — لا اجتهادَ منّا:
     من أراد زيادةَ بندٍ فليُحِلْ إلى أمرِه. */
  function txt() { return (document.body.textContent || '').replace(/\s+/g, ' '); }
  function n(sel) { return document.querySelectorAll(sel).length; }
  function has(re) { return re.test(txt()) ? 1 : 0; }
  function sums(re) {
    return [].slice.call(document.querySelectorAll('summary')).filter(function (x) {
      return re.test(x.textContent || '');
    }).length;
  }
  function btn(re) {
    return [].slice.call(document.querySelectorAll('button,a')).filter(function (b) {
      return re.test((b.textContent || '').trim());
    }).length;
  }
  /* يفتح كلَّ `<details>` فما طُويَ يُعَدّ — `textContent` يرى المطويّ، والأزرارُ لا تُنقَر */
  function openAll() { [].slice.call(document.querySelectorAll('details')).forEach(function (d) { d.open = true; }); }

  /* الأداةُ ← بنودُها، وكلُّ بندٍ [الاسمُ، الدالّةُ، أمرُه] */
  var SCREENS = [
    ['', 'اللوح', [
      ['سطرُ المسار',            function () { return n('.mp-crumb'); },                    '٠٩-١٣ حذفُ زرِّ بدّل'],
      ['أزرارُ اللوح',           function () { return n('.bd-btn'); },                      '٠٩-١٣ الترتيب'],
      /* ⚑ **وصنفان في الرسمِ ورأسٌ واحدٌ في اللفظ** (أمرُه ٢٠٢٦-٠٩-١٦:
         «احذفْ عبارةَ (عملِ المعلّمِ اليوميّ)… أمّا قسمُ اللعبِ فيبقى لكن
         بدون رقم») — فشبكتان، ولا يُسمَّى منهما إلّا اللعبُ والتحدّي. */
      ['صنفان لا أكثر',          function () { return n('.bd-grid') === 2 && n('.bd-marhala') <= 1 ? 1 : 0; }, '٠٩-١٣ التصنيفان · ٠٩-١٦ بلا رأسٍ للمعلّم'],
      ['🔀 سويتشُ النمط',        function () { return n('.acc-md .acc-md-b') === 2 ? 1 : 0; }, '٠٩-١٥ سويتشٌ سريع'],
      /* ⚙️ **إيموجي دالٌّ يكفي** (أمرُ المالك ٢٠٢٦-٠٩-١٥) — فيُعَدُّ نصُّ
         الزرِّ لا وجودُه: إن عادت الكلماتُ إليه احمرَّ البند. */
      ['⚙️ إعداداتُ حسابي',      function () {
        var b = document.querySelector('#acc-pass-btn');
        return (b && (b.textContent || '').trim() === '⚙️' && b.getAttribute('title')) ? 1 : 0;
      },                                                                                    '٠٩-١٥ إيموجي دالّ'],
      ['🔄 التحديث',             function () { return n('#acc-sync'); },                     '٠٩-١٤ زرٌّ صغير'],
      /* ⛔ **وبطاقتا «حصصُ اليوم» و«درسُ هذا الأسبوع» سقطتا** (أمرُ المالك
         ٢٠٢٦-٠٩-١٦: «احذفْ (حصصَ اليوم)، احذفْ (درسَ هذا الأسبوع)… فيكفي
         وجودُ الأزرارِ مباشرة») — وحُذِفت دوالُّهما ٢٠٢٦-٠٩-٢٠.
         ⚑ **فصارَ البندُ شهادةَ حذفٍ لا شهادةَ وجود.** */
      ['⛔ لا بطاقةَ أسبوعٍ في اللوح', function () { return n('[data-wk-start]') || n('[data-wk-prep]') ? 0 : 1; }, '٠٩-١٦ احذفْ'],
    ]],
    ['plan', '✅ سجلُّ الإنجاز', [
      ['أسابيعُ الخطّة',          function () { return window.__planWeeks || 0; },            '٠٩-١٦ صفوفٌ في قائمةِ الأسابيع'],
      /* ✅ **لوحةُ الشُّعَب** (أمرُ المالك ٢٠٢٦-٠٩-١٥): «عند كلِّ حصّةٍ زرُّ
         ✅ … تظهر شُعَبي بلونٍ أحمر، فالتي درّستُها تتحوّل أخضرَ». */
      ['✅ زرُّ الشُّعَب',         function () { return n('[data-tw-toggle]'); },               '٠٩-١٥ عند كلِّ حصّة'],
      ['🔴🟢 شعبةٌ تُقلَب',       function () { return n('.tw-cls'); },                        '٠٩-١٥ أحمرُ ثمّ أخضر'],
      ['⛔ لا مُنتقيَ شعبةٍ',      function () { return n('#prep-class') ? 0 : 1; },            '٠٩-١٥ لا داعيَ له'],
      /* 🗓️ **ورزنامةُ الشعبةِ مكانَ الثلاثة** (أمرُ المالك ٢٠٩-١٦): «نُلغي
         التقديمَ والترحيلَ والتوقيف، إذ يكفي زرُّ ✅ فأدوِّن لكلِّ شعبةٍ متى
         درَّستُها… وتاريخٌ ثانٍ يعني درَّستُها مرّتَين». */
      ['🗓️ رزنامةُ الشعبة',      function () { return n('[data-tw-pick]'); },                  '٠٩-١٦ متى درَّستَها'],
      ['🗓️ وخانةُ تاريخِها',     function () { return n('[data-again-date]'); },               '٠٩-١٦ يختار اليوم'],
      ['⛔ لا تقديمَ ولا ترحيل',  function () { return n('[data-day]') ? 0 : 1; },              '٠٩-١٦ أُلغِيا'],
      ['⛔ ولا توقيفَ',           function () { return n('[data-pause]') ? 0 : 1; },            '٠٩-١٦ أُلغِيَ'],
      /* ⛔ **وسقطتِ الأبوابُ الثلاثةُ من كلِّ صفّ** (أمرُ المالك ٠٩-١٦:
         «احذفْ زرَّ التحضيرِ والعرضِ والدفتر، ويصبح هذا الزرُّ اسمُه سجلَّ
         الإنجاز») — وهي أدواتٌ في اللوحِ يُفتَح فيها الدرسُ باختياره. */
      /* ✅ **ثمّ صارَ زرًّا بلا لفظٍ في سطرِ التناول** (البند ١٧ — ٢٠٢٦-٠٩-١٦): الاسمُ في `aria-label`
         ⚑ **وبدايتُه لا كلُّه**: صارَ الوسمُ «سجلُّ الإنجاز — التناول — العدد» ليفرّقَ قارئُ الشاشةِ
         الأزرارَ الخمسة، فكان المقياسُ يطلب الوسمَ القديمَ حرفًا حرفًا (وبرسمٍ آخرَ للشدّة) فيُخفِق وهي سليمة. */
      ['✅ سجلُّ الإنجاز',        function () { return n('[data-tw-toggle][aria-label^="سجلُّ الإنجاز"]') && !btn(/سجلُّ الإنجاز/) ? 1 : 0; }, '٠٩-١٦ زرٌّ بلا لفظ'],
      ['⛔ لا أبوابَ مكرَّرة',     function () { return n('[data-plan-go]') ? 0 : 1; },          '٠٩-١٦ ٣×٦٩ سقطت'],
      ['⛔ ولا دفترَ ولا نماذجَ',  function () { return n('#plan-book-print') ? 0 : 1; },        '٠٩-١٦ نُقِلا إلى التحضير'],
      ['شريطُ الشعبة',           function () { return has(/الشعبة/); },                        '٠٩-١٣ لكلِّ شعبةٍ مواعيدُها'],
    ]],
    ['prep', '📓 دفتر التحضير', [
      /* 📄 **صفحتان لا طيٌّ** (أمرُ المالك ٢٠٢٦-٠٩-١٦): قائمةُ الأسبوعِ
         تُقاس قبل الدخولِ إلى درسٍ (`window.__lsnRows`)، وأقسامُ
         المحرِّرِ الثلاثةُ تُقاس بعد الدخول — فالوثيقتان لا تجتمعان في
         عرضٍ واحد كما كانتا حين كان كلُّ شيءٍ `<details>` مطويًّا. */
      ['دروسُ الدفتر',           function () { return window.__lsnRows || 0; },                '٠٩-١٦ سطرٌ يفتح صفحته'],
      /* 🗂️ **وجوفُ الدرسِ ثلاثةُ أقسام** (أمرُ المالك ٢٠٢٦-٠٩-١٥: «وجدَه
         مبعثرًا») — تُعَدُّ من المخرَجِ لا من الشيفرة، ويُتثبَّت أنّ
         المفتوحَ ابتداءً واحدٌ فلا يعود العمودُ مبعثرًا. */
      ['🗂️ أقسامُ الدرسِ ثلاثة',  function () { return n('details.pe-sec'); }, '٠٩-١٥ أكتبه · يظهر · أطبعه'],
      ['حقولُ التحضير',          function () { return n('details.pe-sec textarea, details.pe-sec input'); }, '٠٩-١٢ من قوائم'],
      ['✨ املأْ كلَّ ما تستطيع',  function () { return btn(/املأْ/); },                        '٠٩-١٢'],
      ['✅ اعتمدِ التحضير',       function () { return btn(/اعتمدِ التحضير/); },                '٠٩-١٢'],
      ['👁 معاينةُ الصفحة',      function () { return btn(/معاينةُ الصفحة/); },                '٠٩-١٢'],
      ['🗂️ ترتيبُ الشرائح',      function () { return n('details.qs-ed'); },                   '٠٩-١٥ وفيه الأسئلة'],
      ['⬆️⬇️👁 لكلِّ بند',        function () { return n('[data-plup]') && n('[data-pldn]') && n('[data-plhide]') ? 1 : 0; }, '٠٩-١٥'],
      ['✍️ تمهيدٌ يُحرَّر',       function () { return n('textarea[data-hxl]'); },              '٠٩-١٥ سؤال ٣'],
      ['⛔ ولا تمهيدَ خبرًا',     function () { return n('div.hx-lead') === 0 ? 1 : 0; },       '٠٩-١٥'],
      ['🔀 أصلُ هذا الدرس',      function () { return n('[data-nbor]'); },                     '٠٩-١٣ رُفِعَ للدرس'],
      ['🎯 نواتجُ التعلّم',       function () { return has(/نواتج/); },                         '٠٩-١٢ جزءٌ من الدفتر'],
      /* ⛔ **ولا تسجيلَ لما دُرِّس ههنا** (أمرُ المالك ٠٩-١٦): «فيصبح دفترُ
         التحضيرِ عبارةً فقط عن دفترِ تحضيرٍ عامٍّ لكلِّ شُعَبي» — وسجلُّ
         الإنجازِ في «المنهج والتحضير» بتواريخِه. */
      ['⛔ لا تسجيلَ لِما دُرِّس',  function () { return btn(/دُرِّس/) ? 0 : 1; },                 '٠٩-١٦ في سجلِّ الإنجاز'],
      /* ⚑ **ويُسأل عنوانُ البطاقةِ لا متنُ الصفحة**: `txt()` يقرأ الجسمَ
         كلَّه فيلتقط اللفظَ من شرحٍ أو لوح — والمقصودُ **بطاقةُ** السجلّ. */
      /* 🔎 **بابُ الحصّةِ وحدَها** (أمرُه ٠٩-١٦: «ضعْها داخلَ دفترِ التحضيرِ
         حتّى أراها وأقرِّر») · ⛔ **ولا مُنتقيَ شعبةٍ** بعد أن صارَ السحبُ عامًّا. */
      ['🔎 حصّةٌ وحدَها',         function () { return window.__prepDataOne || 0; },            '٠٩-١٦ سطرٌ يفتح صفحتَه'],
      ['⛔ لا مُنتقيَ شعبةٍ',      function () { return n('#prep-class') ? 0 : 1; },             '٠٩-١٦ السحبُ عامّ'],
      ['⛔ ولا سجلَّ إنجازٍ ههنا', function () {
        return [].slice.call(document.querySelectorAll('.card-t,summary'))
          .filter(function (x) { return /🏆 سجلُّ الإنجاز/.test(x.textContent || ''); }).length ? 0 : 1;
      }, '٠٩-١٦ لا يُكرَّر'],
      ['📄 ورقةُ العمل',         function () { return window.__prepSheet || 0; },              '٠٩-١٣ في كلِّ أسبوعٍ من الدفتر'],
      /* ⤒⤓ **ونقلُ الدرسِ بين الأسابيع في صفحةِ الأسبوعِ لا في صفحةِ الدرس**
         — ولا تُرسَم إلّا في دفترٍ **مبنيٍّ على أسابيعِ الخطّة**؛ وإذا كان
         أصلُ الدرسِ «مذكّرةَ القسم» فالدفترُ يُبنى على حصصِها لا على
         أسابيعَ، فلا موضعَ لها. ⚖️ **فيُقاس وجودُ آلتِها لا وجودُ زرِّها
         في كلِّ هيئة** — والزرُّ مقيسٌ حيث يُرسَم في `__prepPull`. */
      ['⤒⤓ نقلٌ بين الأسابيع',   function () {
        /* ⚖️ ودفترُ المذكّرةِ لا أسابيعَ فيه — فلا يُطلَب منه ما ليس بابَه */
        if (window.__prepByHissa && !window.__prepWeeks) return 1;
        return window.__prepPull ? 1 : 0;
      },                                                                                  '٠٩-١٢ سحبُ الدرسِ لِما قبلَه (في الدفترِ الأسبوعيّ)'],
      /* 📖📒 **ما انتقل من شاشةِ العرضِ إلى ههنا** (أمرُ المالك ٢٠٢٦-٠٩-١٥) */
      ['📖 بطاقاتُ شرحِ الكتاب',  function () { return n('#book-list'); },                      '٠٩-١٥ انتقلت من العرض'],
      /* 🔒 **وأوراقُ دفترِ الدرسِ سقطت من قياسِ المعلّم** (أمرُ المالك ٢٠٢٦-٠٩-١٧:
         «مذكّرةُ المطوّرِ اجعلْها فقط في حسابِ المطوّرِ المدير»): هي مشروطةٌ
         بأصلٍ `ours`، وقد صارَ لا يُعرَض في قائمةِ غيرِ المدير — فالحارسُ
         يقيس حسابَ معلّمٍ، فلا يجدها بحقّ. ⛔ ولا تُقاس ههنا بعد اليوم. */
      ['أقسامُ الخطّةِ الخمسة',    function () { return has(/المسح/) + has(/التعبير/) + has(/الخارجي/) + has(/الاختبار/) + has(/التحدّث|الشفهي/); }, '٠٩-١٣ شريطُ الأقسام'],
    ]],
    /* 🎞️ **أربعةٌ لا غير** (أمرُ المالك ٢٠٢٦-٠٩-١٥): «أوّلُ خانةٍ اختيارُ
       الموضوع، وثانيةٌ اختيارُ التناول، فتظهر أسئلةُ الحصّة، وبالأخيرِ
       زرُّ (اعرضْ) وزرُّ (نزِّلْ). وغيرَ ذلك احذفْ لا أريده».
       ⛔ **فالبنودُ الخمسةُ الأخيرةُ شهادةُ حذفٍ لا شهادةَ وجود** —
       يُنتظَر صفرُها: فبندٌ عاد بعد أمرِ الحذفِ يُحمِرُّ الحارس. */
    ['slides', '🎞️ عرض الدرس', [
      ['قائمةُ الموضوع',         function () { return n('#pk-unit'); },                        '٠٩-١٥ الموضوعُ ثمّ التناول'],
      ['قائمةُ التناول',         function () { return n('#pk-lesson'); },                      '٠٩-١٥'],
      /* ⛔ **وترتيبُ الشرائحِ سقطَ من هذه الشاشة** (أمرُ المالك ٢٠٢٦-٠٩-١٩:
         «لم تبقَ حاجةٌ لقسمِ ترتيبِ الشرائحِ لأنّه مكرَّر») — وموضعُه
         **دفترُ التحضير**، وهو مقيسٌ ثَمَّ. فصارَ ههنا شهادةَ حذف. */
      ['⛔ لا ترتيبَ شرائحَ ههنا', function () { return n('.qs-ed') ? 0 : 1; },                  '٠٩-١٩ مكرَّرٌ فحُذِف'],
      ['🎞️ اعرضْ',               function () { return n('#deck-open'); },                      '٠٩-٠٤'],
      ['⬇️ نزِّلْ',              function () { return n('#deck-dl'); },                        '٠٩-٠٤ ملفٌّ واحد'],
      /* ⛔ **و🎯 تقييمُ الطلبةِ انتقلَ إلى كشفِ الطلّابِ في «صفّي»** (أمرُ
         المالك ٢٠٢٦-٠٩-١٦: «ضعْ إيموجي التقييمِ — الموجودَ في عرضِ الدرسِ
         انقلْه هنا») — فالتقييمُ يُرصَد على طالبٍ بعينِه. */
      ['⛔ ولا تقييمَ طلبةٍ ههنا', function () { return n('#deck-hissa') ? 0 : 1; },              '٠٩-١٦ انتقلَ إلى صفّي'],
      /* 📄 **وزِيدَ لوحُ الدفترِ المصوَّرِ في العرضِ نفسِه** (أمرُه ٢٠٢٦-٠٩-٢٠) — وهو في نافذةِ العرضِ لا ههنا */
      ['⛔ لا عددَ تطبيقات',      function () { return n('#pk-n') ? 0 : 1; },                    '٠٩-١٥ احذفْ'],
      ['⛔ لا نصيبَ شرحٍ ولا صورة', function () { return (n('#pk-teach') + n('#pk-qmode')) ? 0 : 1; }, '٠٩-١٥ احذفْ'],
      ['⛔ لا بطاقاتِ كتابٍ ههنا', function () { return n('#book-list') ? 0 : 1; },               '٠٩-١٥ انتقلت للتحضير'],
      ['⛔ لا أزرارَ دفترٍ ههنا',  function () { return n('#nb-print') ? 0 : 1; },                '٠٩-١٥ انتقلت للتحضير'],
      ['⛔ لا صندوقَ ملاحظةٍ ههنا', function () { return n('#note-box') ? 0 : 1; },               '٠٩-١٥ الزرُّ العائمُ يكفي'],
      ['📩 الزرُّ العائم',        function () { return n('#frsan-fb-float'); },                 '٠٩-١٥ هو البابُ الوحيد'],
    ]],
    ['book', '📘 الكتاب والدفتر — الكتاب', [
      ['وحداتُ الكتاب',          function () { return window.__bookUnits || 0; },              '٠٩-١٦ صفحةُ فهرسِ الكتاب'],
      ['صفحاتٌ مرقّمة',          function () { return has(/صـ|صفحة/); },                       '٠٩-١٣ اقرأِ الصفحة'],
      ['تمارينُ الكتابِ وحلولُها', function () { return n('.ex-a'); },                           '٠٩-١٣ والتمرينَ وحلَّه'],
      ['وصلةُ المكتبة',          function () { return n('a[href*="elibrary"], a[href*="moe.edu"]'); }, '٠٩-١٣'],
      ['📄 ورقةُ تدريبٍ بلا حل',  function () { return btn(/بلا حل/); },                        '٠٩-١٣'],
      /* 👁🙈 **زرٌّ واحدٌ يتبادل** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ١٩) — يُضغَط فيُقاس ما انكشف */
      ['اكشفِ الأجوبة ⇄ أخفِها',   function () { return n('[data-soltoggle]'); },                 '٠٩-١٦ زرٌّ واحدٌ يتبادل'],
      ['والضغطُ يكشفها',          function () { return window.__solShown || 0; },                '٠٩-١٦ قياسٌ من المخرَج'],
      ['⛔ ولا قلمَ لما لا مخزنَ له', function () { return n('.sol-wrap [data-nvedit]') ? 0 : 1; },  '٠٩-١٥ الكتابُ يُعايَن لا يُحرَّر'],
    ]],
    ['mudhakkira', '📒 الكتاب والدفتر — الدفتر', [
      /* 📒 **واللسانانِ سقطا** (أمرُ المالك ٢٠٢٦-٠٩-١٧: «وتوضع تحتَ الكتبِ في نافذتهم»):
         فالمقياسُ اليومَ **ألّا يكونا**، وأن تكون المذكّرةُ مركَّبةً في نافذةِ الكتب. */
      ['⛔ لا لسانَ — المذكّرةُ تحتَ الكتب', function () { return !n('[data-kitab]') ? 1 : 0; }, '٠٩-١٧ نافذةٌ واحدة'],
      ['دفترُ المطوّر',          function () { return has(/دفترُ المطوّر/); },                  '٠٩-١٣ أربعُ نسخ'],
      /* 🏛️ واسمُها «المذكّرة» بأمرِه ٠٩-١٧ */
      ['الدفتر',                 function () { return has(/الدفتر/); },                          '٠٩-١٧ كان «دفترُ القسم» ثمّ «المذكّرة»'],
      ['بحلٍّ وبلا حلّ',          function () { return has(/بدون حلّ|بلا حلّ|بالحلول|الحلول/); }, '٠٩-١٣'],
      /* 📒 **كلُّ دفترٍ سطرٌ: «عايِنْ» ونسختا التنزيل** (البند ١٩ — ٢٠٢٦-٠٩-١٦) */
      ['عايِنْ · نزِّلْ بلا حلّ · بالحلّ', function () { return n('[data-act="reveal"]') && n('[data-act="dl"]') && !n('[data-act="view"]') && !n('[data-act="print"]') ? 1 : 0; }, '٠٩-١٦ ولا طباعة'],
      /* 👁 **معاينةُ كشفِ الجواب** (أمرُ المالك ٢٠٢٦-٠٩-١٥) — وهذه أربعةُ
         قياساتِ مخرَجٍ لا شهادةَ وجود: يُعَدُّ ما بُنِيَ من أسئلة، ويُتثبَّت
         أنّ الأجوبةَ مخفيّةٌ ابتداءً، ثمّ تُضغَط العينُ فيُقاس ما انكشف. */
      ['👁🙈 كشفُ الأجوبةِ زرٌّ واحد', function () { return n('#nv-toggle') && !n('#nv-all') ? 1 : 0; }, '٠٩-١٦ يتبادل'],
      /* 🔒 **ودفترُ المطوّرِ لحسابِ المديرِ وحدَه** (أمرُ المالك ٢٠٢٦-٠٩-١٧:
         «مذكّرةُ المطوّرِ اجعلْها فقط في حسابِ المطوّرِ المدير») — والقياسُ
         يجري بحسابِ **معلّمٍ**، فوجودُ زرِّه ههنا عيبٌ لا فضيلة. */
      ['🔒 ولا دفترَ مطوّرٍ لمعلّم', function () { return n('[data-nbk^="md"][data-act="reveal"]') ? 0 : 1; }, '٠٩-١٧ للمديرِ وحدَه'],
      ['👁 معاينةٌ بكشفِ الجواب', function () { return n('.nv-q'); },                           '٠٩-١٥ السؤالُ وحدَه'],
      ['🙈 الجوابُ مخفيٌّ ابتداءً', function () {
        var a = [].slice.call(document.querySelectorAll('.nv-a'));
        if (!a.length) return 0;
        /* واحدٌ مكشوفٌ لأنّ الحارسَ ضغط عينَه، والباقي يجب أن يبقى مخفيًّا */
        return a.filter(function (x) { return x.hidden; }).length >= a.length - 1 ? 1 : 0;
      }, '٠٩-١٥ لا يُفشى قبل السؤال'],
      ['👁 الضغطُ يكشف جوابَه', function () { return n('.nv-a:not([hidden])'); },               '٠٩-١٥ واحدًا واحدًا'],
      ['✏️ قلمٌ لتعديلِ الجواب',  function () { return n('[data-nvedit]'); },                    '٠٩-١٥ يعتمده المعلّم'],
    ]],
    ['exam', '📝 بنوكُ اختبارات', [
      ['🧩 تركيبُ الورقة',       function () { return btn(/ولِّدْ|ولّدِ|الورقة|اختبار/); },      '٠٩-١٤ يركّب اختبارَه'],
      ['🆕 لا يُعاد سؤالٌ رأيتَه', function () { return has(/رأيتَه|جديدة|لم تَرَها|سبق/); },     '٠٩-١٤'],
      ['الصورتان: موضوعيٌّ ومقاليّ', function () { return has(/مقالي|مقاليّ/) + has(/موضوعي|اختيار/); }, '٠٩-٠٩ الصورتان'],
    ]],
    ['class', '👥 صفّي', [
      ['فصولُك',                 function () { return has(/فصل|شعبة/); },                      '٠٩-٠٤'],
      ['طلّابُك',                function () { return has(/طلّاب|الطلبة|طالب/); },              '٠٩-٠٤'],
      ['جدولُ الحصص',            function () { return has(/جدول/); },                          '٠٩-١٣'],
      ['📷 كشفُ الطلبة',         function () { return has(/كشف/) || n('input[type=file]'); },   '٠٩-١٤ مسحُ الكشف'],
      ['📈 مؤشّرُ الإتقان',       function () { return has(/إتقان/); },                         '٠٩-١٣ قسمٌ في صفّي'],
      ['📊 التقارير',            function () { return has(/تقرير|تقارير/); },                  '٠٩-١٣ كلٌّ في موضعه'],
    ]],
  ];

  (async function () {
   try {
    await wait(2400);
    var dead = [], weak = [];
    for (var s = 0; s < SCREENS.length; s++) {
      var sc = SCREENS[s];
      location.hash = sc[0] ? '#tool/' + sc[0] : '';
      await wait(sc[0] ? 2600 : 1800);
      openAll();
      await wait(sc[0] === 'prep' ? 1800 : 500);
      openAll();
      await wait(400);
      /* 📄 **دفترُ التحضير صفحتان لا طيٌّ** (أمرُ المالك ٢٠٢٦-٠٩-١٦): يُقاس
         ما في صفحةِ الأسبوعِ أوّلًا (`__lsnRows`/`__prepDataOne`/
         `__prepSheet`/`__prepPull`)، ثم يُدخَل درسٌ فيصير هو الشاشةَ
         كلَّها — فباقي بنودِ «prep» تُقاس بعد الدخول. */
      if (sc[0] === 'prep') {
        /* ⚖️ **ومذكّرةُ القسمِ قد تهبط على قائمةِ نصوصٍ أوّلًا** لا على
           دروسِها رأسًا (`renderPrepByHissa` لا يفتح نصًّا وحدَه إلّا
           أن يكون واحدًا فقط) — فيُنقَر أوّلُ نصٍّ قبل القياس. */
        /* ⚑ **وهيئةُ الدفترِ تُقرأُ قبلَ الدخول**: `[data-tx]` قائمةُ نصوصِ
           المذكّرةِ، وتذهب بمجرّدِ النقرِ على أحدها — فلو قُرِئت بعدَه
           لَشَهِدَت بأنّ الدفترَ أسبوعيٌّ وهو مذكّريّ. */
        window.__prepByHissa = n('[data-tx]') > 0;
        if (!n('.lsn-row')) {
          var tx0 = document.querySelector('[data-tx]');
          if (tx0) { tx0.click(); await wait(1400); openAll(); await wait(300); }
        }
        window.__lsnRows = n('.lsn-row');
        window.__prepDataOne = n('[data-one]');
        window.__prepSheet = btn(/الورقة|ورقةُ/);
        window.__prepPull = n('[data-pull]');
        /* ⚑ **وهيئةُ الدفترِ هيئتان** (`renderPrepByHissa` · `renderPrepByWeek`):
           إن كان أصلُ الدرسِ «مذكّرةَ القسم» بُنِيَ على **حصصِها** لا على
           أسابيعِ الخطّة — فلا أسبوعَ يُسحَب منه ولا إليه. */
        window.__prepWeeks = n('[data-wk]') || n('[data-unpull]');
        /* ⚖️ **ويُجرَّب التناولُ حتّى يُوجَدَ ذو بنود** (٢٠٢٦-٠٩-١٧): أوّلُ تناولٍ قد
           يكون **القراءةَ** — ولا سؤالَ فيها بحقٍّ بعد أمرِ المالك، فقائمةُ
           «ترتيبِ الشرائح» تخلو وتحمرُّ بنودُ هذه الشاشةِ زورًا. فيُنتقَل إلى
           تاليه حتّى يظهر بند، وإن لم يظهر في ثمانيةٍ فالعلّةُ حقيقيّة. */
        var rowsAll = [].slice.call(document.querySelectorAll('.lsn-row'));
        for (var rz = 0; rz < Math.min(rowsAll.length, 8); rz++) {
          rowsAll = [].slice.call(document.querySelectorAll('.lsn-row'));
          if (!rowsAll[rz]) break;
          rowsAll[rz].click(); await wait(1600); openAll(); await wait(400);
          if (document.querySelector('[data-plup],[data-plhide]')) break;
          /* والرجوعُ زرُّ «⬅ دفتري» (`po-all`) — يخرج إلى «📓 دفتري» لا إلى
             قائمةِ الدفتر (دمجُ ٢٠٢٦-٠٩-٢٧) — فيُعاد الدخولُ إلى دفترِ
             التحضيرِ مباشرةً ليُجرَّب تناولٌ آخر. */
          var backL = document.getElementById('po-all');
          if (backL) {
            backL.click(); await wait(1500);
            if (location.hash !== '#tool/prep') { location.hash = '#tool/prep'; await wait(1800); }
            openAll(); await wait(300);
          }
          if (!document.querySelector('.lsn-row')) {
            var tx1 = document.querySelector('[data-tx]');
            if (tx1) { tx1.click(); await wait(1400); openAll(); await wait(300); }
          }
        }
      }
      /* 📅 **وخطّةُ المنهجِ تهبط على صفحةِ أسبوعِك رأسًا** لا قائمةَ
         أسابيعَ (٢٠٢٦-٠٩-١٦: صفحاتٌ لا طيّ) — فيُرجَع إلى القائمةِ
         بزرِّ الرجوع قبل عدِّ الأسابيع. */
      if (sc[0] === 'plan') {
        var backPW0 = document.querySelector('[data-back-plan-week]');
        var wasOnWeek = !!backPW0;
        if (backPW0) { backPW0.click(); await wait(1400); }
        window.__planWeeks = n('[data-plan-wk]');
        /* ⚖️ **وباقي بنودِ هذه الشاشةِ في صفحةِ أسبوعٍ** — فيُعاد إليها
           بعد العدِّ، وإلّا قِيسَت لوحةُ الشُّعَبِ على قائمةِ الأسابيعِ
           فأعطت ⛔ كاذبًا. */
        if (wasOnWeek) {
          var wk0 = document.querySelector('[data-plan-wk]');
          if (wk0) { wk0.click(); await wait(1400); }
        }
      }
      /* ⛔ ولا يُبدَّل الأصلُ إلى `ours`: لا خيارَ له في حسابِ معلّمٍ (٢٠٢٦-٠٩-١٧) */
      /* 👁 **ومعاينةُ كشفِ الجوابِ تُفتَح ثمّ تُضغَط عينُها** — فالحارسُ
         يقيس ما انكشف بالضغطِ لا ما هو موجودٌ في الشيفرة. */
      if (sc[0] === 'mudhakkira') {
        /* ⚖️ **ودفترُ القسمِ هو المحرَّر** — فيُضغَط زرُّه لا زرُّ المطوّر،
           وإلّا قِيسَ القلمُ على ما لا مخزنَ له فاحمرَّ زورًا. */
        var rv0 = document.querySelector('[data-nbk^="tw"][data-act="reveal"]')
               || document.querySelector('[data-act="reveal"]');
        if (rv0) { rv0.click(); await wait(1400); openAll(); await wait(300); }
        var see0 = document.querySelector('[data-nvsee]');
        if (see0) { see0.click(); await wait(300); }
      }
      /* 📄 **والكتابُ صفحاتٌ** (٢٠٢٦-٠٩-١٦): قائمةُ كتبٍ ← صفحةُ فهرسِ
         كتابٍ ← صفحةُ درس — فيُدخَل كتابٌ ثمّ دروسُه واحدًا واحدًا حتى
         يظهر درسٌ فيه تمارينُ كتابٍ أو حلولٌ، ثمّ يُضغَط زرُّ الكشف. */
      if (sc[0] === 'book') {
        var bk0 = document.querySelector('[data-book-idx]');
        if (bk0) { bk0.click(); await wait(1400); }
        window.__bookUnits = n('h3');
        var lsns = [].slice.call(document.querySelectorAll('[data-book-lsn]'));
        for (var lz = 0; lz < Math.min(lsns.length, 8); lz++) {
          lsns = [].slice.call(document.querySelectorAll('[data-book-lsn]'));
          if (!lsns[lz]) break;
          lsns[lz].click(); await wait(1000);
          if (document.querySelector('.ex-a, [data-soltoggle]')) break;
          var backBL = document.querySelector('[data-back-book-lsn]');
          if (backBL) { backBL.click(); await wait(800); }
        }
        var sr = document.querySelector('[data-soltoggle]');
        if (sr) {
          sr.click(); await wait(500);
          var ea = document.querySelector('.sol-wrap .ex-a');
          window.__solShown = ea && getComputedStyle(ea).display !== 'none' ? 1 : 0;
        }
      }
      if (sc[0] === 'slides') {
        var ls = document.querySelector('#pk-lesson');
        if (ls && !document.querySelector('[data-plup]')) {
          var opts = [].slice.call(ls.options).map(function (o) { return o.value; }).slice(0, 10);
          for (var z = 0; z < opts.length && !document.querySelector('[data-plup]'); z++) {
            ls.value = opts[z];
            ls.dispatchEvent(new Event('change', { bubbles: true }));
            await wait(900); openAll(); await wait(200);
          }
        }
      }
      var line = [], bad = 0;
      for (var i = 0; i < sc[2].length; i++) {
        var it = sc[2][i], v = 0;
        try { v = it[1]() || 0; } catch (e) { v = 0; }
        if (!v) { bad++; dead.push(sc[1] + ' → ' + it[0] + '  (' + it[2] + ')'); }
        line.push((v ? '✅' : '⛔') + it[0] + (v > 1 ? '=' + v : ''));
      }
      say((bad ? '⛔ ' : '✅ ') + sc[1] + ' — ' + (sc[2].length - bad) + ' من ' + sc[2].length);
      say('   ' + line.join(' · '));
      if (bad) weak.push(sc[1]);
    }
    /* ============================================================
       🤖 **وتحريرُ المعلّمِ للجوابِ يرفع وسمَ الذكاء الاصطناعيّ**
       ============================================================
       أمرُ المالك ٢٠٢٦-٠٩-١٥: «وإذا المعلّمُ عدّلَ على الجوابِ يُحذَف
       وسمُ الذكاء الاصطناعيّ، لأنّه أصبحَ جوابًا معتمَدًا من معلّم».
       ⛔ **ولا يكفي أن تكونَ السطرُ في الشيفرة**: يُحرَّر جوابٌ موسومٌ
       فعلًا ثمّ يُعادُ الرسمُ ويُنظَر أسقطَ وسمُه. */
    location.hash = '#tool/slides'; await wait(2600);
    /* ============================================================
       🖼️📄 **بابُ الوسائلِ في شاشةِ العرضِ — يُقاس من الشاشةِ والمخزن**
       ============================================================
       سؤالُ المالك ٢٠٢٦-٠٩-١٥: «أين هي مكانُ إضافةِ html أو صورٍ أو
       فيديو في العرضِ التقديميّ؟ لم أجدْه». ⛔ فلا يكفي أن تُوجَدَ
       الدالّةُ: يُنظَر أظاهرٌ البابُ في الشاشةِ، أمطويٌّ هو وأخوه،
       ثمّ يُكتَب فيه رابطٌ ويُقرأ `localStorage` لا الشاشة. */
    (function () {
      var dk = document.querySelector('#dk-media');
      say((dk ? '✅' : '⛔') + ' 🖼️ بابُ وسائلِ العرضِ في شاشةِ عرضِ الدرس');
      /* ⚑ **وصارَ صندوقًا مخفيًّا لا `<details>`** (أمرُه ٢٠٢٦-٠٩-١٩: ترويستُه
         كانت تكرّر لفظَ زرِّه) — فالطيُّ يُقاس بـ`hidden`. */
      say((dk && dk.hidden ? '✅' : '⛔') + ' 🖼️ وهو مطويٌّ ابتداءً يفتحه زرُّه');
      say((!document.querySelector('.qs-ed') ? '✅' : '⛔') + ' ⛔ ولا ترتيبَ شرائحَ في شاشةِ العرض (أمرُه ٠٩-١٩)');
      say((dk && dk.querySelector('[data-pe-media]') && dk.querySelector('[data-pe-html]')
        ? '✅' : '⛔') + ' 🖼️📄 وفيه خانةُ الوسائلِ ومُدخِلُ ملفِّ HTML');
    }());
    /* 💾 **وعدّادُ الخزنِ يُقاس من الشاشةِ** (مراجعةُ ٢٠٢٦-٠٩-١٥): كان
       السقفُ لكلِّ درسٍ ولا سقفَ للمجموع — فلا يُصدَّق أنّه موجودٌ حتّى
       يُقرأ رقمُه من الصفحةِ المبنيّة. */
    (function () {
      var cap = document.querySelector('#dk-media [data-pe-cap]');
      var txt = (cap && cap.textContent) || '';
      say((cap ? '✅' : '⛔') + ' 💾 عدّادُ خزينِ الجهازِ في بابِ الوسائل');
      say((/م\.ب/.test(txt) && /٪/.test(txt) ? '✅' : '⛔') +
          ' 💾 ويقول كم استُعمِلَ من كم: ' + txt.replace(/\s+/g, ' ').trim().slice(0, 70));
    }());
    (function () {
      var mt = document.querySelector('#dk-media [data-pe-media]');
      if (!mt) { say('⛔ لا خانةَ وسائلَ تُكتَب'); return; }
      window.__mdMark = 'https://example.com/pic-777.jpg | صورةٌ كتبتُها من شاشةِ العرض';
      mt.value = window.__mdMark;
      mt.dispatchEvent(new Event('input', { bubbles: true }));
      mt.dispatchEvent(new Event('blur', { bubbles: true }));
    }());
    await wait(900);
    (function () {
      var hit = false;
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (/frsan/i.test(k) && String(localStorage.getItem(k) || '').indexOf('pic-777.jpg') >= 0) hit = true;
        });
      } catch (e) {}
      say((hit ? '✅' : '⛔') + ' 🖼️ وما كُتِبَ في شاشةِ العرضِ بلغَ تحضيرَ الدرسِ في المخزن');
    }());
    /* ============================================================
       🤖 **ووسمُ الجوابِ المولَّدِ موضعُه دفترُ التحضير** (أمرُه ٢٠٢٦-٠٩-١٩:
       سقطَ «ترتيبُ الشرائح» من شاشةِ العرضِ لأنّه مكرَّر)
       ============================================================
       ⚠️ **وكان يُقاس في شاشةِ العرض** فبقيَ يشهد بالغيابِ بعدَ نقلِه —
       **وحارسٌ يقيس في غيرِ موضعٍ يتّهم شيفرةً سليمة**. */
    async function prepLesson(want) {
      location.hash = ''; await wait(500);
      location.hash = '#tool/prep'; await wait(2400);
      if (!n('.lsn-row')) { var tx = document.querySelector('[data-tx]'); if (tx) { tx.click(); await wait(1500); } }
      for (var z = 0; z < 8; z++) {
        var rows = [].slice.call(document.querySelectorAll('.lsn-row'));
        if (!rows[z]) break;
        rows[z].click(); await wait(1600); openAll(); await wait(300);
        if (document.querySelector(want)) return true;
        var back = document.getElementById('po-all') || document.getElementById('bd-back');
        if (back) { back.click(); await wait(1400); }
        if (!n('.lsn-row')) { var tx2 = document.querySelector('[data-tx]'); if (tx2) { tx2.click(); await wait(1400); } }
      }
      return !!document.querySelector(want);
    }
    var hasAi = await prepLesson('.ai-tag');
    (function () {
      var tag = document.querySelector('.ai-tag');
      if (!tag) { say('⚖️ لا جوابَ موسومًا في دروسِ هذا الصفِّ — فلا شيءَ يُقاس'); return; }
      var row = tag.closest('.pl-row') || tag.parentNode;
      var ta = row.querySelector('textarea[data-hxa]');
      if (!ta) { say('⛔ لا خانةَ جوابٍ بجنبِ الوسم'); return; }
      window.__aiIdx = ta.getAttribute('data-hxa');
      window.__aiWas = document.querySelectorAll('.ai-tag').length;
      ta.value = (ta.value || '') + ' — راجعتُه أنا.';
      ta.dispatchEvent(new Event('change', { bubbles: true }));
    }());
    if (window.__aiIdx != null) {
      await wait(700);
      var el0 = document.querySelector('textarea[data-hxa="' + window.__aiIdx + '"]');
      var gone = !el0 || !el0.closest('.pl-row') || !el0.closest('.pl-row').querySelector('.ai-tag');
      say((gone ? '✅' : '⛔') + ' 🤖 الوسمُ يُنزَع فورًا بلا مغادرةِ الشاشة');
      /* ثمّ يُعادُ الرسمُ ليُنظَرَ أبقيَ مرفوعًا في السجلّ */
      await prepLesson('textarea[data-hxa]');
      var now = document.querySelectorAll('.ai-tag').length;
      var mine = document.querySelector('textarea[data-hxa="' + window.__aiIdx + '"]');
      var row2 = mine && (mine.closest('.pl-row') || mine.parentNode);
      var still = !!(row2 && row2.querySelector('.ai-tag'));
      say((!still && now < window.__aiWas ? '✅' : '⛔') +
          ' 🤖 تحريرُ الجوابِ يرفع وسمَه: موسومةٌ ' + window.__aiWas + ' ← ' + now +
          (still ? ' · والوسمُ باقٍ على الذي حُرِّر' : ''));
    }
    say('');
    if (dead.length) {
      say('⛔ أجزاءٌ لا تظهر (' + dead.length + '):');
      dead.forEach(function (x) { say('   ✗ ' + x); });
    } else say('✅ كلُّ ما أمر به المالكُ ظاهرٌ في موضعه.');
    say('أخطاءُ JS=' + (window.__ERR || []).length +
        ((window.__ERR || []).length ? ' → ' + window.__ERR.slice(0, 3).join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
