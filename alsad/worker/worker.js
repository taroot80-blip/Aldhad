/* ============================================================
   وركرُ المنصّة المدرسيّة — الحساباتُ والفصولُ والجولات
   ============================================================
   قرارُ المالك (٢٠٢٦-٠٩-٠٥): «قفلٌ كاملٌ بحساب» — لا يدخل المنصّةَ
   المدرسيّةَ إلّا من سجّل بريدَه وكلمةَ مرورٍ. والمنصّةُ موقعٌ ثابتٌ
   بلا خادم، فهذا أصغرُ خادمٍ يفي بالقفل وبالمتابعة معًا: يُنشَر على
   Cloudflare Workers مع مخزن KV (مجّانًا) — راجع README.md بجانبه.

   وهو **خلَفُ وركر الفصول** (٢٠٢٦-٠٩-٠٤): كان الطالبُ يكتب اسمَه
   والمعلّمُ يحمل مفتاحًا في جهازه يضيع بمسح المتصفّح. فصار للطالب
   حسابٌ يُعرَف به، وللمعلّم حسابٌ يملك فصولَه — لا مفتاحَ يُحفَظ.

   الأبواب (كلُّها JSON، والمصادَقةُ برأس Authorization: Bearer <token>):

     POST /auth/register   {email,password,name,role,grade,teacherCode,school,area}
     POST /auth/login      {email,password}                ← {token,user}
     POST /auth/logout
     GET  /auth/me                                          ← user + classes
     POST /auth/password   {old,new}
     POST /auth/profile    {name,grade,school,area}

     🏫 وضعُ الحصّة (أمرُ المالك ٢٠٢٦-٠٩-١٣) — لا تُكتَب كلمةُ المرورِ أمام الطلّاب:
     POST /auth/class-code   (معلّمٌ بجلستِه الكاملة) ← {رمز, ثوانٍ} ستُّ خاناتٍ لمرّةٍ واحدةٍ تموت بعد عشرِ دقائق
     POST /auth/class-open   {رمز}  بلا جلسة        ← {token,user,حتى} جلسةُ حصّةٍ ساعةً واحدةً مقيَّدة
     POST /auth/class-extend (جلسةُ حصّة)            ← تمديدُ ربعِ ساعةٍ، ثلاثَ مرّاتٍ لا أكثر
     POST /auth/class-end    (الجلسةُ الكاملة)       ← إغلاقُ كلِّ جلساتِ الحصّةِ فورًا

     POST /class                       (معلّم)  {label,grade} ← {code,label}
     GET  /class/<code>                (مالكُه) ← الأعضاءُ والجولات
     POST /class/<code>/join           (طالب)
     POST /class/<code>/leave          (طالب)
     POST /class/<code>/reset          (مالكُه) {email} ← كلمةُ مرورٍ مؤقّتة

     POST /round           (أيُّ حساب) {code?,title,grade,answered,total,correct,missed}
     GET  /me/rounds                   ← آخرُ جولاتي
     GET  /me/store        (معلّم)  ← {store,at} سجلُّ التحضير كلُّه على الحساب
     PUT  /me/store        (معلّم)  {store,at} ← 200 · أو 409 ومعه الأحدث

     GET  /owner/teachers              (المالك) ← معلّموه ونشاطُهم
     GET  /owner/store?email=          (المالك) ← سجلُّ معلّمٍ **قراءةً**
     POST /auth/forgot     {email}     ← «نسيتُ كلمتي»: طلبٌ يراه المالك (الردُّ واحدٌ لا يُفشي)

     POST /owner/teacher-disable {email,disabled} · -reset {email} · -delete {email}
                                · -grades {email,grades:[10,11]} (الفارغةُ = كلُّ الصفوف)
     GET  /owner/forgotten             (المالك) ← من نسيَ كلمتَه
     GET/POST /owner/notify {url}      (المالك) ← رابطُ الإشعار (والسرُّ مقدَّمٌ إن وُضِع)
     POST /owner/banner    {text}      (المالك) ← إعلانٌ يراه كلُّ داخلٍ (والفارغُ يمحوه)
     GET  /owner/backup                (المالك) ← نسخةٌ شاملةٌ بلا أسرارٍ ولا جلسات
     GET  /owner/stats                 (المالك) ← إحصاءُ الاستعمال من الإنجازات

     🤖 POST /ai/prep     {lesson,record,fields} ← {حقول:{qeema,…}, باقٍ} — `ai.js` (Gemini)
     🛠️ POST /ai/gen      {kind:wr|mt|weak, topic, grade?, notes?} ← {حقول, باقٍ} — نماذجُ المعلّمِ بأقلِّ إدخال

     POST /note            (أيُّ حساب) {text,kind,where,grade} ← ملاحظةٌ للمالك
     POST /feedback        (بلا حساب) {text,page,questionId,questionText} ← ملاحظةُ زائر
                                       (خمسٌ في الساعةِ للزائر، والأصلُ مأذونٌ)
     GET  /owner/notes[?open=1]        (المالك بجلسته) ← الملاحظاتُ بالأحدث
     POST /owner/note-done {id,done}   (المالك) ← إغلاقُ ملاحظةٍ أو فتحُها

     GET  /admin/users?key=            (المالك — ADMIN_KEY)
     POST /admin/reset     {key,email} ← كلمةُ مرورٍ مؤقّتة
     POST /admin/role      {key,email,role}

   ⚖️ **الخصوصيّةُ أصلٌ لا زينة** — والمستخدمون قاصرون في الغالب:
   - لا يُخزَّن عن الطالب إلّا: بريدُه واسمُه وصفُّه وكلمةُ مرورٍ
     مُجزَّأةٌ (PBKDF2-SHA256 بمئة ألف دورةٍ ومِلحٍ عشوائيّ) وجولاتُه.
   - لا مُعرِّفَ جهازٍ ولا موقعَ ولا تتبُّعَ خارجَ الجولة.
   - المعلّمُ لا يرى إلّا طلّابَ فصوله، ولا يرى كلمةَ مرورٍ أبدًا —
     يُعطي كلمةً مؤقّتةً لمن نسي.
   - المعلّمون لا يُسجَّلون إلّا برمز المعلّمين (سرُّ بيئةٍ TEACHER_CODE
     يضعه المالك) — فلا يدّعي طالبٌ أنّه معلّم.
   - محاولاتُ الدخول محدودةٌ (عشرٌ في ربع ساعةٍ للبريد الواحد).
   - الجلسةُ تنتهي بعد أربعة أشهر، وما لا يُلمَس من الفصول والجولات
     يُمحى من نفسه بعد عامٍ دراسيّ.
   - والمسارُ في الشيفرة ثابتٌ لا يُقرأ من مدخلات الزائر.

   💰 **حدودُ الطبقة المجّانيّة** (KV): ألفُ كتابةٍ في اليوم. فالجولةُ
   كتابتان لا أكثر (سجلُّ الطالب وسجلُّ الفصل) ولا عدّادَ يُحدَّث معها،
   والدخولُ كتابةٌ واحدة. فصلٌ من ثلاثين طالبًا يلعب خمسَ جولاتٍ
   يوميًّا = ٣٠٠ كتابة.
   ============================================================ */

/* أصولُ المنصّة: الاسمانِ المقصودانِ أوّلًا، ثمّ **كلُّ موقعٍ على
   `onrender.com`** — لأنّ Render يُلحِقُ لاحقةً بالاسم إن كان محجوزًا
   لغيرنا، فتصير الخدمةُ `madrasa-xxxx.onrender.com` ولا يعلم بها
   الوركرُ فيردُّ الطلبَ بـCORS ويظهر للمستعمِل «تعذّر الاتصالُ
   بالخادم — تحقّقْ من الشبكة» وليست بالشبكةِ علّة.
   ⚖️ ولا يفتحُ هذا ثغرةً: الجلسةُ محمولةٌ في ترويسةِ `Authorization`
   من مخزنِ الصفحةِ لا في كعكةٍ — ولا `Allow-Credentials` ههنا أصلًا —
   وموقعٌ أجنبيٌّ لا يقرأُ مخزنَ نطاقِنا. فـCORS ليس حاجزَ الأمنِ في
   هذا الوركر، بل الرمزُ وكلمةُ السرّ. */
import { aiPrep, aiGen, aiConfig } from './ai.js';

const ALLOWED_ORIGINS = [
  'https://aldhad.almaateeq.com',           // ← منصّةُ «الضاد» على نطاقِ مالكِها (٢٠٢٦-١٢-٠١)
  'https://aldhad.vercel.app',              // عنوانُ Vercel الأصليّ
  'https://appassets.androidplatform.net',  // تطبيقُ أندرويد (WebView يخدم الملفّاتِ على هذا الأصل)
];
/* معايناتُ Vercel لفروعِ المشروعِ نفسِه وحدَها — لا كلُّ موقعٍ على vercel.app */
const ORIGIN_PATTERN = /^https:\/\/aldhad-[a-z0-9-]+-taroot67\.vercel\.app$/;
const ORIGIN_FALLBACK = ALLOWED_ORIGINS[0];
function originAllowed(o) {
  return ALLOWED_ORIGINS.indexOf(o) !== -1 || ORIGIN_PATTERN.test(o);
}

const MAX_NAME = 40;
const MAX_TITLE = 120;
const MAX_EMAIL = 120;
const MAX_MISSED = 40;
const MAX_MISSED_TEXT = 300;
const MAX_MEMBERS = 60;          // طلّابُ الفصل الواحد
const MAX_CLASSES_TEACHER = 30;
const MAX_CLASSES_STUDENT = 10;
const MAX_ROUNDS_READ = 1500;    // ما يُقرأ من سجلّ فصلٍ في طلبٍ واحد
const MAX_MY_ROUNDS = 100;
const PW_MIN = 6, PW_MAX = 72;
const PBKDF2_ITER = 100000;
const SESSION_SECONDS = 120 * 24 * 60 * 60;   // أربعةُ أشهر
/* 🏫 **وضعُ الحصّة** (أمرُ المالك ٢٠٢٦-٠٩-١٣): «إذا أردتُ دخولَ المنصّةِ
   في شاشةِ الفصلِ ولا أريد الطلبةَ أن يطّلعوا على الباسورد».
   فالرمزُ يُولَّد على هاتفِه ويُكتَب على شاشةِ الفصل: ستُّ خاناتٍ
   **لمرّةٍ واحدةٍ** تموت بعد عشرِ دقائق، والجلسةُ التي يفتحها **ساعةٌ
   مقيَّدةٌ** لا تملك إعداداتٍ ولا كلمةَ مرور. */
const CCODE_SECONDS = 10 * 60;                // عمرُ الرمزِ قبل أن يموت وحدَه
const CLASS_SECONDS = 60 * 60;                // عمرُ جلسةِ الحصّة
const CLASS_EXTEND = 15 * 60;                 // ربعُ ساعةٍ للتمديد
const CLASS_EXTEND_MAX = 3;                   // ثلاثُ تمديداتٍ لا أكثر
const YEAR_SECONDS = 400 * 24 * 60 * 60;      // عامٌ دراسيٌّ وزيادة
const LOGIN_TRIES = 10, LOGIN_WINDOW = 15 * 60;
const ROLES = ['student', 'teacher'];

/* 🚦 **حدٌّ لكلِّ عنوانٍ في ذاكرةِ الوركرِ لا في KV** (مراجعة ٢٠٢٦-١٠-١٤):
   الكتابةُ في KV ألفٌ في اليوم، فعدّادٌ يُكتَب مع كلِّ طلبٍ يأكلها —
   فالعدُّ في ذاكرةِ النسخةِ (isolate) نافذةً ثابتة. وهو حدٌّ تقريبيٌّ
   (لكلِّ نسخةٍ عدّادُها، وتُمحى بإعادةِ التشغيل) يكفي لكسرِ التخمينِ
   الآليّ. ⚖️ وبلا `CF-Connecting-IP` (تشغيلٌ محلّيٌّ أو اختبار) لا حدّ —
   فـCloudflare يضعه في كلِّ طلبٍ حقيقيّ. */
const RL = new Map();
function rlKey(req, bucket) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  return ip ? bucket + '|' + ip : '';
}
function rlBlocked(key, max, windowMs) {
  if (!key) return false;
  const e = RL.get(key);
  return !!e && Date.now() - e.t < windowMs && e.n >= max;
}
function rlHit(key, windowMs) {
  if (!key) return;
  const now = Date.now();
  if (RL.size > 5000) for (const [k, v] of RL) if (now - v.t >= windowMs) RL.delete(k);
  const e = RL.get(key);
  if (!e || now - e.t >= windowMs) RL.set(key, { n: 1, t: now });
  else e.n++;
}
/* 🔢 رمزُ الحصّةِ ستُّ خاناتٍ: أربعون محاولةً خاطئةً للعنوانِ في عشرِ دقائق،
   ثمّ يُردُّ كلُّ طلبٍ منه (الصحيحُ أيضًا — وإلّا عُرِف الصحيحُ بردِّه).
   ⚖️ أربعون لا عشر: أجهزةُ المدرسةِ كلُّها تخرج من عنوانٍ واحد، فعشرُ زلّاتٍ
   كانت تحبسُ المدرسةَ كلَّها؛ وأربعون من مليونِ رمزٍ في عمرِ الرمزِ (عشرُ دقائق)
   فرصةُ إصابةٍ ٠٫٠٠٤٪. */
const CO_FAILS = 40, CO_WINDOW = 10 * 60 * 1000;
/* 🚪 الدخولُ والتسجيلُ و«نسيتُ»: حدٌّ للعنوانِ في عشرِ دقائق **قبل أيِّ
   كتابةٍ في KV** — فلا يُغرَقُ المخزنُ بعدّاداتِ المحاولاتِ وطلباتِ
   الاستعادة. ⚖️ وطلّابُ المدرسةِ يخرجون من عنوانٍ واحد (شبكةُ المدرسة)،
   ففصلٌ من ثلاثين يدخل أو يسجّل معًا — فالدخولُ والتسجيلُ ستّون، و«نسيتُ» عشرون. */
const AUTH_WINDOW = 10 * 60 * 1000;
const AUTH_MAX = { login: 60, register: 60, forgot: 20 };
function authLimited(req, which, origin) {
  const k = rlKey(req, which);
  if (rlBlocked(k, AUTH_MAX[which], AUTH_WINDOW)) return err('طلباتٌ كثيرةٌ من هذا الجهاز — انتظرْ عشرَ دقائق ثمّ أعِدْ', 429, origin);
  rlHit(k, AUTH_WINDOW);
  return null;
}

/* ---------- أدواتٌ عامّة ---------- */
function cors(origin) {
  const allow = originAllowed(origin) ? origin : ORIGIN_FALLBACK;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors(origin)),
  });
}
const err = (msg, status, origin) => json({ خطأ: msg }, status, origin);

/* رمزُ الفصل: بلا ما يلتبس (0/O · 1/I/l) — يُملى صوتًا في الفصل */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function code(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  let s = '';
  for (let i = 0; i < n; i++) s += ALPHABET[a[i] % ALPHABET.length];
  return s;
}
function hex(bytes) { return [...bytes].map(b => b.toString(16).padStart(2, '0')).join(''); }
function token() { const a = new Uint8Array(32); crypto.getRandomValues(a); return hex(a); }

/* تنقيةُ ما يكتبه الزائر: تُنزَع محارفُ التحكّم ويُقصَر الطول */
function clip(v, n) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, n);
}
function normEmail(v) { return clip(v, MAX_EMAIL).toLowerCase(); }
function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }
function gradeOf(v) { const g = parseInt(v, 10); return g >= 1 && g <= 12 ? g : 0; }

/* مقارنةٌ ثابتةُ الزمن — فلا يُستدلّ على السرّ بفارق التوقيت */
function same(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* ---------- كلمةُ المرور: PBKDF2-SHA256 ---------- */
async function derive(password, saltHex, iter) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return hex(new Uint8Array(bits));
}
async function hashPassword(password) {
  const s = new Uint8Array(16); crypto.getRandomValues(s);
  const salt = hex(s);
  return { salt, iter: PBKDF2_ITER, hash: await derive(password, salt, PBKDF2_ITER) };
}
async function checkPassword(user, password) {
  if (!user || !user.salt || !user.hash) return false;
  const h = await derive(password, user.salt, user.iter || PBKDF2_ITER);
  return same(h, user.hash);
}

/* ---------- المخزن ---------- */
const K = {
  user: e => 'u:' + e,
  session: t => 's:' + t,
  cls: c => 'c:' + c,
  round: (c, ts) => 'r:' + c + ':' + ts,
  mine: (e, ts) => 'p:' + e + ':' + ts,
  tries: e => 'l:' + e,
  req: e => 'q:' + e,          // طلبُ معلّمٍ معلَّقٌ بانتظارِ المالك
  store: e => 'd:' + e,        // سجلُّ المعلّم (FrsanStore) لقطةً واحدة
  forgot: e => 'w:' + e,       // «نسيتُ كلمتي» — طلبُ استعادةٍ يراه المالك
  fbRate: h => 'fb:' + h,      // عدّادُ ملاحظاتِ زائرٍ في الساعة (بصمةٌ لا عنوان)
  ccode: c => 'cc:' + c,       // رمزُ حصّةٍ لمرّةٍ واحدة
  cgen: e => 'cg:' + e,        // جيلُ جلساتِ حصّةِ معلّمٍ — أثرٌ قديمٌ يُقرأ ولا يُكتَب
  ccut: e => 'cx:' + e,        // قطعُ جلساتِ الحصّة: ما فُتِح قبل هذا الوقتِ يسقط
};
async function getJSON(env, key) { const v = await env.FRSAN_MADRASA.get(key); return v ? JSON.parse(v) : null; }
async function putJSON(env, key, obj, ttl) {
  const opts = ttl ? { expirationTtl: ttl } : undefined;
  await env.FRSAN_MADRASA.put(key, JSON.stringify(obj), opts);
}

/* ما يُعاد عن المستخدم إلى المتصفّح — لا مِلحَ ولا تجزئة */
function publicUser(u, env) {
  const o = { email: u.email, name: u.name, role: u.role, grade: u.grade || 0, classes: u.classes || [], created: u.created };
  /* مدرسةُ المعلّمِ ومنطقتُه: تُطلَب مرّةً عند التسجيلِ وتُعدَّل من
     إعداداتِ حسابِه، فلا يكتبها في كلِّ ورقةٍ يطبعها (أمرُ المالك
     ٢٠٢٦-٠٩-١٠). وهي بيانُ ترويسةٍ لا سرّ. */
  if (u.school) o.school = u.school;
  if (u.area) o.area = u.area;
  if (u.grades && u.grades.length) o.grades = u.grades;   // فارغةٌ = كلُّ الصفوف
  if (env && isOwner(u, env)) o.owner = true;
  return o;
}
/* المالكُ: صاحبُ البريدِ في السرِّ `OWNER_EMAIL` — يرى طلباتِ المعلّمين
   ويوافق من حسابِه العاديّ بلا مفتاحٍ يكتبه في كلِّ مرّة. */
function isOwner(u, env) {
  return !!(u && env && env.OWNER_EMAIL && same(u.email, normEmail(env.OWNER_EMAIL)));
}
/* ---------- الصفوفُ المأذونة (٢٠٢٦-٠٩-١٠) ----------
   ⚖️ **والأصلُ الإذنُ لا المنع**: `grades` فارغةٌ أو غائبةٌ = **كلُّ
   الصفوف**، فالمعلّمُ يعمل كما كان ما لم يحصرْه المالكُ عمدًا. فلا
   ينكسر حسابٌ قائمٌ بإضافةِ الحقل، ولا يُغلَق بابٌ بسهوٍ في ترقية. */
function gradeAllowed(u, g) {
  const list = (u && u.grades) || [];
  if (!list.length) return true;
  return list.indexOf(+g) !== -1;
}
function normGrades(v) {
  if (!Array.isArray(v)) return null;
  const out = [];
  v.forEach(x => { const g = gradeOf(x); if (g && out.indexOf(g) === -1) out.push(g); });
  return out.sort((a, b) => a - b);
}
async function classesWithLabels(env, codes) {
  const out = [];
  for (const c of codes || []) {
    const m = await getJSON(env, K.cls(c));
    if (m) out.push({ code: c, label: m.label, grade: m.grade || 0, teacher: m.teacherName || '' });
  }
  return out;
}

async function readBody(req) { try { return await req.json(); } catch (e) { return null; } }

/* ============================================================
   🔑 التحقّقُ من الجلسة — **ويُبيَّن سببُ الردّ**
   ============================================================
   شكوى المالك ٢٠٢٦-٠٩-١٥: «في الحصّةِ الثانيةِ ولّدتُ رمزًا جديدًا
   وأدخلتُه ففتحَ مدّةَ ثانيةٍ ثمّ رجعَ لصفحةِ تسجيلِ الدخول، فأعدتُ
   المحاولةَ ثلاثَ مرّاتٍ بأكوادٍ جديدةٍ لكن نفسُ المشكلة».

   **والعلّةُ في المقابلةِ لا في الرمز**: كانت جلسةُ الحصّةِ تحمل
   **رقمَ جيلٍ** (`cgen`) يُقابَل بما في المخزنِ مقابلةَ تساوٍ صارمة
   (`gen !== g`) — ومخزنُ KV **متأخِّرُ الاتّساق**: يُخبِّئ القراءةَ
   نحوَ دقيقة. فمن أغلقَ جلساتِ الحصّةِ من هاتفِه (`class-end` يرفع
   الجيل) ثمّ فتحَ حصّةً جديدةً فورًا، قرأَ `class-open` جيلًا **قديمًا**
   فوسمَ به الجلسةَ الجديدة، ثمّ قرأَ الطلبُ التالي الجيلَ **الجديدَ**
   فاختلفا — فسقطت جلسةٌ عمرُها ثانية. **وثلاثُ محاولاتٍ في دقيقةٍ
   واحدةٍ تقع كلُّها في نافذةِ التخبئةِ نفسِها** فتخفق كلُّها.

   ✅ **فصار القطعُ بالوقتِ لا بالعدد**: `class-end` يكتب لحظةَ القطع،
   والجلسةُ تحمل لحظةَ فتحِها، فتسقط **إن فُتِحت قبل القطع**. وأثرُ
   التأخّرِ حينئذٍ ينقلب إلى الجهةِ السليمة: القراءةُ المتأخّرةُ تعطي
   قطعًا **أقدمَ**، والجلسةُ الجديدةُ أحدثُ منه على كلِّ حال — فلا
   تسقط. وما فُتِح قبلَه يسقط متى بلغَتْه القراءة.
   ⚖️ **والجيلُ يبقى مقروءًا** للجلساتِ التي وُسِمت به قبل هذا التغيير،
   فلا تنكسر جلسةٌ قائمة.

   ⚑ **ويُملأ `why` بسببِ الردّ** — فشاشةُ الفصلِ كانت ترتدُّ إلى
   الدخولِ صامتةً فلا يدري المعلّمُ أطالتِ المدّةُ أم أُغلِقت من هاتفِه. */
async function auth(req, env, why) {
  const no = (r) => { if (why) why.r = r; return null; };
  const h = req.headers.get('Authorization') || '';
  const m = /^Bearer\s+([a-f0-9]{64})$/.exec(h);
  if (!m) return null;
  const raw = await env.FRSAN_MADRASA.get(K.session(m[1]));
  if (!raw) return no('انتهت الجلسة — سجِّلِ الدخولَ من جديد');
  /* 🏫 **وقيمةُ الجلسةِ بريدٌ أو سجلّ**: الجلسةُ الكاملةُ بريدٌ نصًّا كما
     كانت (فلا تنكسر جلسةٌ قائمة)، وجلسةُ الحصّةِ سجلٌّ `{e,k,x,g}` —
     بريدٌ وصنفٌ ومنتهًى وجيل. */
  let email = raw, kind = 'full', until = 0, gen = 0, at = 0;
  if (raw.charAt(0) === '{') {
    let o = null; try { o = JSON.parse(raw); } catch (e) { return null; }
    if (!o || !o.e) return null;
    email = o.e; kind = o.k || 'full'; until = +o.x || 0; gen = +o.g || 0; at = +o.at || 0;
  }
  const u = await getJSON(env, K.user(email));
  /* الموقوفُ لا يبقى داخلًا بجلسةٍ قديمة — الإيقافُ يقع الآن لا عند
     انتهاء جلستِه بعد أربعة أشهر. */
  if (u && u.disabled) return no('الحسابُ موقوف — راجِعِ المسؤول');
  if (!u) return no('انتهت الجلسة — سجِّلِ الدخولَ من جديد');
  /* ⛔ **وجيلٌ أقدمُ جلسةٌ مغلقة**: «أغلقْ جلساتِ الحصّةِ الآن» يرفع
     الجيلَ، فتسقط كلُّ جلسةٍ حملت جيلًا قبلَه ولو بقيَ عمرُها. */
  if (kind === 'class') {
    if (until && Date.now() > until) return no('انتهت مدّةُ الحصّة — ولِّدْ رمزًا جديدًا من هاتفك');
    if (at) {
      const cut = parseInt(await env.FRSAN_MADRASA.get(K.ccut(email)) || '0', 10);
      if (cut && at <= cut) return no('أُغلِقت جلساتُ الحصّةِ من هاتفِ المعلّم — ولِّدْ رمزًا جديدًا');
    } else {
      /* جلسةٌ قديمةٌ وُسِمت بالجيلِ قبل تغييرِ ٢٠٢٦-٠٩-١٥ */
      const g = parseInt(await env.FRSAN_MADRASA.get(K.cgen(email)) || '0', 10);
      if (gen !== g) return no('أُغلِقت جلساتُ الحصّةِ من هاتفِ المعلّم — ولِّدْ رمزًا جديدًا');
    }
  }
  return { user: u, token: m[1], kind: kind, until: until, gen: gen, at: at };
}
async function newSession(env, email) {
  const t = token();
  await env.FRSAN_MADRASA.put(K.session(t), email, { expirationTtl: SESSION_SECONDS });
  return t;
}

/* ---------- 🏫 وضعُ الحصّة ---------- */
/* رمزٌ من ستِّ خاناتٍ يُملى على شاشةِ الفصل: أرقامٌ لا حروفٌ لأنّه
   يُكتَب بلوحةِ مفاتيحِ الحاسوبِ عجلًا، ولا يُخزَّن في الإعداداتِ
   سلفًا — يُولَّد لحظةَ الحاجةِ ويموت بعد عشرِ دقائقَ أو باستعمالِه. */
function digits(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  let s = '';
  for (let i = 0; i < n; i++) s += String(a[i] % 10);
  return s;
}
async function classCode(a, env, origin) {
  if (a.kind !== 'full') return err('جلسةُ الحصّةِ لا تُولِّد رمزًا', 403, origin);
  if (a.user.role !== 'teacher') return err('هذا البابُ للمعلّمين', 403, origin);
  let c = '';
  for (let i = 0; i < 5; i++) {
    c = digits(6);
    if (!(await env.FRSAN_MADRASA.get(K.ccode(c)))) break;
    c = '';
  }
  if (!c) return err('تعذّر توليدُ رمزٍ — أعِدِ المحاولة', 503, origin);
  await putJSON(env, K.ccode(c), { e: a.user.email, at: Date.now() }, CCODE_SECONDS);
  return json({ رمز: c, ثوانٍ: CCODE_SECONDS }, 200, origin);
}
async function classOpen(req, env, origin) {
  const b = await readBody(req);
  const c = clip(b && b.رمز, 8).replace(/\D/g, '');
  if (c.length !== 6) return err('الرمزُ ستُّ خاناتٍ', 400, origin);
  const rk = rlKey(req, 'co');
  if (rlBlocked(rk, CO_FAILS, CO_WINDOW)) return err('محاولاتٌ خاطئةٌ كثيرة — انتظرْ عشرَ دقائق', 429, origin);
  const rec = await getJSON(env, K.ccode(c));
  if (!rec || !rec.e) { rlHit(rk, CO_WINDOW); return err('رمزٌ غيرُ صالحٍ أو انتهى', 401, origin); }
  /* ⛔ **لمرّةٍ واحدةٍ حقًّا**: يُمحى قبل أن تُفتَح الجلسة، فمن صوّره
     بهاتفِه لم يُدرِكْ به شيئًا. */
  await env.FRSAN_MADRASA.delete(K.ccode(c));
  const u = await getJSON(env, K.user(rec.e));
  if (!u || u.disabled || u.pending) return err('الحسابُ غيرُ متاح', 403, origin);
  /* ⏱️ `at` لحظةُ الفتح — وعليها وحدَها يقع القطع (انظر `auth`).
     ⚖️ **وتُرفَع فوق آخرِ قطعٍ معلوم**: فلو وقعَ القطعُ والفتحُ في الجزءِ
     نفسِه من الثانية بقيَتِ الجديدةُ، ولو تأخّرت قراءةُ القطعِ فلحظةُ
     الساعةِ أكبرُ منه على كلِّ حال — فلا تسقط جلسةٌ فُتِحت بعدَه. */
  const cut0 = parseInt(await env.FRSAN_MADRASA.get(K.ccut(rec.e)) || '0', 10);
  const now = Math.max(Date.now(), cut0 + 1);
  const until = now + CLASS_SECONDS * 1000;
  const t = token();
  await putJSON(env, K.session(t), { e: rec.e, k: 'class', x: until, at: now, n: 0 }, CLASS_SECONDS + 60);
  const pu = publicUser(u, env);
  pu.classes = await classesWithLabels(env, u.classes);
  return json({ token: t, user: pu, حصّة: true, حتى: until }, 200, origin);
}
async function classExtend(a, env, origin) {
  if (a.kind !== 'class') return err('هذه ليست جلسةَ حصّة', 400, origin);
  const raw = await env.FRSAN_MADRASA.get(K.session(a.token));
  let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { o = null; }
  if (!o) return err('انتهت الجلسة', 401, origin);
  const n = (+o.n || 0) + 1;
  if (n > CLASS_EXTEND_MAX) return err('بلغتَ حدَّ التمديد — أغلقْ وافتحْ حصّةً جديدة', 429, origin);
  o.n = n;
  o.x = Date.now() + CLASS_EXTEND * 1000;
  await putJSON(env, K.session(a.token), o, CLASS_EXTEND + 60);
  return json({ تم: true, حتى: o.x, تمديدات: n }, 200, origin);
}
async function classEnd(a, env, origin) {
  if (a.kind !== 'full') return err('جلسةُ الحصّةِ لا تُغلِق غيرَها', 403, origin);
  /* ✂️ لحظةُ القطع: كلُّ جلسةِ حصّةٍ فُتِحت قبلَها تسقط، وما بعدَها يبقى */
  await env.FRSAN_MADRASA.put(K.ccut(a.user.email), String(Date.now()), { expirationTtl: YEAR_SECONDS });
  /* والجيلُ يُرفَع أيضًا لأجلِ جلساتٍ قديمةٍ لا تحمل `at` */
  const g = parseInt(await env.FRSAN_MADRASA.get(K.cgen(a.user.email)) || '0', 10);
  await env.FRSAN_MADRASA.put(K.cgen(a.user.email), String(g + 1), { expirationTtl: YEAR_SECONDS });
  return json({ تم: true }, 200, origin);
}

/* ---------- الحسابات ---------- */
async function register(req, env, origin, ctx) {
  const lim = authLimited(req, 'register', origin); if (lim) return lim;
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const email = normEmail(b.email);
  const password = String(b.password == null ? '' : b.password);
  const name = clip(b.name, MAX_NAME);
  let role = ROLES.indexOf(b.role) !== -1 ? b.role : 'student';
  const grade = gradeOf(b.grade);
  if (!validEmail(email)) return err('البريدُ غيرُ سليم', 400, origin);
  if (password.length < PW_MIN || password.length > PW_MAX) return err('كلمةُ المرور بين ' + PW_MIN + ' و' + PW_MAX + ' محرفًا', 400, origin);
  if (!name) return err('الاسمُ مطلوب', 400, origin);
  /* المعلّمُ على بابَين (أمرُ المالك ٢٠٢٦-٠٩-٠٩): رمزُ المعلّمين إن كان
     معه فيُفعَّل فورًا، وإلّا **طلبٌ معلَّقٌ** يراه المالكُ ويوافق عليه
     — فلا يُوزَّع الرمزُ على أحد. والرمزُ الخاطئُ يُرفَض لا يُعلَّق. */
  let pending = false;
  if (role === 'teacher') {
    const tc = clip(b.teacherCode, 80);
    if (tc) {
      if (!env.TEACHER_CODE || !same(tc, env.TEACHER_CODE)) return err('رمزُ المعلّمين غيرُ صحيح', 403, origin);
    } else pending = true;
  } else if (!grade) return err('اختر صفَّك', 400, origin);
  const old = await getJSON(env, K.user(email));
  if (old) return err(old.pending ? 'طلبُك مسجَّلٌ من قبل وبانتظارِ موافقةِ المالك' : 'هذا البريدُ مسجَّلٌ من قبل — ادخلْ به', 409, origin);

  const pw = await hashPassword(password);
  const user = { email, name, role, grade: role === 'teacher' ? 0 : grade, salt: pw.salt, iter: pw.iter, hash: pw.hash,
                 classes: [], created: new Date().toISOString() };
  /* تُطلَبانِ من المعلّمِ عند تسجيلِه فتملآنِ ترويسةَ أوراقِه بعدُ */
  if (role === 'teacher') {
    const school = clip(b.school, MAX_TITLE), area = clip(b.area, MAX_TITLE);
    if (school) user.school = school;
    if (area) user.area = area;
  }
  if (pending) {
    user.pending = true;
    await putJSON(env, K.user(email), user);
    await putJSON(env, K.req(email), { email, name, created: user.created });
    notifyOwner(env, ctx, 'فرسان العربية — طلبُ معلّمٍ جديد: ' + name + ' <' + email + '>. وافقْ عليه من «👥 صفّي» ← «🔑 طلباتُ المعلّمين».');
    return json({ تم: true, pending: true, رسالة: 'وصل طلبُك — يُفعَّل حسابُك بعد موافقةِ المالك، ثمّ ادخلْ ببريدك وكلمتك' }, 202, origin);
  }
  await putJSON(env, K.user(email), user);
  const t = await newSession(env, email);
  return json({ token: t, user: publicUser(user, env) }, 200, origin);
}

/* إشعارُ المالك بطلبٍ جديد: `NOTIFY_URL` سرٌّ اختياريٌّ يُنشَر إليه نصٌّ
   بـPOST — يصلح لـntfy.sh (تطبيقٌ مجّانيٌّ يدفع الإشعارَ إلى الهاتف)
   أو أيِّ رابطِ webhook يقبل نصًّا. وبلا الرابطِ يرى المالكُ الطلباتِ في
   «صفّي» حين يدخل. والإخفاقُ صامتٌ — لا يُعطِّل التسجيل. */
function notifyOwner(env, ctx, text) {
  const p = notifyUrl(env).then(u => {
    if (!u) return;
    return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: text });
  }).catch(() => {});
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
}

async function login(req, env, origin) {
  const lim = authLimited(req, 'login', origin); if (lim) return lim;
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const email = normEmail(b.email);
  const password = String(b.password == null ? '' : b.password);
  if (!validEmail(email) || !password) return err('البريدُ وكلمةُ المرور مطلوبان', 400, origin);

  const tries = parseInt(await env.FRSAN_MADRASA.get(K.tries(email)) || '0', 10);
  if (tries >= LOGIN_TRIES) return err('محاولاتٌ كثيرة — انتظر ربعَ ساعة', 429, origin);

  const user = await getJSON(env, K.user(email));
  if (!(await checkPassword(user, password))) {
    await env.FRSAN_MADRASA.put(K.tries(email), String(tries + 1), { expirationTtl: LOGIN_WINDOW });
    return err('البريدُ أو كلمةُ المرور غيرُ صحيح', 401, origin);
  }
  if (tries) await env.FRSAN_MADRASA.delete(K.tries(email));
  if (user.pending) return json({ خطأ: 'حسابُك بانتظارِ موافقةِ المالك — يُفعَّل بعدها وتدخل', pending: true }, 403, origin);
  /* الموقوفُ يُمنَع بعد التحقّقِ من كلمتِه لا قبلَه — فلا يُستدلُّ بالردِّ
     على وجودِ الحساب. وهو **إيقافٌ لا حذف**: سجلُّه باقٍ ويعود بفكِّه. */
  if (user.disabled) return json({ خطأ: 'حسابُك موقوفٌ — راجِعْ مديرَ المنصّة', disabled: true }, 403, origin);
  const t = await newSession(env, email);
  /* آخرُ دخولٍ: يراه المالكُ في لوحته فيعرف من انقطع. كتابةٌ واحدةٌ مع
     الدخولِ نفسِه (لا عدّادَ يُحدَّث في كلِّ طلب) — والدخولُ كتابةٌ أصلًا. */
  user.lastLogin = new Date().toISOString();
  await putJSON(env, K.user(email), user);
  const u = publicUser(user, env);
  u.classes = await classesWithLabels(env, user.classes);
  return json(await withBanner(env, { token: t, user: u, مؤقّتة: !!user.temp }), 200, origin);
}

/* الإعلانُ يُحمَل مع الحساب — فلا طلبَ شبكةٍ زائدٌ في كلِّ فتحة */
async function withBanner(env, out) {
  const b = await getJSON(env, 'x:banner');
  if (b && b.text) out.banner = b;
  return out;
}

async function me(a, env, origin) {
  const u = publicUser(a.user, env);
  u.classes = await classesWithLabels(env, a.user.classes);
  return json(await withBanner(env, { user: u, مؤقّتة: !!a.user.temp }), 200, origin);
}

async function logout(a, env, origin) {
  await env.FRSAN_MADRASA.delete(K.session(a.token));
  return json({ تم: true }, 200, origin);
}

async function changePassword(req, a, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const nw = String(b.new == null ? '' : b.new);
  if (!(await checkPassword(a.user, String(b.old == null ? '' : b.old)))) return err('كلمةُ المرور الحاليّة غيرُ صحيحة', 401, origin);
  if (nw.length < PW_MIN || nw.length > PW_MAX) return err('كلمةُ المرور بين ' + PW_MIN + ' و' + PW_MAX + ' محرفًا', 400, origin);
  const pw = await hashPassword(nw);
  Object.assign(a.user, pw); delete a.user.temp;
  await putJSON(env, K.user(a.user.email), a.user);
  return json({ تم: true }, 200, origin);
}

async function profile(req, a, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const name = clip(b.name, MAX_NAME);
  if (name) a.user.name = name;
  if (a.user.role === 'student' && gradeOf(b.grade)) a.user.grade = gradeOf(b.grade);
  /* المدرسةُ والمنطقة: يبدّلهما المعلّمُ من إعداداتِ حسابِه (نُقِل أو
     تبدّلت مدرستُه)، والفراغُ يمحوهما — وهو تبديلٌ مقصودٌ لا سهو. */
  if (a.user.role === 'teacher') {
    if (b.school !== undefined) { const v = clip(b.school, MAX_TITLE); if (v) a.user.school = v; else delete a.user.school; }
    if (b.area !== undefined) { const v = clip(b.area, MAX_TITLE); if (v) a.user.area = v; else delete a.user.area; }
  }
  await putJSON(env, K.user(a.user.email), a.user);
  return json({ user: publicUser(a.user, env) }, 200, origin);
}

/* كلمةٌ مؤقّتةٌ لمن نسي — يُعطيها معلّمُه أو المالك، ويُطلَب تغييرُها */
async function setTempPassword(env, user) {
  const temp = code(8);
  const pw = await hashPassword(temp);
  Object.assign(user, pw, { temp: true });
  await putJSON(env, K.user(user.email), user);
  return temp;
}

/* ---------- الفصول ---------- */
async function createClass(req, a, env, origin) {
  if (a.user.role !== 'teacher') return err('فتحُ الفصول للمعلّمين', 403, origin);
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const label = clip(b.label, MAX_TITLE);
  if (!label) return err('اسمُ الفصل مطلوب', 400, origin);
  /* الصفوفُ المأذونة: إن حصرَها المالكُ لم يفتحْ فصلًا في غيرها */
  const g = gradeOf(b.grade);
  if (!gradeAllowed(a.user, g)) return err('لم يُؤذَنْ لك في هذا الصفّ — راجِعْ مديرَ المنصّة', 403, origin);
  if ((a.user.classes || []).length >= MAX_CLASSES_TEACHER) return err('بلغتَ الحدَّ الأعلى من الفصول', 429, origin);

  let c = '';
  for (let i = 0; i < 4; i++) {
    const cand = code(i < 3 ? 6 : 8);
    if (!(await env.FRSAN_MADRASA.get(K.cls(cand)))) { c = cand; break; }
  }
  if (!c) return err('تعذّر توليدُ رمزٍ — أعدِ المحاولة', 503, origin);

  const meta = { code: c, label, grade: gradeOf(b.grade), teacher: a.user.email, teacherName: a.user.name,
                 created: new Date().toISOString(), members: [] };
  await putJSON(env, K.cls(c), meta, YEAR_SECONDS);
  a.user.classes = (a.user.classes || []).concat([c]);
  await putJSON(env, K.user(a.user.email), a.user);
  return json({ code: c, label, grade: meta.grade }, 200, origin);
}

async function joinClass(c, a, env, origin) {
  if (a.user.role !== 'student') return err('الانضمامُ للطلّاب', 403, origin);
  const meta = await getJSON(env, K.cls(c));
  if (!meta) return err('لا فصلَ بهذا الرمز', 404, origin);
  const mine = a.user.classes || [];
  if (mine.indexOf(c) === -1) {
    if (mine.length >= MAX_CLASSES_STUDENT) return err('بلغتَ الحدَّ الأعلى من الصفوف', 429, origin);
    if ((meta.members || []).length >= MAX_MEMBERS) return err('امتلأ الفصل', 429, origin);
    meta.members = (meta.members || []).concat([{ email: a.user.email, name: a.user.name, since: new Date().toISOString() }]);
    await putJSON(env, K.cls(c), meta, YEAR_SECONDS);
    a.user.classes = mine.concat([c]);
    await putJSON(env, K.user(a.user.email), a.user);
  }
  return json({ code: c, label: meta.label, grade: meta.grade || 0, teacher: meta.teacherName || '' }, 200, origin);
}

async function leaveClass(c, a, env, origin) {
  const mine = a.user.classes || [];
  if (mine.indexOf(c) === -1) return json({ تم: true }, 200, origin);
  a.user.classes = mine.filter(x => x !== c);
  await putJSON(env, K.user(a.user.email), a.user);
  const meta = await getJSON(env, K.cls(c));
  if (meta && meta.members) {
    meta.members = meta.members.filter(m => m.email !== a.user.email);
    await putJSON(env, K.cls(c), meta, YEAR_SECONDS);
  }
  return json({ تم: true }, 200, origin);
}

async function ownedClass(c, a, env, origin) {
  const meta = await getJSON(env, K.cls(c));
  if (!meta) return { res: err('لا فصلَ بهذا الرمز', 404, origin) };
  if (a.user.role !== 'teacher' || meta.teacher !== a.user.email) return { res: err('ليس هذا فصلَك', 403, origin) };
  return { meta };
}

async function listRounds(env, prefix, max) {
  const out = [];
  let cursor;
  do {
    const page = await env.FRSAN_MADRASA.list({ prefix, cursor, limit: 1000 });
    for (const k of page.keys) { out.push(k.name); if (out.length >= max) break; }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && out.length < max);
  out.sort();                                   // المفتاحُ يبدأ بالوقت فيرتّب زمنًا
  const rows = [];
  for (const name of out.slice(-max)) {
    const v = await getJSON(env, name);
    if (v) rows.push(v);
  }
  rows.reverse();                               // الأحدثُ أوّلًا
  return rows;
}

async function readClass(c, a, env, origin) {
  const o = await ownedClass(c, a, env, origin);
  if (o.res) return o.res;
  const rounds = await listRounds(env, 'r:' + c + ':', MAX_ROUNDS_READ);
  return json({
    code: c, label: o.meta.label, grade: o.meta.grade || 0, created: o.meta.created,
    members: o.meta.members || [], rounds,
  }, 200, origin);
}

async function resetInClass(c, req, a, env, origin) {
  const o = await ownedClass(c, a, env, origin);
  if (o.res) return o.res;
  const b = await readBody(req);
  const email = normEmail(b && b.email);
  if (!(o.meta.members || []).some(m => m.email === email)) return err('ليس هذا الطالبُ في فصلك', 404, origin);
  const u = await getJSON(env, K.user(email));
  if (!u) return err('لا حسابَ بهذا البريد', 404, origin);
  const temp = await setTempPassword(env, u);
  return json({ email, مؤقّتة: temp }, 200, origin);
}

/* ---------- الجولات ---------- */
let seq = 0;
const num = v => { const x = parseInt(v, 10); return isFinite(x) && x >= 0 && x <= 9999 ? x : 0; };

async function addRound(req, a, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const c = clip(b.code, 8).toUpperCase();
  const rec = {
    email: a.user.email, name: a.user.name,
    title: clip(b.title, MAX_TITLE), grade: clip(b.grade, MAX_TITLE),
    answered: num(b.answered), total: num(b.total), correct: num(b.correct),
    at: new Date().toISOString(),
    /* مواطنُ الضعف: ميدانُ السؤال ونصُّه لا غير */
    missed: Array.isArray(b.missed) ? b.missed.slice(0, MAX_MISSED).map(m => ({
      field: clip(m && m.field, MAX_TITLE), q: clip(m && m.q, MAX_MISSED_TEXT),
    })) : [],
  };
  if (rec.correct > rec.answered) rec.correct = rec.answered;
  /* المفتاحُ يبدأ بالوقت فيُرتَّب زمنًا؛ وعدّادٌ بعده يفصل جولتين في
     الملّي ثانية نفسِها (في المعزل الواحد)، ثمّ أربعةُ محارفَ عشوائيّة. */
  const ts = rec.at + ':' + String(seq++ % 10000).padStart(4, '0') + ':' + code(4);
  await putJSON(env, K.mine(a.user.email, ts), rec, YEAR_SECONDS);
  let sent = false;
  if (c && (a.user.classes || []).indexOf(c) !== -1) {
    rec.code = c;
    await putJSON(env, K.round(c, ts), rec, YEAR_SECONDS);
    sent = true;
  }
  return json({ تم: true, صفّ: sent }, 200, origin);
}

async function myRounds(a, env, origin) {
  const rounds = await listRounds(env, 'p:' + a.user.email + ':', MAX_MY_ROUNDS);
  return json({ rounds }, 200, origin);
}

/* ---------- سجلُّ المعلّم على حسابه (أمرُ المالك ٢٠٢٦-٠٩-١٠) ----------
   «احفظِ البياناتِ على حسابهم لا على جهازهم»: سجلُّ `FrsanStore` كلُّه
   (الفصولُ والطلّابُ والتحضيرُ والتشخيصُ والإنجازات) لقطةٌ واحدةٌ في
   مفتاحٍ واحدٍ `d:<email>` — لا مفتاحَ لكلِّ سجلٍّ، فالكتابةُ في KV
   محدودةٌ (ألفٌ يوميًّا في الطبقة المجّانيّة) واللقطةُ الواحدةُ تكفي:
   المتصفّحُ يُرجئ الرفعَ ثوانيَ بعد آخرِ تغييرٍ فيجمعه.

   ⚖️ **الأحدثُ يغلب**: كلُّ لقطةٍ تحمل `at` (وقتَ آخرِ حفظٍ في الجهاز).
   فـ`PUT` بلقطةٍ أقدمَ من المحفوظةِ يُردُّ بـ409 ومعه المحفوظةُ — فيأخذها
   المتصفّحُ ولا يمحو الأحدثَ بالأقدم (جهازانِ للمعلّمِ نفسِه). ولا
   دمجَ على مستوى السجلّ: معلّمٌ واحدٌ لا يعمل على جهازَين في الثانيةِ
   نفسِها، والدمجُ الحقيقيُّ يُبنى إن احتيج (كلُّ سجلٍّ يحمل `rev`).

   والحدُّ: KV يقبل ٢٥ م.ب للقيمة، وlocalStorage نفسُه ≈٥ م.ب، فالسقفُ
   هنا ٤ م.ب — أوسعُ ممّا يحمله المتصفّحُ أصلًا. */
const STORE_MAX = 4 * 1024 * 1024;
const STORE_SKEW = 10 * 60 * 1000;   // سماحُ ساعةِ الجهازِ في المستقبل
async function getStore(a, env, origin) {
  const raw = await env.FRSAN_MADRASA.get(K.store(a.user.email));
  if (!raw) return json({ store: null, at: null }, 200, origin);
  return new Response(raw, { status: 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors(origin)) });
}
async function putStore(req, a, env, origin) {
  if (a.user.role !== 'teacher') return err('سجلُّ التحضيرِ للمعلّمين', 403, origin);
  const text = await req.text().catch(() => '');
  if (text.length > STORE_MAX) return err('السجلُّ أكبرُ من الحدّ (٤ م.ب)', 413, origin);
  let b; try { b = JSON.parse(text); } catch (e) { return err('طلبٌ غيرُ مقروء', 400, origin); }
  if (!b || typeof b.store !== 'object' || !b.store || typeof b.at !== 'string' || !b.at) return err('اللقطةُ ناقصة: store و at', 400, origin);
  /* ⏱️ **ساعةُ الخادمِ هي الحَكَم**: لقطةٌ وقتُها بعد عشرِ دقائقَ فأكثر
     (ساعةُ جهازٍ متقدّمةٌ أو عبث) تُردُّ إلى «الآن» — وإلّا غلبت كلَّ
     حفظٍ صادقٍ بعدها فرُدَّ بـ409 حتى يحين وقتُها. */
  const atMs = Date.parse(b.at);
  if (isFinite(atMs) && atMs > Date.now() + STORE_SKEW) b.at = new Date().toISOString();
  const cur = await getJSON(env, K.store(a.user.email));
  if (cur && cur.at && cur.at > b.at) return json({ خطأ: 'على الخادمِ لقطةٌ أحدث', store: cur.store, at: cur.at }, 409, origin);
  const rec = { store: b.store, at: b.at, saved: new Date().toISOString() };
  await env.FRSAN_MADRASA.put(K.store(a.user.email), JSON.stringify(rec));
  return json({ تم: true, at: rec.at, saved: rec.saved }, 200, origin);
}

/* ---------- المالك ---------- */
function adminOK(env, key) { return !!env.ADMIN_KEY && same(clip(key, 200), env.ADMIN_KEY); }

async function adminUsers(env, origin) {
  const out = [];
  let cursor;
  do {
    const page = await env.FRSAN_MADRASA.list({ prefix: 'u:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const u = await getJSON(env, k.name);
      if (u) out.push({ email: u.email, name: u.name, role: u.role, grade: u.grade || 0, classes: (u.classes || []).length, created: u.created, pending: !!u.pending });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && out.length < 5000);
  return json({ users: out }, 200, origin);
}

async function adminReset(req, env, origin) {
  const b = await readBody(req);
  if (!b || !adminOK(env, b.key)) return err('غيرُ مأذون', 403, origin);
  const u = await getJSON(env, K.user(normEmail(b.email)));
  if (!u) return err('لا حسابَ بهذا البريد', 404, origin);
  const temp = await setTempPassword(env, u);
  return json({ email: u.email, مؤقّتة: temp }, 200, origin);
}

async function adminRole(req, env, origin) {
  const b = await readBody(req);
  if (!b || !adminOK(env, b.key)) return err('غيرُ مأذون', 403, origin);
  if (ROLES.indexOf(b.role) === -1) return err('دورٌ غيرُ معروف', 400, origin);
  const u = await getJSON(env, K.user(normEmail(b.email)));
  if (!u) return err('لا حسابَ بهذا البريد', 404, origin);
  u.role = b.role;
  await putJSON(env, K.user(u.email), u);
  return json({ user: publicUser(u, env) }, 200, origin);
}

/* ---------- ملاحظاتُ المعلّمين (أمرُ المالك ٢٠٢٦-٠٩-١٠) ----------
   «وزّعتُها على معلّمين يفيدونا بملاحظات التطوير» — فكانت الملاحظةُ
   تُقال في الواتساب فتضيع، ولا يُعرَف من أيِّ أداةٍ جاءت. فصار لها
   بابٌ في المنصّة نفسِها: المعلّمُ يكتبها من مكانِها، ويصلها المالكَ
   موسومةً بأداتها وصفِّها.

   والمفتاحُ `f:<الوقتُ معكوسًا>:<بريد>` — فالقراءةُ بالبادئةِ تأتي
   **بالأحدثِ أوّلًا** بلا فرزٍ ولا قراءةِ الكلّ (كما في `listRounds`).
   ويُحفَظ عامًا دراسيًّا ثمّ يُمحى من نفسِه.

   ⚖️ **ولا تُحذَف بيدِ صاحبها**: يقرؤها المالكُ ويغلقها (`done`) —
   فالملاحظةُ سِجلٌّ لا رسالةٌ عابرة. */
const MAX_NOTE = 1200;
const MAX_NOTE_WHERE = 60;
const NOTE_KINDS = ['خلل', 'اقتراح', 'محتوى', 'أخرى'];
function noteKey(email) {
  /* الوقتُ معكوسًا: الأحدثُ أصغرُ نصًّا فيسبق في ترتيب KV.
     ⚠️ **ومعه نُتفةٌ عشوائيّة**: ملاحظتانِ من صاحبٍ واحدٍ في الميلي
     ثانيةِ نفسِها تتّحدُ مفاتيحُهما فتدهسُ الثانيةُ الأولى — بانَ
     بالاختبار ٢٠٢٦-٠٩-١٠، وليس بمستبعَدٍ في الاستعمال. */
  return 'f:' + (1e15 - Date.now()) + ':' + code(4) + ':' + email;
}
async function addNote(req, a, env, origin, ctx) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const text = clip(b.text, MAX_NOTE);
  if (!text) return err('اكتبْ ملاحظتَك', 400, origin);
  const kind = NOTE_KINDS.indexOf(b.kind) !== -1 ? b.kind : 'أخرى';
  const rec = {
    id: noteKey(a.user.email),
    text, kind,
    where: clip(b.where, MAX_NOTE_WHERE),      // الأداةُ أو الصفحة
    grade: gradeOf(b.grade),
    email: a.user.email, name: a.user.name, role: a.user.role,
    at: new Date().toISOString(), done: false,
  };
  await putJSON(env, rec.id, rec, YEAR_SECONDS);
  notifyOwner(env, ctx, 'فرسان العربية — ملاحظةٌ من ' + rec.name + ' (' + kind + (rec.where ? ' · ' + rec.where : '') + '):\n' + text.slice(0, 300));
  return json({ تم: true, at: rec.at }, 200, origin);
}
/* ============================================================
   📩 ملاحظةُ زائرٍ بلا حساب — `POST /feedback` (٢٠٢٦-٠٩-١٠)
   ============================================================
   الأكاديميّةُ (frsan.onrender.com) تُلعَب بلا حساب، فزرُّ «أرسل
   ملاحظة» فيها كان يفتح `mailto:` وحدَه — **وملاحظةٌ تحتاج بريدًا
   مفتوحًا ملاحظةٌ ضائعةٌ على الجوّال**. وكان الحلُّ المرسومُ وركرًا
   ثانيًا بمفتاحِ قيتهاب يُنشَر بيدٍ (`tools/feedback-worker/`) — ولم
   يُنشَر منذ بُنِيَ.

   ⚖️ **فاستُغني عنه بالقائم**: هذا الوركرُ منشورٌ يُحدَّث من قيتهاب
   وحدَه، وفيه سجلُّ الملاحظاتِ (`f:`) ولوحةُ المالكِ وإشعارُه. فصارت
   ملاحظةُ الزائرِ تدخل السجلَّ نفسَه، فيراها المالكُ حيث يرى ملاحظاتِ
   معلّميه ويصلُه إشعارُها — بلا وركرٍ ثانٍ ولا مفتاحٍ ولا نشرٍ بيد.

   ⛔ **وبابٌ مفتوحٌ يحتاج قفلًا**: فالأصلُ الواحدُ (`originAllowed`)
   شرطٌ، والطولُ مقصورٌ، و**خمسٌ في الساعةِ للزائرِ الواحد** — وبصمتُه
   جزءٌ من تجزئةِ عنوانه لا عنوانُه (§الخصوصيّة: لا يُخزَّن موقعٌ ولا
   مُعرِّفُ جهاز)، وتنمحي بعد ساعةٍ من نفسها. */
const FB_PER_HOUR = 5, FB_WINDOW = 60 * 60;
const MAX_FB_Q = 300;
async function fingerprint(req) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const enc = new TextEncoder();
  const b = await crypto.subtle.digest('SHA-256', enc.encode('fb|' + ip));
  return hex(new Uint8Array(b)).slice(0, 16);
}
async function addFeedback(req, env, origin, ctx) {
  if (!originAllowed(origin)) return err('أصلٌ غيرُ مأذون', 403, origin);
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const text = clip(b.text || b.note, MAX_NOTE);
  if (!text) return err('اكتبْ ملاحظتَك', 400, origin);

  const fp = await fingerprint(req);
  const rate = (await getJSON(env, K.fbRate(fp))) || { n: 0 };
  if (rate.n >= FB_PER_HOUR) return err('أرسلتَ ملاحظاتٍ كثيرةً — أَمهِلْ ساعة', 429, origin);
  await putJSON(env, K.fbRate(fp), { n: rate.n + 1 }, FB_WINDOW);

  /* موضعُها: الصفحةُ ومعرِّفُ السؤالِ إن كان — فتصل ومعها موضعُها بعينه */
  const page = clip(b.page || b.where, MAX_NOTE_WHERE);
  const qid = clip(b.questionId, MAX_NOTE_WHERE);
  const rec = {
    id: noteKey('زائر'),
    text, kind: NOTE_KINDS.indexOf(b.kind) !== -1 ? b.kind : 'محتوى',
    where: [page, qid].filter(Boolean).join(' · '),
    grade: gradeOf(b.grade),
    qText: clip(b.questionText, MAX_FB_Q),
    email: '', name: 'زائرٌ بلا حساب', role: 'guest', anon: true,
    at: new Date().toISOString(), done: false,
  };
  await putJSON(env, rec.id, rec, YEAR_SECONDS);
  notifyOwner(env, ctx, 'فرسان العربية — ملاحظةٌ من زائرٍ' + (rec.where ? ' (' + rec.where + ')' : '') + ':\n' + text.slice(0, 300));
  return json({ تم: true, at: rec.at }, 200, origin);
}

async function listNotes(env, origin, url) {
  const open = url && url.searchParams.get('open') === '1';
  const out = [];
  let cursor;
  do {
    const page = await env.FRSAN_MADRASA.list({ prefix: 'f:', cursor, limit: 200 });
    for (const k of page.keys) {
      const n = await getJSON(env, k.name);
      if (n && (!open || !n.done)) out.push(n);
      if (out.length >= 200) break;
    }
    cursor = page.list_complete || out.length >= 200 ? null : page.cursor;
  } while (cursor);
  return json({ notes: out }, 200, origin);
}
async function closeNote(req, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const id = clip(b.id, 120);
  if (!/^f:\d+:[A-Z2-9]{4}:/.test(id)) return err('معرّفٌ غيرُ سليم', 400, origin);
  const n = await getJSON(env, id);
  if (!n) return err('لا ملاحظةَ بهذا المعرّف', 404, origin);
  n.done = !!(b.done === undefined ? true : b.done);
  n.doneAt = n.done ? new Date().toISOString() : '';
  await putJSON(env, id, n, YEAR_SECONDS);
  return json({ تم: true, note: n }, 200, origin);
}

/* ---------- «نسيتُ كلمتي» بلا مزوِّدِ بريد (٢٠٢٦-٠٩-١٠) ----------
   استعادةُ الكلمةِ بالبريدِ تحتاج مزوِّدًا، ولا مزوِّدَ لنا. فالبديلُ
   الذي كان: يُخبِرُ صاحبُه معلّمَه أو المالكَ **خارجَ المنصّة** فيُعطيه
   كلمةً مؤقّتة — وما خرجَ من المنصّةِ يُنسى.
   فصار الطلبُ **بابًا فيها**: يضغط «نسيتُ كلمتي» فيُقيَّد طلبٌ يراه
   المالكُ في لوحته فيُصدِرُ الكلمةَ المؤقّتةَ بضغطة.

   ⚖️ **ولا يُفشى وجودُ الحساب**: الردُّ واحدٌ سواءٌ أكان البريدُ
   مسجَّلًا أم لا — فلا يُستدلُّ بالبابِ على من في المنصّة.
   ⚖️ **ولا يُغرَقُ المخزن**: طلبٌ واحدٌ للبريدِ يُكتَب فوق سابقِه،
   وعمرُه أسبوعان ثمّ يسقط. */
const FORGOT_TTL = 14 * 24 * 60 * 60;
async function forgot(req, env, origin, ctx) {
  const lim = authLimited(req, 'forgot', origin); if (lim) return lim;
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const email = normEmail(b.email);
  const same_ = { تم: true, رسالة: 'إن كان هذا البريدُ مسجَّلًا فقد وصلَ طلبُك — يُعطيك مديرُ المنصّةِ كلمةً مؤقّتة.' };
  if (!validEmail(email)) return json(same_, 200, origin);
  const u = await getJSON(env, K.user(email));
  if (!u || u.pending) return json(same_, 200, origin);      // الردُّ نفسُه — لا يُفشى
  const rec = { email, name: u.name, role: u.role, at: new Date().toISOString() };
  await putJSON(env, K.forgot(email), rec, FORGOT_TTL);
  notifyOwner(env, ctx, 'فرسان العربية — نسيَ ' + u.name + ' <' + email + '> كلمتَه. أَعطِه مؤقّتةً من «👥 صفّي».');
  return json(same_, 200, origin);
}
async function listForgotten(env, origin) {
  const out = [];
  const page = await env.FRSAN_MADRASA.list({ prefix: 'w:', limit: 500 });
  for (const k of page.keys) { const r = await getJSON(env, k.name); if (r) out.push(r); }
  out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return json({ forgotten: out }, 200, origin);
}

/* ---------- رابطُ الإشعارِ من اللوحةِ لا من السرِّ وحدَه (٢٠٢٦-٠٩-١٠) ----------
   كان `NOTIFY_URL` سرَّ بيئةٍ لا يُضبَط إلّا من لوحةِ Cloudflare — خطوةٌ
   يدويّةٌ تُنسى، فبقيَ المالكُ بلا إشعار. فصار يُضبَط **من المنصّة**
   ويُخزَّن في `x:notify`؛ والسرُّ يبقى مقدَّمًا إن وُضِع (فلا ينكسر
   ما ضُبِط قبلُ). */
async function notifyUrl(env) {
  if (env.NOTIFY_URL) return env.NOTIFY_URL;
  const r = await getJSON(env, 'x:notify');
  return (r && r.url) || '';
}
async function getNotify(env, origin) {
  const r = await getJSON(env, 'x:notify');
  return json({ url: (r && r.url) || '', بالسرّ: !!env.NOTIFY_URL }, 200, origin);
}
async function setNotify(req, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const url = clip(b.url, 300);
  if (!url) { await env.FRSAN_MADRASA.delete('x:notify'); return json({ تم: true, url: '' }, 200, origin); }
  if (!/^https:\/\/[^\s]+$/i.test(url)) return err('الرابطُ يبدأ بـhttps', 400, origin);
  await putJSON(env, 'x:notify', { url, at: new Date().toISOString() });
  /* تجربةٌ فوريّةٌ: يصله الآن أو لا يصله — فيعرف قبل أن يحتاجَه */
  notifyOwner(Object.assign({}, env, { NOTIFY_URL: url }), null, 'فرسان العربية — رابطُ الإشعارِ يعمل ✅');
  return json({ تم: true, url }, 200, origin);
}

/* ---------- المالكُ يرى سجلَّ معلّميه (أمرُه ٢٠٢٦-٠٩-١٠) ----------
   «حسابي أنا المديرُ المتحكّمُ عن غيري من الحسابات» — فليرَ كيف
   يستعملون الأدواتِ فعلًا لا كيف يظنّ، فيساعدَ من تعثّر ويبنيَ على
   ما استُعمِل.

   ⚖️ **قراءةٌ لا كتابة**: بابٌ واحدٌ يعطي لقطةَ المعلّم كما هي، ولا
   يقابله بابُ كتابةٍ من المالك. فلا يُبدَّل سجلُّ معلّمٍ من غير يدِه —
   وما يُغيَّرُ بلا علمِ صاحبِه يُفسِد الثقةَ في الأداة.
   ⚖️ **ولا يُطَّلَع على كلمةِ مرورٍ ولا جلسةٍ**: `publicUser` وحدَها. */
async function ownerTeachers(env, origin) {
  const out = [];
  let cursor;
  do {
    const page = await env.FRSAN_MADRASA.list({ prefix: 'u:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const u = await getJSON(env, k.name);
      if (!u || u.role !== 'teacher' || u.pending) continue;   // المعلَّقون في «طلباتِ المعلّمين»
      const snap = await getJSON(env, K.store(u.email));
      out.push({
        email: u.email, name: u.name, created: u.created,
        classes: (u.classes || []).length,
        storeAt: (snap && snap.at) || '',           // آخرُ حفظٍ في سجلّه — مقياسُ نشاطه
        storeSaved: (snap && snap.saved) || '',
        lastLogin: u.lastLogin || '',
        disabled: !!u.disabled,
      });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && out.length < 2000);
  out.sort((a, b) => (b.storeAt || '').localeCompare(a.storeAt || ''));   // الأنشطُ أوّلًا
  return json({ teachers: out }, 200, origin);
}
async function ownerStore(env, origin, url) {
  const email = normEmail(url.searchParams.get('email') || '');
  if (!validEmail(email)) return err('بريدٌ غيرُ سليم', 400, origin);
  const u = await getJSON(env, K.user(email));
  if (!u) return err('لا حسابَ بهذا البريد', 404, origin);
  const snap = await getJSON(env, K.store(email));
  return json({ user: publicUser(u), store: (snap && snap.store) || null, at: (snap && snap.at) || '' }, 200, origin);
}

/* ---------- إحصاءُ الاستعمال (٢٠٢٦-٠٩-١٠) ----------
   «أيُّ أداةٍ تُستعمَل أكثر، أيُّ صفّ» — **يُحسَب ممّا هو مخزونٌ أصلًا**
   لا بعدّادٍ جديدٍ يُكتَب مع كلِّ نقرة: إنجازاتُ المعلّمين في سجلّاتهم
   (`achievements` — ورقةٌ طُبِعت · اختبارٌ وُلِّد · مسحٌ فُرِّغ · ملاحظاتُ
   حصّة، §٣-٦-ج) هي أثرُ العملِ الحقيقيّ. فلا كتابةَ واحدةً زائدةً في
   KV، والحسابُ عند الطلبِ وحدَه.
   ⚖️ وهو **إحصاءُ عملٍ لا تتبُّعُ أشخاص**: يُجمَع بالأداةِ والصفِّ، ولا
   يُنسَب فعلٌ بعينِه إلى معلّمٍ بعينِه في هذه اللوحة. */
async function ownerStats(env, origin) {
  const byKind = {}, byGrade = {}, byMonth = {};
  let teachers = 0, active = 0, students = 0, classesN = 0, achN = 0;
  let cursor;
  do {
    const page = await env.FRSAN_MADRASA.list({ prefix: 'd:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const rec = await getJSON(env, k.name);
      const st = rec && rec.store;
      if (!st) continue;
      teachers++;
      const ach = st.achievements || {};
      const ids = Object.keys(ach);
      if (ids.length) active++;
      achN += ids.length;
      classesN += Object.keys(st.classes || {}).length;
      students += Object.keys(st.students || {}).length;
      for (const id of ids) {
        const a = ach[id];
        const kind = String(a.kind || 'أخرى');
        byKind[kind] = (byKind[kind] || 0) + 1;
        if (a.grade) byGrade[a.grade] = (byGrade[a.grade] || 0) + 1;
        const m = String(a.updatedAt || a.createdAt || '').slice(0, 7);
        if (m) byMonth[m] = (byMonth[m] || 0) + 1;
      }
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return json({ teachers, active, classes: classesN, students, achievements: achN, byKind, byGrade, byMonth }, 200, origin);
}

/* ---------- نسخةُ المالكِ الشاملة (٢٠٢٦-٠٩-١٠) ----------
   كلُّ ما في المخزنِ ملفًّا واحدًا ينزّله المالكُ متى شاء: الحساباتُ
   (بلا مِلحٍ ولا تجزئةٍ — لا تُصدَّر كلمةُ مرورٍ ولو مُجزَّأة) وسجلّاتُ
   المعلّمين والفصولُ والملاحظاتُ والإعلان.
   ⚖️ **والجلساتُ لا تُصدَّر** (`s:`): رمزُ جلسةٍ مسروقٌ مفتاحُ دخول،
   والنسخةُ تُحفَظ في جهازٍ وتُرسَل في بريد. ولا الجولاتُ (`r:`/`p:`)
   ولا محاولاتُ الدخولِ (`l:`) — تلك تخصُّ الطلّابَ وتنمو بلا حدّ،
   ولها بابُها إن احتيج. */
async function ownerBackup(env, origin) {
  const out = { app: 'frsan-madrasa-backup', at: new Date().toISOString(), users: [], stores: {}, classes: {}, notes: [], banner: null };
  const take = async (prefix, fn) => {
    let cursor;
    do {
      const page = await env.FRSAN_MADRASA.list({ prefix, cursor, limit: 1000 });
      for (const k of page.keys) { const v = await getJSON(env, k.name); if (v) fn(k.name, v); }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
  };
  await take('u:', (k, u) => out.users.push({ email: u.email, name: u.name, role: u.role, grade: u.grade || 0, classes: u.classes || [], created: u.created, lastLogin: u.lastLogin || '', disabled: !!u.disabled, pending: !!u.pending }));
  await take('d:', (k, v) => { out.stores[k.slice(2)] = v; });
  await take('c:', (k, v) => { out.classes[k.slice(2)] = v; });
  await take('f:', (k, v) => out.notes.push(v));
  out.banner = await getJSON(env, 'x:banner');
  return json(out, 200, origin);
}

/* ---------- إعلانُ المالكِ لمعلّميه (٢٠٢٦-٠٩-١٠) ----------
   رسالةٌ واحدةٌ يراها كلُّ داخلٍ — «أضفنا كذا» · «جرّبوا كذا» — بدل
   مراسلةِ واحدٍ واحد. **مفتاحٌ واحدٌ** `x:banner` لا سجلٌّ لكلِّ
   مستعمِل، ويجيء مع `login` و`/auth/me` فلا طلبَ شبكةٍ زائد.
   وأمرُ إخفائِه في **جهاز صاحبِه** (`at` آخرِ ما أخفى) — فلا كتابةَ
   في KV عند كلِّ قراءة، وإعلانٌ أحدثُ يظهر لمن أخفى القديم.
   والنصُّ الفارغُ يمحوه. */
const MAX_BANNER = 600;
async function setBanner(req, env, origin) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const text = clip(b.text, MAX_BANNER);
  if (!text) { await env.FRSAN_MADRASA.delete('x:banner'); return json({ تم: true, banner: null }, 200, origin); }
  const rec = { text, at: new Date().toISOString() };
  await putJSON(env, 'x:banner', rec);
  return json({ تم: true, banner: rec }, 200, origin);
}

/* ---------- تحكُّمُ المالكِ في حسابات معلّميه (٢٠٢٦-٠٩-١٠) ----------
   ثلاثةٌ لا رابعَ لها، وكلُّها بجلستِه لا بمفتاحٍ يكتبه:
     - **إيقافٌ وفكُّه**: الموقوفُ لا يدخل، وسجلُّه باقٍ كما هو فيعود
       بفكِّ الإيقافِ كأن لم يكن. وجلساتُه القائمةُ تسقط أيضًا: `auth`
       يردُّ الموقوفَ، فلا يبقى داخلًا بجلسةٍ قديمة.
     - **كلمةٌ مؤقّتة**: لمن نسي، يمليها عليه المالك (كما يفعل المعلّمُ
       مع طالبه) ويُطلَب تغييرُها عند الدخول.
     - **حذفٌ**: يمحو الحسابَ **وسجلَّه** معًا — فلا يبقى سجلٌّ يتيمٌ في
       المخزن. ⚠️ ولا رجعةَ فيه، فالواجهةُ تستأذن باسمِه.
   ⛔ **ولا يمحو المالكُ نفسَه** — فلا يُغلَق بابُ الإدارةِ على أحد. */
async function ownerTeacherAct(req, env, origin, act) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const email = normEmail(b.email);
  if (!validEmail(email)) return err('بريدٌ غيرُ سليم', 400, origin);
  if (isOwner({ email }, env)) return err('لا تفعلْ هذا بحسابِك أنت', 400, origin);
  const u = await getJSON(env, K.user(email));
  if (!u) return err('لا حسابَ بهذا البريد', 404, origin);

  if (act === 'disable') {
    u.disabled = b.disabled === undefined ? true : !!b.disabled;
    await putJSON(env, K.user(email), u);
    return json({ تم: true, user: publicUser(u, env), disabled: !!u.disabled }, 200, origin);
  }
  if (act === 'reset') {
    const temp = await setTempPassword(env, u);
    await env.FRSAN_MADRASA.delete(K.forgot(email));   // طلبُ الاستعادةِ قُضِيَ
    return json({ تم: true, email: u.email, مؤقّتة: temp }, 200, origin);
  }
  if (act === 'grades') {
    const gs = normGrades(b.grades);
    if (!gs) return err('الصفوفُ قائمةٌ من أرقام', 400, origin);
    if (gs.length) u.grades = gs; else delete u.grades;   // الفارغةُ = كلُّ الصفوف
    await putJSON(env, K.user(email), u);
    return json({ تم: true, user: publicUser(u, env) }, 200, origin);
  }
  /* حذف: الحسابُ وسجلُّه وطلبُه المعلَّقُ إن بقي */
  await env.FRSAN_MADRASA.delete(K.user(email));
  await env.FRSAN_MADRASA.delete(K.store(email));
  await env.FRSAN_MADRASA.delete(K.req(email));
  await env.FRSAN_MADRASA.delete(K.forgot(email));
  return json({ تم: true, حُذِف: email }, 200, origin);
}

/* ---------- طلباتُ المعلّمين: يراها المالكُ ويوافق أو يردّ ---------- */
async function listRequests(env, origin) {
  const out = [];
  const page = await env.FRSAN_MADRASA.list({ prefix: 'q:', limit: 1000 });
  for (const k of page.keys) { const r = await getJSON(env, k.name); if (r) out.push(r); }
  out.sort((a, b) => (a.created < b.created ? -1 : 1));
  return json({ requests: out }, 200, origin);
}
async function decideRequest(req, env, origin, approve) {
  const b = await readBody(req);
  if (!b) return err('طلبٌ غيرُ مقروء', 400, origin);
  const email = normEmail(b.email);
  const u = await getJSON(env, K.user(email));
  if (!u || !u.pending) return err('لا طلبَ معلَّقًا بهذا البريد', 404, origin);
  await env.FRSAN_MADRASA.delete(K.req(email));
  if (approve) {
    delete u.pending;
    await putJSON(env, K.user(email), u);
    return json({ تم: true, user: publicUser(u, env) }, 200, origin);
  }
  await env.FRSAN_MADRASA.delete(K.user(email));   // المردودُ يُمحى فيسجّل من جديدٍ إن شاء
  return json({ تم: true, رُدَّ: email }, 200, origin);
}

/* ---------- الموجِّه ---------- */
export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (!env || !env.FRSAN_MADRASA) return err('المخزنُ غيرُ مربوط (FRSAN_MADRASA)', 500, origin);

    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '');
    const M = req.method;

    /* `معلّمون`: التسجيلُ مفتوحٌ دائمًا (بموافقةٍ)، و`رمز`: أَمعه بابُ الرمزِ الفوريّ؟ */
    if (M === 'GET' && p === '/health') return json({ تم: true, معلّمون: true, رمز: !!env.TEACHER_CODE, مالك: !!env.OWNER_EMAIL,
                                                             ذكاء: aiConfig(env).enabled && aiConfig(env).configured }, 200, origin);
    if (M === 'POST' && p === '/auth/register') return register(req, env, origin, ctx);
    if (M === 'POST' && p === '/auth/login') return login(req, env, origin);
    if (M === 'POST' && p === '/auth/class-open') return classOpen(req, env, origin);
    if (M === 'POST' && p === '/auth/forgot') return forgot(req, env, origin, ctx);
    if (M === 'GET' && p === '/admin/users') {
      return adminOK(env, url.searchParams.get('key')) ? adminUsers(env, origin) : err('غيرُ مأذون', 403, origin);
    }
    if (M === 'POST' && p === '/feedback') return addFeedback(req, env, origin, ctx);
    if (M === 'POST' && p === '/admin/reset') return adminReset(req, env, origin);
    if (M === 'POST' && p === '/admin/role') return adminRole(req, env, origin);
    /* بابُ المفتاحِ للطلبات — احتياطٌ إن تعذّرت اللوحةُ (curl) */
    if (M === 'GET' && p === '/admin/requests') {
      return adminOK(env, url.searchParams.get('key')) ? listRequests(env, origin) : err('غيرُ مأذون', 403, origin);
    }
    if (M === 'POST' && (p === '/admin/approve' || p === '/admin/reject')) {
      const b = await req.clone().json().catch(() => null);
      if (!b || !adminOK(env, b.key)) return err('غيرُ مأذون', 403, origin);
      return decideRequest(req, env, origin, p === '/admin/approve');
    }

    /* ما بعدُ يحتاج جلسة */
    const why = { r: '' };
    const a = await auth(req, env, why);
    if (!a) return err(why.r || 'سجِّلِ الدخولَ أوّلًا', 401, origin);

    /* 🏫 **وجلسةُ الحصّةِ مقيَّدةٌ في الخادمِ لا في الشاشةِ وحدَها**
       (أمرُ المالك ٢٠٢٦-٠٩-١٣): المسموحُ لها العرضُ والكتابُ والمذكّرةُ
       والتحدّي — وكلُّها تقرأ سجلَّ المعلّمِ وتكتب فيه ملاحظاتِ الحصّة.
       ⛔ وما عداه مردودٌ ههنا: لا كلمةَ مرورٍ تُبدَّل، ولا بياناتٍ
       تُغيَّر، ولا فصلٌ يُفتَح، ولا بابَ مالك — فلو فُتِحت شاشةُ الفصلِ
       على المنصّةِ وعبثَ بها طالبٌ لم يبلغْ شيئًا من ذلك. */
    if (a.kind === 'class') {
      const allowed = (M === 'GET' && (p === '/auth/me' || p === '/me/store' || p === '/me/rounds')) ||
                      (M === 'PUT' && p === '/me/store') ||
                      (M === 'POST' && (p === '/auth/logout' || p === '/auth/class-extend' ||
                                        p === '/round' || p === '/note'));
      if (!allowed) return err('وضعُ الحصّة: هذا البابُ مغلقٌ — اخرجْ وادخلْ بحسابك', 403, origin);
    }

    /* بابُ المالكِ بجلستِه — من «صفّي» في المنصّة */
    if (p.startsWith('/owner/')) {
      if (!isOwner(a.user, env)) return err('هذا البابُ للمالك', 403, origin);
      if (M === 'GET' && p === '/owner/requests') return listRequests(env, origin);
      if (M === 'POST' && p === '/owner/approve') return decideRequest(req, env, origin, true);
      if (M === 'POST' && p === '/owner/reject') return decideRequest(req, env, origin, false);
      if (M === 'GET' && p === '/owner/teachers') return ownerTeachers(env, origin);
      if (M === 'GET' && p === '/owner/store') return ownerStore(env, origin, url);
      if (M === 'POST' && p === '/owner/banner') return setBanner(req, env, origin);
      if (M === 'GET' && p === '/owner/backup') return ownerBackup(env, origin);
      if (M === 'GET' && p === '/owner/stats') return ownerStats(env, origin);
      if (M === 'POST' && p === '/owner/teacher-disable') return ownerTeacherAct(req, env, origin, 'disable');
      if (M === 'POST' && p === '/owner/teacher-reset') return ownerTeacherAct(req, env, origin, 'reset');
      if (M === 'POST' && p === '/owner/teacher-delete') return ownerTeacherAct(req, env, origin, 'delete');
      if (M === 'POST' && p === '/owner/teacher-grades') return ownerTeacherAct(req, env, origin, 'grades');
      if (M === 'GET' && p === '/owner/forgotten') return listForgotten(env, origin);
      if (M === 'POST' && p === '/owner/notify') return setNotify(req, env, origin);
      if (M === 'GET' && p === '/owner/notify') return getNotify(env, origin);
      if (M === 'GET' && p === '/owner/notes') return listNotes(env, origin, url);
      if (M === 'POST' && p === '/owner/note-done') return closeNote(req, env, origin);
    }

    if (M === 'GET' && p === '/auth/me') return me(a, env, origin);
    if (M === 'POST' && p === '/auth/logout') return logout(a, env, origin);
    if (M === 'POST' && p === '/auth/class-code') return classCode(a, env, origin);
    if (M === 'POST' && p === '/auth/class-extend') return classExtend(a, env, origin);
    if (M === 'POST' && p === '/auth/class-end') return classEnd(a, env, origin);
    if (M === 'POST' && p === '/auth/password') return changePassword(req, a, env, origin);
    if (M === 'POST' && p === '/auth/profile') return profile(req, a, env, origin);
    if (M === 'POST' && p === '/class') return createClass(req, a, env, origin);
    if (M === 'POST' && p === '/round') return addRound(req, a, env, origin);
    if (M === 'GET' && p === '/me/rounds') return myRounds(a, env, origin);
    if (M === 'POST' && p === '/note') return addNote(req, a, env, origin, ctx);
    if (M === 'GET' && p === '/me/store') return getStore(a, env, origin);
    /* 🤖 خاناتُ التحضيرِ ممّا نُفِّذ في العرض — `ai.js` */
    if (M === 'POST' && p === '/ai/prep') {
      return aiPrep(req, Object.assign({}, a, { owner: isOwner(a.user, env) }), env, (d, st) => json(d, st, origin));
    }
    if (M === 'POST' && p === '/ai/gen') {
      return aiGen(req, Object.assign({}, a, { owner: isOwner(a.user, env) }), env, (d, st) => json(d, st, origin));
    }
    if (M === 'PUT' && p === '/me/store') return putStore(req, a, env, origin);

    const m = p.match(/^\/class\/([A-Za-z2-9]{6,8})(?:\/(join|leave|reset))?$/);
    if (m) {
      const c = m[1].toUpperCase();
      if (M === 'GET' && !m[2]) return readClass(c, a, env, origin);
      if (M === 'POST' && m[2] === 'join') return joinClass(c, a, env, origin);
      if (M === 'POST' && m[2] === 'leave') return leaveClass(c, a, env, origin);
      if (M === 'POST' && m[2] === 'reset') return resetInClass(c, req, a, env, origin);
    }
    return err('بابٌ غيرُ معروف', 404, origin);
  },
};
