(function () {
  var O = document.getElementById('__out'), L = [];
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* ============================================================
     👁 L4/رحلة ١٣: **كلُّ نصٍّ ظاهرٍ يُقاس تباينُه بأرضِه الحقيقيّة**
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٧ بالصورة: «ما يبين الكلامُ في بعضِ أماكنِ
     المنصّة» — سجلُّ الإنجازِ كلُّه حبرٌ داكنٌ على خشبٍ داكن.

     ⚖️ **والعلّةُ في طريقةِ الإصلاحِ لا في موضعِه**: كان الحبرُ الفاتحُ
     يُعلَّق على الخشبِ **موضعًا موضعًا** (v796)، فما لم يخطرْ على البالِ
     بقيَ. فانقلبَ الأصلُ (`alsad-theme.css`): الفاتحُ يُورَث من الجسمِ،
     ويردُّه داكنًا كلُّ عنصرٍ يرسم أرضًا فاتحةً بنفسِه.

     ⛑ **وهذا الحارسُ يمسك الوجهَين**: يمشي على كلِّ شاشةٍ في الأدوارِ
     الثلاثة، ويأخذ كلَّ عنصرٍ فيه نصٌّ ظاهر، ويصعد في آبائِه حتّى يجدَ
     أوّلَ أرضٍ مصمتةٍ — فيقيس النسبةَ بينهما (WCAG). فما دون **٤٫٥:١**
     إخفاق: داكنًا على داكنٍ كان أو فاتحًا على فاتح.
     ⚠️ **والشفّافيّةُ تُخلَط بأرضِها قبل القياس** — وإلّا حُسِبَ الفاتحُ
     الشفّافُ داكنًا فخرجَ إخفاقٌ كاذب.
     ⛔ ولا يُعالَج إخفاقٌ بلونٍ لموضعِه بعينِه — بل بإحدى القائمتَين. */
  var MIN = 4.5;
  var TOOLS = ['plan', 'prep', 'slides', 'book', 'mudhakkira', 'exam', 'class'];
  function rgb(s) {
    s = String(s);
    if (s.indexOf('color(') === 0) {
      var m0 = (s.match(/[\d.]+/g) || []).map(Number);
      return [m0[0] * 255, m0[1] * 255, m0[2] * 255].concat(m0.length > 3 ? [m0[3]] : []);
    }
    return (s.match(/[\d.]+/g) || []).map(Number);
  }
  function lum(c) {
    var f = c.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  }
  function mix(fg, bg) {
    var a = fg[3] === undefined ? 1 : fg[3];
    return [0, 1, 2].map(function (i) { return fg[i] * a + bg[i] * (1 - a); });
  }
  function bgOf(el) {
    var e = el;
    while (e && e !== document.documentElement) {
      var c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return c;
      e = e.parentElement;
    }
    return [26, 19, 12];   /* أرضُ الرفوفِ بعد الحجاب */
  }
  function scan() {
    var bad = [];
    [].slice.call(document.querySelectorAll('body *')).forEach(function (el) {
      /* ⛔ ولوحُ القياسِ نفسُه ليس من المنصّة — يحقنه الحارسُ فيُحسَب عليها */
      if (el.id === '__out' || (O && O.contains(el))) return;
      var cs = getComputedStyle(el);
      if (!el.offsetParent && cs.position !== 'fixed') return;
      if (cs.visibility === 'hidden' || +cs.opacity < 0.1) return;
      var txt = [].slice.call(el.childNodes).filter(function (n) { return n.nodeType === 3 && n.textContent.trim(); })
        .map(function (n) { return n.textContent.trim(); }).join(' ');
      if (!txt) return;
      var r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      var bg = bgOf(el);
      var L1 = lum(mix(rgb(cs.color), bg)), L2 = lum(bg);
      var ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      if (ratio < MIN) {
        bad.push(Math.round(ratio * 10) / 10 + ':1 ' + el.tagName.toLowerCase() +
          (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') +
          ' «' + txt.slice(0, 28) + '»');
      }
    });
    return bad;
  }
  (async function () {
   try {
    await wait(2600);
    var all = [], seen = {};
    async function at(name) {
      await wait(1800);
      var bad = scan();
      bad.forEach(function (b) { var k = b.split(' «')[0]; if (!seen[k]) { seen[k] = 1; all.push(name + ' → ' + b); } });
      say((bad.length ? '⛔ ' : '✅ ') + name + ' — ' + bad.length);
    }
    await at('اللوح');
    for (var i = 0; i < TOOLS.length; i++) { location.hash = '#tool/' + TOOLS[i]; await at(TOOLS[i]); }
    /* 📗 **وحلُّ الكتابِ خلفَ بابَين فلا يُقاس** (٢٠٢٦-٠٩-١٧): شاشةٌ لا
       يزورُها الحارسُ لا يحرسُها — وقد خرجَ منها متنٌ داكنٌ على خشبٍ داكنٍ
       لم يُمسِكْه أحد. فيُدخَل كتابٌ ثمّ درسٌ ثمّ تُفتَح طيّاتُه. */
    location.hash = '#tool/book'; await wait(1600);
    var bk = document.querySelector('[data-book-idx]');
    if (bk) {
      bk.click(); await wait(1400);
      var ls = document.querySelector('[data-book-lsn]');
      if (ls) {
        ls.click(); await wait(1600);
        [].slice.call(document.querySelectorAll('details')).forEach(function (d) { d.open = true; });
        await at('حلُّ الكتاب');
      }
    }
    all.slice(0, 20).forEach(function (x) { say('   ' + x); });
    say(all.length ? '⛔ ' + all.length + ' نصًّا دون ' + MIN + ':1 — والعلاجُ في قائمتَي `alsad-theme.css` لا بلونٍ لموضعِه'
                   : '✅ لا نصَّ دون ' + MIN + ':1 — كلُّ حبرٍ يُقرأ على أرضِه');
    say('أخطاء=' + ((window.__ERR || []).length));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
