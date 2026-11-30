/* ============================================================
   عميلُ Gemini API — نصٌّ ورؤية
   ============================================================
   يقرأ GEMINI_API_KEY من .env أو متغيّرات البيئة.
   لا اعتماديّات خارجيّة — fetch المدمج في نود ≥١٨.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { getKey } = require('./env');

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-3.5-flash';
const TIMEOUT_MS = 120_000;

function apiKey() {
  const k = getKey();
  if (!k) throw new Error('GEMINI_API_KEY غير موجود — أضفه في .env');
  return k;
}

async function generate(parts, opts = {}) {
  const {
    model = DEFAULT_MODEL,
    systemInstruction = null,
    temperature = undefined,
    maxTokens = undefined,
    responseSchema = undefined,
    responseMimeType = undefined,
  } = opts;

  const key = apiKey();
  /* 🔐 المفتاحُ في ترويسةٍ لا في الرابط — الروابطُ تُحفَظ في سجلّاتِ الوسطاءِ والخوادم */
  const url = `${BASE}/models/${model}:generateContent`;

  const body = {
    contents: [{ role: 'user', parts }],
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  const gc = {};
  if (temperature !== undefined) gc.temperature = temperature;
  if (maxTokens !== undefined) gc.maxOutputTokens = maxTokens;
  if (responseMimeType) gc.responseMimeType = responseMimeType;
  if (responseSchema) gc.responseSchema = responseSchema;
  if (Object.keys(gc).length) body.generationConfig = gc;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Gemini ${res.status}: ${txt.slice(0, 400)}`);
  }
  return res.json();
}

function extractText(response) {
  const c = response?.candidates?.[0]?.content;
  if (!c) return '';
  return c.parts.map(p => p.text || '').join('');
}

async function ask(prompt, opts = {}) {
  const res = await generate([{ text: prompt }], opts);
  return extractText(res);
}

async function vision(imagePath, prompt, opts = {}) {
  const buf = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath).toLowerCase();
  const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf' }[ext] || 'image/jpeg';
  const parts = [
    { inlineData: { mimeType: mime, data: buf.toString('base64') } },
    { text: prompt },
  ];
  const res = await generate(parts, opts);
  return extractText(res);
}

async function visionJSON(imagePath, prompt, schema, opts = {}) {
  const buf = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath).toLowerCase();
  const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf' }[ext] || 'image/jpeg';
  const parts = [
    { inlineData: { mimeType: mime, data: buf.toString('base64') } },
    { text: prompt },
  ];
  const res = await generate(parts, {
    ...opts,
    responseMimeType: 'application/json',
    responseSchema: schema,
  });
  const text = extractText(res);
  return JSON.parse(text);
}

async function doctor() {
  const key = getKey();
  if (!key) return { ok: false, error: 'GEMINI_API_KEY غير موجود' };
  try {
    const url = `${BASE}/models/${DEFAULT_MODEL}`;
    const res = await fetch(url, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}: ${t.slice(0, 200)}` };
    }
    const info = await res.json();
    return { ok: true, model: info.displayName || info.name, inputLimit: info.inputTokenLimit, outputLimit: info.outputTokenLimit };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { generate, extractText, ask, vision, visionJSON, doctor, DEFAULT_MODEL };
