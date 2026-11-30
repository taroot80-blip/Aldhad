(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  function vis(el) { return !!(el && el.offsetParent); }
  /* ============================================================
     L4/رحلة ١٧: قسمُ القراءة — متنٌ يُقرأُ وحكمٌ يُنقَّط
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٨: «افتحْ قسمَ القراءة، وتُعرَضُ فيها مقاطعُ من
     النصوصِ القرآنيّةِ والشعريّةِ والنثريّة، والمعلّمُ يجعل قائدَ الفريقِ
     يقرأ، فإذا أخطأَ خسِرَ السؤالَ وإذا أتقنَ كسبَه».

     ⚖️ **ولا يمسكُ هذا حارسُ شيفرة**: فيه ثلاثُ وصلاتٍ بين ثلاثِ طبقات —
     مجالٌ يُفتَح في اللوح، وعقدٌ يُكتَب، ولوحةٌ تُبنى من النصوصِ لا من
     البنك، ثمّ خليّةٌ تُكشَف بلا خيارات. **فلا يُقاس إلّا بالمشي.**

     ⚑ **واللوحةُ تُفتَح في إطارٍ** يشارك `sessionStorage` — كرحلةِ ١٦.
     ============================================================ */
  (async function () {
   try {
    await wait(2000);
    location.hash = '#tool/duel';
    await wait(1800);
    var mount = document.getElementById('tool-mount');
    if (!mount) { say('⛔ لا جوفَ للأداة'); say('DONE'); return; }

    /* ① بابُ القراءةِ مفتوحٌ في اللوح */
    var cards = [].filter.call(mount.querySelectorAll('.bd-btn'), vis);
    var qr = null;
    cards.forEach(function (c) { var t = (c.querySelector('.bd-t') || {}).textContent || ''; if (!qr && /القراءة/.test(t)) qr = c; });
    if (!qr) { say('⛔ لا مجالَ قراءةٍ في اللوح'); say('DONE'); return; }
    say((!qr.disabled ? '✅' : '⛔') + ' بابُ القراءةِ يُفتَح (وكان موسومًا «بلا أسئلة»)');
    var chip = (qr.querySelector('.bd-d') || {}).textContent || '';
    say((/يحكم المعلّم/.test(chip) ? '✅' : '⛔') + ' وبطاقتُه تقول مَن يحكم: «' + chip + '»');

    /* ② صفحتُه تُبيِّن القاعدة */
    qr.click(); await wait(500);
    var pgTxt = (mount.textContent || '');
    say((/كسبَ السؤال/.test(pgTxt) && /خسِرَه/.test(pgTxt) ? '✅' : '⛔') + ' وصفحتُه تنصُّ على الكسبِ والخسارة');
    var start = document.getElementById('school-start');
    say((start && /قراءة/.test(start.textContent) ? '✅' : '⛔') + ' وزرُّها زرُّ قراءةٍ لا تحدٍّ: «' + (start ? start.textContent.trim() : '—') + '»');

    /* ③ «ابدأ» يكتب عقدَ القراءة — ويُمنَع الانتقالُ لا العقد */
    var sel = null, _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      _set.call(this, k, v);
      if (k === 'frsan-selection') { try { sel = JSON.parse(v); } catch (e) {} throw new Error('__stop-nav'); }
    };
    try { start.click(); } catch (e) {}
    Storage.prototype.setItem = _set;
    await wait(200);
    if (window.__ERR) window.__ERR = window.__ERR.filter(function (x) { return x.indexOf('__stop-nav') < 0; });
    if (!sel) { say('⛔ «ابدأِ القراءة» لم يكتبْ عقدًا'); say('DONE'); return; }
    say((sel.qiraa === true && sel.grade ? '✅' : '⛔') + ' العقدُ يطلب القراءةَ ويحمل صفَّها (qiraa=' + sel.qiraa + ' · صف' + sel.grade + ')');

    /* ④ اللوحةُ تُبنى من النصوصِ لا من البنك */
    var ifr = document.createElement('iframe');
    ifr.style.cssText = 'width:1280px;height:860px;position:fixed;top:0;left:0;opacity:.01';
    document.body.appendChild(ifr);
    ifr.src = 'play.html';
    await wait(3500);
    var d = null, W = null;
    try { d = ifr.contentDocument; W = ifr.contentWindow; } catch (e) {}
    if (!d || !d.body) { say('⛔ لم تُفتَحِ اللوحةُ في الإطار'); say('DONE'); return; }
    var cells = d.querySelectorAll('.fortress-cell');
    say((cells.length >= 18 ? '✅' : '⛔') + ' خلايا القراءة: ' + cells.length);
    /* ⛔ ولا قلمَ (✎) على خليّةٍ — متنُ الكتابِ المقرَّرِ وزاريٌّ بعينِه */
    var ours = d.querySelectorAll('.fortress-cell.cell-ours').length;
    say((ours === 0 ? '✅' : '⛔') + ' ولا خليّةَ موسومةً بقلمِ «صياغةِ المنصّة»: ' + ours);

    /* ⑤ الخليّةُ متنٌ يُقرأ: بلا خيارات، بلا جواب، وأزرارُ الحكمِ حاضرة */
    /* ⚑ **يُعَدُّ المقفَلُ قبلَ النقرِ لا بعدَه**: فتحُ الخليّةِ يُقفِلها في الحال
       (`btn.classList.add('disabled')`)، فقياسُ الفرقِ بعدَ الفتحِ يعطي صفرًا
       أبدًا — زلّةٌ في المقياسِ لا في اللعبة. */
    var before = d.querySelectorAll('.fortress-cell.disabled').length;
    cells[0].click(); await wait(800);
    var on = d.body.className.indexOf('qiraa-on') >= 0;
    var note = d.getElementById('qiraa-note');
    var q = (d.getElementById('modal-question').innerText || '').trim();
    var mc = d.getElementById('mc-options');
    var ansSec = d.getElementById('answer-section');
    var head = d.getElementById('answer-heading');
    var oe = d.getElementById('owner-edit');
    var src = (d.getElementById('modal-source').innerText || '').trim();
    say((on && vis(note) ? '✅' : '⛔') + ' الخليّةُ خليّةُ قراءةٍ ولوحةُ حكمِها ظاهرة');
    say((q.length >= 40 ? '✅' : '⛔') + ' والمتنُ معروضٌ (' + q.length + ' حرفًا): «' + q.slice(0, 48).replace(/\n/g, ' ') + '…»');
    say((!vis(mc) ? '✅' : '⛔') + ' ولا خياراتٍ تُصحَّح آليًّا');
    say((!ansSec.classList.contains('hidden') ? '✅' : '⛔') + ' ولوحةُ الحكمِ مكشوفةٌ بلا انتظار');
    say((!vis(head) ? '✅' : '⛔') + ' ولا سطرَ «الإجابة» — فلا جوابَ في القراءة');
    say((!vis(oe) ? '✅' : '⛔') + ' ولا تحريرَ لمتنِ القراءةِ ولو كان المديرَ');
    say((/^📖/.test(src) && /ص \d+/.test(src) ? '✅' : '⛔') + ' وعزوُه صفحةُ الكتابِ المقرَّر: «' + src.slice(0, 60) + '»');

    /* ⑥ والحكمُ يُنقِّط: أتقنَ فكسبَ */
    var mode = W.MODE;
    try { if (mode === 'group') W.awardPoints(1); else W.soloMark('known'); } catch (e) { say('THROW حكم ' + e.message); }
    await wait(900);
    var after = d.querySelectorAll('.fortress-cell.disabled').length;
    var closed = d.getElementById('question-modal').classList.contains('hidden');
    say((after > before && closed ? '✅' : '⛔') + ' وإتقانُ القراءةِ يكسب الخليّةَ ويُغلِقها (' + before + ' ← ' + after + ' · النافذةُ ' + (closed ? 'أُغلِقت' : 'مفتوحة') + ')');

    /* ⑦ وأصنافُ النصوصِ الثلاثةُ في اللوحةِ نفسِها */
    var kinds = {};
    try {
      var b = W.FrsanQiraa.build({ grade: sel.grade, cols: 6, rows: 6, levels: W.FRSAN.levels });
      b.columns.forEach(function (c) { kinds[c.nusKindName] = (kinds[c.nusKindName] || 0) + 1; });
    } catch (e) {}
    say('   · أصنافُ نصوصِ الصفّ: ' + JSON.stringify(kinds));
    var ferr = (W && W.__ERR) ? W.__ERR.length : 0;
    say('أخطاء=' + (window.__ERR || []).length + ' · في اللوحة=' + ferr);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
