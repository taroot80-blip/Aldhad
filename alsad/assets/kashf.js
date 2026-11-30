/* ============================================================
   كشفُ الطلّابِ من صورة — تفريغُ الأسماءِ بالتقاطِ صورة (v635)
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩-٠٧): «أريد أن أُدخِلَ كشفَ طلّابي بالتقاطِ صورةٍ
   لكشفِ الأسماء، والمنصّةُ تفرّغهم لي مع إمكانيّةِ التعديلِ والإضافةِ
   اليدويّة».

   ⚖️ **قياسٌ قبل البناء** (كعادةِ المشروع): جُرِّبت قراءةُ كشفٍ مطبوعٍ
   بالعربيّة فكانت النتيجةُ حاسمة —
     ▸ **بحدودِ الجدول**: تُقرأ ٣ أسطرٍ من ١٠، وأكثرُها مشوَّه.
     ▸ **بعد محوِ خطوطِ الجدول**: تُقرأ **الأسماءُ العشرةُ كلُّها بلا خطأ**.
   فالعلّةُ **خطوطُ الجدولِ لا الخطُّ العربيّ**. ولذلك جوهرُ هذه الوحدةِ
   `strip()`: محوُ الخطوطِ الطويلةِ قبل القراءة.
   والأرقامُ تُقرأ رديئةً — ولا يضرّ: `FrsanStore.addStudents` يُرقِّم آليًّا.

   ⚠️ **ومحرّكُ القراءة (`Tesseract.js`) يُحمَّل عند الطلبِ لا مع التطبيق**:
   ▸ حجمُه بالميغابايتات، والتفريغُ عملٌ مرّةً في الفصل — فلا يُثقَّل به
     كلُّ فتحةٍ ولا يدخل `PRECACHE`.
   ▸ ولذلك **يحتاج شبكةً أوّلَ مرّة** (ثمّ يخزّنه المتصفّح). وهذا
     **الاستثناءُ الوحيدُ** من قاعدةِ «يعمل بلا اتّصال» في المنصّة،
     ومصرَّحٌ به في الواجهةِ لا مخفيّ.
   ▸ وإن تعذَّرَ تحميلُه فالبابُ لا يُغلَق: **اللصقُ والكتابةُ اليدويّةُ
     تعملان كما كانتا** — والصورةُ تبقى معروضةً ليكتبَ منها.

   ⛔ **ولا اسمَ يُحفَظ إلّا بعد أن يراه المعلّمُ في جدولٍ ويُقرّه** — فلا
   يدخل السجلَّ ما لم تصدّقْه عينُ صاحبِه.
   ============================================================ */
window.FrsanKashf = (function () {
  'use strict';

  /* مصدرُ المحرّك — مُعلَنٌ ههنا وحدَه ليُبدَّل بنسخةٍ محلّيّةٍ متى وُجدت */
  var ENGINE = {
    src: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    lang: 'ara',
  };
  var loading = null;

  function loadEngine() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = ENGINE.src;
      s.onload = function () { window.Tesseract ? res(window.Tesseract) : rej(new Error('حُمِّل الملفُّ ولم يُعرَّفِ المحرّك')); };
      s.onerror = function () { rej(new Error('تعذّر تحميلُ محرّكِ القراءة — أثمَّ اتّصال؟')); };
      document.head.appendChild(s);
    });
    loading.catch(function () { loading = null; });   /* يُعاد المحاولةُ لاحقًا */
    return loading;
  }

  /* ============================================================
     ١) التهيئة: رماديٌّ ← محوُ خطوطِ الجدولِ ← تباينٌ حادّ
     ============================================================
     `LINE_H`/`LINE_V` نسبتا الحبرِ اللتانِ يُعَدُّ بهما الصفُّ أو العمودُ
     خطًّا — لا حرفًا. جُرِّبتا على كشفٍ حقيقيٍّ (٠٫٦٠ و٠٫٤٠).
     و`PAD` سُمكُ ما يُمحى حولَ الخطِّ كي لا تبقى منه بقيّةٌ تُقرأ حرفًا. */
  var TH = 145, LINE_H = 0.60, LINE_V = 0.40, PAD = 2, MAXW = 1600;
  /* ============================================================
     ⚠️ **وخطُّ الجدولِ ليس مجموعَ حبرٍ بل امتدادٌ متّصل** (٢٠٢٦-٠٩-١٤)
     ============================================================
     رفعَ المالكُ كشفًا **بلا جدولٍ أصلًا** — بطاقاتٌ بيضاءُ واسمٌ عريضٌ
     في كلٍّ — فخرجت الأسماءُ خرابًا: «ابان محمد عبد الكريم الصايغ» ←
     «اران محمد عيذ».

     ⚖️ **وقيسَ فبانَ الموضعُ قطعًا**: الصورةُ **الخامُّ** تُقرأ صحيحةً
     كلُّها، وبعد `strip` تخرج خرابًا. والسببُ عددٌ واحد: **أعلى نسبةِ
     حبرٍ في صفٍّ ٠٫٧٢** — فوقَ `LINE_H` (٠٫٦٠) — **فمُحِيَ ٤٣ صفًّا**
     هي **خطوطُ أساسِ الخطِّ العربيِّ نفسِه**! فالعربيّةُ تصل حروفَها
     بخطٍّ أفقيٍّ متّصل، والاسمُ العريضُ الممتدُّ يملأ الصفَّ حبرًا كما
     يملؤه المسطرة.

     ✅ **والفرقُ الفاصلُ: الامتدادُ المتّصل**. في تلك الصورةِ أعلى
     امتدادٍ متّصلٍ **٠٫١٩** من العرضِ لا غير — فلا خطَّ جدولٍ فيها
     أصلًا. وخطُّ الجدولِ الحقيقيُّ يمتدُّ ٠٫٩٥ فأكثر. فصار الشرطُ
     امتدادًا لا مجموعًا، ويُغتفَر فيه انقطاعٌ يسيرٌ (`RUN_GAP`) لأنّ
     الخطوطَ تتقطّع بالمسحِ والضغط.
     ⚖️ **والقديمُ باقٍ شرطًا ثانيًا**: لا يُمحى صفٌّ إلّا إن جمعَ
     الوصفَين — فما نقصَ عن `LINE_H` حبرًا لا يكون مسطرةً بحال. */
  var RUN_H = 0.85, RUN_V = 0.55, RUN_GAP = 3;
  /* أطولُ امتدادٍ متّصلٍ من الحبرِ في متّجهٍ — يُتسامَح فيه انقطاعٌ ≤ `RUN_GAP` */
  function longestRun(ink, start, step, count) {
    var best = 0, cur = 0, gap = 0;
    for (var i = 0; i < count; i++) {
      if (ink[start + i * step]) { cur += gap + 1; gap = 0; if (cur > best) best = cur; }
      else if (cur) { gap++; if (gap > RUN_GAP) { cur = 0; gap = 0; } }
    }
    return best;
  }

  function strip(img) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var sc = w > MAXW ? MAXW / w : 1;
    w = Math.round(w * sc); h = Math.round(h * sc);
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h), p = d.data;

    /* رماديٌّ + عدُّ الحبرِ في كلِّ صفٍّ وعمود، وخريطةُ حبرٍ يُقاس بها الامتداد */
    var rowInk = new Uint32Array(h), colInk = new Uint32Array(w);
    var inkMap = new Uint8Array(w * h);
    for (var i = 0, n = w * h; i < n; i++) {
      var k = i << 2;
      var g = (p[k] * 299 + p[k + 1] * 587 + p[k + 2] * 114) / 1000;
      p[k] = p[k + 1] = p[k + 2] = g;
      if (g < TH) { rowInk[(i / w) | 0]++; colInk[i % w]++; inkMap[i] = 1; }
    }
    /* محوُ الخطوطِ الطويلةِ — أفقيّةً ثمّ عموديّة */
    function wipeRow(y) {
      var a = Math.max(0, y - PAD), b = Math.min(h - 1, y + PAD);
      for (var yy = a; yy <= b; yy++) {
        var base = yy * w << 2;
        for (var xx = 0; xx < w; xx++) { var q = base + (xx << 2); p[q] = p[q + 1] = p[q + 2] = 255; }
      }
    }
    function wipeCol(xc) {
      var a = Math.max(0, xc - PAD), b = Math.min(w - 1, xc + PAD);
      for (var yy = 0; yy < h; yy++) {
        var base = yy * w << 2;
        for (var xx = a; xx <= b; xx++) { var q = base + (xx << 2); p[q] = p[q + 1] = p[q + 2] = 255; }
      }
    }
    var lines = 0, vlines = [];
    for (var y = 0; y < h; y++) {
      if (rowInk[y] > LINE_H * w && longestRun(inkMap, y * w, 1, w) >= RUN_H * w) { wipeRow(y); lines++; }
    }
    for (var xg = 0; xg < w; xg++) {
      if (colInk[xg] > LINE_V * h && longestRun(inkMap, xg, w, h) >= RUN_V * h) { wipeCol(xg); lines++; vlines.push(xg); }
    }
    /* تباينٌ حادٌّ: ما دون العتبةِ حبرٌ وما فوقَها ورق */
    for (var j = 0, m = w * h; j < m; j++) {
      var kk = j << 2;
      var v = p[kk] < TH ? 0 : 255;
      p[kk] = p[kk + 1] = p[kk + 2] = v; p[kk + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    /* ============================================================
       ✂️ **خانةُ الأسماءِ تُقتَصُّ قبل القراءة** (شكوى المالك ٢٠٢٦-٠٩-١٣)
       ============================================================
       رُفِع كشفٌ من ٢٢ طالبًا فخرجت أسماؤه مشوَّهةً: «لل اذك» · «خض داهم
       عل ٨ ذكر» · «الراضهم اد».

       ⚖️ **وقيسَ فبانَ الموضع**: الصورةُ بعد محوِ الخطوطِ **نظيفةٌ**
       والأسماءُ فيها بيّنة، لكنّ القارئَ يقرأ **الصفَّ كلَّه**: رقمُ
       الطالبِ (٣١٠١١) يتصدّر السطرَ لأنّه أوّلُ الصفِّ يمينًا، فيخرج
       «آلاا3 إعيسى عبدائله…» — والمصفاةُ لا تُنقذ اسمًا التصقَ بأوّلِه
       رقمٌ مشوَّه.

       ✅ **وكنّا نمحو الخطوطَ العموديّةَ ونرمي مواضعَها** — وهي عينُ
       حدودِ الأعمدة. فصارت تُحفَظ، وتُقتَصُّ **أوسعُ خانةٍ** بينها:
       خانةُ الأسماء. قيسَ على الكشفِ نفسِه فخرجت الأسماءُ نظيفةً:
       «عيسى عبدالله عيسى زكريا» · «قيس فيصل محلايه» · «محمد صالح علي
       خلف» — بلا رقمٍ ولا «ذكر».

       ⛔ **ولا يُقتَصُّ إلّا بدليل**: خطّانِ عموديّانِ فأكثر، وخانةٌ بين
       ربعِ العرضِ وثلاثةِ أرباعِه — وإلّا فالكشفُ بلا جدولٍ فيُقرأ كلُّه.
       ============================================================ */
    var col = nameColumn(c, vlines, w, h);
    return { canvas: col.canvas, lines: lines, cropped: col.cropped,
             rows: rowsOf(col.canvas) };
  }

  /* ============================================================
     ▤ **والكشفُ صفوفٌ: كلُّ صفٍّ اسمٌ واحد** (٢٠٢٦-٠٩-١٤)
     ============================================================
     قراءةُ الصورةِ كلِّها دفعةً تُخرِج الاسمَ الطويلَ **سطرَين** («حسين
     عبدالله اسماعيل عبد» ثمّ «الكريم») لأنّه ملتفٌّ في بطاقتِه — ثمّ
     تدخل المصفاةَ اسمَين لا اسمًا.
     ✅ فيُقطَّع الكشفُ **كتلًا يفصلها فراغٌ**، وتُقرأ كلُّ كتلةٍ وحدَها،
     ويُوصَل ما فيها من أسطرٍ باسمٍ واحد. وقيسَ على كشفِ المالكِ نفسِه:
     **١٣ اسمًا من ١٤ صحيحةً** بعد أن كانت كلُّها خرابًا.
     ⚖️ **والفجوةُ تُقاس ولا تُفترَض**: ما دون ٠٫٦ من وسيطِ الفجواتِ
     فهو التفافُ سطرٍ لا صفٌّ جديد. */
  var ROW_MIN_H = 8, ROW_INK = 0.004, ROW_JOIN = 0.6, ROW_MAX = 90;

  function rowsOf(canvas) {
    var w = canvas.width, h = canvas.height;
    var x = canvas.getContext('2d', { willReadFrequently: true });
    var d = x.getImageData(0, 0, w, h).data;
    var ink = new Uint32Array(h);
    for (var i = 0, n = w * h; i < n; i++) if (d[i << 2] < 128) ink[(i / w) | 0]++;
    var raw = [], y = 0;
    while (y < h) {
      if (ink[y] > ROW_INK * w) {
        var s0 = y;
        while (y < h && ink[y] > ROW_INK * w) y++;
        if (y - s0 >= ROW_MIN_H) raw.push([s0, y]);
      } else y++;
    }
    if (raw.length < 2) return [];
    var gaps = [];
    for (var j = 0; j < raw.length - 1; j++) gaps.push(raw[j + 1][0] - raw[j][1]);
    gaps.sort(function (a, b) { return a - b; });
    var med = gaps[gaps.length >> 1] || 0;
    var out = [];
    raw.forEach(function (b) {
      if (out.length && b[0] - out[out.length - 1][1] < ROW_JOIN * med) out[out.length - 1][1] = b[1];
      else out.push([b[0], b[1]]);
    });
    return (out.length >= 2 && out.length <= ROW_MAX) ? out : [];
  }

  /* قصُّ كتلةِ صفٍّ في لوحٍ مستقلٍّ — بهامشٍ يسيرٍ فوقَها وتحتَها */
  function rowCanvas(src, a, b) {
    var pad = 6, h = src.height;
    var y0 = Math.max(0, a - pad), y1 = Math.min(h, b + pad);
    var n = document.createElement('canvas');
    n.width = src.width; n.height = y1 - y0;
    n.getContext('2d', { willReadFrequently: true })
      .drawImage(src, 0, y0, src.width, y1 - y0, 0, 0, src.width, y1 - y0);
    return n;
  }

  var COL_MIN = 0.25, COL_MAX = 0.80;

  function nameColumn(c, vlines, w, h) {
    if (vlines.length < 2) return { canvas: c, cropped: false };
    /* خطوطٌ متلاصقةٌ خطٌّ واحد */
    var gp = [], i;
    for (i = 0; i < vlines.length; i++) {
      if (gp.length && vlines[i] - gp[gp.length - 1][1] <= 4) gp[gp.length - 1][1] = vlines[i];
      else gp.push([vlines[i], vlines[i]]);
    }
    var edges = [0];
    for (i = 0; i < gp.length; i++) edges.push(Math.round((gp[i][0] + gp[i][1]) / 2));
    edges.push(w);
    var best = null;
    for (i = 0; i < edges.length - 1; i++) {
      var a = edges[i], b = edges[i + 1], wd = b - a;
      if (!best || wd > best.w) best = { a: a, b: b, w: wd };
    }
    if (!best || best.w < COL_MIN * w || best.w > COL_MAX * w) return { canvas: c, cropped: false };
    var pad = 3;
    var a2 = Math.max(0, best.a + pad), b2 = Math.min(w, best.b - pad);
    if (b2 - a2 < 40) return { canvas: c, cropped: false };
    var n = document.createElement('canvas');
    n.width = b2 - a2; n.height = h;
    var nx = n.getContext('2d', { willReadFrequently: true });
    nx.drawImage(c, a2, 0, b2 - a2, h, 0, 0, b2 - a2, h);
    return { canvas: n, cropped: true };
  }

  /* ============================================================
     ٢) الفرز: من نصٍّ خامٍ إلى أسماء
     ============================================================
     ⛔ **ولا يُخترَع اسم**: ما لا يبلغ حرفَين عربيَّين يسقط، وما كان
     ترويسةً (كشف · اسم الطالب · المدرسة…) يسقط. والشكُّ يُترَك للمعلّمِ
     في الجدولِ لا يُحسَم ههنا. */
  /* ترويساتُ الكشوفِ الرسميّةِ الكويتيّة — تُطرَح ولا تُحفَظ أسماءً.
     ⚠️ **وأُحكِمَت بعد قياس**: كان الشرطُ «ترويسةٌ ومن ثلاثِ كلماتٍ فأقلّ»
     فنجا منه «كشف أسماء طلبة الصف العاشر شعبة» و«م اسم الطالب». فصار
     على ثلاثِ قواعدَ يكفي أن تصدق إحداها. */
  var HEAD_STRONG = /(كشف|بيان|قائمة|سجل)\s*[بل]?(?:ال)?(أسماء|اسماء|طلبة|طالبات|طلاب)|اسم\s*ال(طالب|طالبة)|رقم\s*ال(طالب|جلوس)|العام\s*الدراسي|منطقة\s+\S+\s+تعليمية|المرحلة\s*ال/;
  /* كلمةٌ أولى لا يبدأ بها اسمُ طالبٍ قطُّ — فالسطرُ ترويسةٌ أو عنوانُ جهة */
  var HEAD_FIRST = /^(م|ت|رقم|الرقم|المدرسة|مدرسة|ثانوية|متوسطة|ابتدائية|الصف|الشعبة|الفصل|المعلم|المعلمة|المادة|التاريخ|دولة|وزارة|منطقة|إدارة|ادارة|توجيه|قسم|مكتب)(\s|$)/;
  /* حدُّ الكلماتِ: الأسماءُ الكويتيّةُ الرسميّةُ تطول (جدٌّ فجدٌّ فلقب) */
  var MAX_WORDS = 12;

  /* ============================================================
     ✂️ **عمودُ «الجنس» يُلصَق بالاسمِ فيقتله** (شكوى المالك ٢٠٢٦-٠٩-١٣)
     ============================================================
     رُفِع كشفٌ من ٢١ اسمًا فلم يُقرَأْ منه إلّا **اسمان**، وكلاهما ضجيج.
     ⚖️ **والمحرّكُ بريء**: قُوبِلَ مخرجُه بالصورةِ فإذا هو قرأ الأسماءَ
     **كلَّها**. وإنّما **المصفاةُ** هي التي رمتها:

       `حسن محمد ابراهيم الابراهيم __ 00000 شلالكرات`

     فالقارئُ يقرأ **الصفَّ كلَّه** لا خانةَ الاسمِ وحدَها، فيلحق بالاسمِ
     رقمُه وجنسُه («ذكر») وبقايا الخطوط — فيجاوز السطرُ خمسَ كلماتٍ
     (`MAX_WORDS`) **فيسقط**. وكانت العتبةُ حارسًا من الترويسات، فصارت
     مقتلةً للأسماء.

     ✅ **فالعلاجُ قصُّ الذيلِ لا رفضُ السطر**: يُقصُّ ما بعد «ذكر/أنثى»
     وما بعدَه من أرقامٍ وحروفٍ مفردة، ثمّ يُقاس الباقي. وقيسَ على
     الكشفِ نفسِه: **من اسمَين إلى تسعةَ عشرَ من واحدٍ وعشرين**.
     ============================================================ */
  /* خانةُ الجنسِ وما بعدَها — و«ذكر» تُقرأ «نكر» و«تكر» و«لكر» فتُلتقَط كلُّها */
  var GENDER_TAIL = /\s*\S*(ذكر|ذكرى|نكر|تكر|لكر|أنث|انث|كرى)\S*.*$/;

  function cleanLine(raw) {
    var t = String(raw || '')
      .replace(/[‎‏‪-‮؜]/g, '')   /* علاماتُ الاتّجاه */
      .replace(/[|_=+*#<>\[\]{}()\\\/]+/g, ' ')            /* بقايا خطوطٍ وحدود */
      /* ⚖️ **وكتلةُ الأرقامِ عمودٌ لا اسم**: «00000» و«0220220202000» بقايا
         خانةِ الترقيمِ تُقرأ صفرًا متكرّرًا — تُمحى حيث وقعت لا في الصدرِ وحدَه. */
      .replace(/[0-9٠-٩]{2,}/g, ' ')
      .replace(/[.،,:;–—-]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    /* الترقيمُ في المقدّمةِ يسقط — المنصّةُ تُرقِّم آليًّا */
    t = t.replace(/^[\s0-9٠-٩oO٫.\-!،,:;ْ]+/, '').trim();
    /* وحرفٌ عربيٌّ مفردٌ في المقدّمةِ بقيّةُ عمودِ الترقيمِ لا أوّلُ اسمٍ —
       ولا يُحذَف إلّا إن بقيَ بعدَه اسمٌ من كلمتين فأكثر. */
    var m1 = /^[ء-ي]\s+(.+)$/.exec(t);
    if (m1 && m1[1].split(/\s+/).length >= 2) t = m1[1].trim();
    return t;
  }

  /* ✂️ قصُّ ذيلِ الصفِّ: الجنسُ ثمّ ما تبقّى من أرقامٍ وحروفٍ مفردة */
  function cutTail(t) {
    t = String(t || '').replace(GENDER_TAIL, '');
    t = t.replace(/\s+[0-9٠-٩]\b.*$/, '');
    var ws = t.split(/\s+/).filter(Boolean);
    while (ws.length && (ws[ws.length - 1].replace(/[^ء-ي]/g, '').length <= 1)) ws.pop();
    return ws.join(' ').trim();
  }

  /* ⛔ وما بقيَ ضجيجًا لا يُحفَظ اسمًا: حروفٌ مفردةٌ كثيرةٌ، أو كلمةٌ
     تتكرّر ثلاثًا، أو حرفٌ عربيٌّ يتوالى ثلاثًا («ااا» · «لللل»). */
  function noisy(t) {
    var ws = String(t || '').split(/\s+/).filter(Boolean);
    if (!ws.length) return true;
    var tiny = 0, k;
    for (k = 0; k < ws.length; k++) if (ws[k].replace(/[^ء-ي]/g, '').length <= 2) tiny++;
    if (tiny >= 4) return true;
    /* ⛔ **ولا تُرفَض كلمةٌ لتكرارها**: جُرِّبَ ردُّ ما تكرّرت فيه كلمةٌ
       ثلاثًا، فسقطَ «سيد محمد سيد حسن مجيد سيد محمد سيد علي أكبر السيد»
       — وهو اسمٌ كويتيٌّ صحيح. والتكرارُ في أسمائنا أصلٌ لا عِلّة.
       فيكفي حدُّ الحروفِ المفردةِ وتوالي الحرفِ الواحد. */
    return /([ء-ي])\1{2,}/.test(t);
  }

  function arLetters(t) { return (t.match(/[ء-ي]/g) || []).length; }

  function parse(text) {
    var out = [], seen = {};
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var t = cutTail(cleanLine(raw));
      if (!t || t.length > 80) return;
      if (arLetters(t) < 6) return;                    /* ليس اسمًا */
      if (HEAD_STRONG.test(t)) return;                 /* ترويسةُ كشفٍ صريحة */
      if (HEAD_FIRST.test(t)) return;                  /* «م اسم الطالب» · «مدرسة…» · «وزارة…» */
      var n = t.split(/\s+/).length;
      /* ⚖️ والاسمُ الكويتيُّ يبلغ اثنتَي عشرةَ كلمةً («سيد محمد سيد حسن
         مجيد سيد محمد سيد علي أكبر السيد إبراهيم») — والعتبةُ كانت خمسًا. */
      if (n < 2 || n > MAX_WORDS) return;
      if (noisy(t)) return;
      if (seen[t]) return;
      seen[t] = 1;
      out.push(t);
    });
    return out;
  }

  /* ============================================================
     ٣) القراءة: تهيئةٌ ← محرّكٌ ← فرز
     ============================================================ */
  /* ⚖️ **ووضعانِ للتقطيعِ لا واحد**: قيسَ على الكشفِ نفسِه فقرأ الوضعُ
     السادسُ (كتلةٌ واحدة) ثمانيةً والرابعُ (عمودٌ واحد) سبعةً — **واتّحادُهما
     تسعةٌ من تسعة**. فما فاتَ أحدَهما أدركَه الآخر، والكلفةُ ثانيةٌ في عملٍ
     يُصنَع مرّةً في الفصل. */
  var PSM = ['6', '4'];

  /* اسمانِ يختلفان بحرفٍ زائدٍ في الصدرِ اسمٌ واحد («قيس» و«اقيس») */
  function nameKey(t) {
    return String(t || '')
      .replace(/[\u064b-\u0652\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647')
      .replace(/[^\u0621-\u064a]/g, '');
  }
  function mergeNames(lists) {
    var out = [], keys = [];
    lists.forEach(function (list) {
      list.forEach(function (t) {
        var k = nameKey(t);
        if (!k) return;
        for (var i = 0; i < keys.length; i++) {
          /* ⚖️ **واحدُهما داخلٌ في الآخرِ ⇒ هما واحد**، ويُبقى الأطول.
             والاحتواءُ لا الصدارةُ: زيادةُ القراءةِ تقع في **أوّلِ** الاسمِ
             كما في «اقيس فيصل محلايه» — فلا يُدرِكها قياسُ الصدر. */
          if (keys[i] === k ||
              (k.length >= 8 && keys[i].indexOf(k) >= 0) ||
              (keys[i].length >= 8 && k.indexOf(keys[i]) >= 0)) {
            if (k.length > keys[i].length) { keys[i] = k; out[i] = t; }
            return;
          }
        }
        keys.push(k); out.push(t);
      });
    });
    return out;
  }

  function recognize(T, canvas, psm, onProgress) {
    var log = function (m) {
      if (onProgress && m && m.status === 'recognizing text') onProgress({ phase: 'ocr', pct: m.progress || 0 });
    };
    /* ⛔ **ولا يُترَك وضعُ التقطيعِ لاجتهادِ المحرّك**: تركُه يجعله
       يُقطِّع الجدولَ أعمدةً فيخرج «٠ ذكر» و«تك» شذرًا لا أسماء. */
    if (T.createWorker) {
      return Promise.resolve(T.createWorker(ENGINE.lang, 1, { logger: log })).then(function (w) {
        return Promise.resolve(w.setParameters({ tessedit_pageseg_mode: psm }))
          .then(function () { return w.recognize(canvas); })
          .then(function (r) { try { w.terminate(); } catch (e) {} return r; },
                function (e) { try { w.terminate(); } catch (e2) {} throw e; });
      });
    }
    return T.recognize(canvas, ENGINE.lang, { logger: log, tessedit_pageseg_mode: psm });
  }

  function readImage(img, onProgress) {
    var pre;
    try { pre = strip(img); } catch (e) { return Promise.reject(new Error('تعذّرت تهيئةُ الصورة')); }
    if (onProgress) onProgress({ phase: 'prep', lines: pre.lines, cropped: pre.cropped, rows: (pre.rows || []).length });
    return loadEngine().then(function (T) {
      if (onProgress) onProgress({ phase: 'engine' });
      var rows = pre.rows || [];
      /* ▤ صفًّا صفًّا: أدقُّ وأسلمُ من قراءةِ اللوحِ دفعةً */
      if (rows.length >= 2) {
        var got = [];
        return rows.reduce(function (chain, r, idx) {
          return chain.then(function () {
            if (onProgress) onProgress({ phase: 'ocr', pct: idx / rows.length });
            return recognize(T, rowCanvas(pre.canvas, r[0], r[1]), '6', null).then(function (res) {
              var t = ((res && res.data && res.data.text) || '').split(/\r?\n/)
                .map(function (x) { return x.trim(); }).filter(Boolean).join(' ');
              if (t) got.push(t);
            }, function () { /* صفٌّ أخفقَ لا يُسقِط الكشف */ });
          });
        }, Promise.resolve()).then(function () {
          return { names: parse(got.join('\n')), text: got.join('\n'), lines: pre.lines,
                   rows: rows.length, cropped: pre.cropped, canvas: pre.canvas };
        });
      }
      var texts = [];
      return PSM.reduce(function (chain, psm) {
        return chain.then(function () {
          return recognize(T, pre.canvas, psm, onProgress).then(function (r) {
            texts.push((r && r.data && r.data.text) || '');
          }, function () { /* وضعٌ أخفقَ لا يُسقِط الآخر */ });
        });
      }, Promise.resolve()).then(function () {
        var names = mergeNames(texts.map(parse));
        return { names: names, text: texts.join('\n'), lines: pre.lines,
                 rows: 0, cropped: pre.cropped, canvas: pre.canvas };
      });
    });
  }

  return {
    ENGINE: ENGINE, THRESHOLDS: { TH: TH, LINE_H: LINE_H, LINE_V: LINE_V, PAD: PAD, MAXW: MAXW },
    loadEngine: loadEngine, strip: strip, parse: parse, cleanLine: cleanLine,
    cutTail: cutTail, noisy: noisy, readImage: readImage,
    longestRun: longestRun, rowsOf: rowsOf, rowCanvas: rowCanvas,
    ROWS: { RUN_H: RUN_H, RUN_V: RUN_V, RUN_GAP: RUN_GAP, ROW_JOIN: ROW_JOIN },
    nameColumn: nameColumn, mergeNames: mergeNames, nameKey: nameKey, PSM: PSM,
  };
})();
