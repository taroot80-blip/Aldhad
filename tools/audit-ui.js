#!/usr/bin/env node
/* ============================================================
   🧪 L3 الدخان · L4 الرحلات — بمتصفّحٍ حقيقيّ
   ============================================================
   يرفع خادمًا ساكنًا، ويحقن سجلَّ دخولٍ في `localStorage` قبل تحميلِ
   الصفحة، ثمّ يُشغِّل سائقًا في جوفها ويقرأ ما كتبه في `<pre id="__out">`.
   ⚖️ **وكروميوم مثبَّتٌ في البيئةِ** (`PLAYWRIGHT_BROWSERS_PATH`) فلا
   يُنزَّل شيء، ⛔ ولا اعتماديّةَ في الجذر (§٣ الثابت ٦).

   `node tools/audit-ui.js [--grade 12] [--layer 3|4] [--json out.json]` */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const TMP = path.join(ROOT, '.audit-tmp');

function chromePath() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  const cands = [];
  try {
    fs.readdirSync(base).filter((d) => /^chromium-/.test(d))
      .forEach((d) => cands.push(path.join(base, d, 'chrome-linux', 'chrome')));
  } catch (e) { /* لا مجلَّد */ }
  ['chromium', 'chromium-browser', 'google-chrome'].forEach((b) => {
    const r = spawnSync('which', [b], { encoding: 'utf8' });
    if (r.status === 0) cands.push(r.stdout.trim());
  });
  return cands.filter((p) => p && fs.existsSync(p))[0] || '';
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  /* 📜 و`.webp` بنوعِه — وإلّا ردَّ `deckTileInline` بلاطةَ البرديِّ («tile type») فصُوِّرت العروضُ بيجًا لا برديًّا
     (زلّةٌ أخفت عن الفاحصِ هويّةَ العروضِ كلَّها ٢٠٢٦-١٠-١١) */
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.xlsx': 'application/octet-stream' };

function serve(port) {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const f = path.join(ROOT, p || 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, () => ok(srv)));
}

/* ============================================================
   🏫 **جهازٌ عامرٌ: فصلٌ وطلّابٌ وجدولُ حصص** (٢٠٢٦-٠٩-١٤)
   ============================================================
   رحلاتٌ لا تُفحَص على جهازٍ خاوٍ: **الإزاحةُ** (⬆️⬇️⏸️) لا تُرسَم بلا
   شعبةٍ وجدولٍ — `hissaSlot` يردُّ فراغًا فلا زرَّ أصلًا — و**الرصدُ**
   لا خاناتِ له بلا طلّاب. فوظيفةٌ فيها `seed: true` تُحقَن بسجلٍّ
   عامرٍ يكتب في `frsan-madrasa-store` قبل الإقلاع.
   ⛔ **ولا يمسُّ سجلَّ أحد**: لوحُ الجهازِ في الفحصِ يُمحى قبل كلِّ
   وظيفةٍ، فما يُكتَب ههنا يموت معها. */
function seedStore(grade) {
  const now = new Date().toISOString();
  const cid = 'C-audit', sid = (n) => 'S-audit-' + n;
  const students = {};
  ['أحمدُ الفحص', 'بدرُ الفحص', 'خالدُ الفحص'].forEach((nm, i) => {
    students[sid(i + 1)] = { id: sid(i + 1), classId: cid, name: nm, n: i + 1, updatedAt: now };
  });
  const Y = (function () {
    const src = fs.readFileSync(path.join(ROOT, 'alsad/data/school-registry.js'), 'utf8');
    return (/YEAR = \{[^}]*id: '([^']+)'/.exec(src) || [])[1] || '';
  }());
  const slots = {};
  ['sun-1', 'mon-2', 'tue-3', 'wed-2', 'thu-1'].forEach((k) => { slots[k] = cid; });
  return {
    v: 99, at: now,
    teacher: {}, nawatij: {}, preps: {}, sessions: {}, assessments: {}, grades: {},
    evidence: {}, remedies: {}, diagnostics: {}, plans: {}, achievements: {}, migrated: {},
    /* ⚑ **والفصلُ يحمل `yearId`** وإلّا رشَّحَتْه `classes(year)` فخرجَ
       فارغًا وبقيَ الجهازُ خاويًا (زلّةٌ وقعت فبانت بالفحص). */
    classes: { [cid]: { id: cid, yearId: Y, label: 'فحص/ع١', grade: +grade || 12, updatedAt: now } },
    students,
    timetable: { ['tt|' + Y]: { id: 'tt|' + Y, slots, updatedAt: now } },
    calendar: {}, notebooks: {},
  };
}

/* صفحةٌ مُحقَنةٌ: سجلُّ الدخولِ والمسارُ ثمّ السائق */
function makePage(opts, driver, file) {
  /* 🗺️ **وليست كلُّ رحلةٍ تبدأ من اللوح** (٢٠٢٦-٠٩-١٩): «رحلةُ
     الملخّصات» صفحتُها `rihla.html` — فيُحقَن السائقُ في الصفحةِ التي
     يقيسها، و`opts.page` تسمّيها، واللوحُ هو الأصلُ عند السكوت. */
  const src = fs.readFileSync(path.join(ROOT, opts.page || 'alsad-qal3a.html'), 'utf8');
  const acc = Object.assign({ id: 't1', name: 'أ. حيدر', role: opts.role || 'teacher', email: 't@x.kw', token: 'AUDIT' },
    opts.kind === 'class' ? { kind: 'class', until: Date.now() + 40 * 60000 } : {});
  const seed = '<script>try{' +
    "localStorage.setItem('frsan-madrasa-role', JSON.stringify(" + JSON.stringify(opts.role || 'teacher') + '));' +
    /* ⚑ **وجهازٌ جديدٌ يعني بلا مسارٍ في الحقنِ نفسِه** — لا محوًا بعد الإقلاع */
    (opts.noPath ? "localStorage.removeItem('frsan-madrasa-path');"
      : "localStorage.setItem('frsan-madrasa-path', JSON.stringify(" + JSON.stringify({
      stageId: 'thanawi', grade: opts.grade || 12, sem: opts.sem || 's1',
      nb: opts.nb || 'adopted', mode: opts.mode || 'teacher-solo' }) + '));') +
    "localStorage.setItem('frsan-account', JSON.stringify(" + JSON.stringify(acc) + '));' +
    "localStorage.setItem('frsan-madrasa-intro-seen','1');" +
    (opts.seed ? "localStorage.setItem('frsan-madrasa-store', JSON.stringify(" +
      JSON.stringify(seedStore(opts.grade)) + '));' : '') +
    '}catch(e){}\nwindow.__ERR=[];' +
    "window.addEventListener('error',function(e){window.__ERR.push('error: '+(e.message||'')+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno);});" +
    "window.addEventListener('unhandledrejection',function(e){window.__ERR.push('reject: '+((e.reason&&e.reason.message)||e.reason));});" +
    '</script>\n';
  const i = src.indexOf('</head>');
  let out = src.slice(0, i) + seed + src.slice(i);
  out += '\n<pre id="__out" style="position:fixed;bottom:0;left:0;z-index:99999;background:#fff;font:11px monospace;max-height:40vh;overflow:auto">RUNNING</pre>\n' +
         '<script>\n' + fs.readFileSync(driver, 'utf8') + '\n</script>\n';
  fs.mkdirSync(TMP, { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), out, 'utf8');
}

/* ⛔ **ولا `spawnSync` ههنا بحال** (فخٌّ وقعَ وأوقفَ الأداةَ دقائقَ):
   الخادمُ الساكنُ في نودَ نفسِه، و`spawnSync` **تُجمِّد حلقةَ الأحداث**
   فلا يُجيب الخادمُ طلبَ كروميوم — فيقف ينتظر ملفًّا لن يصل، وتُستنفَد
   المهلةُ كلُّها. والصوابُ `spawn` غيرُ محجوبة، فتبقى الحلقةُ تخدم.
   ⚠️ **ولا `--no-proxy-server`**: طلبُ خادمِ الحساباتِ يخرج حينئذٍ بلا
   طريقٍ فيعلَق، **والزمنُ الافتراضيُّ يقف ما دام طلبٌ معلَّقًا**. ومع
   الوكيلِ يُخفق سريعًا فتمضي. وسقفُ زمنٍ حقيقيٍّ فوقه احتياطًا. */
function runChrome(chrome, url, profile, budget, size) {
  return new Promise((resolve) => {
    /* ⚠️ **والحركةُ تُطفَأ في القياس** (زلّةُ مقياسٍ قِيسَت ٢٠٢٦-٠٩-٢٠):
       `--virtual-time-budget` يُجمِّد ساعةَ حركاتِ CSS، فتبقى الحركةُ عند
       إطارِها الأوّل — و`@keyframes in{from{transform:translateY(14px)}}`
       يُزيح الجوابَ أربعةَ عشرَ بكسلًا **فيشهدُ المقياسُ بأنّه مقصوصٌ وهو
       سليم**. ✅ فيُطلَب «تقليلُ الحركة»، وللعرضِ قاعدةٌ تُسقِطها عندَها
       (`prefers-reduced-motion`) — فيُقاس المستقرُّ لا العابر.
       📌 **والدرسُ**: **مقياسٌ يقيس حركةً مجمَّدةً يتّهم شيفرةً سليمة.** */
    const args = ['--headless', '--disable-gpu', '--no-sandbox',
      '--force-prefers-reduced-motion',
      '--user-data-dir=' + profile, '--virtual-time-budget=' + budget];
    if (size) args.push('--window-size=' + size);
    const ch = spawn(chrome, args.concat(['--dump-dom', url]));
    let out = '', killed = false;
    const t = setTimeout(() => { killed = true; try { ch.kill('SIGKILL'); } catch (e) {} },
      Math.max(60000, Math.round(budget / 2)));
    ch.stdout.on('data', (d) => { out += d; });
    ch.stderr.on('data', () => {});
    ch.on('close', () => {
      clearTimeout(t);
      const m = /id="__out"[^>]*>([\s\S]*?)<\/pre>/.exec(out);
      if (!m) return resolve({ ok: false, text: killed ? 'انقضى الزمنُ قبل أن يُتِمَّ السائق' : 'لم تُقرَأْ نتيجةُ السائق' });
      const txt = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      resolve({ ok: /DONE\s*$/.test(txt.trim()), text: txt });
    });
  });
}

module.exports = { ROOT, TMP, chromePath, serve, makePage, runChrome };

if (require.main === module) {
  (async () => {
    const argv = process.argv.slice(2);
    const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
    const chrome = chromePath();
    if (!chrome) { console.error('⛔ لا كروميوم في هذه البيئة — الطبقتان L3 و L4 موقوفتان.'); process.exit(2); }
    const port = +val('--port', 8977);
    const srv = await serve(port);
    const layers = val('--layer', '34');
    const grades = val('--grade', '10,11,12').split(',').map(Number);
    const out = { chrome, layers, runs: [] };
    const jobs = [];
    /* 📐 الأجهزةُ الثلاثةُ التي تُفتَح عليها المنصّةُ فعلًا */
    const DEVICES = [['هاتف', '390,844'], ['لوح', '768,1024'], ['شاشةُ الفصل', '1920,1080']];
    if (layers.indexOf('3') >= 0) {
      grades.forEach((g) => jobs.push({ name: 'L3/دخان/معلّم/ص' + g, driver: 'smoke.js',
        opts: { grade: g, nb: g === 10 ? 'book' : 'adopted' }, budget: 120000 }));
      jobs.push({ name: 'L3/دخان/وضعِ الحصّة', driver: 'smoke-class.js',
        opts: { grade: 12, kind: 'class', mode: 'teacher-class' }, budget: 40000 });
      jobs.push({ name: 'L3/دخان/طالب', driver: 'smoke-student.js',
        opts: { grade: 12, role: 'student', mode: 'student-solo' }, budget: 40000 });
      /* ⚠️ والهاتفُ يُقاس بإطارٍ لا بنافذة — فكروميوم بلا رأسٍ يحبسها عند ٥٠٠ */
      DEVICES.forEach((d) => jobs.push({ name: 'L3/مقاس/' + d[0] + ' (' + d[1] + ')',
        driver: 'smoke-responsive.js', opts: { grade: 12, seed: true }, budget: 90000,
        size: d[1], q: '?w=' + d[1].split(',')[0] }));
    }
    if (layers.indexOf('4') >= 0) {
      /* ١) معلّمٌ جديد  ٢) تحضير  ٣) العرضُ وموضعُ الوقوف  ٤) تقديمٌ وترحيل
         ٥) اختبارٌ ورصدٌ وإتقان  ٦) وضعُ الحصّة (في L3)  ٧) مزامنة  ٨) طالبٌ (في L3) */
      jobs.push({ name: 'L4/رحلة ١/معلّمٌ جديد', driver: 'journey-new.js',
        opts: { grade: 12, noPath: true }, budget: 60000 });
      jobs.push({ name: 'L4/رحلة ٢/تحضيرُ حصّة', driver: 'journey-prep.js',
        opts: { grade: 12, seed: true }, budget: 90000 });
      grades.forEach((g) => jobs.push({ name: 'L4/رحلة ٣/العرضِ لكلِّ درس/ص' + g, driver: 'journey-decks.js',
        opts: { grade: g, nb: g === 10 ? 'book' : 'adopted' }, budget: 300000 }));
      jobs.push({ name: 'L4/رحلة ٣-ب/موضعُ الوقوف', driver: 'journey-deckpos.js',
        opts: { grade: 12, seed: true }, budget: 60000 });
      /* 📐 **والعرضُ يتكيّف ولا يُقَصّ** (شكوى المالك ٢٠٢٦-٠٩-١٥): يُبنى
         ويُفتَح في إطارٍ بمقاسِ هاتفٍ فتُقاس حدودُ متنِه بحدودِ وعائه. */
      jobs.push({ name: 'L4/رحلة ٣-ج/تكيُّفُ العرض', driver: 'journey-deckfit.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      jobs.push({ name: 'L4/رحلة ٤/تقديمٌ وترحيل', driver: 'journey-shift.js',
        opts: { grade: 12, seed: true }, budget: 90000 });
      jobs.push({ name: 'L4/رحلة ٥/الاختبار', driver: 'journey-exam.js', opts: { grade: 12 }, budget: 90000 });
      jobs.push({ name: 'L4/رحلة ٥-ب/الرصدُ والإتقان', driver: 'journey-grades.js',
        opts: { grade: 12, seed: true }, budget: 90000 });
      jobs.push({ name: 'L4/رحلة ٧/المزامنة', driver: 'journey-sync.js', opts: { grade: 12 }, budget: 60000 });
      jobs.push({ name: 'L4/رحلة ٨/الإعدادات', driver: 'journey-settings.js', opts: { grade: 12 }, budget: 60000 });
      /* 🗺️ **ورحلةُ الملخّصات — اللعبةُ الثانية** (أمرُ المالك ٢٠٢٦-٠٩-١٩):
         تُمشى في صفحتِها لا في اللوح: أوراقٌ ستٌّ ← ورقةٌ ← فضُّ ختمٍ ←
         شرحٌ بمعجمِه وسرِّه ← نجمةُ اختيارٍ ونجمةُ كتابةٍ ← استئنافٌ بعد
         إعادةِ الرسم ← سؤالُ الحسمِ ← الحصيلةُ ورادارُها.
         وزرُّها في اللوحِ يقيسه `journey-parts.js`. */
      jobs.push({ name: 'L4/رحلة ١٨/رحلةُ الملخّصات', driver: 'journey-rihla.js',
        opts: { grade: 10, page: 'rihla.html' }, budget: 120000 });
      /* 🧩 **رحلةُ الأجزاء** (شكوى المالك ٢٠٢٦-٠٩-١٥): تفتح كلَّ أداةٍ
         وتعدُّ ما أمر به المالكُ أن يكون فيها **من مخرَجِها** — فحارسُ
         الوجودِ يشهد أنّ الدالّةَ في الشيفرة لا أنّ المعلّمَ يراها. */
      jobs.push({ name: 'L4/رحلة ٩/أجزاءُ الواجهات', driver: 'journey-parts.js',
        opts: { grade: 12, seed: true }, budget: 150000 });
      /* 💾 **وما كتبَه المعلّمُ بيدِه لا يمحوه زرٌّ آخر** (شكوى المالك
         ٢٠٢٦-٠٩-١٥): تُكتَب خليّةُ جدولٍ ثمّ يُضغَط بابٌ آخرُ من السجلِّ
         نفسِه، ثمّ يُقرأ `localStorage` — فالقياسُ من المخزنِ لا من الشاشة. */
      jobs.push({ name: 'L4/رحلة ١٠/ما كُتِبَ بيدٍ يبقى', driver: 'journey-tblkeep.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      /* 👁 **ومقياسُ الازدحامِ البصريّ** (نقدٌ سمعَه المالكُ ٢٠٢٦-٠٩-١٦):
         يُعَدُّ ما في كلِّ شاشةٍ من أزرارٍ وعناصرَ ظاهرة — سقفٌ ينزل ولا
         يصعد، فمن زادَ زرًّا في صفِّ درسٍ ضربَه في تسعةٍ وستّين. */
      jobs.push({ name: 'L4/رحلة ١١/الازدحامُ البصريّ', driver: 'journey-density.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      /* 🔴✍️ **الليزرُ والسبّورةُ** (أمرُ المالك ٢٠٢٦-٠٩-١٦): يُبنى العرضُ
         في إطارٍ ثمّ **تُقرأ بكسلاتُ اللوحَين** — فالزرُّ في الشيفرةِ لا
         يشهد أنّ القلمَ يخطُّ ولا أنّ الليزرَ يخبو. */
      jobs.push({ name: 'L4/رحلة ١٢/الليزرُ والسبّورة', driver: 'journey-deckdraw.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      /* 👁 **وتباينُ كلِّ نصٍّ بأرضِه** (شكوى المالك ٢٠٢٦-٠٩-١٧: «ما يبين
         الكلامُ في بعضِ أماكنِ المنصّة»): يُقاس كلُّ نصٍّ ظاهرٍ بأوّلِ أرضٍ
         مصمتةٍ فوقَه — فيمسك الداكنَ على الداكنِ والفاتحَ على الفاتح. */
      jobs.push({ name: 'L4/رحلة ١٣/تباينُ النصِّ بأرضِه', driver: 'journey-contrast.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      jobs.push({ name: 'L4/رحلة ١٣-ب/تباينُ النصِّ — طالب', driver: 'journey-contrast.js',
        opts: { grade: 12, seed: true, role: 'student', mode: 'solo' }, budget: 120000 });
      /* 📜 **ومتنٌ على الخشبِ بلا ورقة** (شكوى المالك ٢٠٢٦-٠٩-١٧ بعد v810:
         «أجد بعضَ محتوياتِ المنصّةِ غيرَ واضحةٍ لأنّها على الخلفيّةِ مباشرةً
         دون صندوقِ ورقِ البردي»): رحلةُ ١٣ تقيس الحبرَ بأرضِه، وهذه تقيس
         الأرضَ نفسَها — أوَرقٌ فاتحٌ تحتَ المتنِ أم خشبٌ عارٍ؟ */
      jobs.push({ name: 'L4/رحلة ١٤/متنٌ بلا ورقة', driver: 'journey-bare.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      jobs.push({ name: 'L4/رحلة ١٤-ب/متنٌ بلا ورقة — طالب', driver: 'journey-bare.js',
        opts: { grade: 12, seed: true, role: 'student', mode: 'solo' }, budget: 120000 });
      /* 🔗 **وما صُحِّحَ في العرضِ يُقرأ في الدفتر** (شكوى المالك ٢٠٢٦-٠٩-١٨):
         كلُّ قطعةٍ كانت صحيحةً وحدَها والعطبُ في الوصل — فلا يمسكُه إلّا
         قياسٌ يمشي الطريقَ كلَّه: يُكتَب في العرضِ ثمّ يُقرأ في الدفتر. */
      jobs.push({ name: 'L4/رحلة ١٥/تعديلُ العرضِ يبلغ الدفتر', driver: 'journey-deck2daftar.js',
        opts: { grade: 12, seed: true }, budget: 90000 });
      /* ⚔️ **والتحدّي داخلَ دارِه** (شكوى المالك ٢٠٢٦-٠٩-١٨: «كأنّها كيانٌ
         مستقلٌّ في وسطِ منصّةٍ مسبوكة»): من اللوحِ إلى المجالِ إلى الملخّصِ
         إلى اللوحةِ — تُقاس القشرةُ والرجوعُ والمسارُ ومادّةُ الطالب. */
      jobs.push({ name: 'L4/رحلة ١٦/التحدّي داخلَ داره', driver: 'journey-duel.js',
        opts: { grade: 12, role: 'student', mode: 'solo' }, budget: 90000 });
      /* 📖 **وقسمُ القراءة** (أمرُ المالك ٢٠٢٦-٠٩-١٨): مجالٌ يُفتَح، وعقدٌ
         يُكتَب، ولوحةٌ تُبنى من النصوصِ لا من البنك، وخليّةٌ تُكشَف بلا
         خيارات، وحكمٌ يُنقِّط — خمسُ طبقاتٍ لا يمسكُها حارسُ شيفرة. */
      jobs.push({ name: 'L4/رحلة ١٧/قسمُ القراءة', driver: 'journey-qiraa.js',
        opts: { grade: 12, seed: true }, budget: 120000 });
      /* ✏️ **وأماكنُ التعديلِ بعدَ توحيدِها** (أمرُ المالك ٢٠٢٦-٠٩-١٩، بعدَ
         شكواه «عدّلتُ على العرضِ من داخلِه، ثمّ خرجتُ وعدتُ فوجدتُ تعديلاتي
         حُذِفت!!!»): عطبُ البصمةِ دورةُ حياةٍ بين فتحتَين — لا يمسكُه حارسُ
         شيفرة، بل متصفّحٌ يُحرِّرُ ثمّ يُغلِقُ ثمّ يعود. ومعه: الخاناتُ
         الأربعُ في «الكتابِ والدفتر»، ولوحُ المذكّرةِ المصوّرةِ نصفَ الشاشة. */
      jobs.push({ name: 'L4/رحلة ١٩/أماكنُ التعديل', driver: 'journey-editplaces.js',
        opts: { grade: 12, seed: true }, budget: 150000 });
      /* 📐 **ولا شريحةَ تُقَصّ** (شكواه ٢٠٢٦-٠٩-٢٠: «ملاءمةُ الشاشةِ غيرُ
         متقنة وبعضُ الأجوبةِ محتجبة»): صندوقُ التخطيطِ يخالف المرسومَ عند
         التصغيرِ والتكبير — لا يظهر إلّا في تخطيطٍ حقيقيّ، فيُمشى على كلِّ
         تناولٍ وكلِّ شريحةٍ بثلاثةِ مقاسات. */
      /* ⏭️ **كلُّ تناولٍ عرضٌ مستقلّ وفي آخرِه «التناولُ التالي ←»** (أمرُ المالك ٢٠٢٦-١٠-١١ —
         نَسَخَ «التناولُ المقسومُ عرضٌ واحد» ٢٠٢٦-٠٩-٢٧): «النعت ٢» يُفتَح وحدَه، والزرُّ على أخيرتِه
         وحدَها يفتح «النعت ٣» مكانَه — رسالةٌ بين الإطارِ واللوحِ لا يمسكُها حارسُ شيفرة. */
      jobs.push({ name: 'L4/رحلة ٢١/التناولُ التالي', driver: 'journey-grp.js',
        opts: { grade: 12, seed: true }, budget: 150000 });
      /* ⛓️ **سلسلةُ الآثارِ الأربع** (أمرُ المالك ٢٠٢٦-١١-٠١): الزرُّ يمشي بـ`SEQ` لمن جاءها بزرِّها، وبالمذكّرةِ لمن فتح من قائمتِها */
      jobs.push({ name: 'L4/رحلة ٢٢/سلسلة الآثار', driver: 'journey-seq.js',
        opts: { grade: 12, seed: true }, budget: 600000 });
      grades.forEach((g) => jobs.push({ name: 'L4/رحلة ٢٠/ملاءمةُ الشاشة/ص' + g,
        driver: 'journey-deckfit2.js', opts: { grade: g, seed: true }, budget: 600000 }));
    }
    /* 🎯 `--only <نصّ>`: وظيفةٌ بعينِها عند العملِ عليها — لا التشغيلةُ كلُّها */
    const only = val('--only', '');
    if (only) jobs.splice(0, jobs.length, ...jobs.filter((j) => j.name.indexOf(only) >= 0));
    for (const j of jobs) {
      const file = '__audit-' + Math.random().toString(36).slice(2, 8) + '.html';
      makePage(j.opts, path.join(__dirname, 'audit-drivers', j.driver), file);
      const prof = path.join(TMP, 'prof-' + path.basename(j.driver, '.js') + '-' + (j.opts.grade || 0));
      /* ⛔ **ولا يُورَّث لوحُ جهازٍ من تشغيلةٍ سابقة**: `localStorage` يسكن
         لوحَ المستخدِم، فوظيفةٌ تكتب فيه تُفسِد تاليتَها — و«جهازٌ جديد»
         يخرج قديمًا (زلّةٌ وقعت فأعطت ⛔ كاذبًا). فيُمحى قبل كلِّ وظيفة. */
      try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {}
      const r = await runChrome(chrome, 'http://127.0.0.1:' + port + '/' + file + (j.q || ''), prof, j.budget, j.size);
      try { fs.unlinkSync(path.join(ROOT, file)); } catch (e) {}
      out.runs.push({ name: j.name, ok: r.ok, text: r.text.trim() });
      console.log('\n════════ ' + j.name + (r.ok ? '' : '  ⛔ لم يكتمل'));
      console.log(r.text.trim().replace(/^<#P#>\n?/, ''));
    }
    srv.close();
    const jf = val('--json', '');
    if (jf) { fs.mkdirSync(path.dirname(path.resolve(jf)), { recursive: true }); fs.writeFileSync(path.resolve(jf), JSON.stringify(out, null, 1), 'utf8'); }
    process.exit(out.runs.every((r) => r.ok) ? 0 : 1);
  })();
}
