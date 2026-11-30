#!/usr/bin/env node
/* ============================================================
   🧪 الفحصُ الشاملُ — أمرٌ واحدٌ يجمع الطبقاتِ الستّ
   ============================================================
   `node tools/audit.js`            كلُّ الطبقات
   `node tools/audit.js --layer 012` الحرّاسُ والبياناتُ والتغطيةُ فقط (سريع)
   `node tools/audit.js --grade 12`  صفٌّ بعينِه في طبقاتِ المتصفّح

   والمخرَجُ في `audit/` (وهو في `.gitignore` — يُولَّد ولا يُدفَع):
     audit/REPORT.md · audit/data.json · audit/ui.json

   ⚖️ **ويعمل على جهازك لا في قيتهاب** (`CLAUDE.md` §٢) — فدقائقُ السيرِ
   مالٌ يُنفَق، والفحصُ الشاملُ عملُ دقائقَ لا ثوانٍ. */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'audit');
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const layers = val('--layer', '01234');
const grade = val('--grade', '10,11,12');
fs.mkdirSync(OUT, { recursive: true });

const md = ['# 🧪 تقريرُ الفحصِ الشامل — منصّةُ الضاد', '',
  'التاريخ: ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + '  ·  الطبقات: ' + layers, ''];
const sum = [];
function run(label, cmd, args) {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const secs = Math.round((Date.now() - t0) / 1000);
  sum.push({ label, code: r.status, secs });
  console.log((r.status === 0 ? '✅ ' : '⛔ ') + label + ' — ' + AR(secs) + 'ث');
  return r;
}

/* ══ L0 — حرّاسُ الشيفرة ══ */
if (layers.indexOf('0') >= 0) {
  const guards = fs.readdirSync(path.join(ROOT, 'tools'))
    .filter((f) => /^(test|check)-.*\.js$/.test(f)).sort();
  let bad = [];
  const t0 = Date.now();
  guards.forEach((g) => {
    const r = spawnSync('node', ['tools/' + g], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    if (r.status !== 0) bad.push(g + '\n' + String(r.stdout || '').split('\n').filter((l) => /✗/.test(l)).slice(0, 12).join('\n'));
  });
  const secs = Math.round((Date.now() - t0) / 1000);
  sum.push({ label: 'L0 حرّاسُ الشيفرة (' + guards.length + ')', code: bad.length ? 1 : 0, secs });
  console.log((bad.length ? '⛔ ' : '✅ ') + 'L0 حرّاسُ الشيفرة — ' + AR(guards.length) + ' ملفًّا، ' + AR(secs) + 'ث');
  md.push('## L0 — حرّاسُ الشيفرة', '', bad.length ? '```\n' + bad.join('\n\n') + '\n```' : '✅ كلُّها خضراء (' + AR(guards.length) + ' ملفًّا).', '');
}

/* ══ L1 + L2 — البياناتُ والتغطية ══ */
if (layers.indexOf('1') >= 0 || layers.indexOf('2') >= 0) {
  const r = run('L1+L2 البياناتُ والتغطية', 'node',
    ['tools/audit-data.js', '--quiet', '--json', 'audit/data.json', '--md', 'audit/l12.md']);
  const body = fs.existsSync(path.join(OUT, 'l12.md')) ? fs.readFileSync(path.join(OUT, 'l12.md'), 'utf8') : (r.stderr || '');
  md.push(body.replace(/^# .*\n/, '## L1 + L2 — البياناتُ والتغطية\n'), '');
}

/* ══ L3 + L4 — المتصفّح ══ */
if (layers.indexOf('3') >= 0 || layers.indexOf('4') >= 0) {
  const lay = (layers.indexOf('3') >= 0 ? '3' : '') + (layers.indexOf('4') >= 0 ? '4' : '');
  const r = run('L3+L4 المتصفّح', 'node',
    ['tools/audit-ui.js', '--layer', lay, '--grade', grade, '--json', 'audit/ui.json']);
  md.push('## L3 + L4 — المتصفّح', '', '```', String(r.stdout || r.stderr || '').trim(), '```', '');
}

/* ══ L5 — النشر ══ */
if (layers.indexOf('5') >= 0 || layers === '01234') {
  const sw = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');
  const ver = (/const APP_VERSION = '([^']+)'/.exec(sw) || [])[1] || '?';
  const pre = (/PRECACHE\s*=\s*\[([\s\S]*?)\]/.exec(sw) || [])[1] || '';
  const listed = (pre.match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  const missing = listed.filter((f) => !/^https?:/.test(f) && !fs.existsSync(path.join(ROOT, f)));
  /* ⚖️ **والمقياسُ ما تُحمِّله الصفحاتُ لا ما في المجلَّد** (ضُبِط بعد
     إنذارٍ كاذب): `school-exam-bank.js` مصدرُ توليدٍ لأداةٍ في `tools/`
     ولا تُحمّله صفحةٌ — فليس شيفرةً تُنشَر. فيُقرأ ما تطلبه صفحاتُ
     المنصّةِ نفسُها، فما طُلِب ولم يُخزَّن بقيَ المتصفّحُ على قديمِه
     حتّى يُفرَّغ الخزن (§٣ الثابت ٣). */
  /* ⚖️ **والنطاقُ المنصّةُ المدرسيّةُ وحدَها**: أكثرُ ملفّاتِ الأكاديميّةِ
     **تُحمَّل عند الطلبِ قصدًا** (`lazy-load.js`) فليست نقصًا في الخزن.
     والمدرسيّةُ هي التي يجب أن تعمل بلا اتّصالٍ في يدِ المعلّم. */
  const asked = {};
  fs.readdirSync(ROOT).filter((f) => /^(alsad|rihla|mu3allim).*\.html$/.test(f)).forEach((f) => {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    (html.match(/(?:src|href)="([^"]+\.(?:js|css))"/g) || []).forEach((m) => {
      const u = /"([^"]+)"/.exec(m)[1];
      const c = u.replace(/^\.\//, '');
      if (!/^https?:|^\/\//.test(u) && /^alsad\//.test(c)) asked[c] = true;
    });
  });
  const unlisted = Object.keys(asked).filter((f) => listed.indexOf(f) < 0 && fs.existsSync(path.join(ROOT, f)));
  /* وحجمُ المستودَعِ: المنصّةُ تُخزَّن كلُّها على جهازِ المعلّم */
  let bytes = 0;
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      if (/^(\.git|node_modules|books|knowledge|audit|\.audit-tmp)$/.test(e.name)) return;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f); else bytes += fs.statSync(f).size;
    });
  })(ROOT);
  const lines = ['## L5 — النشر', '', '- الإصدار: `' + ver + '`',
    '- ملفّاتُ `PRECACHE`: ' + AR(listed.length),
    missing.length ? '- ⛔ ملفّاتٌ في `PRECACHE` لا وجودَ لها: ' + missing.join(' · ') : '- ✅ كلُّ ملفّاتِ `PRECACHE` موجودة',
    unlisted.length ? '- ⛔ شيفرةٌ تُنشَر ولا تُخزَّن (خارجَ `PRECACHE`): ' + unlisted.join(' · ') : '- ✅ كلُّ شيفرةِ المنصّةِ في `PRECACHE`',
    '- حجمُ ما يُنشَر: ' + AR(Math.round(bytes / 1024 / 102.4) / 10) + ' م.ب'];
  if (unlisted.length) missing.push('unlisted');
  md.push(lines.join('\n'), '');
  sum.push({ label: 'L5 النشر', code: missing.length ? 1 : 0, secs: 0 });
  console.log((missing.length ? '⛔ ' : '✅ ') + 'L5 النشر — ' + ver);
}

md.splice(3, 0, '| الطبقة | الحال | الزمن |', '|---|---|---|',
  ...sum.map((s) => '| ' + s.label + ' | ' + (s.code === 0 ? '✅' : '⛔') + ' | ' + AR(s.secs) + 'ث |'), '');
fs.writeFileSync(path.join(OUT, 'REPORT.md'), md.join('\n'), 'utf8');
console.log('\n📄 التقرير: audit/REPORT.md');
process.exit(sum.some((s) => s.code !== 0) ? 1 : 0);
