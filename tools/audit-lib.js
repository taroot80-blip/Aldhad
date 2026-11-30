/* ============================================================
   🧪 مكتبةُ الفحص الشامل — تحميلُ بياناتِ المنصّةِ في نود
   ============================================================
   بياناتُ المنصّةِ ملفّاتُ متصفّحٍ تكتب في `window`. فتُقرأ ههنا في
   نافذةٍ مصطنعةٍ ليُفحَص ما فيها بلا متصفّح — وهي الطبقتان L1 و L2.
   ⛔ ولا اعتمادياتِ خارجَ نود (`CLAUDE.md` §٣ الثابت ٦). */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

const DATA = [
  'school-registry', 'school-curriculum', 'school-books', 'school-plan',
  'school-solutions', 'school-mudhakkira', 'school-mudhakkira-tawjih',
  'school-outcomes', 'school-guidance', 'school-ta3beer', 'school-diagnostic',
  'school-lesson-models', 'school-nusus', 'school-exams', 'school-exam-bank',
  'school-teacher', 'school-board', 'school-watch',
];

function loadWindow(opts) {
  opts = opts || {};
  const w = { location: { href: 'http://localhost/' }, navigator: { userAgent: 'node' } };
  w.window = w;
  global.window = w;
  global.document = { createElement: () => ({ style: {} }), documentElement: { style: {} } };
  const files = [];
  /* الميادينُ أوّلًا — بها `FRSAN.topicById`، والمدرسيّةُ تُلحَق بها */
  ['data/topics.js', 'data/school-topics.js'].forEach((f) => {
    if (fs.existsSync(path.join(ROOT, f))) files.push(f);
  });
  DATA.forEach((d) => {
    const f = 'alsad/data/' + d + '.js';
    if (fs.existsSync(path.join(ROOT, f))) files.push(f);
  });
  if (opts.banks !== false) {
    fs.readdirSync(path.join(ROOT, 'banks'))
      .filter((f) => /^alsad/.test(f))
      .forEach((f) => files.push('banks/' + f));
  }
  const failed = [];
  files.forEach((f) => {
    try { eval(fs.readFileSync(path.join(ROOT, f), 'utf8')); }
    catch (e) { failed.push(f + ': ' + e.message); }
  });
  w.__failed = failed;
  return w;
}

/* صفوفُ الخطّةِ لصفٍّ وفصلٍ — مع أسبوعِها */
function planRows(w, grade, sem) {
  const P = w.FRSAN_SCHOOL_PLAN;
  const out = [];
  (P.weeksFor(grade, sem) || []).forEach((wk) => {
    (wk.rows || []).forEach((r) => out.push(Object.assign({ week: wk.id, from: wk.from, to: wk.to }, r)));
  });
  return out;
}

/* مجموعاتُ تدريباتِ الكتابِ لصفٍّ — بصفِّ الكتابِ أو بدرسٍ من خطّتِه
   (النظيرُ الحرفيُّ لـ`solSets` في `mu3allim.js`) */
function solSets(w, grade) {
  const SOL = w.FRSAN_SCHOOL_SOLUTIONS;
  if (!SOL) return [];
  const pre = 'L-g' + grade + 's', seen = {}, out = [];
  (SOL.setsFor(grade) || []).forEach((st) => { seen[st.id] = 1; out.push(st); });
  (SOL.SETS || []).forEach((st) => {
    if (seen[st.id]) return;
    if ((st.lessons || []).some((x) => String(x).indexOf(pre) === 0)) { seen[st.id] = 1; out.push(st); }
  });
  return out;
}
function solItemsOf(sets, lessonId) {
  let n = 0;
  sets.forEach((st) => {
    if ((st.lessons || []).indexOf(lessonId) < 0) return;
    (st.tamarin || []).forEach((t) => { n += (t.items || []).length; });
  });
  return n;
}

/* أسئلةُ البنكِ التي تخدم مجالَ صفٍّ — بالموضوعِ لا بالاسم */
function bankCount(w, grade, planKey) {
  const R = w.FRSAN_SCHOOL_REGISTRY, F = w.FRSAN || {};
  const maj = R && R.majalByPlanKey ? R.majalByPlanKey(planKey) : null;
  if (!maj || !(maj.subjects || []).length) return 0;
  const bank = w.FRSAN_BANK || {};
  let n = 0;
  Object.keys(bank).forEach((land) => {
    if (!Array.isArray(bank[land])) return;
    bank[land].forEach((q) => {
      if (+q.grade !== +grade) return;
      const tm = F.topicById ? F.topicById(q.topic) : null;
      const subj = (tm && tm.subject) || q.discipline || land;
      if (maj.subjects.indexOf(subj) >= 0) n++;
    });
  });
  return n;
}

module.exports = { ROOT, DATA, loadWindow, planRows, solSets, solItemsOf, bankCount };
