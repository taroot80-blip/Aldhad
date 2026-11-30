/* ============================================================
   المصادرُ الرسميّة — فحصُ المرشَّحين وتسجيلُ ما ثبت منها
   ============================================================
   `profiles/sources.json` سجلُّ **مرشَّحين** لا حقائق. وهذا الملفُّ
   يجرّبهم واحدًا واحدًا (GET فقط، بطاعة robots)، ويسجّل لكلٍّ:
   حالتَه، وعنوانَه النهائيّ، وما فيه من نماذجَ وقوائمَ وروابطِ ملفّاتٍ،
   والأعوامَ الدراسيّةَ المذكورةَ فيه، والنطاقاتِ التي أحال إليها.

   قاعدتان لا تُخترَقان:
     ١) **النطاقُ لا يدخل الكودَ لأنّه ذُكر في بحثٍ خارجيّ** — إنّما
        يُفحَص فيُسجَّل بنتيجته، أو يظهر في صفحةٍ رسميّةٍ فيصير
        «مكتشَفًا» (`seenOn`).
     ٢) **رسميٌّ = تحت moe.edu.kw**. وما سواه يُسجَّل مرآةً احتياطيّةً
        لا مصدرًا.
   ============================================================ */
const fs = require('fs'), path = require('path');
const http = require('./http');
const log = require('./log');
const { P } = require('./config');
const { readJSON, writeJSON, nowISO } = require('./util');
const { parseFacets, parseForms, fileLinks, linksOf, scanJS, probe } = require('./discover');
const { normalizeYear } = require('./model');

const REGISTRY = process.env.MOE_SOURCES || path.join(P.profiles, 'sources.json');
const OUT = () => path.join(P.home, 'sources-discovered.json');

const OFFICIAL = /(^|\.)moe\.edu\.kw$/i;
const isOfficial = (u) => { try { return OFFICIAL.test(new URL(u).hostname); } catch { return false; } };

/* دلالاتُ نوع الملفّ من نصِّ رابطه — دلالةٌ تُسجَّل لا حكمٌ يُبنى عليه */
const HINTS = [
  { kind: 'curriculum', re: /(توصيف|المدى\s*والتتابع|مدى\s*وتتابع|معايير|المعايير\s*الوطنية|مصفوف|خطة\s*توزيع|توزيع\s*المنهج|مؤشرات)/ },
  { kind: 'book', re: /(كتاب|الكتب|مقرر|الطالب|النشاط|دليل\s*المعلم)/ },
  { kind: 'decision', re: /(قرار|تعميم|وثيقة|لائحة|دليل)/ },
];
function hintOf(text, href) {
  const s = (text || '') + ' ' + decodeURIComponent(href || '');
  for (const h of HINTS) if (h.re.test(s)) return h.kind;
  return '';
}

/* الأعوامُ الدراسيّةُ المذكورةُ في الصفحة.
   ⚠️ العلّةُ التي وقعنا فيها (٢٠٢٦-٠٩): النمطُ الأوّلُ التقط أرقامَ
   هواتفَ وأرقامًا متجاورةً فأخرج «٢٠٢٤-٢٠٠٨» و«٢٠٢٥-٢٠٠١» أعوامًا
   دراسيّةً. فقُيِّد بقيدَين لا ثالثَ لهما:
     ١) ألّا يكون الرقمُ جزءًا من رقمٍ أطول  ((?<!\d) و (?!\d))
     ٢) **أن يكون الثاني = الأوّل + ١** — فالعامُ الدراسيُّ متعاقبٌ دائمًا.
   وبهما يسقط الضجيجُ كلُّه. */
function yearsIn(text) {
  const out = new Set();
  const latin = String(text).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660));
  const re = /(?<!\d)(20\d{2})\s*[\/\-–—]\s*(20\d{2}|\d{2})(?!\d)/g;
  let m;
  while ((m = re.exec(latin))) {
    const a = +m[1];
    const b = m[2].length === 2 ? Math.floor(a / 100) * 100 + (+m[2]) : +m[2];
    if (b !== a + 1) continue;                       // ليس عامًا دراسيًّا
    out.add(a + '-' + b);
  }
  return [...out];
}

function loadRegistry() {
  const r = readJSON(REGISTRY, null);
  if (!r) throw new Error('لا سجلَّ مصادرَ في ' + REGISTRY);
  return r;
}

async function probeSeed(seed, { deep = true } = {}) {
  const rec = {
    id: seed.id, url: seed.url, kind: seed.kind, origin: seed.origin || '',
    status: null, finalUrl: '', title: '', contentType: '',
    official: isOfficial(seed.url),
    years: [], files: [], facets: {}, forms: [], hosts: [], jsCandidates: [], endpoints: [],
    error: '', blockedByRobots: false, at: nowISO(),
  };
  try {
    const res = await http.request(seed.url);
    rec.status = res.status;
    rec.finalUrl = res.url;
    rec.contentType = (res.headers.get('content-type') || '').split(';')[0];
    if (!res.ok) { rec.error = 'HTTP ' + res.status; return rec; }
    if (!/html|xml|json|text/i.test(rec.contentType)) return rec;   // ملفٌّ لا صفحة
    const html = await res.text();
    rec.title = ((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '').replace(/\s+/g, ' ').trim();
    rec.years = yearsIn(html);
    rec.facets = parseFacets(html);
    rec.forms = parseForms(html);
    rec.files = fileLinks(html, rec.finalUrl).slice(0, 200).map(l => ({
      href: l.href, text: l.text.slice(0, 120), hint: hintOf(l.text, l.href),
      official: isOfficial(l.href), years: yearsIn(l.text + ' ' + decodeURIComponent(l.href)),
    }));
    rec.hosts = [...new Set(linksOf(html, rec.finalUrl).map(l => { try { return new URL(l.href).hostname; } catch { return ''; } }).filter(Boolean))];
    if (deep) {
      const js = await scanJS(html, rec.finalUrl);
      rec.jsCandidates = [...new Set(js.found.flatMap(f => f.candidates))].slice(0, 40);
      rec.endpoints = await probe(rec.jsCandidates, rec.finalUrl);
      for (const f of js.found) {
        const hostRe = /https?:\/\/([a-z0-9.-]+\.moe\.edu\.kw)/gi;
        let m; const txt = f.file;
        while ((m = hostRe.exec(txt))) rec.hosts.push(m[1]);
      }
      rec.hosts = [...new Set(rec.hosts)];
    }
  } catch (e) {
    rec.error = e.message;
    rec.blockedByRobots = e.name === 'BlockedByRobots';
  }
  return rec;
}

/* يفحص كلَّ البذور ويكتب `sources-discovered.json` */
async function probeAll(opts = {}) {
  const reg = loadRegistry();
  const seeds = opts.only ? reg.seeds.filter(s => opts.only.includes(s.id)) : reg.seeds;
  const results = [];
  for (const seed of seeds) {
    log.step('فحصُ المصدر: ' + seed.id + ' — ' + seed.url);
    const rec = await probeSeed(seed, { deep: opts.deep !== false });
    if (rec.error) log.warn(rec.error);
    else log.ok('HTTP ' + rec.status + ' · ملفّات: ' + rec.files.length + ' · أعوام: ' + (rec.years.join(', ') || '—'));
    results.push(rec);
  }

  /* النطاقاتُ التي ظهرت فعلًا في صفحاتٍ رسميّة — لا التي ذُكرت في بحث */
  const seenHosts = new Map();
  for (const r of results) {
    for (const h of r.hosts) {
      if (!seenHosts.has(h)) seenHosts.set(h, { host: h, official: OFFICIAL.test(h), seenOn: [] });
      if (!seenHosts.get(h).seenOn.includes(r.id)) seenHosts.get(h).seenOn.push(r.id);
    }
  }
  const allFiles = results.flatMap(r => r.files.map(f => ({ ...f, seed: r.id })));
  const out = {
    generated: nowISO(),
    registry: REGISTRY,
    reached: results.filter(r => r.status === 200).length,
    seeds: results,
    hosts: [...seenHosts.values()],
    files: {
      curriculum: allFiles.filter(f => f.hint === 'curriculum'),
      books: allFiles.filter(f => f.hint === 'book'),
      decisions: allFiles.filter(f => f.hint === 'decision'),
      other: allFiles.filter(f => !f.hint),
    },
    years: [...new Set(results.flatMap(r => r.years))].sort(),
  };
  writeJSON(OUT(), out);
  if (!out.reached && results.length) {
    log.warn('لم يُبلَغْ أيُّ مصدر. إن كان الإخفاقُ بالنمط نفسِه في الجميع فالأرجحُ أنّه حجبُ شبكةٍ لا عطبُ موقع.');
  }
  log.ok('سجلُّ المكتشَف: ' + OUT());
  return out;
}

function loadDiscovered() { return readJSON(OUT(), null); }

/* ملفّاتٌ موسومةٌ بالعام — الدليلُ على وجود إصدارٍ لا مجرّدِ ذكرِه */
function filesTaggedWith(discovered, want) {
  const groups = (discovered && discovered.files) || {};
  const all = [...(groups.curriculum || []), ...(groups.books || []), ...(groups.decisions || [])];
  return all.filter(f => (f.years || []).includes(want));
}

/* هل بلغنا عامًا بعينه؟ — وثلاثُ حالاتٍ لا حالتان:
     found     ملفُّ منهجٍ أو كتابٍ **موسومٌ** بالعام ⇐ إصدارٌ قائم
     mentioned ذُكر العام في نصِّ صفحةٍ فحسب ⇐ خبرٌ لا إصدار
     not_found لم يُذكَرْ ولم يُوجَدْ
   والتفريقُ ليس تجميلًا: «ذُكر ٢٠٢٦/٢٠٢٧ في صفحة أخبار» شيءٌ،
   و«وُجد توصيفُ ٢٠٢٦/٢٠٢٧» شيءٌ آخر — وخلطُهما يبني المشروعَ على وهم. */
function yearStatus(year, discovered = loadDiscovered()) {
  const want = normalizeYear(year);
  if (!discovered) return { year: want, status: 'not_discovered', reason: 'لم يُشغَّلْ فحصُ المصادر بعد' };
  const seen = discovered.years || [];
  const evidence = filesTaggedWith(discovered, want);
  if (evidence.length) {
    return {
      year: want, status: 'found', seenIn: seen,
      evidence: evidence.slice(0, 20).map(f => ({ href: f.href, text: f.text, hint: f.hint, seed: f.seed })),
      reason: 'وُجد ' + evidence.length + ' ملفًّا موسومًا بالعام',
    };
  }
  const mentionedIn = (discovered.seeds || []).filter(s2 => (s2.years || []).includes(want)).map(s2 => s2.id);
  if (mentionedIn.length || seen.includes(want)) {
    return {
      year: want, status: 'mentioned', seenIn: seen, mentionedIn,
      reason: 'ذُكر العامُ في نصِّ صفحةٍ (' + (mentionedIn.join(' · ') || '—') + ') ولم يُوجَدْ ملفُّ منهجٍ أو كتابٍ موسومٌ به — والذكرُ ليس إصدارًا',
    };
  }
  return {
    year: want, status: 'not_found', seenInstead: seen,
    reason: seen.length ? 'المصادرُ المفحوصةُ ذكرت أعوامًا أخرى — ولا تُعَدُّ بديلًا' : 'لم يُذكَرْ عامٌ دراسيٌّ في المصادر المفحوصة',
  };
}

module.exports = { loadRegistry, probeSeed, probeAll, loadDiscovered, yearStatus, filesTaggedWith, yearsIn, hintOf, isOfficial, REGISTRY, OUT };
