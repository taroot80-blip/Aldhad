#!/usr/bin/env node
/* ============================================================
   🖼️ الملخّصاتُ صورًا — بطاقةٌ لكلِّ صورة، تُنزَّل وتُحفَظ
   ============================================================
   `node tools/summary-shots.js`         — يصوِّر البطاقاتِ ويكتب السجلّ
   `node tools/summary-shots.js --list`  — يجرد البطاقاتِ بلا تصوير

   أمرُ المالك ٢٠٢٦-١٠-٠٤: «أريدُ ملخّصاتٍ مصوّرةً حتّى يستطيعَ الطالبُ أو
   المعلّمُ أن يحملَ هذه الصورَ ويستعملَها متى ما يشاء لاستذكارِ المعلومات
   … قصدي مثلُ الملخّصاتِ الموجودةِ داخلَ لعبةِ س&ج».

   ⚖️ **والمادّةُ هي هي**: صفحاتُ الملخّصِ التي كانت في «🧭 زادِ المجال»
   (`SHARH` في `school-curriculum.js` — لا اسمَ ملفٍّ ههنا ولا مدى صفوف)،
   تُفتَح في كروميوم وتُصوَّر كلُّ `.card` فيها صورةً مستقلّة — بلا الفهرسِ
   ولا بطاقةِ «المصدر» (فهما للتنقّلِ لا للاستذكار).

   المُخرَج (⛔ مولَّدٌ لا يُحرَّر بيد):
     alsad/summaries/img/g<صف>-<مادّة>-<بطاقة>.jpg
     alsad/data/school-summary-shots.js   (السجلّ: الصفُّ والمجالُ والعنوانُ والصورة)
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'alsad/summaries/img');
const MANIFEST = path.join(ROOT, 'alsad/data/school-summary-shots.js');
const WIDTH = 640;          /* عرضُ شاشةِ الهاتف — فالصورةُ تُقرأ فيه بلا تكبير */
const SCALE = 1.5;          /* قِيسَ: ١٠٠–٢٥٠ ك.ب للبطاقة — حادّةٌ ولا تُثقِل */
const QUALITY = 80;
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

function loadPlaywright() {
  for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) {
    try { return require(p); } catch (e) { /* التالي */ }
  }
  return null;
}
function chromePath() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  try {
    return fs.readdirSync(base).filter((d) => /^chromium-\d/.test(d))
      .map((d) => path.join(base, d, 'chrome-linux', 'chrome')).filter((p) => fs.existsSync(p))[0] || '';
  } catch (e) { return ''; }
}

/* 📚 الصفحاتُ من سجلِّ المنهجِ نفسِه */
function pages() {
  global.window = {};
  // eslint-disable-next-line no-eval
  eval(fs.readFileSync(path.join(ROOT, 'alsad/data/school-curriculum.js'), 'utf8'));
  const C = global.window.FRSAN_CURRICULUM;
  const out = [];
  C.SHARH.forEach((x) => {
    if (!x.file) return;
    x.grades.forEach((g) => out.push({ g: g, subj: x.subj, majal: x.majal, label: x.label, file: C.fileFor(x, g) }));
  });
  return out;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
function serve() {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((k) => srv.listen(0, '127.0.0.1', () => k(srv)));
}

async function main() {
  const listOnly = process.argv.includes('--list');
  const pw = loadPlaywright();
  const chrome = chromePath();
  if (!pw || !chrome) { console.log('⚠️  لا كروميوم أو لا Playwright في هذه البيئة — لا تصوير.'); process.exit(1); }
  const srv = await serve();
  const SITE = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await pw.chromium.launch({ executablePath: chrome });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 1200 }, deviceScaleFactor: SCALE, colorScheme: 'light' });
  if (!listOnly) fs.mkdirSync(OUT_DIR, { recursive: true });
  const list = [], keep = {};
  for (const pg of pages()) {
    /* الرابطُ بوسمِه (#g12) يُعاد تحميلُه — فالصفحةُ تقرأ الوسمَ عند الفتحِ وحدَه */
    await page.goto(SITE + pg.file);
    await page.reload();
    await page.waitForTimeout(900);
    const cards = await page.evaluate(() => {
      const T = (e) => ((e.querySelector('h1,h2,h3') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      return [...document.querySelectorAll('.card')].filter((e) => e.offsetParent && e.tagName !== 'NAV')
        .map((e, i) => ({ i: i, id: e.id, t: T(e) }))
        .filter((c) => c.id !== 's-index' && !/^📑|^📎/.test(c.t));
    });
    let n = 0;
    for (const c of cards) {
      const slug = c.id || (/^📐/.test(c.t) ? 'hudud' : /^⚠️/.test(c.t) ? 'tanbih' : 'c' + (++n));
      const name = 'g' + pg.g + '-' + pg.subj + '-' + slug + '.jpg';
      const t = c.t.replace(/^[📐⚠️💡]️?\s*/u, '').trim();
      const rec = { g: pg.g, subj: pg.subj, majal: pg.majal, page: pg.file, card: c.id || '', t: t, f: name };
      if (!listOnly) {
        const vis = [];
        for (const e of await page.$$('.card')) {
          if (await e.evaluate((x) => !!x.offsetParent && x.tagName !== 'NAV')) vis.push(e);
        }
        /* 🏷️ ذيلُ الصورة: من أين هي — فالصورةُ تُحفَظ في الهاتفِ بعيدًا عن صفحتِها */
        await vis[c.i].evaluate((e, foot) => {
          const old = e.querySelector('.shot-foot'); if (old) old.remove();
          const d = document.createElement('div');
          d.className = 'shot-foot';
          d.style.cssText = 'margin-top:.8rem;padding-top:.45rem;border-top:1px dashed rgba(120,90,20,.35);' +
            'font-size:.78rem;font-weight:800;opacity:.75;text-align:center';
          d.textContent = foot;
          e.appendChild(d);
        }, '📑 دار الضاد · الصف ' + AR(pg.g) + ' · ' + pg.label.replace(/^\S+\s/, '').replace(/\s*\(.*\)$/, ''));
        const box = await vis[c.i].boundingBox();
        await vis[c.i].screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: QUALITY });
        rec.w = Math.round(box.width); rec.h = Math.round(box.height);
      }
      keep[name] = 1;
      list.push(rec);
    }
    console.log('  ▸ ' + pg.file + ' — ' + cards.length + ' بطاقة');
  }
  await browser.close();
  srv.close();
  if (listOnly) { list.forEach((r) => console.log(r.f + '  ' + r.t)); return; }
  /* 🧹 ما لم يَعُدْ في الصفحاتِ يُطرَح — فلا تبقى صورةٌ يتيمة */
  fs.readdirSync(OUT_DIR).filter((f) => /\.jpg$/.test(f) && !keep[f]).forEach((f) => fs.unlinkSync(path.join(OUT_DIR, f)));
  const body = '/* ⚙️ مولَّدٌ — `node tools/summary-shots.js`. ⛔ لا يُحرَّر بيد.\n' +
    '   🖼️ بطاقاتُ صفحاتِ الملخّصِ صورًا (أمرُ المالك ٢٠٢٦-١٠-٠٤) — تُعرَض في «📑 ملخّصات شاملة»\n' +
    '   وتُنزَّل. والصورةُ: dir + f. */\n' +
    '(function (w) {\n  w.FRSAN_SUMMARY_SHOTS = {\n    dir: "alsad/summaries/img/",\n    list: [\n' +
    list.map((r) => '      ' + JSON.stringify(r)).join(',\n') + '\n    ]\n  };\n}(window));\n';
  fs.writeFileSync(MANIFEST, body, 'utf8');
  const kb = list.reduce((s, r) => s + fs.statSync(path.join(OUT_DIR, r.f)).size, 0) / 1024;
  console.log('✅ ' + list.length + ' صورة · ' + Math.round(kb) + ' ك.ب ← ' + path.relative(ROOT, MANIFEST));
}
main().catch((e) => { console.error(e); process.exit(1); });
