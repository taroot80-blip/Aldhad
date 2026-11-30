#!/usr/bin/env node
/* ============================================================
   مُولِّدُ أيقونات المنصّة المدرسيّة (شغّله: node tools/gen-alsad-icons.js)
   ============================================================
   **منصّتان لا تُشتبهان** (قرارُ المالك ٢٠٢٦-٠٩): للمدرسةِ شعارُها لا رَقُّ
   الأكاديميّةِ المُذهَّب.
   🪔 **وصارَ «مكتبةَ القنديل»** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «حدّثْ أيقونةَ التطبيقِ
   بالهويّةِ الجديدة»): كان صادًا بيضاءَ مائلةً ببرقٍ على تدرُّجٍ أزرقَ كهربائيّ.
   فصارت **ورقةً مصفرّةً بإطارِ خطّين من الجوز، وفي قلبِها صادٌ كوفيّةٌ بحُمرةِ
   المخطوطات، وبقعةُ قنديلٍ أعلى اليمين** — لا برقَ ولا ذهبَ لامعَ ولا تدرّجَ نيون.
   ⚖️ **والحرفُ Amiri 700** — خطُّ عناوينِ «الضاد» (بدّله المالكُ عن الكوفيّ ٢٠٢٦-١١-٣٠) (`assets/fonts/`).
   🎨 **والإطارُ من Canva** (أمرُ المالك ٢٠٢٦-٠٩-٢٧: «استخدمْ كانفا لتطويرِ الهويّةِ البصريّة…
   مع المحافظةِ على نمطِ ولونِ الهويّةِ الحاليّة»): نجمةٌ ثمانيّةٌ بخطَّين من الجوزِ وزخرفةٍ
   ذهبيّةٍ وحُمرةِ مخطوطٍ في الأركان (`alsad/brand/emblem-frame.webp`) — تحلُّ محلَّ الإطارَين
   المرسومَين، **والصادُ تبقى حرفًا يُرسَم بالخطِّ** لا صورةً مولَّدة، فلا يخطئ رسمُه.

   ⚠️ **المولَّدُ لا يُحرَّر بيد** (CLAUDE.md §٣ الثابت ١): تُعدَّل
   الصياغةُ ههنا ثمّ يُعاد التشغيل. والأربعةُ الناتجة:
     assets/icons/alsad-192.png            بيانُ التطبيق
     assets/icons/alsad-512.png            بيانُ التطبيق
     assets/icons/alsad-512-maskable.png   قابلةٌ للقصّ (هامشٌ آمنٌ ٧٨٪)
     assets/icons/alsad-apple-touch.png    أيقونةُ آبل (١٨٠)

   ولا يعمل إلّا على جهاز التطوير (يحتاج Playwright وخطَّ Reem Kufi من
   `assets/fonts/`) — ولا يُشغَّل في سيرٍ ولا في النشر.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.join(__dirname, '..');
const PORT = 8794;

const TEMPLATE = `<!DOCTYPE html>
<html dir="rtl"><head><meta charset="utf-8">
<style>
@font-face{font-family:'Amiri';src:url('/assets/fonts/amiri-arabic-700-normal.woff2') format('woff2');font-weight:700;font-display:block}
html,body{margin:0;padding:0;background:#fff}
#png{word-break:break-all;font:10px monospace}
</style></head><body>
<canvas id="cv"></canvas><pre id="png"></pre>
<script>
/* ============================================================
   🖼️ الأيقونةُ تُرسَم على لوحٍ لا على عناصرِ صفحة (٢٠٢٦-٠٩-١٩)
   ============================================================
   كانت تُرسَم عناصرَ HTML ثمّ تُلتقَط لقطةَ شاشة — **فأخفقَ المقاسانِ
   الصغيران** (١٩٢ و١٨٠): كروميومُ بلا رأسٍ لا ينزل بنافذتِه دونَ حدٍّ،
   فخرجتا شفّافتَين خاويتَين (٥٧٨ بايتًا) والصفحةُ سليمةٌ يشهد بها
   \`--dump-dom\`. ✅ **فصارَ الرسمُ على \`canvas\`** ثمّ \`toDataURL\` —
   فالمقاسُ مقاسُ اللوحِ لا مقاسُ النافذة، ولا لقطةَ شاشةٍ أصلًا.
   ⚖️ **والتصميمُ هو هو**: ورقٌ مصفرٌّ بحُبيباتٍ وبقعةِ قنديلٍ أعلى
   اليمين، وإطارا جوزٍ، وصادٌ كوفيّةٌ بحُمرةِ المخطوطات. */
const q = new URLSearchParams(location.search);
const S = +q.get('s') || 512, MASK = q.get('m') === '1';
const PAD = MASK ? .78 : 1;              /* الهامشُ الآمنُ للقابلة للقصّ */
const u = v => (S / 512) * PAD * v;
const at = v => (S / 512) * ((512 - 512 * PAD) / 2 + v * PAD);
const R = MASK ? 0 : S * .225;           /* استدارةُ الأيقونةِ غيرِ القابلةِ للقصّ */

const cv = document.getElementById('cv');
cv.width = cv.height = S;
const c = cv.getContext('2d');

function rr(x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

const GRAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .10 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";

function draw(grain) {
  c.clearRect(0, 0, S, S);
  c.save();
  rr(0, 0, S, S, R); c.clip();            /* الزوايا المدوَّرةُ تقصُّ كلَّ ما بعدَها */

  c.fillStyle = '#F1E6CF'; c.fillRect(0, 0, S, S);           /* ورقٌ مصفرّ */
  if (grain) {                                                /* حُبيباتُ الألياف */
    c.globalAlpha = .55; c.fillStyle = c.createPattern(grain, 'repeat');
    c.fillRect(0, 0, S, S); c.globalAlpha = 1;
  }
  /* 🪔 بقعةُ القنديل أعلى اليمين (اتّجاهُ القراءة) */
  const g = c.createRadialGradient(S * .8, S * .14, 0, S * .8, S * .14, S * .62);
  g.addColorStop(0, 'rgba(231,179,102,.55)');
  g.addColorStop(.34, 'rgba(231,179,102,.16)');
  g.addColorStop(1, 'rgba(231,179,102,0)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  /* حافّةٌ أدكنُ من القِدَم — ظلٌّ داخليٌّ يُرسَم بقصٍّ ثمّ ظلٍّ خارجيّ */
  c.save();
  c.shadowColor = 'rgba(138,106,74,.55)'; c.shadowBlur = u(70);
  c.strokeStyle = 'rgba(0,0,0,1)'; c.lineWidth = S;
  rr(-S / 2, -S / 2, S * 2, S * 2, 0); c.stroke();
  c.restore();

  /* 🎨 إطارُ Canva: النجمةُ الثمانيّةُ بخطَّي الجوزِ وزخرفةِ الأركان — فإن غابَ فالإطارانِ القديمان */
  if (FRAME) {
    c.globalCompositeOperation = 'multiply';
    /* ⚖️ ملءَ اللوحِ حتّى في القابلةِ للقصّ: الإطارُ زينةٌ تُقصّ أطرافُها، والصادُ وحدَها في الهامشِ الآمن
       (رُسِمَ أوّلًا بمقاسِ الهامشِ فبانَ مربّعُ ورقٍ أدكنُ حولَه) */
    c.drawImage(FRAME, 0, 0, S, S);
    c.globalCompositeOperation = 'source-over';
  } else {
    const b1 = Math.max(2, u(10));
    c.strokeStyle = '#4A2F1D'; c.lineWidth = b1;
    rr(at(58) + b1 / 2, at(58) + b1 / 2, u(396) - 2 * b1, u(396) - 2 * b1, u(14)); c.stroke();
    const b2 = Math.max(1, u(3));
    c.strokeStyle = '#8A6A4A'; c.lineWidth = b2;
    rr(at(80) + b2 / 2, at(80) + b2 / 2, u(352) - 2 * b2, u(352) - 2 * b2, u(8)); c.stroke();
  }

  /* ✒️ الصادُ الكوفيّةُ بحُمرةِ المخطوطات — بخطِّ عناوينِ الدارِ نفسِه، في جوفِ النجمة */
  const fs0 = FRAME ? u(212) : u(250);
  c.fillStyle = '#8C2F1E';
  c.font = '700 ' + fs0 + "px 'Amiri', serif";
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.direction = 'rtl';
  c.fillText('ض', S / 2, FRAME ? at(226) + fs0 / 2 - u(102) : at(150) + fs0 / 2);
  c.restore();

  document.getElementById('png').textContent = cv.toDataURL('image/png').split(',')[1];
  document.title = 'ready';
}

let FRAME = null;
function go() {
  const img = new Image();
  /* ✒️ الخطُّ يُطلَب صراحةً: لا عنصرَ في الصفحةِ يستعمله، فانتظارُ fonts.ready وحدَه تنقضي قبل تحميلِه
     ويُرسَم الحرفُ بخطِّ النظام (قِيسَ في «الضاد» ٢٠٢٦-١١-٣٠). */
  const font = () => document.fonts.load("700 100px 'Amiri'", 'ض').catch(() => 0);
  img.onload = () => font().then(() => draw(img));
  img.onerror = () => font().then(() => draw(null));
  img.src = GRAIN;
}
const fr = new Image();
fr.onload = () => { FRAME = fr; go(); };
fr.onerror = go;
fr.src = '/alsad/brand/emblem-frame.webp';
</script></body></html>`;

const JOBS = [
  ['assets/icons/alsad-192.png', 192, 0],
  ['assets/icons/alsad-512.png', 512, 0],
  ['assets/icons/alsad-512-maskable.png', 512, 1],
  ['assets/icons/alsad-apple-touch.png', 180, 0],
];

const TYPES = { '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp' };

/* خادمٌ صغيرٌ يخدم القالبَ وخطَّ Cairo من المستودَع — الخطُّ لا يُحمَّل
   من `file://` في كروميوم، فلزم أصلٌ حقيقيّ. */
function serve() {
  return http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (url === '/icon.html') {
      res.writeHead(200, { 'Content-Type': TYPES['.html'] });
      return res.end(TEMPLATE);
    }
    const file = path.join(ROOT, url.replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}

/* ============================================================
   🖼️ ومسلكٌ ثانٍ بلا Playwright (٢٠٢٦-٠٩-١٩)
   ============================================================
   بيئةُ العملِ فيها **كروميومُ مثبَّتٌ** ولا حزمةَ Playwright — وكان
   المولِّدُ يقف عندها، فتبقى الأيقونةُ على حرفِها القديم بعد تبديلِ
   الاسم. ✅ **فصارَ يسقط إلى كروميومَ مباشرةً**: نافذةٌ بمقاسِ
   الأيقونةِ و`--screenshot`، **و`--default-background-color=00000000`**
   حتّى تبقى زوايا الأيقونةِ المدوَّرةُ شفّافةً كما تفعل
   `omitBackground` في الحزمة.
   ⚖️ وPlaywright يبقى المسلكَ الأوّلَ إن وُجِد — فلا يتبدّل الناتجُ على
   جهازٍ فيه الحزمة. */
function chromePath() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  const out = [];
  if (process.env.CHROME_PATH) out.push(process.env.CHROME_PATH);
  try {
    fs.readdirSync(base).filter((d) => /^chromium-/.test(d))
      .forEach((d) => out.push(path.join(base, d, 'chrome-linux', 'chrome')));
  } catch (e) { /* لا مجلَّد */ }
  ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].forEach((p) => out.push(p));
  return out.filter((p) => p && fs.existsSync(p))[0] || '';
}

function shotWithChrome(chrome) {
  const { spawn } = require('child_process');
  return JOBS.reduce((chain, [out, size, mask]) => chain.then(() => new Promise((done, fail) => {
    const prof = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ic-'));
    /* ⚖️ **واللقطةُ سقطت والبيانُ حلَّ محلَّها**: اللوحُ يُرسَم في الصفحةِ
       ثمّ `toDataURL`، فيُقرأُ الناتجُ من `--dump-dom` — فلا يتعلّق المقاسُ
       بنافذةِ المتصفّحِ أصلًا، ولا تُخفِقُ الصغيرةُ كما أخفقت. */
    const ch = spawn(chrome, ['--headless', '--disable-gpu', '--no-sandbox',
      '--user-data-dir=' + prof, '--hide-scrollbars',
      '--virtual-time-budget=15000', '--dump-dom',
      `http://127.0.0.1:${PORT}/icon.html?s=${size}&m=${mask}`]);
    let dom = '';
    ch.stdout.on('data', (d) => { dom += d; });
    ch.on('close', () => {
      const m = /<pre id="png">([A-Za-z0-9+/=]+)<\/pre>/.exec(dom);
      if (!m) return fail(new Error('لم يُرسَمِ اللوحُ في ' + out));
      const buf = Buffer.from(m[1], 'base64');
      if (buf.length < 400) return fail(new Error('لوحٌ خاوٍ في ' + out + ' (' + buf.length + ' بايت)'));
      fs.writeFileSync(path.join(ROOT, out), buf);
      console.log('  ✓ ' + out + '  ' + size + '×' + size + (mask ? '  (قابلةٌ للقصّ)' : '') +
                  '  · ' + buf.length + ' بايت');
      done();
    });
  })), Promise.resolve());
}

(async () => {
  let chromium = null;
  try { ({ chromium } = require('playwright')); } catch (e) { /* المسلكُ الثاني */ }
  const srv = serve().listen(PORT);
  if (!chromium) {
    const chrome = chromePath();
    if (!chrome) {
      console.error('✗ لا Playwright ولا كروميومَ في هذه البيئة — والأيقوناتُ لا تُولَّد بلا متصفّح.');
      srv.close(); process.exit(1);
    }
    console.log('⚖️ بلا Playwright — كروميومُ البيئةِ مباشرةً: ' + chrome);
    try { await shotWithChrome(chrome); console.log('✅ أيقوناتُ المنصّة المدرسيّة — أربعٌ مولَّدة'); }
    catch (e) { console.error('✗ ' + e.message); srv.close(); process.exit(1); }
    srv.close(); return;
  }
  /* متصفّحٌ مثبَّتٌ خارجَ حزمةِ Playwright: بعضُ البيئاتِ تُثبِّتُ كروميوم
     في موضعٍ ثابتٍ وتُخالفُ نسختُه ما تنتظره الحزمة، فتُخفِقُ الإقامةُ
     بـ«Executable doesn't exist». فيُقبَل `CHROME_PATH` مسارًا صريحًا. */
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const [out, size, mask] of JOBS) {
    const page = await browser.newPage({ viewportSize: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${PORT}/icon.html?s=${size}&m=${mask}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.title === 'ready');
    await page.waitForTimeout(200);
    await page.locator('#ic').screenshot({ path: path.join(ROOT, out), omitBackground: true });
    await page.close();
    console.log('  ✓ ' + out + '  ' + size + '×' + size + (mask ? '  (قابلةٌ للقصّ)' : ''));
  }
  await browser.close();
  srv.close();
  console.log('✅ أيقوناتُ المنصّة المدرسيّة — أربعٌ مولَّدة');
})();
