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
     L4/رحلة ١٩: أماكنُ التعديلِ بعدَ توحيدِها (أمرُ المالك ٢٠٢٦-٠٩-١٩)
     ============================================================
     ثلاثُ شكاوى في رسالةٍ واحدة:
     ① «عدّلتُ على العرضِ من داخلِه، ثمّ خرجتُ وعدتُ فوجدتُ تعديلاتي
        حُذِفت!!!» — والعلّةُ بصمةُ الشريحة: كانت تُحفَظ **بصمةَ ما بعدَ
        التحرير**، وتُقارَن عند الفتحِ ببصمةِ **الأصل**، فتختلفان فيسقط.
     ② «تعديلُ الدفترِ فقط في قسمِ الكتابِ والدفتر، فأستطيعُ تعديلَ كلِّ
        أجزائها» — فالخاناتُ أربعٌ لا واحدة.
     ③ «زرٌّ يقسم الشاشةَ وفي النصفِ الآخرِ يفتحُ المذكّرةَ المصوّرة».

     ⚖️ **ولا يمسكُ ① حارسُ شيفرةٍ**: كلُّ قطعةٍ صحيحةٌ وحدَها، والعطبُ
     في **دورةِ حياةٍ** تمتدُّ بين فتحتَين — فلا يُقاس إلّا بمتصفّحٍ
     يُحرِّرُ ثمّ يُغلِقُ ثمّ يعود.
     ⚑ **والعودةُ إعادةُ تحميلِ العرضِ نفسِه**: مصدرُ الشرائحِ واحدٌ
     (المولِّدُ يبنيها من مخزنِ التحضير)، فإعادةُ كتابةِ `CAP` في الإطارِ
     هي عينُ «خرجتُ وعدتُ» — والخزينُ أصلٌ واحدٌ فيُقرَأ كما هو.
     ============================================================ */
  (async function () {
   try {
    await wait(2400);

    /* ══════════ ① العرضُ: تعديلٌ فنّيٌّ يبقى بعد العودة ══════════ */
    location.hash = '#tool/slides'; await wait(2800);
    /* ⚑ **ويُختار تناولٌ له أسئلة**: أوّلُ التناولاتِ قد يكون «القراءة» —
       نصًّا بلا سؤالٍ، فلا شريحةَ `.q` يُجرَّب عليها الردُّ إلى التنظيم. */
    var selQ = document.querySelector('#pk-lesson');
    var qOpt = selQ ? [].slice.call(selQ.options).filter(function (x) { return /الفهم|ثروة|السلامة|التذوق/.test(x.textContent); })[0] : null;
    if (qOpt) { selQ.value = qOpt.value; selQ.dispatchEvent(new Event('change', { bubbles: true })); await wait(2400); }
    var ob = document.querySelector('#deck-open');
    if (!ob) { say('⛔ لا زرَّ عرضٍ'); say('DONE'); return; }
    ob.click(); await wait(1400);
    if (!deckHtml() || deckHtml().length < 3000) { say('⛔ لم يُبنَ العرض'); say('DONE'); return; }

    /* ⛔ وزرُّ ➕ خرجَ من الهامشِ — العرضُ للتعديلِ الفنّيِّ وحدَه */
    say((deckHtml().indexOf('id="addq"') < 0 ? '✅' : '⛔') + ' هامشُ العرضِ بلا زرِّ زيادةِ سؤال');
    say((deckHtml().indexOf('data-fs="1"') >= 0 ? '✅' : '⛔') + ' وفيه حجمُ الخطِّ — وهو التعديلُ الفنّيّ');

    function frame() {
      var fr = document.createElement('iframe');
      fr.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:1400px;height:820px';
      document.body.appendChild(fr);
      fr.contentDocument.open(); fr.contentDocument.write(deckHtml()); fr.contentDocument.close();
      return fr;
    }
    var fr1 = frame(); await wait(1800);
    var D = fr1.contentDocument;
    /* شريحةٌ ليست سؤالًا — فهي التي لا ينزل متنُها إلى مخزنِ التحضير،
       وعليها وقعت الشكوى: لا يحفظها إلّا سجلُّ التعديلِ ببصمتِه. */
    var slides = [].slice.call(D.querySelectorAll('.slide'));
    var target = slides.filter(function (s) { return s.getAttribute('data-qi') == null && s.querySelector('.body-wrap'); })[0];
    if (!target) { say('⛔ لا شريحةَ غيرَ سؤالٍ في هذا العرض'); }
    else {
      var idx = slides.indexOf(target);
      /* ⚑ **ويُمشى إليها حتّى تصيرَ هي المعروضة** — لا بعددِ الضغطات:
         `fwd()` على شريحةِ سؤالٍ تكشف الجوابَ أوّلًا ثمّ تنتقل، فعدُّ
         الضغطاتِ يقف على غيرِها فيُحفَظ التعديلُ بمفتاحٍ ليس مفتاحَها. */
      for (var n = 0; n < 60 && D.querySelector('.slide.on') !== target; n++) {
        D.getElementById('next').click(); await wait(80);
      }
      if (D.querySelector('.slide.on') !== target) { say('⚖️ لم نبلغِ الشريحةَ المقصودة'); }
      D.getElementById('edt').click(); await wait(400);
      var MARK = 'تعديلي٤٢٧';
      var w = target.querySelector('.body-wrap');
      w.insertBefore(D.createTextNode(MARK + ' '), w.firstChild);
      /* وزرٌّ فنّيٌّ يستدعي الحفظَ — كما يقع عند كلِّ ضغطةٍ في اللوح */
      D.querySelector('#edb [data-fs="1"]').click(); await wait(500);
      var keys = [];
      try { for (var j = 0; j < fr1.contentWindow.localStorage.length; j++) {
        var k = fr1.contentWindow.localStorage.key(j);
        if (k.indexOf('frsan-deck-edit:') === 0) keys.push(k); } } catch (e) {}
      say((keys.length ? '✅' : '⛔') + ' التعديلُ كُتِبَ في خزينِ الجهاز (' + keys.join(' · ') + ')');
      var rec = null;
      try { rec = JSON.parse(fr1.contentWindow.localStorage.getItem(keys[0]) || 'null'); } catch (e) {}
      var one = rec && rec[String(idx)];
      say((one && one.src != null ? '✅' : '⛔') + ' ومعه بصمةُ الأصلِ (src) لا بصمةُ ما حُرِّرَ وحدَها');

      /* ============================================================
         🎨📌↕⬒ **أدواتُ البوربوينت** (أمرُه ٢٠٢٦-٠٩-٢٠: «طوِّرْ تعديلَ العرضِ
         لأنّه ما زال بدائيًّا، فأريده كالبوربوينت بالضبطِ إلى حدٍّ ما»)
         ============================================================ */
      ['data-fc', 'data-tb', 'data-lh', 'data-va'].forEach(function (k) {
        say((D.querySelector('#edb [' + k + ']') ? '✅' : '⛔') + ' زرُّ ' + k + ' في لوحِ التحرير');
      });
      say((D.querySelector('#edb [data-cmd="insertOrderedList"]') ? '✅' : '⛔') + ' وقائمةٌ مرقَّمة');
      say((deckHtml().indexOf('insertText') >= 0 && deckHtml().indexOf('clipboardData') >= 0 ? '✅' : '⛔') +
          ' 📋 واللصقُ يُجرَّد من تنسيقِ وورد');
      {
        /* ⚑ ويُعاد إلى أوّلِ العرضِ أوّلًا — فالمشيُ السابقُ بلغَ آخرَه */
        for (var p4 = 0; p4 < 40 && D.querySelector('.slide.on') !== D.querySelectorAll('.slide')[0]; p4++) {
          D.getElementById('prev').click(); await wait(70);
        }
        var qs2 = null, qw2 = null;
        for (var t4 = 0; t4 < 14; t4++) {
          var c4 = D.querySelector('.slide.on');
          if (c4 && c4.querySelector('.q') && c4.querySelector('.body-wrap')) { qs2 = c4; qw2 = c4.querySelector('.body-wrap'); break; }
          D.getElementById('next').click(); await wait(300);
        }
        if (!qw2) say('  ⚖️ لا شريحةَ سؤالٍ لتجربةِ الأدوات');
        else {
          if (!D.querySelector('.deck.edit')) { D.getElementById('edt').click(); await wait(300); }
          D.querySelector('#edb [data-tb]').click(); await wait(600);
          var tbx = qs2.querySelector('.tbox');
          say((tbx ? '✅' : '⛔') + ' 📌 صندوقُ نصٍّ حرٌّ أُنشئ في الشريحة');
          if (tbx) {
            var gg = tbx.querySelector('.tbox-g');
            say((gg && fr1.contentWindow.getComputedStyle(gg).display !== 'none' ? '✅' : '⛔') +
                '  ومقبضُه ظاهرٌ في التحريرِ وحدَه');
            var p0 = tbx.style.insetInlineStart;
            gg.dispatchEvent(new fr1.contentWindow.PointerEvent('pointerdown', { bubbles: true, clientX: 400, clientY: 300 }));
            D.dispatchEvent(new fr1.contentWindow.PointerEvent('pointermove', { bubbles: true, clientX: 620, clientY: 460 }));
            D.dispatchEvent(new fr1.contentWindow.PointerEvent('pointerup', { bubbles: true }));
            await wait(400);
            say((tbx.style.insetInlineStart !== p0 && /%$/.test(tbx.style.insetInlineStart) ? '✅' : '⛔') +
                '  ويُسحَب، وموضعُه نسبةٌ لا بكسل (' + p0 + ' ← ' + tbx.style.insetInlineStart + ')');
          }
          D.querySelector('#edb [data-va]').click(); await wait(400);
          say((qw2.style.justifyContent === 'center' ? '✅' : '⛔') + ' ⬒ وموضعُ المتنِ في الشريحةِ تبدّل');
        }
      }

      /* 📄 **ولوحُ الدفترِ المصوَّرِ نصفَ الشاشةِ داخلَ العرض** (أمرُه ٢٠٢٦-٠٩-٢٠) */
      var nbB = D.getElementById('nbd');
      say((nbB ? '✅' : '⚖️') + ' 📄 زرُّ الدفترِ المصوَّرِ في هامشِ العرض');
      if (nbB) {
        var dk0 = D.querySelector('.deck'), w0d = Math.round(dk0.getBoundingClientRect().width);
        nbB.click(); await wait(900);
        var pnl = D.getElementById('nbv');
        say((pnl && !pnl.hidden && D.body.classList.contains('nb-on') ? '✅' : '⛔') + '  واللوحُ انفتح والعرضُ انزاح');
        var w1d = Math.round(dk0.getBoundingClientRect().width);
        say((w1d < w0d * 0.6 ? '✅' : '⛔') + '  وصارتِ الشرائحُ نصفًا: ' + w0d + ' ← ' + w1d);
        var nim = D.getElementById('nbv-i');
        for (var t5 = 0; t5 < 25 && nim && !nim.naturalWidth; t5++) await wait(200);
        say((nim && nim.naturalWidth > 300 ? '✅' : '⛔') + '  والصورةُ حُمِّلت (' + (nim ? nim.naturalWidth + '×' + nim.naturalHeight : '—') + ')');
        nbB.click(); await wait(600);
        say((D.getElementById('nbv').hidden && !D.body.classList.contains('nb-on') ? '✅' : '⛔') + '  ويُغلَق فيرجع العرضُ كاملًا');
      }

      /* 🔁 «خرجتُ وعدتُ» — يُعاد بناءُ العرضِ من مصدرِه نفسِه */
      fr1.remove();
      var fr2 = frame(); await wait(1800);
      var back = (fr2.contentDocument.body.textContent || '').indexOf(MARK) >= 0;
      say((back ? '✅' : '⛔') + ' وبعدَ الخروجِ والعودةِ التعديلُ باقٍ في الشريحة');
      fr2.remove();

      /* ⚑ **وتجربةُ الردِّ في إطارٍ خاصٍّ بها**: تمحو سجلَّ هذا الدرسِ كلَّه،
         فلو سبقت تجربةَ العودةِ لمحت تعديلَها الذي تنتظره. */
      var fr3 = frame(); await wait(1800);
      var D = fr3.contentDocument;
      /* ↺ **وردُّ الشريحةِ إلى تنظيمِها** (أمرُ المالك ٢٠٢٦-٠٩-٢٠: «هذه
         الأمورُ الفنّيّةُ عدِّلْ حتّى الشرائحَ التي عدّلتُ عليها يدويًّا،
         فأرجِعْها منظَّمة») — يُفسَد متنُ شريحةِ سؤالٍ إفسادًا يُسقِط بنيتَها،
         ثمّ يُضغَط ↺ فتعود مولَّدةً ويسقط تعديلُها المحفوظ. */
      var rsBtn = D.querySelector('#edb [data-reset]');
      say((rsBtn ? '✅' : '⛔') + ' ↺ زرُّ إعادةِ التنظيمِ في لوحِ التحرير');
      if (rsBtn) {
        var qs = null, qw = null;
        for (var t3 = 0; t3 < 10; t3++) {
          var cur3 = D.querySelector('.slide.on');
          if (cur3 && cur3.querySelector('.q') && cur3.querySelector('.body-wrap')) { qs = cur3; qw = cur3.querySelector('.body-wrap'); break; }
          D.getElementById('next').click(); await wait(300);
        }
        if (!qw) say('  ⚖️ لا شريحةَ سؤالٍ في هذا العرض');
        else {
          if (!D.querySelector('.deck.edit')) { D.getElementById('edt').click(); await wait(300); }
          qw.innerHTML = '<div>نصٌّ ألصقتُه بلا بنية</div>';
          D.querySelector('#edb [data-fs="1"]').click(); await wait(450);
          say((qw.innerHTML.indexOf('ألصقتُه') >= 0 ? '✅' : '⛔') + '  أُفسِدَت بنيةُ الشريحةِ قصدًا');
          D.querySelector('#edb [data-reset]').click(); await wait(600);
          say((qw.innerHTML.indexOf('ألصقتُه') < 0 && qw.querySelector('.fitin') ? '✅' : '⛔') + '  ورجعت مولَّدةً منظَّمة');
          /* ⛔ **ويسقط سجلُّ هذه الشريحةِ وحدَها** لا سجلُّ الدرسِ كلِّه */
          var mR = null, qi3 = [].slice.call(D.querySelectorAll('.slide')).indexOf(qs);
          try { mR = JSON.parse(fr3.contentWindow.localStorage.getItem('frsan-deck-edit:' + fr3.contentWindow.PKEY) || '{}'); } catch (e3) {}
          say((mR && !mR[String(qi3)] ? '✅' : '⛔') + '  وسقطَ سجلُّ هذه الشريحةِ وحدَها (مفتاح ' + qi3 + ')');
          /* والمتنُ المفسَدُ لا يعود بعد إعادةِ الفتح */
          var frR = frame(); await wait(1500);
          say(((frR.contentDocument.body.textContent || '').indexOf('ألصقتُه') < 0 ? '✅' : '⛔') + '  ولم يعُدْ بعد الخروجِ والعودة');
          frR.remove();
        }
      }

      fr3.remove();
    }

    /* ══════════ ①-ب 🃏 الثروةُ اللغويّة: كلمةٌ ظاهرةٌ ومعنًى مستور ══════════
       شكواه ٢٠٢٦-٠٩-٢٠: «دائمًا عندك خللٌ في قسمِ الثروةِ اللغويّة، فلماذا لا
       تميّز السؤالَ من الجواب؟!» — جدولُ المذكّرةِ ورقةُ تمرينٍ فارغة، فكان
       يخرج نصًّا تتراصُّ فيه الكلماتُ بلا معنًى. */
    var sel1 = document.querySelector('#pk-lesson');
    var wOpt = sel1 ? [].slice.call(sel1.options).filter(function (x) { return /ثروة/.test(x.textContent); })[0] : null;
    if (!wOpt) say('⚖️ لا تناولَ ثروةٍ لغويّةٍ في هذا الموضوع');
    else {
      sel1.value = wOpt.value; sel1.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(2400);
      CAP = ''; document.querySelector('#deck-open').click(); await wait(1600);
      var frW = document.createElement('iframe');
      frW.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:1400px;height:820px';
      document.body.appendChild(frW);
      frW.contentDocument.open(); frW.contentDocument.write(deckHtml()); frW.contentDocument.close();
      await wait(1500);
      var DW = frW.contentDocument;
      var wsl = DW.querySelectorAll('.tpl-words');
      say((wsl.length ? '✅' : '⛔') + ' جدولُ المفرداتِ صار بطاقاتٍ (' + wsl.length + ' شريحة)');
      var cN = 0, cM = 0;
      wsl.forEach(function (x) {
        x.querySelectorAll('.wcard').forEach(function (c) {
          cN++;
          var mm = c.querySelector('.wm'), wd = c.querySelector('.wd');
          if (mm && (mm.textContent || '').trim() && (mm.textContent || '').trim() !== '—') cM++;
          /* ⛔ ولا يظهر المعنى قبلَ الكشف */
          if (mm && frW.contentWindow.getComputedStyle(mm).opacity !== '0' && !c.classList.contains('open')) cM = -999;
          if (!wd || !(wd.textContent || '').trim()) cM = -998;
        });
      });
      say((cN ? '✅' : '⛔') + ' بطاقات=' + cN + ' · لها معنًى مستورٌ=' + cM);
      say((cM > 0 && cM === cN ? '✅' : cM > 0 ? '⚠️' : '⛔') + ' والمعنى مأخوذٌ من جوابِ الحصّةِ لا مؤلَّف');
      /* ⛔ ولا يبقى جدولُ مفرداتٍ نصًّا متراصًّا */
      var raw = 0;
      DW.querySelectorAll('.slide:not(.tpl-words) table').forEach(function (tb) {
        if (/ترادف|مرادف|المعنى|معنى|مضادّ|مضاد|جمع|مفرد/.test(tb.textContent || '')) raw++;
      });
      say((raw ? '⚖️' : '✅') + ' جداولُ مفرداتٍ بقيت نصًّا: ' + raw + (raw ? ' (رأسُها ملتبسٌ — ولا يُخمَّن زوجٌ لم يُقرأْ رأسُه)' : ''));
      frW.remove();
    }

    /* ══════════ ② الكتابُ والدفتر: كلُّ الأجزاءِ تُحرَّر ══════════ */
    location.hash = '#tool/book'; await wait(2800);
    var rv = null;
    document.querySelectorAll('[data-nbk][data-act="reveal"]').forEach(function (b) {
      if (!rv && (b.getAttribute('data-nbk') || '').indexOf('tw') === 0) rv = b;
    });
    if (!rv) { say('⛔ لا زرَّ «عايِنْ» للدفتر'); say('DONE'); return; }
    rv.click(); await wait(1800);
    var ed = document.querySelector('[data-nvedit]');
    say((ed ? '✅' : '⛔') + ' زرُّ التحريرِ ✏️ في الدفتر');
    if (ed) {
      ed.click(); await wait(900);
      var row = ed.closest('.nv-q');
      var F = {};
      row.querySelectorAll('.nv-e [data-nvf]').forEach(function (x) { F[x.getAttribute('data-nvf')] = x; });
      ['lead', 'q', 'a', 'note'].forEach(function (f) {
        say((F[f] ? '✅' : '⛔') + ' خانةُ ' + f);
      });
      if (F.q && F.a && F.lead && F.note) {
        var S = 'س٤٢٧', A = 'ج٤٢٧', LD = 'تمهيد٤٢٧', NT = 'نوتة٤٢٧';
        F.q.value = S; F.a.value = A; F.lead.value = LD; F.note.value = NT;
        row.querySelector('[data-nvsave]').click(); await wait(900);
        var t1 = document.body.textContent || '';
        say(([S, A, LD, NT].every(function (x) { return t1.indexOf(x) >= 0; }) ? '✅' : '⛔') +
            ' والأربعةُ ظهرت في وجهِ البندِ بعد الحفظ');
        /* 🔁 وتبقى بعد الخروجِ من الأداةِ والعودةِ إليها — فالمخزنُ واحد */
        location.hash = '#tool/plan'; await wait(900);
        location.hash = '#tool/book'; await wait(2400);
        var rv2 = null;
        document.querySelectorAll('[data-nbk][data-act="reveal"]').forEach(function (b) {
          if (!rv2 && (b.getAttribute('data-nbk') || '').indexOf('tw') === 0) rv2 = b;
        });
        if (rv2) { rv2.click(); await wait(1800); }
        var t2 = document.body.textContent || '';
        say(([S, A, LD, NT].every(function (x) { return t2.indexOf(x) >= 0; }) ? '✅' : '⛔') +
            ' وبقيت بعد الخروجِ والعودة');
      }
    }

    /* ══════════ ③ المذكّرةُ المصوّرةُ نصفَ الشاشة ══════════ */
    var sh = document.querySelector('[data-nbshot]');
    say((sh ? '✅' : '⛔') + ' زرُّ 📄 المذكّرةِ المصوّرةِ على بطاقةِ الحصّة');
    if (sh) {
      sh.click(); await wait(1400);
      var sp = document.getElementById('nb-split');
      say((sp && !sp.hidden ? '✅' : '⛔') + ' واللوحُ انفتح');
      say((document.body.classList.contains('nb-split') ? '✅' : '⛔') + ' والمتنُ انزاحَ فلم يُغطَّ');
      var img = sp && sp.querySelector('img');
      for (var w2 = 0; w2 < 20 && img && !img.naturalWidth; w2++) await wait(300);
      say((img && img.naturalWidth > 300 ? '✅' : '⛔') + ' والصورةُ حُمِّلت فعلًا (' +
          (img ? img.naturalWidth + '×' + img.naturalHeight : 'لا صورة') + ')');
      var half = sp ? Math.round(sp.getBoundingClientRect().width) : 0;
      say((half > innerWidth * 0.35 && half < innerWidth * 0.66 ? '✅' : '⛔') +
          ' وعرضُه نصفُ الشاشةِ تقريبًا (' + half + ' من ' + innerWidth + ')');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await wait(500);
      say((document.getElementById('nb-split').hidden ? '✅' : '⛔') + ' وEsc يُغلِقه');
    }

    /* ══════════ ④ ⛶💾 الزرّانِ العائمانِ في هامشِ المنصّة ══════════
       أمرُه ٢٠٢٦-٠٩-٢٠: «أريد زرَّين عائمَين في هامشِ كلِّ منصّةِ الصاد: زرُّ
       ملءِ الشاشة، وزرُّ حفظٍ للتأكّدِ من حفظِ العملِ الذي أنا فيه». */
    var fb1 = document.getElementById('frsan-ft-full'), fb2 = document.getElementById('frsan-ft-save');
    say((fb1 ? '✅' : '⛔') + ' ⛶ زرُّ ملءِ الشاشةِ عائمٌ في المنصّة');
    say((fb2 ? '✅' : '⛔') + ' 💾 وزرُّ الحفظِ معه');
    if (fb1 && fb2) {
      var c1 = getComputedStyle(fb1), c2 = getComputedStyle(fb2);
      say((c1.position === 'fixed' && c2.position === 'fixed' ? '✅' : '⛔') + ' وهما مثبَّتان لا يمضيان مع الصفحة');
      /* ⛔ **ولا يركب أحدُهما الآخرَ ولا زرَّ الملاحظة** — وهي **صفٌّ لا
         عمود** (٢٠٢٦-٠٩-٢٠) فلا تحتاج هامشًا سفليًّا أطولَ يرفع سقفَ
         الازدحامِ المحسوبَ بالبكسل. */
      var rs = [fb1, fb2, document.getElementById('frsan-fb-float')].filter(Boolean)
        .map(function (b) { return b.getBoundingClientRect(); });
      var clash = 0;
      for (var a1 = 0; a1 < rs.length; a1++) for (var b1 = a1 + 1; b1 < rs.length; b1++) {
        var A = rs[a1], B = rs[b1];
        if (!(A.right <= B.left + 1 || B.right <= A.left + 1 || A.bottom <= B.top + 1 || B.bottom <= A.top + 1)) clash++;
      }
      say((clash === 0 ? '✅' : '⛔') + ' ولا يركب أحدُهما الآخرَ (تقاطعات=' + clash + ')');
      var sameRow = rs.every(function (r) { return Math.abs(r.bottom - rs[0].bottom) < 2; });
      say((sameRow ? '✅' : '⛔') + ' وهي صفٌّ واحدٌ لا عمود — فلا ترفع سقفَ ازدحامِ الصفحة');
      /* 💾 والضغطُ يقول ما جرى — ولا يَعِدُ بما لم يقعْ */
      fb2.click(); await wait(900);
      var msg = document.getElementById('frsan-ft-msg');
      say((msg && (msg.textContent || '').trim() ? '✅' : '⛔') + ' 💾 والضغطُ يُخبِر: «' + ((msg && msg.textContent) || '—').slice(0, 60) + '»');
    }

    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('⛔ ' + (e && e.message)); say('DONE'); }
  }());
}());
