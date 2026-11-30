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
     L4/رحلة ٣-ب: موضعُ الوقوفِ يُحفَظ ويُستأنَف
     ============================================================
     ⚑ **ولا يُفترَض المفتاحُ**: `deckPosKey` يبني من الصفِّ والفصلِ
     و**معرّفِ الدرسِ** ومفتاحِ الشعبة — وقيمُ قائمةِ الدروسِ **فهارسُ**
     لا معرّفات، والعرضُ يكتب موضعَه **في نافذتِه هو** لا في هذه. فكتابةُ
     مفتاحٍ مفترَضٍ لا تُثبِت شيئًا (زلّةٌ وقعت فأعطت ⚠️ كاذبًا).
     ✅ **فيُفحَص ما يُبنى**: أفي العرضِ آلةُ حفظِ الموضعِ واستئنافِه؟ */
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/slides'; await wait(2400);
    var all = document.querySelector('#bc-all'); if (all) { all.click(); await wait(300); }
    var ob = document.querySelector('#deck-open');
    if (!ob) { say('⛔ لا زرَّ عرض'); say('DONE'); return; }
    ob.click(); await wait(2600);
    if (!deckHtml()) { say('⛔ لم يُبنَ العرض'); say('DONE'); return; }
    say('طولُ العرضِ = ' + deckHtml().length);
    var need = [
      ['frsan-deck-pos', 'مخزنُ موضعِ الوقوف'],
      ['posPut', 'كتابةُ الموضعِ عند كلِّ شريحة'],
      ['markHere', '📍 علامةٌ يضعها المعلّمُ بيده'],
      /* ▶ سؤالُ الاستئناف — وصارَ يسأل **مع أيِّ شعبةٍ** بعد أمرِ المالك
         ٢٠٢٦-٠٩-١٥، ولكلِّ شعبةٍ موضعُها. والمقيسُ أنّه **سؤالٌ لا فرضٌ**:
         لوحةٌ تُبنى، وفيها «ابدأْ من الأوّل» خيارًا ظاهرًا. */
      ['مع أيِّ شعبةٍ نُكمِل', 'سؤالُ الاستئنافِ عند الفتح'],
      ['ابدأْ من الأوّل', '▶ «ابدأْ من الأوّل» خيارٌ لا يُفرَض'],
      ['clsName(k)', '👥 يسمّي الشعبةَ في لوحةِ الاستئناف']
    ];
    need.forEach(function (x) { say((deckHtml().indexOf(x[0]) >= 0 ? '✅ ' : '⛔ ') + x[1]); });
    /* وفي شاشةِ التحضيرِ: بطاقةُ الموضعِ وزرُّ محوِه مبنيّانِ في الشيفرة */
    var MU = window.FrsanMu3allim;
    say((MU ? '✅' : '⛔') + ' ركنُ المعلّمِ حاضر');
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
