#!/usr/bin/env node
/* ============================================================
   📖 صفحاتُ الكتابِ المقرَّرِ صورًا — لتُفتَح داخلَ العرضِ نفسِه
   ============================================================
   `node tools/book-pages.js list`    — يجرد ما يحتاجه العرضُ من صفحات
   `node tools/book-pages.js build`   — يُنزِّل الكتبَ ويُخرِج صورَها ثمّ يمحو الملفّات

   أمرُ المالك ٢٠٢٦-٠٩-١٥: «ابنِه، ومع بقاءِ رابطِ الكتابِ بصفحةِ الوزارةِ
   بالهامش» — جوابًا على سؤالِه: «هل يمكن فتحُ صفحةِ الكتابِ داخلَ العرضِ
   دون تحميلٍ ودون نافذةٍ جديدة؟».

   ⛔ **والتضمينُ المباشرُ ممنوعٌ من الوزارةِ نفسِها** — قِيسَ بطلبٍ حيٍّ
   (٢٠٢٦-٠٩-١٥): `frame-ancestors 'self' https://teams.microsoft.com/`،
   و`access-control-allow-origin: null` يمنع حتى قراءةَ بايتاتِه بالشيفرة،
   وكتابُ الثاني عشرَ وحدَه ١١٠ م.ب. ✅ **فالطريقُ صورةُ الصفحةِ عندنا**.

   ⚖️ **والجردُ من المنصّةِ نفسِها لا من منطقٍ مُعاد**: تُفتَح الصفحةُ في
   كروميوم ويُنادى `FrsanMu3allim.bookPagesNeeded()` — وهو المنطقُ الذي
   تبني به `bookLinkHtml` وصلتَها. فلو تبدّلت المطابقةُ تبدّلَ الجردُ معها،
   ولا تفترق صورةٌ عن وصلةٍ أبدًا.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'alsad/books/pages');
const MANIFEST = path.join(ROOT, 'alsad/data/school-book-pages.js');
const LIST = path.join(ROOT, 'knowledge/book-pages-needed.json');
const LIB = 'https://elibrary.moe.edu.kw/api/File/preview/book/';
const DPI = 110;                      /* قِيسَ: ١٧٠ ك.ب للصفحةِ — يُقرأ على شاشةِ الفصلِ ولا يُثقِل */
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

/* 📄 الورقةُ من الصفحةِ — بحاسبةِ سجلِّ الهويّاتِ نفسِها، لا بمنطقٍ مُعاد */
const REG = (function () {
  const w = { window: null };
  global.window = w;
  // eslint-disable-next-line no-eval
  eval(fs.readFileSync(path.join(ROOT, 'alsad/data/school-registry.js'), 'utf8'));
  return w.FRSAN_SCHOOL_REGISTRY;
})();
const pdfSheet = (shift, page) => REG.pdfPageOf({ pdfShift: shift }, page);

function chromePath() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  const c = [];
  try {
    fs.readdirSync(base).filter((d) => /^chromium-/.test(d))
      .forEach((d) => c.push(path.join(base, d, 'chrome-linux', 'chrome')));
  } catch (e) { /* لا مجلَّد */ }
  ['chromium', 'chromium-browser', 'google-chrome'].forEach((b) => {
    const r = spawnSync('which', [b], { encoding: 'utf8' });
    if (r.status === 0) c.push(r.stdout.trim());
  });
  return c.filter((p) => p && fs.existsSync(p))[0] || '';
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

/* ١) الجردُ من المتصفّح */
async function list() {
  const chrome = chromePath();
  if (!chrome) { console.log('⚠️  لا كروميوم في هذه البيئة — لا جردَ.'); return null; }
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    if (p === 'alsad/data/alsad-endpoint.js') {
      res.writeHead(200, { 'Content-Type': MIME['.js'] }); res.end('window.FRSAN_MADRASA_ENDPOINT = "";'); return;
    }
    const f = path.join(ROOT, p || 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((k) => srv.listen(0, '127.0.0.1', k));
  const SITE = 'http://127.0.0.1:' + srv.address().port;
  const PAGE = '__book-pages.html';
  const src = fs.readFileSync(path.join(ROOT, 'alsad-qal3a.html'), 'utf8');
  const driver = `(function(){var O=document.getElementById('__out');
    setTimeout(function(){
      try{ O.textContent = JSON.stringify(window.FrsanMu3allim.bookPagesNeeded()); }
      catch(e){ O.textContent = 'THROW ' + (e && e.message); }
    }, 3500);}());`;
  const i = src.indexOf('</head>');
  fs.writeFileSync(path.join(ROOT, PAGE),
    src.slice(0, i) + '<script>try{localStorage.clear()}catch(e){}</script>\n' + src.slice(i) +
    '\n<pre id="__out">RUNNING</pre>\n<script>\n' + driver + '\n</script>\n', 'utf8');
  const prof = path.join(ROOT, '.audit-tmp', 'book-pages');
  fs.mkdirSync(prof, { recursive: true });
  const dom = await new Promise((done) => {
    const ch = spawn(chrome, ['--headless', '--disable-gpu', '--no-sandbox',
      '--user-data-dir=' + prof, '--virtual-time-budget=25000', '--dump-dom', SITE + '/' + PAGE]);
    let d = '';
    const t = setTimeout(() => { try { ch.kill('SIGKILL'); } catch (e) {} }, 90000);
    ch.stdout.on('data', (x) => { d += x; });
    ch.stderr.on('data', () => {});
    ch.on('close', () => { clearTimeout(t); done(d); });
  });
  try { fs.unlinkSync(path.join(ROOT, PAGE)); } catch (e) {}
  srv.close();
  const m = /id="__out"[^>]*>([\s\S]*?)<\/pre>/.exec(dom);
  const raw = m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim() : '';
  if (!raw || raw[0] !== '[') { console.log('⛔ تعذّر الجرد: ' + raw.slice(0, 200)); return null; }
  const all = JSON.parse(raw);
  /* موضعٌ واحدٌ لا يتكرّر: الكتابُ وصفحتُه */
  const seen = {}, need = [];
  all.forEach((x) => {
    if (!x.moeId || !x.page) return;
    const k = x.moeId + '|' + x.page;
    if (seen[k]) return;
    seen[k] = 1;
    need.push({ src: x.src, moeId: x.moeId, off: x.off || 0, shift: x.shift || [[1, x.off || 0]], page: x.page });
  });
  fs.mkdirSync(path.dirname(LIST), { recursive: true });
  fs.writeFileSync(LIST, JSON.stringify({ at: new Date().toISOString(), drusIn: all.length, need }, null, 1), 'utf8');
  console.log('📖 دروسٌ لها موضعٌ في الكتاب: ' + AR(all.length) +
              ' · صفحاتٌ مختلفة: ' + AR(need.length) +
              ' · كتبٌ: ' + AR(Object.keys(need.reduce((a, x) => (a[x.moeId] = 1, a), {})).length));
  return need;
}

/* ٢) البناء: كتابٌ كتابٌ — يُنزَّل، تُخرَج صفحاتُه، ثمّ يُمحى */
async function build() {
  let need = null;
  if (fs.existsSync(LIST) && process.argv.indexOf('--fresh') < 0) {
    need = JSON.parse(fs.readFileSync(LIST, 'utf8')).need;
    console.log('▶ جردٌ محفوظٌ: ' + AR(need.length) + ' صفحة (`--fresh` لإعادةِ الجرد)');
  } else need = await list();
  if (!need || !need.length) { console.log('⛔ لا جردَ فلا بناء.'); return 1; }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  /* 📄 **ونصُّ الدرسِ قد يمتدُّ على أكثرَ من صفحة** (تنبيهُ المالك
     ٢٠٢٦-٠٩-١٥: «وأذكّرك بعضُ الدروسِ نصُّه على أكثرَ من صفحة») — فتُخرَج
     مع صفحةِ الدرسِ **تاليتاها**، ويُقلِّبُها المعلّمُ في العرضِ بسهمَين.
     ⚖️ وثلاثٌ لا أكثر: تكفي أطولَ النصوصِ ولا تُثقِلُ المستودَع. */
  const AHEAD = 2;
  const byBook = {};
  need.forEach((x) => {
    const b = (byBook[x.moeId] = byBook[x.moeId] || { src: x.src, shift: x.shift || [[1, x.off || 0]], pages: [] });
    for (let k = 0; k <= AHEAD; k++) if (b.pages.indexOf(x.page + k) < 0) b.pages.push(x.page + k);
  });

  const tmp = path.join(ROOT, '.audit-tmp', 'books');
  fs.mkdirSync(tmp, { recursive: true });
  let made = 0, had = 0, failed = [];
  for (const moeId of Object.keys(byBook)) {
    const b = byBook[moeId];
    const want = b.pages.filter((p) => !fs.existsSync(path.join(OUT_DIR, b.src + '-' + p + '.jpg')));
    had += b.pages.length - want.length;
    if (!want.length) { console.log('  ✔ ' + b.src + ' — صفحاتُه كلُّها مُخرَجةٌ سلفًا'); continue; }
    const pdf = path.join(tmp, moeId + '.pdf');
    if (!fs.existsSync(pdf)) {
      console.log('  ⬇️ ' + b.src + ' — يُنزَّل (' + AR(want.length) + ' صفحةً مطلوبة)…');
      try {
        const res = await fetch(LIB + moeId);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        fs.writeFileSync(pdf, Buffer.from(await res.arrayBuffer()));
      } catch (e) {
        console.log('  ⛔ تعذّر تنزيلُ ' + b.src + ': ' + e.message);
        failed.push(b.src); continue;
      }
    }
    /* 📄 **والورقةُ تُحسَب ههنا بحاسبةِ السجلِّ نفسِها** لا برقمٍ مفردٍ
       (شكوى المالك ٢٠٢٦-٠٩-١٥): كتبُ «القسم الأول» جزآن في ملفٍّ واحدٍ
       فيقفزُ الفرقُ في وسطِها — فتُمرَّر **الأوراقُ محسوبةً** لا الصفحات. */
    const sheets = want.map((p) => [p, pdfSheet(b.shift, p)]);
    const py = 'import pymupdf,sys,json,os\n' +
      'd=pymupdf.open(sys.argv[1]);out=sys.argv[2];src=sys.argv[3]\n' +
      'ok=[]\n' +
      'for p,sheet in json.loads(sys.argv[4]):\n' +
      '    i=sheet-1\n' +
      '    if i<0 or i>=d.page_count: continue\n' +
      '    b=d[i].get_pixmap(dpi=' + DPI + ').tobytes("jpg", jpg_quality=72)\n' +
      '    open(os.path.join(out,"%s-%d.jpg"%(src,p)),"wb").write(b); ok.append(p)\n' +
      'print(json.dumps(ok))\n';
    let done = [];
    try {
      const r = execFileSync('python3', ['-c', py, pdf, OUT_DIR, b.src, JSON.stringify(sheets)],
        { encoding: 'utf8', maxBuffer: 1 << 24 });
      done = JSON.parse(r.trim().split('\n').pop());
    } catch (e) { console.log('  ⛔ تعذّر إخراجُ صفحاتِ ' + b.src + ': ' + String(e.message).slice(0, 160)); failed.push(b.src); }
    made += done.length;
    console.log('  📄 ' + b.src + ' — أُخرِجت ' + AR(done.length) + ' من ' + AR(want.length));
    /* ⚡ والملفُّ يُمحى فورًا — ١١٠ م.ب لا تبقى في القرصِ ولا في المستودَع */
    try { fs.unlinkSync(pdf); } catch (e) {}
  }

  /* ٣) السجلّ: أيُّ صفحةٍ لها صورةٌ — يقرؤه العرضُ فيعرف ما يفتح */
  const files = fs.readdirSync(OUT_DIR).filter((f) => /\.jpg$/.test(f)).sort();
  const map = {};
  files.forEach((f) => { const m = /^(.+)-(\d+)\.jpg$/.exec(f); if (m) (map[m[1]] = map[m[1]] || []).push(+m[2]); });
  Object.keys(map).forEach((k) => map[k].sort((a, b2) => a - b2));
  const bytes = files.reduce((a, f) => a + fs.statSync(path.join(OUT_DIR, f)).size, 0);
  fs.writeFileSync(MANIFEST,
    '/* ⚙️ مولَّدٌ — `node tools/book-pages.js build`. ⛔ لا يُحرَّر بيد.\n' +
    '   📖 صفحاتُ الكتابِ المقرَّرِ صورًا، تُفتَح داخلَ العرضِ نفسِه\n' +
    '   (أمرُ المالك ٢٠٢٦-٠٩-١٥). والمسارُ: alsad/books/pages/<كتاب>-<صفحة>.jpg */\n' +
    '(function (w) {\n' +
    '  w.FRSAN_BOOK_PAGES = {\n' +
    '    dir: "alsad/books/pages/",\n' +
    '    has: function (src, page) { var a = this.map[src]; return !!(a && a.indexOf(+page) >= 0); },\n' +
    '    file: function (src, page) { return this.has(src, page) ? this.dir + src + "-" + page + ".jpg" : ""; },\n' +
    '    map: ' + JSON.stringify(map) + '\n' +
    '  };\n' +
    '}(window));\n', 'utf8');
  console.log('\n' + (failed.length ? '⚠️' : '✅') + ' صفحاتٌ في المستودَع: ' + AR(files.length) +
              ' (' + AR(Math.round(bytes / 1024 / 1024)) + ' م.ب) · جديدةٌ ' + AR(made) + ' · كانت ' + AR(had) +
              (failed.length ? ' · تعذّر: ' + failed.join(' · ') : ''));
  console.log('📄 السجلّ: alsad/data/school-book-pages.js');
  return failed.length ? 1 : 0;
}

/* ٤) 🔎 **التثبّت: أرقامُ الصفحاتِ تُقرأ من أقدامِ الصورِ نفسِها**
   ============================================================
   العلّةُ (قِيسَت ٢٠٢٦-٠٩-١٥): فرقُ الترقيمِ **يقفز** في وسطِ كتبِ
   «القسم الأول»، فكانت عشرون صورةً لصفحاتٍ غيرِ صفحاتِها — ولا يظهر
   ذلك في أيِّ حارسٍ لأنّ الصورةَ **موجودةٌ وسليمةٌ**، وإنّما هي صفحةٌ
   أخرى. ⚖️ **فلا يكفي أن تُوجَد الصورة، بل يُقرأ رقمُها**.

   `node tools/book-pages.js audit` — يجمع **أقدامَ** الصورِ كلِّها في
   لوحاتٍ موسومةٍ باسمِ كلِّ صورة، فيُرى في لمحةٍ أنّ `bXXXX-N.jpg` يحمل
   في قدمِه الرقمَ `N`. وما خالفَ فالفرقُ في `pdfShift` يحتاج حدًّا
   جديدًا (في `school-registry.js`) ثمّ إعادةَ بناءِ تلك الصفحات. */
function audit() {
  const OUT = path.join(ROOT, '.audit-tmp', 'book-feet');
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(OUT_DIR).filter((f) => /\.jpg$/.test(f))
    .sort((a, b) => {
      const pa = a.replace('.jpg', '').split('-'), pb = b.replace('.jpg', '').split('-');
      return pa[0] === pb[0] ? (+pa[1] - +pb[1]) : pa[0].localeCompare(pb[0]);
    });
  if (!files.length) { console.log('⛔ لا صورَ لتُفحَص.'); return 1; }
  const py = 'import pymupdf,sys,json,os\n' +
    'items=json.loads(sys.argv[1]); outp=sys.argv[2]\n' +
    'tiles=[]\n' +
    'for lab,f in items:\n' +
    '    pg=pymupdf.open(f)[0]; r=pg.rect\n' +
    '    clip=pymupdf.Rect(0,r.height*.94,r.width,r.height)\n' +
    '    tiles.append((lab,pg.get_pixmap(dpi=130,clip=clip)))\n' +
    'PAD=130\n' +
    'w=max(t[1].width for t in tiles)+PAD; h=sum(t[1].height for t in tiles)\n' +
    'out=pymupdf.Pixmap(pymupdf.csRGB,pymupdf.IRect(0,0,w,h),False); out.clear_with(255)\n' +
    'y=0; marks=[]\n' +
    'for lab,p in tiles:\n' +
    '    p.set_origin(PAD,y); out.copy(p,p.irect); marks.append((lab,y,p.height)); y+=p.height\n' +
    'out.save(outp)\n' +
    'doc=pymupdf.open(); page=doc.new_page(width=w,height=h)\n' +
    'page.insert_image(pymupdf.Rect(0,0,w,h), filename=outp)\n' +
    'for lab,yy,hh in marks:\n' +
    '    page.draw_line((0,yy),(w,yy), color=(.85,.85,.85), width=.6)\n' +
    '    page.insert_text((6,yy+hh/2+4), lab, fontsize=14, color=(1,0,0))\n' +
    'page.get_pixmap(dpi=96).save(outp)\n';
  const PER = 10;
  let sheets = 0;
  for (let i = 0; i < files.length; i += PER) {
    const items = files.slice(i, i + PER)
      .map((f) => [f.replace('.jpg', ''), path.join(OUT_DIR, f)]);
    const outp = path.join(OUT, 'feet-' + String(sheets).padStart(2, '0') + '.png');
    try { execFileSync('python3', ['-c', py, JSON.stringify(items), outp], { encoding: 'utf8' }); sheets++; }
    catch (e) { console.log('  ⛔ ' + String(e.message).slice(0, 160)); return 1; }
  }
  console.log('🔎 أقدامُ ' + AR(files.length) + ' صورةٍ في ' + AR(sheets) + ' لوحةً: ' +
              path.relative(ROOT, OUT));
  console.log('   اقرأْ كلَّ لوحةٍ: الوسمُ الأحمرُ اسمُ الصورة، وما في قدمِها رقمُها المطبوع — ويجب أن يتطابقا.');
  return 0;
}

(async function () {
  const cmd = process.argv[2] || 'list';
  if (cmd === 'list') { await list(); process.exit(0); }
  if (cmd === 'build') { process.exit(await build()); }
  if (cmd === 'audit') { process.exit(audit()); }
  console.log('الأوامر: list · build [--fresh] · audit');
  process.exit(1);
}());
