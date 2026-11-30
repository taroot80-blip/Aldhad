/* ============================================================
   الوثائقُ العلمية → جدولُ «٥ — الخرائطُ والتقاريرُ العلمية»
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩): «القيتهابُ للأكواد البرمجية فقط، والدرايفُ
   لكلِّ الأمور العلمية». فخرائطُ الكتب وتقاريرُ التدقيق ومعاييرُ العمل
   — وهي وثائقُ يقرؤها إنسانٌ ولا يقرؤها محرِّك — بيتُها اليومَ جدولٌ في
   درايف لا مجلَّدٌ في المستودَع.

   ============================================================
   والجدولُ بيتٌ لا مرآة
   ============================================================
   المرآةُ تُمسَح وتُعاد كتابتُها كلَّ ليلة، فتمحو ما كتبه المالكُ فيها.
   وهذه الوثائقُ تُحذَف من المستودَع بعد استقرارها — فلا مصدرَ يُعاد
   منه أصلًا. فالقاعدةُ الواحدةُ ههنا:

     • تبويبٌ قائمٌ في الجدول  ⟵  **لا يُمَسّ** (وإن تغيَّر ملفُّه)
     • تبويبٌ ناقصٌ وملفُّه حاضر ⟵  يُنشَأ ويُملأ مرّةً واحدة
     • تبويبٌ ناقصٌ ولا ملفَّ له ⟵  يُقال ويُعَدُّ مفقودًا (حارس: وثيقةٌ
       حُذفت من المستودَع ولم تبلغِ الجدولَ قبلَه)

   فالسيرُ الليليُّ بعد الاستقرار لا يفعل شيئًا إلّا أن تُكتَب وثيقةٌ
   علميةٌ جديدةٌ في المستودَع — فيحملُها إلى بيتها ويتركها.

   ============================================================
   والصورةُ في الجدول
   ============================================================
   تبويبٌ لكلِّ وثيقة، وعمودٌ واحد (A)، وسطرُ الملفِّ سطرُ الخليّة —
   فالنصُّ يُقرأ من فوقُ إلى تحتُ كما كُتب، ويُحرَّر سطرًا سطرًا،
   ويُنسَخ كما هو إن أُريد ردُّه ملفًّا.

   ⚠️ والشبكةُ الافتراضيةُ ألفُ صفّ، وأطولُ وثيقةٍ عندنا ١٤٩٠ سطرًا —
   فيُطلَب المدى عند الإنشاء (`addTab(…, { rows, cols })`)، وإلّا رُدَّت
   الكتابةُ بـ«تجاوزَ حدودَ الشبكة».

     node tools/docs-to-sheets.js [--if-configured]

   و`--if-configured` يتخطّى بهدوءٍ إن لم يكن ثَمَّ رمزُ وصولٍ أو معرِّفُ
   جدول — كأخواتها في السير.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const G = require('./google-sheets');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'sheets_bank', 'sources.json');
const MAN = path.join(ROOT, 'sheets_bank', 'وثائق.json');
const SOFT = process.argv.includes('--if-configured');

function die(msg) { console.error('❌ ' + msg); process.exit(1); }
function pause(msg) {
  if (SOFT) { console.log('⏸️  ' + msg); process.exit(0); }
  die(msg);
}

(async function main() {
  if (!G.hasToken()) pause('لا رمزَ وصولٍ إلى قوقل (GOOGLE_ACCESS_TOKEN).');
  if (!fs.existsSync(MAN)) die('لا يوجد sheets_bank/وثائق.json');
  if (!fs.existsSync(SRC)) die('لا يوجد sheets_bank/sources.json');

  const sources = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  const key = Object.keys(sources).find(function (k) {
    return sources[k] && sources[k]['أداة'] === 'وثائق';
  });
  if (!key) pause('لا جدولَ موسومًا «وثائق» في sheets_bank/sources.json.');
  const id = sources[key].id;
  if (!id || /^PASTE_/.test(id)) pause('لم يُملأْ معرِّفُ جدول الوثائق بعد في sources.json.');

  const docs = JSON.parse(fs.readFileSync(MAN, 'utf8'))['الوثائق'] || [];
  if (!docs.length) die('sheets_bank/وثائق.json بلا وثيقةٍ واحدة.');

  let existing;
  try { existing = await G.tabNames(id); }
  catch (e) { pause('لم يُفتَح جدولُ الوثائق (أمُشارَكٌ مع حساب الخدمة؟): ' + e.message); }
  const have = new Set(existing);

  /* والقائمُ الفارغُ ليس مستقرًّا: تبويبٌ أُنشئ ثمّ رُدَّت كتابتُه يبقى
     خواءً، فيُملأ ولا يُحسَب من المستقرّ. */
  const hollow = new Set(await G.emptyTabs(id, docs
    .map(function (d) { return d['تبويب']; })
    .filter(function (t) { return have.has(t); })));
  if (hollow.size) console.log('  ⌛ تبويباتٌ قائمةٌ خاويةٌ تُملأ: ' + hollow.size);

  let settled = 0, written = 0, lost = [];

  for (const d of docs) {
    const tab = d['تبويب'];
    const rel = d['ملف'];

    /* بيتُها قائمٌ عامرٌ — فلا يُمَسّ، ولو تغيَّر ملفُّها في المستودَع */
    if (have.has(tab) && !hollow.has(tab)) { settled++; continue; }

    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) { lost.push(tab + '  ←  ' + rel); continue; }

    const lines = fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n').split('\n');
    /* آخرُ سطرٍ فارغٌ من `\n` الختاميّ — لا يُنقَل */
    if (lines.length && lines[lines.length - 1] === '') lines.pop();

    /* وثيقةٌ = ثلاثةُ طلباتِ كتابة، والحدُّ ستّون في الدقيقة — فتُمهَل
       الدقيقةُ حقَّها. و`call` تنتظر وتعيد إن جاء ٤٢٩ رغم ذلك. */
    if (written) await new Promise(function (r) { setTimeout(r, 3000); });

    if (!have.has(tab)) await G.addTab(id, tab, { rows: lines.length + 20, cols: 1 });
    const n = await G.writeTab(id, tab, lines.map(function (l) { return [l]; }));
    console.log('  ✍️  ' + tab + '  —  ' + n + ' سطرًا  (' + rel + ')');
    written++;
  }

  console.log('\n📄 وثائقُ العلم في جدولها: ' +
              settled + ' مستقرّة · ' + written + ' مكتوبةً الآن' +
              (lost.length ? ' · ' + lost.length + ' مفقودة' : ''));

  if (lost.length) {
    console.error('\n⚠️  وثيقةٌ لا تبويبَ لها ولا ملفَّ — حُذفت قبل أن تبلغَ بيتَها:');
    lost.forEach(function (l) { console.error('   • ' + l); });
    process.exit(1);
  }
})().catch(function (e) { die(e && e.stack || e); });
