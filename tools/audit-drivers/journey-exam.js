(function () {
  var __O = document.getElementById('__out'), __L = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function say(s) { __L.push(s); __O.textContent = __L.join('\n'); }
  function qsOf() {
    return [].slice.call(document.querySelectorAll('#preview .paper .q')).map(function (d) {
      return (d.textContent || '').replace(/\s+/g, ' ').trim().replace(/^[٠-٩\d]+\)\s*/, '').slice(0, 60);
    });
  }
  /* L4: بنوكُ الاختبارات — توليدٌ لا يكرّر، وتركيبٌ يبلغ المعاينة، وحفظٌ للرصد */
  (async function () {
   try {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('frsan-paper-seen:') === 0) localStorage.removeItem(k); }); } catch (e) {}
    await wait(2200);
    location.hash = '#tool/exam';
    await wait(2200);
    var h2 = ((document.querySelector('h2') || {}).textContent || '').trim();
    say((/بنوكُ اختبارات/.test(h2) ? '✅' : '⛔') + ' العنوان: ' + h2);
    var cnt = document.querySelector('#pk-count'); if (cnt) { cnt.value = '5'; cnt.dispatchEvent(new Event('change')); }
    document.querySelector('#gen').click(); await wait(2600);
    var a = qsOf();
    say((a.length ? '✅' : '⛔') + ' الورقةُ الأولى: ' + a.length + ' بندًا');
    document.querySelector('#gen').click(); await wait(2200);
    var b = qsOf();
    var dup = a.filter(function (x) { return b.indexOf(x) !== -1; });
    say((dup.length ? '⛔ تكرارٌ=' + dup.length : '✅ لا تكرارَ بين ورقتَين'));
    var comp = document.querySelector('#pa-compose');
    say((comp && document.querySelectorAll('[data-cx]').length ? '✅' : '⛔') + ' مركِّبُ الورقة (' + document.querySelectorAll('[data-cx]').length + ' أزرارِ تبديل)');
    var b4 = qsOf(); var x = document.querySelector('[data-cx="0"]');
    if (x) { x.click(); await wait(700); }
    var af = qsOf();
    say(((b4[0] !== af[0] && b4.indexOf(af[0]) < 0) ? '✅' : '⛔') + ' 🔄 التبديلُ يبلغ المعاينة');
    var n0 = qsOf().length; var addb = document.querySelector('#c-add');
    if (addb) { addb.click(); await wait(600); }
    say((qsOf().length === n0 + 1 ? '✅' : '⛔') + ' ➕ الزيادة (' + n0 + ' ← ' + qsOf().length + ')');
    var rm = document.querySelector('[data-crm="0"]'); if (rm) { rm.click(); await wait(600); }
    say((qsOf().length === n0 ? '✅' : '⛔') + ' 🗑 الحذف');
    say('أخطاء=' + (window.__ERR || []).length + ((window.__ERR||[]).length ? ' → ' + window.__ERR.join(' ; ') : ''));
    say('DONE');
   } catch (e) { say('THROW ' + (e && e.message)); say('DONE'); }
  })();
})();
