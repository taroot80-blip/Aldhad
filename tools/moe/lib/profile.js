/* ============================================================
   مِلَفُّ المصدر (profile) — طبقةُ الوصولِ بيانًا لا كودًا
   ============================================================
   الشرطُ الخامس من أمر المالك: «اجعل طبقةَ الوصول قابلةً للتغيير حتى
   لا ينهار المشروعُ إذا تغيّر تصميمُ الموقع». فليست عناوينُ الموقع في
   الكود، بل في ملفِّ وصفٍ (`profiles/<id>.json`) يصفُ **ما اكتُشف
   فعلًا**، مرتَّبةً استراتيجياتُه على أولويّة المالك:

       json (واجهةٌ رسميّة/داخليّة)  ›  html  ›  files (روابطُ مباشرة)

   ▸ `<id>.json`       — الهيكلُ المُرسَل مع المستودَع (غيرُ محقَّق).
   ▸ `<id>.local.json` — ما كتبه `moe discover` على جهازك (محقَّق).
     والأخيرُ يُقدَّم إن وُجد، وهو خارجَ git (فيه بنيةُ موقعٍ قد تتغيّر).

   ولا تعمل `search`/`download` من الشبكة إلّا بملفٍّ `verified: true` —
   حتّى لا يُبنى شيءٌ على تخمين (الشرط: «لا تفترض وجود API قبل اكتشافه»).
   ============================================================ */
const fs = require('fs'), path = require('path');
const { P, S } = require('./config');
const { readJSON, writeJSON } = require('./util');

const KINDS = new Set(['json', 'html', 'files']);

class NotDiscovered extends Error {
  constructor(id) {
    super([
      'لا يوجد ملفُّ مصدرٍ محقَّقٌ لـ «' + id + '».',
      'شغِّلْ أوّلًا على جهازك (لا في حاويةٍ محجوبةِ الشبكة):',
      '    node tools/moe/moe.js discover',
      'فهو يفحص الموقعَ ويكتب ' + path.join('tools', 'moe', 'profiles', id + '.local.json') + '.',
    ].join('\n'));
    this.name = 'NotDiscovered';
  }
}

function pathOf(id, local) { return path.join(P.profiles, id + (local ? '.local' : '') + '.json'); }

function load(id = S.profile) {
  const local = readJSON(pathOf(id, true));
  const base = readJSON(pathOf(id, false));
  const p = local || base;
  if (!p) throw new Error('لا ملفَّ مصدرٍ باسم «' + id + '» في ' + P.profiles);
  p._file = local ? pathOf(id, true) : pathOf(id, false);
  p._local = !!local;
  return p;
}

function save(profile, id = profile.id) {
  const f = pathOf(id, true);
  const copy = { ...profile };
  delete copy._file; delete copy._local;
  writeJSON(f, copy);
  return f;
}

function validate(p) {
  const errs = [];
  if (!p.id) errs.push('ينقصه `id`');
  if (!p.base || !/^https?:\/\//.test(p.base)) errs.push('ينقصه `base` صحيحٌ');
  if (!Array.isArray(p.access)) errs.push('ينقصه `access` (مصفوفةٌ من الاستراتيجيات)');
  else p.access.forEach((a, i) => {
    if (!KINDS.has(a.kind)) errs.push('access[' + i + '].kind غيرُ معروف: ' + a.kind);
    if (!a.url && !a.pattern) errs.push('access[' + i + '] بلا `url` ولا `pattern`');
  });
  return errs;
}

function requireVerified(p) {
  if (!p.verified) throw new NotDiscovered(p.id || S.profile);
  const errs = validate(p);
  if (errs.length) throw new Error('ملفُّ المصدرِ معطوب:\n  - ' + errs.join('\n  - '));
  return p;
}

module.exports = { load, save, validate, requireVerified, pathOf, NotDiscovered, KINDS };
