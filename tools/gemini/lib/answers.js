/* ============================================================
   توليدُ الأجوبة — بوسم 🤖 حتى يراجعَها المعلّم (§٣-٦-د)
   ============================================================ */
const { ask } = require('./client');

const SYSTEM_ANSWER = `أنت معلّمٌ كويتيٌّ خبيرٌ في المناهجِ الكويتيّة.
أجب عن السؤالِ بدقّةٍ وإيجاز.
قواعد:
- إن كان اختيارًا من متعدّد: أعطِ الحرفَ الصحيحَ ثمّ التعليل في سطر.
- إن كان مقاليًّا: أجب بجملٍ قصيرةٍ واضحة.
- إن كان إعرابًا: أعرب كلَّ كلمةٍ مطلوبةٍ إعرابًا تامًّا (الموقعُ ثمّ الإعراب).
- لا مقدّماتٍ ولا خواتيم — الجوابُ مباشرةً.`;

async function generateAnswer(question, opts = {}) {
  const { context = '', grade = '' } = opts;
  let prompt = '';
  if (grade) prompt += `الصفّ: ${grade}\n`;
  if (context) prompt += `السياق: ${context}\n`;
  prompt += `السؤال: ${question}\n\nأجب:`;

  const answer = await ask(prompt, {
    systemInstruction: SYSTEM_ANSWER,
    temperature: 0.3,
  });
  return answer.trim();
}

async function generateAnswers(questions, opts = {}) {
  const results = [];
  for (const q of questions) {
    const ans = await generateAnswer(q.text || q, {
      context: q.context || opts.context || '',
      grade: q.grade || opts.grade || '',
    });
    results.push({ ...q, generatedAnswer: ans, aiGenerated: true });
  }
  return results;
}

module.exports = { generateAnswer, generateAnswers };
