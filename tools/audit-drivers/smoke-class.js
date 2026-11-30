(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  function txt() { return (document.body.innerText || '').replace(/\s+/g, ' ').trim(); }
  (async function () {
   try {
    await wait(2400);
    var A = window.FrsanAccount, B = window.FRSAN_SCHOOL_BOARD;
    say('isClass=' + (A && A.isClass()) + ' | inClass=' + (B && B.inClass()));
    ['teacher-solo', 'teacher-class', 'student-solo'].forEach(function (m) {
      var ids = (B.forMode(m) || []).filter(function (x) { return !x.hidden; }).map(function (x) { return x.id; });
      /* 📘📒 والدفترُ لسانٌ داخلَ الكتابِ (أمرُه ٠٩-١٦) — فثلاثةٌ ظاهرة */
      var ok = ids.length === 3 && ['slides','book','duel'].every(function (x) { return ids.indexOf(x) >= 0; });
      say((ok ? '✅ ' : '⛔ ') + m + ' → ' + ids.join(' · '));
    });
    var t = txt();
    ['دفتر التحضير', 'بنوكُ اختبارات', 'إعداداتُ حسابي', 'صفّي', 'سجلُّ الإنجاز'].forEach(function (f) {
      if (t.indexOf(f) >= 0) say('⛔ بابٌ ممنوعٌ ظاهرٌ في وضعِ الحصّة: ' + f);
    });
    ['عرض الدرس', 'الكتاب والدفتر', 'تحدّي'].forEach(function (f) {
      say((t.indexOf(f) >= 0 ? '✅ ' : '⛔ غائب: ') + f);
    });
    say((/تبقّى/.test(t) ? '✅' : '⛔') + ' عدّادُ الوقت' + (/مدِّدْ/.test(t) ? ' · ✅ التمديد' : ' · ⛔ لا تمديد'));
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
