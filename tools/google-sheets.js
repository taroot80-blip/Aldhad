/* ============================================================
   بابُ قوقل شيت — قراءةٌ وكتابةٌ بهويّةِ حسابِ الخدمة، بلا مفتاح
   ============================================================
   كان السيرُ ينزِّل الجدولَ من رابطٍ عامّ (`docs.google.com/…/export`)،
   فاقتضى ذلك أن تُفتَح الجداولُ لـ«أيِّ شخصٍ لديه الرابط». وذلك بابٌ
   لا داعيَ له: من وصلَه الرابطُ قرأ البنكَ كلَّه، ولو فُتح للتحرير
   لكتَب فيه.

   فصار الدخولُ بهويّة: **Workload Identity Federation**. يُصدِر
   GitHub في كلِّ تشغيلٍ رمزَ OIDC يشهد بالمستودَع، فيُبادَل عند قوقل
   برمزِ وصولٍ قصيرِ العمر ينتحل حسابَ الخدمة `frsan-sheets`. **ولا
   مفتاحَ يُخزَّن في مكان** — لا في المستودع ولا في الأسرار — فلا
   مفتاحَ يُسرَق. والجداولُ مشارَكةٌ مع حساب الخدمة وحدَه، ووصولُها
   العامُّ مغلَق.

   (ولمَ لا مفتاحُ JSON؟ لأنّ مؤسّسةَ المالك تمنع إنشاءَه بسياسةٍ
   `iam.disableServiceAccountKeyCreation` لا تُعطَّل من حسابه. وهذا
   المنعُ نعمةٌ لا نقمة: الطريقُ الذي اضطُرِرنا إليه أأمنُ منه.)

   ============================================================
   ولمَ واجهةُ Sheets لا تصديرُ Drive؟
   ============================================================
   `drive.files.export` محدودةٌ بعشرة ميغابايت، وجدولُ المحتوى العلميِّ
   يتجاوزها. فتُقرَأ القيمُ من `sheets.googleapis.com` تبويبًا تبويبًا
   ويُبنى ملفُّ العمل عندنا — ولا حدَّ يُصادَف، ولا نُحمِّل ما لا نحتاج
   (تنسيقاتٍ وأعمدةً وصيغًا).

   ============================================================
   العقد
   ============================================================
     hasToken()            أثَمَّ رمزُ وصولٍ في البيئة؟
     tabNames(id)          أسماءُ تبويبات الجدول بترتيبها
     readWorkbook(id)      ملفُّ عملٍ (XLSX) من قيم الجدول كلِّها
     writeCells(id, edits) كتابةُ خلايا بأعيانها — [{tab, row, col, value}]
     writeTab(id, tab, aoa) كتابةُ تبويبٍ كاملًا (يمسح ما زاد)
     addTab(id, title)     إنشاءُ تبويبٍ ناقصٍ بلا مساسٍ بما سواه

   والصفوفُ والأعمدةُ في `writeCells` **مفهرسةٌ من الصفر**، والصفُّ ٠
   هو صفُّ العناوين — كما تُرجعه `sheet_to_json({header:1})`.
   ============================================================ */
'use strict';

const XLSX = require('xlsx');

const API = 'https://sheets.googleapis.com/v4/spreadsheets';

function token() {
  return process.env.GOOGLE_ACCESS_TOKEN || process.env.GOOGLE_OAUTH_ACCESS_TOKEN || '';
}
function hasToken() { return !!token(); }

const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* ============================================================
   وحدُّ الكتابة ستّون طلبًا في الدقيقة
   ============================================================
   `Write requests per minute per user` — وحسابُ الخدمة مستخدِمٌ واحد.
   وحملُ الوثائق إلى جدولها ثلاثةُ طلباتٍ لكلِّ وثيقة (إنشاءُ التبويب
   ثمّ مسحُه ثمّ كتابتُه)، فثلاثٌ وعشرون وثيقةً في ثمانيَ عشرةَ ثانيةً
   جاوزت الحدَّ ورُدَّت بـ429 (تشغيل ٢٠٢٦-٠٩ الأوّل).

   فصار الردُّ ٤٢٩ — ومعه ٥٠٠ و٥٠٣ و٥٠٤، وهي عوارضُ لا أخطاءُ طلب —
   **يُنتظَر ويُعاد**: ثانيةٌ ثمّ ثنتان ثمّ أربعٌ ثمّ ثمانٍ ثمّ ستَّ عشرة.
   وما سواها يُرفَع كما هو من أوّل مرّة (٤٠٣ لا يُصلحه انتظار). */
const RETRY = [1000, 2000, 4000, 8000, 16000];

async function call(url, init) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, Object.assign({}, init, {
      headers: Object.assign({
        Authorization: 'Bearer ' + token(),
        'Content-Type': 'application/json'
      }, (init && init.headers) || {})
    }));
    const text = await res.text();
    if (res.ok) return text ? JSON.parse(text) : {};

    const soft = res.status === 429 || res.status === 500 ||
                 res.status === 503 || res.status === 504;
    if (soft && attempt < RETRY.length) {
      console.log('   ⏳ قوقل ردَّ ' + res.status + ' — انتظارٌ ' +
                  (RETRY[attempt] / 1000) + 'ث ثمّ إعادة');
      await sleep(RETRY[attempt]);
      continue;
    }

    let why = text.slice(0, 400);
    try { const j = JSON.parse(text); if (j.error && j.error.message) why = j.error.message; } catch (e) {}
    const err = new Error('قوقل شيت (HTTP ' + res.status + '): ' + why);
    err.status = res.status;
    throw err;
  }
}

/* أسماءُ التبويبات بترتيبها في الجدول */
async function tabNames(id) {
  const j = await call(API + '/' + id + '?fields=sheets.properties.title');
  return (j.sheets || []).map(function (s) { return s.properties.title; });
}

/* اسمُ التبويب في المدى يُقتبَس بعلامتَين مفردتَين، والمفردةُ تُضاعَف */
function rangeOf(tab) { return "'" + String(tab).replace(/'/g, "''") + "'"; }

/* قيمُ الجدول كلِّه: { tab: [[…], …] } — تُطلَب على دفعاتٍ لئلّا
   يتجاوز الردُّ حدَّه في الجداول الكبيرة */
async function readValues(id, tabs, opts) {
  const names = tabs || await tabNames(id);
  /* والقيمةُ الخام (`UNFORMATTED_VALUE`) تردُّ العددَ عددًا — وذلك مرادُ
     البنوك. وأمّا نصُّ الوثائق فيُطلَب مصوغًا (`FORMATTED_VALUE`) ليعود
     السطرُ كما يُرى في الخليّة حرفًا حرفًا. */
  const render = (opts && opts.render) || 'UNFORMATTED_VALUE';
  const out = {};
  for (let i = 0; i < names.length; i += 5) {
    const chunk = names.slice(i, i + 5);
    const qs = chunk.map(function (t) { return 'ranges=' + encodeURIComponent(rangeOf(t)); }).join('&');
    const j = await call(API + '/' + id + '/values:batchGet?' + qs +
                         '&majorDimension=ROWS&valueRenderOption=' + render);
    (j.valueRanges || []).forEach(function (vr, k) { out[chunk[k]] = vr.values || []; });
  }
  return { names: names, values: out };
}

/* ملفُّ عملٍ يُبنى من قيم الجدول — ليقرأه بقيّةُ الأدوات كما كان
   يقرأ ملفَّ التصدير، فلا تتغيّر سلسلةُ العمل بعده */
async function readWorkbook(id) {
  const { names, values } = await readValues(id);
  const wb = XLSX.utils.book_new();
  names.forEach(function (t) {
    const aoa = (values[t] || []).map(function (row) {
      return row.map(function (v) { return v === null || v === undefined ? '' : v; });
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), t.slice(0, 31));
  });
  return wb;
}

/* حرفُ العمود من فهرسه: 0→A، 26→AA */
function colLetter(n) {
  let s = '';
  for (n = n + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  }
  return s;
}
function cellRef(tab, row, col) { return rangeOf(tab) + '!' + colLetter(col) + (row + 1); }

/* كتابةُ خلايا بأعيانها — على دفعاتٍ لئلّا يتجاوز الطلبُ حدَّه */
async function writeCells(id, edits) {
  let done = 0;
  for (let i = 0; i < edits.length; i += 500) {
    const data = edits.slice(i, i + 500).map(function (e) {
      return { range: cellRef(e.tab, e.row, e.col), values: [[e.value]] };
    });
    await call(API + '/' + id + '/values:batchUpdate', {
      method: 'POST',
      body: JSON.stringify({ valueInputOption: 'RAW', data: data })
    });
    done += data.length;
  }
  return done;
}

/* ============================================================
   إنشاءُ تبويبٍ ناقص
   ============================================================
   كان الجدولُ إن نقصه تبويبٌ (كأن يُضاف علمٌ جديدٌ إلى السجلّات)
   يُوقِف السيرَ ويُطلَب من المالك استيرادُ الملفِّ كلِّه من جديد — وذلك
   يمحو تحريرَه في التبويبات الأخرى. فصار التبويبُ الناقصُ يُنشَأ
   ويُملأ في التشغيل نفسِه، ولا يُمَسُّ ما سواه. */
async function addTab(id, title, grid) {
  const props = { title: String(title).slice(0, 31) };
  /* والشبكةُ الافتراضيةُ ألفُ صفٍّ في ستٍّ وعشرين عمودًا، وواجهةُ القيم
     لا توسِّعها — بل تردُّ ما جاوزها. فمن علم مدى تبويبه قاله ههنا
     عند إنشائه (`{ rows, cols }`)، وإلّا فالافتراضيُّ كما هو. */
  if (grid && (grid.rows || grid.cols)) {
    props.gridProperties = {
      rowCount: Math.max(1, grid.rows || 1000),
      columnCount: Math.max(1, grid.cols || 26)
    };
  }
  await call(API + '/' + id + ':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ requests: [{ addSheet: { properties: props } }] })
  });
  return title;
}

/* ============================================================
   أيُّ التبويبات فارغ؟ (خمسُ خلايا من رأس كلٍّ في طلبٍ واحد)
   ============================================================
   تبويبٌ يُنشَأ ثمّ تُردُّ كتابتُه (٤٢٩ أو انقطاع) يبقى قائمًا فارغًا،
   فيُحسَب في المرّة التالية «مستقرًّا» وهو خواء — وقد وقع (تشغيل
   ٢٠٢٦-٠٩ الأوّل: «أصول · حجية الظواهر»). فيُسأل عن رأسه لا عن اسمه. */
async function emptyTabs(id, tabs) {
  const empty = [];
  for (let i = 0; i < tabs.length; i += 25) {
    const chunk = tabs.slice(i, i + 25);
    const qs = chunk.map(function (t) {
      return 'ranges=' + encodeURIComponent(rangeOf(t) + '!A1:A5');
    }).join('&');
    const j = await call(API + '/' + id + '/values:batchGet?' + qs + '&majorDimension=ROWS');
    (j.valueRanges || []).forEach(function (vr, k) {
      const rows = vr.values || [];
      const any = rows.some(function (r) {
        return (r || []).some(function (v) { return String(v == null ? '' : v).trim() !== ''; });
      });
      if (!any) empty.push(chunk[k]);
    });
  }
  return empty;
}

/* كتابةُ تبويبٍ كاملًا: يُمسَح ثمّ يُكتَب — للتبويبات التي تغيَّر
   عددُ صفوفها (زِيد سؤالٌ أو حُذف) */
/* ============================================================
   الشبكةُ تُوسَّع قبل الكتابة — لا تتوسّع وحدَها
   ============================================================
   ⚠️ **علّةٌ وقعت ٢٠٢٦-٠٩**: تبويبُ «التفسير — المباحث» شبكتُه ٦٠٠٠ صفٍّ،
   ونما المستودَعُ فوقها، فردَّ قوقلُ الكتابةَ كلَّها:

     Range ('التفسير — المباحث'!A6001) exceeds grid limits. Max rows: 6000

   وواجهةُ القيم **لا توسِّع الشبكةَ** بل تردُّ ما جاوزها. فتُوسَّع أوّلًا
   بـ`updateSheetProperties`، وتُترَك سعةٌ زائدةٌ (١٠٪) فلا يُعاد التوسيعُ
   في كلِّ صفٍّ يُزاد. */
async function ensureGrid(id, tab, rows, cols) {
  const j = await call(API + '/' + id + '?fields=sheets.properties(sheetId,title,gridProperties)');
  const hit = (j.sheets || []).find(function (s) {
    return s.properties && s.properties.title === tab;
  });
  if (!hit) return false;
  const g = hit.properties.gridProperties || {};
  const needR = Math.ceil(rows * 1.1) + 50, needC = Math.max(cols, 1);
  if ((g.rowCount || 0) >= rows && (g.columnCount || 0) >= needC) return false;

  await call(API + '/' + id + ':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ requests: [{ updateSheetProperties: {
      properties: { sheetId: hit.properties.sheetId, gridProperties: {
        rowCount: Math.max(g.rowCount || 0, needR),
        columnCount: Math.max(g.columnCount || 0, needC)
      } },
      fields: 'gridProperties.rowCount,gridProperties.columnCount'
    } }] })
  });
  console.log('   ↔️  وُسِّعت شبكةُ «' + tab + '» إلى ' + Math.max(g.rowCount || 0, needR) + ' صفًّا');
  return true;
}

async function writeTab(id, tab, aoa) {
  const rows0 = aoa.length;
  const cols0 = aoa.reduce(function (m, r) { return Math.max(m, (r || []).length); }, 1);
  await ensureGrid(id, tab, rows0, cols0);

  await call(API + '/' + id + '/values/' + encodeURIComponent(rangeOf(tab)) + ':clear', {
    method: 'POST', body: '{}'
  });
  const rows = aoa.map(function (r) {
    return r.map(function (v) { return v === null || v === undefined ? '' : v; });
  });
  for (let i = 0; i < rows.length; i += 2000) {
    const part = rows.slice(i, i + 2000);
    const range = rangeOf(tab) + '!A' + (i + 1);
    await call(API + '/' + id + '/values/' + encodeURIComponent(range) +
               '?valueInputOption=RAW', {
      method: 'PUT',
      body: JSON.stringify({ range: range, majorDimension: 'ROWS', values: part })
    });
  }
  return rows.length;
}

/* ============================================================
   حذفُ تبويبٍ — ولا يُحذَف إلّا خاوٍ
   ============================================================
   ⚠️ **الحذفُ لا يُستردّ.** فلا تُستعمَل إلّا على تبويبٍ ثبت أمران:
   أنّه **دخيلٌ** (لا نظيرَ له في `content/*.xlsx`) وأنّه **خاوٍ**
   (`emptyTabs`). وقد وقعت الحاجةُ إليها ٢٠٢٦-٠٩: تبويبٌ افتراضيٌّ
   اسمه «الورقة1» بقي في جدول «٤ — مباحث الألفاظ» فأسقط المزامنةَ
   عشرَ تشغيلاتٍ متتالية.

   وواجهةُ الحذف تطلب `sheetId` الرقميَّ لا الاسمَ، فيُلتمَس أوّلًا. */
async function deleteTab(id, title) {
  const j = await call(API + '/' + id + '?fields=sheets.properties(sheetId,title)');
  const hit = (j.sheets || []).find(function (s) {
    return s.properties && s.properties.title === title;
  });
  if (!hit) throw new Error('لا تبويبَ بهذا الاسم: ' + title);

  const empty = await emptyTabs(id, [title]);
  if (!empty.length) throw new Error('التبويبُ ليس خاويًا، فلا يُحذَف: ' + title);

  await call(API + '/' + id + ':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ requests: [{ deleteSheet: { sheetId: hit.properties.sheetId } }] })
  });
  return true;
}

module.exports = {
  hasToken: hasToken, tabNames: tabNames, readValues: readValues,
  readWorkbook: readWorkbook, writeCells: writeCells, writeTab: writeTab,
  addTab: addTab, emptyTabs: emptyTabs, deleteTab: deleteTab, colLetter: colLetter
};
