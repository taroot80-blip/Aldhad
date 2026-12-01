/* ============================================================
   عامل الخدمة — منصة فرسان العربية
   ============================================================
   المحتوى التعليمي هو جوهر اللعب: بنوك الأسئلة (banks/*.js) وملفات
   البيانات (data/*.js) والمنطق (board-engine/world-state/lazy-load)
   تُقدَّم بأسلوب «الشبكة أولًا» دائمًا — إن كان الاتصال متاحًا يجب أن
   يحصل اللاعب على أحدث نسخة، لا نسخة قديمة قد تكون فيها أسئلة مفقودة.
   التخزين المؤقت هنا للسماح بالإقلاع دون اتصال فقط، لا لتفضيل السرعة
   على صحة المحتوى (الدرس المستفاد من خلل التحميل الكسول في الخطوة ١).
   وحدات assets/academy/*.js تُعامَل كمنطق حيّ (الشبكة أولًا) بنفس
   معاملة board-engine/world-state — لا فرق في الفلسفة.

   «ساحة النحو» (v80): صفحةُ qatr.html، وخريطةُ data/nahw/*.js
   المستخرَجةُ من «قطر الندى»، ووحداتُ assets/nahw/qatr-*.js —
   كلُّها منطقٌ ومحتوًى حيّ، فتُعامَل بـ«الشبكة أولًا» كبقية
   المحتوى التعليمي، لا كأصولٍ ثابتة.

   إصلاحٌ (v140): «قطر.html» نفسُها كانت **غائبةً عن قائمة الشبكة
   أولًا** منذ v80 رغم التعليق أعلاه — كانت data/*.js وassets/nahw/*.js
   يُجلَبان طازجَين، لكنّ الصفحةَ الحاويةَ نفسَها كانت تُقرأ من
   المخزون المؤقّت، فلا يظهر فيها وسمُ <script> جديدٌ (كقالب
   templates.js أو لسان «تركيب العبارة») لمن زار الساحةَ قبل هذا
   الإصلاح إلّا بعد تنصيبِ نسخةٍ جديدةٍ من عامل الخدمة. أُضيفت
   «qatr» إلى نمط أسماء الصفحات الحيّة.

   حذفُ مختبَر الإعراب (v136): أُزيلت صفحةُ nahw.html وخريطةُ
   data/grammar/*.js ووحداتُ assets/nahw/{lab-ui,grammar-engine,
   authoring,game-engine,game-ui}.js من الحزمة. وكانت ساحةً لا تقوم
   على كتابٍ بعينه، فحلَّت محلَّها ساحةُ «قطر الندى» المستخرَجةُ من
   كتابٍ محقَّق.
   ونجا منها ملفٌّ واحد: data/nahw/templates.js — قالبُ تركيبِ
   عبارةِ الإعراب، وهو صياغةٌ لا محتوًى، فوَرِثَته الساحةُ الجديدة.
   البناءُ المتدرِّج (v141): زِيدت طبقةُ data/nahw/binaa.js — خطواتُ
   سلسلةِ القرارات ومعجمُ سَنَدِها. وهي **صياغةٌ ومِعيارٌ لا محتوًى**
   كتوأمها templates.js، وأحكامُ الكلمات في shawahid.js وحدَها.

   وتمامُ الجملة (v142): زِيدت الخطواتُ الصرفيّة (العاملُ والوصفُ
   الصرفيُّ ونوعُ العلامة) بسَنَدٍ من صورة الكلمة لا من الطبعة،
   وجداولُ لزومِها حارسًا، ولوحةُ الشاهد كلِّه في الختام. وتُجلَب
   assets/html2canvas.min.js عند طلب تنزيل اللوحة صورةً لا قبلَه.

   ثمّ فُعِّل (v139): تُقَطَّع عبارةُ إعراب الطبعة مقاطعَ يُعيد
   الطالبُ بناءَها — «تركيبُ العبارة» في مِشية الشاهد — والقالبُ
   يسمّي خاناتِ المقاطع.

   المرحلة ١٤ (التنظيف الكبير): أُزيلت من الحزمة كل صفحات العالم القديم
   المحذوفة (advanced/legacy-map/world/games وworldmap.js وطبقة
   gate-selector/hall-registry)، وأُضيفت صفحات ركن الملخصات المرجعية
   الجديدة (summaries/*.html) كي تعمل للمعلم دون اتصال.

   المنصّةُ المدرسيّةُ المستقلّة (v582): alsad.html ومدخلُها وقلعتُها
   وركنُ المعلم وسجلّاتُها (school-teacher/school-books) — محتوًى ومنطقٌ
   حيٌّ يُعامَل بـ«الشبكة أولًا» كسائر وحدات الأكاديمية.

   هويّةُ المدرسة المستقلّة (v583): أيقوناتُها الأربعُ وجِلدُها
   (`alsad/assets/alsad-theme.css`) — **منصّتان لا تُشتبهان** في
   شاشة الجهاز ولا في العين (قرارُ المالك ٢٠٢٦-٠٩).

   والفصلُ التامّ (v584): لا بابَ من إحدى المنصّتين إلى الأخرى — حتى
   بديلُ الانقطاع ههنا يسقط بصفحات المدرسة إلى `alsad.html` لا إلى
   مدخل الأكاديمية.

   وقصّةُ المدرسة وعرضُ الدرس (v585): `alsad/assets/intro-alsad.js`
   قصّةٌ افتتاحيّةٌ تخصّ المدرسة، وفي ركن المعلم عرضُ شرائحَ للحصّة
   يُعَدّ من المنهج وبنك الصفّ.

   التخفيف (v586): التخزينُ المسبقُ للقشرة وحدَها (≈١ م.ب) بدل ٢٢ م.ب
   ذرّيّة؛ والباقي عند الطلب. واللوحُ فُكَّ إلى assets/play/{play.css,
   play.js}؛ والصفحاتُ المطويّة (sahat · tower) لا تُشحَن مع التثبيت.

   و«صفّي» (v587): alsad/assets/classroom.js — انضمامُ الطالب إلى
   صفّه وإرسالُ جولته إلى معلّمه. **طبقةٌ زائدةٌ لا شرط**: بلا وركرٍ
   منشورٍ لا تظهر ولا تُرسِل شيئًا.

   وخطّةُ المنهج الرسميّة (v596): alsad/data/school-plan.js — الأسابيعُ
   والحصصُ والمستثنى والأهدافُ ومعجمُ الثروة، وأداةُ «🗓️ خطة المنهج»
   في أدوات المعلم؛ وملخّصاتُ الثانويّة السّتُّ أُعيد بناؤها من كتب
   المقرَّر (alsad/summaries/grade1*-{nahw,balagha}-summary.html + school.css)،
   وسقطت صفحاتُ «جداول الإعراب» المستخرَجةُ من صفحاتٍ متقاعدة.

   وما نصَّت عليه الخطّةُ فأُنشئ (v597): alsad/data/school-diagnostic.js
   (المسحُ التشخيصيُّ باستباناته وجدولِ تفريغ مهاراته وعلاجِ كلِّ مهارة)
   وalsad/data/school-ta3beer.js (فنونُ التعبير الكتابيّ من كتاب الطالب)،
   وصفحتا alsad/summaries/school-mu3jam.html وschool-ta3beer.html، وأدواتُ
   «🔍 المسح التشخيصي» و«✍️ ورقة التعبير» في القلعة.

   ونواتجُ التعلّم (v598): alsad/data/school-outcomes.js — معاييرُ دليل
   المعلّم ونواتجُها كلُّها (١٤٠ ناتجًا في خمسة مجالات) وأسسُ التدريب
   على النصوص وتوجيهاتُ القراءة ومعاييرُ تقويم الأداء الكتابيّ؛
   وصفحةُ alsad/summaries/school-outcomes.html، وأداةُ «🎯 نواتج التعلّم»
   تُنزِل ما اختير منها إلى دفتر التحضير.

   وتوجيهاتُ الأداء (v599): alsad/data/school-guidance.js — كيف يُدرَّب على
   كلِّ مجالٍ (ص ٢٠–٢٧ · ٣٠–٣١ · ٣٤–٣٦) وقيودُ الدليل على واضع
   الاختبار؛ وصفحةُ alsad/summaries/school-guidance.html، وصفُّ الخطّة يفتح
   توجيهَ مجاله، وأداةُ الاختبار تعرض القيود؛ ومعه نموذجا حصّة التحدّث
   (ص ٢٨–٢٩) وفهرسُ نصوص المطالعة (ص ٥٣–٥٨) وأداةُ «🗣️ حصة التحدّث»؛
   وأداةُ «📋 التقويم الخارجي» — نصُّها من المعلّم وأسئلتُها من نواتج
   التعلّم بنصِّها، كما تشترط الخطّة.

   ونماذجُ إعداد الدروس (v600): alsad/data/school-lesson-models.js — أربعُ
   حصصٍ كاملةٍ (ص ٣٨–٥٢) بأسئلتها وإجاباتها النموذجيّة (٨٦ سؤالًا)،
   وصفحةُ alsad/summaries/school-lesson-models.html، وتُعرَض في دفتر التحضير.

   وشرحُ الدرس من الكتاب (v601): عرضُ الدرس صار يقرأ بطاقاتِ الملخّصات
   (متنَ الكتاب المفرَّغَ من صناديق الاستنتاج) ويقدّمها على أسئلة البنك،
   فالشرحُ متنٌ لا امتحان.

   وحلولُ التدريبات (v602): alsad/data/school-solutions.js — السؤالُ من كتاب
   المقرَّر منقولًا من صورة صفحته، والحلُّ من فرسان العربية (لا من
   الكتاب)؛ تُعرَض في «📘 الكتاب وحلوله» وتُطبَع بالحلول أو بدونها.
   وتمَّت (v603) كتبُ النحو الثلاثةُ كلُّها: ١٨ مجموعةً و٥٦٧ بندًا.

   وقُسِم المستودَع (v604): كلُّ ما يخصُّ المدرسةَ صار في `alsad/`
   (assets · data · summaries · worker) — فتبدَّلت مساراتُ الخزن كلُّها،
   وصار `isNetworkFirst` يعرف `‎/alsad/(assets|data)/‎`. والمشتركُ
   على حاله في `assets/` و`data/` (ومنه `data/school-topics.js`:
   ميادينُ الصفوف تظهر في لوحة الأكاديمية أيضًا).

   والعرضُ شرحٌ لا امتحان (v605): «نوعُ العرض» صار منتقًى، وأصلُه
   **شرحٌ من الكتاب بلا سؤالٍ واحد**؛ ولا يُشترَط بنكُ أسئلةٍ لبناء
   العرض، فمجالٌ «قيدَ الإعداد» في البنك له شرحُه. وزيد في مصادر
   الشرح: الثروةُ اللغويّة (معجمُ الخطّة) والتعبيرُ (فنونُه) — يُبنيان
   من سجلَّيهما لا بـfetch، فصفحتاهما تُبنيان بجافاسكربت.

   والسويتشان في أوّل صفحة (v606): 🎒 متعلّم/👨‍🏫 معلّم و🛡️ فردي/👥 جماعي
   صارا في مدخل `alsad.html` لا في القلعة وحدَها، والحالُ واحدةٌ
   لا تُنسَخ؛ وأنماطُهما نزلت إلى `alsad/assets/alsad-theme.css`.

   ونصوصُ المقرَّر (v607): alsad/data/school-nusus.js — «مدخلُ النص»
   في كتاب الطالب منقولًا من صور صفحاته، وهو شرحُ مجالَي **الفهم
   والاستيعاب** و**الحفظ والاستظهار**؛ فصارا مصدرَ شرحٍ في عرض الدرس.
   وتمَّت الصفوفُ الثلاثةُ (v608): ١٦ نصًّا (٦ · ٥ · ٥). وكتابا الحادي
   عشرَ والثاني عشرَ يبدآن بالنصِّ بلا مدخل، فوُسِمت نصوصُهما
   `noMadkhal` ولم يُؤلَّف لها مدخلٌ من عندنا.

   وحلولُ تدريبات البلاغة (v609): زِيد `b10` و`b11` في كتب
   `school-solutions.js`، وتمَّ **كتابُ فنون البلاغة للعاشر** كلُّه:
   ستُّ مجموعاتٍ و١٦٥ بندًا (التشبيهُ بأركانه وأقسامه والتمثيليُّ
   والضمنيُّ والمقلوبُ وأغراضُه). وتمَّ (v610) **بابُ الخبر** من كتاب
   الحادي عشرَ — وهو مقرَّرُ الثاني عشرَ كلُّه بنصِّ الخطّة. **وتمَّت
   البلاغةُ كلُّها** (v611): عشرُ مجموعاتٍ و٢٤٤ بندًا — التشبيهُ للعاشر،
   والخبرُ والإنشاءُ الطلبيُّ (الأمرُ · النهيُ · الاستفهامُ · النداءُ ·
   التمنّي) للحادي عشرَ والثاني عشر. وبُدئت (v612) **التدريباتُ
   العامّةُ** في آخرِ الكتب، **وتمَّت** (v613): سبعُ مجموعاتٍ و٢٨٧ بندًا
   في الكتبِ الأربعة. فتمَّ بذلك **الفصلُ الأوّلُ للثانويّةِ كلُّه**:
   ٣٥ مجموعةً و١٠٩٨ بندًا.

   وإصلاحاتُ التدقيق المعماريّ (v614، `ARCHITECTURE_AUDIT.md`): بنكُ
   المدرسة وملخّصاتُها في القائمة المسبقة، والملخّصاتُ صارت شبكةً أوّلًا؛
   وروابطُ صفحات الحلول والنصوص والتعبير كانت تفتح الصفحةَ السابقة
   (`pdfOffset` بثلاث معادلات) فوُحِّدت على «صفحةُ الكتاب + الفرق»؛
   والفصلُ في ركن المعلم من الاختيار لا مثبَّتًا `'s1'`.

   وطبقةُ الهويّات (v615، المرحلةُ ١ من `ARCHITECTURE_MASTER_PLAN.md`):
   `alsad/data/school-registry.js` مصدرُ السنة والكتب وجسرِ المجال؛
   ومعرّفاتٌ ثابتةٌ للدرس (`L-…` في الخطّة) والناتج (`O-…`) والمهارة
   (`S-…`)، وأصلُ كلِّ سجلّ (`ORIGIN`). واختيارُ المعلّم للنواتج صار
   يُخزَّن بالمعرّفات ويُرحَّل من النصوص عند أوّل فتح.

   وسجلُّ المعلّم المحلّيّ (v616، المرحلةُ ٢): `alsad/assets/store.js` —
   سجلٌّ واحدٌ بنسخةٍ ومرحِّلٍ يحوي بياناتِ المعلّم ونواتجَه المختارة
   (بمفتاح السنة والدرس)، ويُرحِّل المفاتيحَ القديمةَ نسخًا لا محوًا،
   ونسخةٌ احتياطيّةٌ تُصدَّر وتُستعاد من دفتر التحضير.

   والتحضيرُ كيانًا (v617، المرحلةُ ٣): لكلّ درسٍ سجلُّ تحضيرٍ في
   `FrsanStore.preps` بمعرّفه، يُحرَّر في الدفتر ويُحفَظ فورًا بسجلّ
   تعديلاتٍ وحالةِ اعتماد، ويُطبَع مكانَ الأسطر الفارغة، ويدخل عرضَ
   الدرس بتمهيده وواجبه ورقمِ نسخته.

   وإصدارُ المحتوى مستقلًّا عن التطبيق (v618، المرحلةُ ٤): اسمُ المخزون
   = رقمُ التطبيق + بصمةُ `data/content-version.js` (تُستورَد ههنا)، فالمزامنةُ
   الليليّةُ تجدّد المخزونَ بلا رفعٍ يدويّ؛ والصفحاتُ المفتوحةُ تُخطَر
   بالنسخة الجديدة (`alsad/assets/sw-update.js`) فتعرض شريطَ إعادة التحميل.

   والفصلُ والطلّابُ للمعلّم (v619، المرحلةُ ٥): في سجلّه المحلّيّ بلا
   حسابٍ ولا شبكة — يُدخل أسماءَهم أو يلصق قائمتَهم؛ وجدولُ التفريغ
   يُملأ منهم؛ والخادمُ طبقةٌ اختياريّةٌ يُربَط بها الفصل.

   والتقويمُ يعود إلى النظام (v620–v621، المرحلتان ٧ و٨): الورقةُ تُحفَظ
   لقطةً وتُرصَد درجاتُها بأرقام الأخطاء فتُولَّد أدلّةُ مهارات؛ وملاحظاتُ
   الحصّة بوسومٍ سريعة؛ ومؤشّرُ الإتقان يُحسَب من الأدلّة مرجَّحةً بالحداثة
   (لا يُخزَّن رقمٌ يتقادم)، والعلاجُ دورةٌ مغلقةٌ تُقارَن قبلَ تنفيذه وبعدَه.

   والمنهجُ خرج من المحرّك (v622، المرحلةُ ٩): المراحلُ ومداها في
   `school-registry.js STAGES` (مصدرٌ واحدٌ للمدخل والقلعة)، ومصادرُ الشرح
   والمراجعُ في `school-curriculum.js SHARH/REFS` بصفوفها ومساراتها — فلا
   `[10,11,12]` ولا اسمَ ملفٍّ ولا «للصفوف …» في `mu3allim.js` ولا
   `school-mode.js`، ويحرسه `test-alsad.js`.

   والتقارير (v623، المرحلةُ ١٠): تقريرُ طالبٍ تراكميٌّ (درجاتُه ومهاراتُه
   وعلاجُه وملاحظاتُه) وتقريرُ فصلٍ وتقريرُ تنفيذِ المنهج — تُعايَن وتُنزَّل
   ملفًّا يعدّله المعلّمُ قبل الطباعة، ولا رقمَ فيها إلّا وله أصلٌ في السجلّ.

   والقفلُ بحساب (v595): alsad/assets/account.js بوّابةُ الدخول
   والتسجيل، وعنوانُ الوركر alsad/data/alsad-endpoint.js (خلَفُ
   classroom-endpoint.js)؛ وركنُ المعلم دُمج في القلعة فخرجت أنماطُه
   إلى alsad/assets/mu3allim.css، وmu3allim.html إحالةٌ.
   ============================================================ */
/* ============================================================
   إصدارُ التطبيق + إصدارُ المحتوى (v618، المرحلةُ ٤ من الخطّة المعماريّة)
   ============================================================
   كان اسمُ المخزون رقمَ التطبيق وحدَه يُرفَع يدويًّا، فمحتوًى جديدٌ من
   المزامنة الليليّة لا يجدّد المخزونَ حتى يُرفَع الرقمُ بيد. فصار الاسمُ
   مركَّبًا من **رقم التطبيق** (يُرفَع مع كلّ تغييرٍ في القشرة والمحرّك)
   و**بصمةِ المحتوى** (`data/content-version.js` المولَّد في خطّ الإنتاج):
   فتغيُّرُ أيِّهما يُنصِّب عاملَ خدمةٍ جديدًا ويجدّد المخزونَ — ولا
   يحتاج أحدُهما إلى الآخر. والملفُّ المستورَد يُفحَص مع كلّ فحصِ تحديثٍ
   للعامل، فتغيُّرُ البصمة وحدَه يكفي.
   (مخزونٌ واحدٌ باسمٍ مركَّبٍ لا مخزونان: الضمانُ واحدٌ والبساطةُ أكبر؛
   والفرقُ إعادةُ تنزيل ≈٢ م.ب عند تحديث التطبيق.) */
self.window = self;
try { importScripts('data/content-version.js'); } catch (e) { /* بلا بصمةٍ: يبقى رقمُ التطبيق وحدَه */ }
const APP_VERSION = 'alsad-v960';
const CONTENT_HASH = (self.FRSAN_CONTENT_VERSION && self.FRSAN_CONTENT_VERSION.hash) ? String(self.FRSAN_CONTENT_VERSION.hash) : '0';
const CACHE_VERSION = APP_VERSION + '-c' + CONTENT_HASH;

const PRECACHE = [
  /* ============================================================
     القشرةُ وحدَها (v586): ما يلزم لإقلاع المدخلَين واللوح بلا اتصال —
     نحو ميغابايت واحد. وكانت ٢١٢ ملفًّا (٢٢٫٥ م.ب) تُنزَّل **دفعةً
     ذرّيّة** عند أوّل زيارة، ففشلُ ملفٍّ واحدٍ على شبكة مدرسةٍ = لا
     عاملَ خدمةٍ أبدًا (وقعت فعلًا مع banks/sarf.js). وما سوى القشرة —
     البنوكُ والخرائطُ والملخّصاتُ — يُخزَّن **عند أوّل طلبٍ** بمنطق
     الجلب أدناه (الشبكةُ أوّلًا للحيّ، والمخزونُ أوّلًا للثابت)، فما
     زاره الطالبُ مرّةً عمل له بلا اتصال.
     ============================================================ */
  'alsad.html',
  'play.html',
  'alsad-qal3a.html',
  'mu3allim.html',
  /* 🗺️ اللعبةُ الثانيةُ في «اللعبِ والتحدّي» (٢٠٢٦-٠٩-١٩) */
  'rihla.html',
  'manifest-alsad.json',

  'assets/tailwind.css',
  'assets/cairo.css',
  'assets/theme.css',
  'assets/play/play.css',
  'assets/fonts/cairo-arabic-400-normal.woff2',
  'assets/fonts/cairo-arabic-700-normal.woff2',
  'assets/fonts/cairo-arabic-900-normal.woff2',
  'assets/fonts/cairo-latin-400-normal.woff2',
  'assets/fonts/cairo-latin-700-normal.woff2',
  'assets/fonts/cairo-latin-900-normal.woff2',
  /* ✒️ خطّا عرضِ الدرس (٢٠٢٦-٠٩-١٦): Amiri للقرآنِ والشعر، Tajawal
     للواجهة — محلّيّانِ ليعملَ العرضُ على شاشةِ فصلٍ بلا إنترنت. */
  'assets/deck-fonts.css',
  'assets/fonts/amiri-arabic-400-normal.woff2',
  'assets/fonts/amiri-arabic-700-normal.woff2',
  'assets/fonts/tajawal-arabic-400-normal.woff2',
  'assets/fonts/tajawal-arabic-500-normal.woff2',
  'assets/fonts/tajawal-arabic-700-normal.woff2',
  'assets/fonts/tajawal-arabic-800-normal.woff2',
  'assets/fonts/reem-kufi-arabic-500-normal.woff2',
  'assets/fonts/reem-kufi-arabic-700-normal.woff2',
  'assets/fonts/reem-kufi-latin-500-normal.woff2',
  'assets/fonts/reem-kufi-latin-700-normal.woff2',
  'assets/fonts/markazi-text-arabic-400-normal.woff2',
  'assets/fonts/markazi-text-arabic-500-normal.woff2',
  'assets/fonts/markazi-text-arabic-600-normal.woff2',
  'assets/fonts/markazi-text-arabic-700-normal.woff2',
  'assets/fonts/markazi-text-latin-400-normal.woff2',
  'assets/fonts/markazi-text-latin-500-normal.woff2',
  'assets/fonts/markazi-text-latin-600-normal.woff2',
  'assets/fonts/markazi-text-latin-700-normal.woff2',
  'assets/fonts/aref-ruqaa-arabic-400-normal.woff2',
  'assets/confetti.min.js',

  'assets/board-engine.js',
  'assets/play/play.js',
  'assets/review-memory.js',
  'assets/celebrate.js',
  'assets/world-state.js',
  'assets/honors.js',
  'assets/lazy-load.js',
  'assets/arabic-num.js',
  'assets/prefs.js',
  'assets/harakat.js',

  'assets/icons/alsad-192.png',
  'assets/icons/alsad-512.png',
  'assets/icons/alsad-512-maskable.png',
  'assets/icons/alsad-apple-touch.png',
  /* 🎨 صورُ الهويّةِ من Canva (٢٠٢٦-٠٩-٢٧) — ≈٢٩٠ ك.ب كلُّها، فشاشةُ الفصلِ بلا شبكةٍ تراها */
  'alsad/brand/papyrus-tile.webp',
  'alsad/brand/library-1920.webp',
  'alsad/brand/library-1080.webp',
  'alsad/brand/emblem-frame.webp',
  'alsad/brand/illu-lamp.webp',
  'alsad/brand/illu-desk.webp',
  'alsad/brand/illu-done.webp',
  'alsad/brand/cover-fahm.webp',
  'alsad/brand/cover-nahw.webp',
  'alsad/brand/cover-balagha.webp',
  'alsad/brand/cover-ta3beer.webp',
  'alsad/brand/cover-qiraa.webp',

  'assets/src-kind.js',
  'assets/game-edit.js',
  'assets/qiraa-bank.js',
  'assets/academy/feedback.js',
  'alsad/assets/school-mode.js',
  'assets/academy/audio-manager.js',
  'alsad/assets/alsad-theme.css',
  'alsad/assets/icons.js',
  'alsad/assets/pages.js',
  'alsad/assets/float-tools.js',
  'alsad/assets/intro-alsad.js',
  'alsad/assets/alsad-path.js',
  'alsad/assets/alsad-wheel.css',
  'alsad/assets/aldhad-live.css',
  'alsad/data/school-board.js',
  /* 📖 سجلُّ صفحاتِ الكتابِ صورًا — والصورُ نفسُها تُخزَّن عند أوّلِ فتح */
  'alsad/data/school-book-pages.js',
  'alsad/data/school-nb-pages.js',
  'alsad/assets/alsad-shell.js',
  'alsad/assets/tashkhis.js',
  'alsad/assets/kashf.js',
  'alsad/assets/docx-out.js',
  'alsad/assets/pdf-out.js',
  'assets/html2canvas.min.js',
  'alsad/assets/deck-seq.js',
  'alsad/assets/mu3allim.js',
  'alsad/assets/store.js',
  'alsad/assets/sync.js',
  'alsad/assets/sw-update.js',
  'alsad/assets/classroom.js',
  'alsad/assets/account.js',
  'alsad/assets/mu3allim.css',
  'alsad/assets/rihla.css',
  'alsad/assets/rihla.js',

  'data/topics.js',
  'data/counts.js',
  'data/content-version.js',
  'data/bank-manifest.js',
  'alsad/data/school-registry.js',
  'alsad/data/school-curriculum.js',
  'data/school-topics.js',
  'alsad/data/school-teacher.js',
  'alsad/data/school-books.js',
  'data/audio-manifest.js',
  'data/feedback-endpoint.js',
  'alsad/data/alsad-endpoint.js',
  'alsad/data/school-plan.js',
  'alsad/data/school-diagnostic.js',
  'alsad/data/school-ta3beer.js',
  'alsad/data/school-outcomes.js',
  'alsad/data/school-guidance.js',
  'alsad/data/school-lesson-models.js',
  'alsad/data/school-solutions.js',
  'alsad/data/school-exams.js',
  'alsad/data/school-taqyeem.js',
  'alsad/data/school-mudhakkira.js',
  'alsad/data/school-mudhakkira-tawjih.js',
  'alsad/data/school-book-sharh.js',
  'alsad/data/school-decks.js',
  'alsad/data/school-watch.js',
  'alsad/data/school-nusus.js',
  'alsad/data/school-rihla.js',
  'alsad/data/school-summary-shots.js',

  /* بلا اتّصالٍ من أوّل فتحة (v614): بنكُ المدرسة وملخّصاتُها لم يكونا
     في القائمة، فأوّلُ استعمالٍ في مدرسةٍ بلا شبكةٍ كان بلا لوحٍ ولا
     اختبارٍ ولا شرح (التدقيق المعماري §٩). ≈٦٨٠ ك.ب مجتمعةً. */
  'banks/alsad.js',
  'banks/alsad-thanawi.js',
  'alsad/summaries/general.css',
  'alsad/summaries/school.css',
  'alsad/summaries/grade10-nahw-summary.html',
  'alsad/summaries/grade10-balagha-summary.html',
  'alsad/summaries/grade11-nahw-summary.html',
  'alsad/summaries/grade11-balagha-summary.html',
  'alsad/summaries/grade12-nahw-summary.html',
  'alsad/summaries/grade12-balagha-summary.html',
  'alsad/summaries/school-mu3jam.html',
  'alsad/summaries/school-ta3beer.html',
  'alsad/summaries/school-outcomes.html',
  'alsad/summaries/school-guidance.html',
  'alsad/summaries/school-lesson-models.html',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        /* 🖼️ خزينُ صورِ العرضِ (`frsan-deck-img`) يبقى عبر التحديثات — تملؤه الأمُّ للعرضِ بلا شبكة */
        return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION && k !== 'frsan-deck-img'; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
      /* إشعارُ الصفحات المفتوحة بأنّ نسخةً جديدةً تولّت — فتعرض شريطَ
         «أعِدِ التحميل» (alsad/assets/sw-update.js) بدل أن تبقى على كودٍ
         قديمٍ بلا علم (التدقيق §٩). */
      .then(function () {
        return self.clients.matchAll({ type: 'window' }).then(function (cs) {
          cs.forEach(function (c) { try { c.postMessage({ type: 'frsan-sw-updated', app: APP_VERSION, content: CONTENT_HASH }); } catch (e) {} });
        });
      })
  );
});

// محتوى تعليمي/منطقي حيّ — يُطلب من الشبكة أولًا دائمًا؛ التخزين المؤقت للطوارئ فقط.
function isNetworkFirst(pathname) {
  return /\/banks\//.test(pathname)
    || /\/data\//.test(pathname)
    /* و`check.html` صفحةُ فحصِ الجهاز: تُجلَب من الشبكةِ أبدًا — فلا
       يُفحَص جهازٌ بنسخةٍ محفوظةٍ من فحصٍ قديم. */
    || /(^|\/)(play|alsad|alsad-qal3a|rihla|mu3allim|check)\.html$/.test(pathname)
    || pathname === '/' || pathname.endsWith('/')
    || /\/assets\/(board-engine|world-state|honors|lazy-load|intro|prefs|arabic-num|harakat)\.js$/.test(pathname)
    /* وحداتُ الساحات منطقٌ حيٌّ كمنطق اللوحة — فالشبكةُ أوّلًا، والمخزونُ
       للإقلاع بلا اتصالٍ لا لتفضيل السرعة على صحّة العلم. */
    || /\/assets\/(academy|nahw|balagha|play)\//.test(pathname)
    || /\/alsad\/(assets|data|summaries)\//.test(pathname);
}

// فحص سلامة أوّلي قبل تخزين استجابة بنك أسئلة: حجم معقول وبنية متوقَّعة —
// لا نخزّن ردًّا فارغًا أو تالفًا قد يُقرأ لاحقًا كأنه بنك أسئلة صحيح.
function looksLikeValidBank(text) {
  return typeof text === 'string' && text.length > 200 && text.indexOf('FRSAN_BANK') !== -1;
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isBank = /\/banks\//.test(url.pathname);

  if (isNetworkFirst(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (!res || !res.ok) throw new Error('network response not ok');
        /* ⚠️ **والنسخةُ تُؤخَذ قبل أن يُسلَّم الردُّ لا بعده** (مراجعة ٢٠٢٦-١٠-١٤، قِيسَ في كروميوم):
           كان `res.clone()` في جوفِ `caches.open().then` — والردُّ قد سُلِّمَ للصفحةِ فاستُهلِك متنُه،
           فيرمي `clone` «body is already used» صامتًا ولا يُخزَّن شيء: ملفٌّ جُلِبَ بالشبكةِ لم يُحفَظْ
           قطّ، فلا تحديثَ لنسختِه ولا وجودَ له بلا اتصال. */
        if (isBank) {
          const forBank = res.clone(), forCache = res.clone();
          return forBank.text().then(function (text) {
            if (looksLikeValidBank(text)) {
              caches.open(CACHE_VERSION).then(function (c) { c.put(req, forCache); });
            }
            return res;
          });
        }
        const copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          /* بديلُ الانقطاع: لا أكاديميّةَ في هذا المستودَع (انفصلت إلى
             alsadeq)، فكلُّ تنقّلٍ منقطعٍ يسقط إلى alsad.html وحدَها. */
          if (req.mode === 'navigate') {
            return caches.match('alsad.html');
          }
          return new Response('', { status: 503, statusText: 'offline and not cached' });
        });
      })
    );
    return;
  }

  // أصول ثابتة نادرة التغيّر (خطوط، تنسيقات، مكتبات) — التخزين المؤقت أولًا يكفي.
  event.respondWith(
    caches.match(req).then(function (cached) {
      return cached || fetch(req).then(function (res) {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    })
  );
});
