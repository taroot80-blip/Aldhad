(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  /* ⚖️ **أَلِهذا الصفِّ دفترُ قسمٍ أصلًا؟** — يُسأل السجلُّ نفسُه لا المسار:
     العاشرُ أصلُه الكتابُ المقرَّرُ ولا دفترَ قسمٍ له، فصفرُ وصلاتِه صوابٌ
     لا عيب. وما كان له دفترٌ فالوصلةُ مطلوبةٌ فيه. */
  var NB_BOOK = true;
  try {
    var __p = JSON.parse(localStorage.getItem('frsan-madrasa-path') || '{}');
    var __T = window.FRSAN_MUDHAKKIRA_TAWJIH;
    NB_BOOK = !(__T && __T.has && __T.has(+__p.grade || 0, __p.sem || 's1'));
  } catch (e) { NB_BOOK = false; }
  var CAP = '';
  /* ⚑ **والعرضُ صار في إطارٍ داخلَ الصفحةِ لا في نافذةٍ** (أمرُ المالك
     ٢٠٢٦-٠٩-٢٠) — فنصُّه يُقرأُ من `FrsanLastDeck`، والالتقاطُ من
     `window.open` يبقى للنسخةِ البديلةِ إن تعذّرَ الإطار. */
  window.open = function () { return { document: { write: function (h) { CAP = h; }, close: function () {} }, focus: function () {} }; };
  function deckHtml() { return CAP || window.FrsanLastDeck || ''; }
  /* L4: يُفتَح كلُّ درسٍ، ويُؤشَّر شرحُه، ويُبنى عرضُه — فيُقاس ما يُبنى فعلًا */
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/slides';
    await wait(2400);
    var sel = document.querySelector('#pk-lesson');
    if (!sel) { say('⛔ لا قائمةَ دروسٍ في شاشةِ العرض'); say('DONE'); return; }
    var ok = 0, noBtn = [], noQ = [], err = [], thin = [];
    /* ============================================================
       🧩 **أجزاءُ العرضِ تُعَدُّ من مخرَجِه لا من شيفرتِه**
       ============================================================
       شكوى المالك ٢٠٢٦-٠٩-١٥: «ما زالت أشياءُ طوّرناها وأنت حذفتَنا،
       مثلُ رابطِ صفحةِ الدرسِ من الكتابِ المدرسيِّ في أوّلِ عرضِ الدرس!!».
       ⚖️ **والدرسُ المستفاد**: الحارسُ كان يشهد أنّ `bookLinkHtml`
       **موجودةٌ في الشيفرة** — وهي موجودةٌ فعلًا — بينما كانت تردُّ
       فراغًا في كلِّ درسٍ لأنّ مِفتاحَها عَمِيَ. ⛔ **فلا يكفي أن تُوجَدَ
       دالّةٌ**: يُعَدُّ الجزءُ من الصفحةِ المبنيّةِ نفسِها، ويُقال كم
       درسًا حملَه من كم. */
    var PARTS = [
      ['غلاف',              function (h) { return /class="slide cover/.test(h); }],
      ['📖 وصلةُ الكتاب',    function (h) { return /class="cover-book"/.test(h); }],
      ['مشهدُ سؤال',         function (h) { return /class="slide tpl-q/.test(h); }],
      ['📍 موضعُ الوقوف',    function (h) { return /id="mark"/.test(h); }],
      ['🗒️ الملاحظات',      function (h) { return /id="nt"/.test(h); }],
      ['✏️ تحريرُ العرض',    function (h) { return /id="edt"/.test(h); }],
      /* 📖 **صفحةُ الكتابِ داخلَ العرض** (أمرُ المالك ٢٠٢٦-٠٩-١٥): زرُّ
         الهامشِ ولوحُ الصورةِ ووصلةُ الوزارةِ الباقيةُ — تُعَدُّ من المخرَج. */
      ['📖 زرُّ الكتاب',      function (h) { return /id="bok"/.test(h); }],
      ['🖼️ صفحتُه صورةً',    function (h) { return /id="bkv-i"/.test(h); }],
      ['🔗 وصلةُ الوزارةِ باقيةٌ', function (h) { return /class="cover-book"/.test(h); }],
      /* 🙈 **ووصلةُ «عايِنْ بخفاء» في الغلاف** (أمرُ المالك ٢٠٢٦-٠٩-١٥:
         «حتّى أستطيعَ استخدامَه بوضعِ معلّمٍ في الفصل») — ومعها حصّتُها
         في `data-nb`، وإلّا فُتِحت المعاينةُ على أوّلِ الدفتر. */
      ['🙈 وصلةُ «عايِنْ بخفاء»', function (h) { return NB_BOOK || /class="cover-book cover-nb"/.test(h); }],
      ['🙈 وتحمل حصّتَها',      function (h) { return NB_BOOK || /cover-nb[^>]*data-nb="[^"]+"/.test(h); }],
      ['📐 التكيّفُ مع الشاشة', function (h) { return /function fit\(s\)/.test(h); }],
      /* ============================================================
         🎨 **نمطُ العرضِ الجديد** (أمرُه ٢٠٢٦-٠٩-١٦ على نموذجٍ أرسلَه)
         ============================================================
         ⛔ **ولا يكفي أن يكونَ النمطُ في `deckCss`**: تُعَدُّ الأجزاءُ من
         الصفحةِ المبنيّةِ نفسِها — رأسُ السؤالِ بشارتِه، وخيطُ التقدّمِ،
         وخطّا Amiri وTajawal، وورقةُ النقل. */
      ['✒️ خطُّ القرآنِ Amiri',  function (h) { return /--quran:Amiri/.test(h); }],
      /* 🪔 ثمّ Markazi Text للواجهةِ وReem Kufi للعناوين (مكتبةُ القنديل ٢٠٢٦-٠٩-١٦) */
      ['✒️ خطُّ الواجهةِ Markazi Text', function (h) { return /--ui:"Markazi Text"/.test(h) && /--display:"Reem Kufi"/.test(h); }],
      ['🏷️ شارةُ رقمِ السؤال',   function (h) { return /class="qnum"/.test(h); }],
      ['🏷️ وبابُه بجنبِها',      function (h) { return /class="kick"/.test(h); }],
      ['📶 خيطُ التقدّم',        function (h) { return /id="prg"/.test(h); }],
      ['✅ شارةُ «الإجابة»',      function (h) { return /class="lbl">✦ الإجابة/.test(h); }],
      /* ⚖️ **وورقةُ النقلِ سقطت بأمرِه** (٢٠٢٦-٠٩-١٧: «غلافٌ ثمّ سؤالٌ في كلِّ شريحة») —
         فالمطلوبُ اليومَ **ألّا تكون**، وأن يكون في كلِّ عرضٍ سؤالٌ بعينٍ تكشفه. */
      /* 📋 وعادت آخِرَ شريحةٍ بأمرِه ٢٠٢٦-٠٩-١٧ — لمن كان لدرسِه سؤالان بجوابٍ فأكثر */
      ['📋 ورقةُ النقل',         function (h) { return /class="sumgrid"/.test(h); }],
      ['🕰️ ساعةُ الزاوية',       function (h) { return /id="clk"/.test(h) && /function clkT\(\)/.test(h); }],
      ['👁 عينُ الجواب',         function (h) { return /class="eye"/.test(h) && /class="qbox"/.test(h); }],
      /* 🔴✍️ **ومؤشِّرُ الليزرِ والسبّورةُ في كلِّ درسٍ لا في درسٍ واحد**
         (أمرُ المالك ٢٠٢٦-٠٩-١٦) — ورحلةُ ١٢ تقيس عملَهما بالبكسل. */
      ['🔴 زرُّ الليزر',          function (h) { return /id="lzr"/.test(h); }],
      ['🎡 عجلةُ الحظّ',          function (h) { return /id="whl-b"/.test(h) && /id="whl-go"/.test(h); }],
      ['🔴 ولوحُه',              function (h) { return /id="lzc"/.test(h); }],
      ['✍️ زرُّ السبّورة',        function (h) { return /id="wbd"/.test(h); }],
      ['✍️ ولوحُها وأقلامُها',    function (h) { return /id="wbc"/.test(h) && /class="wb-p/.test(h); }],
      /* ⛔ وما أمرَ المالكُ بحذفِه يُعَدُّ أنّه **صفرٌ** لا أنّه موجود
         (٢٠٢٦-٠٩-١٥): فاصلُ المرحلةِ وشريطُها والمؤقّتُ وملءُ الشاشة. */
      ['⛔ لا فاصلَ مرحلة',   function (h) { return !/class="slide divider/.test(h); }],
      ['⛔ لا شريطَ مراحل',   function (h) { return !/class="pg"/.test(h); }],
      ['⛔ لا مؤقّتَ',         function (h) { return !/id="tmr"/.test(h); }],
      ['⛔ لا لفظَ في الهامش', function (h) { return !/>→ السابق</.test(h) && !/>✕ إغلاق</.test(h); }],
    ];
    var tally = PARTS.map(function () { return 0; }), built = 0;
    /* ============================================================
       📝 **نوتةُ المعلّمِ تُعَدُّ من الشرائحِ لا من الشيفرة** (أمرُ المالك
       ٢٠٢٦-٠٩-١٧: «ضعِ الشرحَ في نوتةِ المعلّمِ يراها هو دون الطالب»)
       ============================================================
       ٦٩٧ نوتةً في البيانات، وكانت **صفرًا في العروضِ كلِّها**: ستُّ
       دالّاتٍ تُسقِطها في الطريقِ من المخزنِ إلى الشريحة. فتُعَدُّ ههنا
       نسبةُ شرائحِ السؤالِ التي حملتْها — ⛔ **ولا يُقاس بوجودِ `noteAttr`
       في الشيفرة**: كانت موجودةً طوالَ الوقتِ ولا تُنادى. */
    var qSl = 0, nSl = 0, deckNote = 0;
    /* 📖 **وشرحُ الكتابِ يُعَدُّ بعزوِه** (٢٠٢٦-٠٩-١٧): شريحةُ شرحٍ عزوُها
       «مكتبة الوزارة» لا «الدفتر» — فيُعلَم أنّ متنَ الكتابِ بلغَ العرضَ،
       وأنّه لم يُنسَب إلى الدفتر. */
    var shSl = 0, deckSh = 0;
    /* ============================================================
       🚫 **ولا تدخل بطاقةُ درسٍ في عرضِ درسٍ آخر** (شكوى المالك ٢٠٢٦-٠٩-١٥:
       «أنا في فهمٍ واستيعابِ سورةِ الروم فظهرت لي القاعدة: لا تعذليه!!»)
       ============================================================
       يُقابَل عنوانُ كلِّ شريحةٍ بأسماءِ **بقيّةِ دروسِ القائمة**، فإن
       حملَ عرضُ درسٍ عنوانَ درسٍ آخرَ بتمامِه فذاك تسرُّبٌ يُعَدُّ بعينه. */
    var leak = [], ready = [];
    /* 🎯 **والمواضيعُ تُجرَد كلُّها**: الاختيارُ خطوتان (الموضوعُ ثمّ
       التناول)، فقائمةُ التناولِ لا تحمل إلّا تناولاتِ موضوعِها —
       فلو وُقِفَ على الأولى لفاتَ أكثرُ الدروس. */
    var uSel = document.querySelector('#pk-unit');
    var units = uSel ? [].slice.call(uSel.options).map(function (o) { return o.value; }) : [''];
    var pairs = [];
    for (var ui = 0; ui < units.length; ui++) {
      if (uSel) {
        uSel = document.querySelector('#pk-unit');
        uSel.value = units[ui]; uSel.dispatchEvent(new Event('change', { bubbles: true }));
        await wait(700);
      }
      var ls0 = document.querySelector('#pk-lesson');
      if (!ls0) continue;
      [].slice.call(ls0.options).forEach(function (o) { pairs.push({ u: units[ui], v: o.value, t: o.text }); });
    }
    for (var i = 0; i < pairs.length; i++) {
      if (uSel && pairs[i].u) {
        uSel = document.querySelector('#pk-unit');
        if (uSel.value !== pairs[i].u) { uSel.value = pairs[i].u; uSel.dispatchEvent(new Event('change', { bubbles: true })); await wait(600); }
      }
      sel = document.querySelector('#pk-lesson');
      if (!sel) continue;
      sel.value = pairs[i].v; sel.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(320);
      var nm = pairs[i].t.replace(/\s+/g, ' ').trim().slice(0, 40);
      var all = document.querySelector('#bc-all');
      if (all) { all.click(); await wait(180); }
      var b = document.querySelector('#deck-open');
      if (!b) { noBtn.push(nm); continue; }
      CAP = '';
      var before = (window.__ERR || []).length;
      b.click();
      await wait(650);
      var e = (window.__ERR || []).slice(before);
      var msg = ((document.querySelector('#deck-msg') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      if (e.length) { err.push(nm + ' → ' + e.join(' ; ')); continue; }
      if (!deckHtml() || deckHtml().length < 3000) { noQ.push(nm + ' → ' + msg.slice(0, 60)); continue; }
      ok++;
      /* 🎞️ **والعرضُ الجاهزُ يُعَدُّ على حدة** (أمرُ المالك ٢٠٢٦-٠٩-٢٣): غلافُه ومتنُه
         صورُ ملفِّه، فلا تُطلَب فيه أجزاءُ العرضِ المولَّد. */
      if (/class="slide bp[ -]/.test(deckHtml())) { ready.push(nm); continue; }
      built++;
      PARTS.forEach(function (pt, k) { if (pt[1](deckHtml())) tally[k]++; });
      (function () {
        var qs = deckHtml().match(/<section class="slide tpl-q [^>]*>/g) || [];
        var wn = qs.filter(function (t) { return /data-note="[^"]+"/.test(t); }).length;
        qSl += qs.length; nSl += wn; if (wn) deckNote++;
        var sh = (deckHtml().match(/class="cite">[^<]*مكتبة الوزارة[^<]*</g) || []).length;
        shSl += sh; if (sh) deckSh++;
      }());
      (function () {
        /* ⚖️ **والمقصودُ بطاقاتُ الكتابِ وحدَها** (`tpl-book`): وأمّا
           عنوانُ الغلافِ واسمُ موضوعِ المذكّرةِ فاسمُ نصِّ الدرسِ نفسِه
           («قرآن الفجر» لتناولاتِه) — فعَدُّه تسرُّبًا خطأٌ بيّن. */
        var titles = (deckHtml().match(/class="slide tpl-book[\s\S]{0,400}?<h2>[^<]{8,80}<\/h2>/g) || [])
          .map(function (t) { return (/<h2>([^<]+)<\/h2>/.exec(t) || [])[1] || ''; })
          .map(function (t) { return t.replace(/\s+/g, ' ').trim(); });
        var mine = nm.replace(/\s+/g, ' ').trim();
        pairs.forEach(function (q) {
          var o2 = q.t.replace(/\s+/g, ' ').trim();
          if (o2.length < 8 || o2 === mine || mine.indexOf(o2) >= 0 || o2.indexOf(mine) >= 0) return;
          if (titles.indexOf(o2) >= 0) leak.push(mine + ' ← ' + o2);
        });
      }());
      var slides = (deckHtml().match(/<section class="slide/g) || []).length;
      if (slides < 4) thin.push(nm + ' (' + slides + ' شرائح)');
      /* ⚖️ **ولا يُعَدُّ كلُّ نجمتَين عيبًا**: ` ** ` و` *** ` فاصلا شطرَي
         البيتِ في المذكّرة (١٩ موضعًا) — والعيبُ **توكيدٌ لم يُعرَب**:
         نجمتانِ بلا ثالثةٍ، بلا فراغٍ داخليٍّ، ونصُّه قصيرٌ كالتوكيد. */
      /* ⚑ **والوسمُ يُبدَّل بسطرٍ لا بفراغ**: خانتانِ متجاورتانِ تنتهي
         أولاهما بنجمتَين وتبدأ الأخرى بهما ليستا زوجًا — وإنّما لصقَهما
         نزعُ الوسمِ (زلّةُ السائقِ نفسِه، لا عيبٌ في المنصّة). */
      if (/(^|[^*])\*\*\S[^*\n]{0,60}\S\*\*([^*]|$)/.test(deckHtml().replace(/<[^>]*>/g, '\n'))) {
        err.push(nm + ' → توكيدٌ لم يُعرَب في الشرائح');
      }
    }
    say('دروس=' + pairs.length + ' | ✅ يُبنى=' + ok + ' | أداةٌ أخرى=' + noBtn.length +
        ' | ⛔ لا يُبنى=' + noQ.length + ' | ⛔ خطأ=' + err.length + ' | ⚠️ عرضٌ نحيف=' + thin.length);
    noQ.forEach(function (x) { say('  ⛔ ' + x); });
    err.forEach(function (x) { say('  ⛔ ' + x); });
    thin.slice(0, 10).forEach(function (x) { say('  ⚠️ ' + x); });
    if (ready.length) say('🎞️ عرضٌ جاهز: ' + ready.length + ' → ' + ready.join(' · '));
    say((leak.length ? '⛔' : '✅') + ' بطاقةُ درسٍ في عرضِ غيرِه: ' + leak.length +
        (leak.length ? ' → ' + leak.slice(0, 4).join(' · ') : ''));
    /* 🧩 أجزاءُ العرضِ: كم درسًا حملَ كلَّ جزءٍ من كم بُنِيَ */
    if (built) PARTS.forEach(function (pt, k) {
      say('  ' + (tally[k] === built ? '✅' : (tally[k] ? '⚠️' : '⛔')) +
          ' ' + pt[0] + ' — ' + tally[k] + ' من ' + built);
    });
    say((nSl ? '✅' : '⛔') + ' 📝 نوتةُ المعلّمِ في الشرائح: ' + nSl + ' من ' + qSl +
        ' شريحةِ سؤالٍ · وفي ' + deckNote + ' من ' + built + ' عرضًا');
    say('📖 شرحُ الكتابِ في الشرائح: ' + shSl + ' شريحةً · في ' + deckSh + ' عرضًا');
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
