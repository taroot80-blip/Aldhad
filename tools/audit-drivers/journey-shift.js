(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ============================================================
     L4/رحلة ٤: تقديمُ الحصّةِ وترحيلُها وإيقافُها
     ============================================================
     ⚑ **وموضعُها «🗓️ المنهج والتحضير» لا الدفتر** (زلّةٌ في هذا السائقِ
     أعطت ⛔ كاذبًا): الإزاحةُ المتسلسلةُ (`data-day`/`data-pause`) في
     `renderPlan`، وأزرارُ نقلِ الدرسِ بين الأسابيع (`data-pull`) في
     الدفترِ ولدروسِ الخطّةِ وحدَها. فيُفحَص الموضعان.
     ⚖️ **والإزاحةُ لا تقع بلا شعبة** (`prepClassKey() === '_'` يردُّها) —
     فيُقاس رسمُ الأزرارِ ومعناها، ويُصرَّح بأنّ النقرَ يحتاج فصلًا. */
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/plan'; await wait(2800);
    /* ✅ **والمواعيدُ صارت في جوفِ لوحةِ الشُّعَب** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
       — فتُفتَح اللوحاتُ كلُّها قبل القياس، وإلّا قيسَ على مطويٍّ فخرجَ
       «لا صفوفَ كافية» كاذبًا. */
    function openPanels() {
      [].slice.call(document.querySelectorAll('.tw-panel')).forEach(function (x) { x.hidden = false; });
    }
    openPanels();
    await wait(300);
    var day = document.querySelectorAll('[data-day]');
    var pause = document.querySelectorAll('[data-pause]');
    var up = 0, dn = 0;
    [].slice.call(day).forEach(function (b) { (+b.getAttribute('data-day') < 0 ? up++ : dn++); });
    /* ⛔ **والمطلوبُ اليومَ غيابُها لا وجودُها** (أمرُ المالك ٢٠٢٦-٠٩-١٦:
       «نُلغي التقديمَ والترحيلَ والتوقيف، إذ يكفي زرُّ ✅») — فكان هذا
       السائقُ يطلبُ وجودَها فيعطي ⛔ كاذبًا على امتثالٍ صحيح. */
    say((day.length ? '⛔ عادت' : '✅ لا') + ' أزرارَ إزاحةٍ في «المنهج والتحضير» (تقديمٌ ' +
        up + ' · ترحيلٌ ' + dn + ')');
    say((pause.length ? '⛔ عادت' : '✅ لا') + ' أزرارَ إيقافٍ ⏸️ = ' + pause.length);
    var cls = (window.FrsanMu3allim && window.FrsanMu3allim.classList) ? window.FrsanMu3allim.classList() : null;
    var n = (cls && cls.list && cls.list.length) || 0;
    say((n ? '✅ شُعَبٌ = ' + n : '⚖️ لا شعبةَ في هذا الجهاز — والنقرُ لا يُزيح بلا شعبة (يُفحَص بجهازٍ فيه فصل)'));
    if (n && day.length) {
      /* ⚖️ **ولا يكفي أن يتبدّلَ تاريخ** (شكوى المالك ٢٠٢٦-٠٩-١٥: «تتغيّر
         تاريخُ الحصّةِ دون أن تصعدَ وتنزلَ كلُّها فعليًّا»): المطلوبُ
         إزاحةٌ **تراكميّة** — ما قبلَها ثابتٌ، وهي ومن بعدَها ينزلون
         **موعدًا واحدًا** في جدولِ الشعبة.
         ⛔ **ولا يُقاس بمقابلةِ صفٍّ بالذي يليه**: صفوفُ الشاشةِ ليست
         مواضعَ متتاليةً في الطابور (ما قُيِّدَ أو جاوزَ لا يُرسَم)، فتلك
         المقابلةُ تعطي ⛔ كاذبًا. **والصوابُ ترقيمُ الموضعِ من جدولِ
         الشعبةِ نفسِه** ثمّ مقابلةُ الأرقام. */
      var lat = function (x) { return String(x).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }); };
      var SEQ = (function () {
        /* جدولُ الشعبةِ المزروع: الأحد ح١ · الاثنين ح٢ · الثلاثاء ح٣ · الأربعاء ح٢ · الخميس ح١ */
        var PER = { 0: 1, 1: 2, 2: 3, 3: 2, 4: 1 }, out = [], d = new Date(2026, 8, 1);
        for (var z = 0; z < 200; z++) {
          if (PER[d.getDay()] != null) out.push(d.getDate() + '/' + (d.getMonth() + 1) + '|' + PER[d.getDay()]);
          d = new Date(d.getTime() + 864e5);
        }
        return out;
      }());
      var pos = function (txt) {
        var t = lat(txt), m = /(\d+\/\d+)/.exec(t), p = /الحصة (\d+)/.exec(t);
        return m ? SEQ.indexOf(m[1] + '|' + (p ? p[1] : '')) : -1;
      };
      var rows = function () {
        openPanels();
        return [].slice.call(document.querySelectorAll('.tw-line')).map(function (r) {
          var t = r.querySelector('.tw-slot');
          return (t ? t.textContent : r.textContent).replace(/\s+/g, ' ').trim();
        });
      };
      var K = 2, pb = rows().map(pos);
      var dn = [].slice.call(document.querySelectorAll('[data-day="1"]'));
      if (dn.length > K && pb.filter(function (x) { return x >= 0; }).length > 6) {
        dn[K].click(); await wait(2400);
        var pa = rows().map(pos), okPre = 0, nPre = 0, okTail = 0, nTail = 0;
        for (var i = 0; i < Math.min(pb.length, pa.length); i++) {
          if (pb[i] < 0 || pa[i] < 0) continue;
          if (i < K) { nPre++; if (pa[i] === pb[i]) okPre++; }
          else { nTail++; if (pa[i] === pb[i] + 1) okTail++; }
        }
        say((okPre === nPre && nPre ? '✅' : '⛔') + ' ما قبلَ المُرحَّلةِ ثابتٌ: ' + okPre + ' من ' + nPre);
        say((okTail === nTail && nTail ? '✅' : '⛔') + ' هي ومن بعدَها نزلوا موعدًا واحدًا: ' + okTail + ' من ' + nTail);
        /* ⬆️ تُعيدها، فيعود الجدولُ كما كان */
        var up = [].slice.call(document.querySelectorAll('[data-day="-1"]'));
        if (up.length > K) {
          up[K].click(); await wait(2400);
          var pc = rows().map(pos), same = 0, n2 = 0;
          for (var j = 0; j < Math.min(pb.length, pc.length); j++) {
            if (pb[j] < 0 || pc[j] < 0) continue;
            n2++; if (pc[j] === pb[j]) same++;
          }
          say((same === n2 && n2 ? '✅' : '⛔') + ' ⬆️ ردَّتها فعادَ الجدولُ كما كان: ' + same + ' من ' + n2);
        }
      } else {
        say('⚖️ لا صفوفَ كافيةً لقياسِ الإزاحةِ التراكميّةِ في هذا الجهاز');
      }
    }
    /* ============================================================
       ✅ **وتقييدُ الإنجازِ لشعبةٍ بعينها** (أمرُ المالك ٢٠٢٦-٠٩-١٥)
       ============================================================
       «إذا ضغطتُه تظهر لي شُعَبي بلونٍ أحمر، فالشعبةُ التي درّستُها أضغط
       عليها فتتحوّل إلى لونٍ أخضر». ⛔ **فلا يكفي أن يُرسَم الزرُّ** —
       يُنقَر ويُقاس أثرُه، ثمّ تُعادُ الشاشةُ فيُنظَرُ أبقيَ.
       📝 **والنقرُ انقسمَ نقرَتَين** (أمرُ المالك ٢٠٢٦-٠٩-١٩): اسمُ
       الشعبةِ يكشفُ موعدَها في الجدول، وأيقونةُ 📝 تفتحُ رزنامةَ
       التقييد — وسطرُ «دُرِسَ في: …» ظاهرٌ بلا نقرٍ أصلًا. */
    location.hash = ''; await wait(600);
    location.hash = '#tool/plan'; await wait(2600);
    var tgl = document.querySelector('[data-tw-toggle]');
    if (tgl) {
      var pan = tgl.closest('.ex').querySelector('.tw-panel');
      say((pan && pan.hidden ? '✅' : '⛔') + ' لوحةُ الشُّعَبِ مطويّةٌ حتى تُضغَط');
      tgl.click(); await wait(400);
      say((pan && !pan.hidden ? '✅' : '⛔') + ' ✅ تفتحها');
      var chip = pan && pan.querySelector('.tw-cls');
      if (chip) {
        var was = chip.classList.contains('on');
        say((was ? '⚖️ الشعبةُ مقيَّدةٌ سلفًا' : '✅ الشعبةُ حمراءُ قبل التقييد'));
        /* 🗓️ **واسمُ الشعبةِ يكشفُ موعدَها في الجدول** (أمرُ المالك ٢٠٢٦-٠٩-١٩) */
        var slot = chip.closest('.again-wrap').querySelector('.tw-slot');
        say((slot && slot.hidden ? '✅' : '⛔') + ' موعدُ الجدولِ مطويٌّ حتى يُنقَرَ اسمُ الشعبة');
        chip.click(); await wait(300);
        say((slot && !slot.hidden && /جدولك|موعدَ|جاوزت/.test(slot.textContent || '') ? '✅' : '⛔') +
            ' نقرُ اسمِ الشعبةِ يُظهر موعدَها في جدولك');
        /* ✅ **وما دُرِّسَ يُقرأُ في السطرِ نفسِه** — «دُرِسَ في: …» */
        var onTxt = chip.closest('.tw-head').querySelector('.tw-on');
        say((onTxt && /دُرِسَ في:|لم يُدرَّسْ/.test(onTxt.textContent || '') ? '✅' : '⛔') +
            ' أمامَ الشعبةِ سطرُ «دُرِسَ في: …»');
        /* ============================================================
           📝 **والتقييدُ بالأيقونةِ لا باسمِ الشعبة** (أمرُ المالك ٢٠٢٦-٠٩-١٩)،
           **وتكرارُ الدرسِ تاريخٌ ثانٍ في اللوحةِ نفسِها** (٢٠٢٦-٠٩-١٦):
           «قد يضطرُّ المعلّمُ لتدريسِها مرّتين للفصلِ الواحدِ فيجب أن
           يُقيَّد تاريخان». فتُفتَح الرزنامةُ ويُقيَّد تاريخٌ ويُنظَر
           أظهرَه السطرُ، ثمّ يُحذَف فلا يبقى أثر. */
        var cal = chip.closest('.tw-head').querySelector('[data-tw-cal]');
        say((cal ? '✅' : '⛔') + ' 📝 أيقونةُ التقييدِ بجنبِ سطرِ التواريخ');
        if (cal) {
          var pk = cal.closest('.again-wrap').querySelector('.again-pick');
          say((pk && pk.hidden ? '✅' : '⛔') + ' الرزنامةُ مطويّةٌ حتى تُضغَط');
          cal.click(); await wait(400);
          var di = pk && pk.querySelector('[data-again-date]');
          say((pk && !pk.hidden && di ? '✅' : '⛔') + ' تفتح وفيها خانةُ تاريخ');
          if (di) {
            di.value = '2026-10-01';
            di.dispatchEvent(new Event('change', { bubbles: true }));
            var add = pk.querySelector('[data-again-add]');
            if (add) { add.click(); await wait(2200); openPanels(); await wait(200); }
            var on2 = document.querySelector('.tw-on');
            say((on2 && /١\/١٠/.test(on2.textContent || '') ? '✅' : '⛔') +
                ' قُيِّدَ التاريخُ وظهرَ في سطرِ «دُرِسَ في»');
            /* ويُحذَف فيعود السطرُ كما كان */
            var cal2 = document.querySelector('[data-tw-cal]');
            if (cal2) {
              cal2.click(); await wait(400);
              var del = cal2.closest('.again-wrap').querySelector('[data-again-del="2026-10-01"]');
              if (del) { del.click(); await wait(2000); openPanels(); await wait(200); }
              var on3 = document.querySelector('.tw-on');
              say((on3 && !/١\/١٠/.test(on3.textContent || '') ? '✅' : '⛔') + ' وحُذِفَ فعادَ السطرُ بلا تاريخِه');
            }
          }
        }
      } else say('⛔ لا شعبةَ في اللوحة');
    } else say('⛔ لا زرَّ ✅ في صفوفِ الحصص');

    /* ⤒⤓ نقلُ الدرسِ بين الأسابيع — في الدفترِ ولدروسِ الخطّة. ⚖️ وصفحةُ
       الأسبوعِ تُظهر دروسَها رأسًا (٢٠٢٦-٠٩-١٦: لا `<details>` بعد اليوم). */
    location.hash = '#tool/prep'; await wait(2600);
    var pull = document.querySelectorAll('[data-pull]');
    say((pull.length ? '✅ أزرارُ نقلِ الدرسِ بين الأسابيع = ' + pull.length
         : '⚖️ لا نقلَ بين الأسابيعِ ههنا — والدفترُ على حصصِ المذكّرةِ لا أسابيعِ الخطّة'));
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.slice(0,3).join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
