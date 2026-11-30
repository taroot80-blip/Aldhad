(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  function txt() { return (document.body.innerText || '').replace(/\s+/g, ' ').trim(); }
  (async function () {
   try {
    await wait(2400);
    var t = txt();
    say('اللوح (طالب): طول=' + t.length);
    ['تحدّي', 'زاد', 'نتائجي', 'الإعادة'].forEach(function (f) {
      say((t.indexOf(f) >= 0 ? '✅ ' : '⛔ غائب: ') + f);
    });
    ['دفتر التحضير', 'بنوكُ اختبارات', 'سجلُّ الإنجاز', 'صفّي'].forEach(function (f) {
      if (t.indexOf(f) >= 0) say('⛔ بابُ معلّمٍ ظاهرٌ للطالب: ' + f);
    });
    var views = ['zad', 'nata2ij'];
    for (var i = 0; i < views.length; i++) {
      var before = (window.__ERR || []).length;
      location.hash = '#view/' + views[i];
      await wait(1600);
      var e = (window.__ERR || []).slice(before), tt = txt();
      /* ⚖️ **والأرضيّةُ ٢٥٠ لا ٣٠٠** (٢٠٢٦-٠٩-١٧): التذييلُ صار «(إعداد وتطوير: حيدر
         الهزيم)» وحدَها بأمرِ المالك — فذهبَ منه ≈٣٧ حرفًا («📦 إصدار المحتوى:
         ١٦٦ — ٢٠٢٦/٠٩/١٢ —») لا من الشاشة؛ فزادي ٣١٠ ← ٢٧٣ ونتائجي ٣٢٦ ← ٢٨٩
         وهما عامران بالصورة. والشاشةُ التي لا تُرسَم تبقى دون ١٥٠. */
      say((e.length || tt.length < 250 ? '⛔ ' : '✅ ') + views[i] + ' — طول=' + tt.length + (e.length ? ' → ' + e.join(' ; ') : ''));
      location.hash = '';
      await wait(600);
    }
    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
