/* ============================================================
   الاحتفاءُ بقدر النُّدرة — منصة فرسان العربية
   ============================================================
   كان `confetti` واحدًا لكلّ شيء: ينفجر للجولة التامّة كما ينفجر
   للرتبة الجديدة. وإذا استوى النادرُ والمعتادُ في الاحتفاء، لم يبقَ
   للنادر معنًى — فتذهب قيمةُ الاثنين معًا.

   فههنا أربعُ مراتب، تتصاعد بالمقدار والمدى واللون:

     'combo'  عتبةُ سلسلةٍ داخل الجولة   — لمحةٌ خفيفة
     'bonus'  هبةُ الجدول المتغيّر        — بين اللمحة والاحتفاء
     'round'  جولةٌ تامّةٌ أو رقمٌ قياسيّ — احتفاءٌ معتاد
     'quest'  مهمّةُ اليوم تمّت           — أوسع، بلونٍ ذهبيّ
     'rank'   رتبةٌ جديدة                — الأوسع، على دفعتين

   ولا صوتَ ههنا: الأصواتُ في `audio-manager` وحدَها، والمالكُ اشترط
   ألّا تكون موسيقى. ومن اختار تقليلَ الحركة في نظامه (`prefers-
   reduced-motion`) لم يُعرَض له شيء.
   ============================================================ */
window.FrsanCelebrate = (function () {
  'use strict';

  var TIERS = {
    combo: { count: 28,  spread: 45,  y: 0.7,  ticks: 120 },
    bonus: { count: 55,  spread: 60,  y: 0.68, ticks: 160, colors: ['#b8860b', '#d4af37', '#fff'] },
    round: { count: 90,  spread: 75,  y: 0.6,  ticks: 200 },
    quest: { count: 150, spread: 100, y: 0.6,  ticks: 240, colors: ['#b8860b', '#d4af37', '#fdfaf3'] },
    rank:  { count: 200, spread: 130, y: 0.55, ticks: 300, colors: ['#1e3a8a', '#b8860b', '#d4af37', '#fff'] }
  };

  function reduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }

  /* يُرجع true إن وقع الاحتفاء، وfalse إن تُرك (لا مكتبة، أو تقليلُ حركة،
     أو مرتبةٌ لا يعرفها) — فيتصرّف المُشغِّل على علم. */
  function fire(tier) {
    var t = TIERS[tier];
    if (!t || !window.confetti || reduced()) return false;
    var base = { particleCount: t.count, spread: t.spread, origin: { y: t.y }, ticks: t.ticks };
    if (t.colors) base.colors = t.colors;
    try { window.confetti(base); } catch (e) { return false; }
    /* الرتبةُ وحدَها على دفعتين: الثانيةُ من الجانبين بعد لحظة، فتُميَّز
       عمّا دونها بالشكل لا بالمقدار فحسب. */
    if (tier === 'rank') {
      setTimeout(function () {
        try {
          window.confetti({ particleCount: 80, angle: 60,  spread: 55, origin: { x: 0, y: 0.7 }, colors: t.colors });
          window.confetti({ particleCount: 80, angle: 120, spread: 55, origin: { x: 1, y: 0.7 }, colors: t.colors });
        } catch (e) {}
      }, 260);
    }
    return true;
  }

  return { fire: fire, TIERS: TIERS };
})();
