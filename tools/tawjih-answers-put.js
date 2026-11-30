#!/usr/bin/env node
/* ============================================================
   🖊️ إلحاقُ أجوبةٍ بملفِّ أجوبةِ مذكّرةِ التوجيه — بلا نسخِ نصِّ السؤال
   ============================================================
   `node tools/tawjih-answers-put.js <grade> <patch.json>`

   ⚑ **ونصُّ السؤالِ يُؤخَذ من السجلِّ لا يُكتَب بيد**: أُخِذَ درسٌ في
   الثاني عشرَ (٢٠٢٦-٠٩-١٥) حين نُسِخَ نصُّ السؤالِ مقتطَعًا من شاشةٍ
   فسقطَ الجوابُ عند التوليدِ «لاختلافِ نصِّ السؤال». فههنا لا يُكتَب
   إلّا **معرّفُ الحصّةِ ورقمُ السؤالِ والجواب**، ونصُّه يُنسَخ من
   السجلِّ نفسِه — فلا يختلفان أبدًا.

   شكلُ الرقعة: { "H11-001": { "1": "الجواب", "2": "…" }, … }
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

const grade = String(process.argv[2] || '');
const patchFile = process.argv[3];
if (!/^(11|12)$/.test(grade) || !patchFile) {
  console.log('الاستعمال: node tools/tawjih-answers-put.js <11|12> <patch.json>');
  process.exit(1);
}
const KEY = grade + '-s1';
const OUT = path.join(ROOT, 'knowledge/tawjih/answers-g' + grade + '-s1.json');

/* السجلُّ المولَّد — منه يُنسَخ نصُّ السؤال */
const w = { window: null };
global.window = w;
eval(fs.readFileSync(path.join(ROOT, 'alsad/data/school-mudhakkira-tawjih.js'), 'utf8'));
const SES = (w.FRSAN_MUDHAKKIRA_TAWJIH.SESSIONS || {})[KEY] || [];
const byId = {};
SES.forEach((h) => { byId[h.id] = h; });

/* 🔄 **وإعادةُ المزامنة**: نصُّ السؤالِ في ملفِّ الأجوبةِ يُجدَّد من
   السجلِّ **بالموضعِ** والجوابُ يبقى — تُستعمَل حين يتبدّل نصُّ السؤالِ
   بإصلاحٍ في القارئةِ (كقلبِ أقواسِ الآياتِ ٢٠٢٦-٠٩-١٥) فلا تسقطُ
   الأجوبةُ «لاختلافِ نصِّ السؤال». ⛔ ولا تعمل إن تبدّلَ عددُ الأسئلة. */
if (patchFile === '--resync') {
  const cur0 = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  let n = 0, bad = [];
  Object.keys(cur0).forEach((hid) => {
    const h = byId[hid];
    if (!h) { bad.push(hid + ' (لا حصّة)'); return; }
    const qs = h.qs || [];
    if (qs.length !== cur0[hid].qs.length) { bad.push(hid + ' (عددٌ مختلف)'); return; }
    cur0[hid].page = h.page;
    qs.forEach((q, i) => {
      if (cur0[hid].qs[i].q !== q.q) n++;
      cur0[hid].qs[i].n = q.n;
      cur0[hid].qs[i].q = q.q;
    });
  });
  fs.writeFileSync(OUT, JSON.stringify(cur0, null, 1), 'utf8');
  console.log('🔄 جُدِّدَ نصُّ ' + AR(n) + ' سؤالًا' + (bad.length ? ' · ⚠️ ' + bad.join(' · ') : ''));
  process.exit(bad.length ? 1 : 0);
}

const patch = JSON.parse(fs.readFileSync(path.resolve(patchFile), 'utf8'));
const cur = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

let put = 0, skipped = [];
Object.keys(patch).forEach((hid) => {
  const h = byId[hid];
  if (!h) { skipped.push(hid + ' (لا حصّةَ بهذا المعرّف)'); return; }
  const rec = cur[hid] || { page: h.page, qs: [] };
  rec.page = h.page;
  /* ⚠️ **ورقمُ السؤالِ قد يتكرّر في الحصّةِ الواحدة** (قراءةٌ آليّةٌ من
     صفحتَين متتاليتَين) — فالمفتاحُ `#٣` يعني **الموضعَ** في القائمة،
     وهو الفصلُ عند الالتباس. ويُنبَّه على كلِّ حصّةٍ تكرّرَ فيها رقم. */
  const ns = (h.qs || []).map((q) => String(q.n));
  const dup = ns.some((x, i) => ns.indexOf(x) !== i);
  if (dup && !Object.keys(patch[hid]).some((k) => k[0] === '#')) {
    skipped.push(hid + ' (أرقامٌ متكرّرةٌ — استعملْ #الموضع)');
  }
  (h.qs || []).forEach((q, i) => {
    const byPos = patch[hid]['#' + (i + 1)];
    const a = byPos != null ? byPos
            : (!dup && patch[hid][String(q.n)] != null) ? patch[hid][String(q.n)]
            : patch[hid][String(i + 1)];
    const old = rec.qs[i] || {};
    rec.qs[i] = { n: q.n, q: q.q, a: (a != null ? String(a) : (old.a || '')) };
    if (a != null && String(a).trim()) put++;
  });
  Object.keys(patch[hid]).forEach((k) => {
    const pos = k[0] === '#' ? +k.slice(1) : 0;
    if (pos) { if (pos < 1 || pos > (h.qs || []).length) skipped.push(hid + ' ' + k + ' (موضعٌ خارجَ القائمة)'); return; }
    if (!(h.qs || []).some((q, i) => String(q.n) === k || String(i + 1) === k)) {
      skipped.push(hid + '#' + k + ' (لا سؤالَ بهذا الرقم)');
    }
  });
  cur[hid] = rec;
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(cur, null, 1), 'utf8');
const total = Object.keys(cur).reduce((a, k) => a + cur[k].qs.filter((x) => String(x.a || '').trim()).length, 0);
const all = SES.reduce((a, h) => a + (h.qs || []).length, 0);
console.log('✅ أُلحِقَ ' + AR(put) + ' جوابًا · المجموعُ في الملفِّ ' + AR(total) + ' من ' + AR(all));
if (skipped.length) console.log('⚠️ سقطَ: ' + skipped.slice(0, 8).join(' · '));
