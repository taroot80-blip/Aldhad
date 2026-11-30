/* ============================================================
   📄 **ملفُّ Word حقيقيٌّ (`.docx`) لكلِّ ورقةٍ تولّدها المنصّة** — `FrsanDocx`
   (أمرُ المالك ٢٠٢٦-١٠-٠٦: «يُخرِجُ ملفَّ الوردِ بأبهى صورةٍ احترافيّة: بروازٌ وجداولُ ونسقٌ
   كاملٌ من اليمين»)
   ============================================================
   ⚖️ **لِمَ لا HTML باسمِ `.doc` كما كان؟** Word يفتح ذاك «صفحةَ ويب» فيُسقِط ما لا يفهمه:
   لا برواز، ولا ترقيمَ صفحات، والأعمدةُ والقوائمُ تنقلب يسارًا إلّا بترقيع (`docRtl`). فصار
   الملفُّ **OOXML أصيلًا**: كلُّ فقرةٍ `w:bidi`، وكلُّ جدولٍ `w:bidiVisual` (العمودُ الأوّلُ يمينًا)،
   والقسمُ `w:bidi` ببروازِ صفحةٍ مزدوج، وتذييلٌ «صفحة ٢ من ٥»، ورأسُ الجدولِ يتكرّر في كلِّ صفحة.

   📥 **المدخلُ هو الورقةُ نفسُها** (`body` الذي يُطبَع ويُعاين) — فلا مولِّدَ ثانٍ يفترق عن
   الطباعة: يُقرأ بـ`DOMParser` ويُترجَم عنصرًا عنصرًا، وأصنافُ الورقة (`PAPER_CSS` في
   `mu3allim.js`: `.hdr` · `.fm` · `.prep` · `.fm-title` · `.ans` · `.ansv` · `.tnote` · `.pb` …)
   تصير أنماطَ Word. وما لا يُطبَع (أزرارُ التوقيعِ وحبرُه وشرائطُ التحرير) يُطرَح.

   ⛔ **ولا اعتماديّة**: الضغطُ (ZIP بلا ضغط — `STORE`) وCRC32 مكتوبان ههنا (القاعدة ٦).
   ============================================================ */
(function (w) {
  'use strict';

  /* 🎨 الألوانُ ألوانُ الهويّة: حبرٌ أخضرُ للعناوين، ونحاسٌ للخطوطِ الفاصلة */
  var INK = '1F4E3D', COPPER = '8A5A2B', LINE = '4A6358', HEAD_BG = 'E3ECE7', SIDE_BG = 'F0F4F1', ZEBRA = 'F8FAF9';
  var FONT = 'Sakkal Majalla';
  var PAGE_W = 11906, PAGE_H = 16838, MAR_X = 1134, MAR_Y = 1247;   /* A4 · هامشٌ ٢ سم و٢٫٢ سم */
  var TEXT_W = PAGE_W - 2 * MAR_X;
  /* 📏 **الورقةُ المضغوطة** (`data-docx="compact"` — الاختبارُ القصير: «صفحتان فقط مع هوامشَ ضيّقة»،
     أمرُ المالك ٢٠٢٦-١٠-٠٧): هامشٌ ١٫٢٧ سم، والخطُّ والمسافاتُ أصغر بنسبةٍ واحدة (`SC` · `SP`) */
  var SC = 1, SP = 1, EXACT = 330;
  function setMode(compact) {
    MAR_X = compact ? 720 : 1134; MAR_Y = compact ? 720 : 1247; TEXT_W = PAGE_W - 2 * MAR_X;
    SC = compact ? 0.86 : 1; SP = compact ? 0.45 : 1;
  }

  /* ---------- ZIP (STORE) ---------- */
  var CRC = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u) { var c = -1; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var parts = [], central = [], off = 0, cdSize = 0;
    var d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
        date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(function (f) {
      var name = utf8(f.name), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length; cdSize += 46 + name.length;
    });
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    return parts.concat(central, [new Uint8Array(e.buffer)]);
  }

  /* ---------- أدوات XML ---------- */
  function x(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var AR_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
  var AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIG[+d]; }); }

  /* الخطُّ: الحجمُ بنصفِ النقطة، والعريضُ للعربيِّ `bCs` */
  function rPr(f) {
    var o = '';
    if (f.b) o += '<w:b/><w:bCs/>';
    if (f.i) o += '<w:i/><w:iCs/>';
    if (f.u) o += '<w:u w:val="single"/>';
    if (f.color) o += '<w:color w:val="' + f.color + '"/>';
    if (f.sz) { var zz = Math.round(f.sz * SC); o += '<w:sz w:val="' + zz + '"/><w:szCs w:val="' + zz + '"/>'; }
    if (f.va) o += '<w:vertAlign w:val="' + f.va + '"/>';
    if (f.rtl) o += '<w:rtl/>';
    return o ? '<w:rPr>' + o + '</w:rPr>' : '';
  }
  function run(t, f) {
    if (!t) return '';
    /* ⚖️ ما ليس فيه حرفٌ لاتينيٌّ (مسافةٌ · رقمٌ · قوس) معكوسٌ أيضًا — وإلّا انقلب القوسُ بعده «)درجة(» */
    return '<w:r>' + rPr(Object.assign({}, f, { rtl: AR_RE.test(t) || !/[A-Za-z]/.test(t) })) + '<w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  }
  function brRun() { return '<w:r><w:br/></w:r>'; }
  function bdr(side, val, sz, color, space) {
    return '<w:' + side + ' w:val="' + val + '" w:sz="' + sz + '" w:space="' + (space || 4) + '" w:color="' + color + '"/>';
  }
  /* ⚖️ الضبطُ (`both`) للفقرةِ الطويلةِ وحدَها: سطرٌ قصيرٌ أو فيه نقاطُ فراغٍ يُمَطُّ بالكشيدة
     («اطّلـــع عليـــه») — فيبدأ من اليمينِ بلا مطّ */
  function fitJc(jc, runs) {
    if (jc !== 'both') return jc;
    var t = String(runs).replace(/<[^>]+>/g, '');
    return /……|\.{4,}/.test(t) || t.length < 110 ? 'left' : 'both';
  }
  /* الفقرة: `jc` منطقيّ — في الفقرةِ المعكوسة `both` يبدأ من اليمين */
  function para(runs, p) {
    p = p || {};
    var o = '<w:pPr>';
    if (p.style) o += '<w:pStyle w:val="' + p.style + '"/>';
    if (p.keepNext) o += '<w:keepNext/>';
    if (p.keepLines) o += '<w:keepLines/>';
    if (p.pageBreak) o += '<w:pageBreakBefore/>';
    if (p.num) o += '<w:numPr><w:ilvl w:val="' + (p.num.lvl || 0) + '"/><w:numId w:val="' + p.num.id + '"/></w:numPr>';
    if (p.border) o += '<w:pBdr>' + p.border + '</w:pBdr>';
    if (p.shade) o += '<w:shd w:val="clear" w:color="auto" w:fill="' + p.shade + '"/>';
    /* ↹ درجةُ السؤالِ وعنوانُ القسمِ في الهامشِ الأيسر (`qmr` · `qzmk`): جدولةٌ إلى آخرِ السطر */
    if (p.tabEnd) o += '<w:tabs><w:tab w:val="end" w:pos="' + (TEXT_W - ((p.ind && p.ind.start) || 0) - ((p.ind && p.ind.end) || 0)) + '"/></w:tabs>';
    o += '<w:bidi/>';
    if (p.before != null || p.after != null || p.line) {
      /* 📏 في المضغوطةِ ارتفاعُ السطرِ ثابتٌ (`exact`) فلا يتبع مقاييسَ الخطّ — وصندوقُ النصِّ القرآنيِّ
         وحدَه تلقائيٌّ (`autoLine`) لئلّا تُقصَّ حركاتُه */
      var exact = SC < 1 && p.line && !p.autoLine, ln = p.line ? (exact ? (p.exactLine || Math.round(EXACT * (p.lineK || 1))) : Math.round(p.line * (SC < 1 ? 0.9 : 1))) : 0;
      o += '<w:spacing' + (p.before != null ? ' w:before="' + Math.round(p.before * SP) + '"' : '') + (p.after != null ? ' w:after="' + Math.round(p.after * SP) + '"' : '') +
        (ln ? ' w:line="' + ln + '" w:lineRule="' + (exact ? 'exact' : 'auto') + '"' : '') + '/>';
    }
    if (p.ind) o += '<w:ind w:left="' + (p.ind.end || 0) + '" w:right="' + (p.ind.start || 0) + '"/>';
    o += '<w:jc w:val="' + fitJc(p.jc || 'both', runs) + '"/>';
    o += '</w:pPr>';
    return '<w:p>' + o + (runs || '') + '</w:p>';
  }

  /* ---------- من الورقةِ إلى Word ---------- */
  var SKIP = /^(script|style|button|svg|img|input|select|textarea|canvas|video|audio|iframe|noscript|template)$/i;
  var SKIP_CLS = /(^|\s)(sig-btn|sig-ink|sig-cap|sig-live|mpe-bar|no-print|frsan-btn)(\s|$)/;
  var BLOCK = /^(div|p|table|ol|ul|li|h[1-6]|section|article|header|footer|blockquote|pre|hr|dl|dt|dd|figure|figcaption|main|nav|form|fieldset)$/i;
  function cls(el, c) { return el.classList && el.classList.contains(c); }
  function isBlock(n) { return n.nodeType === 1 && BLOCK.test(n.tagName); }
  function hasBlock(el) { for (var c = el.firstChild; c; c = c.nextSibling) if (isBlock(c) && !skipEl(c)) return true; return false; }
  function skipEl(el) { return el.nodeType === 1 && (SKIP.test(el.tagName) || SKIP_CLS.test(el.className || '') || (el.getAttribute && el.getAttribute('hidden') != null)); }

  function Ctx() { this.out = []; this.nums = []; this.pageNext = false; this.secs = [{ foot: '', pages: '' }]; }

  /* 📑 **أقسامٌ بترقيمٍ مستقلّ** (`data-docx-foot`، أمرُ المالك ٢٠٢٦-١٠-٠٧: «ترقيمُ الاختبارِ لوحدِه، وترقيمُ
     نموذجِ الإجابةِ لوحدِه»): عنصرٌ يحمله يفتح قسمًا جديدًا (صفحةً جديدة) بتذييلِه، و«صفحة ١ من ٢» تبدأ
     فيه من جديد (`pgNumType` + `SECTIONPAGES`). وسِمةُ القسمِ تُعلَّق في آخرِ فقرةٍ قبلَه — فلا سطرَ زائد. */
  function sectPr(i) {
    var b = function (sd) { return '<w:' + sd + ' w:val="thinThickSmallGap" w:sz="18" w:space="18" w:color="' + INK + '"/>'; };
    return '<w:sectPr><w:footerReference w:type="default" r:id="rIdF' + (i + 1) + '"/>' +
      '<w:pgSz w:w="' + PAGE_W + '" w:h="' + PAGE_H + '"/>' +
      '<w:pgMar w:top="' + MAR_Y + '" w:right="' + MAR_X + '" w:bottom="' + MAR_Y + '" w:left="' + MAR_X + '" w:header="567" w:footer="567" w:gutter="0"/>' +
      '<w:pgBorders w:offsetFrom="page">' + b('top') + b('left') + b('bottom') + b('right') + '</w:pgBorders>' +
      '<w:pgNumType w:start="1"/><w:bidi/></w:sectPr>';
  }
  /* `data-docx-pages`: عددُ صفحاتِ القسمِ المعلومُ سلفًا (الاختبارُ صفحتان) يُكتَب قيمةً أولى للحقل —
     فيصحُّ في كلِّ قارئ، ويُعيد Word حسابَه إن طالت الورقةُ بتحريرٍ */
  function newSection(ctx, foot, pages) {
    var real = ctx.out.some(function (o) { return /<w:t[ >]|<w:tbl>/.test(o); });
    if (!real) { ctx.secs[ctx.secs.length - 1].foot = foot; ctx.secs[ctx.secs.length - 1].pages = pages || ''; return; }
    var k = ctx.out.length - 1;
    if (!/^<w:p>/.test(ctx.out[k] || '')) { ctx.out.push(para('', { after: 0, before: 0 })); k++; }
    ctx.out[k] = ctx.out[k].replace('</w:pPr>', sectPr(ctx.secs.length - 1) + '</w:pPr>');
    ctx.secs.push({ foot: foot, pages: pages || '' });
    ctx.pageNext = false;
  }

  /* الأسطرُ داخلَ الكتلة: نصٌّ وعريضٌ وفواصل — والفراغاتُ تُطوى كما في المتصفّح */
  function inlineRuns(nodes, f, st) {
    var o = '';
    st = st || { lastSpace: true };
    nodes.forEach(function (n) {
      if (n.nodeType === 3) {
        /* `white-space:pre-wrap` (التوصياتُ سطرًا سطرًا) — فالسطرُ فاصلٌ لا مسافة */
        if (f.pre) {
          n.nodeValue.split('\n').forEach(function (ln, k) { if (k) o += brRun(); o += run(ln, f); });
          st.lastSpace = /\n$/.test(n.nodeValue);
          return;
        }
        var t = n.nodeValue.replace(/[\s ]+/g, function (m) { return / /.test(m) ? ' ' : ' '; });
        if (st.lastSpace) t = t.replace(/^ /, '');
        if (!t) return;
        st.lastSpace = / $/.test(t);
        o += run(t, f);
        return;
      }
      if (n.nodeType !== 1 || skipEl(n)) return;
      var tg = n.tagName.toLowerCase();
      if (tg === 'br') { o += brRun(); st.lastSpace = true; return; }
      var g = Object.assign({}, f);
      if (/white-space:\s*pre/.test(n.getAttribute('style') || '')) g.pre = true;
      if (tg === 'b' || tg === 'strong' || tg === 'th') g.b = true;
      if (tg === 'i' || tg === 'em') g.i = true;
      if (tg === 'u') g.u = true;
      if (tg === 'sup') g.va = 'superscript';
      if (tg === 'sub') g.va = 'subscript';
      if (tg === 'small') g.sz = Math.max(18, (f.sz || 28) - 4);
      if (cls(n, 'qm')) { g.b = true; g.color = COPPER; }
      /* ما يُكتَب في الهامشِ الأيسر (درجةُ السؤال · درجةُ القسم) يُؤخَّر إلى آخرِ الفقرةِ بعد جدولة — `flush` */
      if (cls(n, 'qmr') || cls(n, 'qzmk')) { st.tail = n.textContent.trim(); st.tailF = Object.assign({}, f, { b: true, color: cls(n, 'qmr') ? 'B5541C' : f.color }); return; }
      if (cls(n, 'line') && !n.textContent.trim()) { o += run('……………………', { color: '777777', sz: f.sz }); st.lastSpace = false; return; }
      o += inlineRuns([].slice.call(n.childNodes), g, st);
    });
    return o;
  }

  /* صنفُ الكتلةِ ← هيئتُها */
  function look(el, base) {
    var f = Object.assign({}, base.f), p = { jc: base.jc };
    var tg = el.tagName.toLowerCase();
    if (tg === 'h1' || tg === 'h2') {
      f.b = true; f.sz = 32; f.color = INK;
      Object.assign(p, { style: 'Heading2', before: 240, after: 100, keepNext: true, border: bdr('bottom', 'single', 8, COPPER, 2) });
    } else if (tg === 'h3' || tg === 'h4') {
      f.b = true; f.sz = 29; f.color = COPPER;
      Object.assign(p, { style: 'Heading3', before: 160, after: 60, keepNext: true });
    }
    if (cls(el, 'fm-title')) {
      f.b = true; f.sz = 34; f.color = INK;
      Object.assign(p, { style: 'Title', jc: 'center', before: 200, after: 160, keepNext: true,
        border: bdr('bottom', 'double', 6, COPPER, 4) });
    }
    if (cls(el, 'big')) { f.b = true; f.sz = 56; f.color = INK; p.jc = 'center'; p.before = 480; p.after = 480; }
    if (cls(el, 'who')) { f.b = true; f.sz = 40; f.color = COPPER; p.jc = 'center'; }
    if (cls(el, 'meta') || cls(el, 'faint')) { f.sz = 22; f.color = '555555'; }
    if (cls(el, 'dv-no')) { f.sz = 20; f.color = '777777'; p.jc = 'center'; }
    if (cls(el, 'mid')) p.jc = 'center';
    /* والسؤالُ لا ينفصل عن خياراتِه ولا عن أوّلِ سطرِ جوابِه في الصفحةِ التالية */
    if (cls(el, 'q')) { p.keepLines = true; p.keepNext = true; p.after = 60; }
    if (cls(el, 'ansv')) {
      f.sz = 26; p.shade = 'F4F6F4'; p.border = bdr('right', 'single', 18, LINE, 6); p.ind = { start: 340 }; p.after = 120;
      if (SC < 1) { f.sz = cls(el, 'sm') ? 20 : 23; p.lineK = cls(el, 'sm') ? 0.74 : 0.88; p.line = p.line || 276; }
    }
    if (cls(el, 'tnote')) {
      f.sz = 22; f.color = '444444'; p.border = bdr('right', 'dotted', 12, '999999', 6); p.ind = { start: 340 }; p.after = 120;
    }
    if (cls(el, 'rh-note')) { p.border = bdr('right', 'single', 18, '999999', 6); p.ind = { start: 200 }; }
    if (cls(el, 'mp-aim')) f.b = true;
    if (cls(el, 'sign')) { p.before = 280; f.sz = 24; }
    if (cls(el, 'nass') || base.box) {
      var b = bdr('top', 'single', 6, '999999', 4) + bdr('left', 'single', 6, '999999', 8) + bdr('bottom', 'single', 6, '999999', 4) + bdr('right', 'single', 6, '999999', 8);
      /* والنصُّ القرآنيُّ بحركاتِه: سطرٌ ثابتٌ واسع (٢٢ نقطة) في المضغوطة — وتلقائيٌّ في سواها */
      p.border = (p.border || '') + b; p.line = 360; if (SC < 1) p.exactLine = 440; else p.autoLine = true;
      /* والنصُّ الكاملُ الطويلُ (`.nass.long`) أصغرُ خطًّا وأضيقُ سطرًا */
      var lng = cls(el, 'long') || (el.closest && el.closest('.nass.long'));
      if (lng) { f.sz = 21; if (SC < 1) p.exactLine = 330; }
    }
    return { f: f, p: p };
  }

  function flush(ctx, buf, base) {
    if (!buf.length) return;
    var st = { lastSpace: true };
    var runs = inlineRuns(buf, base.f, st);
    buf.length = 0;
    if (!runs) return;
    var p = Object.assign({ jc: base.jc }, base.p || {});
    if (st.tail) { runs += '<w:r><w:rPr><w:rtl/></w:rPr><w:tab/></w:r>' + run(st.tail, st.tailF); p.tabEnd = true; }
    if (ctx.pageNext) { p.pageBreak = true; ctx.pageNext = false; }
    ctx.out.push(para(runs, p));
  }

  function blocks(el, ctx, base) {
    var buf = [];
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1 && skipEl(n)) continue;
      if (n.nodeType === 1 && isBlock(n)) { flush(ctx, buf, base); block(n, ctx, base); }
      else buf.push(n);
    }
    flush(ctx, buf, base);
  }

  function block(el, ctx, base) {
    var tg = el.tagName.toLowerCase();
    if (cls(el, 'pb')) ctx.pageNext = true;
    if (el.getAttribute && el.getAttribute('data-docx-foot')) newSection(ctx, el.getAttribute('data-docx-foot'), el.getAttribute('data-docx-pages'));
    if (tg === 'hr') { ctx.out.push(para('', { border: bdr('bottom', 'single', 6, COPPER, 1), after: 120 })); return; }
    if (tg === 'table') { table(el, ctx, base); return; }
    if (tg === 'ol' || tg === 'ul') { list(el, ctx, base, 0); return; }
    if (cls(el, 'ans') || cls(el, 'fm-dots')) {
      ctx.out.push(para('', { border: bdr('bottom', 'dotted', 8, '888888', 1), after: 200, ind: { start: 340 } }));
      return;
    }
    var L = look(el, base);
    if (/white-space:\s*pre/.test(el.getAttribute('style') || '')) L.f.pre = true;
    if (cls(el, 'fm-cover')) { L.p.jc = 'center'; L.f.sz = 32; L.p.line = 480; ctx.out.push(para('', { before: 1700, after: 0 })); }
    var sub = { f: L.f, jc: L.p.jc, p: L.p, box: base.box || cls(el, 'nass'), cell: base.cell };
    if (hasBlock(el)) {
      var keep = ctx.pageNext;
      blocks(el, ctx, Object.assign({}, sub, { p: Object.assign({}, L.p, { style: null }) }));
      if (keep && ctx.pageNext) ctx.pageNext = false;
    } else {
      var st = { lastSpace: true };
      var runs = inlineRuns([].slice.call(el.childNodes), L.f, st);
      if (runs && st.tail) { runs += '<w:r><w:rPr><w:rtl/></w:rPr><w:tab/></w:r>' + run(st.tail, st.tailF); L.p.tabEnd = true; }
      if (!runs && !base.cell) { if (ctx.pageNext) return; return; }
      if (ctx.pageNext) { L.p.pageBreak = true; ctx.pageNext = false; }
      ctx.out.push(para(runs, L.p));
    }
    /* 📕 الغلافُ يتوسّط الصفحة: فراغٌ قبلَه وبعدَه فتنزل التواقيعُ إلى ذيلِها */
    if (cls(el, 'fm-cover')) ctx.out.push(para('', { before: 2600, after: 0 }));
    if (cls(el, 'dv-page') && el.nextElementSibling) ctx.pageNext = true;
  }

  /* القوائم: ترقيمُ Word الحقيقيّ — يُعاد من ١ لكلِّ قائمة، ويُعدَّل بالتحرير */
  function list(el, ctx, base, lvl) {
    var ol = el.tagName.toLowerCase() === 'ol';
    /* خياراتُ السؤال (`ul.opts`: «أ) … ب) …») قائمةٌ بلا علامة — حرفُها في نصِّها */
    if (cls(el, 'opts') || /list-style:\s*none/.test(el.getAttribute('style') || '')) {
      [].forEach.call(el.children, function (li) {
        if (skipEl(li)) return;
        var runs = inlineRuns([].slice.call(li.childNodes), base.f);
        if (runs) ctx.out.push(para(runs, { ind: { start: 567 * (lvl + 1) }, after: 20, jc: 'left', keepNext: true }));
      });
      return;
    }
    var id = ctx.nums.length + 1;
    ctx.nums.push(ol ? 'ol' : 'ul');
    [].forEach.call(el.children, function (li) {
      if (li.tagName.toLowerCase() !== 'li' || skipEl(li)) return;
      var inl = [], subs = [];
      [].forEach.call(li.childNodes, function (n) { (n.nodeType === 1 && /^(ol|ul)$/i.test(n.tagName) ? subs : inl).push(n); });
      var runs = inlineRuns(inl, base.f);
      if (runs) ctx.out.push(para(runs, { num: { id: id, lvl: lvl }, after: 40, jc: 'both' }));
      subs.forEach(function (s) { list(s, ctx, base, Math.min(lvl + 1, 2)); });
    });
  }

  /* الجداول: شبكةٌ تعرف الدمجَ أفقيًّا (`gridSpan`) ورأسيًّا (`vMerge`)، وعرضُ العمودِ بقدرِ ما فيه */
  function table(el, ctx, base) {
    var rows = [].filter.call(el.querySelectorAll('tr'), function (tr) { return tr.closest('table') === el; });
    if (!rows.length) return;
    var grid = [], occ = [];
    rows.forEach(function (tr, r) {
      grid[r] = []; occ[r] = occ[r] || [];
      var c = 0;
      [].forEach.call(tr.children, function (td) {
        if (!/^t[dh]$/i.test(td.tagName)) return;
        while (occ[r][c]) { grid[r].push({ cont: true, c: c, span: occ[r][c].span, src: occ[r][c].src }); c += occ[r][c].span; }
        var cs = Math.max(1, +td.getAttribute('colspan') || 1), rs = Math.max(1, +td.getAttribute('rowspan') || 1);
        grid[r].push({ el: td, c: c, span: cs, rs: rs });
        for (var k = 1; k < rs; k++) { occ[r + k] = occ[r + k] || []; occ[r + k][c] = { span: cs, src: td }; }
        c += cs;
      });
      while (occ[r][c]) { grid[r].push({ cont: true, c: c, span: occ[r][c].span }); c += occ[r][c].span; }
    });
    var ncol = 0;
    grid.forEach(function (row) { var e = row.reduce(function (s, k) { return s + k.span; }, 0); if (e > ncol) ncol = e; });
    if (!ncol) return;

    var kind = cls(el, 'hdr') ? 'hdr' : cls(el, 'fm-sig') ? 'sig' : cls(el, 'verses') ? 'verses' : cls(el, 'qopts') ? 'opts' : cls(el, 'prep') ? 'prep' : cls(el, 'qzname') ? 'qzname' : 'grid';
    /* 📐 **العرضُ كتخطيطِ المتصفّح**: لكلِّ عمودٍ أدنى (أطولُ كلمةٍ فيه — فلا تنكسر «المجموع»
       حرفًا حرفًا) وأفضلُ (نصُّه سطرًا واحدًا)، والفضلُ يُقسَم بقدرِ ما ينقص كلَّ عمود.
       والترويسةُ والتواقيعُ أثلاثٌ متساوية، والتحضيرُ عمودُ عناوينَ ربعَ الصفحة. */
    var cw = [], i, tblSz = 23;
    /* 🪪 سطرُ «اسمُ الطالب» ومربّعُ الدرجةِ الكبرى (`.qzname`) كنموذجِ العشماوي: بلا إطارٍ إلّا المربّع */
    if (kind === 'qzname') cw = [TEXT_W - 1000, 1000];
    else if (kind === 'hdr' || kind === 'sig' || kind === 'verses' || kind === 'opts' || (kind === 'prep' && ncol === 2)) {
      /* وترويسةُ الاختبارِ القصير وسطُها أعرض — فلا ينزل «عشر» وحدَه في سطر */
      var wt = kind === 'prep' ? [1, 3] : cls(el, 'qzh') ? [1, 1.6, 1] : grid[0].map(function () { return 1; });
      while (wt.length < ncol) wt.push(1);
      var ws = wt.reduce(function (s2, v) { return s2 + v; }, 0);
      cw = wt.slice(0, ncol).map(function (v) { return Math.floor(TEXT_W * v / ws); });
    } else {
      var mn = [], pf = [];
      for (i = 0; i < ncol; i++) { mn[i] = 420; pf[i] = 420; }
      grid.forEach(function (row) {
        row.forEach(function (k) {
          if (k.cont || k.span !== 1) return;
          var t = (k.el.textContent || '').replace(/\s+/g, ' ').trim(), th = /^th$/i.test(k.el.tagName);
          var per = th ? 136 : 116;
          var lw = Math.max.apply(null, t.split(' ').map(function (s2) { return s2.length; }).concat([1]));
          mn[k.c] = Math.max(mn[k.c], lw * per + 260);
          pf[k.c] = Math.max(pf[k.c], Math.min(TEXT_W * 0.6, t.length * per + 260));
        });
      });
      var sMn = mn.reduce(function (s2, v) { return s2 + v; }, 0), sPf = pf.reduce(function (s2, v) { return s2 + v; }, 0);
      /* 🔡 جدولٌ أعرضُ من الصفحة (كشفُ الدرجاتِ بأعمدتِه الأحدَ عشر) يصغُر خطُّه قبل أن تنكسر كلماتُه */
      if (sMn > TEXT_W) {
        tblSz = Math.max(ncol >= 12 ? 15 : 17, Math.floor(23 * (TEXT_W - ncol * 260) / (sMn - ncol * 260)));
        var sc = tblSz / 23;
        mn = mn.map(function (v) { return Math.max(360, Math.round((v - 260) * sc + 220)); });
        pf = pf.map(function (v) { return Math.max(360, Math.round((v - 260) * sc + 220)); });
        sMn = mn.reduce(function (s2, v) { return s2 + v; }, 0); sPf = pf.reduce(function (s2, v) { return s2 + v; }, 0);
      }
      if (sMn >= TEXT_W) cw = mn.map(function (v) { return Math.floor(TEXT_W * v / sMn); });
      else if (sPf <= TEXT_W) cw = pf.map(function (v) { return Math.floor(v * TEXT_W / sPf); });
      else {
        var gap = sPf - sMn;
        cw = mn.map(function (v, j) { return Math.floor(v + (TEXT_W - sMn) * (pf[j] - v) / gap); });
      }
    }
    cw[cw.length - 1] += TEXT_W - cw.reduce(function (s2, v) { return s2 + v; }, 0);

    var none = kind === 'sig' || kind === 'verses' || kind === 'opts' || kind === 'qzname';
    var outer = kind === 'hdr' ? 12 : 8, inner = 4;
    var tb = none ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="nil"/>'; }).join('') + '</w:tblBorders>'
      : '<w:tblBorders>' + bdr('top', 'single', outer, LINE, 0) + bdr('left', 'single', outer, LINE, 0) + bdr('bottom', 'single', outer, LINE, 0) +
        bdr('right', 'single', outer, LINE, 0) + bdr('insideH', 'single', inner, LINE, 0) + bdr('insideV', 'single', inner, LINE, 0) + '</w:tblBorders>';
    /* الخياراتُ تحت السؤالِ بإزاحةٍ من اليمين (`tblInd`) كنموذجِ العشماوي — فالجدولُ أضيقُ بقدرِها */
    var IND = kind === 'opts' ? 620 : 0;
    if (IND) cw = cw.map(function (v) { return Math.floor(v * (TEXT_W - IND) / TEXT_W); });
    var o = '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + (TEXT_W - IND) + '" w:type="dxa"/><w:jc w:val="' + (IND ? 'left' : 'center') + '"/>' + (IND ? '<w:tblInd w:w="' + IND + '" w:type="dxa"/>' : '') + tb +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar>' +
      '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr>' +
      '<w:tblGrid>' + cw.map(function (v) { return '<w:gridCol w:w="' + v + '"/>'; }).join('') + '</w:tblGrid>';

    var headRun = true, dataN = 0;
    grid.forEach(function (row, r) {
      var allTh = row.length && row.every(function (k) { return k.cont ? true : /^th$/i.test(k.el.tagName); });
      var isHead = headRun && allTh && kind === 'grid';
      if (!allTh) headRun = false;
      if (!isHead) dataN++;
      var emptyRow = row.every(function (k) { return k.cont || !(k.el.textContent || '').replace(/[\s ]/g, '') || /^[٠-٩0-9]+$/.test(k.el.textContent.trim()); });
      o += '<w:tr><w:trPr><w:cantSplit/>' + (isHead ? '<w:tblHeader/>' : '') +
        (kind === 'grid' && emptyRow && !isHead && !cls(el, 'qz-rep') ? '<w:trHeight w:val="440" w:hRule="atLeast"/>' : '') + '</w:trPr>';
      row.forEach(function (k) {
        var width = 0;
        for (var j = k.c; j < k.c + k.span && j < cw.length; j++) width += cw[j];
        var tc = '<w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + (k.span > 1 ? '<w:gridSpan w:val="' + k.span + '"/>' : '');
        if (k.cont) {
          o += '<w:tc>' + tc + '<w:vMerge/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:bidi/></w:pPr></w:p></w:tc>';
          return;
        }
        var th = /^th$/i.test(k.el.tagName);
        var fill = kind === 'hdr' && cls(k.el, 'mid') ? HEAD_BG : th ? (isHead ? HEAD_BG : SIDE_BG) : cls(k.el, 'ok') ? 'E3F1E8' : (kind === 'grid' && dataN % 2 === 0 ? ZEBRA : '');
        if (k.rs > 1) tc += '<w:vMerge w:val="restart"/>';
        if (cls(k.el, 'qzbox')) tc += '<w:tcBorders>' + bdr('top', 'single', 14, INK, 0) + bdr('left', 'single', 14, INK, 0) + bdr('bottom', 'single', 14, INK, 0) + bdr('right', 'single', 14, INK, 0) + '</w:tcBorders>';
        if (fill) tc += '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>';
        tc += '<w:vAlign w:val="' + (kind === 'hdr' || kind === 'prep' && !th ? 'top' : 'center') + '"/></w:tcPr>';
        /* تقريرُ الاستيفاء (`.qz-rep`) صفحةٌ واحدة: خطٌّ أصغرُ وسطرٌ أضيق */
        var f = { sz: kind === 'hdr' ? 22 : kind === 'sig' ? 25 : (kind === 'opts' || kind === 'verses') ? 27 : cls(el, 'qz-src') ? 18 : cls(el, 'qz-rep') ? 20 : tblSz };
        if (th) { f.b = true; f.color = INK; }
        if (cls(k.el, 'ok')) { f.b = true; f.color = INK; }
        if (kind === 'hdr' && cls(k.el, 'mid')) { f.sz = 28; f.color = INK; }
        if (cls(k.el, 'qzbox')) { f.sz = 30; f.b = true; f.color = INK; }
        /* ⚖️ `left` في الفقرةِ المعكوسةِ **بدايتُها** (اليمين) — قِيسَ في Word وLibreOffice؛ و`both`
           يمطُّ كلماتِ الخليّةِ الضيّقةِ بالكشيدة فلا يُستعمل فيها */
        var jc = kind === 'grid' ? (cls(k.el, 'l') ? 'left' : 'center')
          : kind === 'prep' || kind === 'opts' ? 'left' : kind === 'hdr' ? (cls(k.el, 'mid') ? 'center' : 'left') : kind === 'qzname' ? (cls(k.el, 'qzbox') ? 'center' : 'left') : 'center';
        var sub = new Ctx(); sub.nums = ctx.nums;
        blocks(k.el, sub, { f: f, jc: jc, p: { jc: jc, after: 0, before: 0, line: 276, autoLine: kind === 'verses', lineK: cls(el, 'qz-rep') ? 0.78 : 0 }, cell: true });
        ctx.nums = sub.nums;
        var inner = sub.out.join('') || para('', { jc: jc, after: 0 });
        o += '<w:tc>' + tc + inner + '</w:tc>';
      });
      o += '</w:tr>';
    });
    o += '</w:tbl>';
    if (ctx.pageNext) { ctx.out.push(para('', { pageBreak: true, after: 0 })); ctx.pageNext = false; }
    ctx.out.push(o);
    /* فاصلةٌ بعد الجدول — وWord يدمج جدولَين متلاصقَين إن لم يفصلْهما فقرة */
    if (kind !== 'opts') ctx.out.push(para('', { after: kind === 'sig' ? 0 : 80, before: 0, line: SC < 1 ? 200 : 0 }));
  }

  /* ---------- أجزاءُ الحزمة ---------- */
  function numberingXml(nums) {
    var abs =
      '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>' +
      [0, 1, 2].map(function (l) {
        return '<w:lvl w:ilvl="' + l + '"><w:start w:val="1"/><w:numFmt w:val="' + (l === 1 ? 'arabicAlpha' : 'hindiNumbers') + '"/>' +
          '<w:lvlText w:val="%' + (l + 1) + '."/><w:lvlJc w:val="left"/><w:pPr><w:bidi/><w:ind w:left="' + (567 * (l + 1)) + '" w:hanging="397"/></w:pPr>' +
          '<w:rPr><w:b/><w:bCs/><w:color w:val="' + COPPER + '"/></w:rPr></w:lvl>';
      }).join('') + '</w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="2"><w:multiLevelType w:val="hybridMultilevel"/>' +
      [0, 1, 2].map(function (l) {
        return '<w:lvl w:ilvl="' + l + '"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="' + ['◆', '◇', '▪'][l] + '"/>' +
          '<w:lvlJc w:val="left"/><w:pPr><w:bidi/><w:ind w:left="' + (567 * (l + 1)) + '" w:hanging="340"/></w:pPr>' +
          '<w:rPr><w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:cs="Segoe UI Symbol"/><w:color w:val="' + COPPER + '"/><w:sz w:val="16"/></w:rPr></w:lvl>';
      }).join('') + '</w:abstractNum>';
    var inst = nums.map(function (k, i) {
      return '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + (k === 'ol' ? 1 : 2) + '"/>' +
        (k === 'ol' ? '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>' : '') + '</w:num>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' + abs + inst + '</w:numbering>';
  }
  var W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  function stylesXml() {
    var fonts = '<w:rFonts w:ascii="' + FONT + '" w:hAnsi="' + FONT + '" w:eastAsia="' + FONT + '" w:cs="' + FONT + '"/>';
    function hs(id, name, lvl, sz, color) {
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
        '<w:pPr><w:keepNext/><w:bidi/>' + (lvl != null ? '<w:outlineLvl w:val="' + lvl + '"/>' : '') + '</w:pPr>' +
        '<w:rPr><w:b/><w:bCs/><w:color w:val="' + color + '"/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr></w:style>';
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + W_NS + '>' +
      '<w:docDefaults><w:rPrDefault><w:rPr>' + fonts + '<w:sz w:val="' + Math.round(28 * SC) + '"/><w:szCs w:val="' + Math.round(28 * SC) + '"/><w:lang w:val="ar-KW" w:eastAsia="en-US" w:bidi="ar-KW"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="' + Math.round(80 * SP) + '" w:line="' + (SC < 1 ? EXACT + '" w:lineRule="exact' : '300" w:lineRule="auto') + '"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:bidi/></w:pPr></w:style>' +
      hs('Title', 'Title', 0, 34, INK) + hs('Heading2', 'heading 2', 1, 32, INK) + hs('Heading3', 'heading 3', 2, 29, COPPER) +
      '<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>' +
        '<w:rPr><w:color w:val="666666"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:bidiVisual/>' +
        '<w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      '</w:styles>';
  }
  function footerXml(title, pages, multi) {
    function fld(instr, v) {
      return '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' + instr + ' </w:instrText></w:r>' +
        '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>' + v + '</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>';
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + W_NS + '>' +
      '<w:p><w:pPr><w:pStyle w:val="Footer"/><w:pBdr>' + bdr('top', 'single', 6, COPPER, 4) + '</w:pBdr><w:bidi/><w:jc w:val="center"/></w:pPr>' +
      run(title + '  ·  صفحة ', {}) + fld('PAGE', '1') + run(' من ', {}) + fld(multi ? 'SECTIONPAGES' : 'NUMPAGES', pages || '1') + '</w:p></w:ftr>';
  }
  function documentXml(bodyXml, nSec) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W_NS + '><w:body>' + bodyXml +
      sectPr(nSec - 1) + '</w:body></w:document>';
  }

  function build(title, html) {
    var doc = new DOMParser().parseFromString('<!DOCTYPE html><html><body>' + String(html || '') + '</body></html>', 'text/html');
    var ctx = new Ctx();
    setMode(!!doc.body.querySelector('[data-docx="compact"]'));
    blocks(doc.body, ctx, { f: {}, jc: 'both', p: {} });
    /* ⛔ لا فقرةَ فارغةً في آخرِ الملفِّ تصنع صفحةً بيضاء */
    while (ctx.out.length && /^<w:p><w:pPr>[^]*<\/w:pPr><\/w:p>$/.test(ctx.out[ctx.out.length - 1]) && !/pageBreakBefore/.test(ctx.out[ctx.out.length - 1])) ctx.out.pop();
    var body = ctx.out.join('');
    var foot = String(title || '').split(' — ')[0] || 'دار الضاد';
    var secs = ctx.secs.map(function (sc) { return sc.foot || foot; }), pgs = ctx.secs.map(function (sc) { return sc.pages; });
    var now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
        '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
        secs.map(function (f0, i) { return '<Override PartName="/word/footer' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>'; }).join('') +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
        'xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<dc:title>' + x(title || '') + '</dc:title><dc:creator>دار الضاد</dc:creator><dc:language>ar-KW</dc:language>' +
        '<dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '<Relationship Id="rIdN" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
        '<Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
        secs.map(function (f0, i) { return '<Relationship Id="rIdF' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer' + (i + 1) + '.xml"/>'; }).join('') +
        '</Relationships>' },
      { name: 'word/document.xml', data: documentXml(body, secs.length) },
      { name: 'word/styles.xml', data: stylesXml() },
      { name: 'word/numbering.xml', data: numberingXml(ctx.nums) },
      /* `doNotExpandShiftReturn`: سطرٌ ينتهي بفاصلٍ في فقرةٍ مضبوطةٍ لا تتمدّد كلماتُه */
      { name: 'word/settings.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ' + W_NS + '>' +
        '<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/>' +
        '<w:compat><w:doNotExpandShiftReturn/><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>' +
        '<w:themeFontLang w:val="en-US" w:bidi="ar-KW"/></w:settings>' }
    ].concat(secs.map(function (f0, i) { return { name: 'word/footer' + (i + 1) + '.xml', data: footerXml(f0, pgs[i], secs.length > 1) }; }));
    return new Blob(zip(files), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  w.FrsanDocx = { build: build, arNum: arNum };
})(window);
