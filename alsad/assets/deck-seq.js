/* ⛓️ **سلاسلُ الترتيب في «التناولُ التالي ←»** (أمرُ المالك ٢٠٢٦-١١-٠١ — مواصفتُها في مهارةِ `dars-namudhaji` §١٥-ب)
   ============================================================
   البيانُ في `FRSAN_SCHOOL_DECKS.SEQ['<صفّ>-<فصل>']`: سلاسلُ معرّفاتِ حصصٍ بترتيبِ التدريس. و`twNextOf` في `mu3allim.js`
   يسأل هنا قبل ترتيبِ المذكّرة:
   - **الأوّلُ بابُها دائمًا** — التالي بعدَه ثانيها.
   - **وما بعدَه لا يتبعها إلّا من جاءه بزرِّها**: `arrive` يحفظ الحصّةَ التي وصلها الزرُّ وموضعَها في القائمة، فإن اختار
     المعلّمُ حصّةً أخرى تغيّر الموضعُ فسقطت السلسلة — ومن فتح الحصّةَ من قائمةِ موضوعِها مضى بترتيبِ المذكّرة.
   - **والأخيرُ مخرجُها**: ما بعدَه ترتيبُ المذكّرة.
   ملفٌّ مستقلٌّ لأنّ `mu3allim.js` لا يكبر (`tools/size_guard.py`). */
(function (w) {
  'use strict';
  var at = null;
  /* `rowOf(hid)` ← صفُّ الحصّةِ في قائمةِ الدفترِ أو null */
  function next(key, hid, idx, rowOf) {
    var SD = w.FRSAN_SCHOOL_DECKS, S = SD && SD.SEQ && SD.SEQ[key];
    if (!S || !hid) return null;
    var viaBtn = !!(at && at.hid === hid && at.idx === idx);
    for (var c = 0; c < S.length; c++) {
      var i = S[c].indexOf(hid);
      if (i < 0 || i >= S[c].length - 1 || (i > 0 && !viaBtn)) continue;
      var r = rowOf(S[c][i + 1]);
      if (r) return { hid: r.hissaId, lid: r.id, name: r.name, seq: true };
    }
    return null;
  }
  /* وصلَ الزرُّ حصّةً: `hid` فارغٌ إن لم يكن الزرُّ حلقةً في سلسلة */
  function arrive(hid, idx) { at = hid ? { hid: hid, idx: idx } : null; }
  w.FrsanDeckSeq = { next: next, arrive: arrive };
}(window));
