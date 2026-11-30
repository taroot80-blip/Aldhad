(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function txt() { return (document.body.innerText || '').replace(/\s+/g, ' ').trim(); }
  /* L4/رحلة ١: معلّمٌ على جهازٍ جديدٍ لا مسارَ له ولا سجلّ */
  (async function () {
   try {
    /* ⚑ **والمسارُ يُمحى في الحقنِ لا ههنا**: السائقُ يعمل بعد إقلاعِ
       المنصّةِ وقراءتِها المسار — فمحوُه ههنا لا يُنشئ «جهازًا جديدًا».
       فالوظيفةُ تُشغَّل بـ`noPath` (زلّةٌ وقعت ثمّ صُحِّحت). */
    await wait(2400);
    var t = txt();
    /* ⚖️ **وبطاقةُ «اخترْ صفَّك» سقطت من اللوح** (أمرُ المالك ٢٠٢٦-١٠-٠٣: «لا أريدها» — `pickCardHtml`
       في `alsad-qal3a.html` تردُّ فراغًا)، فكان هذا السطرُ يطلب ما أمرَ بحذفِه فيحمرُّ كاذبًا. والتنبيهُ
       باقٍ في الأداةِ نفسِها (`pickerHtml`). فالقياسُ ههنا عكسُه: لا بطاقةَ في اللوح. */
    say((!/اخترْ صفَّك وفصلَك/.test(t) ? '✅' : '⛔') + ' لا بطاقةَ «اخترْ صفَّك» في اللوح (أمرُ ٢٠٢٦-١٠-٠٣)');
    /* ⚙️ **وزرُّ الإعداداتِ إيموجي دالٌّ واسمُه في `aria-label`** (أمرُ المالك ٢٠٢٦-٠٩-١٥) —
       فالبحثُ في `textContent` وحدَه لا يجده (زلّةُ سائقٍ لا عطلُ منصّة). */
    var acc = [].slice.call(document.querySelectorAll('button, a')).filter(function (b) {
      return /إعدادات/.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || ''));
    })[0];
    say((acc ? '✅' : '⛔') + ' بابُ الإعدادات');
    if (!acc) { say('DONE'); return; }
    acc.click(); await wait(1600);
    var st = document.querySelector('#acc-stage'), gr, sm;
    say((st ? '✅' : '⛔') + ' قائمةُ المرحلة');
    if (st) { st.value = 'thanawi'; st.dispatchEvent(new Event('change')); await wait(900); }
    gr = document.querySelector('#acc-grade-p');
    say((gr ? '✅' : '⛔') + ' قائمةُ الصفِّ بعد اختيارِ المرحلة' + (gr ? ' (' + gr.options.length + ')' : ''));
    if (gr) { gr.value = '12'; gr.dispatchEvent(new Event('change')); await wait(900); }
    sm = document.querySelector('#acc-sem');
    say((sm ? '✅' : '⛔') + ' قائمةُ الفصل');
    if (sm) { sm.value = 's1'; sm.dispatchEvent(new Event('change')); await wait(900); }
    var lb = document.querySelector('#acc-cl-label'), mk = document.querySelector('#acc-cl-make');
    say((lb && mk ? '✅' : '⛔') + ' فتحُ فصلٍ بعد تمامِ المسار');
    if (lb && mk) {
      lb.value = 'فحص/ع١'; mk.click(); await wait(1400);
      /* ⚑ والرسالةُ تُقرأ من موضعِها لا من نصِّ الصفحةِ كلِّها */
      var ms = document.querySelector('#acc-cl-msg');
      var m2 = (ms && ms.textContent || '').trim();
      var lst = (window.FrsanMu3allim && window.FrsanMu3allim.classList) ? window.FrsanMu3allim.classList() : null;
      say((/فُتِح/.test(m2) || (lst && lst.list && lst.list.length) ? '✅ الفصلُ فُتِح — قائمتُه ' + ((lst && lst.list && lst.list.length) || 0)
          : (m2 ? '⚠️ لم يُفتَحْ: «' + m2 + '»' : '⛔ الفصلُ لم يُفتَحْ ولا رسالةَ')));
    }
    var P = window.FrsanPath && window.FrsanPath.path();
    say((P && P.grade === 12 && P.sem === 's1' ? '✅' : '⛔') + ' المسارُ حُفِظ: ' + JSON.stringify(P || {}));
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
