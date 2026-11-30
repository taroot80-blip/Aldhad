/* صفوفُ خطّةِ التوزيع JSON — تقرؤها قارئةُ مذكّراتِ التوجيه */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { window: {}, console: { log() {}, warn() {}, error() {} } };
ctx.window.window = ctx.window; vm.createContext(ctx);
['alsad/data/school-registry.js', 'alsad/data/school-plan.js']
  .forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const P = ctx.window.FRSAN_SCHOOL_PLAN, out = {};
[11, 12].forEach(g => ['s1'].forEach(sem => {
  out[g + '|' + sem] = [].concat.apply([], (P.weeksFor(g, sem) || []).map(w =>
    (w.rows || []).map(r => ({ id: r.id, d: r.d, m: r.m, n: r.n || [], h: r.h || 1, week: w.id }))));
}));
process.stdout.write(JSON.stringify(out, null, 1));
