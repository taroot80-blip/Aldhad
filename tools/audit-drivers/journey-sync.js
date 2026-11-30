(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* L4/رحلة ٧: آليّةُ المزامنةِ والتحديث — تُفحَص آلتُها لا شبكتُها */
  (async function () {
   try {
    await wait(2400);
    var syb = document.querySelector('#acc-sync');
    say((syb ? '✅' : '⛔') + ' زرُّ 🔄 التحديثِ في الشريط');
    var out = document.querySelector('#acc-out');
    say((out ? '✅' : '⛔') + ' زرُّ 🚪 الخروج');
    var S = window.FrsanSync;
    say((S && S.pull ? '✅' : '⛔') + ' جسرُ المزامنة `FrsanSync.pull`');
    say((S && S.push ? '✅' : '⚠️') + ' `FrsanSync.push`');
    var ST = window.FrsanStore;
    say((ST && ST.all ? '✅' : '⛔') + ' سجلُّ الجهاز `FrsanStore`');
    /* ⚖️ ودمجُ السجلَّين لا يُسقِط بابًا: التقويمُ والجدولُ والمذكّراتُ منه */
    /* ⚖️ **وأبوابُ الدمجِ تُفحَص في L1 لا ههنا**: `COLLS` مغلقةٌ في الوحدةِ
       فلا تظهر في نصِّ `mergeStores` — فقياسُها ههنا يُنذِر كاذبًا. */
    say('⚖️ أبوابُ دمجِ السجلَّين تُفحَص في L1 من نصِّ `sync.js` (`COLLS`)');
    /* واستعادةُ نسخةٍ احتياطيّةٍ من الدفتر */
    location.hash = '#tool/prep'; await wait(2000);
    var t = (document.body.innerText || '').replace(/\s+/g, ' ');
    say((/نسخةٌ احتياطيّة/.test(t) ? '✅' : '⚠️') + ' ⬇️ نسخةٌ احتياطيّةٌ من السجلّ');
    say((/استعادةُ نسخة/.test(t) ? '✅' : '⚠️') + ' ⬆️ استعادةُ نسخة');
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
