(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ⚠️ **وكروميوم بلا رأسٍ يحبس النافذةَ عند ٥٠٠ بكسل** — فطلبُ ٣٩٠
     لا يُستجاب له، ويُقاس ما ليس مقياسًا. ✅ **فالإطارُ هو الحلّ**:
     تُفتَح المنصّةُ في `<iframe>` بعرضٍ مضبوطٍ داخلَ الصفحةِ نفسِها،
     فتُقاس على العرضِ الحقيقيّ (جُرِّب فصحّ). */
  var TOOLS = ['plan', 'prep', 'slides', 'book', 'exam', 'class'];
  var WANT = +((location.search.match(/[?&]w=(\d+)/) || [])[1] || 0);
  (async function () {
   try {
    await wait(2200);
    if (WANT && WANT < window.innerWidth) {
      var fr = document.createElement('iframe');
      fr.style.cssText = 'position:fixed;top:0;left:0;border:0;width:' + WANT + 'px;height:' + Math.round(WANT * 2.16) + 'px';
      fr.src = location.pathname.replace(/[^/]*$/, '') + 'alsad-qal3a.html';
      document.body.appendChild(fr);
      await wait(3000);
      var W = fr.contentWindow, D = fr.contentDocument;
      say('عرضُ الإطار = ' + W.innerWidth + 'px (المطلوب ' + WANT + ')');
      var bad0 = 0;
      for (var k = 0; k < TOOLS.length; k++) {
        W.location.hash = '#tool/' + TOOLS[k];
        await wait(1400);
        var sw0 = D.documentElement.scrollWidth, iw0 = W.innerWidth, ov = sw0 > iw0 + 6;
        if (ov) bad0++;
        say((ov ? '⛔ ' : '✅ ') + TOOLS[k] + ' — الصفحة ' + sw0 + ' / الإطار ' + iw0);
      }
      say(bad0 ? '⛔ تجاوزَ ' + bad0 + ' من ' + TOOLS.length : '✅ لا تجاوزَ في شيء');
      /* 🗓️ **والرزنامةُ تُقاس ههنا قبلَ كلِّ مقاسٍ** — فشكوى المالكِ كانت
         **من هاتفِه**، والهاتفُ لا يُقاس إلّا في هذا الإطار. */
      W.location.hash = '#tool/plan'; await wait(1800);
      var tg0 = D.querySelector('[data-tw-toggle]');
      if (!tg0) say('⚖️ لا لوحةَ شُعَبٍ في هذا الجهاز');
      else {
        tg0.click(); await wait(400);
        var pk0 = D.querySelector('[data-tw-cal]');
        if (!pk0) say('⛔ لا أيقونةَ رزنامةٍ في سطرِ الشعبة');
        else {
          pk0.click(); await wait(400);
          var bx0 = pk0.closest('.again-wrap').querySelector('.again-pick');
          if (!bx0 || bx0.hidden) say('⛔ لم تُفتَحِ الرزنامة');
          else {
            var r0 = bx0.getBoundingClientRect();
            var cut0 = (r0.right > iw0 + 1) || (r0.left < -1) || r0.width < 40;
            say((cut0 ? '⛔' : '✅') + ' 🗓️ الرزنامةُ داخلَ الشاشة — [' +
                Math.round(r0.left) + '،' + Math.round(r0.right) + '] والإطارُ ' + iw0 + 'px');
          }
        }
      }
      say('أخطاء=' + (window.__ERR || []).length);
      say('DONE');
      return;
    }
    say('عرضُ النافذة = ' + window.innerWidth + 'px');
    var bad = 0;
    for (var i = 0; i < TOOLS.length; i++) {
      location.hash = '#tool/' + TOOLS[i];
      await wait(1500);
      var sw = document.documentElement.scrollWidth, iw = window.innerWidth;
      /* ⚖️ جدولٌ أو شيفرةٌ في صندوقٍ يمرّ أفقيًّا مأذونٌ — والمقاسُ الصفحة */
      var over = sw > iw + 6;
      if (over) bad++;
      say((over ? '⛔ ' : '✅ ') + TOOLS[i] + ' — الصفحة ' + sw + ' / النافذة ' + iw);
      location.hash = ''; await wait(500);
    }
    say(bad ? '⛔ تجاوزَ ' + bad + ' من ' + TOOLS.length : '✅ لا تجاوزَ في شيء');
    /* ============================================================
       🗓️ **ورزنامةُ الشعبةِ لا تُحجَب على الهاتف** (شكوى المالك ٢٠٢٦-٠٩-١٦)
       ============================================================
       «انظرْ كيف محجوب» — ومعها صورةُ شاشةٍ قُصَّ فيها نصفُ اللوحة.
       ⛔ **وحارسُ التجاوزِ أعلاه لم يمسكْها**: كانت `position:absolute`
       فلا تزيد `scrollWidth`، وإنّما تُقَصُّ صامتةً خارجَ الحافّة.
       ⛑ **فتُفتَح وتُقاس حدودُها بحدودِ النافذة** — وهذا هو القياسُ الذي
       يعضّ. */
    location.hash = '#tool/plan'; await wait(1800);
    var tg = document.querySelector('[data-tw-toggle]');
    if (!tg) say('⚖️ لا لوحةَ شُعَبٍ في هذا الجهاز');
    else {
      tg.click(); await wait(400);
      var pk = document.querySelector('[data-tw-cal]');
      if (!pk) say('⛔ لا أيقونةَ رزنامةٍ في سطرِ الشعبة');
      else {
        pk.click(); await wait(400);
        var box = pk.closest('.again-wrap').querySelector('.again-pick');
        if (!box || box.hidden) say('⛔ لم تُفتَحِ الرزنامة');
        else {
          var r = box.getBoundingClientRect(), iw2 = window.innerWidth;
          var cut = (r.right > iw2 + 1) || (r.left < -1) || r.width < 40;
          say((cut ? '⛔' : '✅') + ' 🗓️ الرزنامةُ داخلَ الشاشة — [' +
              Math.round(r.left) + '،' + Math.round(r.right) + '] والنافذةُ ' + iw2 + 'px');
          if (cut) bad++;
        }
      }
    }
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
