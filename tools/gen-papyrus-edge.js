#!/usr/bin/env node
/* ============================================================
   ⚠️ **مهجورٌ ٢٠٢٦-٠٩-٢٧ لصالحِ بلاطةِ Canva** — يبقى للأرشيف والتاريخ.
   ============================================================
   أمرُ المالكِ الجديد: «اجعلْ أطرافَ ورقِ البرديِّ احترافيّةً من Canva».
   فصارَ `--edge-papyrus` في `alsad-theme.css` يشيرُ إلى
   `alsad/brand/papyrus-tile.webp` (مرجعُها في Canva: `MAHWa5jAKKA`)،
   ⛔ ولا يُشغَّلُ هذا السكربتُ فيمحوَ الجديد. الأمرُ الأصليُّ محفوظٌ:

   ▸ **أمرُ المالك ٢٠٢٦-٠٩-١٧**: «ورقُ البرديِّ طبيعتُه مقصَّفُ الأطراف، صمِّمْ باحتراف».

   كان يكتب رمزًا واحدًا (`--edge-papyrus`) — رسمٌ **تسعيُّ الأقسام**
   (`border-image`) زواياه ثابتةٌ وأضلاعُه تتكرّر `round`.
   ويحمل الرسمُ الواحدُ أربعةً: التقصُّفَ · ليفَ الحافّةِ المعتَّق ·
   خيطَ المِسطرةِ الداخليَّ · ظِلَّ الورقة.

   ⚠️ **والمقياسُ واحدٌ لا مُصغَّر** (استدراكٌ بالصورة): أوّلُ تصميمٍ قُطِعَ
   عند ٣٠ ورُسِمَ بـ١٢px فصغُرَ ٢٫٥ مرّةً — فصارَ السِنُّ ١٫٢px يُقرأ
   **خياطةً** لا تقصُّفًا. ✅ فصار القطعُ (`SLICE`) = عرضَ الحافّةِ على
   الشاشة، فالرسمُ بمقياسِه والسِنُّ يُرى كما صُمِّم.

   ⚖️ ونقطتا القصِّ بلا اهتزازٍ فلا يبين خطُّ الوصلِ بين البلاطتَين،
   وبذرةُ العشوائيِّ ثابتةٌ فالحافّةُ هي هي في كلِّ توليد.

   `node tools/gen-papyrus-edge.js`  → يكتب في الجِلد مباشرةً
   ============================================================ */
'use strict';

console.error('⛔ مهجورٌ: `--edge-papyrus` صارَ بلاطةَ Canva في `alsad/brand/papyrus-tile.webp` — لا تُشغِّلْه.');
process.exit(1);

/* eslint-disable */
const fs = require('fs');
const path = require('path');

const T = 170;                     // ضلعُ البلاطة — طويلةٌ فيقلُّ ظهورُ التكرار
const SLICE = 14;                  // القطعُ = عرضُ الحافّةِ على الشاشة (١:١)
const IN = 7.5;                    // بُعدُ حافّةِ الورقِ عن حرفِ البلاطة — وما دونَه للظلّ
const J = 3.4;                     // مدى التقصُّف
const STEP = 11.5;                 // بُعدُ ما بين سِنٍّ وسِنّ
const CUT = [SLICE, T - SLICE];    // نقطتا القصّ — لا اهتزازَ عندهما

/* عشوائيٌّ ببذرةٍ ثابتة: الحافّةُ لا تتبدّل بين توليدَين */
let seed = 20260917;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const atCut = (v) => CUT.some((c) => Math.abs(v - c) < 0.001) || v <= 0.001 || Math.abs(v - T) < 0.001;
function jit(pos, i) {
  if (atCut(pos)) return 0;
  /* سِنٌّ أعمقُ كلَّ بضعِ خطواتٍ فالتقصُّفُ غيرُ منتظم */
  const deep = i % 4 === 0 ? 1.9 : i % 3 === 0 ? 1.25 : 0.7;
  return (rnd() - 0.42) * J * deep;
}

/* ⚖️ **وعرضُ السِنِّ متغيِّرٌ لا ثابت** (استدراكٌ بالصورة): خطوةٌ واحدةٌ
   تصنعُ موجًا منتظمًا تُقرأ زخرفةً لا تمزيقًا. فالخطوةُ بين ٠٦٥ و١٥٥
   من الأصل، وآخِرُ نقطةٍ تُردُّ إلى نقطةِ القصِّ بلا اهتزازٍ. */
function edge(from, to, axis, fixed, sign) {
  const pts = [];
  const span = to - from, dir = Math.sign(span);
  let pos = from, i = 0;
  while (true) {
    i++;
    pos += dir * STEP * (0.65 + rnd() * 0.9);
    if (Math.abs(pos - from) >= Math.abs(span) - STEP * 0.45) break;
    const off = fixed + sign * jit(pos, i);
    pts.push(axis === 'x' ? [pos, off] : [off, pos]);
  }
  pts.push(axis === 'x' ? [to, fixed] : [fixed, to]);
  return pts;
}

const A = IN, B = T - IN;
let pts = [[A, A]];
pts = pts.concat(edge(A, B, 'x', A, -1));   // أعلى
pts = pts.concat(edge(A, B, 'y', B, +1));   // يمين
pts = pts.concat(edge(B, A, 'x', B, +1));   // أسفل
pts = pts.concat(edge(B, A, 'y', A, -1));   // يسار
const d = 'M' + pts.map((p) => p.map((v) => Math.round(v * 10) / 10).join(' ')).join('L') + 'Z';

const PAPER = '#F8F1E1', RULE = '#CDB58C', AGED = '#C7A97E';
const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='" + T + "' height='" + T + "' viewBox='0 0 " + T + " " + T + "'>" +
  "<defs><filter id='s' x='-25%' y='-25%' width='150%' height='150%'>" +
  "<feDropShadow dx='0' dy='1.6' stdDeviation='2' flood-color='#3A2616' flood-opacity='.45'/></filter></defs>" +
  /* ١ — الورقةُ بحافّتِها المقصَّفةِ وظلِّها */
  "<path d='" + d + "' fill='" + PAPER + "' filter='url(#s)'/>" +
  /* ٢ — لِيفُ الحافّةِ: خيطٌ معتَّقٌ يتبع التقصُّفَ نفسَه */
  "<path d='" + d + "' fill='none' stroke='" + AGED + "' stroke-width='1.4' stroke-opacity='.5'/>" +
  /* ٣ — خيطُ المِسطرةِ الداخليُّ: بروازٌ مستقيمٌ داخلَ التقصُّف */
  "<rect x='" + (IN + 4) + "' y='" + (IN + 4) + "' width='" + (T - 2 * (IN + 4)) + "' height='" + (T - 2 * (IN + 4)) + "' " +
  "fill='none' stroke='" + RULE + "' stroke-width='1.1' stroke-opacity='.8'/>" +
  '</svg>';

const uri = 'url("data:image/svg+xml,' +
  svg.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E') + '")';

const CSS = path.join(__dirname, '..', 'madrasa', 'assets', 'alsad-theme.css');
let s = fs.readFileSync(CSS, 'utf8');
const re = /(\n  --edge-papyrus:)[\s\S]*?(;\n)/;
if (!re.test(s)) { console.error('⛔ لا رمزَ `--edge-papyrus` في الجِلد'); process.exit(1); }
s = s.replace(re, '$1' + uri.replace(/\$/g, '$$$$') + '$2');
fs.writeFileSync(CSS, s);
console.log('✅ حافّةُ البرديّ: ' + pts.length + ' سِنًّا · ' + uri.length + ' حرفًا · قطعٌ ' + SLICE);
