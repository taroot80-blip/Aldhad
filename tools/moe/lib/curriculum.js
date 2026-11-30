/* ============================================================
   المنهجُ المطبَّع — الجذرُ الذي يُبنى عليه ما بعدَه
   ============================================================
   الترتيبُ المعتمَد: **التوصيفُ أوّلًا ثمّ الكتب ثمّ الوصلُ بينهما**؛
   فمن ملك: صفًّا ← مادّةً ← فصلًا ← مجالًا ← وحدةً ← درسًا ← معيارَ
   أداءٍ ← عددَ حصصٍ — بنى بعدَه دفترَ التحضير وخريطةَ المنهج والأسئلة.

   والتخزينُ منفصلٌ بالعام الدراسيّ:
     knowledge/moe/curriculum/<العام>/nodes.json
   فلا يختلط إصدارُ ٢٠٢٦-٢٠٢٧ بإصدار ٢٠٢٥-٢٠٢٦، ولا يُسَدُّ ناقصُ
   أحدِهما بالآخر.

   ⚠️ وهذه الطبقةُ **لا تمسُّ `alsad/data/school-*.js`**: تلك طبقةُ التطبيق،
   وهذه المصدرُ الموثَّق. والوصلُ بينهما قرارٌ لاحقٌ للمالك.
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P } = require('./config');
const { readJSON, writeJSON, sha256, nowISO } = require('./util');
const { emptyNode, validateNode, normalizeYear, stageOfGrade } = require('./model');
const { normalizeForSearch } = require('./clean');
const log = require('./log');

const dirOf = (year) => path.join(P.home, 'curriculum', normalizeYear(year) || 'unknown');
const fileOf = (year) => path.join(dirOf(year), 'nodes.json');

function load(year) { return readJSON(fileOf(year), { year: normalizeYear(year), updated: '', nodes: [] }); }
function save(year, store) { store.updated = nowISO(); writeJSON(fileOf(year), store); return store; }

function idOf(n) {
  const key = [normalizeYear(n.academicYear), n.educationSystem, n.path, n.grade, n.semester, n.subject, n.majal, n.unit, n.lesson].join('|');
  return 'c' + sha256(key).slice(0, 12);
}

function add(node) {
  const n = { ...emptyNode(), ...node };
  n.academicYear = normalizeYear(n.academicYear);
  if (!n.stage && n.grade) n.stage = stageOfGrade(n.grade);
  const { errs } = validateNode(n);
  if (errs.length) throw new Error('عقدةُ منهجٍ مرفوضة: ' + errs.join(' · '));
  n.id = n.id || idOf(n);
  const store = load(n.academicYear);
  const i = store.nodes.findIndex(x => x.id === n.id);
  const merged = i >= 0;
  if (merged) store.nodes[i] = { ...store.nodes[i], ...n };
  else store.nodes.push(n);
  save(n.academicYear, store);
  return { ...n, _merged: merged };
}

function list(q = {}) {
  const years = q.year ? [normalizeYear(q.year)] : listYears();
  const out = [];
  for (const y of years) {
    for (const n of load(y).nodes) {
      if (q.grade && String(n.grade) !== String(q.grade)) continue;
      if (q.subject && !String(n.subject).includes(q.subject)) continue;
      if (q.semester && String(n.semester) !== String(q.semester)) continue;
      if (q.system && n.educationSystem !== q.system) continue;
      out.push(n);
    }
  }
  return out;
}

function listYears() {
  const root = path.join(P.home, 'curriculum');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'nodes.json')));
}

/* ---------------------------------------------------------------
   استيرادُ توصيفٍ من ملفٍّ عولج إلى Markdown (وثيقةُ الوزارة نفسُها)
   --------------------------------------------------------------- */
const RX_STANDARD = /^\s*(?:معيار|المعيار|مؤشر|المؤشر|الهدف|أن\s+ي)/;
const RX_PERIODS = /(?:عدد\s*)?(?:الحصص|حصص|حصة)\s*[:：]?\s*([٠-٩0-9]{1,3})|([٠-٩0-9]{1,3})\s*(?:حصص|حصة)/;
const toNum = (s) => s ? +String(s).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)) : null;

/* يقرأ Markdown المولَّد من الوثيقة، فيبني العقدَ من عناوينِه:
   `##` وحدةٌ/مجال، و`###` درس، والأسطرُ التي تبدأ بمعيارٍ أو مؤشّرٍ
   تُجمَع لدرسها. وكلُّ عقدةٍ تحمل صفحتَها وطريقةَ استخراجها. */
function importFromMarkdown(mdFile, identity, opts = {}) {
  const md = fs.readFileSync(mdFile, 'utf8');
  const method = opts.method || 'text';
  const lines = md.split('\n');
  let unit = '', lesson = '', page = null, majal = identity.majal || '';
  const nodes = [];
  let cur = null;
  const flush = () => { if (cur) { nodes.push(cur); cur = null; } };
  const mk = () => ({
    ...emptyNode(), ...identity,
    academicYear: normalizeYear(identity.academicYear),
    majal, unit, lesson,
    source: { url: identity.sourceUrl || '', file: mdFile, page, method },
    uncertain: method === 'ocr',
  });
  for (const raw of lines) {
    const line = raw.trim();
    const anchor = /^<!--\s*page:(\d+)\s*-->/.exec(line);
    if (anchor) { page = +anchor[1]; continue; }
    const h = /^(#{2,4})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      const level = h[1].length, title = h[2].trim();
      if (level === 2) { unit = title; lesson = ''; }
      else if (level === 3) lesson = title;
      else { lesson = lesson ? lesson + ' › ' + title : title; }
      cur = mk();
      continue;
    }
    if (!line) continue;
    if (!cur) cur = mk();
    if (RX_STANDARD.test(line) && line.length < 300) cur.standards.push(line);
    const pm = RX_PERIODS.exec(line);
    if (pm && cur.periods == null) cur.periods = toNum(pm[1] || pm[2]);
  }
  flush();

  const kept = [];
  let merged = 0;
  for (const n of nodes) {
    if (!n.unit && !n.lesson && !n.majal) continue;
    if (!n.standards.length && !n.lesson) continue;   // عنوانٌ عامٌّ بلا مضمون
    try {
      const r = add(n);
      if (r._merged) merged++;
      kept.push(r);
    } catch (e) { log.warn(e.message); }
  }
  log.ok('استُوردت ' + kept.length + ' عقدةَ منهجٍ من ' + path.basename(mdFile) + ' (' + method + ')');
  /* ⚠️ التصادمُ الصامتُ يبتلع البيانات: هُويّةُ العقدة تشمل الصفَّ
     والمادّةَ والفصل، فإن استُورد توصيفٌ بلا صفٍّ انطبقت عقدُ صفوفٍ
     شتّى بعضُها على بعضٍ في عقدةٍ واحدة. ووثائقُ المعايير مصفوفاتٌ
     يتكرّر فيها اسمُ الدرس لكلِّ صفّ — فيُقال العددُ صراحةً ولا يُسكَت. */
  if (merged) {
    log.warn('انطبقت ' + merged + ' عقدةً على عقدٍ سابقةٍ بالهُويّة نفسِها'
      + (identity.grade ? '' : ' — والتوصيفُ بلا `--grade`، فعقدُ الصفوف المختلفة تتصادم')
      + '. الباقي فعلًا: ' + (kept.length - merged) + ' عقدةً جديدة.');
  }
  return kept;
}

/* ---------------------------------------------------------------
   وثائقُ المعايير الوطنيّة (مصفوفاتُ المدى والتتابع)
   ---------------------------------------------------------------
   قائمتُها واجهةٌ مستقلّةٌ عن بحث الكتب، ووصفُها في ملفِّ المصدر تحت
   `standards`. وهي **الجذرُ** في ترتيب العمل (التوصيفُ قبل الكتب)،
   ولا يراها الجلبُ الساكنُ لأنّ الصفحةَ تبنيها بجافاسكربت — ولذلك
   قال التقريرُ «لم يُعثَرْ على ملفِّ توصيف» وهي موجودة.
   --------------------------------------------------------------- */
const http = require('./http');
const { normalizeStage, STAGE_AR } = require('./model');

function fillTpl(t, vars) {
  return String(t).replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k])));
}
function digPath(obj, dotted) {
  if (!dotted) return obj;
  return dotted.split('.').reduce((o, k) => (o == null ? o : o[/^\d+$/.test(k) ? +k : k]), obj);
}

/* قائمةُ الوثائق كما ترِدُ من المصدر، مطبَّعةً بلا حذفِ شيءٍ منها */
async function listStandards(profile) {
  const d = profile && profile.standards;
  if (!d || !d.list || !d.list.url) {
    throw new Error('لا وصفَ لوثائق المعايير في ملفِّ المصدر «' + ((profile && profile.id) || '?') + '» (المفتاح `standards`)');
  }
  const url = fillTpl(d.list.url, { base: profile.base });
  const body = await http.getJSON(url);
  const raw = digPath(body, d.list.path);
  const items = Array.isArray(raw) ? raw : [];
  const F = d.fields || {};
  return items.map(it => {
    const rec = {
      id: digPath(it, F.id),
      title: String(digPath(it, F.title) || '').replace(/\s+/g, ' ').trim(),
      stageAr: String(digPath(it, F.stage) || '').replace(/\s+/g, ' ').trim(),
    };
    rec.stage = normalizeStage(rec.stageAr);
    for (const [k, t] of Object.entries(d.derive || {})) rec[k] = fillTpl(t, { ...rec, base: profile.base });
    return rec;
  }).filter(r => r.id !== undefined && r.id !== null);
}

/* ترشيحٌ بالمرحلة (بالرمز أو بالاسم العربيّ) وبنصٍّ في العنوان */
function filterStandards(list, q = {}) {
  const stage = q.stage ? normalizeStage(q.stage) : '';
  const needle = q.q ? String(q.q).trim() : '';
  return list.filter(r => (!stage || r.stage === stage) && (!needle || r.title.includes(needle)));
}

function standardsSummary(list) {
  const by = {};
  for (const r of list) {
    const k = r.stage || r.stageAr || '—';
    by[k] = (by[k] || 0) + 1;
  }
  return { total: list.length, byStage: by, labels: STAGE_AR };
}

function stats() {
  const years = listYears();
  return years.map(y => {
    const nodes = load(y).nodes;
    return {
      year: y, nodes: nodes.length,
      grades: [...new Set(nodes.map(n => n.grade).filter(Boolean))].length,
      subjects: [...new Set(nodes.map(n => n.subject).filter(Boolean))].length,
      withStandards: nodes.filter(n => n.standards.length).length,
      uncertain: nodes.filter(n => n.uncertain).length,
    };
  });
}

/* عنوانُ الدرس مطبَّعًا — به يُطابَق متنُ الكتاب في طبقة الوصل */
const titleKey = (n) => normalizeForSearch(n.lesson || n.unit || n.majal);

module.exports = {
  add, list, load, save, listYears, importFromMarkdown, stats, idOf, dirOf, fileOf, titleKey,
  listStandards, filterStandards, standardsSummary,
};
