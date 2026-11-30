/* ============================================================
   محرك اللوحة المركّبة — منصة فرسان العربية (اللعبة الموحّدة)
   ============================================================
   يجمع الأسئلة من banks/*.js (window.FRSAN_BANK[land])، ثم:
   1) يفلترها حسب الميادين (topics) التي اختارها اللاعب.
      - الميدان العادي يطابق q.topic بمعرّفه أو بأسمائه البديلة (aliases).
      - ميدان المدرسة (gradeMatch) يطابق كل أسئلة صفّه من كل المجالات،
        وينفرد بميزة: إن اتسعت اللوحة يتفرّع لأعمدة بحسب المجال
        (العاشر • نحو، العاشر • بلاغة...).
   2) يبني لوحة بالحجم المطلوب (أعمدة = ميادين، صفوف = مستويات صعوبة).
   3) في كل خانة يسحب سؤالاً واحداً مفضّلاً الأقل ظهوراً (localStorage)
      فلا يتكرر سؤال إلا بعد استنفاد خانته → تجدّد دائم.
   4) يحافظ على ترتيب الصعوبة من الأسهل إلى الأصعب.
   ============================================================ */
window.FrsanBoard = (function () {

  /* ⛔ **والمقاليُّ لا يقع في اللوح** (٢٠٢٦-٠٩-١٠): البنكُ صار يحمل
     صورتَين — موضوعيّةً تُصحَّح بالاختيار، ومقاليّةً تُكتَب بالقلم
     (`kind: 'maqali'`، CLAUDE.md §٣-٦-ب). واللوحُ يُصحِّحُ آليًّا، فلا
     يُنصَب فيه ما لا يُصحَّح — تقرؤه ورقةُ المعلّمِ في قسمِها المقاليّ.
     وسكوتُ الحقلِ دلالةُ الموضوعيِّ، فبنكُ اليومَ كلُّه يمرّ كما كان. */
  function allQuestions() {
    var bank = window.FRSAN_BANK || {};
    var out = [];
    Object.keys(bank).forEach(function (disc) {
      if (!Array.isArray(bank[disc])) return; // نتجاهل الصيغة القديمة {game,questions}
      bank[disc].forEach(function (q) {
        if (q.kind === 'maqali') return;
        out.push(Object.assign({ discipline: disc }, q));
      });
    });
    return out;
  }

  // أسئلة الميدان: بالوسم (مع البدائل) أو بالصف، مع تخصيص مجال اختياري.
  function questionsFor(meta, all, disc) {
    if (!meta) return [];
    if (meta.gradeMatch) {
      return all.filter(function (q) {
        if (q.grade !== meta.gradeMatch) return false;
        if (disc && q.discipline !== disc) return false;
        return true;
      });
    }
    var ids = [meta.id].concat(meta.aliases || []);
    return all.filter(function (q) { return ids.indexOf(q.topic) !== -1; });
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function loadUsage() {
    try { return JSON.parse(localStorage.getItem('frsan-usage') || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveUsage(u) {
    try { localStorage.setItem('frsan-usage', JSON.stringify(u)); } catch (e) {}
  }

  function pickLeastUsed(group, usage) {
    var min = Infinity;
    group.forEach(function (q) { var c = usage[q.id] || 0; if (c < min) min = c; });
    var cands = group.filter(function (q) { return (usage[q.id] || 0) === min; });
    return cands[Math.floor(Math.random() * cands.length)];
  }

  /* بصمةُ نصّ السؤال: تُسقط الشكل والوسوم وعلامات الترقيم وتُوحّد رسم
     الهمزة والتاء والألف المقصورة، فيتطابق السؤالان اللذان لا يفترقان
     إلا في هذه الصور. */
  function qFingerprint(q) {
    return String((q && q.q) || '')
      .replace(/<[^>]*>/g, '')
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0649/g, '\u064A')
      .replace(/[^\u0621-\u064A\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* اختيار سؤالٍ لخانةٍ مع تفادي ما سبقت بصمتُه في هذه اللوحة.

     في البنك أزواجٌ نصُّ سؤالها واحد بمعرّفين مختلفين، وبعضُها صيغةُ
     جوابه الصحيح مختلفة — وهي في الميدان نفسه والصعوبة نفسها، فقد
     يقعان معًا في لوحةٍ واحدة فيرى الطالب السؤال مرّتين بجوابين. نُقدّم
     هنا الأقلّ ظهورًا **ممّا لم يُستعمل نظيرُه في هذه اللوحة**، فإن لم
     يبقَ إلا المكرَّر أخذناه (خانةٌ مكرَّرة خيرٌ من خانةٍ فارغة). */
  function pickForBoard(group, usage, seen) {
    var fresh = group.filter(function (q) { return !seen[qFingerprint(q)]; });
    var q = pickLeastUsed(fresh.length ? fresh : group, usage);
    if (q) seen[qFingerprint(q)] = true;
    return q;
  }

  /* قسمة الأعمدة على العلوم بالعدل.

     كانت الأعمدة تُسحب سحبًا أعمى من سلّة الميادين مسطّحةً
     (shuffle(specs).slice(0,cols))، فيزاحم العلمُ الكبيرُ الصغيرَ بحجمه
     لا بقيمته: النحو ٣٧ ميدانًا والثروة اللغوية ٦ — فيغيب اختيارُ اللاعب
     عن لوحته. (بمحاكاة ٢٠٠٬٠٠٠ لوحة لاختيارٍ من ستة علوم: ٩٩٫٥٪ منها
     لا تُمثَّل فيها العلوم الستة كلها.)

     البديل: تُجمَع المواصفات بأرضها (العلم)، ثم تُوزَّع الأعمدة عليها
     بالتناوب دورةً بعد دورة — فيأخذ كلُّ علمٍ عمودًا قبل أن يأخذ أيُّ
     علمٍ عمودَه الثاني. فإن كانت الأعمدة أقلّ من العلوم اختِيرت العلوم
     عشوائيًّا (عدلٌ في الفرصة لا محاباةَ للأكبر)، وإن كانت أكثرَ وُزِّع
     الفائض بالتناوب كذلك. واختيارُ العلوم واختيارُ الميادين داخل كل علم
     يبقى عشوائيًّا فتتجدّد اللوحة كل لعبة كما كانت. */
  function pickFair(specs, cols) {
    var groups = {}, keys = [];
    specs.forEach(function (s) {
      var k = s.land || (s.meta && s.meta.land) || (s.meta && s.meta.id) || '_';
      if (!groups[k]) { groups[k] = []; keys.push(k); }
      groups[k].push(s);
    });
    keys = shuffle(keys);
    /* ============================================================
       الأوفرُ تغطيةً أوّلًا داخل كلِّ أرض (مراجعة المالك ٢٠٢٦-٠٩)
       ============================================================
       رأى المالكُ لوحًا فيه عمودان بلا مستوى ١٠٠ و٢٠٠ — وسببُه أنّ
       ميدانَين من دار التفسير لا أسئلةَ فيهما بهذين المستويَين (٤
       خاناتٍ فارغةٍ من ٥٠٤ في المنصّة كلِّها، سببُها سحبُ ما لم
       يُسنَد §١٠-أ). فصار الترتيبُ داخل الأرض: **ما غطّى مستوياتٍ
       أكثرَ يُقدَّم** — فلا يُختار الناقصُ ما دام التامُّ موجودًا،
       والقرعةُ باقيةٌ بين المتساوين في التغطية. */
    keys.forEach(function (k) {
      groups[k] = shuffle(groups[k]).sort(function (a, b) {
        return (b._cover || 0) - (a._cover || 0);
      });
    });

    var out = [];
    while (out.length < cols) {
      var tookThisRound = false;
      for (var i = 0; i < keys.length && out.length < cols; i++) {
        var g = groups[keys[i]];
        if (g.length) { out.push(g.shift()); tookThisRound = true; }
      }
      if (!tookThisRound) break; // نفدت الميادين كلها
    }
    return out;
  }

  // عدد الأسئلة المتاحة لكل ميدان (للواجهة).
  function countByTopic() {
    var F = window.FRSAN, all = allQuestions(), out = {};
    (F.topics || []).forEach(function (t) {
      out[t.id] = questionsFor(t, all).length;
    });
    return out;
  }

  /* opts = { topics:[ids], cols:N, rows:M, levels:[...],
             gradeExpand:'topic'|undefined, gradeDisciplines:[landIds]|undefined }
     يُرجع { columns:[{topicId,name,land,color,effect,cells:[{difficulty,question}]}], levels:[...] }

     gradeExpand/gradeDisciplines (إضافيان اختياريان، لا يمسّان أي مستدعٍ قائم
     لا يمرّرهما): لميدان المدرسة (gradeMatch) —
     - gradeDisciplines: يقصر أسئلة الصف على مجالات بعينها (تناول المنهج:
       "النحو والصرف" ← [nahw,sarf]، "البلاغة" ← [balagha]، غيابه = كل التناولات).
     - gradeExpand==='topic': يفرّع محتوى الصف عمودًا لكل *ميدان* (topic) بدل
       عمودٍ لكل مجال، فتُبنى لوحة ٦ فصول حقيقية من دروس الصف المقرّرة. */
  /* ⛔ **ما حجبَه المالكُ عن اللعبة** (سجلُّه في `assets/src-kind.js`).
     ⚑ **وموضعُ الطرحِ حوضُ البناءِ وحدَه — لا `allQuestions` ولا `questionsFor`**:
     زلّةٌ قِيسَت ٢٠٢٦-٠٩-١٨ — `lazy-load.js` يتحقّق من سلامةِ البنوكِ بمقارنةِ
     `questionsFor(meta, allQuestions())` بعدّادِ `data/counts.js`، فطرحُ سؤالٍ
     من أيِّهما يجعل الفعليَّ **أقلَّ** من المرجعيّ، فيُعيد تحميلَ البنوكِ ثمّ
     يرمي «bank integrity check failed» — **فتقف `play.html` ولا تُبنى لوحة**،
     وتسقط رحلتا ١٦ و١٧ بـ«انقضى الزمن» بلا خطأٍ ظاهرٍ في الصفحة.
     فالعدّادُ يرى البنكَ كاملًا، واللوحةُ وحدَها تبني من المنقَّى. */
  function dropBlocked(list) {
    var K = window.FrsanSrcKind;
    if (!K || !K.blocked) return list;
    return list.filter(function (q) {
      if (K.blocked(q)) return false;                       /* نصٌّ حجبَه المالك */
      if (K.hiddenFromBoard && K.hiddenFromBoard(q)) return false;  /* ما صياغتُه منّا */
      return true;
    });
  }

  function build(opts) {
    var F = window.FRSAN;
    var all = dropBlocked(allQuestions());
    var usage = loadUsage();
    var landOrder = {};
    F.lands.forEach(function (l, i) { landOrder[l.id] = i; });

    // توسيع الاختيارات إلى «مواصفات أعمدة»:
    // ميدان المدرسة يتفرّع عموداً لكل مجال فيه أسئلة لذلك الصف — أو عمودًا لكل
    // ميدان (topic) إن طُلب gradeExpand:'topic'، مع قصرٍ اختياري على تناولٍ بعينه.
    var specs = [];
    (opts.topics || []).forEach(function (tid) {
      var meta = F.topicById(tid);
      if (!meta) return;
      if (meta.gradeMatch) {
        var qs = questionsFor(meta, all);
        if (opts.gradeDisciplines && opts.gradeDisciplines.length) {
          // مجال السؤال: وسمُ ميدانه (subject) أولًا — فمحتوى الثانوية كلُّه
          // صار في أرض المدرسة، فلم يعد البنكُ الذي جاء منه دالًّا عليه.
          qs = qs.filter(function (q) {
            var tm = F.topicById(q.topic);
            var subj = (tm && tm.subject) || q.discipline;
            return opts.gradeDisciplines.indexOf(subj) !== -1;
          });
        }
        if (!qs.length) return;
        if (opts.gradeExpand === 'topic') {
          var byTopic = {};
          qs.forEach(function (q) {
            var t = q.topic || meta.id;
            var tm = F.topicById(t);
            if (tm) t = tm.id; // توحيد الوسوم البديلة في عمود ميدانها الأصلي باسمه العربي
            (byTopic[t] = byTopic[t] || []).push(q);
          });
          Object.keys(byTopic).forEach(function (topicId) {
            var tMeta = F.topicById(topicId);
            specs.push({
              meta: meta, disc: null, pool: byTopic[topicId],
              name: (tMeta && tMeta.name) || topicId,
              land: (tMeta && tMeta.land) || null,
            });
          });
        } else {
          var discSeen = {};
          qs.forEach(function (q) { discSeen[q.discipline] = true; });
          var dlist = F.lands.map(function (l) { return l.id; }).filter(function (d) { return discSeen[d]; });
          if (dlist.length <= 1) specs.push({ meta: meta, disc: null });
          else dlist.forEach(function (d) { specs.push({ meta: meta, disc: d }); });
        }
      } else {
        if (questionsFor(meta, all).length) specs.push({ meta: meta, disc: null });
      }
    });
    if (!specs.length) return { columns: [], levels: [] };

    /* تغطيةُ كلِّ مرشَّح: كم مستوًى من المستويات المطلوبة فيه سؤال */
    var wantLevels = (opts.levels || F.levels).slice();
    specs.forEach(function (spec) {
      var p = spec.pool || questionsFor(spec.meta, all, spec.disc);
      spec._pool = p;
      spec._cover = wantLevels.filter(function (lv) {
        return p.some(function (q) { return q.difficulty === lv; });
      }).length;
    });

    var cols = Math.max(1, Math.min(opts.cols || specs.length, specs.length));
    var chosen = pickFair(specs, cols);
    var order = {};
    F.topics.forEach(function (t, i) { order[t.id] = i; });
    chosen.sort(function (a, b) {
      var oa = (order[a.meta.id] == null ? 999 : order[a.meta.id]);
      var ob = (order[b.meta.id] == null ? 999 : order[b.meta.id]);
      if (oa !== ob) return oa - ob;
      return (landOrder[a.disc] || 0) - (landOrder[b.disc] || 0);
    });

    var levelsAll = (opts.levels || F.levels).slice();
    var availLevels = levelsAll.filter(function (lv) {
      return chosen.some(function (spec) {
        var p = spec.pool || questionsFor(spec.meta, all, spec.disc);
        return p.some(function (q) { return q.difficulty === lv; });
      });
    });
    var rows = Math.max(1, Math.min(opts.rows || availLevels.length, availLevels.length));
    var levels = availLevels.slice(0, rows);

    var seenOnBoard = {};   // بصمات أسئلة هذه اللوحة — تفاديًا للتكرار
    var columns = chosen.map(function (spec) {
      var meta = spec.meta;
      var landId = spec.land || spec.disc || meta.land || 'nahw';
      var land = F.landById(landId) || { color: 'cyan', name: '' };
      var pool = spec.pool || questionsFor(meta, all, spec.disc);
      var name = spec.name || meta.name;
      if (!spec.pool && meta.gradeMatch && spec.disc && spec.disc !== 'madrasa') name = meta.name + ' • ' + land.name;
      var cells = levels.map(function (lv) {
        var group = pool.filter(function (q) { return q.difficulty === lv; });
        /* ============================================================
           لا تُعرَض خانةٌ ميتة (مراجعة المالك ٢٠٢٦-٠٩)
           ============================================================
           إن خلا الميدانُ من هذا المستوى **يُقتَرض من أقربِ مستوًى
           فيه** — الأقربُ عددًا ثم الأدنى عند التساوي — فيبقى اللوحُ
           ٦×٦ تامًّا ولا يرى اللاعبُ خانةً لا تُنقَر. ونقاطُ الخانة
           نقاطُ صفِّها كما هي (فالصفُّ نقاطٌ لا وسمُ صعوبة)، ويُعلَم
           أنّ الاقتراضَ وقع بـ`borrowed` لمن أراد أن يعرض ذلك.
           ⚠️ وهذا **سترٌ لنقص المحتوى لا علاجٌ له**: علاجُه تأليفُ
           أسئلةِ المستوى الناقص من مصدرها (§١٠-أ). */
        var borrowed = null;
        if (!group.length) {
          var near = levelsAll
            .filter(function (x) { return pool.some(function (q) { return q.difficulty === x; }); })
            .sort(function (a, b) {
              var da = Math.abs(a - lv), db = Math.abs(b - lv);
              return da !== db ? da - db : a - b;
            })[0];
          if (near != null) {
            group = pool.filter(function (q) { return q.difficulty === near; });
            borrowed = near;
          }
        }
        /* 📜 **الوزاريُّ أوّلًا** (أمرُ المالك ٢٠٢٦-٠٩-١٨ في مراجعةِ اللعبة:
           «لا أريد فيها شيئًا مولَّدًا بالذكاءِ دون مصدرٍ تابعٍ للوزارة»):
           إن طُلِب `ministryFirst` قُدِّم في الخانةِ ما كان سؤالَ اختبارٍ
           أو تدريبٍ وزاريٍّ بعينِه (`FrsanSrcKind.ministry`)، ولا يُؤخَذ
           من صياغةِ المنصّةِ إلّا إذا خلا المستوى من وزاريّ — ويحمل
           حينئذٍ وسمَه الظاهرَ في اللوحة. */
        var K = (typeof window !== 'undefined' && window.FrsanSrcKind) || null;
        if (opts.ministryFirst && K && group.length) {
          var moe = group.filter(K.ministry);
          if (moe.length) group = moe;
        }
        var q = group.length ? pickForBoard(group, usage, seenOnBoard) : null;
        if (q) usage[q.id] = (usage[q.id] || 0) + 1;
        return { difficulty: lv, question: q, borrowed: borrowed };
      });
      return {
        topicId: meta.id, name: name, land: landId, discipline: landId,
        color: land.color, effect: meta.effect || null, cells: cells,
      };
    });

    saveUsage(usage);
    return { columns: columns, levels: levels };
  }

  return { build: build, allQuestions: allQuestions, countByTopic: countByTopic, questionsFor: questionsFor };
})();
