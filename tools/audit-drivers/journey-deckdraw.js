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
     🔴✍️ L4/رحلة ١٢: **الليزرُ والسبّورةُ يُقاسانِ بالبكسل**
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٦: «أريد ليت ليزر أشيرُ به أثناء الشرح… وزرٌّ
     يقسم الشاشةَ نصفَين: نصفٌ عرضُ الدرسِ ونصفٌ سبّورةٌ بيضاءُ مع قلمٍ
     أكتبُ شرحًا يدويًّا عند الحاجة **ويُمسَح لا يُحفَظ**».

     ⛔ **وحارسُ الوجودِ لا يكفي** (قاعدةُ المستودَع): زرٌّ في الشيفرةِ
     لا يشهد أنّ القلمَ يخطُّ ولا أنّ الليزرَ يخبو. **فيُقاس المرسومُ**:
     تُقرأ بكسلاتُ اللوحَين بـ`getImageData` قبلَ الفعلِ وبعدَه.

       ١ — السبّورةُ **نصفُ الشاشةِ لا طبقةٌ فوقها**: يُقاس عرضُ `.deck`
           قبلَ الفتحِ وبعدَه.
       ٢ — **والقلمُ يخطُّ**: تُصطنَع ضغطةٌ وحركةٌ فتُعَدُّ البكسلاتُ
           المرسومة.
       ٣ — **والتراجعُ يرفع الخطَّ كلَّه**، والمسحُ يُبيِّضُ اللوح.
       ٤ — ⛔ **ولا يُحفَظ شيء**: يُقارَن `localStorage` كلُّه قبلَ وبعدَ
           الرسمِ، وتُفتَّش مفاتيحُه عن أثرِ سبّورة.
       ٥ — **والليزرُ يُرسَم بالحركةِ ثمّ يخبو بالسكون**: تُقاس بكسلاتُه
           بعد الحركةِ ثمّ بعد ثانيتَين من السكون. */
  (async function () {
   try {
    await wait(2400);
    location.hash = '#tool/slides'; await wait(2600);
    var b = document.querySelector('#deck-open');
    if (!b) { say('⛔ لا زرَّ عرضٍ'); say('DONE'); return; }
    b.click(); await wait(1200);
    if (!deckHtml() || deckHtml().length < 3000) { say('⛔ لم يُبنَ العرض'); say('DONE'); return; }

    var W = 1600, H = 900;
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:' + W + 'px;height:' + H + 'px';
    document.body.appendChild(fr);
    fr.contentDocument.open(); fr.contentDocument.write(deckHtml()); fr.contentDocument.close();
    await wait(1600);
    var D = fr.contentDocument, Wn = fr.contentWindow;

    function key(k) { D.dispatchEvent(new Wn.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
    /* 🎨 بكسلاتٌ غيرُ شفّافةٍ وغيرُ بيضاء — أي: خطٌّ مرسومٌ فعلًا */
    function inked(cv) {
      if (!cv || !cv.width || !cv.height) return 0;
      var x = cv.getContext('2d'), d;
      try { d = x.getImageData(0, 0, cv.width, cv.height).data; } catch (e) { return -1; }
      var n = 0;
      for (var j = 0; j < d.length; j += 4) {
        if (d[j + 3] > 12 && !(d[j] > 245 && d[j + 1] > 245 && d[j + 2] > 245)) n++;
      }
      return n;
    }
    function snapLS() {
      var m = {};
      try { for (var j = 0; j < Wn.localStorage.length; j++) { var k = Wn.localStorage.key(j); m[k] = Wn.localStorage.getItem(k); } } catch (e) {}
      return m;
    }

    var deck = D.querySelector('.deck');
    var w0 = deck ? Math.round(deck.getBoundingClientRect().width) : 0;

    /* ============ ١ · السبّورةُ نصفُ الشاشة ============ */
    var wbBtn = D.getElementById('wbd');
    say((wbBtn ? '✅' : '⛔') + ' ✍️ زرُّ السبّورةِ في الهامش');
    say((D.getElementById('lzr') ? '✅' : '⛔') + ' 🔴 وزرُّ الليزرِ معه');
    if (!wbBtn) { say('DONE'); return; }

    var LS0 = snapLS();
    wbBtn.click(); await wait(500);
    var wb = D.getElementById('wb');
    var w1 = deck ? Math.round(deck.getBoundingClientRect().width) : 0;
    say((wb && !wb.hidden ? '✅' : '⛔') + ' ✍️ فُتِحتِ السبّورة');
    var half = w1 > 0 && Math.abs(w1 - W / 2) <= W * 0.06;
    say((half ? '✅' : '⛔') + ' 📐 والشاشةُ انقسمت نصفَين — عرضُ العرضِ ' + w0 + ' ← ' + w1 + 'بكسل (المرجوُّ ' + (W / 2) + ')');
    var wbr = wb ? wb.getBoundingClientRect() : null;
    say((wbr && wbr.width > W * 0.4 && wbr.left < 2 ? '✅' : '⛔') +
        ' 📐 والسبّورةُ في النصفِ الأيسرِ — يسارُها ' + (wbr ? Math.round(wbr.left) : '—') +
        ' وعرضُها ' + (wbr ? Math.round(wbr.width) : '—'));
    /* 📐 **والشريحةُ أُعيدَ قياسُها للنصف** — وإلّا خرجَ متنُها عن وعائه */
    var cur = D.querySelector('.slide.on'), wrap = cur && cur.querySelector('.body-wrap');
    var inn = wrap && wrap.querySelector('.fitin');
    if (inn && wrap) {
      var a = inn.getBoundingClientRect(), c = wrap.getBoundingClientRect();
      say((a.left >= c.left - 2 && a.right <= c.right + 2 ? '✅' : '⛔') +
          ' 📐 ومتنُ الشريحةِ لم يُقَصَّ في النصف [' + Math.round(a.left - c.left) + ',' + Math.round(a.right - c.right) + ']');
    }

    /* ============ ٢ · القلمُ يخطُّ ============ */
    var cv = D.getElementById('wbc');
    if (!cv) { say('⛔ لا لوحَ كتابةٍ'); say('DONE'); return; }
    await wait(300);
    var r = cv.getBoundingClientRect();
    function pe(t, x, y) {
      cv.dispatchEvent(new Wn.PointerEvent(t, { pointerId: 1, bubbles: true, cancelable: true,
        clientX: r.left + x, clientY: r.top + y, pointerType: 'mouse', isPrimary: true }));
    }
    var ink0 = inked(cv);
    pe('pointerdown', 60, 60);
    for (var s2 = 1; s2 <= 24; s2++) pe('pointermove', 60 + s2 * 14, 60 + s2 * 9);
    pe('pointerup', 60 + 24 * 14, 60 + 24 * 9);
    await wait(250);
    var ink1 = inked(cv);
    say((ink1 > ink0 + 400 ? '✅' : '⛔') + ' ✍️ القلمُ خطَّ فعلًا — بكسلاتٌ مرسومةٌ ' + ink0 + ' ← ' + ink1);

    /* لونٌ ثانٍ: خطٌّ أحمرُ يُعَدُّ بعينِه */
    var red = D.querySelector('.wb-p[data-wc="#B91C1C"]');
    if (red) {
      red.click(); await wait(80);
      pe('pointerdown', 60, 300);
      for (var s3 = 1; s3 <= 18; s3++) pe('pointermove', 60 + s3 * 16, 300);
      pe('pointerup', 60 + 18 * 16, 300);
      await wait(200);
      var x2 = cv.getContext('2d'), dd = null, reds = 0;
      try { dd = x2.getImageData(0, 0, cv.width, cv.height).data; } catch (e) {}
      if (dd) for (var j2 = 0; j2 < dd.length; j2 += 4) { if (dd[j2] > 140 && dd[j2 + 1] < 90 && dd[j2 + 2] < 90) reds++; }
      say((reds > 200 ? '✅' : '⛔') + ' 🎨 وقلمُ اللونِ الأحمرِ يخطُّ بلونِه — ' + reds + ' بكسلًا أحمر');
    }

    /* ============ ٣ · تراجعٌ ومسح ============ */
    var ink2 = inked(cv);
    var un = D.getElementById('wb-undo');
    if (un) {
      un.click(); await wait(250);
      var ink3 = inked(cv);
      say((ink3 < ink2 && ink3 > 100 ? '✅' : '⛔') + ' ↶ التراجعُ رفعَ آخرَ خطٍّ وحدَه — ' + ink2 + ' ← ' + ink3);
    }
    var cl = D.getElementById('wb-clr');
    if (cl) {
      cl.click(); await wait(250);
      say((inked(cv) === 0 ? '✅' : '⛔') + ' 🧽 والمسحُ بيَّضَ اللوحَ — ' + inked(cv) + ' بكسلًا');
      say((cl.disabled && un && un.disabled ? '✅' : '⛔') + ' ↶🧽 ورمادُ الزرَّين بعد المسح يقول: لا شيءَ يُمحى');
    }

    /* ============ ٤ · ⛔ ولا يُحفَظ شيء ============ */
    var LS1 = snapLS();
    var added = Object.keys(LS1).filter(function (k) { return LS0[k] === undefined || LS0[k] !== LS1[k]; });
    var wbKeys = added.filter(function (k) { return /wb|board|سبّور|draw|stroke/i.test(k) || /"p":\[\{"x"/.test(LS1[k] || ''); });
    say((wbKeys.length === 0 ? '✅' : '⛔') + ' ⛔ ولا أثرَ للسبّورةِ في خزينِ الجهاز — مفاتيحُ تبدّلت: ' +
        (added.length ? added.join(' · ').slice(0, 90) : 'لا شيء'));

    /* ============ ٥ · الليزر: يُرسَم بالحركةِ ويخبو بالسكون ============ */
    key('w'); await wait(400);
    say((D.getElementById('wb').hidden && Math.abs(Math.round(deck.getBoundingClientRect().width) - w0) <= 2 ? '✅' : '⛔') +
        ' ⌨️ ومفتاحُ W أغلقَ السبّورةَ وردَّ العرضَ إلى الشاشةِ كلِّها');
    key('l'); await wait(300);
    var lz = D.getElementById('lzc');
    say((lz && !lz.hidden ? '✅' : '⛔') + ' ⌨️ ومفتاحُ L أشعلَ الليزر');
    if (lz) {
      say((Wn.getComputedStyle(lz).pointerEvents === 'none' ? '✅' : '⛔') +
          ' 🖱️ ولوحُ الليزرِ لا يبتلع الضغطَ (pointer-events:none) — فالشرائحُ تُقلَّب وهو يعمل');
      for (var m = 0; m < 20; m++) {
        D.dispatchEvent(new Wn.PointerEvent('pointermove', { bubbles: true, clientX: 300 + m * 22, clientY: 400 + m * 7, pointerType: 'mouse', isPrimary: true, pointerId: 2 }));
        await wait(24);
      }
      await wait(90);
      var li1 = inked(lz);
      say((li1 > 150 ? '✅' : '⛔') + ' 🔴 الليزرُ رُسِمَ بالحركةِ — ' + li1 + ' بكسلًا');
      /* 😴 ثمّ تسكن اليدُ، فيذهب من نفسِه */
      await wait(2400);
      var li2 = inked(lz);
      say((li2 === 0 ? '✅' : '⛔') + ' 😴 وخبا بالسكونِ بعد ثانيتَين — ' + li1 + ' ← ' + li2 + ' بكسلًا');
      key('l'); await wait(250);
      say((D.getElementById('lzc').hidden ? '✅' : '⛔') + ' ⌨️ ومفتاحُ L أطفأه');
    }
    fr.remove();
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
