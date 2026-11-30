/* ============================================================
   ✏️ تحريرُ اللعبةِ — لحسابِ المديرِ وحدَه (٢٠٢٦-٠٩-١٨)
   ============================================================
   أمرُ المالك: «إذا عدَّلتُ أنا عليها يُحذَفُ هذا الوسم، بالضبطِ كالعرض،
   **لكنّ تعديلَ اللعبةِ يكون حصرًا لحسابِ المطوِّرِ المدير**».

   ⚖️ **ولِمَ المديرُ وحدَه؟** لأنّ العرضَ دفترُ معلِّمٍ يملكه صاحبُه،
   **واللوحةُ بنكٌ واحدٌ يلعب به الطلابُ كلُّهم** — فتعديلُ معلّمٍ فيها
   تعديلٌ على غيرِه. فالبابُ مقصورٌ على `user.owner` الذي يرسله الخادمُ
   بـ`OWNER_EMAIL` (كدفترِ المطوّرِ في `account.js`).

   ⛔ **والقصرُ في الواجهةِ وفي الحفظِ معًا**: من أخفى الزرَّ وحدَه لم
   يمنعْ شيئًا — فـ`set` تردُّ غيرَ المديرِ ولا تكتب.

   والتعديلُ يسكن **خزينَ الجهاز** (`frsan-game-edits`) لا مصدرَ الحقيقة:
   `content/*.xlsx` يُحرَّر بأدواتِه (§٣ الثابت ١)، وهذا تصحيحٌ عاجلٌ
   يراه المديرُ في حصّتِه ثمّ يُنزِلُه إلى الإكسل على مهل.
   ============================================================ */
(function (root) {
  'use strict';
  var KEY = 'frsan-game-edits';

  function owner() {
    var A = root.FrsanAccount;
    var u = A && A.user && A.user();
    return !!(u && u.owner);
  }
  function canEdit() { return owner(); }

  function all() {
    try { return JSON.parse(root.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(m) {
    try { root.localStorage.setItem(KEY, JSON.stringify(m)); return true; } catch (e) { return false; }
  }
  function get(id) { if (!id) return null; var m = all(); return m[id] || null; }

  /* ⛔ لا يكتب إلّا المدير — والردُّ صريحٌ ليُقاس */
  function set(id, v) {
    if (!canEdit() || !id || !v) return false;
    var a = String(v.a == null ? '' : v.a).trim();
    var exp = String(v.exp == null ? '' : v.exp).trim();
    if (!a && !exp) return remove(id);
    var m = all();
    m[id] = { a: a, exp: exp, at: new Date().toISOString() };
    return save(m);
  }
  function remove(id) {
    if (!canEdit() || !id) return false;
    var m = all();
    if (!m[id]) return true;
    delete m[id];
    return save(m);
  }

  /* يُلبِس السؤالَ تعديلَه إن وُجِد — ويَسِمُه `edited` فيسقط وسمُ 🤖 */
  function apply(q) {
    if (!q || !q.id) return q;
    var e = get(q.id);
    if (!e) return q;
    var out = {}, k;
    for (k in q) if (Object.prototype.hasOwnProperty.call(q, k)) out[k] = q[k];
    if (e.a) out.a = e.a;
    if (e.exp) out.exp = e.exp;
    out.edited = true;
    return out;
  }
  function edited(q) { return !!(q && q.id && get(q.id)); }
  function count() { return Object.keys(all()).length; }

  root.FrsanGameEdit = { canEdit: canEdit, get: get, set: set, remove: remove,
                         apply: apply, edited: edited, count: count, KEY: KEY };
})(typeof window !== 'undefined' ? window : globalThis);
