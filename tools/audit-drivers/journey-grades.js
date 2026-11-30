(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* L4/رحلة ٥ (ذيلُها): حفظُ الورقةِ للرصد ← رصدُ الدرجات ← مؤشّرُ الإتقان */
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/exam'; await wait(2200);
    var gen = document.querySelector('#gen');
    if (!gen) { say('⛔ لا زرَّ توليد'); say('DONE'); return; }
    gen.click(); await wait(2600);
    var keep = document.querySelector('#pa-keep');
    say((keep ? '✅' : '⚠️') + ' زرُّ «💾 احفظِ الورقةَ للرصد»' + (keep && keep.disabled ? ' (معطَّل)' : ''));
    if (keep && !keep.disabled) {
      keep.click(); await wait(1800);
      var saved = document.querySelectorAll('[data-grade]').length;
      say((saved ? '✅' : '⛔') + ' أوراقٌ محفوظةٌ = ' + saved);
      var g1 = document.querySelector('[data-grade]');
      if (g1) {
        g1.click(); await wait(1600);
        var box = document.querySelector('#pa-grades');
        var inputs = box ? box.querySelectorAll('input, select, textarea').length : 0;
        /* ⚖️ ولا خاناتِ رصدٍ بلا طلّاب — والجهازُ ههنا بلا فصلٍ ولا طالب */
        var t0 = box ? (box.innerText || '') : '';
        say((inputs ? '✅ شاشةُ الرصدِ فيها ' + inputs + ' خانةً'
                    : (/طالب|شعبة|فصل/.test(t0) ? '⚠️ لا طلّابَ في الفصلِ فلا خاناتِ رصدٍ — يُفحَص بجهازٍ فيه طلّاب'
                                                 : '⛔ شاشةُ الرصدِ خاوية')));
      }
    } else say('⚠️ الحفظُ للرصدِ يحتاج سجلَّ حسابٍ — يُفحَص بجهازٍ فيه سجلّ');
    location.hash = '#tool/itqan'; await wait(1800);
    var t = (document.body.innerText || '').replace(/\s+/g, ' ');
    say((t.length > 400 ? '✅' : '⚠️') + ' 📈 مؤشّرُ الإتقان يُرسَم (' + t.length + ')');
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.slice(0,3).join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
