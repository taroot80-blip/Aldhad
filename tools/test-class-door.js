#!/usr/bin/env node
/* ============================================================
   🏫 حارسُ بابِ شاشةِ الفصل — من طرفٍ إلى طرفٍ في متصفّحٍ حقيقيّ
   ============================================================
   `node tools/test-class-door.js`

   ⛔ **وحارسُ الوجودِ لا يكفي** (قاعدةُ ٢٠٢٦-٠٩-١٥ بعد علّةِ
   `bookLinkHtml`): شهادةُ أنّ `classOpen` في الشيفرةِ لا تشهد أنّ
   المعلّمَ يدخل بها. **وسائقُ وضعِ الحصّةِ القائمُ يزوِّر الجلسةَ**
   في `localStorage` ولا يمسُّ البابَ أصلًا — فبقيَ البابُ بلا
   تجربةٍ حتّى شكا المالكُ (٢٠٢٦-٠٩-١٥).

   ✅ **فههنا الرحلةُ كما يعيشها**: وركرُ المنصّةِ يعمل في نودَ بمخزنٍ
   في الذاكرة، والصفحةُ تُفتَح في كروميوم بلا حساب، فتُكتَب فيها ستُّ
   خاناتٍ ويُنقَر الزرُّ — فإن لم تُفتَحْ جلسةُ حصّةٍ فالبابُ مكسور.

   ويعدُّ ثلاثةَ أشياءَ لا واحدًا:
     ١) البابُ في **كلا التبويبَين** (أمرُ المالك: «رمزَ الحصّةِ دائمًا
        حتى لا أضطرَّ لتحديثِ الصفحة»).
     ٢) الرمزُ الصحيحُ يفتح جلسةَ حصّةٍ (`kind: 'class'`).
     ٣) الرمزُ المختلَقُ يُردُّ برسالتِه لا بصمت.

   ⚖️ **وبلا كروميوم يمرّ صامتًا** (خروجٌ بصفرٍ ورسالةٌ) — فبيئةُ
   البناءِ قد تخلو منه، والحارسُ لا يُسقِط L0 لأجلِ أداةٍ غائبة.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };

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

/* مخزنُ KV في الذاكرة — نظيرُ `test-worker.js` */
function fakeKV() {
  const m = new Map();
  return {
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, String(v)); },
    async delete(k) { m.delete(k); },
    async list({ prefix, limit }) {
      const keys = [...m.keys()].filter((k) => k.startsWith(prefix || '')).sort()
        .slice(0, limit || 1000).map((name) => ({ name }));
      return { keys, list_complete: true };
    },
  };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

const PAGE = '__class-door.html';

async function main() {
  const chrome = chromePath();
  if (!chrome) { console.log('⚠️  لا كروميوم في هذه البيئة — حارسُ بابِ الحصّةِ يمرّ صامتًا.'); return 0; }

  /* الوركرُ وحدةُ ES، ونودُ يستوردها ديناميكيًّا من CommonJS */
  const worker = (await import('file://' + path.join(ROOT, 'alsad/worker/worker.js'))).default;
  const env = { FRSAN_MADRASA: fakeKV(), TEACHER_CODE: 'MU3ALLIM-TEST', ADMIN_KEY: 'k', OWNER_EMAIL: 'x@x.kw' };
  const ORIGIN = 'https://alsad.onrender.com';

  async function call(method, p, body, tok) {
    const h = { Origin: ORIGIN };
    if (body) h['Content-Type'] = 'application/json';
    if (tok) h.Authorization = 'Bearer ' + tok;
    const r = await worker.fetch(new Request('https://w.example' + p, {
      method, headers: h, body: body ? JSON.stringify(body) : undefined }), env);
    return { status: r.status, data: await r.json().catch(() => null) };
  }

  /* ١) جسرُ الوركر — والأصلُ يُنتحَل لأنّ `originAllowed` لا تعرف المحلّيّ */
  const bridge = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await worker.fetch(new Request('https://w.example' + req.url, {
      method: req.method,
      headers: Object.assign({}, req.headers, { origin: ORIGIN }),
      body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
    const h = {};
    r.headers.forEach((v, k) => { h[k] = v; });
    h['access-control-allow-origin'] = '*';
    res.writeHead(r.status, h);
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise((k) => bridge.listen(0, '127.0.0.1', k));
  const API = 'http://127.0.0.1:' + bridge.address().port;

  /* ٢) خادمُ الملفّات — وعنوانُ الوركرِ يُبدَّل في الطيرانِ لا في المستودَع */
  const stat = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    if (p === 'alsad/data/alsad-endpoint.js') {
      res.writeHead(200, { 'Content-Type': MIME['.js'] });
      res.end('window.FRSAN_MADRASA_ENDPOINT = ' + JSON.stringify(API) + ';');
      return;
    }
    const f = path.join(ROOT, p || 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((k) => stat.listen(0, '127.0.0.1', k));
  const SITE = 'http://127.0.0.1:' + stat.address().port;

  /* ٣) معلّمٌ ثمّ رمزُ حصّةٍ — كما يفعل على هاتفه */
  let r = await call('POST', '/auth/register', { email: 't@school.kw', password: 'teachpass',
    name: 'أ. حيدر', role: 'teacher', teacherCode: 'MU3ALLIM-TEST' });
  ok(r.status === 200 && r.data.token, 'معلّمٌ سُجِّل للتجربة');
  r = await call('POST', '/auth/class-code', {}, r.data.token);
  ok(r.status === 200 && /^\d{6}$/.test(r.data['رمز'] || ''), 'رمزُ الحصّةِ وُلِّد');
  const CODE = r.data['رمز'] || '000000';

  /* ٤) الصفحةُ بلا حسابٍ في الجهاز ⇒ تُرسَم شاشةُ الدخول */
  const driver = `(function(){
  var O=document.getElementById('__out'),L=[];
  function say(s){L.push(s);O.textContent=L.join('\\n');}
  function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
  function box(){return !!document.querySelector('#acc-cs-in')&&!!document.querySelector('#acc-cs-open');}
  function tab(n){var b=document.querySelectorAll('.acc-tab')[n];if(b)b.click();}
  (async function(){
    try{
      await wait(2500);
      say('بابٌ في «لي حسابٌ»=' + box());
      tab(1); await wait(400);
      say('بابٌ في «حسابٌ جديد»=' + box());
      tab(0); await wait(400);
      say('وعادَ=' + box());
      var i=document.querySelector('#acc-cs-in'),g=document.querySelector('#acc-cs-open');
      i.value='000001'; i.dispatchEvent(new Event('input',{bubbles:true})); g.click();
      await wait(2500);
      say('ردُّ المختلَق=' + ((document.querySelector('#acc-cs-msg')||{}).textContent||''));
      i=document.querySelector('#acc-cs-in'); g=document.querySelector('#acc-cs-open');
      i.value=${JSON.stringify(CODE)}; i.dispatchEvent(new Event('input',{bubbles:true})); g.click();
      await wait(3000);
      var a=null; try{a=JSON.parse(localStorage.getItem('frsan-account')||'null');}catch(e){}
      say('الجلسة=' + (a?a.kind||'full':'لا شيء'));
      say('أخطاء=' + (window.__ERR||[]).length);
      say('DONE');
    }catch(e){say('THROW '+(e&&e.message));say('DONE');}
  })();})();`;

  const src = fs.readFileSync(path.join(ROOT, 'alsad-qal3a.html'), 'utf8');
  const seed = '<script>try{localStorage.clear();localStorage.setItem(\'frsan-madrasa-intro-seen\',\'1\');}catch(e){}\n' +
    'window.__ERR=[];window.addEventListener(\'error\',function(e){window.__ERR.push(e.message);});' +
    'window.addEventListener(\'unhandledrejection\',function(e){window.__ERR.push(String(e.reason));});</script>\n';
  const i = src.indexOf('</head>');
  fs.writeFileSync(path.join(ROOT, PAGE),
    src.slice(0, i) + seed + src.slice(i) +
    '\n<pre id="__out">RUNNING</pre>\n<script>\n' + driver + '\n</script>\n', 'utf8');

  /* ٥) كروميومُ بلا رأسٍ — و`spawn` لا `spawnSync` فالخادمُ في نودَ نفسِه */
  const prof = path.join(ROOT, '.audit-tmp', 'class-door');
  fs.mkdirSync(prof, { recursive: true });
  const text = await new Promise((done) => {
    const ch = spawn(chrome, ['--headless', '--disable-gpu', '--no-sandbox',
      '--user-data-dir=' + prof, '--virtual-time-budget=40000', '--dump-dom', SITE + '/' + PAGE]);
    let dom = '';
    const t = setTimeout(() => { try { ch.kill('SIGKILL'); } catch (e) {} }, 90000);
    ch.stdout.on('data', (d) => { dom += d; });
    ch.stderr.on('data', () => {});
    ch.on('close', () => {
      clearTimeout(t);
      const m = /id="__out"[^>]*>([\s\S]*?)<\/pre>/.exec(dom);
      done(m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') : '');
    });
  });
  try { fs.unlinkSync(path.join(ROOT, PAGE)); } catch (e) {}
  bridge.close(); stat.close();

  const line = (re) => (re.exec(text) || [])[1] || '';
  ok(/DONE\s*$/.test(text.trim()), 'السائقُ أتمَّ رحلتَه');
  ok(line(/بابٌ في «لي حسابٌ»=(\S+)/) === 'true', 'بابُ الحصّةِ في تبويبِ «لي حسابٌ»');
  ok(line(/بابٌ في «حسابٌ جديد»=(\S+)/) === 'true',
     '🏫 بابُ الحصّةِ في تبويبِ «حسابٌ جديد» — أمرُ المالك: دائمًا بلا تحديثِ صفحة');
  ok(line(/وعادَ=(\S+)/) === 'true', 'وعادَ بالرجوعِ إلى التبويبِ الأوّل');
  ok(/رمزٌ غيرُ صالح/.test(line(/ردُّ المختلَق=(.*)/)), 'الرمزُ المختلَقُ يُردُّ برسالتِه');
  ok(line(/الجلسة=(\S+)/) === 'class', '✅ الرمزُ الصحيحُ يفتح جلسةَ حصّةٍ من الشاشةِ نفسِها');
  ok(line(/أخطاء=(\S+)/) === '0', 'بلا أخطاءٍ في الصفحة');

  if (fail) console.log('\n--- مخرَجُ السائق ---\n' + text);
  return fail;
}

main().then((n) => {
  console.log((n ? '⛔' : '✅') + ' حارسُ بابِ شاشةِ الفصل: ' + pass + ' نجحت، ' + fail + ' أخفقت.');
  process.exit(n ? 1 : 0);
}).catch((e) => { console.log('⛔ ' + (e && e.stack || e)); process.exit(1); });
