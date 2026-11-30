#!/usr/bin/env node
/* ============================================================
   🔗 مُسوِّي نصوصِ الأسئلةِ في ملفِّ الأجوبة
   ============================================================
   `node tools/tawjih-answers-sync.js`

   ⚖️ **نصُّ السؤالِ في ملفِّ الأجوبةِ حارسٌ لا زينة**: يمنع أن يُلصَق
   جوابٌ بسؤالٍ غيرِ سؤالِه. ولمّا كانت النصوصُ تُنسَخ بيدٍ فقد تُقتَطع،
   فيسقط الجوابُ بلا علّةٍ حقيقيّة.

   ✅ فهذه الأداةُ تُتِمُّ المقتطَعَ **ولا تُصلِح المختلِف**: لا تكتب نصَّ
   السجلِّ إلّا إذا كان المكتوبُ في الملفِّ **بدايتَه بعينِها** (بعد
   التسوية) — فإن اختلفا حقًّا بقيَ الاختلافُ ظاهرًا ليُنظَر فيه.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const APATH = path.join(ROOT, 'knowledge/tawjih/answers-g12-s1.json');

const w = { window: null };
global.window = w;
eval(fs.readFileSync(path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'), 'utf8'));
const S = w.FRSAN_MUDHAKKIRA_TAWJIH.SESSIONS['12-s1'] || [];
const A = JSON.parse(fs.readFileSync(APATH, 'utf8'));
const norm = (t) => String(t || '').replace(/\[[^\]]*\]/g, ' ')
  .replace(/[ً-ْٰ۝︿﹀]/g, '').replace(/\s+/g, ' ').trim();

let filled = 0, kept = 0, odd = [];
S.forEach((h) => {
  const rec = A[h.id];
  if (!rec) return;
  (h.qs || []).forEach((q, i) => {
    const it = (rec.qs || [])[i];
    if (!it) return;
    const mine = norm(it.q), theirs = norm(q.q);
    if (mine === theirs) { kept++; return; }
    if (mine.length && theirs.indexOf(mine) === 0) { it.q = q.q; filled++; return; }
    odd.push(h.id + '#' + (i + 1));
  });
});
fs.writeFileSync(APATH, JSON.stringify(A, null, 1), 'utf8');
console.log('✅ أُتِمَّ ' + filled + ' نصًّا مقتطَعًا · مطابقٌ سلفًا ' + kept +
            (odd.length ? ' · ⚠️ مختلفٌ يحتاج نظرًا (' + odd.length + '): ' + odd.slice(0, 8).join(' · ') : ''));
