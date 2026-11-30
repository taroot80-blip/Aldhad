(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  var CAP = '';
  /* ⚑ **والعرضُ صار في إطارٍ داخلَ الصفحةِ لا في نافذةٍ** (أمرُ المالك
     ٢٠٢٦-٠٩-٢٠) — فنصُّه يُقرأُ من `FrsanLastDeck`، والالتقاطُ من
     `window.open` يبقى للنسخةِ البديلةِ إن تعذّرَ الإطار. */
  window.open = function () { return { document: { write: function (h) { CAP = h; }, close: function () {} }, focus: function () {} }; };
  function deckHtml() { return CAP || window.FrsanLastDeck || ''; }
  /* ============================================================
     📐 L4/رحلة ٣-ج: **العرضُ يتكيّف ولا يُقَصّ**
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٥: «الجوابُ قلنا يلائمُ الشاشة، انظرْ كيف
     ظهرَ مقصوصًا!!» — ومعه صورةُ شاشةٍ قُصَّ فيها المتنُ من الجانبَين.

     **والعلّةُ كانت في منشأِ التصغير**: يُوسَّع الغلافُ إلى `100/k` ثمّ
     يُصغَّر عن **وسطِه** — والعرضُ من اليمينِ لليسار، فالصندوقُ الموسَّعُ
     يمتدُّ يسارًا خارجَ الشاشة، والتصغيرُ عن الوسطِ يُبقيه مزاحًا فيُقَصُّ
     من الجانبَين. ✅ والصوابُ التصغيرُ عن **أعلى اليمين**.

     ⛔ **وحارسُ الشيفرةِ لا يكفي** (قاعدةُ المستودَع): فههنا **يُبنى
     العرضُ ويُفتَح في إطارٍ بمقاسِ هاتف**، وتُقاس حدودُ متنِ كلِّ شريحةٍ
     بحدودِ وعائها — فإن خرجَ حرفٌ عن الوعاءِ بانَ بالعدد. */
  (async function () {
   try {
    await wait(2400);
    location.hash = '#tool/slides'; await wait(2600);
    var b = document.querySelector('#deck-open');
    if (!b) { say('⛔ لا زرَّ عرضٍ'); say('DONE'); return; }
    b.click(); await wait(1200);
    if (!deckHtml() || deckHtml().length < 3000) { say('⛔ لم يُبنَ العرض'); say('DONE'); return; }

    /* إطارٌ بمقاسِ هاتفٍ — وهو أضيقُ ما يُعرَض عليه، فإن سَلِمَ سَلِمَ ما فوقَه */
    var SIZES = [[390, 844], [768, 1024], [1920, 1080]];
    for (var s = 0; s < SIZES.length; s++) {
      var W = SIZES[s][0], H = SIZES[s][1];
      var fr = document.createElement('iframe');
      fr.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:' + W + 'px;height:' + H + 'px';
      document.body.appendChild(fr);
      fr.contentDocument.open(); fr.contentDocument.write(deckHtml()); fr.contentDocument.close();
      await wait(1400);
      var D = fr.contentDocument, Wn = fr.contentWindow;
      var slides = [].slice.call(D.querySelectorAll('.slide'));
      var nx = D.getElementById('next');
      var cut = [], over = [], fitted = 0, seen = 0;
      for (var i = 0; i < Math.min(slides.length, 14); i++) {
        var cur = D.querySelector('.slide.on');
        if (cur) {
          seen++;
          var wrap = cur.querySelector('.body-wrap'), inn = wrap && wrap.querySelector('.fitin');
          if (wrap && inn) {
            var a = inn.getBoundingClientRect(), c = wrap.getBoundingClientRect();
            if (inn.style.transform) fitted++;
            /* ⛔ ولا يخرج المتنُ عن وعائه يمينًا ولا يسارًا (هامشُ بكسلٍ للتقريب) */
            if (a.left < c.left - 1 || a.right > c.right + 1) {
              cut.push('ش' + (i + 1) + ' [' + Math.round(a.left - c.left) + ',' + Math.round(a.right - c.right) + ']');
            }
          }
          /* ⛔ ولا تمريرَ أفقيًّا في الصفحةِ كلِّها */
          if (D.documentElement.scrollWidth > W + 1) over.push('ش' + (i + 1) + '=' + D.documentElement.scrollWidth);
        }
        if (nx) { nx.click(); await wait(220); }
      }
      say((cut.length ? '⛔' : '✅') + ' ' + W + 'px — متنٌ قُصَّ: ' + cut.length + (cut.length ? ' → ' + cut.slice(0, 4).join(' · ') : '') +
          ' · صُغِّرَ ' + fitted + ' من ' + seen);
      /* 📖 **وصورةُ صفحةِ الكتابِ تُفتَح فعلًا لا تُرسَم وحدَها** (شكوى
         المالك ٢٠٢٦-٠٩-١٥: «لم تنفتحْ صفحةُ الدرس») — يُنقَر الزرُّ
         ويُنتظَر تحميلُ الصورةِ ويُقاس عرضُها الطبيعيّ: صفرٌ = لم تُحمَّل. */
      if (s === 0) {
        var bk = D.getElementById('bok');
        if (!bk) say('  ⚖️ لا زرَّ كتابٍ لهذا الدرس');
        else {
          bk.click(); await wait(200);
          var im = D.getElementById('bkv-i');
          if (!im) say('  ⛔ لا صورةَ في لوحِ الكتاب');
          else {
            for (var t2 = 0; t2 < 25 && !(im.complete && im.naturalWidth); t2++) await wait(200);
            say('  ' + (im.naturalWidth ? '✅' : '⛔') + ' صورةُ صفحةِ الكتابِ حُمِّلت: ' +
                (im.naturalWidth ? im.naturalWidth + '×' + im.naturalHeight : 'لم تُحمَّل → ' + (im.getAttribute('src') || '').slice(-60)));
          }
        }
      }
      if (over.length) say('  ⛔ تمريرٌ أفقيٌّ: ' + over.slice(0, 3).join(' · '));
      /* ============================================================
         ↶➕ **ولا يُفسَد العرضُ بلا رجعة** (ملاحظةُ رئيسِ القسم ٢٠٢٦-٠٩-١٥:
         «إذا أفسدتَه تراجَعْ عن خطواتِ التعديلِ خطوةً خطوة… بل أردتُ
         إضافةَ سؤالٍ ومنعني»)
         ============================================================
         ⚖️ **والقياسُ من المخرَج**: يُفسَد متنُ شريحةٍ فعلًا، ثمّ يُضغَط ↶
         ويُقارَن النصُّ بأصلِه؛ ثمّ يُضغَط ➕ فتُعَدُّ الشرائحُ ويُقرأ مخزنُ
         التعديلِ أفيه بابُ `add` أم لا. */
      /* ⛔ **وزرُّ ➕ خرجَ من العرضِ** (أمرُ المالك ٢٠٢٦-٠٩-١٩: «التعديلُ في
         العرضِ فقط التعديلاتُ الفنّيّةُ مثل حجمِ الخطّ») — فبابُ الزيادةِ
         «➕ أضفْ سؤالًا» في دفترِ التحضير، وتقيسه رحلةُ ١٩. */
      if (s === 0) {
        var ed = D.getElementById('edt'), un = D.getElementById('undo');
        say((ed && un ? '  ✅' : '  ⛔') + ' ✏️↶ زرّا التحريرِ والتراجع');
        say((!D.getElementById('addq') ? '  ✅' : '  ⛔') + ' ⛔ ولا زرَّ زيادةِ سؤالٍ في العرض (أمرُه ٠٩-١٩)');
        if (ed && un) {
          say((un.disabled ? '  ✅' : '  ⛔') + ' ↶ رمادٌ قبل أيِّ تعديل');
          var cur0 = D.querySelector('.slide.on') || D.querySelectorAll('.slide')[0];
          var wrap = cur0.querySelector('.body-wrap');
          var was = wrap ? wrap.innerHTML : '';
          ed.click(); await wait(300);
          if (wrap) {
            /* إفسادٌ بعد أن تُلتقط صورةُ الأصلِ عند دخولِ التحرير */
            D.dispatchEvent(new Wn.Event('beforeinput', { bubbles: true }));
            wrap.innerHTML = '<h2>أفسدتُه</h2>';
            await wait(320);
          }
          var spoiled = wrap && wrap.innerHTML !== was;
          say((spoiled ? '  ✅' : '  ⚠️') + ' أُفسِدَ متنُ الشريحةِ قصدًا');
          say((!un.disabled ? '  ✅' : '  ⛔') + ' ↶ صارَ قابلًا للضغطِ بعد التعديل');
          un.click(); await wait(400);
          say((wrap && wrap.innerHTML === was ? '  ✅' : '  ⛔') + ' ↶ ردَّ الشريحةَ إلى أصلِها');
          if (D.querySelector('.deck.edit')) { ed.click(); await wait(300); }
        }
      }
      /* ============================================================
         📄▦ **وعرضُ المعلّمِ الخاصُّ · والجدولُ متوسِّط** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
         ============================================================
         ⚖️ **قياسٌ من المخرَج**: يُحفَظ ملفُّ HTML في سجلِّ الدرسِ ثمّ يُعادُ
         بناءُ العرضِ فتُعَدُّ شريحتُه ويُقرأ `srcdoc` — فإن غابَ فالملفُّ
         محفوظٌ ولا يُرى. وجدولُ الشريحةِ يُقاس موضعُه من وعائه. */
      if (s === 0) {
        var tb = D.querySelector('table.nb-grid');
        if (!tb) say('  ⚖️ لا جدولَ في شرائحِ هذا الدرس');
        else {
          /* ⚑ **وتُقاس على شريحتِها المعروضة**: الشرائحُ مطويّةٌ إلّا واحدةً،
             والمطويّةُ عرضُها صفرٌ — فقياسُها عليها لا معنى له. */
          /* ⚑ **وتُقاس على شريحتِها بعد أن تُعرَض**: الشرائحُ مطويّةٌ إلّا
             واحدةً، والمطويّةُ عرضُها صفرٌ. والمرجعُ **الشريحةُ** لا وعاءُ
             المتن — فالمقصودُ وسطُ الصفحةِ التي يراها الطالب. */
          var sl0 = tb.closest('.slide');
          if (sl0) { sl0.style.display = 'flex'; sl0.style.visibility = 'visible'; }
          await wait(300);
          /* ⚖️ **والمرجعُ وعاؤه لا الشريحة**: الشريحةُ تُصغَّر بتحويلٍ عن
             أعلى اليمين (`fit`)، فقياسُ المركزِ عليها يخلط الإزاحةَ
             بالتصغير. والمقصودُ: أيستوي الجدولُ في عمودِ المتنِ أم يميل؟ */
          var gw = tb.parentElement;
          var rt = tb.getBoundingClientRect(), pr = gw.getBoundingClientRect();
          var off = (rt.left + rt.width / 2) - (pr.left + pr.width / 2);
          var mid = Math.abs(off) <= Math.max(4, pr.width * 0.02);
          /* ⚖️ **والتوسيطُ يُقاس حين يسَعُه عمودُه**: جدولٌ أعرضُ من عمودِه
             يُمرَّر أفقيًّا ولا معنى لتوسيطِه — فيُخبَر عنه ولا يُحكَم. */
          var fits = rt.width <= pr.width + 2;
          say((pr.width < 40 ? '  ⚖️' : !fits ? '  ⚖️' : (mid ? '  ✅' : '  ⛔')) +
              ' ▦ الجدولُ متوسِّطُ عمودِه — إزاحةُ مركزِه ' + Math.round(off) + 'بكسل · عرضُه ' +
              Math.round(rt.width) + ' وعمودُه ' + Math.round(pr.width) +
              (fits ? '' : ' (أعرضُ من عمودِه فيُمرَّر)'));
          if (sl0) { sl0.style.display = ''; sl0.style.visibility = ''; }
        }
      }
      fr.remove();
    }
    /* ============================================================
       ✅ **والجوابُ أكبرُ من سؤالِه بعد الكشف** (زلّةُ ٢٠٢٦-٠٩-١٦)
       ============================================================
       كان حجمُ الجوابِ مسمًّى على `<b>` لأنّ الجوابَ كلَّه كان `<b>`.
       فلمّا صار `b` **تظليلَ المفتاحِ وحدَه** خرج الجوابُ بحجمِ الجذرِ
       (١٦ بكسلًا) والمفتاحُ وحدَه عملاقًا — **ولم يمسكْه حارسُ نصٍّ**
       لأنّ القاعدةَ كانت موجودةً في الشيفرة.
       ⛑ **فيُقاس المرسومُ**: تُكشَف إجابةٌ حقيقيّةٌ ثمّ يُقرأ حجمُ خطِّها
       المحسوبُ — فلا يكفي أن تُوجَدَ قاعدةٌ في النمط. */
    /* ⚑ وإطارٌ خاصٌّ بالقياسِ: إطاراتُ المقاساتِ تُنزَع بعد كلِّ دورة */
    var mf = document.createElement('iframe');
    mf.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:1600px;height:900px';
    document.body.appendChild(mf);
    mf.contentDocument.open(); mf.contentDocument.write(deckHtml()); mf.contentDocument.close();
    await wait(1200);
    (function () {
      var D2 = mf.contentDocument, W2 = mf.contentWindow;
      var q2 = [].slice.call(D2.querySelectorAll('.tpl-q')).filter(function (x) { return x.querySelector('.ans'); })[0];
      if (!q2) { say('⚖️ لا مشهدَ سؤالٍ بجوابٍ في هذا الدرس'); return; }
      q2.classList.add('on'); q2.setAttribute('data-st', '2');
      function fs(el) { return el ? Math.round(parseFloat(W2.getComputedStyle(el).fontSize)) : 0; }
      var aBox = q2.querySelector('.ans'), qTx = q2.querySelector('.q');
      var aPx = fs(aBox), qPx = fs(qTx), root = fs(D2.body);
      say((aPx > root + 6 ? '✅' : '⛔') + ' ✅ حجمُ الجوابِ المرسومُ ' + aPx +
          'px (حجمُ الجذرِ ' + root + 'px) — والجوابُ لا يُترَك لحجمِ الجذر');
      say((aPx > qPx ? '✅' : '⛔') + ' ✅ والكشفُ يقلب التكوين: جوابٌ ' + aPx + 'px > سؤالٌ ' + qPx + 'px');
      /* ✒️ والخطّانِ كما أمرَ المالك: Amiri للآيةِ وTajawal للسؤال —
         ⚖️ **والتعليمةُ (`.plain`) بخطِّ الواجهة** (قرارُه الرابع ٢٠٢٦-٠٩-١٦):
         فالنصُّ المتلوُّ يُسأل عنه ما لم يكن تعليمة، والتعليمةُ تُسأل عن Tajawal. */
      var nz = q2.querySelector('.nass:not(.plain)');
      if (nz) say((/Amiri/.test(W2.getComputedStyle(nz).fontFamily) ? '✅' : '⛔') +
        ' ✒️ خطُّ النصِّ المتلوِّ Amiri');
      var np = q2.querySelector('.nass.plain');
      if (np) say((/^"?Markazi Text/.test(W2.getComputedStyle(np).fontFamily) ? '✅' : '⛔') +
        ' ✒️ والتعليمةُ قبلَ السؤالِ بخطِّ الواجهة Markazi Text');
      if (qTx) say((/^"?Markazi Text/.test(W2.getComputedStyle(qTx).fontFamily) ? '✅' : '⛔') +
        ' ✒️ وخطُّ السؤالِ Markazi Text');
    }());
    mf.remove();
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
