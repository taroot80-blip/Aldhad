#!/usr/bin/env node
/* ============================================================
   تبويباتُ جداولِ قوقل شيت — كما هي في درايف
   ============================================================
   أداةُ تشخيصٍ لا تكتب شيئًا. سببُ وجودها عطبٌ وقع ٢٠٢٦-٠٩:

     ✖ صفحة "الورقة1": اسم غير معروف

   تبويبٌ فارغٌ افتراضيٌّ بقي في أحد الجداول، فصار `xlsx-to-banks.js`
   يسقط عليه في **كلِّ** تشغيل، فتعطّلت المزامنةُ عشرَ مرّاتٍ متتالية
   ولم يُعرَف في أيِّ جدولٍ هو — لأنّ الرسالةَ تذكر التبويبَ ولا تذكر
   جدولَه.

   فهذه تُريك الجداولَ كما هي: اسمَ كلِّ تبويبٍ وعددَ صفوفه، وتُعلِّم
   الدخيلَ الذي ليس له نظيرٌ في `content/*.xlsx`.

     node tools/list-sheet-tabs.js            # تشخيصٌ فقط
     node tools/list-sheet-tabs.js --حذف      # يحذف الدخيلَ الخاويَ

   ⚠️ و«--حذف» لا يمسّ إلّا ما اجتمع فيه وصفان: **دخيلٌ** لا نظيرَ له في
   `content/*.xlsx`، و**خاوٍ** لا شيءَ في رأسه. فما فيه صفٌّ واحدٌ
   يُقال ولا يُحذَف — لعلّه علمٌ جديدٌ أضافه المالكُ بيده.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const GS = require('./google-sheets.js');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'sheets_bank', 'sources.json');
const DEL = process.argv.includes('--حذف');

(async function main() {
  if (!GS.hasToken()) {
    console.log('⏸️  لا رمزَ وصولٍ إلى قوقل — لا شيءَ يُقرَأ.');
    return;
  }
  const sources = JSON.parse(fs.readFileSync(SRC, 'utf8'));
  let dakhil = 0;

  for (const key of Object.keys(sources)) {
    const s = sources[key];
    if (!s || !s.id || /^PASTE_/.test(s.id)) { console.log('⏸️  ' + key + ' — لمّا يُهيَّأْ'); continue; }
    const kind = s['أداة'] || 'بنك';
    if (kind !== 'بنك') { console.log('▸ ' + key + ' (' + kind + ') — ليس بنكًا، يُتخطّى'); continue; }

    let live;
    try { live = await GS.tabNames(s.id); }
    catch (e) { console.log('⚠️  ' + key + ' — لم يُفتَح: ' + e.message); continue; }

    /* المقبولُ ما في ملفِّ العمل المقابل */
    const target = path.join(ROOT, 'content', key + '.xlsx');
    const known = fs.existsSync(target) ? new Set(XLSX.readFile(target).SheetNames) : null;

    console.log('\n▸ ' + key + ' — «' + (s.sheet || '') + '» — ' + live.length + ' تبويبًا');
    const bads = [];
    live.forEach(function (t) {
      const bad = known && !known.has(t);
      if (bad) { dakhil++; bads.push(t); }
      console.log('   ' + (bad ? '❌ دخيل' : '✓') + '  ' + t);
    });

    /* والحذفُ بعد التثبُّت من الخواء — `deleteTab` تأبى غيرَ الخاوي */
    if (DEL && bads.length) {
      for (const t of bads) {
        try { await GS.deleteTab(s.id, t); console.log('   🗑️  حُذف: ' + t); dakhil--; }
        catch (e) { console.log('   ⚠️  لم يُحذَف «' + t + '»: ' + e.message); }
      }
    }
    if (known) {
      const naqis = [...known].filter(function (t) { return live.indexOf(t) < 0; });
      naqis.forEach(function (t) { console.log('   ⏳ ناقصٌ في الجدول  ' + t); });
    }
  }

  console.log('\n' + (dakhil
    ? '❌ ' + dakhil + ' تبويبًا دخيلًا — يُحذَف بـ`--حذف` أو بيد المالك، وبه تعود المزامنة.'
    : '✅ لا تبويبَ دخيلًا.'));
})().catch(function (e) { console.error('✖ ' + (e && e.message || e)); process.exit(1); });
