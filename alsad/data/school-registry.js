/* ============================================================
   سجلُّ الهويّات — المنصّةُ المدرسيّة (المرحلة ١ من الخطّة المعماريّة)
   ============================================================
   العلّةُ (`ARCHITECTURE_AUDIT.md` §٤، ٢٠٢٦-٠٩-٠٥): كانت السنةُ والكتابُ
   والمجالُ معرَّفةً في خمسة ملفّاتٍ بخمس صيغ، ولا معرّفَ للدرس ولا
   للناتج ولا للمهارة. فهذا الملفُّ **مصدرُ الحقيقة** لما يشترك فيه
   المحتوى كلُّه، وسائرُ السجلّات **تُشير** إليه بمعرّفٍ لا تنسخه:

     YEAR      السنةُ الدراسيّةُ الجارية (وهي نسخةُ المنهج)
     ORIGINS   أصلُ كلِّ محتوًى — رسميٌّ أو كتابٌ أو من إعدادنا…
     SOURCES   الكتبُ والوثائقُ: رقمُ المكتبة الإلكترونيّة وفرقُ الترقيم
     SUBJECTS  الموادُّ
     MAJAL     **الجسرُ** بين مفردات المجال الخمس المتباينة

   ▸ معرّفاتُ الدروس تعيش في `school-plan.js` (كلُّ صفٍّ في الخطّة درسٌ
     بمعرّفٍ ثابت `L-g10s1-021`)، والنواتجُ في `school-outcomes.js`
     (`O-fikri-1-1`)، والمهاراتُ في `school-diagnostic.js` (`S-istithna`).
     والمعرّفُ **حرفٌ ثابتٌ لا يُشتقّ من الاسم**: يتغيّر الاسمُ والترتيبُ
     ويبقى المعرّف — فلا يفقد المعلّمُ ما ربطه به.

   ▸ ⚖️ **القاعدة**: صفحةُ الملفّ في المكتبة = صفحةُ الكتاب + `pdfOffset`
     (تثبّتٌ من ملفّ نحو الحادي عشر: ص ٢٧ = الصفحة ٣٣). و`pageUrl()`
     ههنا البانيةُ **الوحيدة** للرابط — لا تُنسَخ في ملفٍّ آخر.

   ▸ ما كان من عندنا (كجسر المجال) موسومٌ `origin: 'ours'`.
   ============================================================ */
(function () {
  'use strict';

  var YEAR = { id: '2026-2027', label: '٢٠٢٦ / ٢٠٢٧', from: 2026, to: 2027, sem: 's1', updated: '2026-09-05' };

  /* أصلُ المحتوى — كلُّ سجلٍّ يعلن `ORIGIN` من هذه المفاتيح وحدَها */
  var ORIGINS = {
    moe:      'وزارة التربية — وثيقةٌ رسميّة',
    book:     'كتابُ الطالب المقرَّر',
    ours:     'من إعداد منصّة الصاد',
    teacher:  'من إعداد المعلّم',
    external: 'مصدرٌ خارجيّ',
  };

  var LIB = 'https://elibrary.moe.edu.kw/api/File/preview/book/';
  var ED = 'طبعة ١٤٤٨ﻫ — ٢٠٢٦/٢٠٢٧';
  /* ⚖️ **والفرقُ مدًى لا رقمًا واحدًا** (شكوى المالك ٢٠٢٦-٠٩-١٥: «نقلني
     للصفحةِ الأولى للكتاب»، وقياسُ ما بعدَها): ملفُّ المكتبةِ في كتبِ
     «القسم الأول» **جزآن ملصوقان** بينهما غلافٌ وصفحاتُ إيداعٍ بيضاءُ لا
     ترقيمَ لها — فيقفزُ الفرقُ في وسطِ الكتاب. فصار `shift` قائمةَ
     `[من أيِّ صفحةٍ مطبوعةٍ، الفرقُ]` مرتَّبةً، والرقمُ المفردُ أوّلَها.
     📊 وكلُّ حدٍّ **مقيسٌ من صورةِ الصفحةِ نفسِها** لا مقدَّرٌ. */
  function book(id, moeId, shift, grade, subject, title) {
    var sh = (typeof shift === 'number') ? [[1, shift]] : shift;
    return { id: id, kind: 'book', moeId: moeId, pdfOffset: sh[0][1], pdfShift: sh,
             grade: grade, subject: subject,
             title: title, edition: ED, year: YEAR.id, origin: 'book', seen: true };
  }
  var SOURCES = {
    a10: book('a10', 3568, 1, 10, 'lugha',   'اللغة العربية — الصف العاشر — القسم الأول'),
    /* ص٨٨ ← الورقة ٩٢ · ثمّ ص٨٩ ← الورقة ١٠٤ (غلافُ القسمِ الأوّلِ وسبعُ بيضاواتٍ بينهما) */
    a11: book('a11', 3571, [[1, 5], [89, 16]], 11, 'lugha', 'اللغة العربية — الصف الحادي عشر — القسم الأول'),
    /* ص١٣٦ ← الورقة ١٤٠ · ثمّ ص١٣٧ ← الورقة ١٥٣ */
    a12: book('a12', 3572, [[1, 5], [137, 17]], 12, 'lugha', 'اللغة العربية — الصف الثاني عشر — القسم الأول'),
    n10: book('n10', 3577, 1, 10, 'nahw',    'قواعد النحو والصرف — الصف العاشر'),
    n11: book('n11', 3578, 6, 11, 'nahw',    'قواعد النحو والصرف — الصف الحادي عشر'),
    n12: book('n12', 3579, 1, 12, 'nahw',    'قواعد النحو والصرف — الصف الثاني عشر'),
    b10: book('b10', 3574, 1, 10, 'balagha', 'فنون البلاغة — الصف العاشر'),
    b11: book('b11', 3575, 5, 11, 'balagha', 'فنون البلاغة — الصف الحادي عشر'),
    /* الوثائقُ الرسميّة — محفوظةٌ في `docs/moe/` ومحجوبةٌ عن النشر */
    plan10:   { id: 'plan10',   kind: 'plan',  grade: 10, year: YEAR.id, origin: 'moe', seen: true,
                title: 'خطة مادة اللغة العربية للصف العاشر — الفصل الأول ٢٠٢٦/٢٠٢٧ (ومعها دليل المعلم)',
                file: 'docs/moe/خطة-اللغة-العربية-الثانوية-ص10-ف1-2026-2027.pdf' },
    plan1112: { id: 'plan1112', kind: 'plan',  grade: 0,  year: YEAR.id, origin: 'moe', seen: true,
                title: 'خطة توزيع منهج اللغة العربية — الحادي عشر والثاني عشر — الفصل الأول ٢٠٢٦/٢٠٢٧',
                file: 'docs/moe/خطة-اللغة-العربية-الثانوية-ص11-ص12-ف1-2026-2027.pdf' },
    guide:    { id: 'guide',    kind: 'guide', grade: 0,  year: YEAR.id, origin: 'moe', seen: true,
                title: 'دليل معلم اللغة العربية — المرحلة الثانوية ٢٠٢٦/٢٠٢٧',
                file: 'docs/moe/خطة-اللغة-العربية-الثانوية-ص10-ف1-2026-2027.pdf' },
  };

  /* ============================================================
     المراحلُ ومداها — مصدرٌ واحدٌ (المرحلة ٩)
     ============================================================
     كانت `MARAHIL` معرَّفةً مرّتين (مدخلُ المدرسة والقلعة) وحدودُ
     الثانويّة (`10..12`) مكتوبةً في المحرّك في ستّة مواضع. فمن أراد
     إضافةَ مرحلةٍ أو نقلَ صفٍّ فمن ههنا وحدَه.
     و`hasContent`: هل لهذه المرحلة محتوًى مفرَّغٌ في المنصّة؟ (اليومَ
     الثانويّةُ وحدَها — وسائرُها سقالة). */
  var STAGES = [
    { id: 'ibtidai',    icon: '🎒', name: 'المرحلة الابتدائية', dar: 'دار المرحلة الابتدائية', from: 1,  to: 5,  accent: 'var(--k-madrasa)',
      book: 'كتبُ اللغة العربية للصفوف ١–٥ — منهج دولة الكويت', hasContent: false },
    { id: 'mutawassit', icon: '📗', name: 'المرحلة المتوسطة',   dar: 'دار المرحلة المتوسطة',   from: 6,  to: 9,  accent: 'var(--royal)',
      book: 'كتبُ اللغة العربية للصفوف ٦–٩ — منهج دولة الكويت', hasContent: false },
    { id: 'thanawi',    icon: '🎓', name: 'المرحلة الثانوية',   dar: 'دار المرحلة الثانوية',   from: 10, to: 12, accent: 'var(--gold)',
      book: 'كتبُ اللغة العربية للصفوف ١٠–١٢ — مجالاتُ المنهج الستة', hasContent: true },
  ];
  function stageOf(grade) {
    var n = +grade;
    for (var i = 0; i < STAGES.length; i++) if (n >= STAGES[i].from && n <= STAGES[i].to) return STAGES[i];
    return null;
  }
  function gradesOfStage(id) {
    var st = STAGES.filter(function (x) { return x.id === id; })[0];
    if (!st) return [];
    var out = [];
    for (var n = st.from; n <= st.to; n++) out.push(n);
    return out;
  }
  /* «للصفوف ١٠ و١١ و١٢» تُبنى من البيانات لا تُكتَب في المحرّك */
  function gradesLine(list, names) {
    var arr = (list || []).slice();
    if (!arr.length) return '';
    var txt = arr.map(function (n) { return (names && names[n]) || String(n); });
    if (txt.length === 1) return txt[0];
    return txt.slice(0, -1).join(' و') + ' و' + txt[txt.length - 1];
  }

  var SUBJECTS = [
    { id: 'lugha',   name: 'اللغة العربية (كتاب النصوص)' },
    { id: 'nahw',    name: 'النحو' },
    { id: 'sarf',    name: 'الصرف' },
    { id: 'balagha', name: 'البلاغة' },
    { id: 'fahm',    name: 'الفهم والاستيعاب' },
    { id: 'tharwa',  name: 'الثروة اللغوية' },
    { id: 'ta3bir',  name: 'التعبير الكتابي' },
    { id: 'imla',    name: 'الرسم الهجائي' },
    { id: 'hifz',    name: 'الحفظ والاستظهار' },
    { id: 'shafahi', name: 'التعبير الشفهي' },
    { id: 'qiraa',   name: 'القراءة' },
  ];

  /* ============================================================
     جسرُ المجال — مفتاحٌ واحدٌ يترجم إلى المفردات الخمس
     ============================================================
     `plan`       مفاتيحُ خطّة التوزيع (`school-plan.js MAJALAT.key`)
     `curriculum` معرّفُ المنهج (`school-curriculum.js MAJALAT_THANAWI.id`)
     `outcomes`   مجالُ دليل المعلم (`school-outcomes.js MAJALAT.id`)
     `bookSubj`   مادّةُ عرض الدرس (`mu3allim.js BOOK_SUBJ.id`)
     `subjects`   موادُّ البنك (`data/school-topics.js subject`)
     — والجسرُ من إعدادنا (تفسيرٌ لا نصٌّ رسميّ)، فهو `origin: 'ours'`. */
  /* ⚠️ **رُدَّ الجسرُ إلى تناولاتِ الدرس الستّة** (أمرُ المالك
     ٢٠٢٦-٠٩-١٠): كان ثمانيةَ مداخلَ يفرّق بين الفهمِ والثروة، ويجعل
     الحفظَ مجالًا قائمًا، ولا مدخلَ فيه للقراءةِ ولا للتقويمِ الخارجيّ
     — وذلك تفسيرٌ منّا (`origin: 'ours'`) لا نصٌّ. والنصُّ ستّة، فصار
     لكلِّ تناولٍ مدخلٌ واحدٌ يجمع ما كان مفترقًا:
       القراءةُ ← `qiraa` (ومعها `nusus` كتابَ عرضِها)
       الفهمُ  ← `fahm` + `tharwa` + `hifz` في مدخلٍ واحد
       التعبيرُ ← الكتابيُّ والشفهيُّ معًا
       التقويمُ ← الخارجيُّ والاختبارُ والمسحُ وتعميقُ المهارات
     ⛔ ولم يسقط في الضمِّ حقلٌ: `bookSubj` و`outcomes` أخذَ كلُّ مدخلٍ
     أظهرَ ما كان في فروعِه، والباقي محفوظٌ في `alsoBookSubj`. */
  var MAJAL = [
    { id: 'qiraa',   name: 'القراءة الجهرية والصامتة',           plan: ['qiraa'],   curriculum: 'majal-qiraa',   outcomes: 'shafawi', bookSubj: 'nusus',   subjects: ['qiraa'] },
    { id: 'fahm',    name: 'الفهم والاستيعاب والثروة اللغوية',   plan: ['fahm'],    curriculum: 'majal-fahm',    outcomes: 'fikri',   bookSubj: 'tharwa',  alsoBookSubj: ['nusus'], subjects: ['fahm', 'tharwa', 'hifz'] },
    { id: 'tadhawq', name: 'التذوق الفني — البلاغة',             plan: ['balagha'], curriculum: 'majal-tadhawq', outcomes: 'balagha', bookSubj: 'balagha', subjects: ['balagha'] },
    { id: 'salama',  name: 'السلامة اللغوية — النحو والصرف',     plan: ['nahw'],    curriculum: 'majal-salama',  outcomes: 'nahw',    bookSubj: 'nahw',    subjects: ['nahw', 'sarf'] },
    /* ✅ بابٌ مستقلٌّ بأمرِ المالك ٢٠٢٦-٠٩-١١ — والمصفوفةُ تعدُّه
       «سابعًا» لا فرعًا من السلامة. و`plan: ['imla']` مفتاحٌ لا وجودَ
       له في خطّةِ الثانويّ، فيسقطُ التناولُ عن ١٠–١٢ من نفسِه. */
    { id: 'imla',    name: 'الرسم الهجائي — الإملاء',            plan: ['imla'],    curriculum: 'majal-imla',    outcomes: null,      bookSubj: null,      subjects: ['imla'] },
    { id: 'ta3bir',  name: 'التلخيص والتعبير',                   plan: ['ta3beer', 'shafahi'], curriculum: 'majal-ta3bir', outcomes: 'kitabi', bookSubj: 'ta3bir', subjects: ['ta3bir', 'shafahi'] },
    { id: 'taqwim',  name: 'التقويم الخارجي',                    plan: ['kharji', 'ikhtibar', 'mash', 'ta3meeq'], curriculum: 'majal-taqweem', outcomes: null, bookSubj: null, subjects: [] },
  ];
  function majalBy(field, value) {
    for (var i = 0; i < MAJAL.length; i++) {
      var v = MAJAL[i][field];
      if (v === value || (Array.isArray(v) && v.indexOf(value) !== -1)) return MAJAL[i];
    }
    return null;
  }

  function sourceById(id) { return SOURCES[id] || null; }
  /* 📄 **ورقةُ الملفِّ من صفحةِ الكتاب** — الحاسبةُ الوحيدة، يقرؤها
     بناءُ الوصلةِ وإخراجُ الصورِ معًا فلا يفترقان. */
  function pdfPageOf(s, page) {
    if (!s || !page) return 0;
    var sh = s.pdfShift || [[1, s.pdfOffset || 0]], off = sh[0][1];
    for (var i = 0; i < sh.length; i++) if (page >= sh[i][0]) off = sh[i][1];
    return page + off;
  }
  /* وصلةُ الصفحة — البانيةُ الوحيدة */
  function pageUrl(sourceId, page) {
    var s = SOURCES[sourceId];
    if (!s || !s.moeId) return '';
    var u = LIB + s.moeId;
    if (page) u += '#page=' + pdfPageOf(s, page);
    return u;
  }

  window.FRSAN_SCHOOL_REGISTRY = {
    YEAR: YEAR, ORIGINS: ORIGINS, SOURCES: SOURCES, SUBJECTS: SUBJECTS, MAJAL: MAJAL, STAGES: STAGES,
    stageOf: stageOf, gradesOfStage: gradesOfStage, gradesLine: gradesLine,
    ORIGIN: 'ours', LIB: LIB,
    sourceById: sourceById, pageUrl: pageUrl, pdfPageOf: pdfPageOf,
    majalById: function (id) { return majalBy('id', id); },
    majalByPlanKey: function (k) { return majalBy('plan', k); },
    majalByCurriculumId: function (k) { return majalBy('curriculum', k); },
    majalByOutcomesId: function (k) { return majalBy('outcomes', k); },
    majalByBookSubj: function (k) { return majalBy('bookSubj', k); },
    subjectById: function (id) { return SUBJECTS.filter(function (s) { return s.id === id; })[0] || null; },
  };
})();
