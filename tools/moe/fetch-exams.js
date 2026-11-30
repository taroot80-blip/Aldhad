#!/usr/bin/env node
/* ============================================================
   إنزالُ نماذجِ الامتحاناتِ من مكتبةِ الوزارةِ — للقراءةِ لا للنشر
   ============================================================
   عِلّتُه: أسئلةُ النماذجِ تُستخرَجُ منها أسئلةُ البنكِ (المرحلةُ ١٦)،
   ولا يُنسَبُ إلى نموذجٍ سؤالٌ **لم يُقرأ من صورةِ صفحتِه** — فلا بدَّ
   من الملفِّ نفسِه.

   ⛔ **ولا تدخلُ هذه الملفّاتُ المستودَعَ**: مكانُها `knowledge/moe/exams/`
   و`knowledge/` كلُّها في `.gitignore` — لأنّ `main` منشورٌ على Render،
   فوضعُ ملفِّ الوزارةِ فيه نشرٌ وإعادةُ توزيع. فتُنزَّلُ عند الحاجةِ
   على الجهازِ وتُقرأُ ثمّ تبقى خارجَ الدفعة.

   والمعرّفاتُ تُقرأ من `alsad/data/school-exams.js` — **مصدرُ الحقيقةِ
   واحدٌ**، فمن زادَ نموذجًا هناك نزلَ ههنا بلا تعديلٍ في هذا الملفّ.

   الاستعمال:
     node tools/moe/fetch-exams.js            ← يُنزِّلُ ما ينقص
     node tools/moe/fetch-exams.js --list     ← يعرضُ المعرّفاتِ ولا يُنزِّل
     node tools/moe/fetch-exams.js --force    ← يُعيدُ إنزالَ الجميع

   ➕ **والموردُ الثاني: الجرد** — فسجلُّ النماذجِ أعلاه **منتقًى** لا
   جامع: ما عُويِنَتْ صفحاتُه ووُصِفَ. وفي جردِ المصدرِ
   (`moe inventory build`) مادّةٌ خامٌ أكثرُ لم تُعايَنْ بعد. فتُنزَّلُ
   خامًا لتُقرأَ، **ولا يُنسَبُ إليها سؤالٌ حتّى تُقرأَ صفحتُه صورةً**:

     node tools/moe/fetch-exams.js --from-inventory knowledge/moe/inventory-*.json \
                                   [--grades 10,11,12] [--stage ثانوي]

   ويكتبُ معها `knowledge/moe/exams/inventory-manifest.json` — فيه لكلِّ
   ملفٍّ صفُّه ومادّتُه وعامُه وفصلُه، لتُعرَفَ هُويّةُ الملفِّ بلا
   إعادةِ جرد. **وهو خارجَ المستودَعِ ككلِّ ما في `knowledge/`.**
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'knowledge', 'moe', 'exams');
const SRC = path.join(ROOT, 'madrasa', 'data', 'school-exams.js');
const URL = 'https://elibrary.moe.edu.kw/api/File/download/examfile/';

const LIST = process.argv.includes('--list');
const FORCE = process.argv.includes('--force');

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : '';
}
const FROM_INV = arg('--from-inventory');
const GRADES = (arg('--grades') || '10,11,12').split(',').map(function (s) { return s.trim(); });
const STAGE = arg('--stage') || 'ثانوي';

/* أسماءُ الصفوفِ كما تكتبُها الوزارةُ ← رقمُها */
const GRADE_AR = { 'العاشر': 10, 'الحادي عشر': 11, 'الثاني عشر': 12 };

/* المعرّفاتُ من سجلِّ النماذج: N(id, grade, …) و N1(id, grade, …) */
function ids() {
  const s = fs.readFileSync(SRC, 'utf8');
  const out = [];
  const re = /N1?\((\d+),\s*(\d+),/g;
  let m;
  while ((m = re.exec(s))) out.push({ id: m[1], grade: +m[2] });
  return out;
}

function get(url, redirects) {
  return new Promise(function (resolve, reject) {
    https.get(url, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        if ((redirects || 0) > 4) return reject(new Error('كثرةُ التحويلات'));
        res.resume();
        return resolve(get(res.headers.location, (redirects || 0) + 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () { resolve(Buffer.concat(chunks)); });
    }).on('error', reject);
  });
}

/* ---------- المعرّفاتُ من جردِ المصدرِ بدل سجلِّ النماذج ---------- */
function idsFromInventory(file) {
  const inv = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = (inv.items && inv.items.exams) || [];
  const want = GRADES.map(Number);
  const out = [];
  for (const r of rows) {
    if (STAGE && !String(r.stageAr || '').includes(STAGE)) continue;
    const g = GRADE_AR[String(r.gradeAr || '').trim()];
    if (!g || want.indexOf(g) === -1) continue;
    out.push({
      id: String(r.id), grade: g,
      subject: r.subjectAr || '', year: r.academicYear || '',
      term: r.term || r.semester || '', title: (r.title || '').trim(),
      kind: r.examFileType === 1 ? 'مراجعة' : (r.examFileType === 2 ? 'ورقةُ عمل' : ''),
    });
  }
  return out;
}

(async function () {
  const list = FROM_INV ? idsFromInventory(FROM_INV) : ids();
  const srcLabel = path.relative(ROOT, FROM_INV || SRC);
  if (!list.length) { console.error('✖ لا معرّفاتِ نماذجَ في ' + srcLabel); process.exit(1); }
  console.log('النماذجُ من ' + srcLabel + ': ' + list.length);
  if (LIST) { list.forEach(function (x) { console.log('  ' + x.id + ' — الصفّ ' + x.grade); }); return; }

  fs.mkdirSync(OUT, { recursive: true });
  let got = 0, had = 0, bad = 0;
  for (const x of list) {
    const f = path.join(OUT, x.id + '.pdf');
    if (!FORCE && fs.existsSync(f) && fs.statSync(f).size > 1000) { had++; continue; }
    try {
      const buf = await get(URL + x.id);
      if (buf.slice(0, 4).toString() !== '%PDF') throw new Error('ليس ملفَّ PDF');
      fs.writeFileSync(f, buf);
      got++;
      console.log('  ✅ ' + x.id + ' — الصفّ ' + x.grade + ' — ' + (buf.length / 1024).toFixed(0) + ' ك.ب');
    } catch (e) {
      bad++;
      console.error('  ✖ ' + x.id + ': ' + e.message);
    }
  }
  if (FROM_INV) {
    const man = path.join(OUT, 'inventory-manifest.json');
    const prev = fs.existsSync(man) ? JSON.parse(fs.readFileSync(man, 'utf8')) : { files: {} };
    for (const x of list) {
      if (!fs.existsSync(path.join(OUT, x.id + '.pdf'))) continue;
      prev.files[x.id] = {
        grade: x.grade, subject: x.subject, year: x.year,
        term: x.term, kind: x.kind, title: x.title,
        seen: (prev.files[x.id] && prev.files[x.id].seen) || false,
      };
    }
    prev.generated = new Date().toISOString();
    prev.note = 'خامٌ لم يُعايَنْ — لا يُنسَبُ إليه سؤالٌ حتّى تُقرأَ صفحتُه صورةً (seen)';
    fs.writeFileSync(man, JSON.stringify(prev, null, 2) + '\n');
    console.log('  📄 السجلّ: ' + path.relative(ROOT, man) + ' — ' + Object.keys(prev.files).length + ' ملفًّا');
  }
  console.log('\nنزلَ ' + got + '، وكان عندنا ' + had + '، وأخفقَ ' + bad + ' — في ' + path.relative(ROOT, OUT));
  console.log('وصفحةُ النموذجِ تُقرأ صورةً:');
  console.log("  python3 -c \"import pymupdf; pymupdf.open('knowledge/moe/exams/3922.pdf')[3].get_pixmap(dpi=150).save('/tmp/p.png')\"");
  process.exit(bad && !got ? 1 : 0);
})();
