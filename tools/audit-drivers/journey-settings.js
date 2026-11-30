(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  /* L4: الإعدادات — ترتيبُ اللوحِ وربطُ زرِّ الحفظِ وأصلُ المذكّرةِ للدرس */
  (async function () {
   try {
    await wait(2200);
    /* ⚑ **والزرُّ صار إيموجيًّا بلا لفظ** (أمرُ المالك ٢٠٢٦-٠٩-١٥) —
       فيُطلَب بمعرّفِه، ثمّ بالعنوانِ (`title`) فاللفظِ لمن سبقَه. */
    var acc = document.querySelector('#acc-pass-btn') ||
      [].slice.call(document.querySelectorAll('button, a')).filter(function (b) {
        return /إعدادات/.test((b.getAttribute('title') || '') + (b.textContent || ''));
      })[0];
    if (!acc) { say('⛔ لا زرَّ إعدادات'); say('DONE'); return; }
    acc.click(); await wait(1600);
    /* ⚙️ **الإعداداتُ صفحةٌ مستقلّةٌ بأقسامٍ وزرِّ حفظٍ واحد** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ١١) */
    var box = document.querySelector('#pg-mount .acc-sets');
    var f = document.querySelector('#acc-pf-form'), sv = document.querySelector('button[form="acc-pf-form"]');
    say((/page\/settings/.test(location.hash) && box ? '✅' : '⛔') + ' الإعداداتُ صفحةٌ مستقلّة (' + location.hash + ')');
    say((document.querySelectorAll('#bd-back').length === 1 ? '✅' : '⛔') + ' زرُّ رجوعٍ واحد');
    say((f && sv ? '✅' : '⛔') + ' نموذجُ البيانات وزرُّ الحفظ');
    say((f && [].slice.call(f.elements).indexOf(sv) >= 0 ? '✅' : '⛔') + ' الزرُّ مربوطٌ بالنموذجِ وهو خارجَه');
    var kids = box ? [].slice.call(box.children).map(function (e) {
      return e.id || (e.querySelector('#acc-pf-form') ? 'بيانات' : e.querySelector('#acc-old') ? 'كلمة' : e.className.split(' ').pop());
    }) : [];
    var iPw = kids.indexOf('كلمة'), iSave = kids.indexOf('acc-save-row');
    say((iSave > iPw && iPw > 0 && kids.indexOf('بيانات') === 0 ? '✅' : '⛔') + ' الحفظُ في الختام: ' + kids.join(' > '));
    say((sv && document.querySelectorAll('#pg-mount button[type="submit"]').length === 1 ? '✅' : '⛔') + ' زرُّ حفظٍ واحدٌ للأقسامِ كلِّها');
    say((document.querySelector('#acc-story') ? '✅' : '⛔') + ' 🎬 القصّةُ في الختام');
    say((document.querySelector('#acc-cl-grade') ? '⛔ قائمةُ صفٍّ ثانيةٌ للفصل' : '✅ الفصلُ يأخذ صفَّ مسارِك'));
    say((document.querySelector('#acc-nb') ? '✅' : '⛔') + ' اختيارُ أصلِ المذكّرة');
    /* أصلُ الدرسِ المفرد — ⚑ وموضعُه **دفترُ التحضير** بعد أن سقطَ
       «ترتيبُ الشرائح» من شاشةِ العرضِ بأمرِه ٢٠٢٦-٠٩-١٩. */
    location.hash = '#tool/prep'; await wait(2600);
    /* ⚑ **ودفترُ التحضيرِ صفحتان**: قائمةُ الأسبوعِ ثمّ صفحةُ الدرس —
       والمحرِّرُ في الثانيةِ، فيُدخَل درسٌ قبل القياس. */
    /* ⚑ **ولا يُحكَم على أوّلِ درسٍ وحدَه**: القائمةُ لا تُبنى إلّا لدرسٍ له
       مفتاحٌ في الدفتر (`nbOrKey`)، فيُجرَّب غيرُ واحد. */
    var or = null, tried = 0;
    /* ⚖️ **ومذكّرةُ القسمِ قد تهبط على قائمةِ نصوصٍ أوّلًا** لا على دروسِها
       رأسًا (`renderPrepByHissa`) — فيُنقَر أوّلُ نصٍّ قبل طلبِ الدروس. */
    if (!document.querySelector('.lsn-row')) {
      var tx0 = document.querySelector('[data-tx]');
      if (tx0) { tx0.click(); await wait(1600); }
    }
    for (var t = 0; t < 6 && !or; t++) {
      var rows = [].slice.call(document.querySelectorAll('.lsn-row'));
      if (!rows.length) { await wait(900); continue; }
      tried++;
      rows[Math.min(t, rows.length - 1)].click(); await wait(1700);
      or = document.querySelector('[data-nbor]');
      if (!or) {
        var bk = document.getElementById('po-all') || document.getElementById('bd-back');
        if (bk) { bk.click(); await wait(1400); }
        if (!document.querySelector('.lsn-row')) {
          var tx1 = document.querySelector('[data-tx]');
          if (tx1) { tx1.click(); await wait(1400); }
        }
      }
    }
    say((or ? '✅' : '⛔') + ' قائمةُ أصلِ هذا الدرس' +
        (or ? ' (' + or.options.length + ' خيارات)' : ' — جُرِّبَ ' + tried + ' درسًا'));
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
