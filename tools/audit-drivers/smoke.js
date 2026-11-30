(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  function txt() { return (document.body.innerText || '').replace(/\s+/g, ' ').trim(); }
  /* L3: كلُّ أداةٍ في اللوح — صفرُ أخطاءٍ، ولا شاشةٌ فارغة، ولا تجاوزُ عرض */
  var TOOLS = ['plan', 'prep', 'slides', 'book', 'mudhakkira', 'exam', 'class'];
  (async function () {
   try {
      await wait(2200);
      var base = (window.__ERR || []).length;
      say('اللوح: طول=' + txt().length + ' | أخطاءٌ عند التحميل=' + base);
      if (txt().length < 300) say('⛔ اللوحُ شبهُ فارغ');
      /* 🎮 **وقسمُ اللعبِ لعبتان** (أمرُ المالك ٢٠٢٦-٠٩-١٩: «فيصبح لدينا
         لعبتان») — تحدّي س&ج ورحلةُ الملخّصات، وصفحةُ الثانيةِ موصولةٌ. */
      var duel = document.querySelector('[data-go="duel"]');
      var rihla = document.querySelector('a.bd-btn[href="rihla.html"]');
      say((duel && rihla ? '✅' : '⛔') + ' قسمُ اللعبِ لعبتان: ⚔️ تحدّي س&ج ' +
          (duel ? '✅' : '⛔') + ' · 🗺️ رحلةُ الملخّصات ' + (rihla ? '✅' : '⛔'));
      for (var i = 0; i < TOOLS.length; i++) {
        var before = (window.__ERR || []).length;
        location.hash = '#tool/' + TOOLS[i];
        await wait(1800);
        var t = txt(), e = (window.__ERR || []).slice(before);
        var h2 = (document.querySelector('h2') || {}).textContent || '';
        var wide = document.documentElement.scrollWidth > window.innerWidth + 4;
        var bad = [];
        if (e.length) bad.push('خطأ: ' + e.join(' ; '));
        /* ⚖️ **والسقفُ ٣٥٠ لا ٥٠٠** (نظامُ الضاد ٢٠٢٦-٠٩-١٦): ذهبَ من كلِّ أداةٍ
           ما كان مكرَّرًا — عينُ الرأسِ («منهجُ العام الدراسيّ… دولة الكويت») واسمُ
           الأداةِ في سطرِ المسارِ والصفُّ والفصلُ في العنوانِ ورأسِ البطاقة —
           ≈١١٠ حرفًا. فالدفترُ المطويُّ صار ٤٠٩ والدفترُ ٤٥٥ **وهما عامران**
           (قِيسا بالصورة). والأداةُ التي لا تُرسَم تبقى دون ٢٠٠: سطرُ المسارِ والتذييل. */
        if (t.length < 350) bad.push('شاشةٌ شبهُ فارغة (' + t.length + ')');
        if (wide) bad.push('تجاوزُ عرضٍ أفقيّ');
        if (/undefined|NaN|\[object/.test(t)) bad.push('نصٌّ نائبٌ في الشاشة');
        say((bad.length ? '⛔ ' : '✅ ') + TOOLS[i] + ' — «' + h2.trim().slice(0, 34) + '»' + (bad.length ? ' → ' + bad.join(' · ') : ''));
        location.hash = '';
        await wait(700);
      }
      say('أخطاءٌ كلّيّة=' + (window.__ERR || []).length + ((window.__ERR || []).length ? '\n  ' + window.__ERR.slice(0, 5).join('\n  ') : ''));
      say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
