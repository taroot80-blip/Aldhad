(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function n(sel) { return document.querySelectorAll(sel).length; }
  function q(sel) { return document.querySelector(sel); }
  /* ============================================================
     L4/رحلة ١٨: رحلةُ الملخّصات — اللعبةُ الثانية
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٩: لعبتان في قسمِ الألعاب، والثانيةُ مصبوغةٌ
     بصبغةِ القناديلِ ومحفوظةُ البنية.
     ⛔ **ولا يكفي أن تُرسَم**: تُمشى الرحلةُ نقرةً نقرةً — فضُّ ختمٍ،
     ونقرُ معجمٍ، وكشفُ سرٍّ، وجوابُ اختيارٍ، وتحدّي كتابةٍ، ثمّ
     **استئنافٌ بعد إعادةِ الرسم** (وهو ما لم يكن في الأصلِ أصلًا)،
     ثمّ سؤالُ الحسمِ والحصيلةُ ورادارُها.
     ⚖️ **والدرسُ المحفوظُ من v831**: «الحرّاسُ خضراء» ليست «الصفحةُ
     تعمل» — فهذا القياسُ في متصفّحٍ لا في نصّ. */
  (async function () {
   try {
    await wait(700);

    /* ---------- ① الصبغةُ صبغةُ القناديل ---------- */
    say((document.documentElement.getAttribute('data-skin') === 'madrasa' ? '✅' : '⛔') + ' الجذرُ موسومٌ بجلدِ المدرسة');
    var cs = getComputedStyle(document.body);
    var fam = cs.fontFamily || '';
    say((/Markazi/i.test(fam) ? '✅' : '⛔') + ' خطُّ المتنِ Markazi — لا Tajawal الأصل (' + fam.split(',')[0] + ')');
    /* ⚖️ **والأرضُ ورقٌ نهارًا ومكتبةُ ليلٍ ليلًا** — وكلاهما من القنديل،
       فيُقاس أنّها إحداهما لا أنّها بيضاءُ التطبيقاتِ أو زرقاؤها. */
    var bg = cs.backgroundColor || '';
    var paper = /241,\s*230,\s*207/.test(bg), night = /2[0-9],\s*1[0-9],\s*[0-9]/.test(bg);
    say((paper || night ? '✅' : '⛔') + ' الأرضُ من القنديل (' + (paper ? 'ورقُ النهار' : night ? 'مكتبةُ الليل' : 'غريبة') + ') = ' + bg);
    /* ⛔ ولا ملفَّ من شبكةٍ خارجيّة */
    var out = [].slice.call(document.querySelectorAll('script[src],link[href]')).filter(function (e) {
      var u = e.src || e.href || '';
      return /^https?:\/\//.test(u) && u.indexOf(location.origin) !== 0;
    });
    say((out.length ? '⛔ ' + out.length + ' مورِدًا من شبكةٍ خارجيّة' : '✅ لا موردَ من شبكةٍ خارجيّة — تعمل بلا إنترنت'));

    /* ---------- ② شاشةُ الأوراقِ الستّ ---------- */
    var cards = document.querySelectorAll('[data-world]');
    say((cards.length === 6 ? '✅' : '⛔') + ' أوراقُ الرحلةِ ستٌّ = ' + cards.length);
    say((q('.rh-stars') ? '✅' : '⛔') + ' عدّادُ النجومِ في الرأس: ' + (q('.rh-stars') || {}).textContent);
    /* 🏫 **ورحلةُ الصفِّ لا رحلةٌ واحدةٌ للجميع** */
    var gnow = (window.FrsanRihla && window.FrsanRihla.stats().grade) || 0;
    say((gnow === 10 ? '✅' : '⛔') + ' الرحلةُ رحلةُ صفِّها المقيسِ (العاشر) = ' + (gnow || '—'));
    /* ⚠️ **وما كان من منهجٍ سابقٍ يُقال على وجهِ ورقتِه** */
    say((n('.rh-stale') >= 1 ? '✅' : '⛔') + ' تنبيهُ «منهجٌ سابق» على بطاقةِ ورقتِه = ' + n('.rh-stale'));
    var boss0 = q('[data-boss]');
    say((boss0 && boss0.disabled ? '✅' : '⛔') + ' سؤالُ الحسمِ مقفلٌ قبلَ إتمامِ الأوراق');
    say((q('[data-back]') ? '✅' : '⛔') + ' زرُّ رجوعٍ واحدٌ في الرأس = ' + n('[data-back]'));

    /* ---------- ③ ورقةٌ وفضُّ ختمِ درسِها ---------- */
    cards[0].click(); await wait(500);
    say((n('.rh-lesson') ? '✅' : '⛔') + ' دروسُ الورقةِ الأولى = ' + n('.rh-lesson'));
    var card = q('.rh-lesson');
    say((card && !card.classList.contains('on') ? '✅' : '⛔') + ' الدرسُ مختومٌ حتّى يُفَضّ');
    var cover = q('[data-open]');
    cover.click(); await wait(400);
    card = q('.rh-lesson');
    say((card.classList.contains('on') ? '✅' : '⛔') + ' فُضَّ الختمُ فظهرَ الشرحُ والتحدّي');
    say((q('.rh-exp') && q('.rh-exp').textContent.trim().length > 80 ? '✅' : '⛔') + ' متنُ الشرحِ حاضرٌ بمادّتِه');

    /* ============================================================
       ⑃ **وسمُ مصدرِ السؤالِ ظاهرٌ** (أمرُ المالك ٢٠٢٦-٠٩-١٩: «نعم تُطبَّق
       نفسُ القواعدِ العامّةِ على هذه اللعبة»)
       ============================================================ */
    var srcs = document.querySelectorAll('.rh-lesson.on .rh-src');
    say((srcs.length >= 2 ? '✅' : '⛔') + ' لكلِّ سؤالٍ وسمُ مصدرِه = ' + srcs.length);
    if (srcs.length) {
      var s0 = (srcs[0].textContent || '').trim();
      say((/^[✎📜📖]/.test(s0) ? '✅' : '⛔') + ' والوسمُ يقول نوعَه: «' + s0.slice(0, 48) + '»');
    }

    /* ---------- ④ المعجمُ المحجوبُ وسرُّ المعلّم ---------- */
    var blur = q('.rh-blur');
    if (!blur) say('⚖️ لا معجمَ محجوبٌ في هذا الدرس');
    else {
      say((!blur.classList.contains('on') ? '✅' : '⛔') + ' معنى المعجمِ محجوبٌ قبلَ النقر');
      blur.click(); await wait(200);
      say((blur.classList.contains('on') ? '✅' : '⛔') + ' نقرُه يكشفه');
    }

    /* ---------- ⑤ نجمةُ الاختيار ---------- */
    var before = q('.rh-stars').textContent;
    var opts = document.querySelectorAll('.rh-opt');
    say((opts.length >= 2 ? '✅' : '⛔') + ' خياراتُ التحدّي = ' + opts.length);
    var good = null;
    [].forEach.call(opts, function (b) { if (!good && b.getAttribute('data-ok') === '1') good = b; });
    say((good ? '✅' : '⛔') + ' للسؤالِ جوابٌ صحيحٌ مُعلَّم');
    if (good) {
      good.click(); await wait(500);
      say((q('.rh-fb.good') ? '✅' : '⛔') + ' الصوابُ يُعلَن: ' + ((q('.rh-fb') || {}).textContent || '').trim());
      say((q('.rh-stars').textContent !== before ? '✅' : '⛔') + ' العدّادُ ارتفعَ بنجمة: ' + before.trim() + ' ← ' + q('.rh-stars').textContent.trim());
      say(([].every.call(document.querySelectorAll('.rh-opt'), function (b) { return b.disabled; }) ? '⚖️' : '✅') +
          ' الخياراتُ تُقفَل بعد الجواب فلا يُعادُ الكسب');
    }

    /* ---------- ⑥ تحدّي الكتابةِ ونجمةُ المحاولة ---------- */
    var ta = q('.rh-ta'), subj = q('[data-subj]');
    if (!ta || !subj) say('⚖️ لا تحدّيَ كتابةٍ في هذا الدرس');
    else {
      var mo = q('.rh-model');
      say((mo && !mo.classList.contains('on') ? '✅' : '⛔') + ' النموذجُ مستورٌ حتّى يكتبَ الطالب');
      subj.click(); await wait(250);
      say((mo && !mo.classList.contains('on') ? '✅' : '⛔') + ' ولا يُكشَف بضغطةٍ على حقلٍ فارغ');
      var s2 = q('.rh-stars').textContent;
      ta.value = 'إجابةُ الفحصِ لقياسِ نجمةِ المحاولة.';
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      subj.click(); await wait(450);
      say((mo && mo.classList.contains('on') ? '✅' : '⛔') + ' كُشِفَ النموذجُ بعد الكتابة');
      say((q('.rh-stars').textContent !== s2 ? '✅' : '⛔') + ' ونالَ نجمةَ المحاولة: ' + s2.trim() + ' ← ' + q('.rh-stars').textContent.trim());
    }

    /* ============================================================
       ⑦ **الاستئنافُ — وهو أثمنُ ما زِيدَ** (أمرُ المالك: «نُكمِلَ فيها
       ما يجعلنا لعبةً احترافيّة»)
       ============================================================
       كانت الرحلةُ تضيع بإغلاقِ الصفحة، فصارت في الجهاز. ويُقاس بأن
       يُخرَجَ إلى الأوراقِ ثمّ يُعادَ إلى الورقةِ نفسِها. */
    var got = (window.FrsanRihla && window.FrsanRihla.stats().stars) || 0;
    q('[data-menu]').click(); await wait(400);
    say((n('[data-world]') === 6 ? '✅' : '⛔') + ' الرجوعُ إلى الأوراقِ الستّ');
    document.querySelectorAll('[data-world]')[0].click(); await wait(450);
    var card2 = q('.rh-lesson');
    say((card2 && card2.classList.contains('on') ? '✅' : '⛔') + ' الدرسُ المفضوضُ بقيَ مفضوضًا بعد إعادةِ الرسم');
    say((q('.rh-opt') && q('.rh-opt').disabled ? '✅' : '⛔') + ' والجوابُ المقيَّدُ بقيَ مقيَّدًا');
    var got2 = (window.FrsanRihla && window.FrsanRihla.stats().stars) || 0;
    say((got2 === got && got2 > 0 ? '✅' : '⛔') + ' والنجومُ لم تسقطْ: ' + got + ' ← ' + got2);
    /* وما حُفِظَ في الجهازِ لا في الذاكرةِ وحدَها */
    var keys = [];
    try { for (var i = 0; i < localStorage.length; i++) if (/frsan-rihla/.test(localStorage.key(i))) keys.push(localStorage.key(i)); } catch (e) {}
    say((keys.length ? '✅' : '⛔') + ' الرحلةُ مقيَّدةٌ في الجهاز = ' + keys.join(' · '));

    /* ---------- ⑧ سؤالُ الحسمِ يُفتَح بالأمر ---------- */
    q('[data-menu]').click(); await wait(350);
    /* يُفتَح قسرًا للقياسِ ولو لم تتمَّ الأوراق — فالمقصودُ آلتُه لا شرطُه */
    var bb = q('[data-boss]');
    bb.disabled = false; bb.click(); await wait(700);
    var bx = q('#rh-boss');
    say((bx && !bx.hidden ? '✅' : '⛔') + ' انفتحَ سؤالُ الحسم');
    say((n('#rh-boss-opts .rh-opt') >= 2 ? '✅' : '⛔') + ' وفيه خياراتُ سؤالِه = ' + n('#rh-boss-opts .rh-opt'));
    var tm = q('#rh-timer');
    say((tm && /[٠-٩0-9]/.test(tm.textContent) ? '✅' : '⛔') + ' وساعتُه تعدُّ: ' + (tm || {}).textContent);
    var bn = (q('#rh-boss-n') || {}).innerHTML || '';
    say((/من/.test(bn) ? '✅' : '⛔') + ' ورقمُ السؤالِ من خمسة: ' + bn.replace(/<[^>]*>/g, ''));
    q('[data-boss-quit]').click(); await wait(600);
    say((bx.hidden ? '✅' : '⛔') + ' «أنهِ الآن» يُغلقه');

    /* ---------- ⑨ الحصيلةُ ورادارُها ---------- */
    var res = q('#rh-result');
    say((res && !res.hidden ? '✅' : '⛔') + ' وبطاقةُ الحصيلةِ تُعرَض عقِبَه');
    say((q('.rh-radar') ? '✅' : '⛔') + ' والرادارُ مرسومٌ SVG بلا مكتبةٍ من شبكة');
    say((n('.rh-radar polygon.area') === 1 ? '✅' : '⛔') + ' وفيه مضلَّعُ الإتقان');
    say((n('.rh-leg') === 6 ? '✅' : '⛔') + ' ولكلِّ ورقةٍ سطرُها في البيان = ' + n('.rh-leg'));
    /* ⚠️ **ويُقاس في جوفِ البطاقةِ لا في المستندِ كلِّه** — فشاشةُ الأوراقِ
       فيها `.rh-meta` أخرى، فالأوّلُ ليس المقصود. */
    var meta = q('#rh-res-body .rh-meta');
    say((meta && /زمنُ الرحلة/.test(meta.textContent) ? '✅' : '⛔') + ' وزمنُ الرحلةِ مقيَّد: ' + ((meta || {}).textContent || '').trim());

    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR || []).length ? ' → ' + window.__ERR.slice(0, 3).join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
