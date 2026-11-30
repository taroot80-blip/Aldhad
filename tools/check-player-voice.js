#!/usr/bin/env node
/* ============================================================
   حارسُ لسانِ اللاعب
   ============================================================
   بأمرِ المالك: «الأسماءُ التي بيننا برمجيًّا وتنظيميًّا يجب ألّا تظهر
   عند اللاعبين إلا بصيغٍ تناسب اللعب».

   وبيننا وبين أنفسنا ألفاظُ صنعةٍ لا بدَّ منها: محرّكٌ ومدقّقٌ وجلسةٌ
   وطابورٌ وبذرةٌ وخريطةٌ وأولويةٌ ونمطٌ ومواصفة. وهي في الشيفرة
   والتعليقات والوثائق **صواب** — بها يُفهم البناء. وإنما تفسد حين
   تُقال للّاعب، فتُخرجه من اللعب إلى ورشة العمل.

   فهذا الحارسُ يقرأ **النصوصَ الظاهرة وحدَها** في ملفّات العرض،
   ويرفض ما تسرّب إليها من ذلك اللسان. ولا يقرأ التعليقاتِ ولا أسماءَ
   الدوالِّ ولا المفاتيحَ البرمجية.

     node tools/check-player-voice.js

   وإذا لزم لفظٌ منها لمعنًى لا يُؤدَّى بغيره، فموضعُ الاستثناء
   `ALLOW` أدناه ومعه سببُه — استثناءٌ مكتوبٌ خيرٌ من حارسٍ مُعطَّل.
   ============================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/* ملفّاتُ العرض: ما يراه اللاعب. وما عداها (المحرّكات والبيانات
   والأدوات) لسانُه لسانُ الصنعة ولا يُحاسَب عليه. */
const FILES = [
  'assets/sarf/sarf-ui.js',
  'assets/balagha/maani-ui.js',
  'assets/sahat-ui.js',
  'assets/academy/shell.js',
  'alsad/assets/school-mode.js',
  'assets/academy/host-mode.js',
  'assets/academy/tower-mode.js',
  'data/sahat.js',
  'assets/academy/journey-router.js',
  'index.html', 'sarf.html', 'balagha.html', 'sahat.html',
  'tower.html', 'review.html', 'play.html', 'assets/play/play.js',
  /* المنصّةُ المدرسيّة — على اللسان نفسِه */
  'alsad/assets/alsad-shell.js', 'alsad/assets/mu3allim.js', 'alsad/assets/intro-alsad.js',
  'alsad.html', 'alsad-qal3a.html', 'mu3allim.html'
];

/* الألفاظُ الممنوعةُ في نصّ اللاعب، ومعها البديلُ المقترَح */
const BANNED = [
  ['المحرّك', 'لا تُسمِّ للّاعب وحدةً برمجية — قلْ ما تفعل: «تُركَّب لك»'],
  ['المدقّق', 'اسمُ وحدةٍ عندنا'],
  ['المصنع', 'اسمُ وحدةٍ عندنا'],
  ['طابور', 'بنيةُ بيانات — قلْ «ما يُراجَع» أو «الإعادة»'],
  ['البذرة', 'تفصيلٌ خوارزميّ'],
  ['خوارزم', 'لفظُ صنعة'],
  ['مواصفة', 'لفظٌ تنظيميّ — قلْ ما يناله اللاعبُ منها'],
  ['متزامن', 'لفظٌ تقنيّ'],
  ['مزامنة', 'لفظٌ تقنيّ'],
  ['تكيّفي', 'لفظُ صنعة — قلْ ما يفعله: «يثبّت ما يتفلَّت»'],
  ['أولويةُ', 'رقمٌ من الحساب الداخليّ'],
  ['المولَّد', 'وصفُ طريقة الإنتاج، لا شأنَ للّاعب بها'],
  ['Structured', 'لفظٌ أجنبيّ تقنيّ'],
  ['localStorage', 'تفصيلٌ تقنيّ'],
  ['API', 'لفظٌ تقنيّ'],
  ['JSON', 'لفظٌ تقنيّ'],
  ['debug', 'لفظٌ تقنيّ'],
  ['قاعدةُ البيانات', 'لفظٌ تقنيّ']
];

/* استثناءاتٌ مقصودةٌ ومعلَّلة */
const ALLOW = [
  /* «الخريطة» في «خريطةُ القواعد» و«خريطةُ التقدّم» صارت اسمَ شاشةٍ
     يعرفها اللاعب، لا اسمَ بنيةٍ عندنا. */
  'خريطةُ القواعد', 'خريطة القواعد', 'خريطةُ التقدّم',
  /* «الرمز» الذي يُنسَخ ويُلصَق شيءٌ يمسكه اللاعبُ بيده ويُسمّيه رمزًا. */
  'رمز', 'الرمز', 'رمزًا', 'رمزٍ', 'الرمزَ', 'الرمزُ', 'برمز', 'برمزٍ',
  /* «مهمّة» لسانُ فرسانٍ لا لسانُ برمجة: للفارس مهامّ. */
  'مهمّة', 'مهامّ', 'المهمّة', 'المهامّ', 'مهامٍّ', 'المهامَّ', 'مهمّةً',
  /* «الجلسة» لم تُستعمل في نصّ ظاهر؛ وإن استُعملت فبمعنى مجلس اللعب. */
  'سجلّ المعلم', 'سجلّ المعلّم'
];

let pass = 0, fail = 0;
const hits = [];

/* استخراجُ النصوص الظاهرة: ما بين علامتَي اقتباسٍ في الشيفرة، والنصُّ
   بين الوسوم في HTML. والتعليقاتُ تُنزَع أوّلًا فلا تُحاسَب. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function visibleStrings(src, isHtml) {
  const out = [];
  const clean = stripComments(src);
  /* السلاسلُ النصية في الشيفرة */
  const re = /'([^'\\\n]{2,})'|"([^"\\\n]{2,})"/g;
  let m;
  while ((m = re.exec(clean))) {
    const v = m[1] || m[2];
    /* ما لا حرفَ عربيًّا فيه ليس نصًّا للّاعب (مسارات، أصناف، مفاتيح) */
    if (/[؀-ۿ]/.test(v)) out.push(v);
  }
  if (isHtml) {
    /* النصُّ الظاهر بين الوسوم */
    const body = clean.replace(/<script[\s\S]*?<\/script>/g, ' ')
                      .replace(/<style[\s\S]*?<\/style>/g, ' ');
    body.replace(/>([^<]{2,})</g, function (_, t) {
      if (/[؀-ۿ]/.test(t)) out.push(t.trim());
      return '';
    });
  }
  return out;
}

FILES.forEach(function (rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return;
  const src = fs.readFileSync(abs, 'utf8');
  const strings = visibleStrings(src, /\.html$/.test(rel));
  strings.forEach(function (s) {
    if (ALLOW.some(function (a) { return s.indexOf(a) >= 0 && s.length <= a.length + 4; })) return;
    BANNED.forEach(function (pair) {
      const word = pair[0];
      if (s.indexOf(word) < 0) return;
      /* استثناءٌ يشمل السلسلةَ كلَّها */
      if (ALLOW.some(function (a) { return s.indexOf(a) >= 0 && a.indexOf(word) >= 0; })) return;
      hits.push({ file: rel, word: word, why: pair[1], text: s.slice(0, 90) });
    });
  });
  pass++;
});

console.log('\n=== لسانُ اللاعب ===\n');
console.log('فُحص ' + pass + ' ملفًّا من ملفّات العرض.');
if (hits.length) {
  fail = hits.length;
  console.log('\nتسرَّب لسانُ الصنعة إلى نصّ اللاعب في ' + hits.length + ' موضعًا:\n');
  hits.forEach(function (h) {
    console.log('  ✗ ' + h.file);
    console.log('     اللفظ: «' + h.word + '» — ' + h.why);
    console.log('     النصّ: ' + h.text);
  });
} else {
  console.log('لا شيءَ من ألفاظ الصنعة في نصوص اللاعب.');
}
console.log('\n' + (fail ? '❌' : '✅') + ' لسانُ اللاعب — ' +
  (fail ? fail + ' تسرُّبًا' : 'سليم') + '\n');
process.exit(fail ? 1 : 0);
