(function () {
  var O = document.getElementById('__out'), L = [];
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* ============================================================
     📜 L4/رحلة ١٤: **نصٌّ على الخشبِ بلا ورقةٍ تحته**
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٧ (بعد v810): «إلى الآنَ أجد بعضَ محتوياتِ
     المنصّةِ غيرَ واضحةٍ لأنّها على الخلفيّةِ مباشرةً دون صندوقِ ورقِ
     البردي».

     ⚖️ **وهذه غيرُ رحلةِ ١٣**: تلك تقيس **التباينَ** (أيُقرَأ الحبرُ
     على أرضِه؟) وقد صارت خضراء. وهذه تقيس **الأرضَ نفسَها**: أعلى
     المتنِ ورقةٌ أم خشبٌ عارٍ؟ فالحبرُ الفاتحُ على الخشبِ يُقرَأ ولا
     يُريح — والمتنُ الطويلُ يحتاج ورقةً يستقرُّ عليها.

     ⛔ **ولا يُبلَّغ عن كلِّ طليق**: أمرُ المالك ٢٠٢٦-٠٩-١٧ (v797) أنّ
     صندوقًا حول ثلاثِ كلماتٍ «يُفلطح التدرّجَ البصريّ» — فالعناوينُ
     والشاراتُ تبقى على الخشب. ✅ **فالمقياسُ: متنٌ يُقرَأ لا عنوانٌ
     يُلمَح** — أطولُ من `MINCH` حرفًا، أو سطرانِ فأكثر.
     ============================================================ */
  var MINCH = 25;          /* أقصرُ ما يُعَدُّ متنًا */
  /* ✅ **شاراتٌ مأذونٌ لها بالخشب** (أمرُ المالك ٢٠٢٦-٠٩-١٧ في v797: الصندوقُ
     حول الكلماتِ القليلةِ «يُفلطح التدرّجَ البصريّ»): عنوانُ العامِ فوقَ
     الاسم، وفتاتُ الطريقِ وسياقُ الصفّ، وسطرُ الإعدادِ في الذيل — كلُّها
     تُلمَح ولا تُقرَأ سطرًا سطرًا، فتبقى طليقةً على الرفوف.
     ⛔ **ولا يُزاد في القائمةِ صنفٌ إلّا بأمرِه** — وإلّا صار الحارسُ
     يُجيز ما شكا منه. */
  var FREE = ['q-eyebrow', 'q-ver', 'mp-crumb', 'mp-ctx'];
  /* ✅ **والعنوانُ شارةٌ بطبعِه**: `h1`–`h3` رأسُ شاشةٍ يُلمَح لا متنٌ يُقرَأ
     سطرًا سطرًا — فيبقى على الخشبِ كسائرِ الشارات. ⛔ وما دونَه (`h4` فما بعدُ)
     عناوينُ داخلَ المتنِ فتتبعُ ورقتَه. */
  var FREE_TAGS = { H1: 1, H2: 1, H3: 1 };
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
  /* 🪵 **والحَكَمُ ضياءُ الأرضِ لا اسمُها** (مراجعةُ ٢٠٢٦-٠٩-١٧): أوّلُ
     صياغةٍ عدَّت كلَّ صورةِ خلفيّةٍ ورقةً — والرفوفُ نفسُها صورة! فخرجَ
     الحارسُ أخضرَ وهو أعمى. ✅ فالورقةُ **أرضٌ فاتحة**، والخشبُ داكن:
     يُصعَد في الآباءِ إلى أوّلِ لونٍ مصمتٍ ويُقاس ضياؤه. */
  var PAPER = 0.35;        /* ما دونَه خشبٌ لا ورق */
  function surfaceOf(el) {
    var cur = el;
    while (cur && cur !== document.documentElement) {
      var c = rgb(getComputedStyle(cur).backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return { el: cur, L: lum(c) };
      cur = cur.parentElement;
    }
    return { el: document.body, L: 0 };
  }
  function nameOf(el) {
    return el.tagName.toLowerCase() +
      (typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  }
  function scan() {
    var bare = [];
    [].slice.call(document.querySelectorAll('body *')).forEach(function (el) {
      if (el.id === '__out' || (O && O.contains(el))) return;
      var cs = getComputedStyle(el);
      if (!el.offsetParent && cs.position !== 'fixed') return;
      if (cs.visibility === 'hidden' || +cs.opacity < 0.1) return;
      /* ⚠️ **والسطرُ المبنيُّ من أجزاءٍ سطرٌ واحد** (زلّةٌ كشفَها المالكُ
         ٢٠٢٦-٠٩-١٧ في «حلِّ الكتاب»): كان يُحسَب نصُّ العنصرِ **المباشرُ**
         وحدَه، وصفُّ التدريبِ متنُه في `<b>` و`<span>` — فالمباشرُ منه خمسةَ
         عشرَ حرفًا من ثلاثةٍ وخمسين، فمرَّ الصفُّ كلُّه بلا حساب.
         ✅ **فالمقياسُ ورقةُ المتنِ الصغرى**: عنصرٌ لا ابنَ له من نوعِ
         الكتلةِ فيه نصٌّ — يُقاس بنصِّه كلِّه (`textContent`). */
      var blockKid = [].slice.call(el.children).some(function (k) {
        if (!k.textContent.trim()) return false;
        var d = getComputedStyle(k).display;
        return d === 'block' || d === 'flex' || d === 'grid' || d === 'list-item' || d.indexOf('table') === 0;
      });
      if (blockKid) return;
      var txt = el.textContent.trim().replace(/\s+/g, ' ');
      if (txt.length < MINCH) return;
      var r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 10) return;
      if (FREE_TAGS[el.tagName]) return;
      if (typeof el.className === 'string' &&
          FREE.some(function (c) { return el.classList.contains(c); })) return;
      var s = surfaceOf(el);
      if (s.L >= PAPER) return;                  /* ✅ على ورقةٍ فاتحة */
      bare.push(nameOf(el) + ' (' + txt.length + 'ح · أرضٌ ' + Math.round(s.L * 100) + '٪) «' +
        txt.slice(0, 40) + '»');
    });
    return bare;
  }
  (async function () {
   try {
    await wait(2600);
    var all = [], seen = {};
    async function at(name) {
      await wait(1800);
      var bare = scan();
      bare.forEach(function (b) { if (!seen[b]) { seen[b] = 1; all.push(name + ' → ' + b); } });
      say((bare.length ? '⛔ ' : '✅ ') + name + ' — ' + bare.length);
    }
    await at('اللوح');
    for (var i = 0; i < TOOLS.length; i++) { location.hash = '#tool/' + TOOLS[i]; await at(TOOLS[i]); }
    /* 📗 **وحلُّ الكتابِ خلفَ بابَين** (شكوى المالك ٢٠٢٦-٠٩-١٧: «عايِنْ خلفيّةَ
       حلِّ الكتاب»): لا يُرى إلّا بفتحِ كتابٍ ثمّ درسٍ ثمّ طيّاتِه — وشاشةٌ
       لا يزورُها الحارسُ لا يحرسُها. */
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
    all.slice(0, 40).forEach(function (x) { say('   ' + x); });
    say(all.length ? '⛔ ' + all.length + ' متنًا على الخشبِ بلا ورقة' : '✅ كلُّ متنٍ على ورقتِه');
    say('أخطاء=' + ((window.__ERR || []).length));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
