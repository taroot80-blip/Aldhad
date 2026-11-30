/* ============================================================
   شجرةُ اللوكاب — مسحُ معرِّفاتِ التصنيف وحفظُها محلّيًّا
   ============================================================
   المكتبةُ الإلكترونيّةُ لا تعرض كتابًا حتى تُملأ خمسةُ حقول، وكلُّ
   حقلٍ منها قائمةٌ تُجلَب من واجهةٍ تعتمد على ما قبلَها:

       نوعُ التعليم ← المرحلة ← الصفّ ← المادّة   (ثمّ الفصل)

   فمن لم يملك هذه المعرِّفاتِ لم يستطع أن يسأل عن كتاب. وهذا الملفُّ
   يمسح الشجرةَ كلَّها **مرّةً واحدة** ويكتبها في `knowledge/moe/lookups.json`،
   فتصير الأسماءُ العربيّةُ قابلةً للترجمة إلى معرِّفاتٍ بلا شبكة.

   ▸ **ولا عنوانَ واجهةٍ في هذا الكود**: الوصفُ كلُّه في
     `profiles/<id>.json` تحت `lookups` (قاعدةُ «طبقةُ الوصول بيانًا
     لا كودًا»). فإن غيّرت الوزارةُ واجهتَها، بُدِّل الملفُّ لا الكود.

   ▸ **ولا يُعاد طلبٌ طُلب**: العقدةُ الواحدةُ قد تتكرّر تحت آباءٍ شتّى
     (الصفُّ الحادي عشرَ تحت «عامّ» و«ديني»)، فتُخزَّن الاستجابةُ
     بعنوانها ولا تُجلَب مرّتين — رفقًا بالموقع واختصارًا للزمن.

   ▸ **وسقفُ الطلبات مفروضٌ** (`--max`، ٦٠٠ افتراضًا) فلا يستطيل المسحُ
     بلا حدٍّ إن ردَّ الموقعُ شجرةً أكبرَ ممّا يُتوقَّع.
   ============================================================ */
const path = require('path');
const http = require('./http');
const log = require('./log');
const { P } = require('./config');
const { readJSON, writeJSON, nowISO, toLatinDigits } = require('./util');

const OUT = () => path.join(P.home, 'lookups.json');

/* {base} و{مفاتيحُ الآباء} — بلا ترميزٍ لأنّ القيمَ معرِّفاتٌ رقميّة */
function fill(tplStr, vars) {
  return String(tplStr).replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k])));
}

function dig(obj, dotted) {
  if (!dotted) return obj;
  return dotted.split('.').reduce((o, k) => (o == null ? o : o[/^\d+$/.test(k) ? +k : k]), obj);
}

/* تطبيعُ نصِّ العنصر: الأصلُ يجيء بمسافاتٍ زائدةٍ في طرفَيه
   («التعليم  العام» · «العاشر ») فيُهذَّب ويُحفَظ الأصلُ كما ورد. */
const tidy = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

function descriptorOf(profile) {
  const d = profile && profile.lookups;
  if (!d || !Array.isArray(d.levels) || !d.levels.length) {
    throw new Error('لا وصفَ لشجرة اللوكاب في ملفِّ المصدر «' + ((profile && profile.id) || '?') + '» (المفتاح `lookups.levels`)');
  }
  return { levels: d.levels, item: d.item || { value: 'value', text: 'text' } };
}

/* ------------------------------------------------------------
   المسحُ: عمقٌ أوّلًا، مستوًى بعد مستوًى، مع خزنِ الاستجابات
   ------------------------------------------------------------ */
async function build(profile, opts = {}) {
  const { levels, item } = descriptorOf(profile);
  const max = +(opts.max || 600);
  const base = profile.base;

  const cache = new Map();          // url -> عناصر
  const errors = [];
  let requests = 0;

  async function fetchLevel(level, vars) {
    const url = fill(level.url, { ...vars, base });
    if (cache.has(url)) return cache.get(url);
    if (requests >= max) throw new Error('بُلغ سقفُ الطلبات (' + max + ') — الشجرةُ أكبرُ ممّا يُتوقَّع، أو الوصفُ يدور');
    requests++;
    let items = [];
    try {
      const body = await http.getJSON(url);
      const raw = dig(body, level.path);
      items = Array.isArray(raw) ? raw : [];
    } catch (e) {
      errors.push({ level: level.key, url, error: e.message });
      log.warn(level.key + ' ← ' + e.message);
    }
    const norm = items
      .map(x => ({ value: dig(x, item.value), text: tidy(dig(x, item.text)) }))
      .filter(x => x.value !== undefined && x.value !== null && x.value !== '');
    cache.set(url, norm);
    return norm;
  }

  const nodes = [];
  const leaves = [];

  async function walk(depth, vars, trail) {
    const level = levels[depth];
    if (!level) { leaves.push({ ...vars, texts: { ...trail } }); return; }
    const items = await fetchLevel(level, vars);
    if (!items.length && depth > 0) {
      // فرعٌ عقيم: يُسجَّل ورقةً ناقصةً لا يُصمَت عنه
      leaves.push({ ...vars, texts: { ...trail }, emptyAt: level.key });
      return;
    }
    for (const it of items) {
      nodes.push({
        level: level.key, value: it.value, text: it.text,
        parent: depth ? { level: levels[depth - 1].key, value: vars[levels[depth - 1].key] } : null,
      });
      await walk(depth + 1, { ...vars, [level.key]: it.value }, { ...trail, [level.key]: it.text });
    }
  }

  log.step('مسحُ شجرة اللوكاب — ' + base);
  await walk(0, {}, {});

  /* عقدةٌ واحدةٌ لكلِّ (مستوًى + قيمة)، مع كلِّ آبائها */
  const byKey = new Map();
  for (const n of nodes) {
    const k = n.level + ':' + n.value;
    if (!byKey.has(k)) byKey.set(k, { level: n.level, value: n.value, text: n.text, parents: [] });
    const e = byKey.get(k);
    if (n.parent && !e.parents.some(p => p.level === n.parent.level && p.value === n.parent.value)) e.parents.push(n.parent);
  }

  const out = {
    generated: nowISO(),
    profile: profile.id || '',
    base,
    levels: levels.map(l => ({ key: l.key, label: l.label || l.key, url: l.url })),
    requests,
    errors,
    counts: Object.fromEntries(levels.map(l => [l.key, [...byKey.values()].filter(n => n.level === l.key).length])),
    nodes: [...byKey.values()],
    leaves,
  };
  writeJSON(OUT(), out);
  log.ok('شجرةُ اللوكاب: ' + OUT() + ' — ' + requests + ' طلبًا · ' + leaves.length + ' مسارًا');
  if (errors.length) log.warn('أخفق ' + errors.length + ' طلبًا — مسجَّلةٌ في `errors` ولا تُسَدُّ بتخمين');
  return out;
}

function load() { return readJSON(OUT(), null); }

/* ------------------------------------------------------------
   الاستعلامُ المحلّيّ — اسمٌ عربيٌّ ← معرِّف
   ------------------------------------------------------------ */
const fold = (s) => toLatinDigits(String(s == null ? '' : s))
  .replace(/[ً-ْٰ]/g, '')          // تشكيل
  .replace(/[إأآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim().toLowerCase();

function nodesOf(level, tree = load()) {
  return ((tree && tree.nodes) || []).filter(n => n.level === level);
}

const hasParent = (n, parent) => !parent
  || (n.parents || []).some(p => p.level === parent.level && String(p.value) === String(parent.value));

/* يبحث عن عقدةٍ باسمها: مطابقةٌ تامّةٌ أوّلًا ثمّ تضمُّن.
   ويردُّ `ambiguous` إن تعدّدت — ولا يختار واحدةً بالهوى.

   ⚠️ و`parent` ليس ترفًا: **أسماءُ المستوياتِ الدنيا مكرَّرةٌ بمعرِّفاتٍ
   شتّى** — «الحادي عشر» ستُّ عقدٍ تحت ستِّ مراحل، و«الرياضيات» ستّون
   مادّةً بستّين معرِّفًا. فمن بحث بالاسم وحدَه لم يظفرْ إلّا بالتباس،
   وبقيدِ الأب يتفرَّد. */
function find(level, needle, tree = load(), parent = null) {
  if (needle === undefined || needle === null || needle === '') return { found: null, matches: [] };
  const pool = nodesOf(level, tree).filter(n => hasParent(n, parent));
  const asNum = String(needle).trim();
  const byValue = pool.filter(n => String(n.value) === asNum);
  if (byValue.length === 1) return { found: byValue[0], matches: byValue };
  const want = fold(needle);
  const exact = pool.filter(n => fold(n.text) === want);
  if (exact.length === 1) return { found: exact[0], matches: exact };
  const part = pool.filter(n => fold(n.text).includes(want));
  if (part.length === 1) return { found: part[0], matches: part };
  return { found: null, matches: exact.length ? exact : part };
}

/* يترجم استعلامًا بالأسماء إلى معرِّفات.

   ويعمل على **المساراتِ التامّة** لا على العقد المفردة: يبدأ بها كلِّها
   ثمّ يضيّقها بكلِّ مستوًى تفرَّد. وبهذا يصحُّ الاستعلامُ وإن تُرك مستوًى
   في الوسط — «نوعُ التعليم العامّ + الحادي عشر» بلا مرحلةٍ يتفرَّد،
   لأنّ المساراتِ الباقيةَ لا تحتمل غيرَه.

   وما لم يُطابَقْ يُذكَر في `missing`، وما تعدّد في `ambiguous` مع
   آبائه ليُقيَّد به — ولا يُملأ حقلٌ بالتخمين. */
function resolve(query = {}, tree = load()) {
  const out = { ids: {}, texts: {}, missing: [], ambiguous: [] };
  if (!tree) { out.missing = Object.keys(query); out.error = 'لم تُمسَحِ الشجرةُ بعد (`moe lookups build`)'; return out; }
  const order = (tree.levels || []).map(l => l.key);
  for (const k of Object.keys(query)) if (!order.includes(k)) out.missing.push(k);
  const asked = order.filter(k => query[k] !== undefined && query[k] !== null && query[k] !== '');

  let space = (tree.leaves || []).filter(l => !l.emptyAt);
  const textOf = new Map((tree.nodes || []).map(n => [n.level + ':' + n.value, n.text]));

  for (const level of asked) {
    /* المرشَّحون: قيمُ هذا المستوى في المساراتِ الباقية وحدَها */
    const seen = new Map();
    for (const l of space) {
      const v = l[level];
      if (v === undefined || v === null) continue;
      if (!seen.has(String(v))) seen.set(String(v), { level, value: v, text: (l.texts && l.texts[level]) || textOf.get(level + ':' + v) || '' });
    }
    const pool = [...seen.values()];
    const needle = query[level];
    const asNum = String(needle).trim();
    const want = fold(needle);
    let hits = pool.filter(n => String(n.value) === asNum);
    if (hits.length !== 1) {
      const exact = pool.filter(n => fold(n.text) === want);
      hits = exact.length ? exact : pool.filter(n => fold(n.text).includes(want));
    }
    if (hits.length === 1) {
      out.ids[level] = hits[0].value;
      out.texts[level] = hits[0].text;
      space = space.filter(l => String(l[level]) === String(hits[0].value));
      continue;
    }
    const above = order.slice(0, order.indexOf(level));
    if (hits.length > 1) {
      out.ambiguous.push({
        level, needle,
        hint: above.length ? 'قيِّدْه بما فوقَه: ' + above.join(' · ') : '',
        matches: hits.map(h => ({ value: h.value, text: h.text })),
      });
    } else out.missing.push(level);
  }
  /* ما تعيَّن بالضرورة: مستوًى لم يُسأل عنه ولا تحتمل المساراتُ
     الباقيةُ فيه إلّا قيمةً واحدة. وهذا استنتاجٌ من الشجرة لا تخمينٌ،
     ويُردُّ في `implied` منفصلًا عمّا سُئل عنه صراحةً. */
  out.implied = {}; out.impliedTexts = {};
  if (out.ids && !out.ambiguous.length) {
    for (const level of order) {
      if (out.ids[level] !== undefined) continue;
      const vals = new Set(space.map(l => String(l[level])).filter(v => v !== 'undefined'));
      if (vals.size === 1) {
        const one = space.find(l => l[level] !== undefined);
        out.implied[level] = one[level];
        out.impliedTexts[level] = (one.texts && one.texts[level]) || textOf.get(level + ':' + one[level]) || '';
      }
    }
  }
  out.paths = space.length;
  return out;
}

/* المساراتُ التامّة (نوع·مرحلة·صفّ·مادّة) المطابقةُ لمرشِّحٍ بالمعرِّفات */
function paths(filter = {}, tree = load()) {
  const all = (tree && tree.leaves) || [];
  const keys = Object.keys(filter).filter(k => filter[k] !== undefined && filter[k] !== null && filter[k] !== '');
  return all.filter(l => !l.emptyAt && keys.every(k => String(l[k]) === String(filter[k])));
}

function stats(tree = load()) {
  if (!tree) return null;
  return {
    generated: tree.generated, base: tree.base, requests: tree.requests,
    counts: tree.counts, leaves: (tree.leaves || []).filter(l => !l.emptyAt).length,
    empty: (tree.leaves || []).filter(l => l.emptyAt).length,
    errors: (tree.errors || []).length,
  };
}

module.exports = { build, load, find, resolve, paths, nodesOf, stats, descriptorOf, fill, fold, OUT };
