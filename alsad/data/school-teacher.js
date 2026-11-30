/* ============================================================
   سجلُّ المنصّة المدرسيّة — العامُ الدراسيُّ وأدواتُ المعلّم
   ============================================================
   المنصّةُ المدرسيّةُ (alsad.html) **تُحدَّث كلَّ عامٍ دراسيّ** على
   المنهج الحاليّ لدولة الكويت. وكلُّ ما يتبدّل سنويًّا في **ملفّات
   البيانات** (`alsad/data/*` وما يُذكَر أدناه) — فتبديلُ المنهج لا يقترب
   من بنوك العلوم ولا من محرّك اللوحة (الثابت ٨).

   ⚑ **وسجلُّ الهويّات** (`alsad/data/school-registry.js`، المرحلةُ ١ من
   `ARCHITECTURE_MASTER_PLAN.md`، ٢٠٢٦-٠٩-٠٥) هو مصدرُ السنة والكتب
   وجسرِ المجال؛ و`YEAR` أدناه إحالةٌ إليه لا نسخة. والدرسُ بمعرّفٍ ثابتٍ
   في الخطّة (`L-…`)، والناتجُ (`O-…`) والمهارةُ (`S-…`) كذلك — وبها
   تُربَط الحلولُ والنصوصُ واختيارُ المعلّم. والقائمةُ القديمةُ أدناه
   («خمسة ملفّات») تُقرأ على أنّها ملفّاتُ البيانات الرئيسة لا حصرًا:

     ١) هذا الملفُّ           — العامُ الدراسيُّ، وبنيةُ دفتر التحضير،
                                 وروابطُ نسخِ الدفاتر، وتفصيلُ الدروس.
     ٢) alsad/data/school-curriculum.js — الفصولُ والمجالاتُ والتناولات.
     ٣) data/school-topics.js     — ميادينُ الصفوف.
     ٤) content/school.xlsx       — الأسئلة ← banks/madrasa*.js (مولَّد).
     ٥) alsad/data/school-books.js      — الكتبُ المدرسيّةُ وحلولُ تمارينها.
     ٦) alsad/data/school-plan.js       — **خطّةُ توزيع المنهج الرسميّة**
                                 (٢٠٢٦-٠٩-٠٥): الأسابيعُ والحصصُ
                                 والنطاقاتُ وما نُصَّ على أنّه غيرُ
                                 مقرَّر، والأهدافُ ومعجمُ الثروة.

   ⚑ **وصل المعتمَدُ** (٢٠٢٦-٠٩-٠٥): زوّدنا المالكُ بخطّة توزيع المنهج
   ودليلِ معلّم المرحلة الثانوية من وزارة التربية، فبُني منهما
   `alsad/data/school-plan.js`، وصارت **بنيةُ دفتر التحضير أدناه نموذجَ
   الدليل نفسِه** (ترويسةٌ ثمّ خطواتُ أسلوب الأداء المقترَح)، و**عددُ
   الحصص يُقرأ من الخطّة** لا يُخترَع. وما بقي من `LESSONS` فهرسُ
   الكتب — مرجعُ الصفحات والدروس.
   ============================================================ */
(function () {
  window.FRSAN_SCHOOL = {
    /* العامُ الدراسيُّ الجاري — يُعرَض في مدخل المنصّة المدرسيّة وعلى
       كلِّ ورقةٍ يولّدها ركنُ المعلم. */
    YEAR: (window.FRSAN_SCHOOL_REGISTRY || {}).YEAR || { id: '', label: '' },   // مصدرُها سجلُّ الهويّات (school-registry.js)

    /* اسمُ الإدارة والمدرسة يُملآن على الورقة من المعلّم نفسِه — لا يُثبَّت
       ههنا اسمٌ لأنّ المنصّةَ لمدارسَ كثيرة. */

    /* ============================================================
       دفتر التحضير — **نموذجُ دليل المعلم المعتمَد**
       ============================================================
       من «دليل معلّم اللغة العربية — المرحلة الثانوية (الصف العاشر)
       ٢٠٢٦–٢٠٢٧»، صفحتا «الإعداد الذهنيّ والكتابيّ» و«نموذج إعداد
       درس»: ترويسةٌ (تُملأ من السجلّات) ثمّ **أسلوبُ الأداء المقترَح**
       خطوةً خطوة. وكان ما ههنا قبلَه سقالةً على الكفايات، فاستُبدل
       بالمعتمَد (٢٠٢٦-٠٩-٠٥).

       وبنيةُ الحصّة الزمنيّةُ في الدليل (٤٨ دقيقة) في
       `FRSAN_SCHOOL_PLAN.HISSA`، وتُطبَع مع الدفتر. */
    PREP_FIELDS: [
      { id: 'qeema',     name: 'القيمة المستهدَفة',        rows: 1 },
      { id: 'tanawol',   name: 'التناوُل',                 rows: 1 },
      { id: 'masader',   name: 'مصادر التعلّم',            rows: 2 },
      { id: 'istratijiat', name: 'الاستراتيجيّات المتَّبعة', rows: 2 },
      { id: 'wqfa',      name: 'الوقفة العلاجيّة',         rows: 2 },
      { id: 'tamhid',    name: 'التمهيد',                  rows: 3 },
      { id: 'qiraa',     name: 'القراءة',                  rows: 2 },
      { id: 'nawatij',   name: 'نواتجُ التعلّم المستهدَفة', rows: 4 },
      { id: 'munaqasha', name: 'المناقشةُ والتدريب',       rows: 5 },
      { id: 'taqwim',    name: 'التقويم',                  rows: 3 },
      { id: 'wajib',     name: 'الواجبُ المنزليُّ / التكليف', rows: 2 },
    ],

    /* ============================================================
       تفصيلُ الدروس — يُملأ من توصيف المقرَّر (فارغٌ اليوم)
       ============================================================
       المفتاح: 'g<الصف>-<الفصل>' مثل 'g10-s1'. والقيمةُ وحداتٌ وفي
       كلِّ وحدةٍ دروسٌ، ولكلِّ درسٍ مجالُه (majal من مجالات
       school-curriculum.js) وحصصُه. فإذا امتلأ صفٌّ وُلِّد دفترُه من
       الدروس نفسِها؛ وما لم يمتلئ وُلِّد من مجالات المنهج، درسًا
       لكلِّ مجال — سقالةً يعرفها المعلّم.

       LESSONS['g10-s1'] = {
         units: [
           { name: 'الوحدة الأولى: …', lessons: [
             { name: 'الدرس الأوّل: …', majal: 'majal-fahm', hisas: 2, pages: '٨–١٢' },
           ] },
         ],
       }; */
    /* ============================================================
       دروسُ الفصل — مقروءةٌ من فهارس الكتب المدرسيّة
       ============================================================
       ⚠️ **الوحدةُ والدرسُ ورقمُ الصفحة منقولةٌ من فهرس («المحتوى») كلِّ
       كتابٍ من نسخة وزارة التربية للعام ٢٠٢٦/٢٠٢٧** — قُرئت من صور
       صفحات الفهارس نفسِها، ومواضعُها في `alsad/data/school-books.js`
       (`moeId` و`tocPage`). و`book` ههنا رقمُ الكتاب في مكتبة الطالب.

       ⚠️ و`majal` **تصنيفُنا نحن لا لفظُ الكتاب**: المنصّةُ تعرض
       المجالاتِ الستّةَ الثابتة، فرُدَّ كلُّ درسٍ إلى أقربها — درسُ
       «المعجم والدلالة» إلى الثروة اللغوية، و«التعبير والإنشاء» إلى
       التعبير، وكتابُ النحو كلُّه إلى السلامة اللغوية، وكتابُ البلاغة
       إلى التذوق الفني، والنصوصُ الشعريّةُ إلى الحفظ والاستظهار.
       فمن خالف في ردٍّ منها بدّله ههنا ولا يمسُّ سواه.

       ⚑ و`hisas` (عددُ الحصص) **ليست ههنا**: مكانُها خطّةُ التوزيع
       الرسميّة (`alsad/data/school-plan.js`) لأنّها بالأسبوع لا بالدرس —
       ودفترُ التحضير يقرؤها منها.

       ⛔ و`excluded: true` وسمُ ما **نصَّت الخطّةُ على أنّه غيرُ
       مقرَّر**: يبقى في الفهرس لأنّه في الكتاب، ولا يدخل تدريبًا ولا
       تقويمًا ولا شريحةً ولا ورقةَ عمل.

       والفصلُ الثاني (`-s2`) لم يُفتَحْ بعدُ: كتبُه لم تُرفَعْ إلى
       مكتبة الطالب حتى تاريخه، فلا يُوضَع مكانَها شيء.
       ============================================================ */
    LESSONS: {
      'g10-s1': { units: [
        { name: 'الموضوع الأول: آيات من سورة القصص (ص ١٧)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '19' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '21' },
          { name: 'الدرس الثالث — المعجم والدلالة', majal: 'majal-fahm', pages: '23' },
          { name: 'الدرس الرابع — البناء اللغوي وجماليات النص', majal: 'majal-salama', pages: '25' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '27' },
          { name: 'الدرس السادس — التعبير والإنشاء (تدريب)', majal: 'majal-ta3bir', pages: '28' },
          { name: 'الدرس السابع — التعبير والإنشاء (تطبيق)', majal: 'majal-ta3bir', pages: '33' },
        ] },
        { name: 'الموضوع الثاني: قصيدة «المجد لمن يغامر» (ص ٣٩)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '41' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '43' },
          { name: 'الدرس الثالث — البناء الفكري، والمعجم والدلالة', majal: 'majal-fahm', pages: '46' },
          { name: 'الدرس الرابع — البناء اللغوي وجماليات النص', majal: 'majal-salama', pages: '48' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '50' },
          { name: 'الدرس السادس — التعبير والإنشاء (تدريب)', majal: 'majal-ta3bir', pages: '52' },
          { name: 'الدرس السابع — التعبير والإنشاء (تطبيق)', majal: 'majal-ta3bir', pages: '56' },
        ] },
        { name: 'الموضوع الثالث: وصية ولي لولدي (ص ٦١)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '64' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '66' },
          { name: 'الدرس الثالث — المعجم والدلالة', majal: 'majal-fahm', pages: '68' },
          { name: 'الدرس الرابع — البناء اللغوي وجماليات النص', majal: 'majal-salama', pages: '70' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '72' },
          { name: 'الدرس السادس — التعبير والإنشاء (تدريب)', majal: 'majal-ta3bir', pages: '73' },
          { name: 'الدرس السابع — التعبير والإنشاء (تطبيق) + التلخيص', majal: 'majal-ta3bir', pages: '75' },
        ] },
        { name: 'الموضوع الرابع: قصيدة «بلاد الهولو» — محمد الفايز (ص ٨١)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '83' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '85' },
          { name: 'الدرس الثالث — البناء الفكري، والمعجم والدلالة', majal: 'majal-fahm', pages: '87' },
          { name: 'الدرس الرابع — البناء اللغوي، وجماليات النص', majal: 'majal-salama', pages: '89' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '92' },
          { name: 'الدرس السادس — التعبير والإنشاء (تدريب)', majal: 'majal-ta3bir', pages: '94' },
          { name: 'الدرس السابع — التعبير والإنشاء (تطبيق) + التلخيص', majal: 'majal-ta3bir', pages: '98' },
        ] },
        { name: 'الموضوع الخامس: مرثية أبي ذؤيب (ص ١٠٣)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '105' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '107' },
          { name: 'الدرس الثالث — البناء الفكري، والمعجم والدلالة', majal: 'majal-fahm', pages: '109' },
          { name: 'الدرس الرابع — البناء اللغوي، وجماليات النص', majal: 'majal-salama', pages: '112' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '114' },
          { name: 'الدرس السادس — التعبير والإنشاء (تدريب)', majal: 'majal-ta3bir', pages: '116' },
          { name: 'الدرس السابع — التعبير والإنشاء (تطبيق) + التلخيص', majal: 'majal-ta3bir', pages: '118' },
        ] },
        { name: 'الموضوع السادس: من أخبار فرسان العرب (ص ١٢٣)', book: 3568, lessons: [
          { name: 'الدرس الأول — البناء الفكري', majal: 'majal-fahm', pages: '127' },
          { name: 'الدرس الثاني — البناء الفكري', majal: 'majal-fahm', pages: '129' },
          { name: 'الدرس الثالث — المعجم والدلالة', majal: 'majal-fahm', pages: '131' },
          { name: 'الدرس الرابع — البناء اللغوي وجماليات النص', majal: 'majal-salama', pages: '132' },
          { name: 'الدرس الخامس — التدريب', majal: 'majal-fahm', pages: '133' },
        ] },
        { name: 'فنون البلاغة', book: 3574, lessons: [
          { name: 'التشبيه (مفهومه وأركانه)', majal: 'majal-tadhawq', pages: '15' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '18' },
          { name: 'أقسام التشبيه', majal: 'majal-tadhawq', pages: '22' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '27' },
          { name: 'التشبيه التمثيلي', majal: 'majal-tadhawq', pages: '32' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '34' },
          { name: 'التشبيه الضمني', majal: 'majal-tadhawq', pages: '39' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '42' },
          { name: 'التشبيه المقلوب', majal: 'majal-tadhawq', pages: '47' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '49' },
          { name: 'أغراض التشبيه', majal: 'majal-tadhawq', pages: '52' },
          { name: 'تدريبات', majal: 'majal-tadhawq', pages: '55' },
          { name: 'بلاغة التشبيه', majal: 'majal-tadhawq', pages: '57' },
        ] },
        { name: 'تدريبات عامة', book: 3574, lessons: [
          { name: 'التدريب الأول', majal: 'majal-tadhawq', pages: '65' },
          { name: 'التدريب الثاني', majal: 'majal-tadhawq', pages: '68' },
          { name: 'التدريب الثالث', majal: 'majal-tadhawq', pages: '71' },
          { name: 'التدريب الرابع', majal: 'majal-tadhawq', pages: '73' },
          { name: 'التدريب الخامس', majal: 'majal-tadhawq', pages: '75' },
          { name: 'التدريب السادس', majal: 'majal-tadhawq', pages: '78' },
        ] },
        { name: 'أولاً: تدريبات على ما سبق دراسته', book: 3577, lessons: [
          { name: 'التدريب الأول', majal: 'majal-salama', pages: '15' },
          { name: 'التدريب الثاني', majal: 'majal-salama', pages: '17' },
          { name: 'التدريب الثالث', majal: 'majal-salama', pages: '19' },
        ] },
        { name: 'ثانياً — ١: الأفعال الناسخة: كان وأخواتها', book: 3577, lessons: [
          { name: 'معناها وعملها وصور خبرها', majal: 'majal-salama', pages: '22' },
          { name: 'تمامها ونقصانه', majal: 'majal-salama', pages: '27' },
          { name: 'ملخص الأفعال الناسخة', majal: 'majal-salama', pages: '30' },
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '31' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '32' },
        ] },
        { name: 'ثانياً — ٢: أفعال المقاربة والرجاء والشروع', book: 3577, lessons: [
          { name: 'معانيها ودلالتها وعملها', majal: 'majal-salama', pages: '40' },
          { name: 'صور خبرها وحكم اقترانه بـ(أن)', majal: 'majal-salama', pages: '43' },
          { name: 'تمامها ونقصانها', majal: 'majal-salama', pages: '46' },
          { name: 'ملخص أفعال المقاربة والرجاء والشروع', majal: 'majal-salama', pages: '49' },
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '50' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '51' },
        ] },
        { name: 'ثانياً — ٣: الحروف الناسخة: إنَّ وأخواتها', book: 3577, lessons: [
          { name: 'معانيها وعملها وصور خبرها ودخول لام التوكيد على خبرها', majal: 'majal-salama', pages: '56' },
          { name: 'إلحاق (ما) الزائدة بها، إلحاق نون الوقاية بها', majal: 'majal-salama', pages: '60' },
          { name: 'ملخص الحروف الناسخة: إن وأخواتها', majal: 'majal-salama', pages: '63' },
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '64' },
          { name: 'مواضع كسر همزة (إنَّ) ومواضع فتحها', majal: 'majal-salama', pages: '65' },
          { name: 'ملخص مواضع كسر همزة (إنَّ) ومواضع فتحها', majal: 'majal-salama', pages: '68' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '69' },
        ] },
        { name: 'ثانياً — ٤: لا النافية للجنس', book: 3577, lessons: [
          { name: 'معناها، وشروط عملها، والاكتفاء بالاسم أو الخبر', majal: 'majal-salama', pages: '76' },
          { name: 'أشكال الاسم وأحكامه', majal: 'majal-salama', pages: '79' },
          { name: 'نموذج معرب', majal: 'majal-salama', pages: '82' },
          { name: 'ملخص لا النافية للجنس', majal: 'majal-salama', pages: '83' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '84' },
        ] },
        { name: 'ثانياً — ٥: المصادر', book: 3577, lessons: [
          { name: 'مصادر الثلاثي', majal: 'majal-salama', pages: '88' },
          { name: 'ملخص مصادر الثلاثي', majal: 'majal-salama', pages: '92' },
          { name: 'مصادر غير الثلاثي', majal: 'majal-salama', pages: '93' },
          { name: 'ملخص مصادر غير الثلاثي', majal: 'majal-salama', pages: '95' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '96' },
        ] },
        { name: 'تدريبات عامة: لمراجعة ما تمت دراسته', book: 3577, lessons: [
          { name: 'تدريبات عامة', majal: 'majal-salama', pages: '102' },
        ] },
      ] },
      'g11-s1': { units: [
        { name: 'المجال الأول: القرآن الكريم والحديث الشريف (ص ٩)', book: 3571, lessons: [
          { name: '١ — علاقات اجتماعية في المجتمع الإسلامي (قرآن كريم — سورة الحجرات)', majal: 'majal-fahm', pages: '11' },
          { name: '٢ — آداب الاستئذان في المجتمع الإسلامي (قرآن كريم — سورة النور)', majal: 'majal-fahm', pages: '17' },
          { name: '٣ — النفر الثلاثة (حديث شريف)', majal: 'majal-fahm', pages: '20' },
          { name: '٤ — الأمين والأمانة (حديث شريف)', majal: 'majal-fahm', pages: '24' },
        ] },
        { name: 'المجال الثاني: القراءة لجمع المادة العلمية (ص ٢٧)', book: 3571, lessons: [
          { name: '٥ — ألفرد نوبل', majal: 'majal-fahm', pages: '29' },
          { name: '٦ — عجائب وغرائب', majal: 'majal-fahm', pages: '35' },
          { name: '٧ — أم إسماعيل', majal: 'majal-fahm', pages: '41' },
        ] },
        { name: 'المجال الثالث: الأدب سجل للعادات والتقاليد (ص ٤٩)', book: 3571, lessons: [
          { name: '٨ — قرآن الفجر — مصطفى صادق الرافعي', majal: 'majal-fahm', pages: '51' },
          { name: '٩ — كرم ومروءة — حاتم الطائي', majal: 'majal-fahm', pages: '58' },
        ] },
        { name: 'المجال الرابع: القراءة لربط المواقف والأهداف بالواقع (ص ٦٣)', book: 3571, lessons: [
          { name: '١٠ — المراهقون', majal: 'majal-fahm', pages: '65' },
          { name: '١١ — إلى الذين يرفضون التغيير', majal: 'majal-fahm', pages: '71' },
          { name: '١٢ — أنت ميزان نفسك', majal: 'majal-fahm', pages: '79' },
        ] },
        { name: 'المجال الخامس: الأدب شحنة من العواطف والانفعالات (ص ٨٣)', book: 3571, lessons: [
          { name: '١٣ — زفرة حزنى — فهد العسكر', majal: 'majal-fahm', pages: '85' },
          { name: '١٤ — جندالله — أسامة بن منقذ', majal: 'majal-fahm', pages: '89' },
          { name: '١٥ — غربة وحنين — محمود سامي البارودي', majal: 'majal-fahm', pages: '94' },
          { name: '١٦ — في الأسر — أبو فراس الحمداني', majal: 'majal-fahm', pages: '100' },
          { name: '١٧ — غرناطة — علي بن سعود آل ثاني', majal: 'majal-fahm', pages: '105' },
        ] },
        { name: 'المجال السادس: القراءة للبحث والدراسة (ص ١٠٩)', book: 3571, lessons: [
          { name: '١٨ — قضية في مفهوم الشعر', majal: 'majal-fahm', pages: '111' },
          { name: '١٩ — الهوية فنون', majal: 'majal-fahm', pages: '118' },
          { name: '٢٠ — كيف نزيل أسباب القلق؟', majal: 'majal-fahm', pages: '125' },
        ] },
        { name: 'المجال السابع: الأدب ثقافة إنسانية (ص ١٣٣)', book: 3571, lessons: [
          { name: '٢١ — حرية الرأي — الدكتور خليفة الوقيان', majal: 'majal-fahm', pages: '135' },
          { name: '٢٢ — وقفة على السور — محمد الفايز', majal: 'majal-fahm', pages: '138' },
          { name: '٢٣ — العقرب — عبدالله سنان', majal: 'majal-fahm', pages: '143' },
        ] },
        { name: 'المجال الثامن: قراءة للتصفح السريع (ص ١٤٧)', book: 3571, lessons: [
          { name: '٢٤ — فاطمة الزهراء (بنت محمد صلى الله عليه وآله)', majal: 'majal-fahm', pages: '149' },
          { name: '٢٥ — الإيمان والحياة', majal: 'majal-fahm', pages: '155' },
          { name: '٢٦ — خديجة بنت خويلد', majal: 'majal-fahm', pages: '159' },
        ] },
        { name: 'موضوعات القدر الخليجي المشترك (ص ١٦٧)', book: 3571, lessons: [
          { name: '٢٧ — من جذور الوحدة بين أبناء الخليج', majal: 'majal-fahm', pages: '169' },
          { name: '٢٨ — موانئ الخليج العربي قديماً وحديثاً', majal: 'majal-fahm', pages: '176' },
        ] },
        { name: 'تمهيد', book: 3575, lessons: [
          { name: 'مقدمة', majal: 'majal-tadhawq', pages: '7' },
          { name: 'تمهيد (البلاغة والفصاحة والنقد)', majal: 'majal-tadhawq', pages: '9' },
        ] },
        { name: 'المبحث الأول: الخبر والإنشاء (ص ١١)', book: 3575, lessons: [
          { name: 'الخبر', majal: 'majal-tadhawq', pages: '11' },
          { name: 'الإنشاء', majal: 'majal-tadhawq', pages: '11' },
          { name: 'أ — الإنشاء الطلبي', majal: 'majal-tadhawq', pages: '12' },
          { name: 'ب — الإنشاء غير الطلبي', majal: 'majal-tadhawq', pages: '13' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '16' },
        ] },
        { name: 'المبحث الثاني: الأسلوب الخبري (ص ١٨)', book: 3575, lessons: [
          { name: 'أولاً: الصورة التركيبية لجملة الخبر', majal: 'majal-tadhawq', pages: '18' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '21' },
          { name: 'ثانياً: الوظائف الدلالية للخبر (أغراض الخبر)', majal: 'majal-tadhawq', pages: '22' },
          { name: 'أ — وظائف من الجملة (الأغراض الأصلية)', majal: 'majal-tadhawq', pages: '22' },
          { name: 'ب — وظائف سياقية (الأغراض البلاغية)', majal: 'majal-tadhawq', pages: '24' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '28' },
          { name: 'ثالثاً: أضرب الخبر', majal: 'majal-tadhawq', pages: '30' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '35' },
          { name: 'رابعاً: خروج الخبر عن مقتضى الظاهر', majal: 'majal-tadhawq', pages: '37' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '41' },
        ] },
        { name: 'المبحث الثالث: الأسلوب الإنشائي (ص ٤٢)', book: 3575, lessons: [
          { name: 'أسلوب الأمر', majal: 'majal-tadhawq', pages: '43' },
          { name: 'أولاً: الأمر الحقيقي (معناه وصيغه)', majal: 'majal-tadhawq', pages: '43' },
          { name: 'ثانياً: خروج الأمر عن حقيقته', majal: 'majal-tadhawq', pages: '45' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '51' },
          { name: 'أسلوب النهي', majal: 'majal-tadhawq', pages: '53' },
          { name: 'أولاً: النهي الحقيقي (معناه وصيغه)', majal: 'majal-tadhawq', pages: '53' },
          { name: 'ثانياً: خروج النهي عن حقيقته (الأغراض البلاغية للنهي)', majal: 'majal-tadhawq', pages: '54' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '60' },
          { name: 'أسلوب الاستفهام', majal: 'majal-tadhawq', pages: '62' },
          { name: 'أولاً: الاستفهام الحقيقي (معناه وأدواته)', majal: 'majal-tadhawq', pages: '62' },
          { name: 'أ — حرفا الاستفهام', majal: 'majal-tadhawq', pages: '62' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '66' },
          { name: 'ب — أسماء الاستفهام', majal: 'majal-tadhawq', pages: '67' },
          { name: 'ثانياً: خروج الاستفهام عن حقيقته (الأغراض البلاغية للاستفهام)', majal: 'majal-tadhawq', pages: '72' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '81' },
          { name: 'أسلوب النداء', majal: 'majal-tadhawq', pages: '83' },
          { name: 'أولاً: معنى النداء وأحرفه', majal: 'majal-tadhawq', pages: '83' },
          { name: 'ثانياً: الأغراض البلاغية للنداء', majal: 'majal-tadhawq', pages: '87' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '92' },
          { name: 'أسلوب التمني', majal: 'majal-tadhawq', pages: '94' },
          { name: 'تدريب', majal: 'majal-tadhawq', pages: '100' },
        ] },
        { name: 'أولاً: تدريبات على ما سبقت دراسته (ص ٩)', book: 3578, lessons: [
          { name: 'تدريبات', majal: 'majal-salama', pages: '9' },
        ] },
        { name: 'ثانياً — ٣: المفعول فيه (ص ٢٥)', book: 3578, lessons: [
          { name: 'ظرف الزمان وظرف المكان', majal: 'majal-salama', pages: '25' },
          { name: 'الظرف المبهم والظرف المختص', majal: 'majal-salama', pages: '28', excluded: 'غير مقرَّر بنصّ خطّة التوزيع' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '29' },
        ] },
        { name: 'ثانياً — ٤: المفعول معه (ص ٣٣)', book: 3578, lessons: [
          { name: 'العامل في المفعول معه', majal: 'majal-salama', pages: '33' },
          { name: 'أحوال الاسم الواقع بعد الواو', majal: 'majal-salama', pages: '33' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '35' },
        ] },
        { name: 'ثانياً — ٥: الحال (ص ٣٧)', book: 3578, lessons: [
          { name: 'تعريفها ووظيفتها في الكلام', majal: 'majal-salama', pages: '37' },
          { name: 'صاحب الحال', majal: 'majal-salama', pages: '37' },
          { name: 'أقسام الحال', majal: 'majal-salama', pages: '37' },
          { name: 'تعدد الحال وتعدد صاحبها', majal: 'majal-salama', pages: '39' },
          { name: 'الحال المؤسّسة والحال المؤكدة', majal: 'majal-salama', pages: '39', excluded: 'غير مقرَّر بنصّ خطّة التوزيع' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '41' },
        ] },
        { name: 'ثانياً — ٦: التمييز (ص ٤٥)', book: 3578, lessons: [
          { name: 'تدريبات', majal: 'majal-salama', pages: '48' },
        ] },
        { name: 'ثانياً — ٧: العدد (ص ٥٠)', book: 3578, lessons: [
          { name: 'تذكيره وتأنيثه', majal: 'majal-salama', pages: '50' },
          { name: 'صوغه على وزن فاعل', majal: 'majal-salama', pages: '53' },
          { name: 'تعريفه', majal: 'majal-salama', pages: '55' },
          { name: 'بناؤه', majal: 'majal-salama', pages: '57' },
          { name: 'من كنايات العدد، وقراءة العدد', majal: 'majal-salama', pages: '60' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '62' },
        ] },
        { name: 'ثانياً — ٨: الاستثناء (ص ٦٦)', book: 3578, lessons: [
          { name: 'تدريبات', majal: 'majal-salama', pages: '69' },
        ] },
        { name: 'ثانياً — ٩: اسم الفاعل، دلالته وصوغه (ص ٧٣)', book: 3578, lessons: [
          { name: 'عمله', majal: 'majal-salama', pages: '75' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '78' },
        ] },
        { name: 'ثانياً — ١٠: اسم المفعول، دلالته وصوغه (ص ٨١)', book: 3578, lessons: [
          { name: 'عمله', majal: 'majal-salama', pages: '83' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '86' },
        ] },
        { name: 'ثالثاً: تدريبات عامة (ص ٨٩)', book: 3578, lessons: [
          { name: 'التدريب الأول', majal: 'majal-salama', pages: '91' },
          { name: 'التدريب الثاني', majal: 'majal-salama', pages: '94' },
          { name: 'التدريب الثالث', majal: 'majal-salama', pages: '97' },
        ] },
      ] },
      'g12-s1': { units: [
        { name: 'المجال الأول: القرآن الكريم والحديث الشريف (ص ٩)', book: 3572, lessons: [
          { name: '١ — من سورة الروم (قرآن كريم)', majal: 'majal-fahm', pages: '11' },
          { name: '٢ — من سورة النحل (قرآن كريم)', majal: 'majal-fahm', pages: '20' },
          { name: '٣ — سواء الصراط (حديث شريف)', majal: 'majal-fahm', pages: '30' },
        ] },
        { name: 'المجال الثاني: قراءة للبحث والدراسة (ص ٣٧)', book: 3572, lessons: [
          { name: '٤ — أطفالنا والتلفاز', majal: 'majal-fahm', pages: '39' },
          { name: '٥ — العنب ملك الفاكهة', majal: 'majal-fahm', pages: '49' },
          { name: '٦ — النفاق بين اللغة والشرع', majal: 'majal-fahm', pages: '61' },
        ] },
        { name: 'المجال الثالث: الأدب يساعد على فهم الإنسان نفسه (ص ٧١)', book: 3572, lessons: [
          { name: '٧ — اصبري يا نفس — للشاعر أحمد العدواني', majal: 'majal-fahm', pages: '73' },
          { name: '٨ — مواقف في الحياة — للشاعر مالك بن الفتن الخزرجي', majal: 'majal-fahm', pages: '81' },
          { name: '٩ — قلبي لا ينسى — للشاعر العباس بن الأحنف', majal: 'majal-fahm', pages: '90' },
          { name: '١٠ — لا تعذلها — للشاعر ابن زريق', majal: 'majal-fahm', pages: '102' },
        ] },
        { name: 'المجال الرابع: قراءة عن التراث (ص ١١٥)', book: 3572, lessons: [
          { name: '١١ — الكويت والتنقيب عن الجذور', majal: 'majal-fahm', pages: '117' },
          { name: '١٢ — مفتاح شخصية عمر رضي الله عنه', majal: 'majal-fahm', pages: '126' },
          { name: '١٣ — تدوين الشعر الجاهلي', majal: 'majal-fahm', pages: '137' },
        ] },
        { name: 'المجال الخامس: الأدب تنمية للخيال والابتكار (ص ١٤٧)', book: 3572, lessons: [
          { name: '١٤ — مزار الحلم — للشاعر عبدالله العتيبي', majal: 'majal-fahm', pages: '149' },
          { name: '١٥ — أم الأسير — للشاعر أبي فراس الحمداني', majal: 'majal-fahm', pages: '157' },
          { name: '١٦ — وصف بركة — للشاعر ابن حمديس الصقلي', majal: 'majal-fahm', pages: '165' },
        ] },
        { name: 'المجال السادس: القراءة لكيفية استنباط ما بين السطور (ص ١٧١)', book: 3572, lessons: [
          { name: '١٧ — اللغة والدين والعادات', majal: 'majal-fahm', pages: '173' },
          { name: '١٨ — اللقاء', majal: 'majal-fahm', pages: '185' },
          { name: '١٩ — كلمة حضرة صاحب السمو الأمير الراحل في العيد الوطني ١٩٩١م', majal: 'majal-fahm', pages: '195' },
        ] },
        { name: 'المجال السابع: الأدب تعبير عن حياة الشعوب وحضارتها (ص ٢٠٥)', book: 3572, lessons: [
          { name: '٢٠ — في بيت سيدنا تعلمنا الكتاب — للشاعر محمد الفايز', majal: 'majal-fahm', pages: '207' },
          { name: '٢١ — من يعدل الأذناب بالذرا؟ — للشاعر حسان بن ثابت', majal: 'majal-fahm', pages: '215' },
          { name: '٢٢ — زمان اللؤلؤ — للدكتورة سعاد الصباح', majal: 'majal-fahm', pages: '222' },
        ] },
        { name: 'من القدر المشترك بين دول الخليج العربية (ص ٢٣٣)', book: 3572, lessons: [
          { name: '٢٣ — الصيد بالصقور', majal: 'majal-fahm', pages: '235' },
          { name: '٢٤ — مستقبل الطاقة الشمسية في دول الخليج العربية', majal: 'majal-fahm', pages: '244' },
        ] },
        { name: 'أولاً: تدريبات على ما سبقت دراسته (ص ١٣)', book: 3579, lessons: [
          { name: 'تدريبات', majal: 'majal-salama', pages: '13' },
        ] },
        { name: 'ثانياً — ١: التوابع — النعت (ص ٣٣)', book: 3579, lessons: [
          { name: 'تعريفه، فائدته، إتباعه للمنعوت', majal: 'majal-salama', pages: '35' },
          { name: 'النعت الحقيقي والنعت السببي', majal: 'majal-salama', pages: '38' },
          { name: 'النعت بالمشتق، والجامد المؤول بمشتق', majal: 'majal-salama', pages: '41', excluded: 'غير مقرَّر بنصّ خطّة التوزيع (٤٤–٤٧)' },
          { name: 'النعت المفرد، والنعت الجملة', majal: 'majal-salama', pages: '44' },
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '46' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '48' },
        ] },
        { name: 'ثانياً — ١: التوابع — العطف', book: 3579, lessons: [
          { name: 'معناه ووظيفته', majal: 'majal-salama', pages: '53' },
          { name: 'معاني أحرف العطف: (الواو، الفاء، ثم، حتى، أم، أو)', majal: 'majal-salama', pages: '56' },
          { name: 'معاني أحرف العطف: (لا، بل، لكن)', majal: 'majal-salama', pages: '59' },
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '61' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '62' },
        ] },
        { name: 'ثانياً — ١: التوابع — التوكيد (ص ٦٥)', book: 3579, lessons: [
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '68' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '69' },
        ] },
        { name: 'ثانياً — ١: التوابع — البدل (ص ٧٢)', book: 3579, lessons: [
          { name: 'تعريفه ووظيفته، أنواعه وحكمه الإعرابي', majal: 'majal-salama', pages: '72' },
          { name: 'نموذجان معربان', majal: 'majal-salama', pages: '75' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '76' },
        ] },
        { name: 'ثانياً — ٢: أسماء الأفعال (ص ٧٩)', book: 3579, lessons: [
          { name: 'تعريفها، وظيفتها، اسم الفعل المرتجل', majal: 'majal-salama', pages: '81' },
          { name: 'أسماء الأفعال المنقولة والمعدولة', majal: 'majal-salama', pages: '84' },
          { name: 'نموذج معرب', majal: 'majal-salama', pages: '87' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '88' },
        ] },
        { name: 'ثانياً — ٣: أسلوب التعجب (ص ٩٣)', book: 3579, lessons: [
          { name: 'نماذج معربة', majal: 'majal-salama', pages: '96' },
          { name: 'تدريبات', majal: 'majal-salama', pages: '97' },
        ] },
        { name: 'ثالثاً: تدريبات عامة (ص ٩٩)', book: 3579, lessons: [
          { name: 'تدريبات عامة', majal: 'majal-salama', pages: '99' },
        ] },
      ] },
    },

    /* ============================================================
       نسخُ دفاتر التحضير الجاهزة — روابطُ «إنشاء نسخة»
       ============================================================
       يولِّد المالكُ دفترَ كلِّ صفٍّ وفصلٍ مرّةً في العام، ويرفعه
       مستندَ قوقل، ويضع ههنا رابطَ النسخ:
         DOCS['g10-s1'] = 'https://docs.google.com/document/d/<المعرّف>/copy';
       فينقر المعلّمُ ويأخذ نسخةً في درايفه يعدّلها كما يشاء، ولا يرى
       الأصلَ ولا يعدّل عليه. وما لا رابطَ له يُعرَض «لم يُرفَع بعد». */
    DOCS: {},

    /* ============================================================
       ورقةُ الاختبار — مستويات الصعوبة ونِسَبُها
       ============================================================
       الأسئلةُ في البنوك على ستِّ درجات (١٠٠ … ٦٠٠). والورقةُ
       المتوازنةُ تأخذ من السهل أكثرَ ومن الصعب أقلّ — هذه النِّسَبُ
       افتراضٌ يعدّله المعلّم من الشاشة. */
    EXAM_MIX: [
      { difficulty: 100, share: 0.20, label: 'تذكّر' },
      { difficulty: 200, share: 0.20, label: 'فهم' },
      { difficulty: 300, share: 0.20, label: 'تطبيق' },
      { difficulty: 400, share: 0.15, label: 'تحليل' },
      { difficulty: 500, share: 0.15, label: 'تقويم' },
      { difficulty: 600, share: 0.10, label: 'إبداع' },
    ],
  };
})();
