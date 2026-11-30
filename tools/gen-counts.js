#!/usr/bin/env node
/* ============================================================
   توليد data/counts.js — عدّاد الأسئلة لكل ميدان
   ============================================================
   يعيد حساب FRSAN_COUNTS من البنوك الفعلية (كل ملفات byLand في
   data/bank-manifest.js) بنفس منطق board-engine.js's questionsFor
   بالضبط (وسم + بدائل، أو gradeMatch) — فيبقى تحقق سلامة البنوك وقت
   اللعب (lazy-load.js's verifyBankIntegrity) صادقًا دومًا.

   يشغّله سير عمل GitHub Actions بعد كل توليد بنوك من الإكسل — أي
   تعديل أسئلة يجرّ تحديث العدّادات تلقائيًّا في نفس الدفعة.
   يدويًا: node tools/gen-counts.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, loadIntoSandbox } = require('./xlsx-bank-lib');

const sandbox = {};
sandbox.window = sandbox;
sandbox.console = console;
vm.createContext(sandbox);
loadIntoSandbox(sandbox, 'data/topics.js');
// ميادين الصفوف معزولةٌ في ملفّها (المناهج تتغيّر سنويًّا) وتُدمج بعده.
loadIntoSandbox(sandbox, 'data/school-topics.js');
loadIntoSandbox(sandbox, 'data/bank-manifest.js');

const files = {};
Object.keys(sandbox.FRSAN_BANK_FILES.byLand).forEach(land => {
  sandbox.FRSAN_BANK_FILES.byLand[land].forEach(f => { files[f] = true; });
});
Object.keys(files).forEach(f => loadIntoSandbox(sandbox, f));

/* ⛔ **والمقاليُّ خارجَ العدّاد** (٢٠٢٦-٠٩-١٠): `FRSAN_COUNTS` يقيس ما
   يُنصَب في اللوح، و`verifyBankIntegrity` يقارن به ما حمّله المتصفّح —
   فلو عُدَّ المقاليُّ ههنا وأسقطَه `board-engine.allQuestions` هناك
   لاتّهم الحارسُ البنكَ بالنقصِ في كلِّ تحميل. فالطرحُ في الموضعَين
   سواء. أمّا `gradeSubjects` فيعدُّ **الصورتَين** — لأنّ مجالًا فيه
   مقاليٌّ ليس «قيد الإعداد». */
function allQuestions(withMaqali) {
  const bank = sandbox.FRSAN_BANK || {};
  const out = [];
  Object.keys(bank).forEach(disc => {
    if (!Array.isArray(bank[disc])) return;
    bank[disc].forEach(q => {
      if (!withMaqali && q.kind === 'maqali') return;
      out.push(Object.assign({ discipline: disc }, q));
    });
  });
  return out;
}
// يطابق questionsFor في assets/board-engine.js تمامًا
function questionsFor(meta, all) {
  if (meta.gradeMatch) return all.filter(q => q.grade === meta.gradeMatch);
  const ids = [meta.id].concat(meta.aliases || []);
  return all.filter(q => ids.indexOf(q.topic) !== -1);
}

const byId = {};
sandbox.FRSAN.topics.forEach(t => { byId[t.id] = t; });

const all = allQuestions();
const counts = {};
sandbox.FRSAN.topics.forEach(t => { counts[t.id] = questionsFor(t, all).length; });

/* ============================================================
   عدّادُ (صفٍّ × مجال) — به يُعرَف «قيد الإعداد» ولا يُكتَب بيد
   ============================================================
   كان وسمُ «قيد الإعداد» حقلًا مكتوبًا بيدٍ في
   `alsad/data/school-curriculum.js` (`pending: true`)، فبقيَ على تناولٍ
   امتلأ بنكُه فصار الوسمُ كاذبًا على المعلّم. فصار يُشتَقّ: تناولٌ
   مجالُه فيه سؤالٌ واحدٌ لذلك الصفِّ ليس «قيد الإعداد».
   ومجالُ السؤال وسمُ ميدانِه (`subject`) — كما في board-engine.js. */
const gradeSubjects = {};
allQuestions(true).forEach(q => {
  if (!q.grade) return;
  const tm = byId[q.topic];
  const subj = (tm && tm.subject) || null;
  if (!subj) return;
  const g = (gradeSubjects[q.grade] = gradeSubjects[q.grade] || {});
  g[subj] = (g[subj] || 0) + 1;
});

const out = `/* ============================================================
   عدّاد الأسئلة لكل ميدان — منصة فرسان العربية
   ============================================================
   مولَّد تلقائيًا (node tools/gen-counts.js — يشغّله سير عمل مزامنة
   بنك الأسئلة بعد كل توليد من content/*.xlsx). لا يُعدَّل
   يدويًا. يستهلكه العرض (أعداد الميادين) وتحقق سلامة البنوك وقت اللعب.
   ============================================================ */
window.FRSAN_COUNTS = ${JSON.stringify(counts)};
/* (صفٌّ × مجال) — أساسُ وسمِ «قيد الإعداد» في تناولات المنهج */
window.FRSAN_GRADE_SUBJECTS = ${JSON.stringify(gradeSubjects)};
`;
fs.writeFileSync(path.join(ROOT, 'data/counts.js'), out, 'utf8');
console.log(`✅ data/counts.js: ${Object.keys(counts).length} ميدانًا، ${all.length} سؤالًا إجمالًا، `
  + `${Object.keys(gradeSubjects).length} صفًّا موسومَ المجالات`);
