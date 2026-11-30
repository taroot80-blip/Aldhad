#!/usr/bin/env node
/* ============================================================
   🧪 L1 سلامةُ البيانات · L2 التغطية — بلا متصفّح
   ============================================================
   `node tools/audit-data.js` يطبع التقرير، و`--json <ملفّ>` يكتبه.
   والخروجُ ١ إن وُجد **مانعٌ** (⛔) — فيصلح للسير وللحارس. */
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./audit-lib.js');

const GRADES = [10, 11, 12];
const SEMS = ['s1', 's2'];
const findings = [];
function add(sev, area, msg, extra) { findings.push({ sev, area, msg, extra: extra || null }); }
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

const w = L.loadWindow();
if (w.__failed.length) w.__failed.forEach((f) => add('⛔', 'تحميل', 'ملفُّ بياناتٍ لا يُقرأ: ' + f));

const R = w.FRSAN_SCHOOL_REGISTRY, P = w.FRSAN_SCHOOL_PLAN, SOL = w.FRSAN_SCHOOL_SOLUTIONS,
      TW = w.FRSAN_MUDHAKKIRA_TAWJIH, MD = w.FRSAN_SCHOOL_MUDHAKKIRA, BK = w.FRSAN_SCHOOL_BOOKS,
      BOARD = w.FRSAN_SCHOOL_BOARD, TB = w.FRSAN_SCHOOL_TA3BEER, D = w.FRSAN_SCHOOL_DIAGNOSTIC;

/* ══════════ L1 — سلامةُ البيانات ══════════ */
const planIds = {};          /* كلُّ معرّفاتِ دروسِ الخطّة */
const planRow = {};
GRADES.forEach((g) => SEMS.forEach((sem) => {
  L.planRows(w, g, sem).forEach((r) => {
    if (planIds[r.id]) add('⛔', 'L1/الخطّة', 'معرّفُ درسٍ مكرَّر: ' + r.id);
    planIds[r.id] = true;
    planRow[r.id] = Object.assign({ grade: g, sem }, r);
    if (!R.majalByPlanKey(r.m)) add('⛔', 'L1/الخطّة', 'مجالٌ لا يعرفه السجلّ: «' + r.m + '» في ' + r.id);
    if (!r.d || !String(r.d).trim()) add('⛔', 'L1/الخطّة', 'درسٌ بلا اسم: ' + r.id);
    if (!(+r.h > 0)) add('⚠️', 'L1/الخطّة', 'درسٌ بلا عددِ حصص: ' + r.id);
    if (!/^L-g(10|11|12)s[12]-\d{3}$/.test(r.id)) add('⚠️', 'L1/الخطّة', 'معرّفٌ خارجَ النمط: ' + r.id);
  });
}));

/* تدريباتُ الكتاب: كلُّ وصلٍ إلى درسٍ موجود، وكلُّ كتابٍ معروف */
const solSeen = {};
(SOL.SETS || []).forEach((st) => {
  if (solSeen[st.id]) add('⛔', 'L1/التدريبات', 'معرّفُ مجموعةٍ مكرَّر: ' + st.id);
  solSeen[st.id] = true;
  if (!SOL.BOOKS[st.book]) add('⛔', 'L1/التدريبات', 'كتابٌ مجهولٌ في ' + st.id + ': ' + st.book);
  if (!(st.lessons || []).length) add('⚠️', 'L1/التدريبات', 'مجموعةٌ بلا وصلِ درسٍ: ' + st.id);
  (st.lessons || []).forEach((x) => {
    if (!planIds[x]) add('⛔', 'L1/التدريبات', 'وصلٌ إلى درسٍ لا وجودَ له: ' + st.id + ' → ' + x);
  });
  if (st.seen !== true) add('⚠️', 'L1/التدريبات', 'مجموعةٌ غيرُ موسومةٍ `seen:true` (§٣ الثابت ٢): ' + st.id);
  let n = 0;
  (st.tamarin || []).forEach((t) => {
    if (!t.page) add('⚠️', 'L1/التدريبات', 'تدريبٌ بلا صفحة في ' + st.id);
    (t.items || []).forEach((it) => {
      n++;
      if (!String(it.q || '').trim()) add('⛔', 'L1/التدريبات', 'سؤالٌ فارغٌ في ' + st.id);
      if (!String(it.a || '').trim()) add('⚠️', 'L1/التدريبات', 'تدريبٌ بلا حلٍّ في ' + st.id);
    });
  });
  if (!n) add('⚠️', 'L1/التدريبات', 'مجموعةٌ بلا بنودٍ: ' + st.id);
});

/* مذكّرتا القسمِ والمطوّرِ: كلُّ درسٍ فيهما له موضعٌ في الخطّة */
GRADES.forEach((g) => SEMS.forEach((sem) => {
  L.planRows(w, g, sem).forEach(() => {});
  ['tw', 'md'].forEach((kind) => {
    const src = kind === 'tw' ? TW : MD;
    if (!src || !src.lessonFor) return;
    L.planRows(w, g, sem).forEach((r) => {
      const hit = src.lessonFor(g, sem, r.id);
      if (hit && !planIds[r.id]) add('⛔', 'L1/المذكّرة', 'موضعٌ لدرسٍ لا وجودَ له: ' + r.id);
    });
  });
}));

/* اللوح: كلُّ زرٍّ له أداةٌ أو شاشة، والمأذونُ في الحصّةِ أربعةٌ */
(BOARD.BUTTONS || []).forEach((b) => {
  /* `href` صورةٌ ثالثةٌ مشروعة: زرٌّ يخرج إلى صفحةٍ أخرى (الإعادة) */
  if (!b.tool && !b.view && !b.href) add('⚠️', 'L1/اللوح', 'زرٌّ بلا أداةٍ ولا شاشةٍ ولا وصلة: ' + b.id);
  if (b.href && !fs.existsSync(path.join(L.ROOT, String(b.href).split('?')[0].split('#')[0]))) {
    add('⛔', 'L1/اللوح', 'زرٌّ يحيل إلى صفحةٍ غيرِ موجودة: ' + b.id + ' → ' + b.href);
  }
  if (!(b.modes || []).length) add('⛔', 'L1/اللوح', 'زرٌّ بلا وضعٍ يراه: ' + b.id);
});
(BOARD.CLASS_ONLY || []).forEach((id) => {
  if (!BOARD.byId(id)) add('⛔', 'L1/اللوح', 'المأذونُ في الحصّةِ لا زرَّ له: ' + id);
});

/* 🔄 **وأبوابُ الدمجِ تُفحَص من نصِّ `sync.js`** — فهي داخليّةٌ لا تُصدَّر،
   وسقوطُ بابٍ منها يُضيّع عملَ جهازٍ صامتًا (علّةٌ وقعت في التقويمِ
   والجدولِ والمذكّرات). */
{
  const f = path.join(L.ROOT, 'alsad/assets/sync.js');
  if (!fs.existsSync(f)) add('⛔', 'L1/المزامنة', 'وحدةُ المزامنةِ مفقودة');
  else {
    const src = fs.readFileSync(f, 'utf8');
    const m = /var COLLS = \[([\s\S]*?)\];/.exec(src);
    if (!m) add('⛔', 'L1/المزامنة', 'لا قائمةَ أبوابٍ (`COLLS`) في المزامنة');
    else {
      const colls = (m[1].match(/'[^']+'/g) || []).map((x) => x.slice(1, -1));
      ['preps', 'classes', 'students', 'assessments', 'grades', 'calendar', 'timetable', 'notebooks']
        .forEach((c) => {
          if (colls.indexOf(c) < 0) add('⛔', 'L1/المزامنة', 'بابٌ يسقط من دمجِ السجلَّين: ' + c);
        });
      const dup = colls.filter((c, i) => colls.indexOf(c) !== i);
      if (dup.length) add('⚠️', 'L1/المزامنة', 'بابٌ مكرَّرٌ في `COLLS`: ' + dup.join(' · '));
    }
  }
}

/* ══════════ L2 — التغطية ══════════ */
const matrix = [];
GRADES.forEach((g) => {
  SEMS.forEach((sem) => {
    const rows = L.planRows(w, g, sem);
    if (!rows.length) {
      if (sem === 's2') add('💡', 'L2/الخطّة', 'لا خطّةَ للفصل الثاني في الصفِّ ' + AR(g) + ' — استصحابٌ حتّى ينشرَ التوجيهُ توصيفَه');
      return;
    }
    const sets = L.solSets(w, g);
    rows.forEach((r) => {
      const maj = R.majalByPlanKey(r.m) || {};
      const noSlides = !!(P.MAJALAT.filter((m) => m.key === r.m)[0] || {}).noSlides;
      const rec = {
        grade: g, sem, week: r.week, id: r.id, name: r.d, majal: r.m, hisas: +r.h || 1,
        noSlides,
        tool: ['mash', 'ta3beer', 'kharji', 'ikhtibar', 'shafahi', 'ta3meeq'].indexOf(r.m) >= 0,
        sol: L.solItemsOf(sets, r.id),
        tw: !!(TW && TW.lessonFor && TW.lessonFor(g, sem, r.id)),
        md: !!(MD && MD.lessonFor && MD.lessonFor(g, sem, r.id)),
        bank: L.bankCount(w, g, r.m),
        notes: (r.n || []).length,
      };
      rec.anyQ = rec.sol > 0 || rec.tw || rec.md || rec.bank > 0;
      matrix.push(rec);
      /* درسٌ له عرضٌ ولا سؤالَ له بحال */
      if (!rec.noSlides && !rec.anyQ) {
        add('⛔', 'L2/التغطية', 'درسٌ له عرضٌ ولا سؤالَ له بحال: ' + r.id + ' «' + r.d + '»');
      }
      /* صفٌّ لا عرضَ له ولا أداة */
      if (rec.noSlides && !rec.tool) {
        add('⛔', 'L2/التغطية', 'صفٌّ لا عرضَ له ولا أداة: ' + r.id + ' «' + r.d + '» [' + r.m + ']');
      }
      /* درسُ كتابٍ بلا تدريباتٍ مقروءة */
      if (!rec.noSlides && !rec.sol && ['nahw', 'balagha', 'fahm'].indexOf(r.m) >= 0) {
        add('💡', 'L2/المحتوى', 'درسٌ بلا تدريباتِ كتابٍ مقروءة: ' + r.id + ' «' + r.d + '»');
      }
    });
  });
});

/* فنونُ التعبير: لكلِّ صفِّ تعبيرٍ في الخطّةِ فنٌّ يخدمه */
GRADES.forEach((g) => {
  const funoon = (TB && TB.forGrade ? TB.forGrade(g) : []) || [];
  const t3 = matrix.filter((m) => m.grade === g && m.majal === 'ta3beer');
  if (t3.length && !funoon.length) {
    add('⛔', 'L2/التعبير', 'صفوفُ تعبيرٍ في خطّةِ ' + AR(g) + ' ولا فنَّ مبنيًّا لها');
  }
});
/* المسحُ التشخيصيّ */
GRADES.forEach((g) => {
  if (matrix.filter((m) => m.grade === g && m.majal === 'mash').length && !(D && D.surveyFor(g))) {
    add('⛔', 'L2/المسح', 'صفُّ مسحٍ في خطّةِ ' + AR(g) + ' ولا ورقةَ مسحٍ له');
  }
});

/* ══════════ التقرير ══════════ */
const bySev = { '⛔': 0, '⚠️': 0, '💡': 0 };
findings.forEach((f) => { bySev[f.sev]++; });
const lines = [];
lines.push('# 🧪 تقريرُ الفحصِ — الطبقتان L1 و L2');
lines.push('');
lines.push('| الخطورة | العدد |');
lines.push('|---|---|');
lines.push('| ⛔ مانع | ' + AR(bySev['⛔']) + ' |');
lines.push('| ⚠️ مؤثّر | ' + AR(bySev['⚠️']) + ' |');
lines.push('| 💡 تحسين | ' + AR(bySev['💡']) + ' |');
lines.push('');
lines.push('## 📊 التغطية');
lines.push('');
lines.push('| الصف | الفصل | صفوف | له عرض | بلا سؤال | أداة | تدريبات | مذكّرة قسم | مذكّرة مطوّر |');
lines.push('|---|---|---|---|---|---|---|---|---|');
GRADES.forEach((g) => SEMS.forEach((sem) => {
  const m = matrix.filter((x) => x.grade === g && x.sem === sem);
  if (!m.length) return;
  lines.push('| ' + AR(g) + ' | ' + sem + ' | ' + AR(m.length) + ' | ' +
    AR(m.filter((x) => !x.noSlides).length) + ' | ' +
    AR(m.filter((x) => !x.noSlides && !x.anyQ).length) + ' | ' +
    AR(m.filter((x) => x.noSlides && x.tool).length) + ' | ' +
    AR(m.filter((x) => x.sol > 0).length) + ' | ' +
    AR(m.filter((x) => x.tw).length) + ' | ' +
    AR(m.filter((x) => x.md).length) + ' |');
}));
lines.push('');
['⛔', '⚠️', '💡'].forEach((sev) => {
  const list = findings.filter((f) => f.sev === sev);
  if (!list.length) return;
  lines.push('## ' + sev + ' (' + AR(list.length) + ')');
  lines.push('');
  const byArea = {};
  list.forEach((f) => { (byArea[f.area] = byArea[f.area] || []).push(f); });
  Object.keys(byArea).forEach((a) => {
    lines.push('### ' + a + ' — ' + AR(byArea[a].length));
    byArea[a].slice(0, 40).forEach((f) => lines.push('- ' + f.msg));
    if (byArea[a].length > 40) lines.push('- … وبقيّتُها ' + AR(byArea[a].length - 40));
    lines.push('');
  });
});
const report = lines.join('\n');

const argv = process.argv.slice(2);
const jsonAt = argv.indexOf('--json');
if (jsonAt >= 0 && argv[jsonAt + 1]) {
  const out = path.resolve(argv[jsonAt + 1]);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ findings, matrix }, null, 1), 'utf8');
}
const mdAt = argv.indexOf('--md');
if (mdAt >= 0 && argv[mdAt + 1]) {
  const out = path.resolve(argv[mdAt + 1]);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, report, 'utf8');
}
if (argv.indexOf('--quiet') < 0) console.log(report);
process.exit(bySev['⛔'] ? 1 : 0);
