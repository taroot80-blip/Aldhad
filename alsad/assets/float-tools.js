/* ============================================================
   ⛶💾 زرّانِ عائمانِ في هامشِ منصّةِ الصاد (أمرُ المالك ٢٠٢٦-٠٩-٢٠)
   ============================================================
   «أريد زرَّين عائمَين في هامشِ كلِّ منصّةِ الصاد: زرُّ ملءِ الشاشة،
   وزرُّ حفظٍ للتأكّدِ من حفظِ العملِ الذي أنا فيه فلا يذهب هباءً بخطأٍ
   برمجيّ».

   ⚖️ **وليسا زينة**: المعلّمُ يعرض على شاشةِ الفصلِ فيحتاج ملءَ الشاشةِ
   بضغطةٍ لا بمفتاحٍ مخبوء؛ **ويحتاج يقينًا** أنّ ما كتبَه وصلَ حسابَه —
   فالرفعُ مؤجَّلٌ بطبعِه (`FrsanSync` يرفع بعد ثانيتَين من آخرِ تغيير)،
   والزرُّ **يرفعه الآنَ ويقول ما جرى**.

   ⛔ **ولا يَعِدُ الزرُّ بما لم يقعْ**: من كان بلا حسابٍ قيل له إنّ عملَه
   محفوظٌ **في هذا الجهازِ** لا في حسابه؛ ومن أخفقَ رفعُه رأى الإخفاقَ
   بلونِه. 📌 **ووعدُ حفظٍ كاذبٌ شرٌّ من لا وعد.**

   ⚑ **ويركّبُ نفسَه**: أيُّ صفحةٍ تُحمِّل هذا الملفَّ يظهرُ فيها الزرّان
   فوقَ زرِّ الملاحظةِ العائم، ويغيبانِ معه بالتمريرِ نازلًا (`fb-away`
   من `pages.js`). */
(function (w, d) {
  'use strict';
  if (w.FRSAN_FLOAT_TOOLS_OFF) return;

  function css(el, t) { el.style.cssText = t; }
  var BASE =
    'position:fixed;z-index:9989;' +
    'width:3rem;height:3rem;border-radius:999px;cursor:pointer;' +
    'font-size:1.3rem;line-height:1;display:flex;align-items:center;justify-content:center;' +
    'border:2px solid var(--c-border,#d8cdb4);background:var(--c-paper,#fdf8ec);color:var(--c-ink,#2A1F16);' +
    'box-shadow:0 4px 14px rgba(15,23,42,.18);transition:transform .15s ease,opacity .3s ease';

  /* ⚖️ **وصفٌّ لا عمود** (قِيسَ ٢٠٢٦-٠٩-٢٠): الأزرارُ العائمةُ لو تراكمت
     عموديًّا احتاجت هامشًا سفليًّا أطولَ في كلِّ صفحة — وسقفُ الازدحامِ
     محسوبٌ بالبكسل (`journey-density`) ولا يُرفَع إلّا بأمرِ المالك.
     فصارت **صفًّا واحدًا** إلى جنبِ زرِّ الملاحظة: لا تزيد ارتفاعًا،
     ولا يركب أحدُها الآخر. */
  function mk(id, face, title, start) {
    var b = d.createElement('button');
    b.id = id; b.type = 'button'; b.textContent = face;
    b.title = title; b.setAttribute('aria-label', title);
    b.className = 'fhint';
    css(b, BASE + ';inset-inline-start:calc(' + start + ' + env(safe-area-inset-left))' +
      ';bottom:calc(1.1rem + env(safe-area-inset-bottom))');
    b.addEventListener('mouseenter', function () { b.style.transform = 'scale(1.08)'; });
    b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    return b;
  }

  /* 💬 سطرٌ يقول ما جرى ثمّ يذهب — لا نافذةَ تُغلَق بيد */
  function say(t, bad) {
    var m = d.getElementById('frsan-ft-msg');
    if (!m) {
      m = d.createElement('div'); m.id = 'frsan-ft-msg';
      css(m, 'position:fixed;z-index:9991;inset-inline-start:calc(1.1rem + env(safe-area-inset-left));' +
        'bottom:calc(4.6rem + env(safe-area-inset-bottom));max-width:min(78vw,26rem);' +
        'padding:.55rem .85rem;border-radius:.7rem;font-size:.95rem;font-weight:600;' +
        'border:1px solid var(--c-border,#d8cdb4);background:var(--c-paper,#fdf8ec);' +
        'box-shadow:0 6px 18px rgba(15,23,42,.2)');
      d.body.appendChild(m);
    }
    m.textContent = t;
    m.style.color = bad ? '#8C2F1E' : 'var(--c-ink,#2A1F16)';
    m.style.opacity = '1';
    clearTimeout(say._t);
    say._t = setTimeout(function () { if (m) m.style.opacity = '0'; }, bad ? 6000 : 3000);
  }

  /* ⛶ ملءُ الشاشة — وعلامتُه تتبع الحال، فلا يظنُّ أنّه لم يعمل */
  function fullBtn() {
    var b = mk('frsan-ft-full', '⛶', 'ملءُ الشاشة', '4.7rem');
    function paint() {
      var on = !!(d.fullscreenElement || d.webkitFullscreenElement);
      b.textContent = on ? '⛶' : '⛶';
      b.style.borderColor = on ? 'var(--c-brand,#2F5A46)' : 'var(--c-border,#d8cdb4)';
      b.title = on ? 'اخرجْ من ملءِ الشاشة' : 'ملءُ الشاشة';
      b.setAttribute('aria-label', b.title);
    }
    b.addEventListener('click', function () {
      try {
        if (d.fullscreenElement || d.webkitFullscreenElement) {
          (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        } else {
          var e = d.documentElement;
          (e.requestFullscreen || e.webkitRequestFullscreen).call(e);
        }
      } catch (e2) { say('هذا المتصفّحُ لا يأذن بملءِ الشاشة من هنا', true); }
    });
    d.addEventListener('fullscreenchange', paint);
    d.addEventListener('webkitfullscreenchange', paint);
    paint();
    return b;
  }

  /* 💾 حفظٌ الآن — ورفعٌ فوريٌّ إن كان له حساب */
  function saveBtn() {
    var b = mk('frsan-ft-save', '💾', 'احفظْ عملَك الآن', '8.3rem');
    b.addEventListener('click', function () {
      /* ① ما في الشاشةِ من خاناتٍ يُثبَّت أوّلًا: بعضُها يُحفَظ عند
         `change`، فمن ضغطَ الزرَّ ويدُه في الخانةِ لم يُحفَظْ ما كتب. */
      try {
        var a = d.activeElement;
        if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
          a.dispatchEvent(new Event('change', { bubbles: true }));
          a.blur();
        }
      } catch (e) {}
      var Y = w.FrsanSync;
      if (!Y || !Y.enabled || !Y.enabled()) {
        say('💾 عملُك محفوظٌ في هذا الجهاز — ولا حسابَ يُرفَع إليه');
        return;
      }
      b.disabled = true; b.textContent = '⏳';
      var done = false;
      function end(t, bad) {
        if (done) return; done = true;
        b.disabled = false; b.textContent = '💾';
        say(t, bad);
      }
      /* ⚖️ **وحالاتُ المزامِنِ بأسمائها**: `saved` · `error` · `saving` …
         (`sync.js` § سطرُ الحالة) — ⛔ ولا يُخترَع لها اسم. */
      try {
        Y.onState(function (st) {
          if (!st || done) return;
          if (st.status === 'saved') end('💾 حُفِظَ ورُفِعَ إلى حسابك');
          else if (st.status === 'error') end('⚠️ لم يُرفَعْ إلى حسابك — وعملُك في الجهازِ سليم، ويُعاد حين تعود الشبكة', true);
        });
      } catch (e3) {}
      try { Y.push(true); } catch (e4) { end('⚠️ تعذّرَ الرفع', true); }
      /* ⏱️ وإن أبطأَ الخادمُ لم يبقَ الزرُّ معلَّقًا — والخبرُ صادقٌ على الحالَين */
      setTimeout(function () { end('💾 حُفِظَ في الجهازِ — والرفعُ إلى حسابك جارٍ'); }, 6000);
    });
    return b;
  }

  function mount() {
    if (d.getElementById('frsan-ft-full')) return;
    if (!d.body) return;
    d.body.appendChild(fullBtn());
    d.body.appendChild(saveBtn());
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mount);
  else mount();
}(window, document));
