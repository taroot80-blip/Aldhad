/* ============================================================
   بابُ درايف — قراءةُ متنِ ملفٍّ وكتابتُه، بهويّةِ حساب الخدمة
   ============================================================
   الرمزُ نفسُه الذي يستعمله `google-sheets.js` (WIF بلا مفتاح)، غير
   أنّ المدى ههنا `drive` لا `spreadsheets` — فالكتابةُ في ملفّات
   درايف لا في جداوله.

   ============================================================
   ولمَ تعديلُ ملفٍّ قائمٍ لا إنشاءُ ملفٍّ جديد؟
   ============================================================
   **حساباتُ الخدمة بلا حصّةِ تخزينٍ في درايف الشخصيّ**، فإنشاؤها ملفًّا
   يُردّ («Service Accounts do not have storage quota»). أمّا تعديلُ متنِ
   ملفٍّ **يملكه المالك** فيُحسَب على حصّته لا حصّتها — فيمرّ.

   فملفّاتُ الـ`.md` أُنشئت مرّةً بيدِ المالك (أداةُ درايف في المحادثة)،
   ومعرِّفاتُها في `sheets_bank/وثائق.json`، وهذا البابُ يكتب فيها.

   ============================================================
   العقد
   ============================================================
     hasToken()          أثَمَّ رمزُ وصولٍ في البيئة؟
     readMedia(id)       متنُ الملفِّ نصًّا (فارغٌ إن لم يكن له متن)
     writeMedia(id, txt, mime)  يكتب المتنَ فوق القديم — لا يُنشئ

   ولا يُلمَس اسمُ الملفِّ ولا مجلَّدُه ولا مالكُه: المتنُ وحدَه.
   ============================================================ */
'use strict';

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

function token() {
  return process.env.GOOGLE_ACCESS_TOKEN || process.env.GOOGLE_OAUTH_ACCESS_TOKEN || '';
}
function hasToken() { return !!token(); }

const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const RETRY = [1000, 2000, 4000, 8000, 16000];

/* يردُّ النصَّ خامًا (لا JSON): متنُ الملفّ أو رسالةُ الخطأ */
async function call(url, init) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, Object.assign({}, init, {
      headers: Object.assign({ Authorization: 'Bearer ' + token() },
                             (init && init.headers) || {})
    }));
    const text = await res.text();
    if (res.ok) return text;

    const soft = res.status === 429 || res.status === 500 ||
                 res.status === 503 || res.status === 504;
    if (soft && attempt < RETRY.length) {
      console.log('   ⏳ درايف ردَّ ' + res.status + ' — انتظارٌ ' +
                  (RETRY[attempt] / 1000) + 'ث ثمّ إعادة');
      await sleep(RETRY[attempt]);
      continue;
    }

    let why = text.slice(0, 400);
    try { const j = JSON.parse(text); if (j.error && j.error.message) why = j.error.message; } catch (e) {}
    const err = new Error('قوقل درايف (HTTP ' + res.status + '): ' + why);
    err.status = res.status;
    throw err;
  }
}

async function readMedia(id) {
  return call(API + '/' + encodeURIComponent(id) + '?alt=media');
}

async function writeMedia(id, text, mime) {
  await call(UPLOAD + '/' + encodeURIComponent(id) + '?uploadType=media', {
    method: 'PATCH',
    headers: { 'Content-Type': (mime || 'text/markdown') + '; charset=UTF-8' },
    body: Buffer.from(String(text), 'utf8')
  });
  return true;
}

module.exports = { hasToken: hasToken, readMedia: readMedia, writeMedia: writeMedia };
