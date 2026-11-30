(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* ============================================================
     L4/رحلة ٢٢: سلسلةُ الآثارِ الأربع (أمرُ المالك ٢٠٢٦-١١-٠١ — `SEQ` في `school-decks.js`، و`deck-seq.js`)
     ============================================================
     من «الفهم ٤» في درسِ عمر (H12-027) يمضي «التناولُ التالي ←» بالآثار: صـ٢٣ (H12-017) ← أعلى صـ٣٨ (H12-028)
     ← صـ٥١ (H12-039) ← صـ٦٦ (H12-048 وفي ختامِها قوالبُ الأثر) ← «أغراض الخبر البلاغية» (H12-029) ← التوكيد (H12-030).
     ⚖️ ومن فتح صـ٥١ من قائمةِ موضوعِها مضى إلى «أضرب الخبر» (H12-040) كما كان — السلسلةُ لمن جاءها بزرِّها.
     ⛔ ولا تُمَسّ نافذةُ الفحصِ إلّا بما يفعله المعلّم: فتحُ العرضِ والتنقّلُ فيه وزرُّه. */
  function titleOf(html) { var m = /<title>([^<]*)<\/title>/.exec(html || ''); return m ? m[1] : ''; }
  async function openFrom(hid) {
    sessionStorage.setItem('frsan-open-hissa', hid);
    sessionStorage.setItem('frsan-auto-deck', '1');
    location.hash = '#tool/plan'; await wait(900);
    location.hash = '#tool/slides'; await wait(4200);
    return window.FrsanLastDeck || '';
  }
  function btn() {
    var fr = document.getElementById('frsan-deck-frame');
    return fr && fr.contentDocument ? fr.contentDocument.getElementById('nxt-b') : null;
  }
  async function press(prev) {
    var fr = document.getElementById('frsan-deck-frame'), fw = fr.contentWindow;
    var N = fr.contentDocument.querySelectorAll('.deck > section.slide').length;
    fw.go(N - 1); await wait(300);
    var NB = btn(); NB.click();
    var html = prev;
    for (var w1 = 0; w1 < 25 && html === prev; w1++) { await wait(400); html = window.FrsanLastDeck || ''; }
    return html;
  }
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/slides'; await wait(2600);
    for (var w0 = 0; w0 < 10 && !window.FRSAN_MUDHAKKIRA_TAWJIH; w0++) await wait(500);
    say((window.FrsanDeckSeq ? '✅' : '⛔') + ' `deck-seq.js` محمَّل');
    var html = await openFrom('H12-027');
    say('① ' + titleOf(html));
    var want = ['H12-017', 'H12-028', 'H12-039', 'H12-048', 'H12-029', 'H12-030'];
    /* العنوانُ عنوانُ الحصّةِ في المذكّرة (`SESSIONS` tanawul) لا عنوانُ العرض */
    var names = ['التذوق الفني —', '(أغراض الخبر البلاغية) — ١', 'التذوق الفني —', 'التذوق الفني — ١', '(أغراض الخبر البلاغية) — ٢', '(التوكيد) — ١'];
    for (var i = 0; i < want.length; i++) {
      var NB = btn();
      say(((NB && NB.getAttribute('data-h') === want[i]) ? '✅' : '⛔') + ' الزرُّ ← ' + want[i] + ' (' + (NB && NB.getAttribute('data-h')) + ')');
      if (!NB) break;
      html = await press(html);
      var t = titleOf(html);
      say(((t.indexOf(names[i]) >= 0) ? '✅' : '⛔') + ' فُتِح: ' + t);
      if (want[i] === 'H12-028') say((html.indexOf('خبرٌ يعرفه الجميع') < 0 ? '✅' : '⛔') + ' عرضُ الآثارِ بلا «أغراض الخبر»');
      if (want[i] === 'H12-048') say((html.indexOf('قوالب الأثر — اكتبها في دفترك') >= 0 ? '✅' : '⛔') + ' قوالبُ الأثرِ في ختامِ صـ٦٦');
      if (want[i] === 'H12-029') say((html.indexOf('خبرٌ يعرفه الجميع') >= 0 ? '✅' : '⛔') + ' «أغراض الخبر» تبدأ بأسفلِ صـ٣٨');
    }
    /* ② صـ٥١ من قائمتِها: ترتيبُ المذكّرة */
    html = await openFrom('H12-039');
    var NB2 = btn();
    say(((NB2 && NB2.getAttribute('data-h') === 'H12-040') ? '✅' : '⛔') + ' صـ٥١ من قائمتِها ← H12-040 (' + (NB2 && NB2.getAttribute('data-h')) + ')');
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR || []).length ? ' ' + window.__ERR.slice(0, 3).join(' | ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
