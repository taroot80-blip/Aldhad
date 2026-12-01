#!/usr/bin/env node
/* ============================================================
   اختبارُ وركر المنصّة المدرسيّة بلا Cloudflare
   (شغّله: node alsad/worker/test-worker.js)
   ============================================================
   مخزنُ KV مزيَّفٌ في الذاكرة، والطلباتُ كائناتُ Request حقيقيّة.
   يمرّ بالرحلة كاملةً: تسجيلُ معلّمٍ برمزٍ وطالبٍ بصفٍّ ← دخولٌ ← فصلٌ
   ← انضمامٌ ← جولاتٌ ← قراءةُ المعلّم ← استعادةُ كلمةٍ ← المالك.
   ويحرس الحدود: لا معلّمَ بلا رمز، لا قراءةَ لفصل غيرك، لا جولةَ بلا
   جلسة، ولا تسرُّبَ للمِلح والتجزئة، وعشرُ محاولاتٍ ثمّ حجب.
   ============================================================ */
import worker from './worker.js';

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }

/* KV مزيَّف: get/put/delete/list بالبادئة */
function fakeKV() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, String(v)); },
    async delete(k) { m.delete(k); },
    async list({ prefix, limit }) {
      const keys = [...m.keys()].filter(k => k.startsWith(prefix || '')).sort().slice(0, limit || 1000).map(name => ({ name }));
      return { keys, list_complete: true };
    },
  };
}

const ORIGIN = 'https://aldhad.almaateeq.com';
function makeCall(env) {
  return async function call(method, path, body, tok) {
    const h = { 'Origin': ORIGIN };
    if (body) h['Content-Type'] = 'application/json';
    if (tok) h['Authorization'] = 'Bearer ' + tok;
    const req = new Request('https://w.example' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const res = await worker.fetch(req, env);
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { status: res.status, data, headers: res.headers };
  };
}

async function main() {
  const kv = fakeKV();
  const env = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
  const call = makeCall(env);

  /* ١) الصحّةُ وCORS */
  let r = await call('GET', '/health');
  ok(r.status === 200 && r.data.تم === true && r.data.معلّمون === true && r.data.رمز === true, '/health');
  ok(r.headers.get('Access-Control-Allow-Origin') === ORIGIN, 'CORS للأصل المسموح');
  ok(/Authorization/.test(r.headers.get('Access-Control-Allow-Headers') || ''), 'CORS يسمح برأس Authorization');
  r = await worker.fetch(new Request('https://w.example/health', { headers: { Origin: 'https://evil.example' } }), env);
  ok(r.headers.get('Access-Control-Allow-Origin') !== 'https://evil.example', 'أصلٌ غريبٌ لا يُعكَس في CORS');
  r = await worker.fetch(new Request('https://w.example/health', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env);
  ok(r.status === 204, 'OPTIONS يُجاب بـ204');
  r = await worker.fetch(new Request('https://w.example/health'), {});
  ok(r.status === 500, 'بلا مخزنٍ مربوط ← 500');

  /* ٢) التسجيل */
  r = await call('POST', '/auth/register', { email: 'bad', password: '123456', name: 'x', role: 'student', grade: 10 });
  ok(r.status === 400, 'بريدٌ غيرُ سليم يُرفَض');
  r = await call('POST', '/auth/register', { email: 'a@b.co', password: '123', name: 'x', role: 'student', grade: 10 });
  ok(r.status === 400, 'كلمةٌ قصيرةٌ تُرفَض');
  r = await call('POST', '/auth/register', { email: 'a@b.co', password: '123456', name: 'x', role: 'student' });
  ok(r.status === 400, 'طالبٌ بلا صفٍّ يُرفَض');
  r = await call('POST', '/auth/register', { email: 'T@School.kw', password: 'teachpass', name: 'الأستاذ', role: 'teacher', teacherCode: 'wrong' });
  ok(r.status === 403, 'معلّمٌ برمزٍ خاطئٍ يُرفَض');
  r = await call('POST', '/auth/register', { email: 'T@School.kw', password: 'teachpass', name: 'الأستاذ', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
  ok(r.status === 200 && r.data.token && r.data.user.role === 'teacher', 'تسجيلُ معلّمٍ بالرمز');
  ok(r.data.user.email === 't@school.kw', 'البريدُ يُصغَّر');
  ok(!('hash' in r.data.user) && !('salt' in r.data.user), 'لا مِلحَ ولا تجزئةَ في الردّ');
  ok(r.data.user.owner === true, 'المالكُ يُعرَف بـOWNER_EMAIL');
  const tTok = r.data.token;

  /* ٢-ب) المعلّمُ بلا رمزٍ: طلبٌ معلَّقٌ يوافق عليه المالك */
  r = await call('POST', '/auth/register', { email: 'wait@school.kw', password: 'waitpass', name: 'المنتظِر', role: 'teacher' });
  ok(r.status === 202 && r.data.pending === true && !r.data.token, 'معلّمٌ بلا رمزٍ ← طلبٌ معلَّقٌ بلا جلسة');
  r = await call('POST', '/auth/login', { email: 'wait@school.kw', password: 'waitpass' });
  ok(r.status === 403 && r.data.pending === true, 'المعلَّقُ لا يدخل حتى يُوافَق');
  r = await call('POST', '/auth/register', { email: 'wait@school.kw', password: 'x2x2x2', name: 'كرّر', role: 'teacher' });
  ok(r.status === 409, 'الطلبُ المكرَّر يُرفَض');
  r = await call('GET', '/owner/requests', null, tTok);
  ok(r.status === 200 && r.data.requests.length === 1 && r.data.requests[0].email === 'wait@school.kw', 'المالكُ يرى الطلبَ المعلَّق');
  r = await call('GET', '/owner/requests');
  ok(r.status === 401, 'بلا جلسةٍ لا بابَ للمالك');
  r = await call('POST', '/owner/approve', { email: 'wait@school.kw' }, tTok);
  ok(r.status === 200 && r.data.user.role === 'teacher', 'المالكُ يوافق');
  r = await call('POST', '/auth/login', { email: 'wait@school.kw', password: 'waitpass' });
  ok(r.status === 200 && r.data.token, 'المعلّمُ يدخل بعد الموافقة');
  const waitTok = r.data.token;
  r = await call('GET', '/owner/requests', null, waitTok);
  ok(r.status === 403, 'معلّمٌ عاديٌّ لا يرى الطلبات');
  r = await call('GET', '/owner/requests', null, tTok);
  ok(r.status === 200 && r.data.requests.length === 0, 'الطلبُ يُمحى بعد الموافقة');
  /* والردُّ يمحو الحسابَ فيسجّل صاحبُه من جديد */
  r = await call('POST', '/auth/register', { email: 'no@school.kw', password: 'nopass1', name: 'مردود', role: 'teacher' });
  ok(r.status === 202, 'طلبٌ ثانٍ');
  r = await call('POST', '/owner/reject', { email: 'no@school.kw' }, tTok);
  ok(r.status === 200, 'المالكُ يردّ');
  r = await call('POST', '/auth/login', { email: 'no@school.kw', password: 'nopass1' });
  ok(r.status === 401, 'المردودُ لا حسابَ له');
  r = await call('POST', '/owner/approve', { email: 'ghost@school.kw' }, tTok);
  ok(r.status === 404, 'لا طلبَ بهذا البريد');
  r = await call('POST', '/auth/register', { email: 't@school.kw', password: 'zzzzzz', name: 'آخر', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
  ok(r.status === 409, 'البريدُ المكرَّر يُرفَض');
  r = await call('POST', '/auth/register', { email: 's1@x.kw', password: 'stud-1', name: 'سالم', role: 'student', grade: 10 });
  ok(r.status === 200 && r.data.user.role === 'student' && r.data.user.grade === 10, 'تسجيلُ طالبٍ');
  const s1 = r.data.token;
  r = await call('POST', '/auth/register', { email: 's2@x.kw', password: 'stud-2', name: 'فهد', role: 'student', grade: 10 });
  const s2 = r.data.token;
  /* كلمةُ المرور مُجزَّأةٌ في المخزن لا نصًّا */
  const stored = JSON.parse(kv.m.get('u:s1@x.kw'));
  ok(stored.hash && stored.salt && stored.iter === 100000 && !/stud-1/.test(kv.m.get('u:s1@x.kw')), 'كلمةُ المرور لا تُخزَّن نصًّا (PBKDF2)');

  /* ٣) الدخول */
  r = await call('POST', '/auth/login', { email: 'S1@X.KW', password: 'wrong' });
  ok(r.status === 401, 'كلمةٌ خاطئةٌ ← 401');
  r = await call('POST', '/auth/login', { email: 'S1@X.KW', password: 'stud-1' });
  ok(r.status === 200 && r.data.token && r.data.user.name === 'سالم', 'دخولٌ صحيحٌ (والبريدُ بأيّ حالةِ أحرف)');
  const s1b = r.data.token;
  r = await call('GET', '/auth/me', null, s1b);
  ok(r.status === 200 && r.data.user.email === 's1@x.kw', '/auth/me بالجلسة');
  r = await call('GET', '/auth/me', null, 'f'.repeat(64));
  ok(r.status === 401, 'جلسةٌ مزوّرةٌ ← 401');
  r = await call('GET', '/auth/me');
  ok(r.status === 401, 'بلا جلسةٍ ← 401');
  /* الحجبُ بعد عشر محاولات */
  for (let i = 0; i < 10; i++) await call('POST', '/auth/login', { email: 'x9@x.kw', password: 'nope' });
  r = await call('POST', '/auth/login', { email: 'x9@x.kw', password: 'nope' });
  ok(r.status === 429, 'عشرُ محاولاتٍ ثمّ حجب');
  r = await call('POST', '/auth/logout', null, s1b);
  ok(r.status === 200, 'الخروج');
  r = await call('GET', '/auth/me', null, s1b);
  ok(r.status === 401, 'الجلسةُ تُمحى بالخروج');

  /* ٤) الفصول */
  r = await call('POST', '/class', { label: 'العاشر/٣', grade: 10 }, s1);
  ok(r.status === 403, 'الطالبُ لا يفتح فصلًا');
  r = await call('POST', '/class', { label: '' }, tTok);
  ok(r.status === 400, 'فصلٌ بلا اسمٍ يُرفَض');
  r = await call('POST', '/class', { label: 'العاشر/٣', grade: 10 }, tTok);
  ok(r.status === 200 && /^[A-Z2-9]{6}$/.test(r.data.code), 'المعلّمُ يفتح فصلًا برمزٍ من ستّة');
  const C = r.data.code;
  ok(!/[01OIL]/.test(C), 'الرمزُ بلا محارفَ ملتبسة');
  r = await call('GET', '/auth/me', null, tTok);
  ok(r.data.user.classes.length === 1 && r.data.user.classes[0].code === C && r.data.user.classes[0].label === 'العاشر/٣', 'فصلُ المعلّم يظهر في /auth/me');
  r = await call('POST', '/class/' + C + '/join', null, tTok);
  ok(r.status === 403, 'المعلّمُ لا ينضمّ طالبًا');
  r = await call('POST', '/class/ZZZZZZ/join', null, s1);
  ok(r.status === 404, 'رمزٌ لا فصلَ له ← 404');
  r = await call('POST', '/class/' + C.toLowerCase() + '/join', null, s1);
  ok(r.status === 200 && r.data.label === 'العاشر/٣' && r.data.teacher === 'الأستاذ', 'الطالبُ ينضمّ (والرمزُ بأيّ حالةِ أحرف)');
  r = await call('POST', '/class/' + C + '/join', null, s1);
  ok(r.status === 200, 'الانضمامُ مرّتين لا يضرّ');
  await call('POST', '/class/' + C + '/join', null, s2);
  r = await call('GET', '/auth/me', null, s1);
  ok(r.data.user.classes.length === 1 && r.data.user.classes[0].code === C, 'صفُّ الطالب يظهر في /auth/me');

  /* ٥) الجولات */
  r = await call('POST', '/round', { code: C, title: 'مبارزة', grade: 'العاشر', answered: 6, total: 6, correct: 4, missed: [{ field: 'كان وأخواتها', q: 'س١' }, { field: 'الحال', q: 'س٢' }] });
  ok(r.status === 401, 'جولةٌ بلا جلسةٍ تُرفَض');
  r = await call('POST', '/round', { code: C, title: 'مبارزة', grade: 'العاشر', answered: 6, total: 6, correct: 4, missed: [{ field: 'كان وأخواتها', q: 'س١' }, { field: 'الحال', q: 'س٢' }] }, s1);
  ok(r.status === 200 && r.data.صفّ === true, 'جولةُ الطالب تصل صفَّه');
  r = await call('POST', '/round', { title: 'بلا صفّ', grade: 'العاشر', answered: 3, total: 6, correct: 9 }, s1);
  ok(r.status === 200 && r.data.صفّ === false, 'جولةٌ بلا رمزٍ تُحفَظ للطالب وحدَه');
  r = await call('POST', '/round', { code: C, title: 'مبارزة', answered: 6, total: 6, correct: 6 }, s2);
  ok(r.status === 200, 'جولةُ الطالب الثاني');
  r = await call('POST', '/round', { code: 'ZZZZZZ', title: 'x', answered: 1, total: 1, correct: 1 }, s2);
  ok(r.status === 200 && r.data.صفّ === false, 'رمزُ فصلٍ لستُ فيه لا يُسجَّل عليه');
  const writesPerRound = [...kv.m.keys()].filter(k => k.startsWith('r:' + C + ':')).length;
  ok(writesPerRound === 2, 'سجلُّ الفصل فيه جولتان لا غير (' + writesPerRound + ')');
  r = await call('GET', '/me/rounds', null, s1);
  ok(r.status === 200 && r.data.rounds.length === 2 && r.data.rounds[0].title === 'بلا صفّ', 'نتائجي: الأحدثُ أوّلًا');
  ok(r.data.rounds[0].correct <= r.data.rounds[0].answered, 'أصاب لا يجاوز أجاب');

  /* ٦) قراءةُ المعلّم */
  r = await call('GET', '/class/' + C, null, s1);
  ok(r.status === 403, 'الطالبُ لا يقرأ سجلَّ الفصل');
  r = await call('POST', '/auth/register', { email: 't2@school.kw', password: 'teach-2', name: 'معلّمٌ آخر', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
  const t2 = r.data.token;
  r = await call('GET', '/class/' + C, null, t2);
  ok(r.status === 403, 'معلّمٌ آخرُ لا يقرأ فصلَ غيره');
  r = await call('GET', '/class/' + C, null, tTok);
  ok(r.status === 200 && r.data.members.length === 2 && r.data.rounds.length === 2, 'المعلّمُ يقرأ أعضاءَ فصله وجولاتِهم');
  ok(r.data.rounds.every(x => x.email && x.name) && r.data.rounds[0].name === 'فهد', 'الجولاتُ منسوبةٌ للحساب، الأحدثُ أوّلًا');
  ok(r.data.rounds[1].missed.length === 2 && r.data.rounds[1].missed[0].field === 'كان وأخواتها', 'مواطنُ التعثّر تصل المعلّم');
  ok(!JSON.stringify(r.data).includes('"hash"'), 'لا تجزئةَ في سجلّ الفصل');

  /* ٧) استعادةُ كلمة المرور عبر المعلّم */
  r = await call('POST', '/class/' + C + '/reset', { email: 'nobody@x.kw' }, tTok);
  ok(r.status === 404, 'لا يُعاد ضبطُ من ليس في الفصل');
  r = await call('POST', '/class/' + C + '/reset', { email: 's1@x.kw' }, t2);
  ok(r.status === 403, 'معلّمٌ آخرُ لا يعيد ضبطَ طلّاب غيره');
  r = await call('POST', '/class/' + C + '/reset', { email: 'S1@x.kw' }, tTok);
  ok(r.status === 200 && /^[A-Z2-9]{8}$/.test(r.data.مؤقّتة), 'المعلّمُ يعطي كلمةً مؤقّتة');
  const temp = r.data.مؤقّتة;
  r = await call('POST', '/auth/login', { email: 's1@x.kw', password: 'stud-1' });
  ok(r.status === 401, 'الكلمةُ القديمةُ لم تعد تعمل');
  r = await call('POST', '/auth/login', { email: 's1@x.kw', password: temp });
  ok(r.status === 200 && r.data.مؤقّتة === true, 'الدخولُ بالمؤقّتة موسومٌ لتغييرها');
  const s1c = r.data.token;
  r = await call('POST', '/auth/password', { old: 'x', new: 'new-pass-1' }, s1c);
  ok(r.status === 401, 'تغييرٌ بكلمةٍ حاليّةٍ خاطئة يُرفَض');
  r = await call('POST', '/auth/password', { old: temp, new: 'new-pass-1' }, s1c);
  ok(r.status === 200, 'تغييرُ كلمة المرور');
  r = await call('GET', '/auth/me', null, s1c);
  ok(r.data.مؤقّتة === false, 'الوسمُ يزول بعد التغيير');

  /* ٨) الملفُّ والمغادرة */
  r = await call('POST', '/auth/profile', { name: 'سالم الجديد', grade: 11 }, s1c);
  ok(r.status === 200 && r.data.user.name === 'سالم الجديد' && r.data.user.grade === 11, 'تحديثُ الاسم والصفّ');
  r = await call('POST', '/auth/profile', { grade: 5 }, tTok);
  ok(r.data.user.grade === 0, 'المعلّمُ بلا صفّ');
  r = await call('POST', '/class/' + C + '/leave', null, s2);
  ok(r.status === 200, 'الخروجُ من الصفّ');
  r = await call('GET', '/class/' + C, null, tTok);
  ok(r.data.members.length === 1, 'العضوُ يُحذَف من الفصل بخروجه');

  /* ٩) المالك */
  r = await call('GET', '/admin/users?key=wrong');
  ok(r.status === 403, 'مفتاحُ مالكٍ خاطئ');
  r = await call('GET', '/admin/users?key=owner-secret');
  ok(r.status === 200 && r.data.users.length === 5 && r.data.users.every(u => !u.hash), 'المالكُ يرى الحساباتِ بلا أسرار');
  r = await call('POST', '/admin/reset', { key: 'owner-secret', email: 't@school.kw' });
  ok(r.status === 200 && r.data.مؤقّتة, 'المالكُ يعيد ضبطَ معلّم');
  r = await call('POST', '/admin/role', { key: 'owner-secret', email: 's2@x.kw', role: 'teacher' });
  ok(r.status === 200 && r.data.user.role === 'teacher', 'المالكُ يبدّل الدور');
  const envNoAdmin = { FRSAN_MADRASA: kv, TEACHER_CODE: 'x' };
  r = await makeCall(envNoAdmin)('GET', '/admin/users?key=');
  ok(r.status === 403, 'بلا ADMIN_KEY لا بابَ للمالك');

  /* ٩-ب) سجلُّ المعلّم على حسابه: لقطةٌ واحدةٌ والأحدثُ يغلب */
  r = await call('GET', '/me/store', null, tTok);
  ok(r.status === 200 && r.data.store === null, 'سجلٌّ فارغٌ قبل أوّل رفع');
  r = await call('PUT', '/me/store', { store: { v: 2, classes: {} }, at: '2026-09-10T10:00:00.000Z' }, s1c);
  ok(r.status === 403, 'الطالبُ لا يرفع سجلَّ تحضير');
  r = await call('PUT', '/me/store', { store: 'x', at: '2026-09-10T10:00:00.000Z' }, tTok);
  ok(r.status === 400, 'لقطةٌ بلا store صحيحٍ تُرفَض');
  r = await call('PUT', '/me/store', { store: { v: 2, classes: { a: 1 } }, at: '2026-09-10T10:00:00.000Z' }, tTok);
  ok(r.status === 200 && r.data.تم === true && r.data.saved, 'المعلّمُ يرفع لقطةَ سجلّه');
  r = await call('GET', '/me/store', null, tTok);
  ok(r.status === 200 && r.data.store && r.data.store.classes.a === 1 && r.data.at === '2026-09-10T10:00:00.000Z', 'ويستردّها من جهازٍ آخر');
  r = await call('PUT', '/me/store', { store: { v: 2, classes: { old: 1 } }, at: '2026-09-10T09:00:00.000Z' }, tTok);
  ok(r.status === 409 && r.data.store && r.data.store.classes.a === 1 && r.data.at === '2026-09-10T10:00:00.000Z', 'لقطةٌ أقدمُ تُردُّ 409 ومعها الأحدث — لا يُمحى الجديدُ بالقديم');
  r = await call('PUT', '/me/store', { store: { v: 2, classes: { b: 2 } }, at: '2026-09-10T11:00:00.000Z' }, tTok);
  ok(r.status === 200, 'لقطةٌ أحدثُ تُقبَل');
  r = await call('GET', '/me/store', null, tTok);
  ok(r.data.store.classes.b === 2 && !r.data.store.classes.a, 'اللقطةُ تحلُّ محلَّ سابقتها كاملةً');
  /* ⏱️ وقتٌ في المستقبلِ (أبعدُ من عشرِ دقائق) يُردُّ إلى ساعةِ الخادم */
  {
    const kept = kv.m.get('d:t@school.kw');            // يُعاد بعدُ فلا يمسّ ما يليه
    const before = Date.now();
    r = await call('PUT', '/me/store', { store: { v: 2, classes: { f: 1 } }, at: '2099-01-01T00:00:00.000Z' }, tTok);
    ok(r.status === 200 && Date.parse(r.data.at) >= before && Date.parse(r.data.at) <= Date.now(), '⏱️ وقتُ لقطةٍ بعيدٌ في المستقبلِ يُردُّ إلى «الآن»');
    const soon = new Date(Date.now() + 60000).toISOString();
    r = await call('PUT', '/me/store', { store: { v: 2, classes: { g: 1 } }, at: soon }, tTok);
    ok(r.status === 200 && r.data.at === soon, '⏱️ والفرقُ اليسيرُ (دقيقة) يبقى كما هو');
    r = await call('PUT', '/me/store', { store: { v: 2, classes: { h: 1 } }, at: new Date(Date.now() + 120000).toISOString() }, tTok);
    ok(r.status === 200, '⏱️ فلا تَحبِسُ لقطةٌ «مستقبليّةٌ» الحفظَ الصادقَ بعدها');
    kv.m.set('d:t@school.kw', kept);
  }
  r = await call('GET', '/me/store', null, t2);
  ok(r.status === 200 && r.data.store === null, 'معلّمٌ آخرُ لا يرى سجلَّ غيره');
  {
    const big = new Request('https://w.example/me/store', { method: 'PUT', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', Authorization: 'Bearer ' + tTok }, body: '{"store":{"x":"' + 'a'.repeat(4 * 1024 * 1024 + 10) + '"},"at":"2026-09-10T12:00:00.000Z"}' });
    const res = await worker.fetch(big, env);
    ok(res.status === 413, 'لقطةٌ فوق ٤ م.ب تُرفَض');
  }
  r = await call('GET', '/me/store');
  ok(r.status === 401, 'السجلُّ بلا جلسةٍ محجوب');
  ok(/PUT/.test((await call('GET', '/health')).headers.get('Access-Control-Allow-Methods') || ''), 'CORS يسمح بـPUT');

  /* ٨-ب) مدرسةُ المعلّمِ ومنطقتُه: تُطلَبانِ مرّةً وتُعدَّلانِ من إعداداتِه */
  {
    let x = await call('POST', '/auth/register', { email: 'sc@school.kw', password: 'sc-pass', name: 'أبو محمّد', role: 'teacher', teacherCode: 'MU3ALLIM-2026', school: 'ثانويةُ الفروسيّة', area: 'منطقةُ الأحمديّ التعليميّة' });
    ok(x.status === 200 && x.data.user.school === 'ثانويةُ الفروسيّة' && x.data.user.area === 'منطقةُ الأحمديّ التعليميّة', 'المعلّمُ يسجّل بمدرستِه ومنطقتِه');
    const sc = x.data.token;
    x = await call('POST', '/auth/login', { email: 'sc@school.kw', password: 'sc-pass' });
    ok(x.data.user.school === 'ثانويةُ الفروسيّة', 'وتعودانِ إليه في كلِّ دخولٍ — فلا يكتبهما في كلِّ ورقة');
    x = await call('POST', '/auth/profile', { name: 'أبو محمّدٍ الهزيم', school: 'ثانويةُ الرازي', area: 'منطقةُ حولّي التعليميّة' }, sc);
    ok(x.status === 200 && x.data.user.school === 'ثانويةُ الرازي' && x.data.user.name === 'أبو محمّدٍ الهزيم', 'ويبدّلهما من إعداداتِ حسابِه (نُقِل)');
    x = await call('GET', '/auth/me', null, sc);
    ok(x.data.user.area === 'منطقةُ حولّي التعليميّة', 'ويثبت التبديل');
    x = await call('POST', '/auth/profile', { school: '' }, sc);
    ok(x.status === 200 && !x.data.user.school && x.data.user.area, 'والفراغُ يمحو حقلَه وحدَه — تبديلٌ مقصودٌ لا سهو');
    x = await call('POST', '/auth/profile', { name: 'ثابت' }, sc);
    ok(x.data.user.area === 'منطقةُ حولّي التعليميّة', 'وما لم يُرسَلْ لا يُمَسّ');
    /* الطالبُ لا مدرسةَ له ولا منطقة */
    x = await call('POST', '/auth/register', { email: 'st9@x.kw', password: 'st-pass', name: 'طالب', role: 'student', grade: 10, school: 'س', area: 'ص' });
    ok(x.status === 200 && !x.data.user.school && !x.data.user.area, 'الطالبُ لا تُحفَظ له مدرسةٌ ولا منطقة');
    x = await call('POST', '/auth/profile', { school: 'س' }, x.data.token);
    ok(x.status === 200 && !x.data.user.school, 'ولا يزرعُهما بالملفّ الشخصيّ');
  }

  /* ٩-ب-٢) المالكُ يرى سجلَّ معلّميه — قراءةً لا كتابة */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    let x = await oc('GET', '/owner/teachers', null, tTok);
    ok(x.status === 200 && x.data.teachers.length >= 2 && x.data.teachers.every(t => !t.hash && !t.salt), 'المالكُ يرى معلّميه بلا أسرار');
    const me = x.data.teachers.filter(t => t.email === 't@school.kw')[0];
    ok(me && me.storeAt === '2026-09-10T11:00:00.000Z', 'ومعهم آخرُ حفظٍ في سجلّ كلٍّ — مقياسُ نشاطه');
    ok(!x.data.teachers.some(t => t.email === 's1@x.kw'), 'الطلّابُ ليسوا في قائمة المعلّمين');
    x = await oc('GET', '/owner/teachers', null, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يرى القائمة');
    x = await oc('GET', '/owner/store?email=t@school.kw', null, tTok);
    ok(x.status === 200 && x.data.store && x.data.store.classes.b === 2, 'المالكُ يقرأ سجلَّ معلّمٍ بعينه');
    ok(!('hash' in x.data.user) && !('salt' in x.data.user), 'ولا يرى مِلحَه ولا تجزئتَه');
    x = await oc('GET', '/owner/store?email=t2@school.kw', null, tTok);
    ok(x.status === 200 && x.data.store === null, 'معلّمٌ بلا سجلٍّ يُردُّ فارغًا لا خطأً');
    x = await oc('GET', '/owner/store?email=nobody@x.kw', null, tTok);
    ok(x.status === 404, 'بريدٌ لا حسابَ له ← 404');
    x = await oc('GET', '/owner/store?email=' + encodeURIComponent('bad'), null, tTok);
    ok(x.status === 400, 'بريدٌ غيرُ سليمٍ يُرفَض');
    x = await oc('GET', '/owner/store?email=t@school.kw', null, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يقرأ سجلَّ أحد');
    /* ⛔ ولا بابَ كتابةٍ للمالكِ في سجلّ غيرِه — قراءةٌ فقط */
    x = await oc('POST', '/owner/store', { email: 't@school.kw', store: {} }, tTok);
    ok(x.status === 404, 'لا بابَ يكتب به المالكُ في سجلّ معلّم');
    x = await oc('GET', '/me/store', null, tTok);
    ok(x.data.store.classes.b === 2 && x.data.at === '2026-09-10T11:00:00.000Z', 'وسجلُّ المعلّمِ لم يتبدّل بقراءةِ المالكِ إيّاه');
  }

  /* ٩-ب-٣) تحكُّمُ المالكِ في حسابات معلّميه: إيقافٌ وكلمةٌ مؤقّتةٌ وحذف */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    /* معلّمٌ للتجربةِ لا يُمَسُّ غيرُه */
    let x = await oc('POST', '/auth/register', { email: 'vic@school.kw', password: 'vic-pass', name: 'معلّمُ التجربة', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
    const vic = x.data.token;
    ok(x.status === 200 && vic, 'معلّمٌ ثالثٌ للتجربة');
    await oc('PUT', '/me/store', { store: { v: 2, classes: { z: 1 } }, at: '2026-09-10T08:00:00.000Z' }, vic);
    x = await oc('GET', '/owner/teachers', null, tTok);
    const row = x.data.teachers.filter(t => t.email === 'vic@school.kw')[0];
    ok(row && row.lastLogin === '', 'مَن لم يدخلْ بعدُ لا تاريخَ دخولٍ له (التسجيلُ ليس دخولًا)');
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: 'vic-pass' });
    ok(x.status === 200, 'دخولُ معلّمِ التجربة');
    x = await oc('GET', '/owner/teachers', null, tTok);
    ok(x.data.teachers.filter(t => t.email === 'vic@school.kw')[0].lastLogin, 'وآخرُ دخولٍ يُقيَّد فيراه المالك');
    /* الإيقاف */
    x = await oc('POST', '/owner/teacher-disable', { email: 'vic@school.kw' }, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يوقف أحدًا');
    x = await oc('POST', '/owner/teacher-disable', { email: 'vic@school.kw' }, tTok);
    ok(x.status === 200 && x.data.disabled === true, 'المالكُ يوقف معلّمًا');
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: 'vic-pass' });
    ok(x.status === 403 && x.data.disabled === true, 'الموقوفُ لا يدخل ولو بكلمتِه الصحيحة');
    x = await oc('GET', '/auth/me', null, vic);
    ok(x.status === 401, 'وجلستُه القائمةُ تسقط — لا يبقى داخلًا بجلسةٍ قديمة');
    x = await oc('GET', '/owner/store?email=vic@school.kw', null, tTok);
    ok(x.status === 200 && x.data.store && x.data.store.classes.z === 1, 'وسجلُّه باقٍ كما هو — إيقافٌ لا حذف');
    x = await oc('POST', '/owner/teacher-disable', { email: 'vic@school.kw', disabled: false }, tTok);
    ok(x.status === 200 && x.data.disabled === false, 'ويُفَكُّ الإيقاف');
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: 'vic-pass' });
    ok(x.status === 200, 'فيعود يدخل كأن لم يكن');
    /* الكلمةُ المؤقّتة */
    x = await oc('POST', '/owner/teacher-reset', { email: 'vic@school.kw' }, tTok);
    ok(x.status === 200 && /^[A-Z2-9]{8}$/.test(x.data.مؤقّتة), 'المالكُ يعطي كلمةً مؤقّتة');
    const vtemp = x.data.مؤقّتة;
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: 'vic-pass' });
    ok(x.status === 401, 'والقديمةُ تسقط');
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: vtemp });
    ok(x.status === 200 && x.data.مؤقّتة === true, 'ويدخل بالمؤقّتةِ موسومًا ليبدّلها');
    /* ⛔ ولا يفعل المالكُ هذا بنفسِه */
    for (const act of ['disable', 'reset', 'delete']) {
      x = await oc('POST', '/owner/teacher-' + act, { email: 't@school.kw' }, tTok);
      ok(x.status === 400, 'المالكُ لا يُوقِع «' + act + '» بحسابِه — فلا يُغلَق بابُ الإدارة');
    }
    x = await oc('POST', '/owner/teacher-delete', { email: 'nobody@x.kw' }, tTok);
    ok(x.status === 404, 'حذفُ بريدٍ لا حسابَ له ← 404');
    /* الحذف: الحسابُ وسجلُّه معًا */
    x = await oc('POST', '/owner/teacher-delete', { email: 'vic@school.kw' }, tTok);
    ok(x.status === 200 && x.data.حُذِف === 'vic@school.kw', 'المالكُ يحذف حسابًا');
    ok(!kv.m.has('u:vic@school.kw') && !kv.m.has('d:vic@school.kw'), 'ويُمحى سجلُّه معه — لا سجلَّ يتيمٌ في المخزن');
    x = await oc('POST', '/auth/login', { email: 'vic@school.kw', password: vtemp });
    ok(x.status === 401, 'ولا يدخل بعد حذفِه');
  }

  /* ٩-ب-٤) إعلانُ المالكِ: مفتاحٌ واحدٌ يجيء مع الحساب */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    let x = await oc('POST', '/owner/banner', { text: 'أُضيفت ورقةُ التعبير' }, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يعلن');
    x = await oc('POST', '/owner/banner', { text: 'أُضيفت ورقةُ التعبير — جرّبوها' }, tTok);
    ok(x.status === 200 && x.data.banner.text && x.data.banner.at, 'المالكُ يعلن');
    x = await oc('POST', '/auth/login', { email: 's2@x.kw', password: 'stud-2' });
    ok(x.status === 200 && x.data.banner && /ورقةُ التعبير/.test(x.data.banner.text), 'والإعلانُ يجيء مع الدخولِ بلا طلبٍ زائد');
    x = await oc('GET', '/auth/me', null, tTok);
    ok(x.data.banner && x.data.banner.at, 'ومع تجديدِ الحساب');
    x = await oc('POST', '/owner/banner', { text: '' }, tTok);
    ok(x.status === 200 && x.data.banner === null, 'والفارغُ يمحوه');
    x = await oc('GET', '/auth/me', null, tTok);
    ok(!x.data.banner, 'فلا يجيء بعد محوِه');
  }

  /* ٩-ب-٥) الإحصاءُ من الإنجازاتِ المخزونة، والنسخةُ بلا أسرارٍ ولا جلسات */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    await oc('PUT', '/me/store', { at: '2026-09-10T13:00:00.000Z', store: { v: 2,
      classes: { c1: { id: 'c1', grade: 10, label: 'العاشر/١' } },
      students: { s1: { id: 's1', classId: 'c1', name: 'أ' }, s2: { id: 's2', classId: 'c1', name: 'ب' } },
      achievements: {
        a1: { id: 'a1', kind: 'print', grade: 10, updatedAt: '2026-09-05T10:00:00.000Z' },
        a2: { id: 'a2', kind: 'print', grade: 11, updatedAt: '2026-09-06T10:00:00.000Z' },
        a3: { id: 'a3', kind: 'mash', grade: 10, updatedAt: '2026-08-30T10:00:00.000Z' },
      } } }, tTok);
    let x = await oc('GET', '/owner/stats', null, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يرى الإحصاء');
    x = await oc('GET', '/owner/stats', null, tTok);
    ok(x.status === 200 && x.data.byKind.print === 2 && x.data.byKind.mash === 1, 'الإحصاءُ يجمع بالأداة');
    ok(x.data.byGrade['10'] === 2 && x.data.byGrade['11'] === 1, 'ويجمع بالصفّ');
    ok(x.data.byMonth['2026-09'] === 2 && x.data.byMonth['2026-08'] === 1, 'ويجمع بالشهر');
    ok(x.data.students === 2 && x.data.classes === 1 && x.data.achievements >= 3, 'ويعدّ الفصولَ والطلّابَ والإنجازات');
    /* النسخةُ الشاملة */
    x = await oc('GET', '/owner/backup', null, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا ينزّل النسخة');
    x = await oc('GET', '/owner/backup', null, tTok);
    ok(x.status === 200 && x.data.app === 'frsan-madrasa-backup' && x.data.users.length >= 3, 'النسخةُ فيها الحسابات');
    ok(x.data.users.every(u => !('hash' in u) && !('salt' in u) && !('iter' in u)), '⛔ ولا كلمةَ مرورٍ فيها ولو مُجزَّأة');
    ok(!JSON.stringify(x.data).includes(s1c) && !JSON.stringify(x.data).includes(tTok), '⛔ ولا رمزَ جلسةٍ — النسخةُ تُحفَظ وتُرسَل');
    ok(x.data.stores['t@school.kw'] && x.data.stores['t@school.kw'].store, 'وفيها سجلّاتُ المعلّمين');
  }

  /* ٩-ب-٦) الصفوفُ المأذونة · «نسيتُ كلمتي» · رابطُ الإشعارِ من اللوحة */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    let x = await oc('POST', '/auth/register', { email: 'lim@school.kw', password: 'lim-pass', name: 'محصور', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
    const lim = x.data.token;
    /* الأصلُ الإذن: بلا حصرٍ يفتح أيَّ صفّ */
    x = await oc('POST', '/class', { label: 'الثاني عشر/١', grade: 12 }, lim);
    ok(x.status === 200, 'بلا حصرٍ يفتح المعلّمُ أيَّ صفّ — الأصلُ الإذنُ لا المنع');
    x = await oc('POST', '/owner/teacher-grades', { email: 'lim@school.kw', grades: [10, 11] }, lim);
    ok(x.status === 403, 'المعلّمُ لا يحصر نفسَه');
    x = await oc('POST', '/owner/teacher-grades', { email: 'lim@school.kw', grades: [10, 11, 11, 99, 0] }, tTok);
    ok(x.status === 200 && JSON.stringify(x.data.user.grades) === '[10,11]', 'المالكُ يحصرُه، والمكرَّرُ والخارجُ عن ١-١٢ يسقطان');
    x = await oc('POST', '/class', { label: 'الثاني عشر/٢', grade: 12 }, lim);
    ok(x.status === 403, 'فلا يفتح فصلًا في صفٍّ لم يُؤذَنْ له فيه');
    x = await oc('POST', '/class', { label: 'العاشر/١', grade: 10 }, lim);
    ok(x.status === 200, 'ويفتح في المأذون');
    x = await oc('GET', '/auth/me', null, lim);
    ok(JSON.stringify(x.data.user.grades) === '[10,11]', 'ويعرف صفوفَه من حسابه');
    x = await oc('POST', '/owner/teacher-grades', { email: 'lim@school.kw', grades: [] }, tTok);
    ok(x.status === 200 && !x.data.user.grades, 'والفارغةُ تفكُّ الحصر');
    x = await oc('POST', '/class', { label: 'الثاني عشر/٣', grade: 12 }, lim);
    ok(x.status === 200, 'فيعود يفتح كلَّ صفّ');
    x = await oc('POST', '/owner/teacher-grades', { email: 'lim@school.kw', grades: 'عشرة' }, tTok);
    ok(x.status === 400, 'وما ليس قائمةً يُرفَض');

    /* «نسيتُ كلمتي» */
    x = await oc('POST', '/auth/forgot', { email: 'lim@school.kw' });
    const msg1 = JSON.stringify(x.data);
    ok(x.status === 200 && x.data.تم === true, 'طلبُ الاستعادةِ يُقبَل');
    x = await oc('POST', '/auth/forgot', { email: 'ghost-nobody@x.kw' });
    ok(JSON.stringify(x.data) === msg1, '⛔ والردُّ واحدٌ لبريدٍ لا حسابَ له — لا يُفشى من في المنصّة');
    x = await oc('POST', '/auth/forgot', { email: 'bad-email' });
    ok(JSON.stringify(x.data) === msg1, 'وكذلك لبريدٍ غيرِ سليم');
    x = await oc('GET', '/owner/forgotten', null, lim);
    ok(x.status === 403, 'غيرُ المالكِ لا يرى من نسي');
    x = await oc('GET', '/owner/forgotten', null, tTok);
    ok(x.status === 200 && x.data.forgotten.length === 1 && x.data.forgotten[0].email === 'lim@school.kw', 'والمالكُ يراه');
    await oc('POST', '/auth/forgot', { email: 'lim@school.kw' });
    x = await oc('GET', '/owner/forgotten', null, tTok);
    ok(x.data.forgotten.length === 1, 'وطلبانِ من بريدٍ واحدٍ لا يتراكمان');
    x = await oc('POST', '/owner/teacher-reset', { email: 'lim@school.kw' }, tTok);
    ok(x.status === 200 && x.data.مؤقّتة, 'المالكُ يُصدِرُ المؤقّتة');
    x = await oc('GET', '/owner/forgotten', null, tTok);
    ok(x.data.forgotten.length === 0, 'فيسقط الطلبُ — قُضِيَ');

    /* رابطُ الإشعار */
    x = await oc('GET', '/owner/notify', null, tTok);
    ok(x.status === 200 && x.data.url === '' && x.data.بالسرّ === false, 'لا رابطَ إشعارٍ بعد');
    x = await oc('POST', '/owner/notify', { url: 'http://x.kw/n' }, tTok);
    ok(x.status === 400, 'ورابطٌ بلا https يُرفَض');
    x = await oc('POST', '/owner/notify', { url: 'https://ntfy.sh/frsan-test' }, tTok);
    ok(x.status === 200 && x.data.url === 'https://ntfy.sh/frsan-test', 'ويُضبَط من اللوحة');
    x = await oc('GET', '/owner/notify', null, tTok);
    ok(x.data.url === 'https://ntfy.sh/frsan-test', 'ويثبت');
    x = await oc('POST', '/owner/notify', { url: '' }, tTok);
    ok(x.status === 200 && x.data.url === '', 'والفارغُ يمحوه');
    x = await oc('GET', '/owner/notify', null, s1c);
    ok(x.status === 403, 'وغيرُ المالكِ لا يمسُّه');
    /* والسرُّ مقدَّمٌ إن وُضِع */
    const withSecret = makeCall(Object.assign({}, envOwner, { NOTIFY_URL: 'https://secret.example/n' }));
    x = await withSecret('GET', '/owner/notify', null, tTok);
    ok(x.data.بالسرّ === true, 'والسرُّ يُعلَن حين يكون موضوعًا');
  }

  /* ٩-ج) ملاحظاتُ المعلّمين: تصل المالكَ موسومةً، وتُغلَق ولا تُحذَف */
  {
    const envOwner = { FRSAN_MADRASA: kv, TEACHER_CODE: 'MU3ALLIM-2026', ADMIN_KEY: 'owner-secret', OWNER_EMAIL: 'T@School.kw' };
    const oc = makeCall(envOwner);
    let x = await oc('POST', '/note', { text: '', kind: 'خلل' }, s1c);
    ok(x.status === 400, 'ملاحظةٌ فارغةٌ تُرفَض');
    x = await oc('POST', '/note', { text: 'زرُّ الطباعة لا يعمل', kind: 'خلل', where: 'ورقة العمل', grade: 10 }, s1c);
    ok(x.status === 200 && x.data.تم === true, 'الطالبُ والمعلّمُ كلاهما يرسل ملاحظة');
    /* ⏳ مِلي ثانيةٌ بين الملاحظاتِ ليصحَّ فحصُ الترتيب: ما وقع في
       الميلي ثانيةِ نفسِها لا ترتيبَ بينه (النُتفةُ العشوائيّةُ تفصله
       ولا ترتّبه) — وذاك مقبولٌ في الاستعمالِ لا في الفحص. */
    const tick = () => new Promise(r => setTimeout(r, 2));
    await tick();
    x = await oc('POST', '/note', { text: 'أقترح زيادةَ أسئلةِ البلاغة', kind: 'اقتراح', where: 'بنك الأسئلة', grade: 11 }, tTok);
    ok(x.status === 200, 'ملاحظةٌ ثانية');
    await tick();
    x = await oc('POST', '/note', { text: 'x', kind: 'نوعٌ مخترَع' }, tTok);
    ok(x.status === 200, 'نوعٌ غيرُ معروفٍ يُقبَل ويُردُّ إلى «أخرى»');
    x = await oc('GET', '/owner/notes', null, tTok);
    ok(x.status === 200 && x.data.notes.length === 3, 'المالكُ يرى الملاحظاتِ كلَّها');
    ok(x.data.notes[0].at > x.data.notes[2].at, 'الأحدثُ أوّلًا بلا فرزٍ في الذاكرة');
    const n0 = x.data.notes.filter(n => n.kind === 'خلل')[0];
    ok(n0 && n0.where === 'ورقة العمل' && n0.grade === 10 && n0.email === 's1@x.kw' && !n0.done, 'الملاحظةُ موسومةٌ بأداتها وصفِّها وصاحبها');
    ok(x.data.notes.some(n => n.kind === 'أخرى'), 'النوعُ المخترَعُ صار «أخرى»');
    x = await oc('GET', '/owner/notes', null, s1c);
    ok(x.status === 403, 'غيرُ المالكِ لا يرى الصندوق');
    x = await oc('POST', '/owner/note-done', { id: n0.id }, tTok);
    ok(x.status === 200 && x.data.note.done === true && x.data.note.doneAt, 'المالكُ يغلق ملاحظة');
    x = await oc('GET', '/owner/notes?open=1', null, tTok);
    ok(x.data.notes.length === 2 && !x.data.notes.some(n => n.id === n0.id), 'المفتوحةُ وحدَها بـopen=1');
    x = await oc('GET', '/owner/notes', null, tTok);
    ok(x.data.notes.length === 3, 'والمغلقةُ باقيةٌ في السجلّ — لا تُحذَف');
    x = await oc('POST', '/owner/note-done', { id: n0.id, done: false }, tTok);
    ok(x.status === 200 && x.data.note.done === false, 'وتُعاد مفتوحةً');
    x = await oc('POST', '/owner/note-done', { id: 'u:s1@x.kw' }, tTok);
    ok(x.status === 400, 'معرّفٌ خارجَ بادئةِ الملاحظاتِ يُرفَض — لا يُكتَب فوق حسابٍ');
    x = await oc('POST', '/note', { text: 'y' });
    ok(x.status === 401, 'ملاحظةٌ بلا جلسةٍ تُرفَض');
    /* ⚠️ دفعتانِ في الميلي ثانيةِ نفسِها من الصاحبِ نفسِه: لولا النُتفةُ
       العشوائيّةُ في المفتاحِ لدهسَتِ الثانيةُ الأولى (وقع في الاختبار). */
    const before = (await oc('GET', '/owner/notes', null, tTok)).data.notes.length;
    await Promise.all([1, 2, 3, 4, 5].map(i => oc('POST', '/note', { text: 'دفعةٌ ' + i, kind: 'أخرى' }, tTok)));
    const after = (await oc('GET', '/owner/notes', null, tTok)).data.notes.length;
    ok(after === before + 5, 'خمسُ ملاحظاتٍ دفعةً واحدةً تُحفَظ كلُّها — لا تتداهم');
    /* والنسخةُ الشاملةُ تحملها (تُفحَص ههنا لأنّ الملاحظاتِ تُكتَب في هذا الباب) */
    const bk = await oc('GET', '/owner/backup', null, tTok);
    ok(bk.data.notes.length === after && bk.data.banner === null, 'النسخةُ الشاملةُ تحمل الملاحظاتِ والإعلان');
  }

  /* ١١) 🏫 وضعُ الحصّة — الرمزُ من هاتفِه والشاشةُ مقيَّدة */
  {
    const T = tTok;                       // جلسةُ المعلّمِ الكاملة
    let g = await call('POST', '/auth/class-code', {}, T);
    ok(g.status === 200 && /^\d{6}$/.test(g.data['رمز']), 'رمزُ الحصّةِ ستُّ خاناتٍ رقميّة');
    const c1 = g.data['رمز'];

    /* ⛔ بلا جلسةٍ لا يُولَّد رمز */
    ok((await call('POST', '/auth/class-code', {})).status === 401, 'لا رمزَ بلا جلسة');

    /* والدخولُ به يفتح جلسةَ حصّةٍ لا جلسةً كاملة */
    let o = await call('POST', '/auth/class-open', { 'رمز': c1 });
    ok(o.status === 200 && o.data.token && o.data['حصّة'] === true, 'الرمزُ يفتح جلسةَ حصّة');
    ok(o.data.user.email === 't@school.kw', 'جلسةُ الحصّةِ على حسابِ صاحبِ الرمز');
    ok(!o.data.user.hash && !o.data.user.salt, 'لا مِلحَ ولا تجزئةَ في جلسةِ الحصّة');
    const C = o.data.token;

    /* ⛔ **ولمرّةٍ واحدةٍ حقًّا**: من صوَّر الرمزَ لم يُدرِكْ به شيئًا */
    ok((await call('POST', '/auth/class-open', { 'رمز': c1 })).status === 401, 'الرمزُ لا يُستعمَل مرّتين');
    ok((await call('POST', '/auth/class-open', { 'رمز': '000000' })).status === 401, 'رمزٌ مختلَقٌ يُردّ');
    ok((await call('POST', '/auth/class-open', { 'رمز': '12' })).status === 400, 'رمزٌ ناقصُ الخاناتِ يُردّ');

    /* ✅ المسموحُ لها: العرضُ والكتابُ والمذكّرةُ والتحدّي — وكلُّها سجلٌّ */
    ok((await call('GET', '/auth/me', null, C)).status === 200, 'جلسةُ الحصّةِ تقرأ حسابَها');
    ok((await call('GET', '/me/store', null, C)).status === 200, 'جلسةُ الحصّةِ تقرأ السجلَّ — به العرضُ والمذكّرة');
    ok((await call('PUT', '/me/store', { store: { v: 1 }, at: new Date().toISOString() }, C)).status === 200,
       'جلسةُ الحصّةِ تكتب ملاحظاتِ الحصّةِ في السجلّ');

    /* ⛔ وما عداه مغلقٌ في الخادمِ نفسِه لا في الشاشةِ وحدَها */
    ok((await call('POST', '/auth/password', { old: 'teachpass', new: 'hacked1' }, C)).status === 403,
       'جلسةُ الحصّةِ لا تُبدّل كلمةَ المرور');
    ok((await call('POST', '/auth/profile', { name: 'غيري' }, C)).status === 403, 'جلسةُ الحصّةِ لا تُغيّر البيانات');
    ok((await call('POST', '/class', { label: 'فصلٌ دخيل', grade: 10 }, C)).status === 403, 'جلسةُ الحصّةِ لا تفتح فصلًا');
    ok((await call('GET', '/owner/teachers', null, C)).status === 403, 'جلسةُ الحصّةِ لا تبلغ بابَ المالك');
    ok((await call('POST', '/auth/class-code', {}, C)).status === 403, 'جلسةُ الحصّةِ لا تُولِّد رمزًا آخر');
    ok((await call('POST', '/auth/class-end', {}, C)).status === 403, 'جلسةُ الحصّةِ لا تُغلِق غيرَها');

    /* ⏱️ والتمديدُ ربعُ ساعةٍ ثلاثَ مرّاتٍ لا أكثر */
    for (let i = 1; i <= 3; i++) {
      const x = await call('POST', '/auth/class-extend', {}, C);
      ok(x.status === 200 && x.data['تمديدات'] === i, 'تمديدٌ ' + i + ' يُقبَل');
    }
    ok((await call('POST', '/auth/class-extend', {}, C)).status === 429, 'التمديدُ الرابعُ يُردّ');
    ok((await call('POST', '/auth/class-extend', {}, T)).status === 400, 'الجلسةُ الكاملةُ لا تُمدَّد');

    /* 🔒 «أغلقْ جلساتِ الحصّةِ الآن» — يرفع الجيلَ فتسقط كلُّها ولو بقيَ عمرُها */
    g = await call('POST', '/auth/class-code', {}, T);
    o = await call('POST', '/auth/class-open', { 'رمز': g.data['رمز'] });
    const C2 = o.data.token;
    ok((await call('GET', '/auth/me', null, C2)).status === 200, 'الجلسةُ الثانيةُ قائمة');
    ok((await call('POST', '/auth/class-end', {}, T)).status === 200, 'المعلّمُ يُغلِق جلساتِ الحصّة');
    ok((await call('GET', '/auth/me', null, C2)).status === 401, 'جلسةُ الحصّةِ سقطت بالإغلاق');
    ok((await call('GET', '/auth/me', null, C)).status === 401, 'وسقطت الأخرى معها');
    ok((await call('GET', '/auth/me', null, T)).status === 200, '⚖️ وجلسةُ المعلّمِ الكاملةُ باقيةٌ لا تُمَسّ');

    /* ⏳ والمنتهيةُ عمرًا لا تُقبَل ولو لم تُغلَق */
    g = await call('POST', '/auth/class-code', {}, T);
    o = await call('POST', '/auth/class-open', { 'رمز': g.data['رمز'] });
    const C3 = o.data.token;
    const key = 's:' + C3, rec = JSON.parse(await env.FRSAN_MADRASA.get(key));
    rec.x = Date.now() - 1000;
    await env.FRSAN_MADRASA.put(key, JSON.stringify(rec));
    ok((await call('GET', '/auth/me', null, C3)).status === 401, 'جلسةُ حصّةٍ انقضى وقتُها تسقط');

    /* ============================================================
       🔁 **حصّتان متتاليتان في شعبتَين** — شكوى المالك ٢٠٢٦-٠٩-١٥
       ============================================================
       «في الحصّةِ الثانيةِ ولّدتُ كودًا جديدًا وأدخلتُه ففتحَ مدّةَ
       ثانيةٍ ثمّ رجعَ لصفحةِ تسجيلِ الدخول». والعلّةُ كانت مقابلةَ
       الجيلِ بالتساوي مع مخزنٍ متأخِّرِ الاتّساق.
       ✅ **فالمقياسُ ههنا**: ما فُتِح **بعد** الإغلاقِ يبقى. */
    ok((await call('POST', '/auth/class-end', {}, T)).status === 200, 'أُغلِقت جلساتُ الحصّةِ بعد الأولى');
    g = await call('POST', '/auth/class-code', {}, T);
    o = await call('POST', '/auth/class-open', { 'رمز': g.data['رمز'] });
    const C4 = o.data.token;
    ok(o.status === 200 && C4, '🔁 رمزُ الحصّةِ الثانيةِ فتحَ جلسةً');
    ok((await call('GET', '/auth/me', null, C4)).status === 200,
       '🔁 وجلسةُ الحصّةِ الثانيةِ **تبقى** بعد إغلاقِ الأولى — لا ترتدُّ للدخول');
    ok((await call('GET', '/me/store', null, C4)).status === 200, '🔁 وتقرأ سجلَّها فيعمل العرض');

    /* ⛔ **وقراءةٌ متأخِّرةٌ للقطعِ لا تُسقِط الجديدة**: يُنتحَل التأخّرُ
       بجعلِ القطعِ أقدمَ ممّا هو — فالجلسةُ الأحدثُ تبقى على كلِّ حال. */
    await env.FRSAN_MADRASA.put('cx:t@school.kw', String(Date.now() - 60000));
    ok((await call('GET', '/auth/me', null, C4)).status === 200, '⏳ قطعٌ أقدمُ لا يُسقِط جلسةً أحدثَ منه');

    /* 📣 والردُّ يُبيِّن سببَه — فالشاشةُ تقوله للمعلّمِ لا ترتدُّ صامتةً */
    await env.FRSAN_MADRASA.put('cx:t@school.kw', String(Date.now() + 1000));
    const bad = await call('GET', '/auth/me', null, C4);
    ok(bad.status === 401 && /أُغلِقت جلساتُ الحصّة/.test(bad.data['خطأ'] || ''),
       '📣 سببُ الردِّ منصوصٌ: أُغلِقت من هاتفِ المعلّم');
  }

  /* ١٠) حقنُ المحارف */
  r = await call('POST', '/auth/register', { email: 'inj@x.kw', password: '123456', name: 'اسم\u0001\u0000=1', role: 'student', grade: 9 });
  ok(r.status === 200 && r.data.user.name === 'اسم  =1', 'محارفُ التحكّم تُنزَع من الاسم');
  r = await call('GET', '/nope', null, tTok);
  ok(r.status === 404, 'بابٌ غيرُ معروف ← 404');

  /* ١١) 🚦 حدودُ العنوانِ في ذاكرةِ الوركر — لا كتابةَ في KV */
  async function ipCall(ip, method, path, body, tok) {
    const h = { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip };
    if (tok) h.Authorization = 'Bearer ' + tok;
    const res = await worker.fetch(new Request('https://w.example' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env);
    let data = null; try { data = await res.json(); } catch (e) {}
    return { status: res.status, data };
  }
  {
    r = await call('POST', '/auth/register', { email: 'rl@school.kw', password: 'rlpass1', name: 'المحدود', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
    const RT = r.data.token;
    /* رمزُ الحصّة: أربعون خاطئةً ثمّ 429 — والصحيحُ قبلَها لا يُعَدّ */
    let g = await ipCall('1.1.1.1', 'POST', '/auth/class-code', {}, RT);
    ok((await ipCall('1.1.1.1', 'POST', '/auth/class-open', { 'رمز': g.data['رمز'] })).status === 200, '🚦 الرمزُ الصحيحُ يفتح');
    const kv0 = kv.m.size;
    let st = [];
    for (let i = 0; i < 40; i++) st.push((await ipCall('1.1.1.1', 'POST', '/auth/class-open', { 'رمز': '000000' })).status);
    ok(st.every(x => x === 401), '🚦 أربعون خاطئةً تُردّ 401');
    ok(kv.m.size === kv0, '🚦 والعدُّ لا يكتب في KV');
    g = await ipCall('1.1.1.1', 'POST', '/auth/class-code', {}, RT);
    let o = await ipCall('1.1.1.1', 'POST', '/auth/class-open', { 'رمز': g.data['رمز'] });
    ok(o.status === 429 && /انتظر/.test(o.data['خطأ'] || ''), '🚦 بعد الأربعين يُردّ كلُّ رمزٍ 429 برسالةٍ عربيّة');
    ok((await ipCall('2.2.2.2', 'POST', '/auth/class-open', { 'رمز': g.data['رمز'] })).status === 200, '🚦 وعنوانٌ آخرُ لا يتأثّر');

    /* الدخولُ والتسجيلُ و«نسيتُ»: الحدُّ قبل أيِّ كتابة */
    st = [];
    for (let i = 0; i < 61; i++) st.push((await ipCall('3.3.3.3', 'POST', '/auth/login', { email: 'rl@school.kw', password: 'rlpass1' })).status);
    ok(st.slice(0, 60).every(x => x === 200) && st[60] === 429, '🚦 الدخولُ: ستّون للعنوانِ في عشرِ دقائق ثمّ 429');
    const kv1 = kv.m.size;
    r = await ipCall('3.3.3.3', 'POST', '/auth/login', { email: 'nobody@school.kw', password: 'x' });
    ok(r.status === 429 && /انتظر/.test(r.data['خطأ'] || '') && kv.m.size === kv1 && !kv.m.has('l:nobody@school.kw'), '🚦 والمردودُ لا يكتب عدّادَ محاولات');
    st = [];
    for (let i = 0; i < 21; i++) st.push((await ipCall('4.4.4.4', 'POST', '/auth/forgot', { email: 'rl@school.kw' })).status);
    ok(st.slice(0, 20).every(x => x === 200) && st[20] === 429, '🚦 «نسيتُ»: عشرون ثمّ 429');
    st = [];
    for (let i = 0; i < 61; i++) st.push((await ipCall('5.5.5.5', 'POST', '/auth/register', { email: 'bad', password: '1' })).status);
    ok(st.slice(0, 60).every(x => x === 400) && st[60] === 429, '🚦 التسجيلُ: ستّون ثمّ 429');
    const kv2 = kv.m.size;
    r = await ipCall('5.5.5.5', 'POST', '/auth/register', { email: 'new1@school.kw', password: '123456', name: 'س', role: 'student', grade: 10 });
    ok(r.status === 429 && kv.m.size === kv2, '🚦 والتسجيلُ المردودُ لا يكتب حسابًا');
  }

  await aiTests();

  console.log((fail ? '✗ ' : '✓ ') + 'اختبارُ وركر المدرسة: ' + pass + ' نجح، ' + fail + ' أخفق');
  process.exit(fail ? 1 : 0);
}
/* ============================================================
   🤖 خاناتُ التحضيرِ بـGemini — المفتاحُ والمالُ والحدود (§٣-٨ · §٣-٩)
   ============================================================ */
async function aiTests() {
  const SECRET = 'AIza' + 'T'.repeat(35);                // مفتاحٌ مزيَّفٌ للاختبار
  const sent = [];
  let next = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({
    qeema: 'الدقّة في الكلام', munaqasha: 'بدأت الحصّة بجملة المهندسين ثمّ…', evil: 'x' }) }] } }] }),
    { status: 200, headers: { 'Content-Type': 'application/json', 'X-Upstream': 'leak?' } });
  const realFetch = globalThis.fetch;
  /* ☁️ **الوهمُ يحاكي وركرَ Cloudflare لا Node** (زلّةُ ٢٠٢٦-١٠-٠٥): يرمي على `redirect: 'error'`
     وعلى ترويسةٍ فيها سطرٌ — وNode يقبلهما فمرّت الحرّاسُ والمنشورُ كلُّه «تعذّرَ الوصول». */
  globalThis.fetch = async (url, init) => {
    init = init || {};
    if (init.redirect && init.redirect !== 'follow' && init.redirect !== 'manual') throw new TypeError('Invalid redirect value, must be one of "follow" or "manual"');
    if (Object.values(init.headers || {}).some(v => /[\r\n]|^\s|\s$/.test(String(v)))) throw new TypeError('Invalid header value.');
    sent.push({ url: String(url), init: init }); return next(String(url), init);
  };
  const logs = [];
  const realLog = console.log, realErr = console.error;
  console.log = (...a) => logs.push(a.join(' ')); console.error = console.log;
  try {
    const env = { FRSAN_MADRASA: fakeKV(), TEACHER_CODE: 'MU3ALLIM-2026', OWNER_EMAIL: 'owner@x.kw' };
    const call = makeCall(env);
    let r = await call('POST', '/auth/register', { email: 'ai@t.kw', password: 'aipass12', name: 'معلّم', role: 'teacher', teacherCode: 'MU3ALLIM-2026' });
    const T = r.data.token;
    r = await call('POST', '/auth/register', { email: 'ai@s.kw', password: 'aipass12', name: 'طالب', role: 'student', grade: 12 });
    const S = r.data.token;
    const body = { lesson: 'النعت ١', record: 'غلاف ثمّ جملة المهندسين ثمّ ٧ أسئلة من الدفتر', fields: ['qeema', 'munaqasha'] };

    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 503 && r.data.حال === 'off' && !sent.length, '🤖 بلا AI_PREP_ENABLED: مغلقٌ ولا طلب');
    env.AI_PREP_ENABLED = 'true';
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 503 && r.data.حال === 'nokey' && !sent.length, '🤖 بلا GEMINI_API_KEY: «nokey» ولا طلب');
    env.GEMINI_API_KEY = SECRET;
    env.AI_MODEL = 'gemini-3-pro-preview';
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 503 && r.data.حال === 'model' && !sent.length, '🤖 نموذجٌ خارجَ القائمةِ الرخيصةِ يُرَدّ «model»');
    delete env.AI_MODEL;
    r = await call('POST', '/ai/prep', body, S);
    ok(r.status === 403 && !sent.length, '🤖 الطالبُ لا يطلب');
    env.AI_MAX_INPUT = '500';
    r = await call('POST', '/ai/prep', Object.assign({}, body, { record: 'ا'.repeat(501) }), T);
    ok(r.status === 400 && r.data.حال === 'long' && !sent.length, '🤖 AI_MAX_INPUT يُرَدّ ما جاوزه');
    delete env.AI_MAX_INPUT;

    r = await call('POST', '/ai/prep', body, T);
    const u = sent[0] ? new URL(sent[0].url) : null;
    ok(r.status === 200 && r.data.حقول.qeema === 'الدقّة في الكلام' && r.data.حقول.munaqasha, '🤖 تولَّدت الخانات');
    ok(!('evil' in r.data.حقول), '🤖 لا يعود إلّا ما طُلِب من الخانات');
    ok(u && u.hostname === 'generativelanguage.googleapis.com' && /gemini-3\.5-flash:generateContent$/.test(u.pathname), '🤖 إلى Gemini بالنموذجِ الافتراضيّ');
    ok(u && sent[0].url.indexOf(SECRET) === -1 && !u.searchParams.has('key'), '🔐 مفتاحُ Gemini ليس في الرابط');
    ok(sent[0] && sent[0].init.headers['x-goog-api-key'] === SECRET, '🔐 مفتاحُ Gemini في ترويسةِ x-goog-api-key');
    ok(JSON.stringify(r.data).indexOf(SECRET) === -1 && r.headers.get('X-Upstream') === null, '🔐 لا مفتاحَ ولا ترويسةَ خدمةٍ في الردّ');

    next = () => new Response('err ' + SECRET, { status: 500 });
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 503 && JSON.stringify(r.data).indexOf(SECRET) === -1, '🔐 خطأُ Gemini لا يُمرَّر نصُّه');
    env.AI_DAILY_LIMIT = '2';
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 429 && r.data.حال === 'limit', '📅 AI_DAILY_LIMIT');
    env.AI_DAILY_LIMIT = '50';
    next = () => new Response('', { status: 429 });
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 429 && r.data.حال === 'quota', '💰 429 من Gemini ← «انتهت الحصّةُ المجّانيّة»');
    const n0 = sent.length;
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 429 && sent.length === n0, '💰 بعد 429 لا طلبَ حتّى الغد — ولا بديل');
    ok(sent.every(x => /^https:\/\/generativelanguage\.googleapis\.com\//.test(x.url)), '💰 لا خدمةَ غيرُ Gemini');
    ok(logs.every(l => l.indexOf(SECRET) === -1), '🔐 لا مفتاحَ في السجلّات');
    await aiGenTests(env, call, T, S, sent, (f) => { next = f; });
    /* ✂️ مفتاحٌ لُصِقَ بسطرٍ زائدٍ يُقَصّ فيصل سليمًا */
    ok(sent.length && sent.every(x => x.init.redirect === 'manual'), '☁️ لا `redirect: \'error\'` — الوركرُ يرفضها قبل أن يخرج الطلب');
    env.GEMINI_API_KEY = SECRET + '\n';
    for (const k of (await env.FRSAN_MADRASA.list({ prefix: 'ai:' })).keys) await env.FRSAN_MADRASA.delete(k.name);
    next = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"qeema":"س"}' }] } }] }), { status: 200 });
    r = await call('POST', '/ai/prep', body, T);
    ok(r.status === 200 && sent[sent.length - 1].init.headers['x-goog-api-key'] === SECRET, '✂️ المفتاحُ بسطرٍ زائدٍ يُقَصّ ويصل');
    env.GEMINI_API_KEY = SECRET;
    r = await call('GET', '/health');
    ok(r.data.ذكاء === true && JSON.stringify(r.data).indexOf('AIza') === -1, '🤖 /health يقول «مفعّل» بلا سرّ');
  } finally {
    globalThis.fetch = realFetch; console.log = realLog; console.error = realErr;
  }
}

/* 🛠️ `/ai/gen` — نماذجُ المعلّمِ بأقلِّ إدخال: البوّابةُ نفسُها، ونوعٌ معروف، ولا يعود إلّا ما طُلِب */
async function aiGenTests(env, call, T, S, sent, setNext) {
  /* يومٌ جديدٌ للحدود: المخزنُ يُمسَح من عدّادِ اليومِ وقفلِ ٤٢٩ */
  const d = new Date().toISOString().slice(0, 10);
  await env.FRSAN_MADRASA.delete('ai:stop:' + d);
  await env.FRSAN_MADRASA.delete('ai:all:' + d);
  for (const k of (await env.FRSAN_MADRASA.list({ prefix: 'ai:u:' })).keys) await env.FRSAN_MADRASA.delete(k.name);
  setNext(() => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({
    unwan: 'ورشة النعت', ahdaf: 'يحدّد\nيصوّب', khutuwat: 'افتتاح ٥ د', evil: 'x' }) }] } }] }), { status: 200 }));
  let r = await call('POST', '/ai/gen', { kind: 'zz', topic: 'النعت' }, T);
  ok(r.status === 400 && r.data.حال === 'kind', '🛠️ نوعٌ غيرُ معروف يُرَدّ');
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: '  ' }, T);
  ok(r.status === 400 && r.data.حال === 'topic', '🛠️ بلا موضوعٍ يُرَدّ');
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, S);
  ok(r.status === 403, '🛠️ الطالبُ لا يطلب');
  const n0 = sent.length;
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت', grade: 'الثاني عشر', notes: 'النعت ص٣٥–٤٠' }, T);
  ok(r.status === 200 && r.data.حقول.unwan === 'ورشة النعت' && !('evil' in r.data.حقول) && sent.length === n0 + 1, '🛠️ تولَّدت الورشة ولا يعود إلّا ما طُلِب');
  const req = sent[sent.length - 1] ? JSON.parse(sent[sent.length - 1].init.body) : {};
  const ask = JSON.stringify(req.contents || '');
  ok(/النعت/.test(ask) && /الثاني عشر/.test(ask) && /mahawir/.test(ask) && /tawsiyat/.test(ask) &&
    !/ahdaf|khutuwat|anshita|taqwim/.test(ask), '🛠️ الطلبُ يحمل الموضوعَ والصفَّ وخاناتِ الورشة — بلا خطواتٍ ولا نشاطٍ ولا تقويم');
  ok(sent[sent.length - 1].init.headers['x-goog-api-key'] && sent[sent.length - 1].url.indexOf('key=') === -1, '🔐 /ai/gen: المفتاحُ في الترويسةِ لا الرابط');
  r = await call('POST', '/ai/gen', { kind: 'weak', topic: 'الإعراب' }, T);
  const ask2 = JSON.stringify(JSON.parse(sent[sent.length - 1].init.body).contents);
  ok(r.status === 200 && /asbab/.test(ask2) && /khutta/.test(ask2), '🛠️ الخطّةُ العلاجيّةُ بخاناتِها');
  /* ⏳ الورشةُ طويلةٌ والنموذجُ يفكّر: سقفُ ٨١٩٢ قطعَها (شكوى ٢٠٢٦-١٠-٠٥) — والإخفاقُ يُسمّى */
  const gc = JSON.parse(sent[sent.length - 1].init.body).generationConfig || {};
  ok(gc.maxOutputTokens >= 16384, '⏳ سقفُ الردِّ يتّسع للورشةِ مع تفكيرِ النموذج');
  setNext(() => new Response(JSON.stringify({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"unwan":"ورشة' }] } }] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.status === 503 && r.data.حال === 'cut', '📣 ردٌّ مقطوعٌ يُسمّى «cut» لا «غيرُ متاحة»');
  const n1 = sent.length;
  setNext(() => new Response('busy', { status: 503 }));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.status === 503 && r.data.حال === 'busy' && sent.length === n1 + 2, '📣 الازدحامُ بعد نموذجَين يُسمّى «busy»');
  /* 🔎 «غيرُ متاحة» بقيت بعد v912 — فالرفضُ يحمل رقمَه ووسمَ Google، والنموذجُ المسحوبُ يُعبَر */
  const errBody = (st, tag) => new Response(JSON.stringify({ error: { code: st, status: tag, message: 'secret detail AIzaLEAK' } }), { status: st });
  setNext(() => errBody(400, 'INVALID_ARGUMENT'));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.status === 503 && r.data.حال === 'upstream' && r.data.رمز === '400 INVALID_ARGUMENT' && JSON.stringify(r.data).indexOf('AIzaLEAK') === -1,
    '🔎 رفضُ Gemini يُسمّى برقمِه ووسمِه — بلا نصِّ الخطأ');
  setNext(() => new Response('<html>' + 'x'.repeat(50), { status: 403 }));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.data.حال === 'upstream' && r.data.رمز === '403', '🔎 ردٌّ غيرُ JSON: الرقمُ وحدَه');
  const n2 = sent.length;
  setNext((url) => /gemini-3\.5-flash:/.test(url) ? errBody(404, 'NOT_FOUND') : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"unwan":"ورشة"}' }] } }] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.status === 200 && r.data.حقول.unwan === 'ورشة' && sent.length === n2 + 2 && /flash-lite:/.test(sent[sent.length - 1].url), '🔎 نموذجٌ مسحوبٌ (404) يُعبَر إلى الثاني');
  setNext(() => new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' }, candidates: [] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.data.حال === 'noout' && r.data.رمز === 'SAFETY', '🔎 ردٌّ محجوبٌ يُسمّى بسببِه');
  setNext(() => { throw new TypeError('network'); });
  r = await call('POST', '/ai/gen', { kind: 'wr', topic: 'النعت' }, T);
  ok(r.data.حال === 'net', '🔎 انقطاعُ الشبكةِ يُسمّى «net»');
  /* 📝 إكمالُ الاختبارِ القصير (`kind: 'qz'`): ما نقصَ وحدَه، على المظلّة، والشكلُ يُفحَص */
  for (const k of (await env.FRSAN_MADRASA.list({ prefix: 'ai:' })).keys) await env.FRSAN_MADRASA.delete(k.name);
  r = await call('POST', '/ai/gen', { kind: 'qz', passage: '', need: [{ d: 'fahm', t: 'm' }] }, T);
  ok(r.status === 400, '📝 qz بلا مظلّةٍ يُرَدّ');
  r = await call('POST', '/ai/gen', { kind: 'qz', passage: 'نصٌّ', need: [{ d: 'zz', t: 'm' }] }, T);
  ok(r.status === 400 && r.data.حال === 'empty', '📝 qz بلا مجالٍ معروفٍ يُرَدّ');
  setNext(() => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [
    { d: 'fahm', t: 'm', q: 'ما الحالان؟', opts: ['أ', 'ب', 'ج', 'د'], key: 2, a: 'x' },
    { d: 'nahw', t: 'e', q: 'أعربْ (كريمٌ) في: (جاء رجلٌ كريمٌ).', a: 'نعتٌ مرفوع' },
    { d: 'fahm', t: 'm', q: 'ناقص', opts: ['أ', 'ب'], key: 0, a: 'أ' },
    { d: 'tharwa', t: 'm', q: 'مرادف؟', opts: ['أ', 'ب', 'ج', 'جميع ما سبق'], key: 3, a: 'x' },
    { d: 'zz', t: 'e', q: 'غريب', a: 'x' }] }) }] } }] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'qz', passage: 'وَمِنْ آيَاتِهِ يُرِيكُمُ الْبَرْقَ خَوْفًا وَطَمَعًا', title: 'الروم', nahw: 'النعت',
    need: [{ d: 'fahm', t: 'm' }, { d: 'nahw', t: 'e' }] }, T);
  const its = (r.data.حقول || {}).items || [];
  ok(r.status === 200 && its.length === 2 && its[0].a === 'ج' && its[0].key === 2 && its[1].t === 'e', '📝 qz: يعود ما صحَّ شكلُه وحدَه (٤ بدائل · مفتاحٌ ٠–٣ · لا «جميع ما سبق»)');
  const qb = JSON.parse(sent[sent.length - 1].init.body);
  ok(qb.generationConfig.responseSchema.properties.items.type === 'ARRAY' && /المظلّة/.test(JSON.stringify(qb.contents)) &&
     /وظيفيّةٌ لا نظريّة/.test(JSON.stringify(qb.systemInstruction)), '📝 qz: يُطلَب على المظلّةِ وبشروطِ الدليل، بمخطّطِ مصفوفة');
  setNext(() => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [
    { d: 'lughawi', t: 'e', q: 'بيّنْ دلالةَ التقديمِ في (ومن آياته).', a: 'الاختصاص' },
    { d: 'jamal', t: 'e', q: 'اشرحِ الصورةَ في (يريكم البرق).', a: 'تصويرٌ حسّيّ' }] }) }] } }] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'qz', passage: 'وَمِنْ آيَاتِهِ يُرِيكُمُ الْبَرْقَ', need: [{ d: 'lughawi', t: 'e' }, { d: 'jamal', t: 'e' }] }, T);
  ok(r.status === 200 && ((r.data.حقول || {}).items || []).map(x => x.d).join() === 'lughawi,jamal' &&
     /البناء اللغوي/.test(JSON.parse(sent[sent.length - 1].init.body).contents[0].parts[0].text), '📝 qz: العاشرُ يُطلَب له «البناءُ اللغويّ» و«جمالياتُ النصّ» وحدَهما');
  /* ✏️ «ما تحته خطّ» يُقبَل إن كانت عبارتُه في المظلّةِ نفسِها، و«التذوّقُ الفنّيّ» مجالٌ للبلاغة */
  setNext(() => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [
    { d: 'fahm', t: 'm', q: 'علاقةُ ما تحته خطٌّ بما قبله:', opts: ['تعليل', 'نتيجة', 'تفصيل', 'إجمال'], key: 0, a: 'تعليل', u: 'لِتَسْكُنُوا إِلَيْهَا' },
    { d: 'fahm', t: 'm', q: 'علاقةُ ما تحته خطٌّ بما قبله:', opts: ['تعليل', 'نتيجة', 'تفصيل', 'إجمال'], key: 1, a: 'نتيجة', u: 'عبارةٌ ليست في النصّ' },
    { d: 'tadhawuq', t: 'e', q: 'بيِّنْ أثرَ الطباقِ في (حين تمسون وحين تصبحون).', a: 'شمولُ التسبيحِ الأوقاتَ كلَّها' }] }) }] } }] }), { status: 200 }));
  r = await call('POST', '/ai/gen', { kind: 'qz', passage: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا', need: [{ d: 'fahm', t: 'm' }, { d: 'fahm', t: 'm' }, { d: 'tadhawuq', t: 'e' }] }, T);
  const uz = (r.data.حقول || {}).items || [];
  ok(r.status === 200 && uz.length === 2 && uz[0].u === 'لِتَسْكُنُوا إِلَيْهَا' && uz[1].d === 'tadhawuq' &&
     /صيغُ الزملاء|علاقةُ ما تحته خطٌّ/.test(JSON.parse(sent[sent.length - 1].init.body).contents[0].parts[0].text),
     '📝 qz: «ما تحته خطّ» بعبارةٍ من المظلّةِ وحدَها، و«التذوّقُ الفنّيّ» يُطلَب بصيغِ الزملاء');
}

main().catch(e => { console.error(e); process.exit(1); });
