(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function vis(el) { return !!(el && el.offsetParent); }
  /* ============================================================
     L4/رحلة ١٦: التحدّي داخلَ دارِه — من اللوحِ إلى اللوحة
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٨: «لعبةُ س&ج كأنّها كيانٌ مستقلٌّ في وسطِ
     منصّةٍ مسبوكةٍ بقوّة». فتمشي هذه الرحلةُ طريقَ الطالبِ كلَّه:
       ① اللوح ← «تحدّي س&ج»: المجالاتُ الستّةُ بطاقاتِ فهرسٍ كأبوابِ اللوح.
       ② المجالُ صفحةٌ: زرُّ رجوعٍ واحدٌ في الرأسِ ومسارٌ، لا أزرارَ في الجوف.
       ③ الملخّصُ يُفتَح داخلَ المنصّة (إطارٌ) لا في لسانٍ جديد، ومادّةُ
          الطالبِ وحدَها (لا توجيهَ ولا نواتجَ ولا نماذجَ إعداد).
       ④ الرجوعُ يطوي صفحةً صفحةً حتّى المجالات.
       ⑤ «ابدأ» يكتب عقدَ الاختيارِ بعينِه (`source:'madrasa'`، مجالاتُ
          المجالِ المختار)، وتُفتَح اللوحةُ في إطارٍ فتُقاس قشرتُها: جلدُ
          القنديل، عنوانُ الدار، وعودتُها إلى اللوحِ لا إلى المدخل.
     ⚑ **واللوحةُ تُقاس في إطارٍ** لأنّ الرحلةَ تُقرأ من صفحةٍ واحدةٍ (`--dump-dom`)
       — والإطارُ يشارك `sessionStorage` فيقرأ العقدَ الذي كتبه «ابدأ».
     ⚑ **ويُمنَع الانتقالُ لا العقد**: يُعترَض `sessionStorage.setItem` فيُحفَظ
       العقدُ ثمّ يُرمى خطأٌ يوقف `location.href` — ويُطرَح هذا الخطأُ من العدّ.
     ============================================================ */
  (async function () {
   try {
    await wait(2000);
    location.hash = '#tool/duel';
    await wait(1800);
    var mount = document.getElementById('tool-mount');
    if (!mount) { say('⛔ لا جوفَ للأداة'); say('DONE'); return; }

    /* ① المجالاتُ بطاقاتِ فهرس */
    var cards = [].filter.call(mount.querySelectorAll('.bd-btn'), vis);
    var acadCards = [].filter.call(mount.querySelectorAll('.school-cats-grid, .school-semesters-grid, #school-review'), vis);
    say((cards.length === 6 ? '✅' : '⛔') + ' المجالاتُ بطاقاتُ فهرسٍ كأبوابِ اللوح: ' + cards.length + ' من ٦' +
        (acadCards.length ? ' — وبقيت شاشةُ الأكاديمية' : ''));
    var crumb0 = (document.querySelector('.mp-crumb') || {}).textContent || '';
    say((/تحدّي/.test(crumb0) ? '✅' : '⛔') + ' المسار: «' + crumb0 + '»');
    var disabled = cards.filter(function (c) { return c.disabled; }).length;
    say('   · مجالاتٌ بلا أسئلة (مقفلة): ' + disabled);

    /* ② المجالُ صفحةٌ برجوعٍ واحد */
    /* ⛔ **والقراءةُ ليست من هذه الرحلة**: صارت أوّلَ المجالاتِ وتُفتَح
       (رحلةُ ١٧ لها)، ولوحتُها مقاطعُ لا أسئلة — فتُتخطّى ههنا. */
    function notQiraa(c) { return !c.disabled && !/القراءة/.test((c.querySelector('.bd-t') || {}).textContent || ''); }
    var first = cards.filter(notQiraa)[0];
    if (!first) { say('⛔ لا مجالَ يُلعَب'); say('DONE'); return; }
    var catName = (first.querySelector('.bd-t') || {}).textContent || '';
    first.click();
    await wait(500);
    var backs = [].filter.call(document.querySelectorAll('#pg-screen #bd-back'), vis).length;
    var innerBacks = [].filter.call(mount.querySelectorAll('button'), function (b) { return vis(b) && /عودة|رجوع/.test(b.textContent); }).length;
    var crumb1 = (document.querySelector('.mp-crumb') || {}).textContent || '';
    say((backs === 1 && innerBacks === 0 ? '✅' : '⛔') + ' صفحةُ المجالِ: زرُّ رجوعٍ واحدٌ في الرأس (' + backs + ') ولا زرَّ في الجوف (' + innerBacks + ')');
    say((crumb1.indexOf(catName) > 0 ? '✅' : '⛔') + ' والمسارُ يحمل المجال: «' + crumb1 + '»');
    say((vis(document.getElementById('school-start')) ? '✅' : '⛔') + ' وزرُّ «ابدأ» ظاهر');
    say((cards.filter(vis).length === 0 ? '✅' : '⛔') + ' والمجالاتُ مطويّةٌ خلفَ الصفحة');

    /* ③ الملخّصُ داخلَ المنصّة، ومادّةُ الطالبِ وحدَها */
    var sums = [].slice.call(mount.querySelectorAll('.school-sum'));
    var names = sums.map(function (b) { return b.getAttribute('data-sum-name') || ''; });
    var teacherish = names.filter(function (n) { return /التوجيه|نواتج|نماذج إعداد|نماذجُ إعداد/.test(n); });
    say((sums.length ? '✅' : '⛔') + ' ملخّصاتُ الصفِّ: ' + sums.length + (teacherish.length ? ' — ⛔ ومنها مادّةُ معلّم: ' + teacherish.join(' · ') : ' — لا مادّةَ معلّمٍ فيها'));
    var blanks = mount.querySelectorAll('a[target="_blank"]').length;
    say((blanks === 0 ? '✅' : '⛔') + ' ولا وصلةَ تغادر الدار (target=_blank): ' + blanks);
    var opened = 0; var _open = window.open; window.open = function () { opened++; return null; };
    if (sums[0]) { sums[0].click(); await wait(1500); }
    window.open = _open;
    var fr = mount.querySelector('.school-sum-frame');
    var crumb2 = (document.querySelector('.mp-crumb') || {}).textContent || '';
    say((vis(fr) && !opened ? '✅' : '⛔') + ' الملخّصُ يُفتَح داخلَ المنصّة (إطارٌ ' + (vis(fr) ? 'ظاهر' : 'غائب') + ' · نوافذُ جديدة ' + opened + ')');
    say((crumb2.split(' › ').length === 3 ? '✅' : '⛔') + ' والمسارُ ثلاثُ درجات: «' + crumb2 + '»');
    var frSkin = '', frH1 = '';
    try { frSkin = fr.contentDocument.documentElement.getAttribute('data-skin') || ''; frH1 = getComputedStyle(fr.contentDocument.querySelector('h1')).color; } catch (e) {}
    say((frSkin === 'madrasa' ? '✅' : '⛔') + ' وصفحةُ الملخّصِ على جلدِ القنديل (data-skin=' + frSkin + ' · h1=' + frH1 + ')');

    /* ④ الرجوعُ يطوي صفحةً صفحة */
    document.getElementById('bd-back').click(); await wait(300);
    var s1 = vis(document.getElementById('school-start')) && !vis(mount.querySelector('.school-sum-frame'));
    document.getElementById('bd-back').click(); await wait(300);
    var s2 = [].filter.call(mount.querySelectorAll('.bd-btn'), vis).length === 6 && !vis(document.getElementById('school-start'));
    say((s1 && s2 ? '✅' : '⛔') + ' الرجوعُ يطوي الملخّصَ ثمّ المجالَ (' + (s1 ? '✓' : '✗') + (s2 ? '✓' : '✗') + ') والمسارُ: «' + (document.querySelector('.mp-crumb') || {}).textContent + '»');

    /* ⑤ «ابدأ» يكتب العقدَ — واللوحةُ في إطار */
    first = [].filter.call(mount.querySelectorAll('.bd-btn'), function (c) { return vis(c) && notQiraa(c); })[0];
    first.click(); await wait(400);
    var sel = null, errBefore = (window.__ERR || []).length;
    var _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      _set.call(this, k, v);
      if (k === 'frsan-selection') { try { sel = JSON.parse(v); } catch (e) {} throw new Error('__stop-nav'); }
    };
    try { document.getElementById('school-start').click(); } catch (e) {}
    Storage.prototype.setItem = _set;
    await wait(200);
    if (window.__ERR) window.__ERR = window.__ERR.filter(function (x) { return x.indexOf('__stop-nav') < 0; });
    if (!sel) { say('⛔ «ابدأ» لم يكتبْ عقدَ الاختيار'); say('DONE'); return; }
    say((sel.source === 'madrasa' ? '✅' : '⛔') + ' العقدُ يحمل مصدرَه (source=' + sel.source + ')');
    say((sel.gradeDisciplines && sel.gradeDisciplines.length ? '✅' : '⛔') + ' ومجالاتُ المجالِ المختار: ' + JSON.stringify(sel.gradeDisciplines));
    say('   · العنوان: ' + sel.title);

    var ifr = document.createElement('iframe');
    ifr.style.cssText = 'width:1280px;height:800px;position:fixed;top:0;left:0;opacity:.01';
    document.body.appendChild(ifr);
    ifr.src = 'play.html';
    await wait(3500);
    var d = null; try { d = ifr.contentDocument; } catch (e) {}
    if (!d || !d.body) { say('⛔ لم تُفتَحِ اللوحةُ في الإطار'); say('DONE'); return; }
    var skin = d.documentElement.getAttribute('data-skin');
    say((skin === 'madrasa' ? '✅' : '⛔') + ' اللوحةُ على جلدِ القنديل (data-skin=' + skin + ')');
    say((/دار الصاد/.test(d.title) ? '✅' : '⛔') + ' وعنوانُها عنوانُ الدار: «' + d.title + '»');
    var sheets = [].map.call(d.querySelectorAll('link[rel="stylesheet"]'), function (l) { return l.getAttribute('href'); });
    say((sheets.some(function (h) { return /alsad-theme\.css/.test(h); }) && sheets.some(function (h) { return /deck-fonts\.css/.test(h); }) ? '✅' : '⛔') +
        ' وتحمل جلدَ المنصّةِ وخطوطَها');
    /* ============================================================
       ⚖️ **وعددُ الميادينِ تابعٌ للوزاريِّ المفرَّغِ لا رقمٌ ثابت**
       (أمرُ المالك ٢٠٢٦-٠٩-١٨: «أخفِها عن اللعبةِ ولا تحذفْها»)
       ============================================================
       صارتِ اللوحةُ **وزاريّةً خالصة** (`hiddenFromBoard`)، فميادينُها
       ما فُرِّغَ له سؤالٌ وزاريٌّ بعينِه — وثمنُه مقيسٌ مكتوبٌ في
       `CLAUDE.md` §٣-٦-د: «لوحاتُ الابتدائيِّ خاوية، والسادسُ والتاسعُ
       عمودٌ واحد». ⛔ **فشرطُ أربعةٍ وعشرين خليّةً حكمٌ على ما قبلَ أمرِه**،
       وكان يُحمِرُّ الحارسَ على تنفيذٍ صحيح.
       ✅ **فالمقياسُ بنيةٌ لا عدد**: ميدانٌ فأكثرُ، وستُّ درجاتٍ لكلِّ
       ميدانٍ تامّة — والعددُ يُقال ليُرى نموُّه مع التفريغ. */
    var cells = d.querySelectorAll('.fortress-cell').length;
    var fields = cells / 6;
    say((cells >= 6 && cells % 6 === 0 ? '✅' : '⛔') +
        ' وخلايا اللوحة: ' + cells + ' (' + fields + ' ميدانًا × ٦ درجات — وزاريّةٌ خالصة، تنمو بالتفريغ)');
    var links = [].map.call(d.querySelectorAll('a[href]'), function (a) { return a.getAttribute('href'); });
    var toBoard = links.filter(function (h) { return /alsad-qal3a\.html#tool\/duel/.test(h); }).length;
    var toEntry = links.filter(function (h) { return /alsad\.html#duel|^index\.html/.test(h); }).length;
    say((toBoard > 0 && toEntry === 0 ? '✅' : '⛔') + ' وعودتُها إلى اللوحِ لا إلى المدخل (إلى اللوح ' + toBoard + ' · إلى المدخل ' + toEntry + ')');
    var back = d.getElementById('btn-back-primary');
    say((back && /اللوح/.test(back.textContent) ? '✅' : '⛔') + ' وزرُّ الرجوعِ يقول «عودة إلى اللوح»: «' + (back ? back.textContent.trim() : '—') + '»');
    var hdr = d.querySelector('.fortress-cell');
    var bg = hdr ? getComputedStyle(hdr).backgroundColor + ' / ' + (hdr.style.cssText || '').slice(0, 80) : '';
    say('   · لونُ الخليّة: ' + bg);
    /* ⑥ مصادرُ الخانات: الوزاريُّ أوّلًا، وما من صياغتِنا موسومٌ (أمرُ المالك ٢٠٢٦-٠٩-١٨) */
    var kinds = {}, ours = 0;
    [].forEach.call(d.querySelectorAll('.fortress-cell'), function (c) {
      var k = c.getAttribute('data-src-kind') || '?'; kinds[k] = (kinds[k] || 0) + 1;
      if (c.classList.contains('cell-ours')) ours++;
    });
    var moeCells = (kinds.exam || 0) + (kinds.tadrib || 0), oursKinds = (kinds.marja3 || 0) + (kinds.none || 0) + (kinds['?'] || 0);
    say('   · مصادرُ الخانات: ' + JSON.stringify(kinds));
    say((ours === oursKinds ? '✅' : '⛔') + ' وكلُّ خانةٍ من صياغتِنا تحمل وسمَها الظاهر (✎): ' + ours + ' من ' + oursKinds);
    say((moeCells > 0 ? '✅' : '⚠️') + ' وفي اللوحةِ خاناتٌ وزاريّةٌ بعينِها: ' + moeCells + ' من ' + cells + ' (' + Math.round(100 * moeCells / Math.max(1, cells)) + '%)');
    var c0 = d.querySelector('.fortress-cell');
    if (c0) {
      c0.click(); await wait(700);
      var ms = d.getElementById('modal-source');
      var msTxt = ms ? (ms.textContent || '').trim() : '';
      var msOk = ms && ms.style.display !== 'none' && (/^📜/.test(msTxt) || /^✎ صياغةُ المنصّة/.test(msTxt));
      say((msOk ? '✅' : '⛔') + ' وفي السؤالِ مصدرُه صريحًا: «' + msTxt.slice(0, 90) + '»');
      var k0 = c0.getAttribute('data-src-kind');
      say(((k0 === 'exam' || k0 === 'tadrib') === /^📜/.test(msTxt) ? '✅' : '⛔') + ' ووسمُ السؤالِ يطابق نوعَ خانتِه (' + k0 + ')');
    }
    var ferr = (ifr.contentWindow && ifr.contentWindow.__ERR) ? ifr.contentWindow.__ERR.length : 0;
    say('أخطاء=' + (window.__ERR || []).length + ' · في اللوحة=' + ferr);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
