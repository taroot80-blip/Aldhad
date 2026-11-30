(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ============================================================
     L4/رحلة ٢١: كلُّ تناولٍ عرضٌ مستقلّ، وفي آخرِه «التناولُ التالي ←»
     (أمرُ المالك ٢٠٢٦-١٠-١١ — **نَسَخَ** قرارَ ٢٠٢٦-٠٩-٢٧ «التناولُ المقسومُ عرضٌ واحد»)
     ============================================================
     «النعت» ١–٤ في الدفتر أربعُ حصص، وكانت عرضًا واحدًا. فصارت أربعةَ عروض:
     يُفتَح من حصّتِه الثانيةِ فلا يحمل إلّا شرائحَها، وعلى شريحتِه الأخيرةِ وحدَها
     زرُّ «التناولُ التالي ←» إلى الثالثة، فإذا ضُغِطَ فُتِحَ عرضُها مكانَه.
     ⛔ **ولا تُمَسّ نافذةُ الفحصِ** إلّا بما يفعله المعلّم: التنقّلُ في العرضِ وزرُّه. */
  function hidsIn(html) {
    var o = {}, re = /data-hid="([^"]+)"/g, m;
    while ((m = re.exec(html))) o[m[1]] = 1;
    return Object.keys(o);
  }
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/slides'; await wait(2600);
    var T = window.FRSAN_MUDHAKKIRA_TAWJIH;
    for (var w0 = 0; w0 < 10 && !T; w0++) { await wait(500); T = window.FRSAN_MUDHAKKIRA_TAWJIH; }
    /* ① يُفتَح العرضُ من الحصّةِ الثانيةِ — كما يفعل 🎞️ في «دفتري» */
    sessionStorage.setItem('frsan-open-hissa', 'H12-007');
    sessionStorage.setItem('frsan-auto-deck', '1');
    location.hash = '#tool/plan'; await wait(900);
    location.hash = '#tool/slides'; await wait(4200);
    var fr = document.getElementById('frsan-deck-frame');
    var html = window.FrsanLastDeck || '';
    if (!html || !fr) { say('⛔ لم يُبنَ العرضُ في إطاره'); say('DONE'); return; }
    var hs = hidsIn(html);
    say((!/var GRP=1;/.test(html) && hs.filter(function (h) { return h !== 'H12-007'; }).length === 0 ? '✅' : '⛔') +
        ' عرضُ «النعت ٢» وحدَه — لا جماعةَ ولا شرائحَ من حصصٍ أخرى (' + JSON.stringify(hs) + ')');
    say((!/<title>السلامة اللغوية \(النعت\) — عرض الدرس<\/title>/.test(html) ? '✅' : '⛔') + ' عنوانُه ليس عنوانَ العرضِ المدموجِ القديم');
    var fw = fr.contentWindow, fd = fr.contentDocument;
    var N = fd.querySelectorAll('.deck > section.slide').length;
    say('عددُ الشرائح = ' + N);
    /* ② الزرُّ مستورٌ قبل الأخيرة، ظاهرٌ عليها، ويحمل الحصّةَ الثالثة */
    var NB = fd.getElementById('nxt-b');
    if (!NB) { say('⛔ لا زرَّ «التناولُ التالي» في عرضِ النعت ٢'); say('DONE'); return; }
    say((NB.getAttribute('data-h') === 'H12-008' ? '✅' : '⛔') + ' الزرُّ يشير إلى الحصّةِ الثالثة (' + NB.getAttribute('data-h') + ')');
    fw.go(0); await wait(250);
    say((NB.hidden ? '✅' : '⛔') + ' الزرُّ مستورٌ على الشريحةِ الأولى');
    fw.go(N - 1); await wait(300);
    say((!NB.hidden ? '✅' : '⛔') + ' الزرُّ ظاهرٌ على الشريحةِ الأخيرة');
    /* ③ الضغطُ يفتح عرضَ الحصّةِ الثالثةِ مكانَه */
    NB.click();
    var html2 = html;
    for (var w1 = 0; w1 < 20 && html2 === html; w1++) { await wait(400); html2 = window.FrsanLastDeck || ''; }
    var fr2 = document.getElementById('frsan-deck-frame');
    var hs2 = hidsIn(html2);
    say((html2 !== html && fr2 ? '✅' : '⛔') + ' فُتِحَ عرضٌ جديدٌ في الإطار بعد الضغط');
    say((hs2.filter(function (h) { return h !== 'H12-008'; }).length === 0 ? '✅' : '⛔') + ' والعرضُ الجديدُ عرضُ «النعت ٣» وحدَه (' + JSON.stringify(hs2) + ')');
    var nb2 = fr2 && fr2.contentDocument && fr2.contentDocument.getElementById('nxt-b');
    say((nb2 && nb2.getAttribute('data-h') === 'H12-009' ? '✅' : '⛔') + ' وزرُّه يشير إلى الرابعة (' + (nb2 && nb2.getAttribute('data-h')) + ')');
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR || []).length ? ' ' + window.__ERR.slice(0, 3).join(' | ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
