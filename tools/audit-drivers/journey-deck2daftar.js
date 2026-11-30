(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  var CAP = '';
  /* ⚑ **والعرضُ صار في إطارٍ داخلَ الصفحةِ لا في نافذةٍ** (أمرُ المالك
     ٢٠٢٦-٠٩-٢٠) — فنصُّه يُقرأُ من `FrsanLastDeck`، والالتقاطُ من
     `window.open` يبقى للنسخةِ البديلةِ إن تعذّرَ الإطار. */
  window.open = function () { return { document: { write: function (h) { CAP = h; }, close: function () {} }, focus: function () {} }; };
  function deckHtml() { return CAP || window.FrsanLastDeck || ''; }
  /* ============================================================
     L4/رحلة ١٥: ما صُحِّحَ في العرضِ يُقرأ في الدفتر
     ============================================================
     شكوى المالك ٢٠٢٦-٠٩-١٨: «عدّلتُ الأجوبةَ في العرضِ فلم تتعدّلْ في
     الدفتر، وأنا طلبتُ هذه العلاقة».

     ⚖️ **ولِمَ لم يمسكْها حارسُ الشيفرة؟** لأنّ كلَّ قطعةٍ كانت صحيحةً
     وحدَها: `deckEditsPull` تكتب في المخزنِ صحيحًا، و`nbRevealBody` تقرأ
     الملفَّ المشحونَ صحيحًا — **والعطبُ في الوصلِ بينهما لا في طرفٍ**.
     فلا يمسكُه إلّا قياسٌ يمشي الطريقَ كلَّه: يُكتَب في العرضِ ثمّ يُقرأ
     في الدفتر.

     ⚑ **ونافذةُ العرضِ لا تُفتَح ههنا** (كروميوم بلا رأسٍ يحجبها، وسائرُ
     الرحلاتِ تلتقط `document.write`)، فيُكتَب **ما تكتبه هي بعينِه** في
     خزينِ الجهاز: `frsan-deck-edit:<صفّ>|<فصل>|<معرّفُ الدرس>` وفي جوفِه
     `{ qa: { qi, q, a } }` — وهو عقدُ `edSave` نفسُه. ثمّ يُفتَح الدفترُ
     **من بابِه الذي يفتحه المعلّم** ويُقاس ما يظهر.
     ============================================================ */
  (async function () {
   try {
    await wait(2200);
    /* ⚑ **وملفُّ الدفترِ ثقيلٌ يُجلَب عند فتحِ أوّلِ أداة** (`ensureHeavy`) —
       فلا يُسأل عنه قبل أن تُفتَح أداةٌ (زلّةٌ أعطت ⛔ كاذبًا أوّلَ تشغيلة). */
    location.hash = '#tool/book';
    await wait(2600);
    var MU = window.FrsanMu3allim, T = window.FRSAN_MUDHAKKIRA_TAWJIH;
    for (var w0 = 0; w0 < 10 && !T; w0++) { await wait(500); T = window.FRSAN_MUDHAKKIRA_TAWJIH; }
    if (!T || !T.SESSIONS) { say('⛔ لا دفترَ قسمٍ محفوظٌ — لا شيءَ يُقاس'); say('DONE'); return; }
    var p = {};
    try { p = JSON.parse(localStorage.getItem('frsan-madrasa-path') || '{}'); } catch (e) {}
    var gr = +p.grade || 12, sm = p.sem || 's1';
    var hs = T.SESSIONS[gr + '-' + sm] || [];
    /* أوّلُ حصّةٍ لها سؤالٌ بجوابٍ — وهي موضعُ القياس */
    var h = null;
    for (var i = 0; i < hs.length; i++) {
      if ((hs[i].qs || []).some(function (q) { return String(q.a || '').trim(); })) { h = hs[i]; break; }
    }
    if (!h) { say('⛔ لا حصّةَ فيها جوابٌ في هذا الصفّ'); say('DONE'); return; }
    var qi = 0;
    for (var k = 0; k < h.qs.length; k++) { if (String(h.qs[k].a || '').trim()) { qi = k; break; } }
    var was = String(h.qs[qi].a || '');
    say('الحصّة: ' + h.id + ' · السؤال ' + (qi + 1) + ' · جوابُه المشحونُ ' + was.length + ' حرفًا');

    /* ① يُكتَب تعديلُ العرضِ كما تكتبه نافذتُه بعينِها */
    var MARK = 'جوابٌ صحّحه المعلّمُ في العرضِ ٤٢٧';
    var key = 'frsan-deck-edit:' + gr + '|' + sm + '|HS|' + h.id;
    var m = {}; m['9'] = { sig: '', h: null, b: null, qa: { qi: qi, q: h.qs[qi].q, a: MARK } };
    localStorage.setItem(key, JSON.stringify(m));
    say('✅ كُتِبَ في ' + key);

    /* ② ثمّ يُفتَح الدفترُ من بابِه — ولا يُمَرُّ بشاشةِ العرضِ قبلَه،
          فذاك هو موضعُ الشكوى بعينِه: عدَّلَ ثمّ مضى إلى الدفترِ رأسًا. */
    location.hash = '#tool/book';
    await wait(2200);
    var btn = null;
    document.querySelectorAll('[data-nbk][data-act="reveal"]').forEach(function (b) {
      if (!btn && (b.getAttribute('data-nbk') || '').indexOf('tw') === 0) btn = b;
    });
    if (!btn) { say('⛔ لا زرَّ «عايِنْ» للدفترِ في شاشةِ «الكتاب والدفتر»'); say('DONE'); return; }
    btn.click();
    await wait(1600);
    /* ⚠️ **ولا يُقاس بـ`innerText`** (زلّةُ المقياسِ نفسِه): الجوابُ مخفيٌّ
       خلفَ العينِ حتّى يكشفَه المعلّم، و`innerText` لا يرى المخفيّ —
       فيشهد بالغيابِ وهو حاضر. فيُقاس **متنُ الصفحةِ كلُّه**. */
    var txt = (document.body.textContent || '');
    var seen = txt.indexOf(MARK) >= 0;
    /* ⚠️ **ووجودُ النصِّ في الصفحةِ ليس حكمًا** (زلّةٌ في المقياسِ نفسِه):
       جُرِّب بالعلّةِ مُعادةً فشهِدَ بالصوابِ والمعروضُ قديم — فالحكمُ
       على **صندوقِ الجوابِ المعروضِ** (`.nv-a`) وحدَه، وما عداه خبرٌ. */
    say('   · أثرُه في متنِ الصفحة: ' + (seen ? 'موجود' : 'لا شيء') + ' (خبرٌ لا حكم)');
    /* ⚑ **وأينَ وُجِد؟** — فصندوقُ التحريرِ يحمل الجوابَ كذلك، فلو قُنِعَ
       بوجودِه في الصفحةِ شهِدَ المقياسُ بالصوابِ والمعروضُ قديم. */
    var inAns = 0, inEdit = 0;
    document.querySelectorAll('.nv-a').forEach(function (x) { if ((x.textContent || '').indexOf(MARK) >= 0) inAns++; });
    document.querySelectorAll('.nv-e textarea, textarea').forEach(function (x) { if ((x.value || '').indexOf(MARK) >= 0) inEdit++; });
    say((inAns ? '✅' : '⛔') + ' وهو في صندوقِ الجوابِ المعروضِ نفسِه (nv-a=' + inAns + ' · محرِّر=' + inEdit + ')');
    /* 🔎 وإن أخفقَ فأينَ انقطعَ الطريق؟ — يُقرأ المخزنانِ بأعيانِهما */
    if (!seen) {
      var left = null;
      try { left = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
      say('   · الطلبُ المعلَّقُ بعدَه: ' + (left ? JSON.stringify(left).slice(0, 120) : 'لا شيء'));
      var st = window.FrsanStore, rec = null;
      try { rec = st && st.get && st.get('notebooks', 'nb|' + gr + '|' + sm); } catch (e) {}
      if (!rec) { try { rec = (st && st.all && st.all('notebooks')) || null; } catch (e) {} }
      say('   · سجلُّ الدفترِ عند المعلّم: ' + (rec ? JSON.stringify(rec).slice(0, 200) : 'لا شيء'));
      say('   · مفاتيحُ التخزين: ' + Object.keys(localStorage).filter(function (x) {
        return x.indexOf('frsan') === 0; }).slice(0, 12).join(' · '));
    }

    /* ③ وورقةُ الدفترِ المنزَّلةُ بالحلول — الطريقُ الثاني الذي يقرأ الأجوبة */
    var body = '';
    if (MU && MU.__twBookBody) body = MU.__twBookBody(gr, sm, true);
    if (!body) {
      /* لا مِقبضَ مكشوفًا: يُقاس زرُّ التنزيلِ بأنّه يبني من المصدرِ نفسِه */
      say('… ورقةُ التنزيلِ تُقاس بالشيفرةِ لا ببنائها (لا مِقبضَ مكشوف)');
    } else {
      say((body.indexOf(MARK) >= 0 ? '✅' : '⛔') + ' الجوابُ المصحَّحُ في ورقةِ الدفترِ المنزَّلة');
    }

    /* ④ ولا يُتلَف الجوابُ إن حُفِظَت شريحةٌ بلا صندوقِ جواب */
    var m2 = {}; m2['9'] = { sig: '', h: null, b: null, qa: { qi: qi, q: h.qs[qi].q } };
    localStorage.setItem(key, JSON.stringify(m2));
    location.hash = '#tool/plan'; await wait(700);
    location.hash = '#tool/book'; await wait(1800);
    var b2 = null;
    document.querySelectorAll('[data-nbk][data-act="reveal"]').forEach(function (b) {
      if (!b2 && (b.getAttribute('data-nbk') || '').indexOf('tw') === 0) b2 = b;
    });
    if (b2) { b2.click(); await wait(1500); }
    var txt2 = (document.body.textContent || '');
    say((txt2.indexOf(MARK) >= 0 ? '✅' : '⛔') + ' وحفظُ شريحةٍ بلا جوابٍ لا يمحو ما صُحِّح');

    say('أخطاء=' + (window.__ERR || []).length);
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
