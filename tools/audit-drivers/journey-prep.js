(function () {
  var O = document.getElementById('__out'), L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { L.push(s); O.textContent = L.join('\n'); }
  /* L4/رحلة ٢: تحضيرُ حصّة — فتحُ درسٍ · ✨ املأْ · ✅ اعتمدْ · 👁 معاينة
     ============================================================
     ⚖️ **وفتحُ الدرسِ صفحةٌ لا طيٌّ** (أمرُ المالك ٢٠٢٦-٠٩-١٦): `#tool/prep`
     يهبط رأسًا على صفحةِ أسبوعِك (`.lsn-row` أزرارٌ لا `<details>`)،
     والنقرُ على درسٍ ينقل الصفحةَ كلَّها إلى `renderPrepOne` — فما كان
     «افتح العقدةَ ثم اقرأ جوفها» صار «اضغط ثم اقرأ الصفحة».
     ⚖️ **ومذكّرةُ القسمِ (`byHissa`) قد تهبط على قائمةِ نصوصٍ أوّلًا**
     لا على دروسِها رأسًا — إن جاوز نصُّها الواحد (`renderPrepByHissa`
     لا يفتح نصًّا وحدَه إلّا أن يكون واحدًا فقط). فيُنقَر أوّلُ نصٍّ
     (`[data-tx]`) قبل القياس، كما يفعل معلّمٌ حقيقيّ. */
  (async function () {
   try {
    await wait(2200);
    location.hash = '#tool/prep'; await wait(2600);
    var rows = document.querySelectorAll('.lsn-row');
    if (!rows.length) {
      var tx = document.querySelector('[data-tx]');
      if (tx) { tx.click(); await wait(1400); rows = document.querySelectorAll('.lsn-row'); }
    }
    say((rows.length ? '✅' : '⛔') + ' دروسُ الأسبوع = ' + rows.length);
    if (!rows.length) {
      say('أخطاء=' + ((window.__ERR || []).length) + ((window.__ERR||[]).length ? ' → ' + window.__ERR.slice(0,3).join(' ; ') : ''));
      say('DONE'); return;
    }
    rows[0].click(); await wait(1600);
    var fill = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return /املأْ/.test(b.textContent || ''); })[0];
    say((fill ? '✅' : '⛔') + ' زرُّ «✨ املأْ كلَّ ما تستطيع»');
    var before = document.querySelectorAll('textarea, input[type=text]').length;
    if (fill) { fill.click(); await wait(1600); }
    var filled = [].slice.call(document.querySelectorAll('textarea')).filter(function (x) { return String(x.value || '').trim(); }).length;
    say((filled ? '✅' : '⛔') + ' خاناتٌ مُلِئت = ' + filled + ' من ' + before);
    var ap = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return /اعتمدِ التحضير/.test(b.textContent || ''); })[0];
    say((ap ? '✅' : '⛔') + ' زرُّ «✅ اعتمدِ التحضير»');
    if (ap) {
      ap.click(); await wait(1600);
      /* ⚑ **والشارةُ في صدر صفحةِ الدرس نفسِه الآن** — لا تحتاج طيًّا
         ولا فتحًا لتُقرأ. */
      var bd = [].slice.call(document.querySelectorAll('[data-badge]'))
        .map(function (x) { return (x.textContent || '').trim(); }).filter(Boolean);
      var st = window.FrsanStore;
      var pr = ((st && st.all && st.all('preps')) || []).filter(function (x) { return x.status === 'approved'; });
      say((bd.filter(function (x) { return /معتمَد/.test(x); }).length ? '✅' : '⛔') + ' شارةُ «معتمَد» في صفحة الدرس');
      say((pr.length ? '✅' : '⛔') + ' التحضيرُ محفوظٌ معتمَدًا في السجلّ (' + pr.length + ')');
    }
    var pv = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return /معاينةُ الصفحة/.test(b.textContent || ''); })[0];
    if (pv) { pv.click(); await wait(1400); }
    var paper = document.querySelector('#preview .paper');
    say((paper && paper.innerText.length > 200 ? '✅' : '⚠️') + ' 👁 المعاينةُ تُبنى (' + (paper ? paper.innerText.length : 0) + ')');
    var taught = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return /دُرِّس/.test(b.textContent || ''); });
    say((taught.length ? '✅' : '⚠️') + ' أزرارُ «✓ دُرِّس» = ' + taught.length);
    var back = document.querySelector('#po-all');
    say((back ? '✅' : '⛔') + ' زرُّ «⬅ الدفترُ كلُّه»');
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.slice(0,3).join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
