/* ============================================================
   شجرةُ الأراضي والميادين — دارُ الضاد (المنصّة المدرسيّة)
   ============================================================
   ⛑ **نُقِّيت من علومِ الحوزة ٢٠٢٦-٠٩-٢٠**: كان هذا الملفُّ يحمل
   ثلاثين أرضًا — تسعًا وعشرين منها حوزويّةً (نحوٌ وصرفٌ وبلاغةٌ وإملاءٌ
   وتفسيرٌ ومنطقٌ وأصول) وأرضًا واحدةً للمدرسة. وانتقلت دارُ الصادقِ
   بكاملها إلى مستودَعِها (`alsadeq`) فحُذفت بنوكُها من هنا، **وبقيت
   أراضيها معروضةً في اللوحِ بلا بنوك**: من اختار «أرضَ النحو» طلب
   `banks/nahw.js` المحذوفَ فسقطَ اللوحُ بـ«bank integrity check failed»
   (اثنان وثلاثون ملفَّ بنكٍ مفقودٍ، قِيسَت بالتشغيل لا بالتقدير).

   ⛔ **فلا تُزاد ههنا أرضٌ لا بنكَ لها على القرص** — يقيسه
   `tools/check-separation.js` ويقف عليه `checks.yml`.

   والميادينُ نفسُها ليست ههنا: ميادينُ الصفوفِ في
   `data/school-topics.js` تُدمَج في `FRSAN.topics` وقتَ التحميل.
   ============================================================ */
(function () {
  var FRSAN = window.FRSAN = window.FRSAN || {};

  // ===== الأراضي =====
  // أرضٌ واحدةٌ: المدرسة. وبنوكُها `banks/alsad.js` و`banks/alsad-thanawi.js`.
  FRSAN.lands = [
    { id: 'madrasa', name: 'المدرسة', icon: '🏫', color: 'violet',  book: 'التعليم العام — دولة الكويت (ابتدائي، متوسط، ثانوي)', boss: 'حارس المدرسة',
      desc: 'الدرج الأول نحو إتقان العربية، مرحلةً بعد مرحلة.', motif: 'lamp' },
  ];
  // توافق خلفي: كان الاسمُ `disciplines` قبل أن يصير `lands`.
  FRSAN.disciplines = FRSAN.lands;

  // ===== مستويات الصعوبة (النقاط) =====
  FRSAN.levels = [100, 200, 300, 400, 500, 600];

  // ===== أحجام اللوحة الجاهزة =====
  FRSAN.boardSizes = [
    { id: 'small',  name: 'سريعة',  cols: 3, rows: 4, desc: '3 ميادين × 4 مستويات' },
    { id: 'medium', name: 'متوسطة', cols: 4, rows: 5, desc: '4 ميادين × 5 مستويات' },
    { id: 'large',  name: 'ملحمة',  cols: 6, rows: 6, desc: '6 ميادين × 6 مستويات' },
  ];

  // ===== الميادين =====
  // فارغةٌ ههنا قصدًا: `data/school-topics.js` يملؤها بميادين الصفوف
  // (يُحمَّل بعد هذا الملفّ في كلِّ صفحةٍ تحتاج الميادين).
  FRSAN.topics = [];

  // ===== العلوم (طبقةُ عرضٍ فوق الميادين) =====
  // كانت تقسم علومَ الحوزة؛ ولا علمَ في المدرسة غيرُ أرضِها، فتُترك
  // فارغةً ويبقى الاسمُ لئلّا ينكسر مستهلكٌ قديم.
  FRSAN.sciences = [];
  FRSAN.rutab = [];

  // ===== البطاقات الجاهزة =====
  FRSAN.presets = [
    { id: 'g10', kind: 'grade', name: 'مقرر الصف العاشر',  icon: '📕', color: 'emerald', topics: ['school-g10'] },
    { id: 'g11', kind: 'grade', name: 'مقرر الحادي عشر',   icon: '📗', color: 'indigo',  topics: ['school-g11'] },
    { id: 'g12', kind: 'grade', name: 'مقرر الثاني عشر',   icon: '📘', color: 'fuchsia', topics: ['school-g12'] },
  ];

  // ===== دوال مساعدة =====
  // تُرجع معرفات ميادين البطاقة الجاهزة (topics صريحة أو أراضٍ كاملة).
  FRSAN.resolveTopicIds = function (preset) {
    preset = preset || {};
    if (preset.topics) return preset.topics.slice();
    var match = preset.match || preset;
    return FRSAN.topics.filter(function (t) {
      if (match.lands && match.lands.indexOf(t.land) === -1) return false;
      return true;
    }).map(function (t) { return t.id; });
  };

  FRSAN.topicById = function (id) {
    var hit = FRSAN.topics.filter(function (t) { return t.id === id; })[0];
    if (hit) return hit;
    // الوسوم البديلة (aliases) القديمة في البنوك تُحسم إلى ميدانها الأصلي،
    // فلا يظهر للاعب معرّف لاتيني خام مكان الاسم العربي.
    return FRSAN.topics.filter(function (t) {
      return (t.aliases || []).indexOf(id) !== -1;
    })[0];
  };
  FRSAN.landById = function (id) {
    return FRSAN.lands.filter(function (d) { return d.id === id; })[0];
  };
  // توافق خلفي
  FRSAN.disciplineById = FRSAN.landById;

  // ميادين علمٍ ما: بالقاعدة (t.sci || t.land) === معرّف العلم.
  FRSAN.topicsForScience = function (sciId) {
    return FRSAN.topics.filter(function (t) { return (t.sci || t.land) === sciId; });
  };
  FRSAN.scienceById = function (id) {
    return FRSAN.sciences.filter(function (s) { return s.id === id; })[0];
  };
  FRSAN.sciencesInRutba = function (rutbaId) {
    return FRSAN.sciences.filter(function (s) { return s.rutba === rutbaId; });
  };
})();
