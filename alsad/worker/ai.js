/* ============================================================
   🤖 خاناتُ دفترِ التحضيرِ ممّا نُفِّذ في العرض — Gemini بوسيطِ الخادم
   (أمرُ المالك ٢٠٢٦-٠٩-٢٣، `CLAUDE.md` §٣-٨)
   ============================================================
   «الأهدافُ وبقيّةُ الخاناتِ تُملأ تلقائيًّا بعدما يتنبّأ الذكاءُ المناسبُ من
   خلالِ مشاهدةِ ما نُفِّذ في العرض، فمفادُ دفترِ التحضيرِ أن ينظرَ فيه رئيسُ
   القسمِ فيعلمَ ماذا حدثَ بالحصّةِ على وجهِ التفصيلِ من السلامُ عليكم إلى مع
   السلامة».

   الطريق: سجلُّ ما نُفِّذ (نصٌّ يبنيه المتصفّحُ من العرضِ نفسِه) ← `POST /ai/prep`
   ← Gemini ← اقتراحٌ لكلِّ خانة ← المنصّةُ تملأ **الفارغَ وحدَه** وتسِمُه 🤖.

   ⚖️ **القواعدُ الصُّلبة** (كمولِّدِ الصور، وحارسُها `test-worker.js`):
   1. `GEMINI_API_KEY` **سرُّ وركر** في ترويسةِ `x-goog-api-key` — لا في الرابط
      ولا في ردٍّ ولا في سجلّ، ولا يُمرَّر نصُّ خطئِه.
   2. `AI_PREP_ENABLED` يجب أن يساوي `true` حرفيًّا — وإلّا فالبابُ مغلق.
   3. **لا مال**: نموذجٌ من قائمةٍ مغلقةٍ رخيصة، وردُّ 429 (نفدت الحصّةُ المجّانيّة)
      يوقفه **حتّى الغد** بلا بديل. ⚠️ والضمانُ الأخيرُ أن يكون المفتاحُ من مشروعٍ
      **بلا فوترة** في Google AI Studio — فالمجّانيُّ لا يُحاسَب عليه أحد.
   4. حدودٌ من البيئة: `AI_DAILY_LIMIT` (٢٠ للمعلّم يوميًّا) · `AI_GLOBAL_DAILY_LIMIT`
      (٢٠٠) · `AI_MAX_INPUT` (٨٠٠٠ محرف) · `AI_MODEL` من `MODELS`.
   5. للمعلّمِ والمالكِ بجلسةٍ كاملة؛ ولا يُرسَل اسمُ طالبٍ إلى Gemini — المتصفّحُ
      يحذف صفَّ العجلةِ قبل الإرسال، وهذا الخادمُ لا يقرأ سجلَّ الطلّاب.
   ============================================================ */

const UPSTREAM = 'https://generativelanguage.googleapis.com/v1beta/models/';
export const AI_MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
/* خاناتُ النموذجِ الرسميّ التي يُقترَح لها — والمعرّفاتُ من `school-teacher.js` */
export const AI_FIELDS = {
  qeema: 'القيمة المستهدفة: قيمةٌ واحدةٌ يخرج بها الطالب من مضمون الحصّة، في سطر.',
  istratijiat: 'الاستراتيجيّات المتّبعة: ما استُعمل فعلًا في العرض (عرضٌ تقديميّ، كشفٌ تدريجيّ، اختيارٌ عشوائيّ بعجلة الحظّ…).',
  wqfa: 'الوقفة العلاجيّة: أين يُتوقَّع خطأ الطلاب في هذه الحصّة وكيف يُعالَج، من الملحوظات الواردة في العرض.',
  tamhid: 'التمهيد: كيف افتُتحت الحصّة كما في أوّل العرض.',
  nawatij: 'نواتج التعلّم: من ٢ إلى ٤ نواتج إجرائيّة تبدأ بفعلٍ مضارع (يحدّد، يصوّب، يستخرج…) ممّا شُرح وطُبّق.',
  munaqasha: 'المناقشة والتدريب: سردٌ مرتّبٌ لمجرى الحصّة من البداية إلى الختام، مرحلةً مرحلة، كما نُفّذ.',
  taqwim: 'التقويم: كيف قيس الإتقان في الحصّة (الأسئلة التي حُلّت وعددها).',
  wajib: 'الواجب: تكليفٌ قصيرٌ من جنس تدريبات الحصّة نفسها.',
};
/* ⏳ الورشةُ تسعُ خاناتٍ طوال، والنموذجُ يفكّر قبل أن يكتب — فبـ٤٥ ثانيةً وسقفِ ٨١٩٢ رمزًا
   كان يُقطَع قبل تمامِه فيردّ «غيرُ متاحة» (شكوى المالك ٢٠٢٦-١٠-٠٥: «لا تولد الورشة»).
   ⚖️ والسقفُ يحدّ ما يُكتَب لا ما يُدفَع: المفتاحُ مجّانيّ، والحصّةُ بالطلباتِ لا بالرموز. */
const TIMEOUT_MS = 90000;
const MAX_OUT = 32768;
const DAY_TTL = 36 * 60 * 60;

function num(v, def, lo, hi) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : def;
}
export function aiConfig(env) {
  const model = String(env.AI_MODEL || AI_MODELS[0]);
  return {
    enabled: String(env.AI_PREP_ENABLED || '').trim() === 'true',
    configured: !!env.GEMINI_API_KEY,
    model: AI_MODELS.indexOf(model) !== -1 ? model : '',
    daily: num(env.AI_DAILY_LIMIT, 20, 0, 500),
    global: num(env.AI_GLOBAL_DAILY_LIMIT, 200, 0, 5000),
    maxIn: num(env.AI_MAX_INPUT, 8000, 500, 30000),
  };
}
function day() { return new Date().toISOString().slice(0, 10); }
const AK = {
  userDay: (e, d) => 'ai:u:' + e + ':' + d,
  allDay: d => 'ai:all:' + d,
  stop: d => 'ai:stop:' + d,
};
async function count(env, key) { return parseInt(await env.FRSAN_MADRASA.get(key) || '0', 10) || 0; }
function clean(v, n) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g, ' ')
    .replace(/[ \t]+/g, ' ').trim().slice(0, n);
}
function mayUse(a) {
  return !!(a && a.kind !== 'class' && a.user && (a.user.role === 'teacher' || a.owner));
}
const MSG = {
  off: 'اقتراحُ الخاناتِ بالذكاءِ معطَّلٌ في المنصّة',
  unavailable: 'الخدمةُ غيرُ متاحةٍ الآن — أعِدِ المحاولةَ لاحقًا',
  quota: 'انتهت الحصّةُ المجّانيّةُ لهذا اليوم',
  limit: 'بلغتَ حدَّ الاقتراحِ لهذا اليوم',
  empty: 'لا شيءَ في العرضِ يُبنى عليه',
  long: 'سجلُّ العرضِ أطولُ من المسموح',
  kind: 'نوعُ المطلوبِ غيرُ معروف',
  topic: 'اكتبْ موضوعًا قصيرًا يُبنى عليه',
  busy: 'النموذجُ مزدحمٌ الآن',
  cut: 'انقطعَ الردُّ قبل تمامِه',
  slow: 'تأخّرَ الردُّ أكثرَ من المسموح',
  nokey: 'مفتاحُ Gemini غيرُ مضبوطٍ في الخادم',
  model: 'اسمُ النموذجِ في الخادمِ خارجَ القائمة',
  net: 'تعذّرَ الوصولُ إلى Gemini من الخادم',
  upstream: 'رفضَ Gemini الطلب',
  noout: 'لم يُرجِعْ Gemini نصًّا صالحًا',
};

/* ============================================================
   🛠️ **نماذجُ المعلّمِ تُؤلَّف بأقلِّ إدخال** (أمرُ المالك ٢٠٢٦-١٠-٠٣: «أنا أكتبُ ورشةً عن
   درسِ النعت، فيعمل جيميناي الذي ضمّناه داخلَ منصّتنا على تأليفِ ورشةٍ افتراضيّةٍ كاملة
   فأصدرها بسهولةٍ بكبسةِ زرّ»)
   ============================================================
   `POST /ai/gen {kind, topic, grade, notes}` ← `{حقول, باقٍ}`. ⚖️ **ليست أسئلةً**: ما يُؤلَّف
   ههنا محتوى نماذجَ إداريّةٍ (ورشةٌ · اجتماعٌ · خطّةٌ علاجيّة) لا سؤالٌ يُعرَض على طالب
   (§٣-٦-ب)، والمنصّةُ تسِمُه 🤖 حتّى يراجعَه المعلّم. ⛔ **ولا اسمَ طالبٍ يُرسَل**: بطاقةُ
   المتعثِّرِ تُرسِل مهارةَ الضعفِ وحدَها. والحدودُ والمفتاحُ والنموذجُ كـ`/ai/prep` سواءً. */
/* ✂️ والورشةُ ورقةٌ للمسؤول (أمرُ المالك ٢٠٢٦-١٠-٠٦): لا خطواتِ تنفيذٍ ولا نشاطَ تطبيقيًّا ولا
   تقويمَ، والأهدافُ والمحاورُ خانةٌ واحدة — فأقصرُ وأسرعُ توليدًا. */
export const GEN_KINDS = {
  wr: {
    name: 'ورشة عمل لمعلّمي اللغة العربيّة',
    fields: {
      unwan: 'عنوانُ الورشة: سطرٌ واحدٌ جذّابٌ يدلّ على الدرس.',
      fia: 'الفئةُ المستهدفة: في سطر.',
      mahawir: 'أهدافُ الورشةِ ومحاورُها مدمجةً: ٣–٥ بنودٍ مرقّمة، كلُّ بندٍ في سطرٍ: محورٌ ثمّ هدفُه الإجرائيُّ للمعلّمين بفعلٍ مضارع — بلا تكرارٍ بين المحورِ وهدفِه.',
      adawat: 'الأدواتُ والوسائل: في سطر.',
      tawsiyat: 'التوصياتُ المتوقَّعة: ٣–٤ توصياتٍ عمليّة، كلُّ توصيةٍ في سطر.',
    },
  },
  mt: {
    name: 'اجتماع معلّمي الصفّ لمناقشة موضوعٍ مقرَّر',
    fields: {
      mahawir: 'محاورُ النقاش: ٣–٥ محاورَ مرقّمة، كلٌّ في سطر.',
      asila: 'أسئلةٌ للنقاشِ بين المعلّمين: ٣–٤ أسئلة، كلٌّ في سطر.',
      su3ubat: 'الصعوباتُ المتوقَّعةُ عند الطلبة وعلاجُها: ٢–٤ بنود، كلٌّ في سطر.',
      istratijiat: 'استراتيجيّاتُ تدريسٍ مقترحةٌ لهذا الموضوع: ٢–٣، كلٌّ في سطر.',
      tawsiyat: 'التوصيات: ٣–٤ توصياتٍ عمليّة، كلٌّ في سطر.',
    },
  },
  weak: {
    name: 'خطّة علاجيّة لطالبٍ متعثّرٍ في مهارة',
    fields: {
      asbab: 'أسبابُ الضعفِ المحتملةُ في هذه المهارة: ٢–٤ أسباب، كلٌّ في سطر.',
      khutta: 'خطّةُ رفعِ المستوى: ٣–٥ خطواتٍ مرتّبةٍ زمنيًّا، كلٌّ في سطر.',
      anshita: 'أنشطةٌ علاجيّةٌ قصيرةٌ للمهارة: ٢–٣، كلٌّ في سطر.',
      mutaba3a: 'المتابعةُ والتقويم: كيف يُقاس التحسّن، في سطرين.',
    },
  },
};

/* البوّابةُ والاتّصالُ واحدٌ للبابَين — والفرقُ ما يُطلَب */
async function aiRun(a, env, reply, fetchImpl, c, bad, job) {
  const want = job.want;
  const d = day(), kDay = AK.userDay(a.user.email, d), kAll = AK.allDay(d);
  if (await env.FRSAN_MADRASA.get(AK.stop(d))) return bad('quota', 429);
  const [nDay, nAll] = await Promise.all([count(env, kDay), count(env, kAll)]);
  if (nDay >= c.daily) return bad('limit', 429);
  if (nAll >= c.global) return bad('quota', 429);
  await Promise.all([env.FRSAN_MADRASA.put(kDay, String(nDay + 1), { expirationTtl: DAY_TTL }),
                     env.FRSAN_MADRASA.put(kAll, String(nAll + 1), { expirationTtl: DAY_TTL })]);

  const props = {}; want.forEach(f => { props[f] = { type: 'STRING' }; });
  const body = {
    systemInstruction: { parts: [{ text: job.sys }] },
    contents: [{ role: 'user', parts: [{ text: job.ask }] }],
    /* ⚑ السقفُ واسع: نماذجُ Gemini الحديثةُ تفكّر قبل أن تكتب، وتفكيرُها يُحسَب منه —
       فبسقفِ ٢٠٤٨ انقطعَ الـJSON في نصفِه (قِيسَ ٢٠٢٦-٠٩-٢٦) */
    generationConfig: { temperature: job.temp == null ? 0.3 : job.temp, maxOutputTokens: MAX_OUT, responseMimeType: 'application/json',
                        responseSchema: job.schema || { type: 'OBJECT', properties: props, required: want } },
  };
  /* ⏳ **والازدحامُ (503) يُعبَر إلى نموذجٍ مجّانيٍّ آخرَ بالمفتاحِ نفسِه** — قِيسَ ٢٠٢٦-٠٩-٢٦:
     «This model is currently experiencing high demand». ⚖️ وليس بديلًا مدفوعًا: الخدمةُ
     واحدةٌ والمفتاحُ واحدٌ والقائمةُ مغلقة؛ ولا يُعبَر عند 429 (نفادِ الحصّة) ولا غيرِه.
     🔎 **و404 (نموذجٌ سُحِبَ أو لم يُتَحْ للمفتاح) يُعبَر مثلَه** — فالقائمةُ تُكتَب بأسماءٍ قد
     يسحبها Google، وإخفاقُ الأوّلِ لا يُعطِّل الخدمةَ ما دام الثاني قائمًا. */
  const tries = [c.model].concat(AI_MODELS.filter(m => m !== c.model)).slice(0, 2);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let up;
  try {
    for (let t = 0; t < tries.length; t++) {
      up = await (fetchImpl || fetch)(UPSTREAM + tries[t] + ':generateContent', {
        /* ⛔ **`redirect: 'manual'` لا `'error'`**: وركرُ Cloudflare يرمي «Invalid redirect value»
           على `'error'` قبل أن يخرج الطلب — فكان كلُّ نداءٍ «تعذّرَ الوصول» (`net`) في المنشور
           وحدَه، وNode يقبلها فمرّت الحرّاس (شكوى المالك ٢٠٢٦-١٠-٠٥). والتحويلُ لا يُتبَع
           فلا يذهب المفتاحُ إلى غيرِ Google: يعود 3xx فيُرَدّ `upstream`.
           ✂️ والمفتاحُ يُقَصّ: سطرٌ زائدٌ لصقًا يجعل الترويسةَ باطلةً فيرمي `fetch` كذلك. */
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': String(env.GEMINI_API_KEY).trim() },
        body: JSON.stringify(body), signal: ctl.signal, redirect: 'manual',
      });
      if (up.status !== 503 && up.status !== 404) break;
    }
  } catch (e) {
    /* ⏱️ المهلةُ غيرُ الشبكة — فالمعلّمُ يعرف أنّ الإعادةَ تنفع */
    /* 📣 ونوعُ الرميِ يُسمّى بوسمٍ من عندنا لا بنصِّه — فلا يخرج ما قد يحمله */
    const m = String((e && e.message) || ''), why = /redirect/i.test(m) ? 'REDIRECT' : /header/i.test(m) ? 'HEADER'
      : String((e && e.name) || 'ERROR').replace(/[^A-Za-z]/g, '').slice(0, 30) || 'ERROR';
    console.log('ai: fetch ' + (ctl.signal.aborted ? 'timeout' : 'error ' + why));
    return ctl.signal.aborted ? bad('slow', 503) : bad('net', 503, why);
  } finally { clearTimeout(timer); }

  if (up.status === 429) {
    /* 💰 نفدت الحصّةُ المجّانيّة: يتوقّف حتّى الغد — ولا يُنتقَل إلى نموذجٍ أو خدمةٍ أخرى */
    await env.FRSAN_MADRASA.put(AK.stop(d), '1', { expirationTtl: DAY_TTL });
    console.log('ai: upstream 429 — stopped for ' + d);
    return bad('quota', 429);
  }
  if (up.status === 503) { console.log('ai: upstream busy'); return bad('busy', 503); }
  /* 📣 الرفضُ يحمل رمزَه: رقمُ HTTP ووسمُ Google (`error.status` مثلُ NOT_FOUND) — حرفٌ
     لاتينيٌّ من قائمةِ Google لا نصُّ الخطأ، فلا سرَّ فيه ولا يُمرَّر ما وراءه (قاعدة ١).
     ⚖️ ولِمَ؟ لأنّ «غيرُ متاحة» بقيت بعد v912 (شكوى ٢٠٢٦-١٠-٠٥) والسجلُّ لا يُقرأ من ههنا. */
  if (!up.ok) {
    let tag = '';
    try { const ej = await up.json(); tag = String((ej && ej.error && ej.error.status) || ''); } catch (e) { tag = ''; }
    if (!/^[A-Z_]{3,40}$/.test(tag)) tag = '';
    console.log('ai: upstream status ' + up.status + (tag ? ' ' + tag : ''));
    return bad('upstream', 503, up.status + (tag ? ' ' + tag : ''));
  }
  let out = null, fin = '', j0 = null;
  try {
    const j = j0 = await up.json();
    const c0 = (j.candidates || [])[0] || {};
    fin = String(c0.finishReason || '');
    const txt = (c0.content || {}).parts || [];
    out = JSON.parse(txt.filter(p => !p.thought).map(p => p.text || '').join(''));
  } catch (e) { out = null; }
  /* 📣 سببُ الإخفاقِ يُسمّى ويُسجَّل (بلا نصِّ الردّ) — فلا يبقى «غيرُ متاحة» لغزًا */
  if (!out || typeof out !== 'object') {
    console.log('ai: bad output finish=' + (fin || '?'));
    const why = (j0 && j0.promptFeedback && j0.promptFeedback.blockReason) || fin;
    return fin === 'MAX_TOKENS' ? bad('cut', 503) : bad('noout', 503, /^[A-Z_]{2,40}$/.test(why) ? why : 'NONE');
  }
  const fields = job.post ? job.post(out) : {};
  if (!job.post) want.forEach(f => { const v = clean(out[f], 1500); if (v) fields[f] = v; });
  if (!fields) return bad('noout', 503, 'SHAPE');
  return reply({ حقول: fields, باقٍ: Math.max(0, c.daily - nDay - 1) }, 200);
}

async function aiGate(req, a, env, reply) {
  const c = aiConfig(env);
  const bad = (k, status, code) => reply(code ? { خطأ: MSG[k], حال: k, رمز: String(code) } : { خطأ: MSG[k], حال: k }, status);
  if (!c.enabled) return { r: bad('off', 503) };
  if (!mayUse(a)) return { r: reply({ خطأ: 'الاقتراحُ للمعلّمين', حال: 'forbidden' }, 403) };
  if (!c.configured) return { r: bad('nokey', 503) };
  if (!c.model) return { r: bad('model', 503) };
  let b = null; try { b = await req.json(); } catch (e) { b = null; }
  return { c, bad, b };
}

export async function aiPrep(req, a, env, reply, fetchImpl) {
  const G = await aiGate(req, a, env, reply);
  if (G.r) return G.r;
  const { c, bad, b } = G;
  const record = clean(b && b.record, c.maxIn + 1);
  if (!record) return bad('empty', 400);
  if (record.length > c.maxIn) return bad('long', 400);
  const lesson = clean(b && b.lesson, 300);
  const want = (Array.isArray(b && b.fields) ? b.fields : Object.keys(AI_FIELDS)).filter(f => AI_FIELDS[f]);
  if (!want.length) return bad('empty', 400);
  const sys = 'أنت تكتب خاناتِ دفترِ تحضيرِ معلّمِ لغةٍ عربيّةٍ في مدارسِ الكويت، ليقرأه رئيسُ القسمِ فيعرفَ ما جرى في الحصّة. ' +
    'اعتمدْ **فقط** على سجلِّ ما نُفِّذ في العرضِ المرفق، ولا تخترعْ نشاطًا أو سؤالًا أو مصدرًا لم يَرِدْ فيه، ولا تنسبْ شيئًا إلى الوزارة. ' +
    'فصحى سهلةٌ موجزة، بلا تشكيلٍ إلّا ما يرفع لبسًا، وبلا مقدّمات. أرجِعْ JSON فيه مفتاحٌ لكلِّ خانةٍ مطلوبةٍ قيمتُه نصّ.';
  const ask = 'الدرس: ' + lesson + '\nالخاناتُ المطلوبة:\n' + want.map(f => '- ' + f + ': ' + AI_FIELDS[f]).join('\n') +
    '\n\nسجلُّ ما نُفِّذ في العرض:\n' + record;
  return aiRun(a, env, reply, fetchImpl, c, bad, { want, sys, ask });
}

/* ============================================================
   📝 **إكمالُ الاختبارِ القصيرِ بالذكاء** (`kind: 'qz'` — أمرُ المالك ٢٠٢٦-١٠-٠٧: «ما ينقص أنت كمِّلْه وضعْ
   عليه إشارةَ أنّ هذا من الذكاءِ حتّى يراجعَه المعلّم، فأهمُّ شيءٍ تحافظ على قالبِ وشروطِ التوجيه»)
   ============================================================
   المتصفّحُ يبني الاختبارَ من بنوكِ الوزارةِ أوّلًا، ثمّ يرسل **ما نقصَ وحدَه** (`need`: المجالُ والنوع)
   مع المظلّةِ ودرسَي البلاغةِ والنحو؛ فيكتب Gemini أسئلةً **على شروطِ دليلِ التقييم**: على المظلّةِ حصرًا،
   والنحوُ والبلاغةُ وظيفيّان بمثال، والمقاليُّ بفعلٍ لا بـ«هل/متى/أين/مَن/كم»، ولا «جميع ما سبق».
   ⚖️ والمنصّةُ تسِمُ كلَّ ما يعود 🤖 في نموذجِ الإجابةِ وتقريرِ الاستيفاء — والتحقّقُ من الشكلِ ههنا. */
/* 🔟 والعاشرُ يقسم مقاليَّ الفهم (خطّةُ الأداء): «البناءُ اللغويّ» و«جمالياتُ النصّ» مجالان يُطلَبان وحدَهما */
const QZ_DOM = { fahm: 'الفهم والاستيعاب', tharwa: 'المعجم / الثروة اللغوية والدلالة', balagha: 'فنون البلاغة', nahw: 'قواعد النحو والصرف',
  lughawi: 'الفهم — البناء اللغوي للنص (أسلوبٌ أو تركيبٌ في المظلّة ودلالتُه)', jamal: 'الفهم — جماليات النص (صورةٌ أو لفظٌ موحٍ في المظلّة وأثرُه)',
  tadhawuq: 'البلاغة — التذوّق الفنّيّ (أثرُ محسّنٍ بديعيٍّ أو صورةٍ فنّيّةٍ في آيةٍ أو عبارةٍ من المظلّة)' };
/* 🧩 **صيغُ الزملاء** (نموذجا العشماوي وكرسوع، أمرُ المالك ٢٠٢٦-١٠-٠٧: «حاكِ اختباراتِ المعلّمين الأخر») — لكلِّ مجالٍ
   ما جاء فيهما، والسؤالُ كلُّه على النصِّ المطبوعِ أمامَ الطالب */
const QZ_HOW = {
  'fahm|e': 'مثل: استخلصِ الغايةَ من… · بيِّنْ دلالةَ تكرارِ التعبيرِ القرآنيّ (…) · اشرحِ التعبيرَ (…) · علِّلْ… · استدلَّ من الآياتِ على معنى (…)',
  'fahm|m': 'مثل: علاقةُ ما تحته خطٌّ بما قبله (تعليل · نتيجة · تفصيل · إجمال) — وحينئذٍ أرجِعْ u = العبارةَ التي تحتها خطٌّ منقولةً من المظلّةِ حرفًا؛ أو دلالةُ تنكيرِ كلمةٍ من المظلّة',
  'tharwa|e': 'مثل: وظِّفْ مرادفَ الفعلِ (…) أو الكلمةَ (…) من المظلّةِ في جملةٍ من إنشائك توضّح معناها',
  'tharwa|m': 'مثل: جمعُ (…) أو مرادفُ (…) أو مفردُ (…) أو تصريفٌ مناسبٌ من مادّةِ كلمةٍ في المظلّة',
  'tadhawuq|e': 'مثل: قال تعالى: «…» — بيِّنْ أثرَ المحسّنِ البديعيِّ (أو الصورةِ الفنّيّة) في المعنى، والعبارةُ منقولةٌ من المظلّةِ حرفًا'
};
function aiQuiz(b, a, env, reply, fetchImpl, c, bad) {
  const passage = clean(b && b.passage, 900);
  if (!passage) return bad('topic', 400);
  const need = (Array.isArray(b && b.need) ? b.need : []).slice(0, 10)
    .map(x => ({ d: String(x && x.d || ''), t: x && x.t === 'e' ? 'e' : 'm' })).filter(x => QZ_DOM[x.d]);
  if (!need.length) return bad('empty', 400);
  const title = clean(b && b.title, 120), grade = clean(b && b.grade, 60);
  const bal = clean(b && b.balagha, 120), nahw = clean(b && b.nahw, 120);
  const sys = 'أنت مُعِدُّ اختباراتٍ قصيرةٍ للغةِ العربيّةِ في المرحلةِ الثانويّةِ بدولةِ الكويت، تلتزم «دليلَ التقييم» الصادرَ عن التوجيهِ الفنّيّ: ' +
    'أسئلةُ الفهمِ والثروةِ على المظلّةِ المرفقةِ حصرًا — لا تسألْ عمّا ليس فيها؛ والثروةُ عن كلمةٍ واردةٍ في المظلّةِ بمعناها في سياقِها. ' +
    'أسئلةُ النحوِ والصرفِ وظيفيّةٌ لا نظريّة، والبلاغةُ على الأمثلة: كلُّ سؤالٍ فيهما يحمل مثالًا (جملةً بين قوسين) يُعمَل فيه، لا تعريفًا يُستظهَر. ' +
    'الموضوعيُّ اختيارٌ من متعدّدٍ بأربعةِ بدائلَ متقاربةِ الطول، صحيحٌ واحدٌ منها، بلا «جميع ما سبق» ولا «لا شيء ممّا سبق». ' +
    'كلُّ سؤالٍ في الفهمِ والثروةِ والتذوّقِ يدور على النصِّ المطبوعِ أمامَ الطالبِ (المظلّة) — فما يقتبسه منها يُنقَل حرفًا. ' +
    'المقاليُّ يبدأ بفعلٍ دالٍّ على المطلوب (وضِّحْ · بيِّنْ · علِّلْ · استخرجْ · وازِنْ · اشرحْ) ولا يبدأ بهل أو متى أو أين أو مَن أو كم، وجوابُه النموذجيُّ سطرٌ إلى ثلاثة. ' +
    'فصحى سليمةٌ مضبوطةٌ فيما يُلبِس. لا تنسبْ شيئًا إلى الوزارة.';
  const ask = (title ? 'النصّ: ' + title + '\n' : '') + (grade ? 'الصفّ: ' + grade + '\n' : '') + 'المظلّة:\n' + passage +
    (bal ? '\nدرسُ البلاغة: ' + bal : '') + (nahw ? '\nدرسُ النحو: ' + nahw : '') +
    '\nالمطلوب (سؤالٌ لكلِّ بندٍ بترتيبِه، d المجالُ و t النوع: m موضوعيّ، e مقاليّ):\n' +
    need.map((x, i) => (i + 1) + '. d=' + x.d + ' (' + QZ_DOM[x.d] + ')، t=' + x.t + (QZ_HOW[x.d + '|' + x.t] ? ' — ' + QZ_HOW[x.d + '|' + x.t] : '')).join('\n') +
    '\nأرجِعْ items: لكلِّ بندٍ {d, t, q, opts, key, a, u} — opts أربعةُ بدائلَ والـkey رقمُ الصحيحِ منها (٠–٣) في الموضوعيّ، و a الجوابُ النموذجيّ، و u (اختياريّ) عبارةٌ من المظلّةِ حرفًا يُخَطُّ تحتها إن قال السؤالُ «ما تحته خطّ».';
  const schema = { type: 'OBJECT', required: ['items'], properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', required: ['d', 't', 'q', 'a'],
    properties: { d: { type: 'STRING' }, t: { type: 'STRING' }, q: { type: 'STRING' }, opts: { type: 'ARRAY', items: { type: 'STRING' } },
      key: { type: 'INTEGER' }, a: { type: 'STRING' }, u: { type: 'STRING' } } } } } };
  /* ✅ ما يعود يُفحَص شكلُه: مجالٌ معروف، والموضوعيُّ أربعةُ بدائلَ ومفتاحٌ ٠–٣ — وما سواه يُطرَح */
  const post = (out) => {
    const items = (Array.isArray(out && out.items) ? out.items : []).slice(0, 12).map(it => {
      const d = String(it && it.d || ''), t = it && it.t === 'e' ? 'e' : 'm', q = clean(it && it.q, 400), ans = clean(it && it.a, 600);
      if (!QZ_DOM[d] || !q || !ans) return null;
      /* ما تحته خطٌّ يجب أن يكون في المظلّة نفسِها (بلا حركات) — وإلّا سقط السؤالُ الذي يحيل إليه */
      const strip = (z) => String(z || '').replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED«»﴿﴾"]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/\s+/g, ' ').trim();
      const u = clean(it && it.u, 160);
      if (/تحته خط/.test(strip(q)) && !(u && strip(passage).indexOf(strip(u)) !== -1)) return null;
      const ux = u && strip(passage).indexOf(strip(u)) !== -1 ? { u } : {};
      if (t === 'e') return { d, t, q, a: ans, ...ux };
      const opts = (Array.isArray(it.opts) ? it.opts : []).map(o => clean(o, 160)).filter(Boolean);
      const key = parseInt(it.key, 10);
      if (opts.length !== 4 || !(key >= 0 && key <= 3)) return null;
      if (opts.some(o => /جميع ما سبق|كل ما سبق|لا شيء مما سبق/.test(o))) return null;
      return { d, t, q, opts, key, a: opts[key], ...ux };
    }).filter(Boolean);
    return items.length ? { items } : null;
  };
  return aiRun(a, env, reply, fetchImpl, c, bad, { want: ['items'], sys, ask, schema, post, temp: 0.5 });
}

export async function aiGen(req, a, env, reply, fetchImpl) {
  const G = await aiGate(req, a, env, reply);
  if (G.r) return G.r;
  const { c, bad, b } = G;
  if (b && b.kind === 'qz') return aiQuiz(b, a, env, reply, fetchImpl, c, bad);
  const K = GEN_KINDS[String((b && b.kind) || '')];
  if (!K) return bad('kind', 400);
  const topic = clean(b && b.topic, 200);
  if (!topic) return bad('topic', 400);
  const grade = clean(b && b.grade, 60), notes = clean(b && b.notes, 1200);
  const want = Object.keys(K.fields);
  const sys = 'أنت خبيرٌ في تدريسِ اللغةِ العربيّةِ في المرحلةِ المدرسيّةِ بدولةِ الكويت، تُعِدُّ للمعلّمِ نموذجًا جاهزًا للطباعة: ' + K.name + '. ' +
    'اكتبْ محتوًى عمليًّا محدَّدًا بهذا الموضوعِ نفسِه لا كلامًا عامًّا، بفصحى سهلةٍ موجزة، بلا تشكيلٍ إلّا ما يرفع لبسًا، وبلا مقدّمات. ' +
    'لا تذكرْ أسماءَ أشخاص، ولا تنسبْ شيئًا إلى الوزارةِ أو إلى كتابٍ بعينِه. أرجِعْ JSON فيه مفتاحٌ لكلِّ خانةٍ مطلوبةٍ قيمتُه نصّ، والقوائمُ سطرٌ لكلِّ بند.';
  const ask = 'الموضوع: ' + topic + (grade ? '\nالصفّ: ' + grade : '') + (notes ? '\nمن خطّةِ توزيعِ المنهج: ' + notes : '') +
    '\nالخاناتُ المطلوبة:\n' + want.map(f => '- ' + f + ': ' + K.fields[f]).join('\n');
  return aiRun(a, env, reply, fetchImpl, c, bad, { want, sys, ask, temp: 0.6 });
}
