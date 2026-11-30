/* ============================================================
   مراتبُ الشرف — ألقابُ الهمّة والأوسمةُ والمشاهدُ القصصية (م٧)
   ============================================================
   نظامُ المكافآت الذي نصّ عليه البرومبت التنفيذي
   (docs/خطة-التطوير-الموحد.md): «نقاطٌ، وألقابٌ متدرّجةٌ لا تتوقف،
   وأوسمةٌ، ومشاهدُ قصصيةٌ تُفتَح بالإنجاز — **لا متجرَ ولا عملات**».

   ثلاث طبقات، كلُّها قراءةٌ من المقيَّد لا اختراعٌ فوقه:

   ١) **نقاطُ الهمّة** — العدّادُ التراكميُّ الوحيدُ المكتوب (عقدُ
      التخزين `frsan-honors` = {xp}): نقطةٌ لكلِّ جوابٍ صحيحٍ في جولةٍ
      مقيَّدة، يزيدها خطّافُ onRound(rec) الذي تناديه saveGameRecord
      في play.html وqatr-duel.js بعد تقييد الجولة. لا تُشتقّ من
      frsan-games لأن سجلَّه محدودٌ بمئة جولة — والألقابُ «لا تتوقف».

   ٢) **ألقابُ الهمّة** — سُلَّمٌ مسمًّى، فإذا انقضى واصل بالدرجات:
      «منارة العربية — الدرجة الثانية، الثالثة…» إلى غير نهاية.
      (وهي غيرُ رتب الفتوحات الخمس في world-state — تلك من التقاط
      الميادين وإتقانها، وهذه من الاجتهاد التراكمي؛ ولا مساسَ
      بـworld-state المحميّ.)

   ٣) **الأوسمةُ** تُحسَب حسابًا حيًّا من السجلات القائمة (frsan-games
      بقلوب م٤، وworld-state، وfrsan-review) بلا كتابةٍ جديدة —
      و**المشاهدُ القصصية** نصوصٌ قصصيةٌ فصيحةٌ تُفتَح ببلوغ الألقاب،
      تُقرأ في سجلّ الفارس. لا صورَ ولا موسيقى (الثوابت).
   ============================================================ */
window.FrsanHonors = (function () {
  'use strict';

  var KEY = 'frsan-honors';

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      return (o && typeof o === 'object') ? o : { xp: 0 };
    } catch (e) { return { xp: 0 }; }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  function xp() { return Math.max(0, Math.floor(+load().xp || 0)); }

  /* خطّافُ الجولة: يُنادى بعد تقييد سجلِّ الجولة — نقطةُ همّةٍ لكلِّ
     جوابٍ صحيح (المُجاب ناقصَ المُخطأ، من عقد frsan-games نفسِه). */
  function onRound(rec) {
    if (!rec || typeof rec.answered !== 'number') return;
    var ok = rec.answered - ((rec.missed && rec.missed.length) || 0);
    if (ok <= 0) return;
    var o = load();
    o.xp = (Math.floor(+o.xp) || 0) + ok;
    save(o);
  }

  // ===== سُلَّم الألقاب — مسمًّى ثم درجاتٌ لا تتوقف =====
  var TITLES = [
    { xp: 0,    name: 'ساعي العلم' },
    { xp: 60,   name: 'راوي الأمثلة' },
    { xp: 150,  name: 'حافظ الشواهد' },
    { xp: 300,  name: 'مُبارز الميادين' },
    { xp: 500,  name: 'فارس الضياء' },
    { xp: 800,  name: 'قائد الكتيبة' },
    { xp: 1200, name: 'علّامة الديار' },
    { xp: 1700, name: 'حامي الضاد' },
    { xp: 2300, name: 'سيف البيان' },
    { xp: 3000, name: 'منارة العربية' },
  ];
  var DEGREE_STEP = 800; // بعد آخر الأسماء: درجةٌ جديدة كلَّ هذا القدر — فلا سقف
  var DEGREE_NAMES = ['الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];

  function degreeName(n) {
    return DEGREE_NAMES[n - 2] || (window.FrsanNum ? window.FrsanNum.ar(n) : String(n));
  }

  function title() {
    var x = xp();
    var idx = 0;
    for (var i = 0; i < TITLES.length; i++) if (x >= TITLES[i].xp) idx = i;
    var last = TITLES[TITLES.length - 1];
    var degree = 1, name = TITLES[idx].name, nextAt;
    if (idx === TITLES.length - 1) {
      degree = 1 + Math.floor((x - last.xp) / DEGREE_STEP);
      if (degree > 1) name = last.name + ' — الدرجة ' + degreeName(degree);
      nextAt = last.xp + degree * DEGREE_STEP;
    } else {
      nextAt = TITLES[idx + 1].xp;
    }
    var nextName = idx === TITLES.length - 1
      ? last.name + ' — الدرجة ' + degreeName(degree + 1)
      : TITLES[idx + 1].name;
    return { name: name, index: idx, degree: degree, xp: x,
             next: { name: nextName, at: nextAt, need: Math.max(0, nextAt - x) } };
  }

  // ===== الأوسمة — حسابٌ حيٌّ من السجلات القائمة =====
  function games() {
    try { return JSON.parse(localStorage.getItem('frsan-games') || '[]') || []; } catch (e) { return []; }
  }
  function reviewTotal() {
    try {
      var st = JSON.parse(localStorage.getItem('frsan-review') || 'null');
      return st && st.items ? Object.keys(st.items).length : 0;
    } catch (e) { return 0; }
  }

  function medals() {
    var g = games();
    var r = null;
    try { r = window.FrsanWorld && window.FrsanWorld.rank ? window.FrsanWorld.rank() : null; } catch (e) {}
    var perfect = g.some(function (x) {
      return x.total > 0 && x.answered === x.total && (!x.missed || !x.missed.length);
    });
    var wholeHearts = g.some(function (x) {
      return x.solo && x.total > 0 && x.answered === x.total && x.solo.hearts === 3;
    });
    var i3rab = g.some(function (x) { return (x.title || '').indexOf('مبارزة الإعراب التطبيقي') === 0; });
    var school = g.some(function (x) { return (x.title || '').indexOf('الصف ') === 0; });
    return [
      { id: 'first',   icon: '🥇', name: 'أولُ فتح',        desc: 'خضتَ أولى جولاتك المقيَّدة',                        earned: g.length >= 1 },
      { id: 'ten',     icon: '🛡️', name: 'عشرُ جولات',      desc: 'عشرُ جولاتٍ مقيَّدةٌ في سجلّك',                     earned: g.length >= 10 },
      { id: 'perfect', icon: '💯', name: 'لوحةٌ بيضاء',      desc: 'جولةٌ تامّةٌ بلا خطأٍ واحد',                        earned: perfect },
      { id: 'hearts',  icon: '❤️', name: 'قلوبٌ لم تُمَسّ',  desc: 'جولةٌ فرديةٌ تامّةٌ بقلوبها الثلاثة',               earned: wholeHearts },
      { id: 'i3rab',   icon: '🖋️', name: 'مُبارز الإعراب',   desc: 'خضتَ مبارزةَ الإعراب التطبيقي',                    earned: i3rab },
      { id: 'school',  icon: '🏫', name: 'ابن المدرسة',      desc: 'جولةٌ من ميدان مدارس الفرسان',                     earned: school },
      { id: 'capture', icon: '🗺️', name: 'فاتح الميادين',    desc: 'التقطتَ عشرةَ ميادينَ على الخريطة',                earned: !!(r && r.capturedCount >= 10) },
      { id: 'master',  icon: '⭐', name: 'المُتقِن',          desc: 'أتقنتَ ثلاثةَ ميادين',                             earned: !!(r && r.masteredCount >= 3) },
      { id: 'review',  icon: '🔁', name: 'وفيُّ الإعادة',    desc: 'عشرةُ قيودٍ في ذاكرة الإعادة المتباعدة',           earned: reviewTotal() >= 10 },
    ];
  }

  // ===== المشاهد القصصية — تُفتَح ببلوغ الألقاب (تتمّة قصة الافتتاح) =====
  var SCENES = [
    { at: 1, title: 'الرقعة الأولى',
      text: 'في خِزانةٍ مهجورةٍ من القلعة، نفضتَ الغبارَ عن رُقعةٍ أولى، فإذا الحروفُ ' +
            'تتوهّج تحت أصابعك كجمرٍ نائم. همستَ بها، فارتجفت النوافذُ المطفأة — ' +
            'وأوقدَ أولُ قنديلٍ نفسَه في الرواق البعيد.' },
    { at: 2, title: 'حافظ الشواهد',
      text: 'صارت الشواهدُ تسعى إليك سعيًا: بيتٌ من هنا، وآيةٌ من هناك، تتزاحم في ' +
            'صدرك كأسرابِ طيرٍ عائدةٍ إلى وكرها. وسمعتَ في الليل صوتَ الطبعة العتيقة ' +
            'يقرأ معك، صفحةً صفحة، كأنما وجد قارئَه الذي طال انتظارُه.' },
    { at: 3, title: 'أول المبارزات',
      text: 'في الساحة الكبرى رفعتَ سيفَك أولَ مرّة، فبرقَ النصلُ بحروفٍ منقوشة: ' +
            '«الفاعلُ مرفوع». تقدّم خصمُك — الظلُّ الذي أنسى الناسَ لسانَهم — فصدَدتَه ' +
            'بإعرابٍ صحيحٍ كأنه ضربةُ صاعقة. وتعلّمتَ يومها أن الحجّةَ أمضى من الحديد.' },
    { at: 4, title: 'فارس الضياء',
      text: 'اكتملت لوحتُك الأولى بلا ظلٍّ عليها، فسطعَ من قاعة الميدان عمودُ نورٍ ' +
            'رآه أهلُ القرى البعيدة. قالوا: قد عاد إلى القلعة سُكّانُها. وأنت تعلم أن ' +
            'الذي عاد ليس ساكنًا واحدًا — بل لغةٌ بأكملها تنفض عنها النسيان.' },
    { at: 5, title: 'الكتيبة تجتمع',
      text: 'لم تعد وحدك. فِرقٌ تتبارى في الساحات، وأصواتُ الفتيان تتصايح بالشواهد ' +
            'كما يتصايح الفرسانُ بالرايات. وقفتَ على السور تنظر إليهم، وقلتَ: هذه ' +
            'الكتيبةُ التي لا تُهزَم — كتيبةٌ سلاحُها الفصاحة.' },
    { at: 6, title: 'علّامة الديار',
      text: 'جاءك الطلبةُ من كل حدبٍ يسألونك عن دقائق العربية، فأجبتَهم بسند الكتابَين: ' +
            '«قال ابنُ هشام، ووسّع ابنُ عقيل». وعرفتَ أن العالِمَ ليس من حفظ وحدَه — ' +
            'بل من ردّ كلَّ قولٍ إلى قائله، وكلَّ حكمٍ إلى دليله.' },
    { at: 7, title: 'حامي الضاد',
      text: 'زحف الظلُّ زحفتَه الأخيرة على أسوار القلعة، فوقفتَ في الثغر وحدك. ' +
            'ما رفعتَ سيفًا هذه المرّة — رفعتَ صوتَك بالبيان، فتقهقهر الظلامُ كما ' +
            'ينقشع ضبابٌ عن شمس. ونُقش اسمُك على البوابة: حامي الضاد.' },
    { at: 9, title: 'المنارة تشعّ من جديد',
      text: 'صعدتَ المنارةَ التي طالما صعدتَها وحيدًا، فأوقدتَ في أعلاها نارَ البيان. ' +
            'ورأيتَ من بعيدٍ منائرَ أخرى تُوقَد جوابًا لنارك، واحدةً بعد واحدة، حتى ' +
            'امتلأ الأفقُ ضياءً. ليست هذه نهايةَ الحكاية — فحكايةُ العربية لا تنتهي، ' +
            'وإنما تُسلَّم من فارسٍ إلى فارس.' },
  ];

  function scenes() {
    var t = title();
    return SCENES.map(function (s) {
      var unlocked = t.index >= s.at;
      var atTitle = TITLES[Math.min(s.at, TITLES.length - 1)].name;
      return { title: s.title, text: s.text, unlocked: unlocked, atName: atTitle };
    });
  }

  return { KEY: KEY, TITLES: TITLES, xp: xp, onRound: onRound, title: title, medals: medals, scenes: scenes };
})();
