#!/usr/bin/env node
/* ============================================================
   🧪 قيتهابُ على الجهاز — يشغِّل **أوامرَ `checks.yml` نفسَها** بالترتيب
   ============================================================
   أمرُ المالك ٢٠٢٦-١٠-٠٣ («ما هذه المشكلةُ في قيتهاب التي تتكرّر عند النشر؟»):
   دفعةُ v904 وصلت `main` و`test-memory.js` يُسقِطها (MEMORY.md ٢٦٦٣ سطرًا من ٢٦٠٠)،
   لأنّ العاملَ شغّلَ `test-alsad.js` وحدَه ولم يشغّلْ بقيّةَ ما يشغّله قيتهاب.
   ✅ فهذه الأداةُ **تقرأ `run:` من السيرِ نفسِه** — لا قائمةً منسوخةً تتخلّف عنه —
   فما يجوز هنا يجوز هناك. ⛔ **ولا دفعَ إلى `dev` ولا `main` قبل أن تمرّ.**
   الاستعمال:  node tools/ci.js
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/checks.yml'), 'utf8').split('\n');
const cmds = [];
for (let i = 0; i < yml.length; i++) {
  const m = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(yml[i]);
  if (!m) continue;
  const ind = m[1].length, rest = m[2].trim();
  if (rest && rest !== '|') { cmds.push(rest); continue; }
  for (let j = i + 1; j < yml.length; j++) {
    const l = yml[j];
    if (!l.trim()) continue;
    if (l.search(/\S/) <= ind) break;
    if (!/^\s*#/.test(l)) cmds.push(l.trim());
  }
}
/* `npm ci` يُتجاوَز إن كانت الاعتمادياتُ قائمة — فلا تنزيلَ مع كلِّ فحص */
const run = cmds.filter((c) => !(/^npm ci/.test(c) && fs.existsSync(path.join(ROOT, 'tools/node_modules'))));
let bad = 0;
for (const c of run) {
  const r = cp.spawnSync(c, { cwd: ROOT, shell: true, encoding: 'utf8' });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  const ok = r.status === 0;
  if (!ok) bad++;
  console.log((ok ? '✓ ' : '✗ ') + c + (ok ? '' : '\n' + out.filter((l) => /✗|Error|error/.test(l)).slice(0, 12).join('\n') || out.slice(-8).join('\n')));
}
console.log((bad ? '✗ ' : '✓ ') + 'قيتهابُ على الجهاز: ' + (run.length - bad) + ' من ' + run.length + (bad ? ' — لا تدفعْ' : ' — يجوز الدفع'));
process.exit(bad ? 1 : 0);
