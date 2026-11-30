/* ============================================================
   المسحُ التشخيصيُّ وجدولُ تفريغ المهارات — المرحلة الثانوية
   ============================================================
   من الوثيقتين الرسميّتين نفسِهما (راجع رأس `alsad/data/school-plan.js`):
   لكلِّ صفٍّ ثانويٍّ **ورقةُ مسحٍ تشخيصيٍّ في مهارات النحو والصرف**
   يُجريها المعلّمُ في الأسبوع الأول (نصَّت الخطّةُ على حصّةٍ لها)،
   و**جدولُ تفريغ المهارات** يُرصَد فيه لكلِّ طالبٍ إتقانُه لكلِّ مهارة.

   ⚖️ **والنصُّ ههنا منقولٌ كما هو من صور صفحاته** (٢٠٢٦-٠٩-٠٥): لا
   يُبدَّل سؤالٌ ولا يُزاد. وحيث جاء في الأصل «أخرج من الآيات الكريمة»
   والنصُّ حديثٌ شريفٌ — تُرك كما هو ونُبِّه عليه (`sic`).

   ⛔ **ولا مفتاحَ إجاباتٍ ههنا**: الوثيقةُ لم تُعطِه، ولا يُخترَع
   فيُنسَب إليها (القاعدةُ الثانية في CLAUDE.md). وبدلَه **وصلةُ
   العلاج**: كلُّ مهارةٍ تُردُّ إلى ميدانها في البنك أو بطاقتها في
   ملخّص المقرَّر، فيولِّد المعلّمُ لمن تعثَّر ورقةَ عملٍ في مهارته.
   ============================================================ */
(function () {
  'use strict';

  /* ============================================================
     ١) جداولُ تفريغ المهارات — كما في الوثيقة، مهارةً مهارة
     ============================================================ */
  /* المهارةُ كيانٌ بمعرّفٍ ثابت `S-…` — والمهارةُ الواحدة (كالاستثناء) تظهر
     في صفَّين بمعرّفٍ واحدٍ لا بنصَّين. ومع كلٍّ ما تربطه بالعلاج:
     `topic` ميدانٌ في بنك الأسئلة (تُولَّد منه ورقةُ عمل)، و`card` بطاقةٌ
     في ملخّص المقرَّر — **والوصلُ من إعدادنا** (origin: ours)، وما لا
     وصلةَ له بقي بلا `topic` ولا يُخترَع له وصلٌ كاذب. */
  /* `majal` جسرُ المجال في سجلّ الهويّات (`MAJAL.id`) — به يُعرَف أيَّ
     مجالٍ تقيس المهارة، فتُجمَع نتائجُ الفصل بالمجال لا بالاسم.
     و`origin`: `moe` لمهارات جداول التفريغ الرسميّة، و`ours` لما اشتُقَّ
     من ميادين البنك (اسمُه اسمُ الميدانِ وهو من فهرس الكتاب). */
  function SK(id, name, topic, card, majal) {
    return { id: id, name: name, topic: topic || null, card: card || null,
             majal: majal || 'salama', origin: 'moe' };
  }
  var SKILL = [
    SK('S-istithna',        'الاستثناء',                        'school-istithna',     'alsad/summaries/grade11-nahw-summary.html#s-istithna'),
    SK('S-mabni-majhul',    'المبني للمعلوم والمبني للمجهول'),
    SK('S-mujarrad-mazid',  'المجرد والمزيد'),
    SK('S-mamnu3-sarf',     'الممنوع من الصرف'),
    SK('S-i3rab-mamnu3',    'إعراب الممنوع من الصرف'),
    SK('S-mizan',           'الميزان الصرفي'),
    SK('S-madh-dhamm',      'أسلوب المدح والذم',                'school-madh-dhamm'),
    SK('S-i3rab-makhsus',   'إعراب المخصوص بالمدح والذم'),
    SK('S-ikhtisas',        'أسلوب الاختصاص'),
    SK('S-ighra-tahdhir',   'أسلوب الإغراء والتحذير'),
    SK('S-i3rab-mughra',    'إعراب المغرى به والمحذر منه'),
    SK('S-nida',            'أسلوب النداء'),
    SK('S-i3rab-munada',    'إعراب المنادى'),
    SK('S-lazim-muta3addi', 'اللازم والمتعدي',                  'school-lazim-muta3addi'),
    SK('S-maf3ool-bih',     'المفعول به وعامل نصبه',            'school-maf3ool-bih'),
    SK('S-sahih-mu3tall',   'الصحيح والمعتل'),
    SK('S-masader',         'المصادر وأنواعها',                 'school-masader-thulathi', 'alsad/summaries/grade10-nahw-summary.html#s-masdar-3'),
    SK('S-maf3ool-mutlaq',  'المفعول المطلق ونائبه',            'school-maf3ool-mutlaq'),
    SK('S-isnad-dama2ir',   'إسناد الأفعال إلى الضمائر'),
    SK('S-kana-tamm-naqis', 'الأفعال الناسخة التمام والنقصان',  'school-kana-akhawat',  'alsad/summaries/grade10-nahw-summary.html#s-kana-tamma'),
    SK('S-kada',            'كاد وأخواتها',                     'school-af3al-muqaraba', 'alsad/summaries/grade10-nahw-summary.html#s-muqaraba'),
    SK('S-hamzat-inna',     'كسر همزة إن وفتحها',               'school-inna-akhawat',  'alsad/summaries/grade10-nahw-summary.html#s-hamza'),
    SK('S-i3rab-mudari3',   'إعراب الفعل المضارع'),
    SK('S-i3rab-fa3il',     'إعراب الفاعل'),
    SK('S-na2ib-fa3il',     'نائب الفاعل'),
    SK('S-la-nafiya-jins',  'لا النافية للجنس',                 'school-la-nafiya-jins', 'alsad/summaries/grade10-nahw-summary.html#s-la-jins'),
    SK('S-huruf-jarr',      'معاني حروف الجر'),
    SK('S-ism-fa3il',       'اسم الفاعل من الثلاثي وغيره',      'school-ism-fa3il',     'alsad/summaries/grade11-nahw-summary.html#s-ism-fa3il'),
    SK('S-jarr-za2id',      'حرف الجر الزائد'),
    SK('S-idafa',           'الإضافة'),
    SK('S-qasam',           'أسلوب القسم',                       'school-qasam'),
    SK('S-tafdil',          'اسم التفضيل'),
    SK('S-zaman-makan',     'اسما الزمان والمكان'),
    SK('S-ala',             'اسم الآلة'),
    SK('S-maf3ool-feeh',    'المفعول فيه',                      'school-maf3ool-feeh',  'alsad/summaries/grade11-nahw-summary.html#s-maf3ool-feeh'),
    SK('S-hal',             'الحال',                            'school-hal',           'alsad/summaries/grade11-nahw-summary.html#s-hal'),
    SK('S-tamyeez',         'التمييز',                          'school-tamyeez',       'alsad/summaries/grade11-nahw-summary.html#s-tamyeez'),
    SK('S-adad',            'العدد',                            'school-adad',          'alsad/summaries/grade11-nahw-summary.html#s-adad-1'),
  ];

  /* ============================================================
     مهاراتُ سائرِ المجالات — **مشتقّةٌ من ميادين البنك لا مخترَعة**
     ============================================================
     جداولُ التفريغِ الرسميّةُ في النحو والصرف وحدَهما، فلا مهارةَ رسميّةً
     للبلاغة ولا للفهم ولا للثروة ولا للتعبير. ولمّا كان التشخيصُ يلزمُه
     مهارةٌ يُعلَّق عليها الدليل، اشتُقَّت لكلِّ **ميدانٍ في بنك المدرسة**
     مهارةٌ اسمُها اسمُ الميدانِ — **وهو مقروءٌ من فهرس الكتاب المقرَّر**
     (`alsad/data/school-books.js`) لا من عندنا.

     ⚖️ **والقاعدة**: لا مهارةَ بلا ميدانٍ فيه أسئلةٌ تقيسُها. فما لم يكن
     له ميدانٌ في البنك فلا مهارةَ له — ولا يُخترَع.
     ⛔ **وهذه لا تدخل جداولَ التفريغِ الرسميّة** (`SKILLS`): تلك نصُّ
     الوثيقة، وهذه أداتُنا. فإن نشرت الوزارةُ جداولَ للمجالات الأخرى
     حلَّت محلَّها بمعرّفاتٍ محفوظة.
     ============================================================ */
  function SKB(id, name, topic, majal) {
    return { id: id, name: name, topic: topic, card: null, majal: majal, origin: 'ours' };
  }
  var SKILL_BANK = [
    /* السلامة اللغويّة — ما لم يقع في جداول التفريغ */
    SKB('S-maf3ool-ma3ah',    'المفعول معه',                                        'school-maf3ool-ma3ah',    'salama'),
    SKB('S-na3t',             'التوابع: النعت الحقيقي والسببي',                      'school-na3t',             'salama'),
    SKB('S-atf',              'التوابع: العطف ومعاني حروفه',                         'school-atf',              'salama'),
    SKB('S-tawkeed',          'التوابع: التوكيد اللفظي والمعنوي',                    'school-tawkeed',          'salama'),
    SKB('S-badal',            'التوابع: البدل وأقسامه',                              'school-badal',            'salama'),
    SKB('S-asma-af3al',       'أسماء الأفعال',                                       'school-asma-af3al',       'salama'),
    SKB('S-uslub-ta3ajjub',   'أسلوب التعجب',                                        'school-uslub-ta3ajjub',   'salama'),
    SKB('S-ism-maf3ool',      'اسم المفعول: دلالته وصوغه وعمله',                     'school-ism-maf3ool',      'salama'),
    /* التذوّق الفنّيّ — البلاغة */
    SKB('S-tashbeeh',         'البيان: التشبيه — أركانه وأقسامه',                    'school-tashbeeh',         'tadhawq'),
    SKB('S-tashbeeh-aqsam',   'أقسام التشبيه: المرسل والمؤكَّد والمجمل والمفصَّل',    'school-tashbeeh-aqsam',   'tadhawq'),
    SKB('S-tashbeeh-tamthili','التشبيه التمثيلي والضمني والمقلوب',                   'school-tashbeeh-tamthili','tadhawq'),
    SKB('S-tashbeeh-aghrad',  'أغراض التشبيه وبلاغته',                               'school-tashbeeh-aghrad',  'tadhawq'),
    SKB('S-khabar-insha',     'المعاني: الخبر والإنشاء وأحوال الإسناد',              'school-khabar-insha',     'tadhawq'),
    SKB('S-khabar-adrub',     'المعاني: أضرب الخبر وأدوات التوكيد',                  'school-khabar-adrub',     'tadhawq'),
    SKB('S-jarr-zaid',        'الجرّ: الحرف الزائد ومعاني حروف الجرّ',               'school-jarr-zaid',        'salama'),
    SKB('S-ism-ala',          'اسم الآلة: صوغه وأوزانه',                             'school-ism-ala',          'salama'),
    SKB('S-ism-tafdeel',      'اسم التفضيل: صوغه وحالاته',                           'school-ism-tafdeel',      'salama'),
    SKB('S-muthanna-jam3',    'المثنّى وجمع المذكّر السالم وملحقاتهما',               'school-muthanna-jam3',    'salama'),
    SKB('S-tasweeb',          'تصويب الخطأ النحويّ',                                  'school-tasweeb',          'salama'),
    SKB('S-tasgheer',         'التصغير: أوزانه وأحكامه',                              'school-tasgheer',         'salama'),
    SKB('S-tibaq',            'البديع: الطباق والمقابلة في النصّ',                     'school-tibaq',            'tadhawq'),
    SKB('S-muhassin-lafzi',   'البديع: المحسّن اللفظيّ وأثره',                         'school-muhassin-lafzi',   'tadhawq'),
    SKB('S-tawriya',          'البديع: التورية',                                      'school-tawriya',          'tadhawq'),
    SKB('S-jumal-i3rab',      'الجمل: ما لها محلّ وما لا محلّ لها',                   'school-jumal-i3rab',      'salama'),
    SKB('S-athar-taswir',     'أثر التصوير في أداء المعنى',                           'school-athar-taswir',     'tadhawq'),
    SKB('S-bunyat-fi3l',      'بنية الفعل: الصحيح والمعتلّ والإسناد',                 'school-bunyat-fi3l',      'salama'),
    SKB('S-kinaya',           'البيان: الكناية وأقسامها',                            'school-kinaya',           'tadhawq'),
    SKB('S-isti3ara-tahweel', 'البيان: تحويل التشبيه إلى استعارة',                    'school-isti3ara-tahweel', 'tadhawq'),
    SKB('S-muhassinat',       'البديع: الطباق والمقابلة والجناس والسجع',              'school-muhassinat',       'tadhawq'),
    SKB('S-iqtibas',          'البديع: الاقتباس',                                     'school-iqtibas',          'tadhawq'),
    SKB('S-qasr',             'المعاني: القصر وطرقه',                                'school-qasr',             'tadhawq'),
    SKB('S-eejaz',            'المعاني: الإيجاز بقصر وبحذف',                         'school-eejaz',            'tadhawq'),
    SKB('S-itnab',            'المعاني: الإطناب ومواضعه',                            'school-itnab',            'tadhawq'),
    SKB('S-musawat',          'المعاني: المساواة',                                   'school-musawat',          'tadhawq'),
    SKB('S-khabar-suwar',     'المعاني: الصور التركيبية لجملة الخبر',                'school-khabar-suwar',     'tadhawq'),
    SKB('S-khabar-aghrad',    'المعاني: أغراض الخبر الأصلية والبلاغية',              'school-khabar-aghrad',    'tadhawq'),
    SKB('S-khabar-khuruj',    'المعاني: خروج الخبر عن مقتضى الظاهر',                 'school-khabar-khuruj',    'tadhawq'),
    SKB('S-amr-nahy',         'المعاني: الإنشاء الطلبي — الأمر والنهي',              'school-amr-nahy',         'tadhawq'),
    SKB('S-nida-istifham',    'المعاني: الإنشاء الطلبي — الاستفهام والنداء والتمني', 'school-nida-istifham',    'tadhawq'),
    /* التعبير الكتابيّ */
    SKB('S-ta3bir-maqal',     'التعبير: المقال',                                     'school-ta3bir-maqal',     'ta3bir'),
    SKB('S-ta3bir-qissa',     'التعبير: القصة القصيرة',                              'school-ta3bir-qissa',     'ta3bir'),
    SKB('S-ta3bir-talkhees',  'التعبير: التلخيص',                                    'school-ta3bir-talkhees',  'ta3bir'),
    /* الثروة اللغويّة */
    SKB('S-tharwa-taraduf',   'الثروة: الترادف في سياق النصّ',                        'school-tharwa-taraduf',   'fahm'),
    SKB('S-tharwa-jam3',      'الثروة: المفرد والجمع',                               'school-tharwa-jam3',      'fahm'),
    SKB('S-tharwa-siyaq',     'الثروة: المعنى السياقيّ',                              'school-tharwa-siyaq',     'fahm'),
    SKB('S-tharwa-tasrif',    'الثروة: التصريف',                                     'school-tharwa-tasrif',    'fahm'),
    /* الفهم والاستيعاب · الحفظ */
    /* ⚖️ مهارةٌ واحدةٌ بعد دمجِ الميدانَين (أمرُ المالك ٢٠٢٦-٠٩-٠٩):
       كانتا مهارتَين على ميدانَين، فلمّا صار الميدانُ واحدًا صارتا
       تقيسان من بئرٍ واحدةٍ باسمَين — والقديمُ يُفهَم بـ`SKILL_ALIAS`
       فلا تَيتَم أدلّةٌ فُرِّغت على المهارةِ المحذوفة. */
    SKB('S-fahm-nass',        'الفهم والاستيعاب: مدخلُ النصِّ ومتنُه',                  'school-fahm-nass',        'fahm'),
    SKB('S-hifz-nusus',       'الحفظ: النصوص المقرَّر حفظُها',                         'school-hifz-nusus',       'fahm'),
  ];
  var ALL_SKILLS = SKILL.concat(SKILL_BANK);

  /* عتباتُ تجميعِ المجموعات — **في البيانات لا في المحرّك**، فيبدّلها
     المالكُ بلا شيفرة. `jama3i` نسبةٌ من طلّاب الفصل، و`saghira` عدد. */
  var THRESHOLDS = {
    jama3i: 0.5,      // نصفُ الفصلِ فأكثر ← علاجٌ جماعيّ
    saghira: 3,       // ثلاثةٌ فأكثر ← مجموعةٌ صغيرة
    minEvidence: 3,   // ما دونه «مبدئيّ» لا يُبنى عليه حكمٌ فرديّ
    weights: { mash: 2, reassess: 1.5, exam: 1, sheet: 1 },
  };

  /* أسماءٌ قديمةٌ لمهاراتٍ دُمِجت — تُفهَم ولا تُعرَض */
  var SKILL_ALIAS = { 'S-fahm-madkhal': 'S-fahm-nass' };
  function skillById(id) {
    var key = SKILL_ALIAS[id] || id;
    for (var i = 0; i < ALL_SKILLS.length; i++) if (ALL_SKILLS[i].id === key) return ALL_SKILLS[i];
    return null;
  }

  /* جداولُ التفريغ كما في الوثيقة: ترتيبُ مهارات كلِّ صفٍّ — إحالاتٌ لا نسخ */
  var SKILLS = {
    10: ['S-istithna', 'S-mabni-majhul', 'S-mujarrad-mazid', 'S-mamnu3-sarf', 'S-i3rab-mamnu3', 'S-mizan',
         'S-madh-dhamm', 'S-i3rab-makhsus', 'S-ikhtisas', 'S-ighra-tahdhir', 'S-i3rab-mughra', 'S-nida', 'S-i3rab-munada'],
    11: ['S-lazim-muta3addi', 'S-maf3ool-bih', 'S-sahih-mu3tall', 'S-masader', 'S-maf3ool-mutlaq', 'S-isnad-dama2ir',
         'S-kana-tamm-naqis', 'S-kada', 'S-hamzat-inna', 'S-i3rab-mudari3', 'S-i3rab-fa3il', 'S-na2ib-fa3il', 'S-la-nafiya-jins'],
    12: ['S-huruf-jarr', 'S-ism-fa3il', 'S-jarr-za2id', 'S-idafa', 'S-qasam', 'S-tafdil', 'S-zaman-makan',
         'S-ala', 'S-maf3ool-feeh', 'S-hal', 'S-tamyeez', 'S-adad', 'S-istithna'],
  };

  /* ============================================================
     ٢) أوراقُ المسح — نصُّها كما في الوثيقة
     ============================================================
     `t` نصُّ صدر الورقة · `items` الأسئلةُ بترقيمها · و`sub` فروعُها.
     و`blank` سطورٌ للإجابة، و`choices` بدائلُ الاختيار من متعدّد.

     ⚖️ **و`skills` وصلٌ منّا لا نصٌّ رسميّ** (`origin: 'ours'`): ترتيبُ
     أسئلةِ الورقةِ الرسميّةِ يطابقُ ترتيبَ جدولِ التفريغِ الرسميِّ سؤالًا
     بمهارة، فالوصلُ **قراءةٌ في الوثيقتين** لا اجتهادٌ حرّ. وقد قوبِلَت
     الورقةُ بجدولها في الصفوف الثلاثة **فطابقتْ ثلاثَ عشرةَ بثلاثَ عشرة**
     بلا زيادةٍ ولا نقصان — ويحرسُه `test-alsad.js`.
     ▸ الفرعُ يحمل مهارتَه (`{ t, skills }`)، والسؤالُ الأمُّ يحملها إن لم
       تكن له فروعٌ مستقلّةُ المهارة. ونصُّ السؤال **لا يُمسّ**.
     ============================================================ */
  function Q(n, q, o) { o = o || {}; o.n = n; o.q = q; return o; }

  var SURVEYS = {
    10: {
      title: 'المسح التشخيصي للصف العاشر في مهارات (النحو والصرف)',
      year: '٢٠٢٦/٢٠٢٧م',
      text: 'قال رسول الله ﷺ: «إن الله خيَّر عبدًا بين الدنيا وبين ما عنده فاختارَ ذلك العبدُ ما عند الله»، قال (أي راوي الحديث): فبكى أبو بكر… فقال رسول الله ﷺ: «إن مِنْ أَمَنِّ الناس عليَّ في صحبته وماله أبا بكر… لا يَبْقَيَنَّ في المسجد بابٌ إلا سُدَّ إلا بابَ أبي بكر».',
      items: [
        Q('١', 'أخرج من الآيات الكريمة السابقة ما يأتي:', { sic: 'كذا في الأصل: «الآيات» والنصُّ حديثٌ شريف', sub: [
          { t: 'أ — مستثنًى: ……… واضبطه: ……… وعلِّل سبب الضبط: ………', skills: ['S-istithna'] },
          { t: 'ب — فعلًا مبنيًّا للمجهول: ………', skills: ['S-mabni-majhul'] },
          { t: 'ج — فعلًا مجرَّدًا: ……… وفعلًا مزيدًا: ……… وبيِّن أحرف الزيادة: ………', skills: ['S-mujarrad-mazid'] },
        ] }),
        Q('٢', 'حدِّد في العبارة التالية كلَّ ممنوعٍ من الصرف، وبيِّن سبب المنع:', { skills: ['S-mamnu3-sarf'], quote: 'فتح عقبةُ بن نافع ﷺ مدائنَ كثيرةً، واستعان في فتحها بأحسنِ خططٍ.' }),
        Q('٣', 'اجعل كلمة (أقاويل) مجرورةً بالكسرة مرّةً وبالفتحة مرّةً أخرى في جملتين من إنشائك.', { skills: ['S-i3rab-mamnu3'], open: true }),
        Q('٤', 'زِنْ بالميزان الصرفيّ الكلمات الآتية:', { skills: ['S-mizan'], fill: ['استقبال', 'صِلْ', 'درهم'] }),
        Q('٥', 'ذُمَّ (الكذب) في أسلوب ذمٍّ من إنشائك.', { skills: ['S-madh-dhamm'], open: true }),
        Q('٦', 'ضع خطًّا تحت المكمِّل الصحيح لكلٍّ مما يأتي:', { sub: [
          { t: 'أ — الإعراب الصحيح لكلمة (الوفاء) في جملة: (نِعمَ خُلُقًا الوفاءُ):', skills: ['S-i3rab-makhsus'] },
        ], sub2Skills: ['S-ikhtisas'], choices: [
          ['خبر لمبتدأ محذوف', 'فاعل للفعل نِعمَ', 'نعت مرفوع', 'نائب فاعل'],
          ['طالبات', 'طالباتِ العلم', 'الطالباتُ', 'طالباتُ العلم'],
        ], sub2: 'ب — المكمِّل الصحيح باسمٍ مخصوصٍ في جملة: (أنتنَّ ……… — حريصاتٌ على الانتفاع بالوقت):' }),
        Q('٧', 'حُثَّ أخاك على الصلاة في وقتها، مستخدمًا أسلوب إغراءٍ في صورتين مختلفتين من إنشائك.', { skills: ['S-ighra-tahdhir'], open: true, sub: [
          { t: '— أكمل فراغ الجملة التالية بكلمةٍ مضبوطةٍ لتكوِّن أسلوب تحذير: إيَّاك ………؛ فإنه بئس الصفة.', skills: ['S-i3rab-mughra'] },
        ] }),
        Q('٨', 'املأ كلَّ فراغٍ مما يلي وفق المطلوب بين قوسين:', { sub: [
          { t: '— يا ……… اتّحدوا. (منادى نكرة مقصودة)', skills: ['S-nida'] },
          { t: '— أيا ……… لا تُقصِّرْ في حقِّه. (منادى شبيه بالمضاف)', skills: ['S-nida'] },
        ] }),
        Q('٩', 'اختر الضبط الصحيح للمنادى في الجملة الآتية: يا ……… العزِّ سيري واسعدي.', { skills: ['S-i3rab-munada'], choices: [['كويتُ', 'كويتَ', 'كويتِ', 'كويتًا']] }),
      ],
    },

    11: {
      title: 'المسح التشخيصي للصف الحادي عشر في مهارات (النحو والصرف)',
      year: '٢٠٢٦/٢٠٢٧م',
      text: 'قال رسولُ الله ﷺ: «لا تَحاسَدُوا، ولا تَناجَشُوا، ولا تَباغَضُوا، ولا تَدابَرُوا، ولا يَبِعْ بعضُكم على بيعِ بعضٍ، وكونوا عبادَ الله إخوانًا، المسلمُ أخو المسلمِ: لا يَظلِمُه، ولا يَحقِرُه، ولا يَخذُلُه…».',
      items: [
        Q('١', 'أخرِجْ من الحديث الشريف ما يأتي:', { sub: [
          { t: 'أ — فعلًا لازمًا: ………',     skills: ['S-lazim-muta3addi'] },
          { t: 'ب — فعلًا متعدِّيًا: ………',  skills: ['S-lazim-muta3addi'] },
          { t: 'ج — مفعولًا به: ………',      skills: ['S-maf3ool-bih'] },
          { t: 'د — عامل نصبه: ………',       skills: ['S-maf3ool-bih'] },
          { t: 'هـ — فعلًا صحيحًا: ………',   skills: ['S-sahih-mu3tall'] },
          { t: 'ز — فعلًا معتلًّا: ………',    skills: ['S-sahih-mu3tall'] },
          { t: 'ح — مصدرًا: ………',          skills: ['S-masader'] },
          { t: 'ط — فعله: ………',            skills: ['S-masader'] },
        ] }),
        Q('٢', 'أكمل الجمل التالية بما هو مطلوبٌ بين قوسين:', { sub: [
          { t: 'أ — ابتهجتُ لرؤية صديقي ……… (مفعول مطلق مؤكِّد للفعل)', skills: ['S-maf3ool-mutlaq'] },
          { t: 'ب — أحببتُ وطني ……… (نائب عن المفعول المطلق)',          skills: ['S-maf3ool-mutlaq'] },
          { t: 'ج — يشجِّع المعلمُ طلابه على ……… الإبداعي. (مصدر لفعل رباعي)', skills: ['S-masader'] },
        ] }),
        Q('٣', 'اجعل المبتدأ في العبارة التالية لجمع المذكر مرّةً وجمع المؤنث مرّةً أخرى، وغيِّر ما يلزم:', { skills: ['S-isnad-dama2ir'], quote: 'المؤمن عمل المعروف، وسعى بالخير، ومدَّ يده للمحتاج.', sub: ['— جمع المذكر: ………', '— جمع المؤنث: ………'] }),
        Q('٤', 'ضع (ناقص — تام) لتميِّز كلَّ فعلٍ في الجملتين الآتيتين:', { skills: ['S-kana-tamm-naqis'], sub: [
          '— صار الأمرُ إلى الرجل الحكيم. (………)',
          '— صار المجتهدُ ذا مكانةٍ بين زملائه. (………)',
        ] }),
        Q('٥', 'صوِّبِ الخطأ في كلِّ عبارةٍ مما يأتي:', { sub: [
          { t: 'أ — حرى الطبيبُ يعالج المرضى.',            skills: ['S-kada'] },
          { t: 'ب — اعتقادي إنَّك صادقٌ في كلامك.',          skills: ['S-hamzat-inna'] },
          { t: 'ج — لا ترضى بغير العربية في حديثك.',        skills: ['S-i3rab-mudari3'] },
          { t: 'د — سُئلَ الطالبَين عن الإجابة الصحيحة.',    skills: ['S-na2ib-fa3il'] },
        ] }),
        Q('٦', '(واجب التذكير — واجب التأنيث — جائز التذكير والتأنيث) أمام كلِّ فعلٍ في الجمل الآتية:', { skills: ['S-i3rab-fa3il'], sub: [
          '— نجحت بعد محاولاتٍ فاطمةُ. (………)',
          '— البهجةُ تملأ النفوسَ المتفائلة. (………)',
          '— يُعدُّ المجتهدُ دروسَه في البيت. (………)',
        ] }),
        Q('٧', 'أعِدْ كتابة الجملة السابقة مستخدمًا (لا) النافية للجنس واضبط اسمها وخبرها.', { skills: ['S-la-nafiya-jins'], quote: '(رجل العلم لا يكون مذمومًا).', open: true }),
      ],
    },

    12: {
      title: 'المسح التشخيصي للصف الثاني عشر في مهارات (النحو والصرف)',
      year: '٢٠٢٦/٢٠٢٧م',
      text: 'قال تعالى: ﴿وسارِعوا إلى مغفرةٍ من ربِّكم وجنَّةٍ عرضُها السماواتُ والأرضُ أُعِدَّت للمتَّقين ﴿١٣٣﴾ الذين يُنفِقون في السرّاء والضرّاء والكاظمين الغيظَ والعافينَ عن الناس واللهُ يحبُّ المحسنين ﴿١٣٤﴾﴾.',
      items: [
        Q('١', 'أخرِجْ من الآيات الكريمة السابقة ما يأتي:', { sub: [
          { t: 'أ — حرف جرٍّ يفيد المجاوزة: ………',                        skills: ['S-huruf-jarr'] },
          { t: 'ب — حرف جرٍّ يفيد الظرفيّة المجازيّة: ………',               skills: ['S-huruf-jarr'] },
          { t: 'ج — اسم فاعلٍ من فعلٍ ثلاثيّ: ……… د — بيِّن فعله: ………',   skills: ['S-ism-fa3il'] },
          { t: 'هـ — اسم فاعلٍ من فعلٍ غير ثلاثيّ: ……… و — بيِّن فعله: ………', skills: ['S-ism-fa3il'] },
        ] }),
        Q('٢', 'حدِّد حرف الجرِّ الزائد فيما يلي، ثمّ أعرِبِ الاسم بعده:', { skills: ['S-jarr-za2id'], quote: 'كفى بالعلمِ في الظلمات نورًا يبيِّن لنا الأمورَ.' }),
        Q('٣', 'اجعل كلمة (معلمون) مضافًا في جملةٍ من تعبيرك واحذف ما تقتضيه الإضافة.', { skills: ['S-idafa'], open: true }),
        Q('٤', 'ميِّزِ القسم الصريح من غير الصريح فيما يلي، وبيِّن جواب القسم:', { skills: ['S-qasam'], sub: [
          'قال تعالى: ﴿والنجمِ إذا هوى * ما ضلَّ صاحبُكم وما غوى﴾ — نوع القسم: ……… جواب القسم: ………',
          'قال تعالى: ﴿إذا جاءك المنافقون قالوا نشهدُ إنَّك لرسولُ الله﴾ — نوع القسم: ……… جواب القسم: ………',
        ] }),
        Q('٥', 'اختر المكمِّل الصحيح مما يلي بوضع خطٍّ تحته — الجملة التي تشتمل على اسم تفضيلٍ بصورةٍ صحيحةٍ هي:', {
          skills: ['S-tafdil'], choices: [['المجتهدان هما الفضليان بين الطلاب', 'المجتهدان هما الأفضل بين الطلاب', 'المجتهدان هما الفاضلان بين الطلاب', 'المجتهدان هما الأفضلان بين الطلاب']] }),
        Q('٦', 'وظِّفِ الفعل (خرج) في جملتين بحيث يكون في الأولى اسم زمانٍ وفي الثانية اسم مكان.', { skills: ['S-zaman-makan'], open: true, sub: ['— اسم زمان: ………', '— اسم مكان: ………'] }),
        Q('٧', 'أكمل الجملة التالية باسم آلةٍ مناسب، واكتب وزنه:', { skills: ['S-ala'], sub: ['— أشعلتُ ……… في يومٍ باردٍ، ووزنها: ………'] }),
        Q('٨', 'املأ كلَّ فراغٍ في العبارة التالية بظرفٍ واضبطه:', { skills: ['S-maf3ool-feeh'], sub: ['— زرتُ صديقي ……… على الرغم من أنّي لم أزُرْه في ذلك الوقت ………'] }),
        Q('٩', 'حوِّلِ الحال المفردة إلى حالٍ جملةٍ فيما يأتي:', { skills: ['S-hal'], quote: 'دعا العبدُ ربَّه ساجدًا.' }),
        Q('١٠', 'اختر المكمِّل الصحيح من بين البدائل التالية بوضع خطٍّ تحته — الجملة التي تشتمل على تمييزٍ ملفوظٍ في الجمل التالية:', {
          skills: ['S-tamyeez'], choices: [['الكويت أكثر الدول أمنًا', 'زرعنا الحديقة أشجارًا', 'حسُنَ المسلمُ خُلُقًا', 'اشتريت جرامًا ذهبًا']] }),
        Q('١١', 'حوِّلِ الأرقام التالية (١١ — ٣ — ١٩) إلى ألفاظٍ عربيّةٍ، وضعها بالترتيب في فراغات العبارة الآتية:', {
          skills: ['S-adad'], quote: 'شاركتُ في المسابقات الرياضية ……… متسابقًا، في ……… لعبات، وحكَّمَ البطولةَ ……… حكمًا.' }),
        Q('١٢', 'أكمل الجملة التالية بمستثنًى، واضبطه بكلِّ وجهٍ ممكن، مع بيان السبب:', {
          skills: ['S-istithna'], quote: 'ما حضر الندوةَ من الشعراء إلا ……… / ………', sub: ['السبب: ………'] }),
      ],
    },
  };

  /* مهاراتُ ورقةِ صفٍّ — مستخرَجةٌ من بنودِها لا مكتوبةٌ مرّتين */
  function surveySkills(grade) {
    var sv = SURVEYS[+grade]; if (!sv) return [];
    var seen = {}, out = [];
    function take(list) { (list || []).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } }); }
    sv.items.forEach(function (it) {
      take(it.skills);
      (it.sub || []).forEach(function (x) { if (x && x.skills) take(x.skills); });
      take(it.sub2Skills);
    });
    return out;
  }
  /* بنودُ الورقةِ مسطَّحةً: لكلِّ بندٍ نصُّه ومهاراتُه — تُبنى منها لقطةُ التشخيص */
  function surveyItems(grade) {
    var sv = SURVEYS[+grade]; if (!sv) return [];
    var out = [];
    sv.items.forEach(function (it) {
      var subs = (it.sub || []).filter(function (x) { return x && x.skills && x.skills.length; });
      if (it.skills && it.skills.length) out.push({ n: it.n, text: it.q, skills: it.skills.slice() });
      subs.forEach(function (x, i) {
        out.push({ n: it.n + (subs.length > 1 || !it.skills ? '-' + (i + 1) : ''), text: x.t, skills: x.skills.slice() });
      });
      if (it.sub2Skills && it.sub2Skills.length) out.push({ n: it.n + '-٢', text: it.sub2 || '', skills: it.sub2Skills.slice() });
    });
    return out;
  }
  /* المهاراتُ بمجالها — لتجميعِ نتيجةِ الفصلِ بالمجالِ لا بالاسم */
  function skillsOfMajal(id) { return ALL_SKILLS.filter(function (x) { return x.majal === id; }); }

  window.FRSAN_SCHOOL_DIAGNOSTIC = {
    SOURCE: {
      body: 'وزارة التربية — إدارة التوجيه الفني للغة العربية',
      note: 'أوراقُ المسح وجداولُ التفريغ منقولةٌ من صور صفحاتها (٢٠٢٦-٠٩-٠٥)، ولا مفتاحَ إجاباتٍ في الأصل.',
      seen: true,
    },
    YEAR: '2026-2027', ORIGIN: 'moe', SOURCES: ['plan10', 'plan1112'],
    SKILL: SKILL, SKILL_BANK: SKILL_BANK, ALL_SKILLS: ALL_SKILLS,
    SKILLS: SKILLS, SURVEYS: SURVEYS, THRESHOLDS: THRESHOLDS,
    SKILL_ALIAS: SKILL_ALIAS, skillById: skillById,
    skillsFor: function (grade) { return (SKILLS[+grade] || []).map(skillById).filter(Boolean); },
    surveyFor: function (grade) { return SURVEYS[+grade] || null; },
    surveySkills: surveySkills, surveyItems: surveyItems, skillsOfMajal: skillsOfMajal,
    /* مهاراتُ صفٍّ للتشخيصِ من البنك: الرسميّةُ ومهاراتُ ميادينِه معًا */
    bankSkills: function () { return SKILL_BANK.slice(); },
    /* العلاجُ صفةٌ في المهارة نفسِها — لا جدولٌ مفتاحُه نصٌّ */
    remedyFor: function (id) { var s = skillById(id); return s && (s.topic || s.card) ? { topic: s.topic, card: s.card, origin: 'ours' } : null; },
  };
})();
