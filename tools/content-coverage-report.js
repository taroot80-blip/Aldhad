#!/usr/bin/env node
/* ============================================================
   تقرير تغطية بنوك الأسئلة — منصة فرسان العربية
   ============================================================
   أداة قراءة فقط (Node، بلا اعتماديات خارجية) لا تُستهلك من المنصة
   الحيّة إطلاقًا ولا تُغيّر أي ملف — تُشغَّل يدويًا من سطر الأوامر
   فقط: node tools/content-coverage-report.js

   تحمّل data/topics.js وdata/counts.js وكل ملفات data/bank-manifest.js
   (byLand، المصدر الوحيد الصحيح لقائمة البنوك الحيّة — لا تعداد يدوي
   هنا) في sandbox بمحاكاة window، ثم تُعيد حساب عدد الأسئلة الفعلي
   لكل ميدان ولكل مستوى صعوبة عبر نفس منطق board-engine.js's
   questionsFor (بلا تحميل board-engine.js نفسه، تفاديًا لأي اعتماد
   بيئة متصفح حقيقية لا يحتاجها هذا التقرير).

   الهدف: كشف ١) ميادين بعدد أسئلة إجمالي منخفض، ٢) مستويات صعوبة
   فارغة أو شبه فارغة داخل ميدان (تمنع تجدّد الأسئلة الفعلي رغم عدد
   إجمالي معقول)، ٣) أي تعارض بين data/counts.js المرجعي والعدد
   الفعلي في البنوك — بالضبط نوع الخلل المكتشَف في المرحلة ٨
   (af3al-tafdeel: 18 مرجعيًا مقابل 0 فعليًا).
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function loadIntoSandbox(sandbox, relPath) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  vm.runInContext(code, sandbox, { filename: relPath });
}

function buildSandbox() {
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.console = console;
  vm.createContext(sandbox);

  loadIntoSandbox(sandbox, 'data/topics.js');
  // ميادين الصفوف معزولةٌ في ملفّها (المناهج تتغيّر سنويًّا) وتُدمج بعده.
  loadIntoSandbox(sandbox, 'data/school-topics.js');
  loadIntoSandbox(sandbox, 'data/counts.js');
  loadIntoSandbox(sandbox, 'data/bank-manifest.js');

  var files = {};
  var byLand = sandbox.FRSAN_BANK_FILES.byLand;
  Object.keys(byLand).forEach(function (land) {
    byLand[land].forEach(function (f) { files[f] = true; });
  });
  Object.keys(files).forEach(function (f) { loadIntoSandbox(sandbox, f); });

  return sandbox;
}

// يطابق questionsFor في assets/board-engine.js تمامًا (وسم + بدائل، أو gradeMatch) — بلا تحميل الملف نفسه.
function questionsFor(meta, all) {
  if (meta.gradeMatch) {
    return all.filter(function (q) { return q.grade === meta.gradeMatch; });
  }
  var ids = [meta.id].concat(meta.aliases || []);
  return all.filter(function (q) { return ids.indexOf(q.topic) !== -1; });
}

function allQuestions(sandbox) {
  var bank = sandbox.FRSAN_BANK || {};
  var out = [];
  Object.keys(bank).forEach(function (disc) {
    if (!Array.isArray(bank[disc])) return;
    bank[disc].forEach(function (q) { out.push(q); });
  });
  return out;
}

function main() {
  const sandbox = buildSandbox();
  const F = sandbox.FRSAN;
  const counts = sandbox.FRSAN_COUNTS || {};
  const levels = F.levels; // [100,200,300,400,500,600]
  const all = allQuestions(sandbox);

  const LOW_TOTAL_THRESHOLD = 8;     // أقل من هذا إجمالاً = تغطية ضعيفة
  const THIN_LEVEL_THRESHOLD = 2;    // أقل من هذا لمستوى واحد = بلا تجدّد فعلي

  const rows = [];
  const mismatches = [];

  F.topics.forEach(function (t) {
    var qs = questionsFor(t, all);
    var perLevel = {};
    levels.forEach(function (lv) { perLevel[lv] = 0; });
    qs.forEach(function (q) { if (perLevel[q.difficulty] != null) perLevel[q.difficulty]++; });
    var emptyLevels = levels.filter(function (lv) { return perLevel[lv] === 0; });
    var thinLevels = levels.filter(function (lv) { return perLevel[lv] > 0 && perLevel[lv] < THIN_LEVEL_THRESHOLD; });

    rows.push({
      id: t.id, land: t.land, name: t.name, total: qs.length,
      emptyLevels: emptyLevels, thinLevels: thinLevels,
    });

    var expected = counts[t.id];
    if (expected != null && expected !== qs.length) {
      mismatches.push({ id: t.id, expected: expected, actual: qs.length });
    }
  });

  rows.sort(function (a, b) { return a.total - b.total; });

  console.log('===== تقرير تغطية بنوك الأسئلة =====');
  console.log('إجمالي الميادين: ' + rows.length + ' | إجمالي الأسئلة المحمَّلة: ' + all.length + '\n');

  console.log('--- ١) تعارضات مع data/counts.js (خلل بيانات محتمل، يجب فحصه أولاً) ---');
  if (!mismatches.length) console.log('لا تعارضات — data/counts.js مطابق للفعلي في كل الميادين. ✅');
  else mismatches.forEach(function (m) {
    console.log('⚠️  ' + m.id + '  مرجعي=' + m.expected + '  فعلي=' + m.actual);
  });

  console.log('\n--- ٢) ميادين بتغطية إجمالية ضعيفة (أقل من ' + LOW_TOTAL_THRESHOLD + ' سؤالاً) ---');
  var low = rows.filter(function (r) { return r.total < LOW_TOTAL_THRESHOLD; });
  if (!low.length) console.log('لا ميادين دون العتبة. ✅');
  else low.forEach(function (r) {
    console.log('🔻 [' + r.land + '] ' + r.id + ' — "' + r.name + '" — ' + r.total + ' سؤالاً');
  });

  console.log('\n--- ٣) ميادين بمستويات صعوبة فارغة تمامًا (لا سؤال واحد لذلك المستوى) ---');
  var withEmpty = rows.filter(function (r) { return r.emptyLevels.length > 0; });
  if (!withEmpty.length) console.log('لا ميادين بمستويات فارغة. ✅');
  else withEmpty.forEach(function (r) {
    console.log('⬜ [' + r.land + '] ' + r.id + ' — "' + r.name + '" — فارغ عند: ' + r.emptyLevels.join(', '));
  });

  console.log('\n--- ٤) ميادين بمستويات "هزيلة" (سؤال واحد فقط، بلا تجدّد فعلي) ---');
  var withThin = rows.filter(function (r) { return r.thinLevels.length > 0; });
  if (!withThin.length) console.log('لا ميادين بمستويات هزيلة. ✅');
  else withThin.forEach(function (r) {
    console.log('🟡 [' + r.land + '] ' + r.id + ' — "' + r.name + '" — هزيل عند: ' + r.thinLevels.join(', '));
  });

  console.log('\n===== نهاية التقرير =====');
}

main();
