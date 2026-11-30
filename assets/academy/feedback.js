/* ============================================================
   ملاحظات اللاعب — منصة فرسان العربية
   ============================================================
   وحدة عامة (window.FrsanFeedback) تعرض زرًّا صغيرًا ثابتًا في كل صفحة
   يستدعيها، يفتح نموذجًا مختصرًا (ملاحظة حرة + سياق تلقائي اختياري:
   معرّف السؤال ونصّه إن وُجد) ويرسله.

   وضعان، يُحدَّدهما وجود window.FRSAN_FEEDBACK_ENDPOINT (تُعرِّفه
   data/feedback-endpoint.js):
   - مُهيَّأ (وهو الحالُ منذ ٢٠٢٦-٠٩-١٠): POST إلى `/feedback` في وركر
     المنصّة المدرسيّة — بلا حساب — فتدخل الملاحظةُ سجلَّ ملاحظاتِ
     المالكِ ويصلُه إشعارُها على الجوّال.
   - غير مُهيَّأ، **أو أخفقَ الإرسال**: يرجع إلى mailto: — فلا تضيع
     ملاحظةٌ بانقطاعِ شبكةٍ ولا بتعطُّلِ وركر.

   لا صلة لهذه الوحدة بمنطق اللعب أو الاحتساب أو الحفظ إطلاقًا — عرض
   وإرسال فقط.
   ============================================================ */
(function () {
  var OWNER_EMAIL = 'taroot80@gmail.com'; // بريد المالك الفعلي — تصل إليه الملاحظات مباشرة

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var seq = 0;
  function mount(container, ctx) {
    ctx = ctx || {};
    var uid = 'fb-' + (++seq);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'frsan-btn frsan-btn-ghost frsan-btn-sm';
    btn.textContent = ctx.compact ? '📩' : '📩 أرسل ملاحظة';
    btn.title = 'أرسل ملاحظة عن هذا السؤال أو عن المنصة';
    btn.addEventListener('click', function () { openModal(ctx); });
    container.appendChild(btn);
    return btn;
  }

  function openModal(ctx) {
    var existing = document.getElementById('frsan-feedback-modal');
    if (existing) existing.remove();

    var wrap = document.createElement('div');
    wrap.id = 'frsan-feedback-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:1rem;font-family:Cairo,sans-serif';
    wrap.innerHTML =
      '<div class="frsan-card" style="max-width:32rem;width:100%;padding:1.4rem;border-radius:1rem">' +
        '<h3 class="frsan-ink" style="font-weight:900;font-size:1.15rem;margin-bottom:.4rem">📩 أرسل ملاحظة</h3>' +
        (ctx.questionText ?
          '<div class="frsan-ink-faint" style="font-size:.82rem;background:var(--vellum-deep);border-radius:.6rem;padding:.6rem .8rem;margin-bottom:.8rem;line-height:1.5">السؤال: ' + esc(ctx.questionText) + '</div>' : '') +
        '<p class="frsan-ink-soft" style="font-size:.85rem;margin-bottom:.6rem">اكتب ملاحظتك: خطأ في السؤال أو الجواب أو الشرح، أو أي اقتراح آخر.</p>' +
        '<textarea id="fb-note" rows="4" style="width:100%;box-sizing:border-box;border-radius:.6rem;border:1px solid var(--line);padding:.6rem;font-family:inherit;resize:vertical" placeholder="اكتب هنا..."></textarea>' +
        '<div id="fb-status" class="frsan-ink-faint" style="font-size:.8rem;margin-top:.5rem;min-height:1.1rem"></div>' +
        '<div style="display:flex;gap:.6rem;margin-top:1rem;justify-content:flex-end">' +
          '<button type="button" id="fb-cancel" class="frsan-btn frsan-btn-ghost frsan-btn-sm">إلغاء</button>' +
          '<button type="button" id="fb-send" class="frsan-btn frsan-btn-primary frsan-btn-sm">إرسال</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.remove(); });
    document.getElementById('fb-cancel').addEventListener('click', function () { wrap.remove(); });
    document.getElementById('fb-send').addEventListener('click', function () { send(ctx, wrap); });
  }

  function send(ctx, wrap) {
    var note = (document.getElementById('fb-note').value || '').trim();
    var status = document.getElementById('fb-status');
    if (!note) { status.textContent = 'اكتب ملاحظة أولًا.'; status.style.color = 'var(--warn)'; return; }

    var payload = {
      page: location.pathname.replace(/^\/+/, ''),
      questionId: ctx.questionId || '',
      questionText: ctx.questionText || '',
      note: note.slice(0, 2000),
      text: note.slice(0, 1200),   // اسمُ الحقلِ في وركر المنصّة
      ts: new Date().toISOString(),
    };

    var endpoint = window.FRSAN_FEEDBACK_ENDPOINT || '';
    if (!endpoint) { location.href = mailtoUrl(payload, note); wrap.remove(); return; }

    status.textContent = 'جارٍ الإرسال...';
    status.style.color = '';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (r) {
      if (!r.ok) throw new Error('bad status ' + r.status);
      return r.json().catch(function () { return {}; });
    }).then(function () {
      status.textContent = 'أُرسلت ملاحظتك، شكرًا لك! ✅';
      status.style.color = 'var(--ok)';
      setTimeout(function () { wrap.remove(); }, 1400);
    }).catch(function () {
      /* ⚖️ **ولا تضيع الملاحظةُ بانقطاعٍ**: الشبكةُ تنقطع والوركرُ يردُّ
         ٤٢٩ لمن أكثرَ — فيرجع الزرُّ إلى البريد بدل أن يقول «حاول
         لاحقًا» ويُنسى الأمر. والزائرُ يضغط فيفتح بريدُه ممتلئًا. */
      status.innerHTML = 'تعذّر الإرسال المباشر. ' +
        '<a href="' + esc(mailtoUrl(payload, note)) + '" style="font-weight:800">أرسِلْها بالبريد ↗</a>';
      status.style.color = 'var(--warn)';
    });
  }

  /* رابطُ البريد — مخرجٌ واحدٌ يُستعمَل مرّتين: حين لا مستقبِلَ مضبوطٌ،
     وحين يُخفِقُ الإرسالُ المباشر. */
  function mailtoUrl(payload, note) {
    var subject = encodeURIComponent('ملاحظة على فرسان العربية' + (payload.questionId ? (' — ' + payload.questionId) : ''));
    var body = encodeURIComponent([
      payload.questionText ? ('السؤال: ' + payload.questionText) : null,
      'الصفحة: ' + payload.page,
      '',
      'الملاحظة:',
      note,
    ].filter(Boolean).join('\n'));
    return 'mailto:' + OWNER_EMAIL + '?subject=' + subject + '&body=' + body;
  }

  /* ============================================================
     الزرُّ الطافي — في كلِّ صفحةٍ تُحمِّل هذا الملفّ
     ============================================================
     ⚠️ **عيبٌ كشفَه المالكُ ٢٠٢٦-٠٩**: وجد خطأً في ساحة النحو فلم يجدْ
     زرًّا يبلِّغُ به — لأنّ الوحدةَ كانت تُركَّب في صفحتَين فقط
     (`play.html` و`index.html`)، وسائرُ الساحات بلا مُبلِّغ. **وملاحظةٌ
     لا سبيلَ لإرسالها ملاحظةٌ ضائعة.**

     فصار الزرُّ يُركِّبُ نفسَه: أيُّ صفحةٍ تُحمِّل هذا الملفَّ يظهرُ فيها
     زرٌّ طافٍ أسفلَ اليسار. والصفحةُ التي تُركِّبُ زرَّها بنفسها ترفعُ
     `window.FRSAN_FEEDBACK_NO_FLOAT = true` فلا يتكرَّر.

     **والسياقُ يُحسَبُ لحظةَ الضغط لا لحظةَ التركيب**: تُعرِّف الصفحةُ
     `window.FrsanFeedbackContext = function () { … }` فتُرجِعُ
     `{ questionId, questionText }` لِما هو معروضٌ الآن — فتصلُ الملاحظةُ
     ومعها موضعُها بعينه، لا «خطأٌ في مكانٍ ما». */
  function floatBtn() {
    if (window.FRSAN_FEEDBACK_NO_FLOAT) return null;
    if (document.getElementById('frsan-fb-float')) return null;

    var b = document.createElement('button');
    b.id = 'frsan-fb-float';
    b.type = 'button';
    b.textContent = '📩';
    b.title = 'أرسل ملاحظة — خطأٌ في سؤالٍ أو إعرابٍ أو شرح';
    b.setAttribute('aria-label', 'أرسل ملاحظة');
    b.className = 'fhint';
    b.style.cssText =
      'position:fixed;z-index:9990;' +
      'inset-inline-start:calc(1.1rem + env(safe-area-inset-left));' +
      'bottom:calc(1.1rem + env(safe-area-inset-bottom));' +
      'width:3rem;height:3rem;border-radius:999px;cursor:pointer;' +
      'font-size:1.35rem;line-height:1;display:flex;align-items:center;justify-content:center;' +
      'border:2px solid var(--line,#d8cdb4);background:var(--vellum-card,#fdf8ec);' +
      'box-shadow:0 4px 14px rgba(15,23,42,.18);transition:transform .15s ease';
    b.addEventListener('mouseenter', function () { b.style.transform = 'scale(1.08)'; });
    b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    b.addEventListener('click', function () {
      var ctx = {};
      try {
        if (typeof window.FrsanFeedbackContext === 'function') {
          ctx = window.FrsanFeedbackContext() || {};
        }
      } catch (e) {}
      openModal(ctx);
    });
    document.body.appendChild(b);
    return b;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', floatBtn);
  } else {
    floatBtn();
  }

  /* فتحُ النموذج مباشرةً بسياقٍ يُحسب لحظةَ الفتح — يحتاجه من يعلّق
     زرًّا ثابتًا في صفحةٍ تتبدّل شاشاتُها، فيبقى الزرُّ ويتبدّل سياقُه. */
  window.FrsanFeedback = { mount: mount, open: openModal, float: floatBtn };
})();
