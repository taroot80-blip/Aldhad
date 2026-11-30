#!/usr/bin/env node
/* ============================================================
   مراقبةُ مكتبةِ الوزارةِ — العربيّةُ للمرحلةِ الثانويّة
   ============================================================
   أمرُ المالك (٢٠٢٦-٠٩-٠٦): تُراجَع المكتبةُ في أربعةِ مواعيدَ
   في السنة — ١٠/٩ · ١٠/١٢ · ١٠/١ · ٣٠/٤ — فإن رُفِعَ ملفٌّ
   جديدٌ للغةِ العربيّةِ نُبِّهَ المالكُ **داخلَ المنصّة**.

   لا يُنسَخُ ملفٌّ ولا سؤال؛ إنّما تُقارَن **معرّفاتُ الملفّات**
   بخطِّ الأساسِ المحفوظ، ويُكتَب الجديدُ في
   `alsad/data/school-watch.js` فتعرضُه بطاقةُ ركنِ المعلّم.

   الاستعمال:
     node tools/moe/watch.js --seed    ← يبني خطَّ الأساس (مرّةً)
     node tools/moe/watch.js --check   ← يقارن ويكتبُ الجديد
     node tools/moe/watch.js --offline ← لا شبكةَ: يتحقّق من السلامة فقط
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const BASELINE = path.join(__dirname, 'watch-baseline.json');
const OUT = path.join(ROOT, 'madrasa', 'data', 'school-watch.js');
const API = 'https://elibrary.moe.edu.kw/api/librarysearch';

/* مفاتيحُ العربيّةِ في المرحلةِ الثانويّة — من واجهةِ المكتبةِ نفسِها */
const TYPE = 8, STAGE = 17;
const HUQUL = [
  { grade: 10, gradeId: 27, subjects: [{ id: 48, name: 'اللغة العربية' }, { id: 49, name: 'النحو والصرف' }, { id: 50, name: 'فنون البلاغة' }] },
  { grade: 11, gradeId: 28, subjects: [{ id: 60, name: 'اللغة العربية' }, { id: 61, name: 'النحو والصرف' }, { id: 62, name: 'فنون البلاغة' }] },
  { grade: 12, gradeId: 29, subjects: [{ id: 199, name: 'اللغة العربية' }, { id: 76, name: 'النحو والصرف' }] }
];
/* سنةُ المكتبةِ مفتاحٌ داخليٌّ لا تاريخ — تُجرَّب حتّى تُصاب */
const SANAWAT = [2023, 2024, 2025, 2026, 2027];
const FUSUL = [1, 2];
const LIMAN = [{ id: 1, name: 'الطالب' }, { id: 2, name: 'المعلّم' }];

function post(body) {
  return fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });
}

/* المسحُ كلُّه: ٨ موادَّ × فصلَين × لمن × سنوات */
async function masah() {
  const wujida = {};
  for (const h of HUQUL) {
    for (const s of h.subjects) {
      for (const term of FUSUL) {
        for (const lm of LIMAN) {
          for (const yr of SANAWAT) {
            let d;
            try {
              d = await post({
                BooksFor: lm.id, MoeYear: yr, EducationTypeID: TYPE,
                EducationStageID: STAGE, EducationGradeID: h.gradeId,
                EducationSubjectID: s.id, Term: term
              });
            } catch (e) { continue; }
            const push = function (kind, arr, idKey) {
              (arr || []).forEach(function (x) {
                const key = kind + ':' + x[idKey];
                if (wujida[key]) return;
                wujida[key] = {
                  kind: kind, id: x[idKey], grade: h.grade, subject: s.name,
                  term: term, liman: lm.name, moeYear: yr,
                  wasf: String(x.fileDescription || x.description || '').trim(),
                  rufi3a: x.createdDate || ''
                };
              });
            };
            push('book', d.books, 'bookFileID');
            push('exam', d.examFiles, 'educationExamFileID');
            push('video', d.videos, 'videoID');
          }
        }
      }
    }
  }
  return wujida;
}

function readBaseline() {
  if (!fs.existsSync(BASELINE)) return null;
  return JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
}

function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' '); }

/* المواعيدُ الأربعةُ بأمرِ المالك — يوم/شهر */
const MAWA3ID = [
  { d: 10, m: 9,  name: 'مطلعُ الفصلِ الأوّل' },
  { d: 10, m: 12, name: 'قبيلَ اختباراتِ الفصلِ الأوّل' },
  { d: 10, m: 1,  name: 'مطلعُ الفصلِ الثاني' },
  { d: 30, m: 4,  name: 'قبيلَ اختباراتِ الفصلِ الثاني' }
];

function writeOut(jadid, akhirFahs) {
  const body = `/* ============================================================
   مراقبةُ مكتبةِ الوزارة — ملفٌّ **مولَّد**، لا يُحرَّر بيد
   ============================================================
   يُولِّده \`tools/moe/watch.js\` في المواعيدِ الأربعةِ التي أمرَ بها
   المالك. وما ههنا **معرّفاتُ ملفّاتٍ وأوصافُها كما في المكتبة** —
   لا نصَّ ولا سؤالَ منقول.
   ============================================================ */
(function () {
  /* مواعيدُ المراجعةِ (يوم/شهر) — بأمرِ المالك ٢٠٢٦-٠٩-٠٦ */
  var MAWA3ID = ${JSON.stringify(MAWA3ID)};

  /* ما رُفِعَ في المكتبةِ ولم يكن في خطِّ الأساس */
  var JADID = [
${jadid.map(function (x) {
  return `    { kind: '${esc(x.kind)}', id: ${x.id}, grade: ${x.grade}, subject: '${esc(x.subject)}',` +
         ` term: ${x.term}, liman: '${esc(x.liman)}', wasf: '${esc(x.wasf)}', rufi3a: '${esc(x.rufi3a)}' }`;
}).join(',\n')}
  ];

  function urlFor(n) {
    var b = 'https://elibrary.moe.edu.kw/api/File/download/';
    return b + (n.kind === 'book' ? 'book/' : 'examfile/') + n.id;
  }
  /* أقربُ موعدٍ قادمٍ من المواعيدِ الأربعة */
  function baadTali(now) {
    now = now || new Date();
    var best = null;
    for (var y = 0; y < 2; y++) {
      for (var i = 0; i < MAWA3ID.length; i++) {
        var m = MAWA3ID[i];
        var t = new Date(now.getFullYear() + y, m.m - 1, m.d);
        if (t >= new Date(now.getFullYear(), now.getMonth(), now.getDate()) &&
            (!best || t < best.tarikh)) best = { tarikh: t, name: m.name, d: m.d, m: m.m };
      }
    }
    return best;
  }
  /* أهوَ اليومُ موعدُ مراجعة؟ (بهامشِ ثلاثةِ أيّامٍ بعده) */
  function fiMaw3id(now) {
    now = now || new Date();
    for (var i = 0; i < MAWA3ID.length; i++) {
      var m = MAWA3ID[i];
      var t = new Date(now.getFullYear(), m.m - 1, m.d);
      var farq = (now - t) / 86400000;
      if (farq >= 0 && farq <= 3) return m;
    }
    return null;
  }

  window.FRSAN_MOE_WATCH = {
    MAWA3ID: MAWA3ID, JADID: JADID,
    akhirFahs: '${esc(akhirFahs)}',
    ORIGIN: { q: 'moe', a: 'moe' },
    urlFor: urlFor, baadTali: baadTali, fiMaw3id: fiMaw3id,
    count: function () { return JADID.length; }
  };
})();
`;
  fs.writeFileSync(OUT, body, 'utf8');
}

async function main() {
  const arg = process.argv[2] || '--check';
  const today = new Date().toISOString().slice(0, 10);

  if (arg === '--offline') {
    const b = readBaseline();
    if (!b) { console.error('✗ لا خطَّ أساسٍ محفوظ'); process.exit(1); }
    console.log('✓ خطُّ الأساس: ' + Object.keys(b.wujida).length + ' ملفًّا · بُني في ' + b.builtAt);
    return;
  }

  const wujida = await masah();
  const n = Object.keys(wujida).length;
  if (!n) { console.error('✗ المسحُ رجعَ فارغًا — لا يُبنى عليه'); process.exit(1); }

  if (arg === '--seed') {
    fs.writeFileSync(BASELINE, JSON.stringify({ builtAt: today, wujida: wujida }, null, 1), 'utf8');
    writeOut([], today);
    console.log('✓ خطُّ الأساس: ' + n + ' ملفًّا');
    return;
  }

  const base = readBaseline();
  if (!base) { console.error('✗ لا خطَّ أساسٍ — شغّلْ --seed أوّلًا'); process.exit(1); }
  const jadid = Object.keys(wujida)
    .filter(function (k) { return !base.wujida[k]; })
    .map(function (k) { return wujida[k]; })
    .sort(function (a, b) { return (b.rufi3a || '').localeCompare(a.rufi3a || ''); });

  writeOut(jadid, today);
  /* وخطُّ الأساسِ يُحدَّث ليكونَ الجديدُ جديدًا مرّةً واحدة */
  fs.writeFileSync(BASELINE, JSON.stringify({ builtAt: today, wujida: wujida }, null, 1), 'utf8');
  console.log((jadid.length ? '🔔 جديد: ' + jadid.length : '✓ لا جديد') + ' · المكتبة ' + n + ' ملفًّا');
  if (jadid.length) {
    jadid.slice(0, 20).forEach(function (x) {
      console.log('   ' + x.grade + ' · ' + x.subject + ' · ف' + x.term + ' · ' + x.wasf + ' (' + x.id + ')');
    });
  }
}

main().catch(function (e) { console.error('✗ ' + e.message); process.exit(1); });
