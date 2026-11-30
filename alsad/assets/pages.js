/* ============================================================
   🧭 الصفحاتُ والرجوعُ الواحد — `FrsanNav` (٢٠٢٦-٠٩-١٦)
   ============================================================
   أمرُ المالك (القواعدُ العامّةُ الملزِمة):
     ١ — «لا فتحَ داخلَ الصفحةِ المفتوحةِ إطلاقًا. كلُّ محتوًى فرعيٍّ يُفتَح
          في صفحةٍ جديدةٍ مستقلّة».
     ٢ — «كلُّ صفحةٍ مستقلّةٍ فيها زرُّ رجوعٍ واحدٌ ظاهر — لا أكثرَ ولا
          أقلّ — مع مسارٍ في السطرِ العلويّ».
     ٣ — «طبِّقِ القاعدتَين على المنصّةِ كلِّها».

   ⚖️ **ولمَ طبقةٌ لا إعادةُ كتابةِ كلِّ أداة**: في المنصّةِ نوعان من الفتح —
     ▸ **طيّاتٌ** (`<details>`) في الأدواتِ والدارِ والتحدّي، وحرّاسٌ تعدُّها
       وتفتحها (`d.open = true`) وشيفرةٌ تبني جوفَها عند فتحِها (`toggle`).
     ▸ **صفحاتٌ داخليّةٌ** في الأدوات (`state.prepWeek`…) لكلٍّ زرُّ «⬅ رجوع»
       في جوفِها (`backToolRowHtml`).
   فهذه الطبقةُ **لا تهدم واحدًا منهما**:
     ▸ **الطيّةُ المطويّةُ صفحة**: ضغطُ عنوانِها يفتحها ويُخفي كلَّ ما سواها
       على طريقِها — فتصير هي الصفحة، وعنوانُها رأسُها، والرجوعُ يطويها
       ويُعيد ما كان. والطيّةُ المفتوحةُ ابتداءً **قسمٌ ثابت** لا يُطوى.
     ▸ **الصفحةُ الداخليّةُ** زرُّ رجوعِها مخفيٌّ (`.sub-back`) — وزرُّ الرأسِ
       هو من يضغطه، فيصعد مستوًى واحدًا كما كان.
     ▸ **وما يُكشَف بـ`hidden`** (معاينةُ ورقةٍ · لوحةٌ) يُفتَح بـ`open(el)`.
   فزرُّ الرجوعِ واحدٌ: يطوي آخرَ صفحةٍ فُتِحت، وإلّا صعدَ صفحةً داخليّة،
   وإلّا عادَ إلى اللوح. **والمسارُ** اسمُ الأداةِ ثمّ كلُّ مستوًى فوقه.

   ⚑ **وإعادةُ الرسم**: الأدواتُ تُعيد رسمَ جوفِها بعد كلِّ فعل. فالصفحةُ
   المفتوحةُ تُعرَف بمفتاحٍ (نصُّ عنوانِها وترتيبُه، أو مُعرِّفُها) فتُفتَح
   ثانيةً إن رُسِمت من جديد — ولا يُرمى المعلّمُ إلى ما قبلها.
   ============================================================ */
window.FrsanNav = (function () {
  'use strict';
  var host = null, crumbEl = null, ctxEl = null, baseLabel = '', onRoot = null;
  var stack = [];          /* { el, title, key, onClose, y } */
  var timer = null, observer = null;

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function mountEl() { return host && (host.querySelector('#tool-mount') || host.querySelector('#pg-mount')); }
  function summaryOf(d) {
    for (var i = 0; i < d.children.length; i++) if (d.children[i].tagName === 'SUMMARY') return d.children[i];
    return null;
  }
  function titleOf(el) {
    if (el.tagName === 'DETAILS') {
      var s = summaryOf(el);
      if (!s) return '';
      /* العنوانُ دون وصفِه الباهت — فالمسارُ اسمٌ لا جملة */
      var c = s.cloneNode(true);
      [].forEach.call(c.querySelectorAll('.faint,.khz-desc,.dar-book,small,button,.sum-corner'), function (x) { x.remove(); });
      return norm(c.textContent).replace(/^[▸▾▶◀›‹]\s*/, '').slice(0, 48);
    }
    return norm(el.getAttribute('data-pg-title') || '').slice(0, 48);
  }
  function keyOf(el) {
    if (el.id) return { id: el.id };
    if (el.tagName !== 'DETAILS') return null;
    var t = titleOf(el), m = mountEl();
    var same = m ? [].filter.call(m.querySelectorAll('details'), function (d) { return titleOf(d) === t; }) : [];
    return { title: t, i: Math.max(0, same.indexOf(el)) };
  }
  function findByKey(k) {
    var m = mountEl();
    if (!k || !m) return null;
    if (k.id) return m.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(k.id) : k.id));
    var same = [].filter.call(m.querySelectorAll('details'), function (d) { return titleOf(d) === k.title; });
    return same[k.i] || same[0] || null;
  }

  function clearMarks() {
    if (!host) return;
    ['data-pg-hide', 'data-pg-cur', 'data-pg-path'].forEach(function (a) {
      [].forEach.call(host.querySelectorAll('[' + a + ']'), function (e) { e.removeAttribute(a); });
    });
    host.removeAttribute('data-pg-on');
  }
  function apply() {
    clearMarks();
    var m = mountEl();
    var top = stack[stack.length - 1];
    if (top && m && top.el.isConnected) {
      host.setAttribute('data-pg-on', '');
      top.el.setAttribute('data-pg-cur', '');
      for (var n = top.el; n && n !== m && n.parentElement; n = n.parentElement) {
        if (n !== top.el && n.tagName === 'DETAILS') n.setAttribute('data-pg-path', '');
        [].forEach.call(n.parentElement.children, function (c) { if (c !== n) c.setAttribute('data-pg-hide', ''); });
        if (n.parentElement === m) break;
      }
    }
    markStatic();
    paintCrumb();
  }
  /* الطيّةُ المفتوحةُ ابتداءً — لا في طريقِ صفحةٍ مفتوحة — قسمٌ ثابت */
  function markStatic() {
    var m = mountEl();
    if (!m) return;
    [].forEach.call(m.querySelectorAll('details'), function (d) {
      var inStack = stack.some(function (s) { return s.el === d; });
      if (d.open && !inStack && !d.hasAttribute('data-pg-path')) d.setAttribute('data-pg-static', '');
      else d.removeAttribute('data-pg-static');
    });
  }
  function visible(el) {
    for (var n = el; n && n !== host; n = n.parentElement) if (n.hasAttribute && n.hasAttribute('data-pg-hide')) return false;
    return true;
  }
  /* الصفحاتُ الداخليّةُ للأدوات: `.sub-back` يحمل اسمَ مستواها */
  function subBacks() {
    var m = mountEl();
    if (!m) return [];
    return [].filter.call(m.querySelectorAll('.sub-back'), visible);
  }
  function paintCrumb() {
    if (!crumbEl) return;
    var parts = [baseLabel];
    subBacks().forEach(function (r) {
      String(r.getAttribute('data-crumb') || '').split(' › ').forEach(function (x) { if (norm(x)) parts.push(norm(x)); });
    });
    stack.forEach(function (s) { if (s.title) parts.push(s.title); });
    crumbEl.textContent = parts.filter(Boolean).join(' › ');
  }

  function refresh() {
    timer = null;
    for (var i = 0; i < stack.length; i++) {
      if (stack[i].el.isConnected) continue;
      var again = findByKey(stack[i].key);
      if (again) {
        stack[i].el = again;
        if (again.tagName === 'DETAILS' && !again.open) again.open = true;
        if (again.hidden && stack[i].unhide) again.hidden = false;
      } else { stack.splice(i); break; }
    }
    apply();
  }
  function schedule() { if (!timer) timer = setTimeout(refresh, 30); }

  function open(el, title, onClose) {
    if (!el || !host || !host.contains(el)) return false;
    /* مفتوحةٌ أصلًا (معاينةٌ أُعيد رسمُها): يُحدَّث عنوانُها ولا تُكرَّر */
    for (var i = 0; i < stack.length; i++) {
      if (stack[i].el === el) { if (title) stack[i].title = norm(title); apply(); return true; }
    }
    var wasHidden = !!el.hidden;
    stack.push({ el: el, title: norm(title || titleOf(el)), key: keyOf(el), onClose: onClose || null,
                 y: window.scrollY || 0, unhide: wasHidden });
    if (el.tagName === 'DETAILS') el.open = true;
    el.hidden = false;
    apply();
    try { window.scrollTo(0, 0); } catch (e) {}
    return true;
  }
  function back() {
    if (stack.length) {
      var t = stack.pop();
      if (t.el.isConnected) {
        if (t.el.tagName === 'DETAILS') t.el.open = false;
        else if (t.unhide) t.el.hidden = true;
      }
      if (t.onClose) { try { t.onClose(t.el); } catch (e) {} }
      apply();
      try { window.scrollTo(0, t.y || 0); } catch (e) {}
      return;
    }
    var rows = subBacks();
    var last = rows[rows.length - 1];
    var btn = last && last.querySelector('button');
    if (btn) { btn.click(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (onRoot) onRoot();
  }

  /* ضغطُ عنوانِ طيّةٍ: مطويّةٌ ← صفحة، ومفتوحةٌ ابتداءً ← قسمٌ لا يُطوى */
  function onClick(e) {
    var s = e.target && e.target.closest ? e.target.closest('summary') : null;
    if (!s || !host.contains(s)) return;
    var d = s.parentElement;
    if (!d || d.tagName !== 'DETAILS' || !mountEl() || !mountEl().contains(d)) return;
    var ctl = e.target.closest('button,a,input,select,textarea,label');
    if (ctl && s.contains(ctl)) return;             /* زرٌّ في رأسِ الطيّة: فعلُه لا فتحُها */
    e.preventDefault();
    if (d.hasAttribute('data-pg-cur') || d.hasAttribute('data-pg-path') || d.open) return;
    open(d);
  }

  /* يُنادى عند رسمِ كلِّ شاشة: صفحةٌ جديدةٌ لا تاريخَ لها */
  function attach(opts) {
    host = opts.host; crumbEl = opts.crumb || null; baseLabel = norm(opts.label || ''); onRoot = opts.onRoot || null;
    stack = [];
    if (!host.getAttribute('data-nav')) {
      host.setAttribute('data-nav', '1');
      host.addEventListener('click', onClick, true);
      if (window.MutationObserver) {
        observer = new MutationObserver(schedule);
        observer.observe(host, { childList: true, subtree: true });
      }
    }
    apply();
  }
  function reset() { stack = []; apply(); }
  /* يُغلِق صفحةً بعينِها إن كانت أعلى المفتوح (حفظٌ أو إلغاءٌ من داخلِها) */
  function close(el) {
    if (stack.length && stack[stack.length - 1].el === el) { back(); return true; }
    return false;
  }
  function depth() { return stack.length + subBacks().length; }

  return { attach: attach, open: open, back: back, close: close, reset: reset, depth: depth, refresh: refresh };
})();

/* 📩 **والزرُّ العائمُ يغيب نازلًا ويعود صاعدًا** (أمرُ المالك ٢٠٢٦-٠٩-١٦ — البند ١):
   كان يحجب حقلَ الدفترِ وصفَّ القائمةِ تحتَه على الهاتف. والعتبةُ ثمانيةُ
   بكسلات، فرجفةُ الإصبعِ لا تُخفيه ولا تُظهره. */
(function () {
  /* ⚑ **وصارت ثلاثةً** (أمرُ المالك ٢٠٢٦-٠٩-٢٠: زرّا ملءِ الشاشةِ والحفظ) —
     فتغيب جميعًا وتعود جميعًا، ولا يبقى واحدٌ يحجب ما تحتَه. */
  var FLOATS = ['frsan-fb-float', 'frsan-ft-full', 'frsan-ft-save'];
  var lastY = window.scrollY || 0, ticking = false;
  function step() {
    ticking = false;
    var y = window.scrollY || 0;
    var bs = FLOATS.map(function (k) { return document.getElementById(k); }).filter(Boolean);
    if (!bs.length) { lastY = y; return; }
    var away = null;
    if (y < 40) away = false;
    else if (y > lastY + 8) away = true;
    else if (y < lastY - 8) away = false;
    if (away !== null) bs.forEach(function (b) { b.classList.toggle('fb-away', away); });
    if (Math.abs(y - lastY) > 8) lastY = y;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; (window.requestAnimationFrame || setTimeout)(step); }
  }, { passive: true });
})();
