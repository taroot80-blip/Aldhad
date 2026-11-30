/* ============================================================
   ميادين الميدان المدرسي — منصة فرسان العربية
   ============================================================
   **مناهج دولة الكويت تتغيّر كل سنة دراسية.** فعُزلت ميادين الصفوف عن
   `data/topics.js` كي يكون تبديلُها عملًا قائمًا بذاته لا يقترب من
   ميادين العلوم العشرة ولا يخاطر بها.

   الفصل التامّ للميدان المدرسي أربع طبقات، هذه أولاها:

     ١) الميادين  → data/school-topics.js   (هذا الملف)
     ٢) الأسئلة   → content/school.xlsx ← banks/alsad.js
     ٣) المنهج    → alsad/data/school-curriculum.js (الفصول والتناولات)
     ٤) الواجهة   → alsad/assets/school-mode.js

   تُدمج هذه الميادين في FRSAN.topics وقت التحميل، فيبقى كلُّ مستهلكٍ
   قائم (المحرّك، شاشات الاختيار، أدوات التحقّق) على حاله دون تعديل —
   ولا يُشترط إلا تحميل هذا الملف بعد data/topics.js.

   ⚠️ **الميدانُ المدرسيُّ يعرض المقرَّرَ وحدَه — لا زيادةَ ولا نقصان**
   (أمرُ المالك ٢٠٢٦-٠٩): فما لم يكن في كتب العام الجاري خرج من ههنا
   إلى بنوك العلوم (النحو والصرف والبلاغة) بميدانه الأصليّ، ولم يُحذَفْ
   سؤالٌ واحد. فميادينُ الثانويِّ ههنا هي فهارسُ الكتب نفسُها.
   ============================================================ */
(function () {
  var FRSAN = window.FRSAN = window.FRSAN || {};
  FRSAN.schoolTopics = [
  { id: 'school-g1',  land: 'madrasa', gradeMatch: 1,  sec: 'المرحلة الابتدائية', name: 'الصف الأول الابتدائي' },
  { id: 'school-g2',  land: 'madrasa', gradeMatch: 2,  sec: 'المرحلة الابتدائية', name: 'الصف الثاني الابتدائي' },
  { id: 'school-g3',  land: 'madrasa', gradeMatch: 3,  sec: 'المرحلة الابتدائية', name: 'الصف الثالث الابتدائي' },
  { id: 'school-g4',  land: 'madrasa', gradeMatch: 4,  sec: 'المرحلة الابتدائية', name: 'الصف الرابع الابتدائي' },
  { id: 'school-g5',  land: 'madrasa', gradeMatch: 5,  sec: 'المرحلة الابتدائية', name: 'الصف الخامس الابتدائي' },
  { id: 'school-g6',  land: 'madrasa', gradeMatch: 6,  sec: 'المرحلة المتوسطة', name: 'الصف السادس' },
  { id: 'school-g7',  land: 'madrasa', gradeMatch: 7,  sec: 'المرحلة المتوسطة', name: 'الصف السابع' },
  { id: 'school-g8',  land: 'madrasa', gradeMatch: 8,  sec: 'المرحلة المتوسطة', name: 'الصف الثامن' },
  { id: 'school-g9',  land: 'madrasa', gradeMatch: 9,  sec: 'المرحلة المتوسطة', name: 'الصف التاسع' },

    /* ---------- ميادينُ الصفوف ١–٩ بمجالِ المصفوفة (٢٠٢٦-٠٩-١٠) ----------
       كانت أسئلةُ هذه الصفوفِ الستَّ عشرةَ ومئتَين موسومةً **بالصفِّ
       وحدَه** (`school-gN`) لا بمجالِها، فكانت تناولاتُ المنهجِ كلُّها
       «قيد الإعداد» ولا سبيلَ لقصرِ اللوحِ على مجالٍ في هذه الصفوف.

       ⚖️ **والوسمُ لم يُخترَع — قُرِئ من عزوِ السؤالِ نفسِه**: كلُّ سؤالٍ
       منها معزوٌّ إلى **مصفوفةِ معاييرِ مادّةِ اللغةِ العربيّة** في
       مكتبةِ الوزارة، وعزوُه ينصُّ على بابِ المصفوفةِ الذي جاء منه:
       «خامسًا/سادسًا: السلامةُ اللغويّة» أو «سابعًا: الرسمُ الهجائيّ».
       فصار لكلِّ صفٍّ ميدانُ مجالِه، والقسمةُ بالنصِّ لا بالظنّ.
       ⛔ ولا مجالَ ثالثَ ههنا لأنّ العزوَ لم ينصَّ على ثالثٍ — وما لم
       يُقرأ لا يُوسَم (القاعدة ٢). */
  { id: 'school-g1-salama', land: 'madrasa', sec: 'مجالات الصفّ ١', name: 'السلامة اللغوية — الصف الأول الابتدائي', subject: 'nahw' },
  { id: 'school-g1-rasm',   land: 'madrasa', sec: 'مجالات الصفّ ١', name: 'الرسم الهجائي — الصف الأول الابتدائي', subject: 'imla' },
  { id: 'school-g2-salama', land: 'madrasa', sec: 'مجالات الصفّ ٢', name: 'السلامة اللغوية — الصف الثاني الابتدائي', subject: 'nahw' },
  { id: 'school-g2-rasm',   land: 'madrasa', sec: 'مجالات الصفّ ٢', name: 'الرسم الهجائي — الصف الثاني الابتدائي', subject: 'imla' },
  { id: 'school-g3-salama', land: 'madrasa', sec: 'مجالات الصفّ ٣', name: 'السلامة اللغوية — الصف الثالث الابتدائي', subject: 'nahw' },
  { id: 'school-g3-rasm',   land: 'madrasa', sec: 'مجالات الصفّ ٣', name: 'الرسم الهجائي — الصف الثالث الابتدائي', subject: 'imla' },
  { id: 'school-g4-salama', land: 'madrasa', sec: 'مجالات الصفّ ٤', name: 'السلامة اللغوية — الصف الرابع الابتدائي', subject: 'nahw' },
  { id: 'school-g5-salama', land: 'madrasa', sec: 'مجالات الصفّ ٥', name: 'السلامة اللغوية — الصف الخامس الابتدائي', subject: 'nahw' },
  { id: 'school-g5-rasm',   land: 'madrasa', sec: 'مجالات الصفّ ٥', name: 'الرسم الهجائي — الصف الخامس الابتدائي', subject: 'imla' },
  { id: 'school-g6-salama', land: 'madrasa', sec: 'مجالات الصفّ ٦', name: 'السلامة اللغوية — الصف السادس', subject: 'nahw' },
  { id: 'school-g7-salama', land: 'madrasa', sec: 'مجالات الصفّ ٧', name: 'السلامة اللغوية — الصف السابع', subject: 'nahw' },
  { id: 'school-g8-salama', land: 'madrasa', sec: 'مجالات الصفّ ٨', name: 'السلامة اللغوية — الصف الثامن', subject: 'nahw' },
  { id: 'school-g9-salama', land: 'madrasa', sec: 'مجالات الصفّ ٩', name: 'السلامة اللغوية — الصف التاسع', subject: 'nahw' },

  { id: 'school-g10', land: 'madrasa', gradeMatch: 10, sec: 'المرحلة الثانوية', name: 'الصف العاشر' },
  { id: 'school-g11', land: 'madrasa', gradeMatch: 11, sec: 'المرحلة الثانوية', name: 'الصف الحادي عشر' },
  { id: 'school-g12', land: 'madrasa', gradeMatch: 12, sec: 'المرحلة الثانوية', name: 'الصف الثاني عشر' },

    /* ---------- ميادين المرحلة الثانوية (١٠–١٢) ----------
       نُقلت من أراضي النحو والصرف والبلاغة في data/topics.js: أسئلتها
       الثمانمئة والخمس والستون كانت تعيش في بنوك تلك العلوم ويسحبها
       الميدان المدرسي بالصف — فكان تبديلُ منهج الثانوية يقتضي تحرير
       بنوك العلوم. صارت الآن ملكًا للمدرسة وحدها.

       subject: مجال الميدان (نحو/صرف/بلاغة) — به يقصر «تناولُ المنهج»
       اللوحةَ على مجاله (alsad/data/school-curriculum.js). كان هذا القصر يقع
       على البنك الذي جاء منه السؤال، ولمّا صارت الأسئلة كلُّها في أرض
       المدرسة لزم وسمٌ صريح يحمل المعنى نفسه. */
    /* ============================================================
       ميادينُ مقرَّر ٢٠٢٦/٢٠٢٧ — مقروءةٌ من فهارس كتب الوزارة
       ============================================================
       أُضيفت هذه الخمسةَ عشرَ ميدانًا بعد قراءة فهارس كتب النحو والصرف
       للصفوف ١٠–١٢ من نسخة العام ٢٠٢٦/٢٠٢٧ (مواضعُها في
       `alsad/data/school-books.js`). وكان البنكُ قبلَها لا يغطّي منها شيئًا،
       فكانت أسئلةُ الثانويِّ في أبوابٍ خارجَ المقرَّر الجاري.

       ⚠️ وما كان في البنك قبلَها لم يُحذَفْ: هو نحوٌ صحيحٌ نافعٌ، لكنّه
       ليس مقرَّرَ هذا العام — وحذفُه أو إبقاؤه قرارُ المالك.
       ============================================================ */
    /* الصف العاشر — الفصل الأول */
    { id: 'school-kana-akhawat', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الأفعال الناسخة: كان وأخواتها', subject: 'nahw' },
    { id: 'school-af3al-muqaraba', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'أفعال المقاربة والرجاء والشروع', subject: 'nahw' },
    { id: 'school-inna-akhawat', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الحروف الناسخة: إنَّ وأخواتها وهمزتها', subject: 'nahw' },
    { id: 'school-la-nafiya-jins', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'لا النافية للجنس', subject: 'nahw' },
    { id: 'school-masader-thulathi', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المصادر: الثلاثي وغير الثلاثي', subject: 'sarf' },
    /* الصف الحادي عشر — الفصل الأول */
    { id: 'school-maf3ool-feeh', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المفعول فيه: ظرفا الزمان والمكان', subject: 'nahw' },
    /* ⛔ المفعولُ معه في كتاب الحادي عشر (ص ٣٣–٣٦) **ولم تُقرِّره خطّةُ
       الفصل الأول** (٢٠٢٦/٢٠٢٧). فأسئلتُه باقيةٌ في البنك ولا تُعرَض
       في مقرَّر هذا الفصل — يحرسها الوسمُ `offPlan`. */
    { id: 'school-maf3ool-ma3ah', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المفعول معه', subject: 'nahw', offPlan: 's1' },
    { id: 'school-hal', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الحال: أقسامها وأحكامها', subject: 'nahw' },
    { id: 'school-tamyeez', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التمييز: تمييز الذات وتمييز النسبة', subject: 'nahw' },
    { id: 'school-adad', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'العدد: تذكيره وتأنيثه وبناؤه', subject: 'nahw' },
    { id: 'school-istithna', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الاستثناء وأدواته', subject: 'nahw' },
    { id: 'school-ism-fa3il', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'اسم الفاعل: دلالته وصوغه وعمله', subject: 'sarf' },
    { id: 'school-ism-maf3ool', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'اسم المفعول: دلالته وصوغه وعمله', subject: 'sarf' },
    /* الصف العاشر — بلاغة: كتابُ «فنون البلاغة» كلُّه في التشبيه */
    { id: 'school-tashbeeh-aqsam', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'أقسام التشبيه: المرسل والمؤكَّد والمجمل والمفصَّل', subject: 'balagha' },
    { id: 'school-tashbeeh-tamthili', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'التشبيه التمثيلي والضمني والمقلوب', subject: 'balagha' },
    { id: 'school-tashbeeh-aghrad', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'أغراض التشبيه وبلاغته', subject: 'balagha' },
    /* الصف الثاني عشر — الفصل الأول */
    { id: 'school-na3t', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التوابع: النعت الحقيقي والسببي', subject: 'nahw' },
    { id: 'school-atf', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التوابع: العطف ومعاني حروفه', subject: 'nahw' },
    { id: 'school-tawkeed', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التوابع: التوكيد اللفظي والمعنوي', subject: 'nahw' },
    { id: 'school-badal', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التوابع: البدل وأقسامه', subject: 'nahw' },
    { id: 'school-asma-af3al', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'أسماء الأفعال', subject: 'nahw' },
    { id: 'school-uslub-ta3ajjub', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'أسلوب التعجب', subject: 'nahw' },
    { id: 'school-amr-nahy', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الإنشاء الطلبي — الأمر والنهي', subject: 'balagha' },
    { id: 'school-khabar-insha', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الخبر والإنشاء وأحوال الإسناد', subject: 'balagha' },
    /* بلاغةُ الثاني عشرَ كما نصَّت خطّةُ التوزيعِ الرسميّةُ ٢٠٢٦-٢٠٢٧:
       الصورُ التركيبيّةُ لجملةِ الخبر · أغراضُه الأصليّةُ والبلاغيّة ·
       أضربُه · خروجُه عن مقتضى الظاهر. وههنا ما فُرِّغ منها. */
    { id: 'school-khabar-adrub', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: أضرب الخبر وأدوات التوكيد', subject: 'balagha' },
    /* الفصلُ الثاني — مستصحَبٌ من موادِّ ٢٠٢٥-٢٠٢٦ حتّى تُنشَر كتبُ العام */
    { id: 'school-jarr-zaid', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الجرّ: الحرف الزائد ومعاني حروف الجرّ', subject: 'nahw' },
    { id: 'school-ism-ala', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'اسم الآلة: صوغه وأوزانه', subject: 'sarf' },
    { id: 'school-ism-tafdeel', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'اسم التفضيل: صوغه وحالاته', subject: 'sarf' },
    { id: 'school-muthanna-jam3', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المثنّى وجمع المذكّر السالم وملحقاتهما', subject: 'nahw' },
    { id: 'school-qasam', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'القسم: الصريح وغير الصريح وجوابه', subject: 'nahw' },
    { id: 'school-tasweeb', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'تصويب الخطأ النحويّ', subject: 'nahw' },
    { id: 'school-tasgheer', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'التصغير: أوزانه وأحكامه', subject: 'sarf' },
    { id: 'school-tibaq', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البديع: الطباق والمقابلة في النصّ', subject: 'balagha' },
    { id: 'school-muhassin-lafzi', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البديع: المحسّن اللفظيّ وأثره', subject: 'balagha' },
    { id: 'school-tawriya', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البديع: التورية', subject: 'balagha' },
    { id: 'school-jumal-i3rab', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'الجمل: ما لها محلّ وما لا محلّ لها', subject: 'nahw' },
    { id: 'school-madh-dhamm', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'أسلوبا المدح والذمّ', subject: 'nahw' },
    { id: 'school-athar-taswir', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'أثر التصوير في أداء المعنى', subject: 'balagha' },
    { id: 'school-maf3ool-bih', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المفعول به وأنواعه', subject: 'nahw' },
    { id: 'school-lazim-muta3addi', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'اللازم والمتعدّي والتعدية', subject: 'nahw' },
    { id: 'school-maf3ool-mutlaq', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'المفعول المطلق والنائب عنه', subject: 'nahw' },
    { id: 'school-bunyat-fi3l', land: 'madrasa', sec: 'ثانويّ — نحو وصرف', name: 'بنية الفعل: الصحيح والمعتلّ والإسناد', subject: 'sarf' },
    { id: 'school-kinaya', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البيان: الكناية وأقسامها', subject: 'balagha' },
    { id: 'school-isti3ara-tahweel', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البيان: تحويل التشبيه إلى استعارة', subject: 'balagha' },
    { id: 'school-muhassinat', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البديع: الطباق والمقابلة والجناس والسجع', subject: 'balagha' },
    { id: 'school-iqtibas', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البديع: الاقتباس', subject: 'balagha' },
    { id: 'school-qasr', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: القصر وطرقه', subject: 'balagha' },
    { id: 'school-eejaz', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الإيجاز بقصر وبحذف', subject: 'balagha' },
    { id: 'school-itnab', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الإطناب ومواضعه', subject: 'balagha' },
    { id: 'school-musawat', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: المساواة', subject: 'balagha' },
    { id: 'school-khabar-suwar', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الصور التركيبية لجملة الخبر', subject: 'balagha' },
    { id: 'school-khabar-aghrad', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: أغراض الخبر الأصلية والبلاغية', subject: 'balagha' },
    { id: 'school-khabar-khuruj', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: خروج الخبر عن مقتضى الظاهر', subject: 'balagha' },
    { id: 'school-nida-istifham', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'المعاني: الإنشاء الطلبي — الاستفهام والنداء والتمني', subject: 'balagha' },
    { id: 'school-tashbeeh', land: 'madrasa', sec: 'ثانويّ — بلاغة', name: 'البيان: التشبيه — أركانه وأقسامه', subject: 'balagha' },

    /* ============================================================
       المجالاتُ الأربعةُ الباقية (٢٠٢٦-٠٩-٠٦)
       ============================================================
       كانت الفهمُ والثروةُ والتعبيرُ والحفظُ مجالاتٍ في المنهج بلا سؤالٍ
       واحدٍ في البنك (`pending`)، فكان اللوحُ والاختبارُ وورقةُ العمل
       والعرضُ تقول فيها «قيدَ الإعداد»، ولا تصل منها أدلّةٌ إلى مؤشّر
       الإتقان. ومصادرُها كلُّها **مقروءةٌ من صور صفحاتها**:
         • التعبيرُ من `alsad/data/school-ta3beer.js` (كتابُ الطالب)
         • الثروةُ من معجم خطّة التوزيع (`school-plan.js MU3JAM`) —
           والخطّةُ تُلزِم واضعَ الاختبار بالسؤال عن الترادف والمفرد
           والجمع والمعنى السياقيّ وفق سياقاتها في النصوص المقرَّرة
         • الفهمُ من «مدخل النص» في كتاب الطالب (`school-nusus.js`)
       ============================================================ */
    { id: 'school-ta3bir-qissa', land: 'madrasa', sec: 'ثانويّ — تعبير', name: 'التعبير: القصة القصيرة', subject: 'ta3bir' },
    { id: 'school-ta3bir-maqal', land: 'madrasa', sec: 'ثانويّ — تعبير', name: 'التعبير: المقال', subject: 'ta3bir' },
    { id: 'school-ta3bir-talkhees', land: 'madrasa', sec: 'ثانويّ — تعبير', name: 'التعبير: التلخيص', subject: 'ta3bir' },
    { id: 'school-tharwa-taraduf', land: 'madrasa', sec: 'ثانويّ — ثروة لغوية', name: 'الثروة: الترادف في سياق النصّ', subject: 'tharwa' },
    { id: 'school-tharwa-jam3', land: 'madrasa', sec: 'ثانويّ — ثروة لغوية', name: 'الثروة: المفرد والجمع', subject: 'tharwa' },
    { id: 'school-tharwa-siyaq', land: 'madrasa', sec: 'ثانويّ — ثروة لغوية', name: 'الثروة: المعنى السياقيّ', subject: 'tharwa' },
    { id: 'school-tharwa-tasrif', land: 'madrasa', sec: 'ثانويّ — ثروة لغوية', name: 'الثروة: التصريف', subject: 'tharwa' },
    /* ⚖️ **ميدانٌ واحدٌ لا اثنان** (أمرُ المالك ٢٠٢٦-٠٩-٠٩): كان
       «مدخلُ النصّ» و«استيعابُ النصّ» ميدانَين، فبانَ بالجردِ أنّ
       **٦١ من ٧٠** في «المدخل» أسئلةُ متنٍ لا مدخل — فالتفريقُ اسمٌ
       بلا حقيقةٍ في البنك، والمجالُ في المنهجِ واحد. فدُمِجا ووُسِمَ
       الجميعُ `school-fahm-nass`، و`aliases` تُبقي الوسمَ القديمَ
       مفهومًا (سجلّاتُ اللاعبين ومجموعاتُ الحلولِ تحيل إليه). */
    { id: 'school-fahm-nass', land: 'madrasa', sec: 'ثانويّ — فهم واستيعاب', name: 'الفهم والاستيعاب: مدخلُ النصِّ ومتنُه', subject: 'fahm',
      aliases: ['school-fahm-madkhal'] },
    { id: 'school-hifz-nusus', land: 'madrasa', sec: 'ثانويّ — حفظ واستظهار', name: 'الحفظ: النصوص المقرَّر حفظُها', subject: 'hifz' },
  ];

  // الدمج في شجرة الميادين — بعد data/topics.js وقبل أي مستهلك.
  FRSAN.topics = (FRSAN.topics || []).concat(FRSAN.schoolTopics);
})();
