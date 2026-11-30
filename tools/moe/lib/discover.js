/* ============================================================
   الكشفُ — ندرس الموقعَ قبل أن نكتب له كودًا
   ============================================================
   أمرُ المالك: «لا تفترض وجودَ API قبل اكتشافه». فهذا الطَّورُ:
     ١) robots.txt وsitemap — ونلتزم بهما.
     ٢) الصفحةُ الرئيسة: روابطُها، ونماذجُها (forms)، وقوائمُها
        المنسدلة (المرحلة/الصف/المادة/الفصل)، وملفّاتُ JS التابعة.
     ٣) تمشيطُ ملفّات JS عن عناوينَ مرشَّحةٍ لواجهةٍ داخليّة.
     ٤) **تجريبُ** المرشَّحين طلبًا فعليًّا (GET فقط) وتسجيلُ ما ردَّ.
     ٥) اقتراحُ استراتيجياتٍ في ملفِّ مصدرٍ، ثمّ **تجريبُها**: فما
        أرجع كتابًا بعنوانٍ ورابطٍ صار `verified: true`، وإلّا بقي
        غيرَ محقَّقٍ ويُكتَب تقريرٌ بما وُجد.
   ولا يُجرَّب تجاوزُ دخولٍ ولا CAPTCHA ولا حمايةٍ — إن لزمت، وقفنا
   وأبلغنا (الشرط الرابع).
   ============================================================ */
const fs = require('fs'), path = require('path');
const http = require('./http');
const log = require('./log');
const { P, S } = require('./config');
const { writeText, writeJSON, nowISO, human } = require('./util');
const profileLib = require('./profile');
const { Connector } = require('./connector');

const MAX_JS = 12, MAX_JS_BYTES = 2 * 1024 * 1024, MAX_PROBE = 25;

const RX = {
  script: /<script[^>]+src=["']([^"']+)["']/gi,
  link: /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{0,160}?)<\/a>/gi,
  form: /<form\b[\s\S]*?<\/form>/gi,
  select: /<select\b[^>]*\bname=["']?([\w.$-]+)["']?[^>]*>([\s\S]*?)<\/select>/gi,
  option: /<option[^>]*value=["']([^"']*)["'][^>]*>([\s\S]*?)<\/option>/gi,
  input: /<input\b[^>]*>/gi,
  attr: (n) => new RegExp(n + '=["\']([^"\']*)["\']', 'i'),
  pdf: /https?:\/\/[^"'\s>]+\.pdf[^"'\s>]*|(?:href|src)=["']([^"']+\.pdf[^"']*)["']/gi,
  endpoint: /["'`](\/[A-Za-z0-9_\-./]{2,80}(?:\?[^"'`\s]{0,120})?)["'`]/g,
  apiish: /(api|service|svc|handler|ashx|asmx|odata|graphql|search|books?|elibrary|files?|download|catalog|curricul)/i,
};

function uniq(a) { return [...new Set(a)]; }

async function fetchHTML(url) {
  const { text, url: finalUrl, headers } = await http.getText(url);
  return { html: text, url: finalUrl, server: headers.get('server') || '', type: headers.get('content-type') || '' };
}

function parseFacets(html) {
  const facets = {};
  let m;
  RX.select.lastIndex = 0;
  while ((m = RX.select.exec(html))) {
    const name = m[1];
    const opts = [];
    let o; const re = new RegExp(RX.option.source, 'gi');
    while ((o = re.exec(m[2]))) {
      const label = o[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (o[1] || label) opts.push({ value: o[1], label });
    }
    if (opts.length) facets[name] = opts.slice(0, 60);
  }
  return facets;
}

function parseForms(html) {
  const forms = [];
  let m; RX.form.lastIndex = 0;
  while ((m = RX.form.exec(html))) {
    const chunk = m[0];
    const action = (RX.attr('action').exec(chunk) || [])[1] || '';
    const method = ((RX.attr('method').exec(chunk) || [])[1] || 'GET').toUpperCase();
    const inputs = [];
    let i; const re = new RegExp(RX.input.source, 'gi');
    while ((i = re.exec(chunk))) {
      const name = (RX.attr('name').exec(i[0]) || [])[1];
      const type = (RX.attr('type').exec(i[0]) || [])[1] || 'text';
      if (name) inputs.push({ name, type });
    }
    forms.push({ action, method, inputs, hasViewState: /__VIEWSTATE/.test(chunk) });
  }
  return forms;
}

function sameOrigin(u, base) {
  try { return new URL(u, base).origin === new URL(base).origin; } catch { return false; }
}

async function scanJS(html, base) {
  const srcs = [];
  let m; RX.script.lastIndex = 0;
  while ((m = RX.script.exec(html))) srcs.push(new URL(m[1], base).href);
  const mine = uniq(srcs.filter(u => sameOrigin(u, base))).slice(0, MAX_JS);
  const found = [];
  for (const u of mine) {
    try {
      const res = await http.request(u);
      if (!res.ok) continue;
      const len = +(res.headers.get('content-length') || 0);
      if (len > MAX_JS_BYTES) { log.warn('تُخطّي ملفَّ JS الكبير: ' + u + ' (' + human(len) + ')'); continue; }
      const txt = await res.text();
      let e; const re = new RegExp(RX.endpoint.source, 'g');
      const hits = [];
      while ((e = re.exec(txt))) if (RX.apiish.test(e[1])) hits.push(e[1]);
      found.push({ file: u, candidates: uniq(hits).slice(0, 40) });
    } catch (err) { log.warn('JS: ' + err.message); }
  }
  return { scripts: mine, found };
}

/* أينَ مصفوفةُ الكتبِ في جواب الواجهة؟ يُبحَث عنها حتى عمقِ ثلاثةٍ،
   ولا يُقترَح مسارٌ لم يُرَ فيه عنصرٌ كائنيّ. */
function findArray(body, path = '', depth = 0) {
  if (Array.isArray(body)) {
    const first = body.find(x => x && typeof x === 'object');
    return first ? { path, first } : null;
  }
  if (!body || typeof body !== 'object' || depth >= 3) return null;
  for (const [k, v] of Object.entries(body)) {
    const r = findArray(v, path ? path + '.' + k : k, depth + 1);
    if (r) return r;
  }
  return null;
}

async function probe(urls, base) {
  const results = [];
  for (const u of urls.slice(0, MAX_PROBE)) {
    const abs = new URL(u, base).href;
    try {
      const res = await http.request(abs);
      const type = res.headers.get('content-type') || '';
      let shape = null, sample = null, arrayPath = '';
      if (/json/i.test(type)) {
        const body = await res.json().catch(() => null);
        if (body) {
          shape = Array.isArray(body) ? 'array[' + body.length + ']' : 'object{' + Object.keys(body).slice(0, 12).join(',') + '}';
          const found = findArray(body);
          if (found) { arrayPath = found.path; sample = Object.keys(found.first).slice(0, 20); }
        }
      }
      results.push({ url: abs, status: res.status, type: type.split(';')[0], shape, arrayPath, itemKeys: sample });
    } catch (e) {
      results.push({ url: abs, error: e.message });
    }
  }
  return results;
}

/* كلُّ الروابط بنصوصها — منها يُعرَف بابُ التوصيف من باب الكتب */
function linksOf(html, base) {
  const out = [];
  let m; const re = new RegExp(RX.link.source, 'gi');
  while ((m = re.exec(html))) {
    let href = m[1];
    if (/^(#|javascript:|mailto:|tel:)/i.test(href)) continue;
    try { href = new URL(href, base).href; } catch { continue; }
    const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    out.push({ href, text });
  }
  return out;
}

/* ملفّاتٌ قابلةٌ للتنزيل (لا PDF وحدَه: التوصيفُ قد يكون إكسل أو وورد) */
function fileLinks(html, base) {
  return linksOf(html, base).filter(l => /\.(pdf|xlsx?|docx?|pptx?|zip)(\?|$)/i.test(l.href));
}

function pdfLinks(html, base) {
  const out = [];
  let m; const re = new RegExp(RX.pdf.source, 'gi');
  while ((m = re.exec(html))) {
    const u = m[1] || m[0];
    try { out.push(new URL(u, base).href); } catch { /* رابطٌ معطوب */ }
  }
  return uniq(out);
}

/* قولبةُ العنوان: تُملأ معاملاتُ الاستعلام الفارغةُ بأسمائها القالبيّة
   ({q}, {grade}, {subject}, {semester}, {page}) حسب اسم المعامل نفسِه —
   فما لم يُعرَف اسمُه يُترَك كما هو ولا يُخترَع له معنى. */
function templatize(url) {
  let u;
  try { u = new URL(url); } catch { return url; }
  const map = [
    [/^(q|query|search|keyword|term|text|name)$/i, '{q}'],
    [/^(grade|class|saf|classid|gradeid)$/i, '{grade}'],
    [/^(subject|material|course|subjectid)$/i, '{subject}'],
    [/^(semester|term2|fasl|semesterid)$/i, '{semester}'],
    [/^(stage|level|marhala|stageid)$/i, '{stage}'],
    [/^(page|pageindex|pagenumber|p)$/i, '{page}'],
    [/^(year|academicyear)$/i, '{year}'],
  ];
  let changed = false;
  for (const [k, v] of [...u.searchParams.entries()]) {
    if (v !== '') continue;
    const hit = map.find(([re]) => re.test(k));
    if (hit) { u.searchParams.set(k, hit[1]); changed = true; }
  }
  let out = u.href;
  if (changed) out = out.replace(/%7B/gi, '{').replace(/%7D/gi, '}');
  return out;
}

/* ترجمةُ ما اكتُشف إلى استراتيجيّاتٍ مقترحة — بأدلّةٍ لا بتخمين:
   لا تُقترَح واجهةٌ إلّا إن ردَّت JSON فيه مصفوفةُ عناصر. */
function proposeAccess(base, probes, pdfs, facets) {
  const access = [];
  for (const pr of probes) {
    if (!pr.itemKeys || !/json/i.test(pr.type || '')) continue;
    const keys = pr.itemKeys;
    const pick = (...cands) => keys.find(k => cands.some(c => new RegExp(c, 'i').test(k))) || '';
    const fields = {
      id: pick('^id$', 'bookid', 'guid'),
      title: pick('title', 'name', 'اسم'),
      subject: pick('subject', 'material', 'course', 'مادة'),
      grade: pick('grade', 'class', 'صف'),
      stage: pick('stage', 'level', 'مرحلة'),
      semester: pick('semester', 'term', 'فصل'),
      academic_year: pick('year', 'عام'),
      author: pick('author'),
      publisher: pick('publisher'),
      download_url: pick('file', 'pdf', 'download', 'attachment', 'path'),
      source_url: pick('url', 'link', 'page'),
    };
    for (const k of Object.keys(fields)) if (!fields[k]) delete fields[k];
    if (!fields.title) continue;
    access.push({
      kind: 'json', name: 'api:' + new URL(pr.url).pathname,
      url: templatize(pr.url),
      resultPath: pr.arrayPath || '',
      fields, discovered: true,
    });
  }
  if (pdfs.length) {
    access.push({ kind: 'files', name: 'direct-pdf', pattern: pdfs[0], note: 'رابطٌ مباشرٌ وُجد في الصفحة — للتجريب لا للبحث' });
  }
  return access;
}

async function discover(opts = {}) {
  const id = opts.profile || S.profile;
  let base = opts.base;
  let existing = null;
  try { existing = profileLib.load(id); } catch { /* أوّلُ مرّة */ }
  base = base || (existing && existing.base) || 'https://elibrary.moe.edu.kw/';

  const report = [];
  const R = (s) => { report.push(s); log.plain(s); };

  R('# تقريرُ كشفِ المكتبة الإلكترونيّة');
  R('');
  R('- المصدر: ' + base);
  R('- التاريخ: ' + nowISO());
  R('');

  let html = '', finalUrl = base, server = '';
  if (opts.html) {
    html = fs.readFileSync(opts.html, 'utf8');
    R('- الوضع: **تحليلُ صفحةٍ محفوظةٍ** (' + opts.html + ') بلا شبكة');
  } else {
    const rb = await http.loadRobots(base);
    R('## robots.txt');
    R(rb.fetched ? (rb.parsed ? '```\n' + JSON.stringify(rb.parsed.groups, null, 1) + '\n```' : 'لا ملفَّ robots (الأصلُ الإباحة)') : 'تعذّر جلبُه');
    if (rb.sitemaps && rb.sitemaps.length) R('- sitemaps: ' + rb.sitemaps.join(', '));
    R('');
    const page = await fetchHTML(base);
    html = page.html; finalUrl = page.url; server = page.server;
    fs.mkdirSync(P.cache, { recursive: true });
    writeText(path.join(P.cache, 'home.html'), html);
    R('## الصفحةُ الرئيسة');
    R('- العنوانُ النهائيّ: ' + finalUrl);
    R('- الخادم: ' + (server || '—') + ' · الحجم: ' + human(Buffer.byteLength(html)));
  }

  const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '';
  R('- العنوان: ' + title.trim());
  const forms = parseForms(html);
  const facets = parseFacets(html);
  const pdfs = pdfLinks(html, finalUrl);
  R('');
  R('## النماذجُ (forms): ' + forms.length);
  for (const f of forms) R('- `' + (f.method) + ' ' + (f.action || '(نفسُها)') + '` حقول: ' + f.inputs.map(i => i.name).join(', ') + (f.hasViewState ? ' — ⚠️ ASP.NET __VIEWSTATE' : ''));
  R('');
  R('## القوائمُ المنسدلة (تصنيفاتُ البحث)');
  const fkeys = Object.keys(facets);
  if (!fkeys.length) R('لا قوائمَ في الـHTML الأوّل — قد تُبنى بالجافاسكربت (يُنظَر في الواجهات أدناه).');
  for (const k of fkeys) R('- `' + k + '`: ' + facets[k].slice(0, 12).map(o => o.label || o.value).join(' · ') + (facets[k].length > 12 ? ' …' : ''));
  R('');

  let js = { scripts: [], found: [] }, probes = [];
  if (!opts.html) {
    js = await scanJS(html, finalUrl);
    R('## ملفّاتُ JS المفحوصة: ' + js.scripts.length);
    const cands = uniq(js.found.flatMap(f => f.candidates));
    R('- مرشَّحو الواجهات: ' + (cands.length || 'لا شيء'));
    for (const c of cands.slice(0, 30)) R('  - `' + c + '`');
    probes = await probe(cands, finalUrl);
    R('');
    R('## نتيجةُ تجريبِ المرشَّحين');
    for (const pr of probes) R('- `' + pr.url + '` → ' + (pr.error ? '✗ ' + pr.error : pr.status + ' ' + pr.type + (pr.shape ? ' ' + pr.shape : '') + (pr.itemKeys ? ' حقول: ' + pr.itemKeys.join(',') : '')));
    R('');
  }

  R('## روابطُ PDF ظاهرةٌ في الصفحة: ' + pdfs.length);
  for (const u of pdfs.slice(0, 15)) R('- ' + u);
  R('');

  const access = proposeAccess(finalUrl, probes, pdfs, facets);
  const draft = {
    id, base: finalUrl, verified: false, discoveredAt: nowISO(),
    site: { title: title.trim(), server, forms, facets },
    access: access.length ? access : (existing && existing.access) || [],
    evidence: { probes, pdfSamples: pdfs.slice(0, 10), jsScanned: js.scripts },
  };

  /* تجريبُ الاستراتيجيّات المقترحة: لا يُوسَم «محقَّقًا» إلّا بدليل */
  if (draft.access.length && !opts.html) {
    const c = new Connector(draft);
    const probeQuery = opts.query || { q: 'اللغة العربية' };
    const res = await c.search(probeQuery, { maxPages: 1 }).catch(e => ({ books: [], errors: [e.message] }));
    const good = res.books.filter(b => b.title && (b.download_url || b.source_url));
    draft.verified = good.length > 0;
    draft.selfTest = { query: probeQuery, via: res.via, count: good.length, at: nowISO() };
    R('## الاختبارُ الذاتيُّ للاستراتيجيّات');
    R(draft.verified
      ? '✅ نجحت «' + res.via + '» وأرجعت ' + good.length + ' كتابًا — وُسم الملفُّ `verified: true`.'
      : '⚠️ لم تُرجِعْ أيُّ استراتيجيّةٍ كتابًا. الملفُّ يبقى غيرَ محقَّق، ولا تعمل `search` من الشبكة.');
    if (res.errors) for (const e of res.errors) R('  - ' + e);
  }

  const file = profileLib.save(draft, id);
  writeText(P.report, report.join('\n') + '\n');
  log.ok('ملفُّ المصدر: ' + file);
  log.ok('التقرير: ' + P.report);
  return draft;
}

module.exports = { discover, parseFacets, parseForms, pdfLinks, scanJS, probe, proposeAccess, findArray, templatize, linksOf, fileLinks, fetchHTML, RX };
