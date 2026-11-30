/* ============================================================
   OCR — استخراجُ أسئلةِ الوزارة من صور الامتحانات
   ============================================================
   يقرأ صورةً (jpg/png/pdf) ويُخرِج JSON منظَّمًا:
   - أسئلة اختيار من متعدّد (MCQ)
   - أسئلة مقاليّة (essay)
   - معلومات الترويسة (صفّ، مادّة، فصل، سنة)
   ============================================================ */
const { vision, visionJSON } = require('./client');

const SYSTEM_OCR = `أنت مستخرجُ أسئلةٍ من أوراقِ اختباراتِ وزارةِ التربيةِ الكويتيّة.
اقرأ الصورةَ بدقّةٍ تامّة — كلُّ حرفٍ وحركةٍ وعلامةٍ كما هي في الورقة.
قواعد:
- انقل النصَّ حرفيًّا بلا تصحيحٍ ولا إعادةِ صياغة.
- الأرقامُ العربيّةُ تبقى عربيّة (١٢٣)، والإنجليزيّةُ تبقى إنجليزيّة.
- حافظ على ترتيبِ الأسئلةِ كما في الورقة.
- إن كان السؤالُ اختيارًا من متعدّد: انقل الخياراتِ كلَّها بترتيبها.
- إن كان مقاليًّا (أكمل، استخرج، أعرب، علّل): انقل نصَّ السؤالِ كاملًا.
- إن وُجِد نموذجُ إجابةٍ أو مفتاحُ تصحيح: انقل الجوابَ في حقل answer.
- إن لم تتمكّن من قراءة كلمة: ضعها بين [؟…؟].`;

const MCQ_SCHEMA = {
  type: 'OBJECT',
  properties: {
    header: {
      type: 'OBJECT',
      properties: {
        grade: { type: 'STRING' },
        subject: { type: 'STRING' },
        semester: { type: 'STRING' },
        year: { type: 'STRING' },
        examType: { type: 'STRING' },
        duration: { type: 'STRING' },
      },
    },
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          num: { type: 'INTEGER' },
          type: { type: 'STRING', enum: ['mcq', 'essay', 'fill', 'match', 'truefalse'] },
          text: { type: 'STRING' },
          options: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          answer: { type: 'STRING' },
          marks: { type: 'NUMBER' },
          section: { type: 'STRING' },
        },
        required: ['num', 'type', 'text'],
      },
    },
    notes: { type: 'STRING' },
  },
  required: ['questions'],
};

async function ocrExam(imagePath, opts = {}) {
  const { raw = false } = opts;
  if (raw) {
    return vision(imagePath, SYSTEM_OCR + '\n\nاقرأ كلَّ ما في الصورةِ نصًّا عربيًّا منسَّقًا.', {
      systemInstruction: SYSTEM_OCR,
      temperature: 0.1,
    });
  }

  return visionJSON(imagePath, 'استخرج كلَّ الأسئلةِ من هذه الورقة. إن وُجِدَ جوابٌ أو مفتاحُ تصحيحٍ فانقله في حقل answer.', MCQ_SCHEMA, {
    systemInstruction: SYSTEM_OCR,
    temperature: 0.1,
  });
}

async function ocrText(imagePath) {
  return vision(imagePath, 'اقرأ النصَّ العربيَّ في هذه الصورةِ كاملًا — حرفيًّا بلا تصحيحٍ ولا حذف.', {
    temperature: 0.1,
  });
}

module.exports = { ocrExam, ocrText };
