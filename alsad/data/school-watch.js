/* ============================================================
   مراقبةُ مكتبةِ الوزارة — ملفٌّ **مولَّد**، لا يُحرَّر بيد
   ============================================================
   يُولِّده `tools/moe/watch.js` في المواعيدِ الأربعةِ التي أمرَ بها
   المالك. وما ههنا **معرّفاتُ ملفّاتٍ وأوصافُها كما في المكتبة** —
   لا نصَّ ولا سؤالَ منقول.
   ============================================================ */
(function () {
  /* مواعيدُ المراجعةِ (يوم/شهر) — بأمرِ المالك ٢٠٢٦-٠٩-٠٦ */
  var MAWA3ID = [{"d":10,"m":9,"name":"مطلعُ الفصلِ الأوّل"},{"d":10,"m":12,"name":"قبيلَ اختباراتِ الفصلِ الأوّل"},{"d":10,"m":1,"name":"مطلعُ الفصلِ الثاني"},{"d":30,"m":4,"name":"قبيلَ اختباراتِ الفصلِ الثاني"}];

  /* ما رُفِعَ في المكتبةِ ولم يكن في خطِّ الأساس */
  var JADID = [

  ];

  function urlFor(n) {
    var b = 'https://elibrary.moe.edu.kw/api/File/download/';
    return b + (n.kind === 'book' ? 'book/' : 'examfile/') + n.id;
  }
  /* أقربُ موعدٍ قادمٍ من المواعيدِ الأربعة */
  function baadTali(now) {
    now = now || new Date();
    var best = null;
    for (var y = 0; y < 2; y++) {
      for (var i = 0; i < MAWA3ID.length; i++) {
        var m = MAWA3ID[i];
        var t = new Date(now.getFullYear() + y, m.m - 1, m.d);
        if (t >= new Date(now.getFullYear(), now.getMonth(), now.getDate()) &&
            (!best || t < best.tarikh)) best = { tarikh: t, name: m.name, d: m.d, m: m.m };
      }
    }
    return best;
  }
  /* أهوَ اليومُ موعدُ مراجعة؟ (بهامشِ ثلاثةِ أيّامٍ بعده) */
  function fiMaw3id(now) {
    now = now || new Date();
    for (var i = 0; i < MAWA3ID.length; i++) {
      var m = MAWA3ID[i];
      var t = new Date(now.getFullYear(), m.m - 1, m.d);
      var farq = (now - t) / 86400000;
      if (farq >= 0 && farq <= 3) return m;
    }
    return null;
  }

  window.FRSAN_MOE_WATCH = {
    MAWA3ID: MAWA3ID, JADID: JADID,
    akhirFahs: '2026-09-06',
    ORIGIN: { q: 'moe', a: 'moe' },
    urlFor: urlFor, baadTali: baadTali, fiMaw3id: fiMaw3id,
    count: function () { return JADID.length; }
  };
})();
