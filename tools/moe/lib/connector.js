/* ============================================================
   الواصلُ — يُنفِّذ استراتيجياتِ ملفِّ المصدر بالترتيب
   ============================================================
   لا يعرف هذا الملفُّ شيئًا عن موقعٍ بعينه: يقرأ الوصفَ من
   `profiles/<id>.json` وينفِّذه. فإن غيَّر الموقعُ تصميمَه، أُعيد
   `moe discover` وحدَه — ولا يُمسُّ الكود.
   ============================================================ */
const http = require('./http');
const log = require('./log');
const { sha256 } = require('./util');

/* استبدالُ {مفاتيح} في القوالب — بترميزٍ للقيم، و`{base}` يُترَك
   لطبقةِ `tplRaw` بعدَه لأنّه عنوانٌ لا قيمةُ معامل. */
function tpl(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'base') return m;
    return (vars[k] === undefined || vars[k] === null) ? '' : encodeURIComponent(String(vars[k]));
  });
}
/* مثلُه لكن بلا ترميزٍ (للأساس `base`) */
function tplRaw(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
}

/* قالبُ جسمِ الطلب: «{grade}» وحدَه ⇐ القيمةُ بنوعها (رقمٌ يبقى رقمًا)،
   وما خالطه نصٌّ يُدمَج نصًّا. ولا يُرسَل مفتاحٌ قيمتُه غيرُ موجودة. */
function fillBody(tplObj, vars) {
  const one = (v) => {
    if (typeof v !== 'string') return v;
    const solo = /^\{(\w+)\}$/.exec(v);
    if (solo) return vars[solo[1]];
    return v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
  };
  const out = {};
  for (const [k, v] of Object.entries(tplObj || {})) {
    const filled = Array.isArray(v) ? v.map(one) : (v && typeof v === 'object' ? fillBody(v, vars) : one(v));
    if (filled !== undefined) out[k] = filled;
  }
  return out;
}

function dig(obj, dotted) {
  if (!dotted) return undefined;
  return dotted.split('.').reduce((o, k) => (o == null ? o : o[/^\d+$/.test(k) ? +k : k]), obj);
}

const FIELDS = ['title', 'subject', 'grade', 'stage', 'semester', 'academicYear', 'uploadedAt', 'educationSystem', 'path',
  'curriculumVersion', 'author', 'publisher', 'source_url', 'download_url', 'id', 'size'];

function absolutize(u, base) {
  if (!u) return '';
  try { return new URL(u, base).href; } catch { return u; }
}

/* سجلُّ الكتاب مخطَّطُه في `model.js` — موضعٌ واحدٌ لا نسختان. */
const { emptyBook, stageOfGrade, resolveAcademicYear, normalizeStage } = require('./model');

class Connector {
  constructor(profile) { this.p = profile; }

  vars(q = {}) {
    return { base: this.p.base, page: 1, q: '', grade: '', subject: '', semester: '', stage: '', year: '', ...q };
  }

  usable(strategy, vars) {
    for (const need of strategy.requires || []) if (!vars[need]) return false;
    return true;
  }

  /* بحثٌ عبر أوّلِ استراتيجيةٍ تنجح؛ ويُذكَر اسمُها في النتيجة */
  async search(query = {}, { maxPages = 3, only = '' } = {}) {
    const vars = this.vars(query);
    const errors = [];
    /* `only` يختار استراتيجيّةً بعينها: الواجهةُ الواحدةُ قد تردَّ
       أصنافًا شتّى (كتبٌ · أوراقُ مراجعةٍ · مرئيّات) في استجابةٍ واحدة،
       فيلزم اختيارُ الصنف صراحةً لا الاتّكالُ على أوّلِ ما يُثمر. */
    const pool = only ? this.p.access.filter(a => (a.name || a.kind) === only) : this.p.access;
    if (only && !pool.length) throw new Error('لا استراتيجيّةَ باسم «' + only + '» في ملفِّ المصدر');
    for (const st of pool) {
      if (!this.usable(st, vars)) continue;
      try {
        const books = await this.runStrategy(st, vars, maxPages);
        if (books.length) return { via: st.name || st.kind, books: books.map(b => this.finish(b)) };
        errors.push((st.name || st.kind) + ': لا نتائج');
      } catch (e) {
        errors.push((st.name || st.kind) + ': ' + e.message);
        log.warn('استراتيجيةُ «' + (st.name || st.kind) + '» أخفقت: ' + e.message);
      }
    }
    return { via: null, books: [], errors };
  }

  async runStrategy(st, vars, maxPages) {
    if (st.kind === 'json') return this.viaJSON(st, vars, maxPages);
    if (st.kind === 'html') return this.viaHTML(st, vars, maxPages);
    if (st.kind === 'files') return this.viaFiles(st, vars);
    throw new Error('نوعٌ غيرُ مدعوم: ' + st.kind);
  }

  async viaJSON(st, vars, maxPages) {
    const out = [];
    /* لا تُطلَب صفحةٌ ثانيةٌ من واجهةٍ لا ترقيمَ فيها: الشرطُ
       `items.length < pageSize` لا ينكسر أبدًا حين لا `pageSize`،
       فكانت الواجهةُ الواحدةُ تُطلَب `maxPages` مرّاتٍ وتُكرَّر نتائجُها.
       فالترقيمُ يُعلَن: `{page}` في العنوان أو في الجسم، أو `pageSize`. */
    const paginated = /\{page\}/.test(st.url || '')
      || /\{page\}/.test(JSON.stringify(st.body || {}))
      || !!st.pageSize;
    for (let page = 1; page <= (paginated ? maxPages : 1); page++) {
      const url = tplRaw(tpl(st.url, { ...vars, page }), { base: this.p.base });
      const body = st.method === 'POST'
        ? await this.postJSON(url, st, { ...vars, page })
        : await http.getJSON(url);
      const items = dig(body, st.resultPath) || (Array.isArray(body) ? body : []);
      if (!Array.isArray(items) || !items.length) break;
      for (const it of items) out.push(this.mapFields(it, st, (v) => dig(it, v)));
      if (items.length < (st.pageSize || items.length)) break;
    }
    return out;
  }

  /* POST بجسمٍ من قالبٍ في ملفِّ المصدر (`st.body`): قيمُه تُملأ من
     `vars`، والرقمُ يبقى رقمًا فلا يردَّه الخادمُ بخطأ تحقُّق. */
  async postJSON(url, st, vars) {
    const payload = fillBody(st.body || {}, vars);
    const res = await http.request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + url);
    return res.json();
  }

  async viaHTML(st, vars, maxPages) {
    const out = [];
    let url = tplRaw(tpl(st.url, vars), { base: this.p.base });
    for (let page = 1; page <= maxPages && url; page++) {
      const { text, url: finalUrl } = await http.getText(url);
      const itemRe = new RegExp(st.item, 'gi');
      let m, count = 0;
      while ((m = itemRe.exec(text))) {
        const chunk = m[0];
        const rec = this.mapFields(chunk, st, (pattern) => {
          const r = new RegExp(pattern, 'i').exec(chunk);
          return r ? (r[1] !== undefined ? r[1] : r[0]) : '';
        });
        for (const f of st.absolutize || ['source_url', 'download_url']) if (rec[f]) rec[f] = absolutize(rec[f], finalUrl);
        out.push(rec);
        count++;
      }
      if (!count) break;
      url = st.next ? (new RegExp(st.next, 'i').exec(text) || [])[1] : null;
      if (url) url = absolutize(url, finalUrl);
    }
    return out;
  }

  async viaFiles(st, vars) {
    const url = tplRaw(tpl(st.pattern || st.url, vars), { base: this.p.base });
    const h = await http.head(url);
    if (!h.ok && h.status !== 206) return [];
    const rec = emptyBook();
    rec.download_url = url; rec.source_url = url; rec.size = h.size || '';
    rec.title = decodeURIComponent(url.split('/').pop().replace(/\.pdf$/i, ''));
    for (const k of ['grade', 'subject', 'semester', 'stage']) if (vars[k]) rec[k] = vars[k];
    return [rec];
  }

  mapFields(source, st, get) {
    const rec = emptyBook();
    const map = st.fields || {};
    for (const f of FIELDS) {
      if (!map[f]) continue;
      const v = get(map[f]);
      if (v !== undefined && v !== null && v !== '') rec[f] = String(v).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    }
    for (const [k, v] of Object.entries(st.constants || {})) rec[k] = v;
    /* حقولٌ مشتقّةٌ من السجلِّ نفسِه: كثيرٌ من الواجهات تردُّ معرِّفًا
       ولا تردُّ رابطًا، والرابطُ يُبنى منه بقالبٍ في ملفِّ المصدر
       (`derive`). ولا يُبنى حقلٌ ينقص قالبَه مفتاحٌ. */
    for (const [k, t] of Object.entries(st.derive || {})) {
      const v = tplRaw(t, { ...rec, base: this.p.base });
      if (!/\{\w+\}/.test(v)) rec[k] = v;
    }
    /* العامُ: تصريحُ المصدر مقدَّمٌ، وتاريخُ الرفعِ بديلٌ مُعلَنٌ عند غيابه
       (علّةُ `MoeYear` مشروحةٌ في `model.js`). ولا يُخترَع عامٌ من عدم. */
    Object.assign(rec, resolveAcademicYear(rec));
    if (rec.stage) rec.stage = normalizeStage(rec.stage);
    if (!rec.stage && rec.grade) rec.stage = stageOfGrade(rec.grade);
    if (rec.download_url) rec.download_url = absolutize(rec.download_url, this.p.base);
    if (rec.source_url) rec.source_url = absolutize(rec.source_url, this.p.base);
    return rec;
  }

  /* معرِّفٌ ثابتٌ لا يتغيّر بتغيّر ترتيبِ النتائج */
  finish(b) {
    const key = (b.id || '') + '|' + (b.download_url || b.source_url || '') + '|' + b.title;
    b.key = sha256(key).slice(0, 12);
    return b;
  }

  async resolveDownload(book) {
    if (book.download_url) return book.download_url;
    const st = (this.p.access || []).find(a => a.resolve);
    if (!st) return '';
    const url = tplRaw(tpl(st.resolve, { ...this.vars(), id: book.id, source: book.source_url }), { base: this.p.base });
    if (st.kind === 'json') {
      const body = await http.getJSON(url);
      return absolutize(dig(body, st.resolvePath) || '', this.p.base);
    }
    const { text, url: finalUrl } = await http.getText(url);
    const m = new RegExp(st.resolvePattern || 'href="([^"]+\\.pdf[^"]*)"', 'i').exec(text);
    return m ? absolutize(m[1], finalUrl) : '';
  }
}

module.exports = { Connector, emptyBook, tpl, tplRaw, fillBody, dig, absolutize, FIELDS };
