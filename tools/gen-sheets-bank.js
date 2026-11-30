#!/usr/bin/env node
/* ============================================================
   نسختا الاستيراد في sheets_bank/ — منصّة فرسان العربية
   ============================================================
   ينسخُ ملفَّي العمل من `content/` إلى `sheets_bank/` بأسماءٍ عربيّةٍ
   واضحةٍ تُرى في غيتهاب بلا بحث، ليستوردَهما المالكُ في قوقل شيت.

   **نسختا تهيئةٍ لا مصدرَ حقيقة**: تُستورَدان في قوقل شيت مرّةً واحدةً
   في العمر ثمّ لا يُحتاج إليهما — ولذلك **لا يُشغَّل هذا المولِّد في أيِّ
   سيرٍ آليّ**: لو شُغِّل لتضاعف حجمُ كلِّ تعديلِ محتوًى في المستودع بلا
   فائدة. والحقيقةُ في `content/*.xlsx`، أو في قوقل شيت بعد التهيئة.

   ويُعاد تشغيلُه يدويًّا إن أراد المالكُ نسخةً طازجةً ليُعيدَ الاستيراد.

   التشغيل: node tools/gen-sheets-bank.js
   ============================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'sheets_bank');

const MAP = {
  'rest.xlsx':   'نسخة-التهيئة — بنوك العلوم.xlsx',
  'school.xlsx': 'نسخة-التهيئة — بنوك المدرسة.xlsx',
  'mantiq.xlsx': 'نسخة-التهيئة — بنك مباحث الألفاظ.xlsx',
};

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

let changed = 0;
Object.entries(MAP).forEach(([src, dst]) => {
  const from = path.join(ROOT, 'content', src);
  const to = path.join(OUT, dst);
  if (!fs.existsSync(from)) { console.error('✖ لا يوجد content/' + src); process.exit(1); }
  const buf = fs.readFileSync(from);
  const same = fs.existsSync(to) && Buffer.compare(buf, fs.readFileSync(to)) === 0;
  if (!same) { fs.writeFileSync(to, buf); changed++; }
  console.log((same ? '  = ' : '  ✎ ') + dst + '  (' + Math.round(buf.length / 1024) + ' ك.ب)');
});

console.log(changed ? `\n✅ حُدِّثت ${changed} نسخة.\n` : '\n✅ النسختان مطابقتان.\n');
