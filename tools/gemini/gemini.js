#!/usr/bin/env node
/* ============================================================
   gemini — أدواتُ الذكاءِ الاصطناعيِّ لمنصّةِ دار الضاد
   ============================================================
   شغّلْه:  node tools/gemini/gemini.js <أمر>

   الأوامر:
     doctor                        فحصُ المفتاحِ والاتّصال
     ocr <صورة> [--raw]            استخراجُ الأسئلةِ من صورةِ امتحان
     ocr-text <صورة>               قراءةُ نصٍّ عربيٍّ من صورة
     answer <سؤال> [--grade ٧]     توليدُ جوابٍ (يُوسَم 🤖)
     answer-batch <ملف.json>       توليدُ أجوبةٍ لدفعةِ أسئلة

   المفتاح:
     ضعه في .env بجذر المشروع:
     GEMINI_API_KEY=AIza...
   ============================================================ */
const fs = require('fs'), path = require('path');
const { getKey } = require('./lib/env');
const client = require('./lib/client');

function parseArgs(argv) {
  const out = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) out.flags[a.slice(2, eq)] = a.slice(eq + 1);
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out.flags[a.slice(2)] = argv[++i];
      else out.flags[a.slice(2)] = true;
    } else out._.push(a);
  }
  return out;
}

async function cmdDoctor() {
  console.log('فحصُ Gemini API...');
  const key = getKey();
  if (!key) {
    console.error('✗ GEMINI_API_KEY غير موجود');
    console.error('  أضفه في .env بجذر المشروع:');
    console.error('  GEMINI_API_KEY=AIza...');
    process.exit(1);
  }
  console.log('✓ المفتاح موجود (' + key.slice(0, 8) + '…)');

  const r = await client.doctor();
  if (!r.ok) {
    console.error('✗ فشل الاتّصال: ' + r.error);
    process.exit(1);
  }
  console.log('✓ النموذج: ' + r.model);
  console.log('  حدّ الإدخال: ' + r.inputLimit?.toLocaleString() + ' توكن');
  console.log('  حدّ الإخراج: ' + r.outputLimit?.toLocaleString() + ' توكن');
  console.log('\n✓ جاهزٌ للعمل');
}

async function cmdOcr(args) {
  const imgPath = args._[1];
  if (!imgPath) { console.error('حدّد مسارَ الصورة: gemini ocr <صورة>'); process.exit(1); }
  const abs = path.resolve(imgPath);
  if (!fs.existsSync(abs)) { console.error('الملفُّ غيرُ موجود: ' + abs); process.exit(1); }

  const { ocrExam } = require('./lib/ocr');
  console.error('جارٍ استخراجُ الأسئلة من: ' + path.basename(abs) + ' ...');

  const result = await ocrExam(abs, { raw: !!args.flags.raw });
  if (args.flags.raw) {
    console.log(result);
  } else {
    const out = args.flags.out;
    const json = JSON.stringify(result, null, 2);
    if (out) {
      fs.writeFileSync(out, json, 'utf8');
      console.error('✓ حُفِظ في ' + out);
      console.error('  ' + (result.questions?.length || 0) + ' سؤال');
    } else {
      console.log(json);
    }
  }
}

async function cmdOcrText(args) {
  const imgPath = args._[1];
  if (!imgPath) { console.error('حدّد مسارَ الصورة: gemini ocr-text <صورة>'); process.exit(1); }
  const abs = path.resolve(imgPath);
  if (!fs.existsSync(abs)) { console.error('الملفُّ غيرُ موجود: ' + abs); process.exit(1); }

  const { ocrText } = require('./lib/ocr');
  console.error('جارٍ قراءةُ النصّ من: ' + path.basename(abs) + ' ...');
  const result = await ocrText(abs);
  console.log(result);
}

async function cmdAnswer(args) {
  const question = args._[1];
  if (!question) { console.error('حدّد السؤال: gemini answer "نص السؤال"'); process.exit(1); }

  const { generateAnswer } = require('./lib/answers');
  console.error('جارٍ توليدُ الجواب...');
  const answer = await generateAnswer(question, { grade: args.flags.grade || '' });
  console.log('🤖 ' + answer);
}

async function cmdAnswerBatch(args) {
  const filePath = args._[1];
  if (!filePath) { console.error('حدّد ملفَّ الأسئلة: gemini answer-batch <ملف.json>'); process.exit(1); }
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) { console.error('الملفُّ غيرُ موجود: ' + abs); process.exit(1); }

  const questions = JSON.parse(fs.readFileSync(abs, 'utf8'));
  if (!Array.isArray(questions)) { console.error('الملفُّ يجب أن يحتويَ مصفوفةً من الأسئلة'); process.exit(1); }

  const { generateAnswers } = require('./lib/answers');
  console.error('جارٍ توليدُ ' + questions.length + ' جواب...');
  const results = await generateAnswers(questions, { grade: args.flags.grade || '' });

  const out = args.flags.out || abs.replace(/\.json$/, '-answered.json');
  fs.writeFileSync(out, JSON.stringify(results, null, 2), 'utf8');
  console.error('✓ حُفِظ في ' + out);
  console.error('  ' + results.filter(r => r.generatedAnswer).length + ' جواب (🤖 مولَّد)');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  switch (cmd) {
    case 'doctor': return cmdDoctor();
    case 'ocr': return cmdOcr(args);
    case 'ocr-text': return cmdOcrText(args);
    case 'answer': return cmdAnswer(args);
    case 'answer-batch': return cmdAnswerBatch(args);
    default:
      console.log('أدواتُ Gemini AI لمنصّةِ دار الضاد');
      console.log('');
      console.log('الأوامر:');
      console.log('  doctor                        فحصُ المفتاح');
      console.log('  ocr <صورة> [--raw] [--out f]  استخراجُ أسئلةٍ من صورة');
      console.log('  ocr-text <صورة>               قراءةُ نصّ من صورة');
      console.log('  answer "سؤال" [--grade ٧]     توليدُ جواب 🤖');
      console.log('  answer-batch <ملف.json>       توليدُ أجوبةٍ لدفعة');
      if (!getKey()) {
        console.log('');
        console.log('⚠ المفتاحُ غيرُ موجود — أضفه في .env:');
        console.log('  GEMINI_API_KEY=AIza...');
      }
  }
}

main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
