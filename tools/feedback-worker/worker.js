/* ============================================================
   وركر ملاحظات اللاعبين — يكتب مباشرة في content/feedback.csv على GitHub
   ============================================================
   يُنشَر على Cloudflare Workers (مجانًا). يستقبل POST من الموقع الحيّ
   فقط (CORS مقيَّد بـALLOWED_ORIGIN)، يتحقّق من الحقول، ثم يضيف صفًّا
   واحدًا في content/feedback.csv عبر GitHub Contents API باستخدام سرّ
   GITHUB_TOKEN (مفتاح وصول شخصي محدود النطاق — راجع README.md بجانب
   هذا الملف لخطوات الإنشاء والنشر كاملة).

   لا صلاحية لهذا الوركر على أي ملف آخر في المستودع — المسار (FEEDBACK_
   PATH) ثابت في الشيفرة، لا يُقرأ أبدًا من مدخلات الزائر، فلا يستطيع
   أي طالب توجيه الكتابة لملف آخر مهما كان محتوى طلبه.
   ============================================================ */

const GITHUB_OWNER = '7aidaraa';
const GITHUB_REPO = 'alsad';
const GITHUB_BRANCH = 'main';
const FEEDBACK_PATH = 'content/feedback.csv';
const CSV_HEADER = 'التاريخ,الصفحة,معرف السؤال,نص السؤال,الملاحظة\n';

// أصلُ دار الصاد وحدَه (٢٠٢٦-٠٩-٢٠: انفصلت دار الصادق إلى مستودَعِها
// ووركرِها الخاصّ). عدِّلها إن تبدّل رابطٌ أو أُضيف نطاقٌ خاصّ.
const ALLOWED_ORIGINS = ['https://alsad.onrender.com'];
const ALLOWED_ORIGIN = ALLOWED_ORIGINS[0];

const MAX_NOTE = 2000;
const MAX_QTEXT = 500;
const MAX_QID = 100;
const MAX_PAGE = 200;

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.indexOf(origin) !== -1 ? origin : ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function csvEscape(s) {
  s = String(s == null ? '' : s).replace(/[\r\n]+/g, ' ');
  // سدّ حقن معادلات CSV: خلية تبدأ بـ = + - @ تُنفَّذ معادلةً عند فتح
  // الملف في Excel — تُسبَق بفاصلة عليا فتُقرأ نصًّا خامًا لا معادلة.
  if (/^[=+\-@\t]/.test(s)) s = "'" + s;
  if (/[",]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function clamp(s, max) { return String(s == null ? '' : s).slice(0, max); }

async function ghRequest(env, method, extraHeaders, body) {
  return fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${FEEDBACK_PATH}?ref=${GITHUB_BRANCH}`, {
    method,
    headers: Object.assign({
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'User-Agent': 'frsan-feedback-worker',
      'Accept': 'application/vnd.github+json',
    }, extraHeaders || {}),
    body,
  });
}

async function appendRow(env, row, attempt) {
  attempt = attempt || 0;
  const getResp = await ghRequest(env, 'GET');
  let sha = undefined;
  let existing = CSV_HEADER;
  if (getResp.status === 200) {
    const data = await getResp.json();
    sha = data.sha;
    existing = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ''))));
  } else if (getResp.status !== 404) {
    throw new Error('تعذّرت قراءة الملف من GitHub: ' + getResp.status);
  }

  const updated = (existing.endsWith('\n') ? existing : existing + '\n') + row + '\n';
  const contentB64 = btoa(unescape(encodeURIComponent(updated)));

  const putBody = {
    message: 'ملاحظة جديدة من لاعب',
    content: contentB64,
    branch: GITHUB_BRANCH,
  };
  if (sha) putBody.sha = sha;

  const putResp = await ghRequest(env, 'PUT', { 'Content-Type': 'application/json' }, JSON.stringify(putBody));
  if (putResp.status === 409 && attempt < 2) {
    // تعارض كتابة متزامنة — أعد المحاولة بعد قراءة السطر الحالي مجددًا.
    return appendRow(env, row, attempt + 1);
  }
  if (!putResp.ok) throw new Error('تعذّر الكتابة إلى GitHub: ' + putResp.status);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ ok: false, error: 'method not allowed' }), { status: 405, headers: corsHeaders(origin) });
    }
    if (ALLOWED_ORIGINS.indexOf(origin) === -1) {
      return new Response(JSON.stringify({ ok: false, error: 'origin not allowed' }), { status: 403, headers: corsHeaders(origin) });
    }

    let payload;
    try { payload = await request.json(); } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid json' }), { status: 400, headers: corsHeaders(origin) });
    }

    const note = clamp(payload.note, MAX_NOTE).trim();
    if (!note) {
      return new Response(JSON.stringify({ ok: false, error: 'empty note' }), { status: 400, headers: corsHeaders(origin) });
    }

    const row = [
      new Date().toISOString(),
      clamp(payload.page, MAX_PAGE),
      clamp(payload.questionId, MAX_QID),
      clamp(payload.questionText, MAX_QTEXT),
      note,
    ].map(csvEscape).join(',');

    try {
      await appendRow(env, row);
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders(origin) });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { status: 500, headers: corsHeaders(origin) });
    }
  },
};
