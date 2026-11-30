(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ============================================================
     L4/رحلة ١٠: **ما كتبَه المعلّمُ بيدِه لا يمحوه زرٌّ آخر**
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٥: «حدّثتُ الصفحةَ، دشّيتُ على تحضيري من جديد
     وإذا محذوفةٌ الأجوبةُ اليدويّةُ التي كنتُ حاطها — المترادفاتُ كنتُ
     كاتبَها يدويًّا ومو موجودة».

     العلّةُ كانت أنّ سجلَّ العرضِ **يُستبدَل** لا يُدمَج: مؤشِّرُ بطاقاتِ
     الكتابِ يكتب كائنًا جديدًا فيمحو `plan` ومعه جداولُ المعلّم.

     ⚖️ **والقياسُ من المخزنِ لا من الشاشة**: تُكتَب خليّةٌ، ثمّ يُضغَط
     زرٌّ من بابٍ آخرَ (بطاقاتُ الكتاب)، ثمّ يُقرأ `localStorage` نفسُه —
     فإن ذهبتِ الخليّةُ فالعلّةُ عادت. */
  function store() {
    try {
      var k = Object.keys(localStorage).filter(function (x) { return /frsan/i.test(x) && /store|alsad/i.test(x); });
      for (var i = 0; i < k.length; i++) {
        var v = JSON.parse(localStorage.getItem(k[i]) || 'null');
        if (v && v.preps) return v;
      }
    } catch (e) {}
    return null;
  }
  function tblCells() {
    var s = store(), out = [];
    if (!s) return out;
    Object.keys(s.preps || {}).forEach(function (id) {
      var t = ((s.preps[id].deck || {}).plan || {}).tbl || {};
      Object.keys(t).forEach(function (k) {
        (t[k].head || []).forEach(function (c) { if (String(c || '').trim()) out.push(c); });
        (t[k].rows || []).forEach(function (r) { (r || []).forEach(function (c) { if (String(c || '').trim()) out.push(c); }); });
      });
    });
    return out;
  }
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/prep'; await wait(2800);
    /* ⚖️ **ويُدخَل درسٌ فيه جدولٌ محرَّر** — لا يُفتَح `<details>` بعد
       اليوم (٢٠٢٦-٠٩-١٦)، بل يُنقَر سطرُ الدرسِ فينتقل إلى صفحتِه؛ وإن
       خلا أسبوعٌ من جدولٍ يُرجَع إلى القائمةِ وتُجرَّب أسابيعُ أخرى. */
    var cell = null, host = null;
    function tryLessonsHere() {
      return (async function () {
        var rows = [].slice.call(document.querySelectorAll('.lsn-row'));
        for (var i = 0; i < Math.min(rows.length, 6) && !cell; i++) {
          rows = [].slice.call(document.querySelectorAll('.lsn-row'));
          if (!rows[i]) break;
          rows[i].click(); await wait(1400);
          [].slice.call(document.querySelectorAll('details')).forEach(function (d) { d.open = true; });
          await wait(700);
          cell = [].slice.call(document.querySelectorAll('.pl-tbl input[data-plc]'))
            .filter(function (x) { return +x.getAttribute('data-plr') >= 0; })[0] || null;
          if (cell) { host = document; return; }
          var back = document.querySelector('#po-all'); if (back) { back.click(); await wait(1000); }
        }
      }());
    }
    await tryLessonsHere();   /* الأسبوعُ الذي هبطتَ عليه رأسًا */
    if (!cell) {
      var backW = document.querySelector('[data-back-week], [data-back-text]');
      if (backW) { backW.click(); await wait(1000); }
      var weekBtns = [].slice.call(document.querySelectorAll('[data-wk], [data-tx]'));
      for (var w = 0; w < Math.min(weekBtns.length, 4) && !cell; w++) {
        weekBtns = [].slice.call(document.querySelectorAll('[data-wk], [data-tx]'));
        if (!weekBtns[w]) break;
        weekBtns[w].click(); await wait(1400);
        await tryLessonsHere();
        if (!cell) {
          var backW2 = document.querySelector('[data-back-week], [data-back-text]');
          if (backW2) { backW2.click(); await wait(1000); }
        }
      }
    }
    say((cell ? '✅' : '⛔') + ' خليّةُ جدولٍ تُحرَّر في التحضير');
    if (!cell) { say('أخطاء=' + ((window.__ERR || []).length)); say('DONE'); return; }

    var MARK = 'مرادفٌ كتبتُه بيدي ٧٧٧';
    cell.value = MARK;
    cell.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(700);
    var got0 = tblCells().indexOf(MARK) >= 0;
    say((got0 ? '✅' : '⛔') + ' ما كُتِبَ وصلَ المخزنَ فورًا');

    /* ثمّ يُضغَط زرٌّ من بابٍ آخرَ في السجلِّ نفسِه: بطاقاتُ الكتاب */
    var other = host.querySelector('#bc-all, #book-list input[type=checkbox]');
    say((other ? '✅' : '⚠️') + ' زرٌّ من بابٍ آخرَ في السجلِّ (بطاقاتُ الكتاب)');
    if (other) { other.click(); await wait(1200); }
    var got1 = tblCells().indexOf(MARK) >= 0;
    say((got1 ? '✅' : '⛔') + ' وبقيَ بعد الضغطِ على البابِ الآخر');

    /* ثمّ تُعاد قراءةُ الشاشةِ من المخزنِ كما بعد تحديثِ الصفحة */
    location.hash = '#tool/slides'; await wait(1500);
    location.hash = '#tool/prep'; await wait(2600);
    var got2 = tblCells().indexOf(MARK) >= 0;
    say((got2 ? '✅' : '⛔') + ' وبقيَ بعد إعادةِ بناءِ الشاشة');

    /* ↕️ وخانةُ الكتابةِ تتّسع بطولِ ما فيها — وتُفتَح الطيّاتُ أوّلًا */
    [].slice.call(document.querySelectorAll('details')).forEach(function (d) { d.open = true; });
    await wait(1000);
    var ta = document.querySelector('textarea.grow');
    if (ta) {
      var h0 = ta.getBoundingClientRect().height;
      ta.value = new Array(40).join('سطرٌ طويلٌ من الجواب. ');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(300);
      var h1 = ta.getBoundingClientRect().height;
      say((h1 > h0 + 8 ? '✅' : '⛔') + ' ↕️ خانةُ الكتابةِ اتّسعت: ' + Math.round(h0) + ' ← ' + Math.round(h1) + 'px');
    } else say('⚠️ لا خانةَ نموٍّ في هذه الشاشة');

    say('أخطاء=' + ((window.__ERR || []).length));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
