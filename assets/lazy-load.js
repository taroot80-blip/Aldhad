/* ============================================================
   تحميل كسول لبنوك الأسئلة — منصة فرسان العربية
   ============================================================
   يحمّل play.html بنوك الأسئلة الفعلية (banks/*.js) عند بدء معركة
   فقط، ولميادينها المختارة تحديدًا، بدل الـ11 ملفًا كاملة (~900 كيلوبايت)
   في كل زيارة. يعتمد على data/bank-manifest.js وdata/topics.js
   (يجب تحميلهما أولاً).
   ============================================================ */
window.FrsanLazy = (function () {
  function resolveBankFiles(topicIds) {
    var F = window.FRSAN, M = window.FRSAN_BANK_FILES;
    var files = {};
    (topicIds || []).forEach(function (id) {
      var t = F && F.topicById ? F.topicById(id) : null;
      if (!t) return;
      var list;
      if (t.gradeMatch) {
        // كل الصفوف من أرض المدرسة: محتوى الثانوية كان يُسحب من بنوك النحو
        // والصرف والبلاغة (gradeExtra)، ثم فُصل إلى banks/alsad-thanawi.js
        // ضمن الأرض نفسها — فمناهج الكويت تتغيّر سنويًّا ولا يجوز أن يمسّ
        // تبديلُها بنوك العلوم. ويبقى gradeExtra مقروءًا لأي إضافةٍ لاحقة.
        list = (M.byLand.madrasa || []).concat(M.gradeExtra[t.gradeMatch] || []);
      } else {
        list = M.byLand[t.land] || [];
      }
      list.forEach(function (f) { files[f] = true; });
    });
    return Object.keys(files);
  }

  // تتبّع الملفات المحمَّلة/قيد التحميل لمنع حقن <script> لنفس الملف مرتين — بنوك
  // الأسئلة تستخدم نمط concat عند التحميل، فإعادة تنفيذها يكرّر الأسئلة في الذاكرة.
  var pending = {};
  function loadScript(src) {
    if (pending[src]) return pending[src];
    pending[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      // عنصر <script> المُنشأ ديناميكيًا افتراضيًا async=true، فقد ينفَّذ بمجرد
      // اكتمال تنزيله بلا ترتيب — إن سبق ملف الفصول التكميلية (concat) ملفَّه
      // الأساسي (تعيين مباشر) يُمحى كل ما أضافه. async=false يعيد ترتيب
      // التنفيذ لترتيب الإدراج نفسه (خلل حقيقي اكتُشف بالاختبار الفعلي).
      s.async = false;
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { delete pending[src]; reject(new Error('failed to load ' + src)); };
      document.head.appendChild(s);
    });
    return pending[src];
  }

  // تحقّق دلالي بعد التحميل: عدد أسئلة كل ميدان الفعلي يقارَن بالعدّاد المرجعي
  // المولَّد سلفًا (data/counts.js) — يكشف أي نقص لا يظهر كخطأ شبكة (مثل خلل
  // التسابق في التحميل الديناميكي الذي أُصلح في الخطوة ٢: بنك يُحمَّل جزئيًا
  // بلا أي استثناء ظاهر). يُرجع مصفوفة فارغة إن كان كل شيء سليمًا.
  function verifyBankIntegrity(topicIds) {
    var F = window.FRSAN, counts = window.FRSAN_COUNTS, B = window.FrsanBoard;
    if (!F || !counts || !B) return [];
    var all = B.allQuestions();
    var problems = [];
    (topicIds || []).forEach(function (id) {
      var expected = counts[id];
      if (expected == null) return;
      var meta = F.topicById(id);
      if (!meta) return;
      var actual = B.questionsFor(meta, all).length;
      if (actual < expected) problems.push({ id: id, expected: expected, actual: actual });
    });
    return problems;
  }

  function landsForTopics(topicIds) {
    var F = window.FRSAN, lands = {};
    (topicIds || []).forEach(function (id) {
      var meta = F.topicById(id);
      if (!meta) return;
      if (meta.gradeMatch) {
        lands.madrasa = true;   // كل الصفوف في أرض المدرسة بعد الفصل
      } else {
        lands[meta.land] = true;
      }
    });
    return Object.keys(lands);
  }

  // يُرجع Promise تكتمل بعد تحميل كل بنوك الميادين المطلوبة والتحقّق من سلامتها
  // (أو فورًا إن كانت محمَّلة أصلاً وسليمة). عند نقص، يصفّر الأراضي المتأثرة
  // ويعيد تحميل ملفاتها من الشبكة مباشرة (تجاوز أي تخزين مؤقت) مرة واحدة فقط.
  function loadTopicBanks(topicIds) {
    var files = resolveBankFiles(topicIds);
    return Promise.all(files.map(loadScript)).then(function () {
      var problems = verifyBankIntegrity(topicIds);
      if (!problems.length) return;

      var lands = landsForTopics(topicIds);
      var retryFiles = {};
      lands.forEach(function (land) {
        (window.FRSAN_BANK_FILES.byLand[land] || []).forEach(function (f) { retryFiles[f] = true; });
      });
      // نصفّر بيانات الأراضي المتأثرة أولًا لئلا يتكرّر السؤال نفسه عند إعادة
      // تنفيذ نمط concat فوق بيانات ناقصة أصلاً.
      lands.forEach(function (land) { if (window.FRSAN_BANK) delete window.FRSAN_BANK[land]; });

      var toReload = Object.keys(retryFiles);
      toReload.forEach(function (f) { delete pending[f]; });
      return Promise.all(toReload.map(function (f) { return loadScript(f + '?retry=' + Date.now()); })).then(function () {
        var stillBroken = verifyBankIntegrity(topicIds);
        if (stillBroken.length) throw new Error('bank integrity check failed after retry: ' + JSON.stringify(stillBroken));
      });
    });
  }

  return { resolveBankFiles: resolveBankFiles, loadTopicBanks: loadTopicBanks, loadScript: loadScript, verifyBankIntegrity: verifyBankIntegrity };
})();
