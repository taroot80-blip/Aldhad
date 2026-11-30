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
     L4/رحلة ٢٠: لا شريحةَ تُقَصُّ ولا جوابَ يُحتَجَب
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-٢٠: «ملاءمةُ الشاشةِ غيرُ متقنة وبعضُ الأجوبةِ
     محتجبة» — و«محتجبة» تعني **مقصوصة**: `.body-wrap{overflow:hidden}`،
     فما لم تُصغِّرْه الملاءمةُ كفايةً يُقَصُّ من أسفلِه بلا خبر، وأسفلُ
     شريحةِ السؤالِ هو الجواب.

     ⚖️ **ولا يمسكُه حارسُ شيفرة**: العلّةُ في **قياسٍ يجري في المتصفّح**
     (صندوقُ تخطيطٍ يخالف المرسوم)، فلا تظهر إلّا في تخطيطٍ حقيقيّ.
     ✅ **فيُمشى على كلِّ تناولٍ وكلِّ شريحةٍ بثلاثةِ مقاسات**: يُكشَف
     الجوابُ كما يكشفه المعلّم، ثمّ يُقاس أنّ المرسومَ داخلَ وعائه.
     ⛔ **والحركةُ تُطفأ في القياس** (`--force-prefers-reduced-motion`):
     الزمنُ الافتراضيُّ يُجمِّدها عند إطارِها الأوّل فتشهد بالقصِّ كاذبةً. */
  (async function () {
   try {
    await wait(2400);
    location.hash = '#tool/slides'; await wait(3200);
    var sel0 = document.querySelector('#pk-lesson');
    if (!sel0) { say('⛔ لا شاشةَ عرض'); say('DONE'); return; }
    var opts = [].slice.call(sel0.options).map(function (o) { return { v: o.value, t: o.textContent }; });
    var SIZES = [[1024, 768], [1366, 768], [1920, 1080]];
    var tot = 0, bad = 0, decks = 0, seenG = {};
    for (var n = 0; n < opts.length; n++) {
      var sel = document.querySelector('#pk-lesson'); if (!sel) break;
      sel.value = opts[n].v; sel.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(2200);
      var ob = document.querySelector('#deck-open'); if (!ob) continue;
      CAP = ''; ob.click(); await wait(1600);
      if (!deckHtml()) continue;
      /* 🔗 **والتناولُ المدموجُ عرضٌ واحدٌ يُقاس مرّة** (٢٠٢٦-٠٩-٢٧): حصصُه الأربعُ تفتح
         العرضَ نفسَه — فقياسُه عند كلِّ حصّةٍ تكرارٌ يُضاعف الزمنَ ولا يزيد شيئًا. */
      var gm = /var GRP=1;/.test(deckHtml()) && /data-hid="([^"]+)"/.exec(deckHtml());
      if (gm) { if (seenG[gm[1]]) continue; seenG[gm[1]] = 1; }
      decks++;
      for (var z = 0; z < SIZES.length; z++) {
        var W = SIZES[z][0], H = SIZES[z][1];
        var fr = document.createElement('iframe');
        fr.style.cssText = 'position:fixed;left:-9999px;top:0;border:0;width:' + W + 'px;height:' + H + 'px';
        document.body.appendChild(fr);
        fr.contentDocument.open(); fr.contentDocument.write(deckHtml()); fr.contentDocument.close();
        await wait(1500);
        var D = fr.contentDocument, Wn = fr.contentWindow;
        var S = [].slice.call(D.querySelectorAll('.slide')), notes = [];
        for (var k = 0; k < S.length; k++) {
          if (k) { var nx = D.getElementById('next'); if (!nx) break; nx.click(); await wait(420); }
          var s = D.querySelector('.slide.on'); if (!s) continue;
          var eye = s.querySelector('.eye');
          if (eye) { eye.click(); await wait(500); }
          var w = s.querySelector('.body-wrap'); if (!w) { tot++; continue; }
          var inn = w.querySelector('.fitin'); if (!inn) { tot++; continue; }
          var wr = w.getBoundingClientRect(), ir = inn.getBoundingClientRect(), note = [];
          /* ⚖️ والتمريرُ مأذونٌ حيث لا يسعُ المتنُ أدنى حجمٍ مقروء (البند ٢٠) */
          if (!w.classList.contains('scr') && ir.bottom > wr.bottom + 2)
            note.push('مقصوصٌ ' + Math.round(ir.bottom - wr.bottom) + 'px');
          var a = s.querySelector('.ans');
          if (a && Wn.getComputedStyle(a).display !== 'none') {
            var ar = a.getBoundingClientRect();
            if (!w.classList.contains('scr') && ar.bottom > wr.bottom + 2)
              note.push('الجوابُ مقصوصٌ ' + Math.round(ar.bottom - wr.bottom) + 'px');
          }
          tot++;
          if (note.length) { bad++; notes.push('#' + (k + 1) + '[' + s.className.replace(/\s*\bon\b\s*/, ' ').trim() + ']:' + note.join('·')); }
        }
        if (notes.length) say('⛔ ' + opts[n].t.slice(0, 24) + ' @' + W + ' — ' + notes.slice(0, 6).join(' · '));
        fr.remove();
      }
    }
    say((bad ? '⛔ ' : '✅ ') + 'قُيِسَت ' + tot + ' شريحةً في ' + decks + ' عرضًا × ' + SIZES.length + ' مقاسات — المقصوصُ ' + bad);
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('⛔ ' + (e && e.message)); say('DONE'); }
  }());
}());
