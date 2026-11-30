/* ============================================================
   📄 FrsanPdf — ملفُّ PDF ومعاينتُه من الورقةِ نفسِها (أمرُ المالك ٢٠٢٦-١٠-٠٧:
   «ضعْ في المنصّةِ بجنبِ زرِّ تحميلِ ورد: معاينة، وتحميل PDF»)
   ============================================================
   ⚖️ **لماذا صورٌ لا نصّ؟** لا يكتب المتصفّحُ PDF بنفسِه، ومكتباتُ النصِّ (jsPDF) لا تُشكِّل الحرفَ
   العربيَّ ولا تعرف الحركاتِ والاتّجاه — فالصفحةُ تُرسَم كما يرسمها المتصفّح (`html2canvas`، يُجلَب عند
   الحاجةِ وحدَها) ثمّ تُلَفّ صورُها JPEG في PDF يكتبه هذا الملفّ (لا مكتبةَ PDF). فما في الملفِّ هو ما
   في المعاينةِ حرفًا، ويطبعه كلُّ جهاز.

   📐 **التقسيمُ إلى صفحاتٍ كالطباعة**: الورقةُ تُبسَط بعرضِ A4، ثمّ تُقطَع عند حدودِ الكتل لا وسطَ السطر —
   والسؤالُ لا يُفصَل عن خياراتِه ولا عن أوّلِ أسطرِ جوابِه، والعنوانُ لا يبقى آخرَ الصفحة؛ و`.pb` فاصلٌ
   صريح، و`data-docx-foot` يبدأ قسمًا بترقيمٍ مستقلٍّ («صفحة ١ من ٢») كملفِّ Word.

   الواجهة:
     FrsanPdf.pages(title, body, css)   → Promise<[{jpg, w, h}]>   صفحاتٌ مرسومةٌ مضغوطة
     FrsanPdf.blob(pages, title)        → Blob                PDF
     FrsanPdf.download(title, body, css, onStep) → Promise
     FrsanPdf.preview(title, body, css)  — طبقةٌ فوق الصفحةِ بصورِ الصفحات، وفيها «نزِّلْ PDF»
   ============================================================ */
window.FrsanPdf = (function () {
  'use strict';

  var PX_W = 794, PX_H = 1123;           // A4 بـ٩٦ نقطةً للبوصة
  var PAD = 14;
  var SCALE = 2;                          // دقّةُ الرسم: ضعفُ الشاشة
  var H2C = 'assets/html2canvas.min.js';
  /* 🔤 **الرسمُ بتخطيطِ المتصفّحِ نفسِه** (`foreignObjectRendering`): رسمُ html2canvas الخاصُّ يُخطئ السطرَ العربيَّ الملفوف
     في خانةِ جدول (خياراتٌ طويلةٌ تتراكب — قِيسَ ٢٠٢٦-١٠-٠٧)، وSVG‏ foreignObject يرسم ما يرسمه المتصفّحُ حرفًا. فإن
     أبى متصفّحٌ تصديرَه (لوحةٌ ملوَّثة) رجعنا إلى الرسمِ الخاصّ */
  var FO = true;

  function loadH2c() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = H2C; s.async = true;
      s.onload = function () { window.html2canvas ? ok(window.html2canvas) : no(new Error('html2canvas')); };
      s.onerror = function () { no(new Error('تعذّر تحميلُ أداةِ الرسم — تحقّقْ من الاتصال.')); };
      document.head.appendChild(s);
    });
  }

  /* الهامش: المضغوطةُ (الاختبارُ القصير) ١٫٢٧ سم كWord، وسواها ٢ سم */
  function margins(body) { return /data-docx="compact"/.test(body) ? { x: 48, y: 44 } : { x: 76, y: 70 }; }

  /* ---- الكتلُ التي لا تُقطَع ---- */
  var LEAF = /(^|\s)(q|ans|ansv|nass|fm-title|hdr|qzname|qopts|verses)(\s|$)/;
  var BLOCK = /^(DIV|P|TABLE|H[1-6]|UL|OL|SECTION|ARTICLE|FIGURE|BLOCKQUOTE)$/;
  function atoms(root, H) {
    var out = [];
    (function walk(el) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (getComputedStyle(c).display === 'none') continue;
        if (c.classList.contains('pb')) out.push({ brk: true, el: c });
        var foot = c.getAttribute('data-docx-foot');
        if (foot != null) out.push({ sec: foot, el: c });
        var tall = c.getBoundingClientRect().height > H * 0.6;
        if (c.tagName === 'TABLE' && !LEAF.test(c.className || '') && tall) { [].forEach.call(c.rows, function (r) { out.push({ el: r }); }); continue; }
        var kids = [].some.call(c.children, function (k) { return BLOCK.test(k.tagName); });
        if (kids && (!LEAF.test(c.className || '') || tall)) walk(c);
        else out.push({ el: c });
      }
    })(root);
    return out;
  }
  /* سؤالٌ وخياراتُه، وسؤالٌ وأوّلُ جوابِه، وعنوانٌ وما بعدَه — لا يفترقان */
  function glued(a, b) {
    if (!a || !b || a.brk || a.sec) return false;
    var ta = a.el.tagName, cb = b.el.className || '', ca = a.el.className || '';
    if (/^H[1-6]$/.test(ta)) return true;
    if (/(^|\s)q(\s|$)/.test(ca) && /(^|\s)(qopts|ans|ansv)(\s|$)/.test(cb)) return true;
    if (ta === 'P' && a.el.textContent.length < 80 && /(^|\s)(nass|verses)(\s|$)/.test(cb)) return true;
    return false;
  }
  function paginate(root, H) {
    var r0 = root.getBoundingClientRect().top, list = atoms(root, H);
    list.forEach(function (a) { var r = a.el.getBoundingClientRect(); a.top = r.top - r0; a.bot = r.bottom - r0; });
    var pages = [], start = 0, sec = '', secAt = [];
    function cut(y) { if (y > start + 1) { pages.push({ y0: start, y1: y, sec: sec }); start = y; } }
    list.forEach(function (a, i) {
      if (a.sec != null) { cut(a.top); sec = a.sec; return; }
      if (a.brk) { cut(a.top); return; }
      if (a.bot - start <= H) return;
      var j = i;
      while (j > 0 && glued(list[j - 1], list[j]) && list[j - 1].top > start + 1) j--;
      cut(list[j].top);
      while (a.bot - start > H) { pages.push({ y0: start, y1: start + H, sec: sec }); start += H; }
    });
    var end = root.getBoundingClientRect().bottom - r0;
    if (end > start + 2 || !pages.length) pages.push({ y0: start, y1: Math.max(end, start + 1), sec: sec });
    /* ترقيمُ كلِّ قسمٍ وحدَه */
    var cnt = {};
    pages.forEach(function (p) { cnt[p.sec] = (cnt[p.sec] || 0) + 1; p.k = cnt[p.sec]; });
    pages.forEach(function (p) { p.n = cnt[p.sec]; });
    return pages;
  }

  /* 🎯 **أنماطُ الورقةِ محصورةٌ فيها**: `body{…}` و`h3{…}` في أنماطِ الطباعة تُصيب الصفحةَ المفتوحةَ كلَّها لو أُلقيت
     كما هي — فكلُّ محدِّدٍ يُسبَق بجذرِ الورقة، و`body` يصير الجذرَ نفسَه، و`@page` يُطرَح */
  function scope(css) {
    var out = '', re = /([^{}]+)\{([^{}]*)\}/g, m;
    String(css || '').replace(/@page[^{]*\{[^{}]*\}/g, '').replace(re, function (all, sel, decl) {
      sel = sel.trim();
      if (!sel || sel.charAt(0) === '@') return '';
      out += sel.split(',').map(function (x) {
        x = x.trim();
        return /^(html|body)$/i.test(x) ? '.frsan-pdf-root' : '.frsan-pdf-root ' + x.replace(/^(html|body)\s+/i, '');
      }).join(',') + '{' + decl + '}';
      return '';
    });
    return out;
  }
  function mount(body, css) {
    var m = margins(body);
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.className = 'frsan-pdf-host';
    /* ⚠️ لا تُرمى الورقةُ بعيدًا عن الشاشة (‎-12000px): html2canvas لا يرسم خارجَ نافذتِه فتخرج الصفحاتُ بيضاء (قِيسَ) —
       فهي في أوّلِ الصفحةِ داخلَ غلافٍ صفريِّ الحجمِ مقصوص: موجودةٌ للرسمِ ومحجوبةٌ عن العين */
    host.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;z-index:-1';
    /* ↔ وحاشيةٌ ‎PAD‎ على الجانبَين: رسمُ foreignObject يُزيح السطرَ بضعَ نقاطٍ فيُقصّ أوّلُ حرفٍ من اليمين (قِيسَ) */
    host.innerHTML = '<style>' + scope(css) + '.frsan-pdf-root{background:#fff;color:#111}</style><div class="frsan-pdf-root" dir="rtl" style="position:absolute;left:0;top:0;box-sizing:content-box;padding:0 ' + PAD + 'px;width:' +
      (PX_W - 2 * m.x) + 'px;background:#fff;direction:rtl">' + body + '</div>';
    document.body.appendChild(host);
    return { host: host, root: host.querySelector('.frsan-pdf-root'), m: m };
  }

  function pages(title, body, css, onStep) {
    return loadH2c().then(function (h2c) {
      var M = mount(body, css), H = PX_H - 2 * M.m.y - 26;    // ٢٦ نقطةً للتذييل
      var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      return ready.then(function () {
        var P = paginate(M.root, H), out = [];
        M.host.remove();
        var sx = window.scrollX || window.pageXOffset || 0, sy = window.scrollY || window.pageYOffset || 0;
        /* ⚠️ **لكلِّ صفحةٍ ورقةٌ مُعادةُ البناء** (قِيسَ ٢٠٢٦-١٠-٠٧): الالتقاطُ الثاني للعنصرِ نفسِه يقف في html2canvas ١٫٤
           بـ«unsupported color function» — والعنصرُ الجديدُ يُلتقَط سليمًا */
        function one(i) {
          if (i >= P.length) return out;
          if (onStep) onStep(i + 1, P.length);
          var p = P[i];
          M = mount(body, css);
          var rr = M.root.getBoundingClientRect();
          /* ⚡ html2canvas يستنسخ الصفحةَ كلَّها لكلِّ لقطة — والمنصّةُ آلافُ العناصر؛ فلا يُستنسَخ إلّا جذرُ الورقة */
          return h2c(M.root, { scale: SCALE, backgroundColor: '#ffffff', logging: false, useCORS: true, foreignObjectRendering: FO,
            ignoreElements: function (el) { return el.parentNode === document.body && el !== M.host && !/^(HEAD|STYLE|LINK)$/.test(el.tagName); },
            /* 🎨 وأنماطُ المنصّةِ تُطرَح من النسخة: html2canvas ١٫٤ لا يفهم `color()`/`oklch` الحديثة فيقف — والورقةُ لها أنماطُها */
            onclone: function (doc) {
              [].forEach.call(doc.querySelectorAll('style, link[rel="stylesheet"]'), function (n) { if (!(n.closest && n.closest('.frsan-pdf-host'))) n.remove(); });
              doc.documentElement.style.cssText = 'background:#fff;color:#111';
              if (doc.body) doc.body.style.cssText = 'background:#fff;color:#111;margin:0';
            },
            x: rr.left + sx, y: rr.top + sy + p.y0, width: rr.width, height: p.y1 - p.y0, windowWidth: Math.max(document.documentElement.clientWidth, PX_W) })
            .then(function (slice) {
              M.host.remove();
              /* الصفحةُ تُضغَط JPEG حالًا ويُترَك رسمُها — فدفترٌ من مئةِ صفحةٍ لا يملأ ذاكرةَ الجهاز */
              var c = compose(slice, p, M.m, title), jpg;
              try { jpg = bytesOfJpeg(c); }
              catch (e) { if (FO) { FO = false; out.length = 0; return one(0); } throw e; }
              out.push({ jpg: jpg, w: c.width, h: c.height });
              c.width = c.height = 0; slice.width = slice.height = 0;
              return one(i + 1);
            });
        }
        return one(0);
      }).catch(function (e) { if (M.host.parentNode) M.host.remove(); throw e; });
    });
  }

  /* الصفحةُ: بياضٌ وبروازٌ كملفِّ Word، والشريحةُ في موضعِها، وتذييلٌ «العنوان · صفحة ك من ن» */
  function compose(slice, p, m, title) {
    var c = document.createElement('canvas'), S = SCALE;
    c.width = PX_W * S; c.height = PX_H * S;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(slice, (m.x - PAD) * S, m.y * S);
    x.strokeStyle = '#1F4E3D';
    x.lineWidth = 2.2 * S; x.strokeRect(18 * S, 18 * S, (PX_W - 36) * S, (PX_H - 36) * S);
    x.lineWidth = 0.8 * S; x.strokeRect(22 * S, 22 * S, (PX_W - 44) * S, (PX_H - 44) * S);
    x.fillStyle = '#555';
    x.font = (11 * S) + 'px "Traditional Arabic","Sakkal Majalla",Arial,sans-serif';
    x.textAlign = 'center';
    try { x.direction = 'rtl'; } catch (e) {}
    var AR = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
    x.fillText((p.sec || title || '') + ' · صفحة ' + AR(p.k) + ' من ' + AR(p.n), (PX_W / 2) * S, (PX_H - 32) * S);
    return c;
  }

  /* ---- كاتبُ PDF: صورُ JPEG صفحاتٍ بحجمِ A4 ---- */
  function bytesOfJpeg(c) {
    var d = c.toDataURL('image/jpeg', 0.86), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }
  function utf16hex(s) {
    var h = 'FEFF';
    for (var i = 0; i < s.length; i++) h += ('000' + s.charCodeAt(i).toString(16)).slice(-4).toUpperCase();
    return '<' + h + '>';
  }
  function blob(pgs, title) {
    var parts = [], off = 0, xref = [];
    function add(x) { var u = typeof x === 'string' ? new TextEncoder().encode(x) : x; parts.push(u); off += u.length; }
    var n = pgs.length, W = 595.28, Hh = 841.89;
    /* ١ الفهرس · ٢ الصفحات · ٣ البيانات · ثمّ لكلِّ صفحةٍ ثلاثة: الصفحةُ ومحتواها وصورتُها */
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    function obj(id, head, stream) {
      xref[id] = off;
      add(id + ' 0 obj\n' + head);
      if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); }
      add('\nendobj\n');
    }
    obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /Direction /R2L >> >>');
    var kids = [];
    for (var i = 0; i < n; i++) kids.push((4 + i * 3) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    obj(3, '<< /Title ' + utf16hex(String(title || '')) + ' /Producer (Dar Alsad) /Creator (Dar Alsad) >>');
    pgs.forEach(function (c, k) {
      var pid = 4 + k * 3, cid = pid + 1, iid = pid + 2;
      var cs = 'q ' + W + ' 0 0 ' + Hh + ' 0 0 cm /Im0 Do Q';
      obj(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + Hh + '] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R >>');
      obj(cid, '<< /Length ' + cs.length + ' >>', cs);
      var jpg = c.jpg;
      obj(iid, '<< /Type /XObject /Subtype /Image /Width ' + c.w + ' /Height ' + c.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>', jpg);
    });
    var size = 4 + n * 3, xo = off, x = 'xref\n0 ' + size + '\n0000000000 65535 f \n';
    for (var j = 1; j < size; j++) x += ('000000000' + xref[j]).slice(-10) + ' 00000 n \n';
    add(x + 'trailer\n<< /Size ' + size + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xo + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function fileName(title) { return String(title || 'ورقة').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf'; }
  function save(b, title) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = fileName(title);
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function download(title, body, css, onStep) {
    return pages(title, body, css, onStep).then(function (cs) { save(blob(cs, title), title); return cs.length; });
  }

  /* 👁 **المعاينة**: صورُ الصفحاتِ كما ستُطبَع، فوق الصفحة، وفيها «نزِّلْ PDF» و«إغلاق» */
  function preview(title, body, css) {
    var ov = document.createElement('div');
    ov.className = 'frsan-pv';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'معاينة');
    ov.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.82);overflow:auto;direction:rtl;padding:12px';
    ov.innerHTML = '<div style="position:sticky;top:0;display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:10px">' +
      '<button type="button" data-pv="pdf" class="frsan-btn frsan-btn-gold frsan-btn-sm" disabled>📄 نزِّلْ PDF</button>' +
      '<button type="button" data-pv="x" class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="background:#fff">✕ إغلاق</button>' +
      '<span data-pv="msg" style="color:#fff;font:600 .95rem system-ui,sans-serif">⏳ تُرسَم الصفحات…</span></div>' +
      '<div data-pv="pages" style="display:flex;flex-direction:column;align-items:center;gap:14px"></div>';
    document.body.appendChild(ov);
    var close = function () {
      ov.querySelectorAll('img').forEach(function (im) { try { URL.revokeObjectURL(im.src); } catch (e) {} });
      ov.remove(); document.removeEventListener('keydown', esc);
    };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    ov.querySelector('[data-pv="x"]').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var msg = ov.querySelector('[data-pv="msg"]'), got = null;
    var AR = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
    pages(title, body, css, function (i, n) { msg.textContent = '⏳ تُرسَم الصفحة ' + AR(i) + ' من ' + AR(n) + '…'; }).then(function (cs) {
      got = cs;
      var box = ov.querySelector('[data-pv="pages"]');
      cs.forEach(function (pg) {
        var im = new Image();
        im.alt = ''; im.src = URL.createObjectURL(new Blob([pg.jpg], { type: 'image/jpeg' }));
        im.style.cssText = 'width:min(794px,100%);height:auto;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.45)';
        box.appendChild(im);
      });
      msg.textContent = cs.length === 1 ? 'صفحةٌ واحدة' : cs.length === 2 ? 'صفحتان' : String(cs.length).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) + ' صفحات';
      var b = ov.querySelector('[data-pv="pdf"]');
      b.disabled = false;
      b.addEventListener('click', function () { save(blob(got, title), title); });
    }).catch(function (e) { msg.textContent = '⚠️ ' + (e && e.message || 'تعذّرت المعاينة'); });
    return ov;
  }

  return { pages: pages, blob: blob, download: download, preview: preview, _paginate: paginate };
})();
