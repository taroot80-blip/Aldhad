/* ============================================================
   robots.txt — نلتزم به ولا نتحايل عليه
   ============================================================
   الشرطُ الرابع من أمر المالك: «لا تكسر شروط الموقع». فكلُّ طلبٍ
   يمرُّ على هذا الحارس أوّلًا؛ وما منعه `robots.txt` **يُترَك** ويُبلَّغ
   به المستعمِل، ولا يُلتمَس له طريقٌ آخر.
   والقاعدةُ: أطولُ نمطٍ مطابقٍ يحكم؛ فإن تساوى Allow وDisallow طولًا
   فالإذنُ مقدَّم (وهو مذهبُ جوجل في التنفيذ).
   ============================================================ */

function parse(txt) {
  const groups = [];
  let cur = null, lastWasUA = false;
  const sitemaps = [];
  for (const rawLine of String(txt).split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasUA) { cur = { agents: [], rules: [], crawlDelay: null }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasUA = true;
      continue;
    }
    lastWasUA = false;
    if (key === 'sitemap') { sitemaps.push(val); continue; }
    if (!cur) { cur = { agents: ['*'], rules: [], crawlDelay: null }; groups.push(cur); }
    if (key === 'disallow') cur.rules.push({ allow: false, path: val });
    else if (key === 'allow') cur.rules.push({ allow: true, path: val });
    else if (key === 'crawl-delay') cur.crawlDelay = parseFloat(val) || null;
  }
  return { groups, sitemaps };
}

function matchLen(pattern, urlPath) {
  if (pattern === '') return -1;
  // دعمُ * و$ كما في اصطلاح جوجل
  const esc = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  let rx = esc.replace(/\*/g, '.*');
  let anchored = false;
  if (rx.endsWith('\\$')) { rx = rx.slice(0, -2) + '$'; anchored = true; }
  const re = new RegExp('^' + rx);
  const m = re.exec(urlPath);
  if (!m) return -1;
  if (anchored && m[0].length !== urlPath.length) return -1;
  return pattern.replace(/\*/g, '').length;
}

function pickGroup(parsed, ua) {
  const low = String(ua).toLowerCase();
  let best = null, bestLen = -1;
  for (const g of parsed.groups) {
    for (const a of g.agents) {
      if (a === '*') { if (bestLen < 0) { best = g; bestLen = 0; } }
      else if (low.includes(a) && a.length > bestLen) { best = g; bestLen = a.length; }
    }
  }
  return best;
}

/* يعيد { allowed, rule, crawlDelay } */
function check(parsed, ua, url) {
  if (!parsed) return { allowed: true, rule: null, crawlDelay: null };
  const g = pickGroup(parsed, ua);
  if (!g) return { allowed: true, rule: null, crawlDelay: null };
  const u = new URL(url);
  const p = u.pathname + (u.search || '');
  let decision = null, len = -1;
  for (const r of g.rules) {
    const l = matchLen(r.path, p);
    if (l > len || (l === len && l >= 0 && r.allow)) { if (l >= 0) { decision = r; len = l; } }
  }
  return {
    allowed: decision ? decision.allow : true,
    rule: decision ? (decision.allow ? 'Allow: ' : 'Disallow: ') + decision.path : null,
    crawlDelay: g.crawlDelay,
  };
}

module.exports = { parse, check, matchLen };
