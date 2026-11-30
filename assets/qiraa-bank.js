/* ============================================================
   📖 بنكُ القراءةِ — مقاطعُ تُقرأ لا أسئلةٌ تُجاب (٢٠٢٦-٠٩-١٨)
   ============================================================
   أمرُ المالك: «افتحْ قسمَ القراءة، وتُعرَضُ فيها مقاطعُ من النصوصِ
   القرآنيّةِ والشعريّةِ والنثريّة، والمعلّمُ يجعل قائدَ الفريقِ يقرأ،
   فإذا أخطأَ في القراءةِ يخسر السؤال، وإذا أتقنَ القراءةَ يكسبُ السؤال».

   ⚖️ **ولِمَ بنكٌ مستقلٌّ لا أسئلةٌ في الإكسل؟** لأنّ خليّةَ القراءةِ
   **ليست سؤالًا**: لا جوابَ لها ولا مموِّهات، ومتنُها فقرةٌ لا سطر.
   ومادّتُها موجودةٌ مقروءةٌ من صورِ صفحاتِها أصلًا في
   `alsad/data/school-nusus.js` (`seen: true`) — فنقلُها إلى البنكِ
   تكرارٌ يَبْلى. **فالمقطعُ يُبنى من النصِّ المقرَّرِ نفسِه عند اللعب.**

   ✅ **وهذا القسمُ وزاريٌّ مئةً في المئة**: متنُه متنُ كتابِ الطالبِ
   بصفحتِه، ولا جوابَ فيه يُولَّد — فلا يقع عليه وسمُ 🤖 بحال.

   ⚑ **ومتنانِ لا متنٌ واحد**: النثرُ والقرآنُ في `matn` (سطورٌ)،
   والشعرُ في `matnVerses` (أبياتٌ: صدرٌ وعجز) — فمن قرأَ `matn` وحدَه
   وجدَ سبعةَ نصوصٍ شعريّةٍ **فارغة**.
   ============================================================ */
(function (root) {
  'use strict';

  /* عددُ «الذرّات» (بيتٍ · آيةٍ · جملةٍ) في كلِّ درجة — فالمقطعُ يطول
     بارتفاعِ الدرجة: ما يُقرأُ أكثرُ أصعبُ إتقانًا. */
  var ATOMS = { shi3r: [1, 1, 2, 2, 3, 3], quran: [1, 1, 2, 2, 3, 3], nathr: [1, 1, 1, 2, 2, 2] };
  var MAXLEN = 700;

  /* ⚑ **والذرّةُ تُسوّى قبل أن تُبنى منها خليّة** (قِيسَ فبانَ): البسملةُ
     وحدَها ٣٨ حرفًا و«طسم ﴿١﴾» سبعةٌ — فمقطعٌ لا يُقاس به إتقانُ قارئ؛
     وفقرةُ «اللغةُ والدينُ والعادات» ٦١١ حرفًا في الدرجةِ الثانية —
     فَنَفَسٌ لا يحتمله صفٌّ. فالقصيرُ يُضَمُّ إلى تاليه، والطويلُ
     يُقسَم عند أقربِ فاصلةٍ أو واوِ عطف. */
  var MINATOM = 45, MAXATOM = 320;
  function normalize(atoms) {
    var out = [], i;
    /* ① يُقسَم الطويل */
    for (i = 0; i < atoms.length; i++) {
      var a = atoms[i];
      while (a.length > MAXATOM) {
        var cut = -1, m = a.slice(0, MAXATOM).match(/[\s\S]*[،؛,]\s/);
        if (m) cut = m[0].length;
        if (cut < MINATOM) { var w = a.slice(0, MAXATOM).lastIndexOf(' و'); if (w > MINATOM) cut = w + 1; }
        if (cut < MINATOM) { var sp = a.slice(0, MAXATOM).lastIndexOf(' '); cut = sp > MINATOM ? sp + 1 : MAXATOM; }
        out.push(a.slice(0, cut).trim()); a = a.slice(cut).trim();
      }
      if (a) out.push(a);
    }
    /* ② ثمّ يُضَمُّ القصيرُ إلى تاليه (أو إلى ما قبلَه إن كان الأخير) */
    var merged = [];
    for (i = 0; i < out.length; i++) {
      if (out[i].length >= MINATOM || !out.length) { merged.push(out[i]); continue; }
      if (i + 1 < out.length) { out[i + 1] = out[i] + ' ' + out[i + 1]; continue; }
      if (merged.length) merged[merged.length - 1] += ' ' + out[i]; else merged.push(out[i]);
    }
    return merged;
  }

  function nusus() {
    var N = root.FRSAN_SCHOOL_NUSUS;
    return (N && N.NUSUS) || {};
  }

  /* ذرّاتُ النصّ: بيتٌ للشعر، وآيةٌ للقرآن، وجملةٌ للنثر */
  function atomsOf(t) { return t.kind === 'shi3r' ? rawAtoms(t) : normalize(rawAtoms(t)); }
  function rawAtoms(t) {
    var out = [], i;
    if (t.kind === 'shi3r') {
      var vs = t.matnVerses || ((t.hifzText && t.hifzText.verses) || []);
      for (i = 0; i < vs.length; i++) {
        var v = vs[i];
        var line = Array.isArray(v) ? v.filter(Boolean).join('   ') : String(v || '');
        if (line.trim()) out.push(line.trim());
      }
      return out;   /* والبيتُ وحدةٌ لا تُقسَم ولا تُضَمّ */
    }
    var lines = t.matn || [];
    for (i = 0; i < lines.length; i++) {
      var s = String(lines[i] || '').trim();
      if (!s) continue;
      if (t.kind === 'quran') {
        /* الآيةُ تنتهي بعلامتِها ﴿٣﴾ — فتُقطَع بعدَها */
        var parts = s.split(/(?<=﴾)\s*/);
        for (var k = 0; k < parts.length; k++) if (parts[k].trim()) out.push(parts[k].trim());
      } else {
        /* النثرُ يُقطَع عند نهاياتِ الجمل، ولا تُبتَر جملةٌ قصيرةٌ وحدَها */
        var sent = s.split(/(?<=[.؟!؛])\s+/);
        var buf = '';
        for (var j = 0; j < sent.length; j++) {
          buf = buf ? buf + ' ' + sent[j] : sent[j];
          if (buf.length >= 70) { out.push(buf.trim()); buf = ''; }
        }
        if (buf.trim()) out.push(buf.trim());
      }
    }
    return out;
  }

  /* نصوصُ الصفِّ المقرَّرةُ التي قُرِئت من صورِ صفحاتِها */
  function textsFor(grade) {
    var g = +grade || 0, all = nusus(), out = [];
    Object.keys(all).forEach(function (k) {
      var t = all[k];
      if (!t || +t.grade !== g) return;
      if (t.seen !== true) return;                    /* ⛔ ولا يُقرأُ ما لم تُقرأْ صفحتُه */
      /* ⛔ ونصٌّ حجبَه المالكُ عن اللعبةِ لا يُقرأُ فيها (سجلُّه في `src-kind.js`) */
      if (root.FrsanSrcKind && root.FrsanSrcKind.blockedNass(t)) return;
      if (t.hukm && t.hukm !== 'muqarrar' && t.hukm !== 'mustashab') return;
      if (!atomsOf(t).length) return;
      out.push(t);
    });
    /* ترتيبٌ يُنوِّع الأصناف: قرآنٌ ثمّ شعرٌ ثمّ نثرٌ ثمّ ما بقي */
    var order = { quran: 0, shi3r: 1, nathr: 2 };
    var buckets = [[], [], []];
    out.forEach(function (t) { buckets[order[t.kind] == null ? 2 : order[t.kind]].push(t); });
    buckets.forEach(function (b) { b.sort(function (a, c) { return (a.no || 0) - (c.no || 0); }); });
    var mixed = [], i = 0;
    while (mixed.length < out.length) {
      var moved = false;
      for (var b = 0; b < 3; b++) if (buckets[b][i]) { mixed.push(buckets[b][i]); moved = true; }
      if (!moved) break;
      i++;
    }
    return mixed;
  }

  function kindName(k) { return k === 'quran' ? 'قرآنيّ' : k === 'shi3r' ? 'شعريّ' : 'نثريّ'; }
  function kindIcon(k) { return k === 'quran' ? '۩' : k === 'shi3r' ? '🪶' : '📜'; }

  /* مقاطعُ نصٍّ واحدٍ بعددِ الدرجات — كلُّ مقطعٍ متّصلٌ لا مبتورٌ من وسطِه */
  function cellsOf(t, levels) {
    var atoms = atomsOf(t), plan = ATOMS[t.kind] || ATOMS.nathr, cur = 0, cells = [];
    for (var i = 0; i < levels.length; i++) {
      var n = plan[i] == null ? plan[plan.length - 1] : plan[i];
      var seg = [], len = 0;
      for (var j = 0; j < n && atoms.length; j++) {
        var a = atoms[cur % atoms.length];
        if (len && len + a.length > MAXLEN) break;
        seg.push(a); len += a.length; cur++;
      }
      cells.push({
        difficulty: levels[i], borrowed: null,
        question: {
          id: 'qiraa:' + t.id + ':' + i,
          topic: 'school-qiraa', grade: t.grade, difficulty: levels[i],
          kind: 'qiraa',
          q: seg.join(t.kind === 'shi3r' ? '\n' : ' '),   /* البيتُ سطرٌ — والأشطرُ بفسحةٍ بينها */
          a: '', opts: null, hint: '', exp: '',
          nusTitle: t.title, nusQail: t.qail, nusKind: t.kind, nusPage: t.page,
          src: 'كتابُ الطالبِ المقرَّر — «' + t.title + '»' + (t.page ? '، ص ' + t.page : '') +
               (t.qail ? ' (' + t.qail + ')' : ''),
        },
      });
    }
    return cells;
  }

  /* يردُّ عقدَ اللوحةِ نفسَه الذي يردُّه `FrsanBoard.build` — فلا يعرف
     مشغِّلُ اللعبةِ من أين جاءت الخلايا. */
  function build(opts) {
    opts = opts || {};
    var levels = opts.levels || (root.FRSAN && root.FRSAN.levels) || [100, 200, 300, 400, 500, 600];
    var rows = Math.max(1, Math.min(opts.rows || levels.length, levels.length));
    levels = levels.slice(0, rows);
    var cols = Math.max(1, opts.cols || 6);
    var texts = textsFor(opts.grade).slice(0, cols);
    var columns = texts.map(function (t) {
      return {
        topicId: 'qiraa:' + t.id,
        name: kindIcon(t.kind) + ' ' + t.title,
        land: 'madrasa', discipline: 'madrasa', color: 'violet', effect: null,
        nusKind: t.kind, nusKindName: kindName(t.kind),
        cells: cellsOf(t, levels),
      };
    });
    return { columns: columns, levels: levels, qiraa: true };
  }

  function count(grade) {
    return textsFor(grade).length;
  }

  root.FrsanQiraa = { build: build, textsFor: textsFor, atomsOf: atomsOf, count: count,
                      kindName: kindName, kindIcon: kindIcon };
})(typeof window !== 'undefined' ? window : globalThis);
