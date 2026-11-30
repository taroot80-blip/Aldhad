/* ============================================================
   شريطُ «نسخةٌ جديدة» — إشعارُ تحديث عامل الخدمة (المرحلة ٤)
   ============================================================
   كانت الصفحةُ المفتوحةُ تبقى على كودها القديم بعد تنصيب عاملِ خدمةٍ
   جديدٍ بلا أيّ علم (التدقيق §٩). فههنا: حين يتولّى عاملٌ جديدٌ الصفحةَ
   (`controllerchange`) أو يبعث رسالةَ `frsan-sw-updated`، يظهر شريطٌ
   صغيرٌ يدعو إلى إعادة التحميل — ولا يُفرَض التحميلُ على المعلّم في
   أثناء الحصّة.
   ▸ أوّلُ تنصيبٍ (لم تكن الصفحةُ تحت عاملٍ من قبل) لا يُعَدّ تحديثًا.
   ============================================================ */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  /* التحديثُ لا يكون إلّا لصفحةٍ كانت تحت عاملٍ حين فُتحت — فأوّلُ تنصيبٍ
     (تولّي العامل ورسالتُه معًا) لا يُظهر الشريط */
  var wasControlled = !!navigator.serviceWorker.controller;
  var shown = false;

  function show(info) {
    if (shown || document.getElementById('frsan-sw-bar')) return;
    shown = true;
    var bar = document.createElement('div');
    bar.id = 'frsan-sw-bar';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.style.cssText = 'position:fixed;inset-inline:0;bottom:0;z-index:9999;display:flex;gap:.8rem;align-items:center;justify-content:center;' +
      'padding:.6rem 1rem;background:#13233F;color:#fff;font-weight:500;font-size:.9375rem;box-shadow:0 -4px 16px rgba(0,0,0,.25);direction:rtl';
    bar.innerHTML = '<span>🆕 نسخةٌ جديدةٌ من المنصّة جاهزة' + (info && info.content ? ' <span style="opacity:.75;font-weight:600">(محتوى ' + String(info.content).slice(0, 6) + ')</span>' : '') + '.</span>' +
      '<button type="button" id="frsan-sw-reload" style="font:inherit;font-weight:700;min-height:36px;padding:.3rem .9rem;border:0;border-radius:8px;background:#FACC15;color:#13233F;cursor:pointer">أعِدِ التحميل</button>' +
      '<button type="button" id="frsan-sw-later" style="font:inherit;padding:.3rem .6rem;border:1px solid rgba(255,255,255,.5);border-radius:.5rem;background:transparent;color:#fff;cursor:pointer">لاحقًا</button>';
    document.body.appendChild(bar);
    bar.querySelector('#frsan-sw-reload').addEventListener('click', function () { location.reload(); });
    bar.querySelector('#frsan-sw-later').addEventListener('click', function () { bar.remove(); });
  }

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (wasControlled) show(null);
  });
  navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e && e.data;
    if (d && d.type === 'frsan-sw-updated' && wasControlled) show(d);
  });

  window.FrsanSwUpdate = { show: show };
})();
