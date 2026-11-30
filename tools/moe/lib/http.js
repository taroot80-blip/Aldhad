/* ============================================================
   طبقةُ الشبكة — مهلةٌ، وإعادةُ محاولةٍ محدودة، واستكمالُ تنزيل
   ============================================================
   • تلتزم `robots.txt` (انظر `robots.js`) ولا تتحايل عليه.
   • فاصلٌ زمنيٌّ بين طلبَين لمضيفٍ واحد (`MOE_RATE_MS`) رفقًا بالموقع.
   • لا تُرسَل الكتبُ ولا محتواها إلى أيِّ جهة — هذه الطبقةُ **تجلب فقط**.
   • لا يُسجَّل متنُ الاستجابة في السجلّ؛ الحالةُ والحجمُ فقط.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { S } = require('./config');
const { sleep } = require('./util');
const robots = require('./robots');
const log = require('./log');

const lastHit = new Map();     // host -> ms
const robotsCache = new Map(); // origin -> { parsed, crawlDelay }

async function pace(host, extraDelayMs = 0) {
  const gap = Math.max(S.rateMs, extraDelayMs);
  const prev = lastHit.get(host) || 0;
  const wait = prev + gap - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());
}

async function loadRobots(url) {
  const origin = new URL(url).origin;
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  let entry = { parsed: null, crawlDelay: null, sitemaps: [], fetched: false };
  try {
    await pace(new URL(url).host);
    const res = await fetch(origin + '/robots.txt', {
      headers: { 'user-agent': S.ua },
      signal: AbortSignal.timeout(S.timeoutMs),
    });
    if (res.ok) {
      const parsed = robots.parse(await res.text());
      entry = { parsed, crawlDelay: null, sitemaps: parsed.sitemaps, fetched: true };
    } else {
      entry.fetched = true; // لا robots.txt ⇐ الأصلُ الإباحة
    }
  } catch (e) {
    log.warn('تعذّر جلب robots.txt (' + origin + '): ' + e.message);
  }
  robotsCache.set(origin, entry);
  return entry;
}

class BlockedByRobots extends Error {
  constructor(url, rule) {
    super('منعه robots.txt: ' + url + (rule ? '  [' + rule + ']' : ''));
    this.name = 'BlockedByRobots';
    this.url = url; this.rule = rule;
  }
}

async function guard(url) {
  const r = await loadRobots(url);
  const v = robots.check(r.parsed, S.ua, url);
  if (!v.allowed) throw new BlockedByRobots(url, v.rule);
  return v.crawlDelay ? v.crawlDelay * 1000 : 0;
}

const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

/* طلبٌ واحدٌ مع مهلةٍ وإعادةِ محاولةٍ بتراجعٍ أُسّيّ (٢، ٤، ٨، ١٦ ثانية) */
async function request(url, opts = {}) {
  const { method = 'GET', headers = {}, body = undefined, retries = S.retries, timeout = S.timeoutMs, respectRobots = true } = opts;
  const extra = respectRobots ? await guard(url) : 0;
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt) {
      const back = Math.pow(2, attempt) * 1000;
      log.warn('إعادةُ المحاولة بعد ' + (back / 1000) + ' ثانية (' + attempt + '/' + retries + ')');
      await sleep(back);
    }
    try {
      await pace(new URL(url).host, extra);
      const res = await fetch(url, {
        method,
        headers: { 'user-agent': S.ua, 'accept-language': 'ar,en;q=0.8', ...headers },
        ...(body === undefined ? {} : { body }),
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout),
      });
      if (RETRYABLE.has(res.status) && attempt < retries) { lastErr = new Error('HTTP ' + res.status); continue; }
      return res;
    } catch (e) {
      lastErr = e;
      if (attempt >= retries) break;
    }
  }
  throw new Error('تعذّر الطلبُ: ' + url + ' — ' + (lastErr ? lastErr.message : 'سببٌ مجهول'));
}

async function getText(url, opts = {}) {
  const res = await request(url, opts);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + url);
  return { text: await res.text(), status: res.status, headers: res.headers, url: res.url };
}

async function getJSON(url, opts = {}) {
  const res = await request(url, { ...opts, headers: { accept: 'application/json', ...(opts.headers || {}) } });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + url);
  return res.json();
}

/* رأسُ الملفّ: الحجمُ والنوعُ ودعمُ الاستكمال — بلا تنزيل */
async function head(url) {
  let res;
  try { res = await request(url, { method: 'HEAD' }); } catch { res = null; }
  if (!res || !res.ok) {
    res = await request(url, { headers: { range: 'bytes=0-0' } });
  }
  return {
    ok: res.ok,
    status: res.status,
    size: +(res.headers.get('content-length') || 0) || null,
    type: res.headers.get('content-type') || '',
    etag: res.headers.get('etag') || null,
    lastModified: res.headers.get('last-modified') || null,
    acceptRanges: (res.headers.get('accept-ranges') || '').includes('bytes'),
    contentRange: res.headers.get('content-range') || null,
    url: res.url,
  };
}

/* تنزيلٌ إلى ملفٍّ مع استكمالِ المنقطع وشريطِ تقدُّم.
   يُكتَب في `<dest>.part` ثمّ يُنقَل — فلا يبقى ملفٌّ ناقصٌ يُظنُّ تامًّا. */
async function download(url, dest, opts = {}) {
  const { label = path.basename(dest), expectedSize = null } = opts;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const part = dest + '.part';
  let have = fs.existsSync(part) ? fs.statSync(part).size : 0;

  const headers = {};
  if (have > 0) headers.range = 'bytes=' + have + '-';
  const res = await request(url, { headers });
  if (!res.ok && res.status !== 206) {
    if (res.status === 416 && have > 0) { fs.rmSync(part, { force: true }); return download(url, dest, opts); }
    throw new Error('HTTP ' + res.status + ' — ' + url);
  }
  // الخادمُ تجاهل Range ⇐ نبدأ من الصفر
  const resuming = res.status === 206;
  if (have > 0 && !resuming) { fs.rmSync(part, { force: true }); have = 0; }

  const total = (+(res.headers.get('content-length') || 0) || 0) + (resuming ? have : 0) || expectedSize || 0;
  const out = fs.createWriteStream(part, { flags: resuming ? 'a' : 'w' });
  let done = have;
  for await (const chunk of res.body) {
    out.write(chunk);
    done += chunk.length;
    log.progress(done, total, label);
  }
  await new Promise((r, j) => out.end(err => err ? j(err) : r()));
  log.progressEnd();
  fs.renameSync(part, dest);
  return { bytes: done, resumedFrom: resuming ? have : 0, contentType: res.headers.get('content-type') || '' };
}

module.exports = { request, getText, getJSON, head, download, loadRobots, guard, BlockedByRobots };
