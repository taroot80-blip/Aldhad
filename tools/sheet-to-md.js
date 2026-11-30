/* ============================================================
   جدولُ «٥ — الخرائطُ والتقاريرُ العلمية» → ملفّاتُ `.md` في درايف
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩): «أريد صيغة md… وأريد الاستغناءَ عن الذكاء
   الاصطناعيّ قدرَ المستطاع». فالطبقتان:

     • **المصدرُ** — تبويبٌ في الجدول، يُحرَّر في الجوّال سطرًا سطرًا.
     • **الصورةُ** — ملفُّ `.md` حقيقيٌّ في مجلَّد علمه، يُقرأ ويُنسَخ
       ويُفتَح بأيِّ محرِّر، **ويُعاد بناؤه من تبويبه في كلِّ تشغيل**.

   ⛔ **فلا يُحرَّر ملفُّ الـ`.md` بيد** — تحريرُه يُمحى في التشغيل الذي
   يليه. وإنّما يُحرَّر تبويبُه في الجدول.

   ============================================================
   ولمَ لا يُنشئ الملفَّ إن غاب؟
   ============================================================
   حساباتُ الخدمة بلا حصّةِ تخزين، فإنشاؤها يُردّ (تفصيلُه في
   `google-drive.js`). فالملفّاتُ تُنشأ مرّةً بيدِ المالك ومعرِّفاتُها في
   `sheets_bank/وثائق.json`؛ وما لا معرِّفَ له **يُقال ولا يُسكَت عنه**.

   ولا يُكتَب إلّا ما تغيَّر: يُقرأ متنُ الملفِّ أوّلًا ويُقابَل — فلا
   تتبدَّل تواريخُ الملفّات في درايف كلَّ ليلةٍ بلا سبب.

     node tools/sheet-to-md.js [--if-configured]
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const S = require('./google-sheets');
const D = require('./google-drive');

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
  if (!S.hasToken()) pause('لا رمزَ وصولٍ إلى قوقل (GOOGLE_ACCESS_TOKEN).');
  if (!fs.existsSync(MAN)) die('لا يوجد sheets_bank/وثائق.json');
  if (!fs.existsSync(SRC)) die('لا يوجد sheets_bank/sources.json');

  const sources = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  const key = Object.keys(sources).find(function (k) {
    return sources[k] && sources[k]['أداة'] === 'وثائق';
  });
  if (!key) pause('لا جدولَ موسومًا «وثائق» في sheets_bank/sources.json.');
  const sheetId = sources[key].id;
  if (!sheetId || /^PASTE_/.test(sheetId)) pause('لم يُملأْ معرِّفُ جدول الوثائق بعد.');

  const docs = JSON.parse(fs.readFileSync(MAN, 'utf8'))['الوثائق'] || [];
  if (!docs.length) die('sheets_bank/وثائق.json بلا وثيقةٍ واحدة.');

  const noFile = docs.filter(function (d) { return !d['ملفّ درايف']; });
  const ready = docs.filter(function (d) { return d['ملفّ درايف']; });

  let live;
  try { live = await S.tabNames(sheetId); }
  catch (e) { pause('لم يُفتَح جدولُ الوثائق: ' + e.message); }
  const have = new Set(live);

  const wanted = ready.filter(function (d) { return have.has(d['تبويب']); });
  const noTab = ready.filter(function (d) { return !have.has(d['تبويب']); });

  /* تُقرأ التبويباتُ كلُّها دفعةً — خمسةٌ في كلِّ طلب */
  const read = await S.readValues(sheetId, wanted.map(function (d) { return d['تبويب']; }),
                                  { render: 'FORMATTED_VALUE' });

  let same = 0, wrote = 0, empty = [];

  for (const d of wanted) {
    const rows = read.values[d['تبويب']] || [];
    const text = rows.map(function (r) {
      const v = r && r.length ? r[0] : '';
      return v === null || v === undefined ? '' : String(v);
    }).join('\n') + '\n';

    if (!text.trim()) { empty.push(d['تبويب']); continue; }

    const now = await D.readMedia(d['ملفّ درايف']).catch(function (e) {
      if (e.status === 404) die('ملفٌّ لا وجودَ له في درايف: ' + d['تبويب'] +
                                ' (' + d['ملفّ درايف'] + ')');
      if (e.status === 403) die('حسابُ الخدمة لا يكتب في: ' + d['تبويب'] +
                                ' — أمُشارَكٌ مجلَّدُه معه محرِّرًا؟');
      throw e;
    });

    if (now === text) { same++; continue; }
    await D.writeMedia(d['ملفّ درايف'], text, 'text/markdown');
    console.log('  ✍️  ' + d['تبويب'] + '.md  —  ' + rows.length + ' سطرًا');
    wrote++;
  }

  console.log('\n📝 ملفّاتُ md في درايف: ' + same + ' على حالها · ' + wrote + ' كُتبت' +
              (empty.length ? ' · ' + empty.length + ' تبويبًا خاويًا (تُرك ملفُّه)' : ''));

  /* حارسان يُقالان ولا يُسقِطان السيرَ: الجدولُ هو المصدرُ وقد يسبق */
  if (noFile.length) {
    console.log('\n⚠️  وثيقةٌ بلا ملفِّ md في درايف (يُنشَأ بيدِ المالك ويُقيَّد معرِّفُه):');
    noFile.forEach(function (d) { console.log('   • ' + d['تبويب']); });
  }
  if (noTab.length) {
    console.log('\n⚠️  وثيقةٌ لها ملفٌّ ولا تبويبَ لها في الجدول:');
    noTab.forEach(function (d) { console.log('   • ' + d['تبويب']); });
  }
})().catch(function (e) { die(e && e.stack || e); });
