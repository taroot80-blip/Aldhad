/* ============================================================
   🖼️ أيقوناتُ التحكّم — طقمٌ خطّيٌّ واحد (نظامُ الصاد ٢٠٢٦-٠٩-١٦)
   ============================================================
   قرارُ المالك الثالث في المراجعةِ الناقدة («موافق، نفّذْ كلَّ مقترحاتك»):
   **أزرارُ التحكّمِ أيقوناتٌ خطّيّةٌ، والإيموجي للمحتوى**.

   ⚖️ **والعلّة**: الإيموجي يُرسَم بخطِّ النظام — فزرُّ «⚙️» على ويندوز غيرُه
   على آيفون غيرُه على تلفازِ الفصل، وهويّةُ الزرِّ تتبدّل بالجهاز؛ ويصير
   رمزًا ١٢px ضائعًا في دائرةٍ ٤٨px.

   ⚖️ **ولمَ طبقةٌ لا تعديلُ مئةِ موضع**: الأزرارُ الرمزيّةُ في الشيفرة
   مكتوبةٌ بأوامرَ موثَّقةٍ («إيموجي دالٌّ يكفي» ٠٩-١٥) ولها حرّاسٌ تقرأ
   نصَّها. فتبقى كما هي، وهذه الطبقةُ **ترسم الأيقونةَ فوقها**:
     ▸ تُحوَّل **الأزرارُ الرمزيّةُ وحدَها** — ما نصُّه إيموجي واحدٌ بلا
       كلمةٍ، **وله `aria-label` أو `title`** (فهو زرٌّ مقصودٌ لا حرفٌ في جملة).
     ▸ **والإيموجي باقٍ في الزرِّ** مخفيًّا بصريًّا (`.fi-e`) — فنصُّ الزرِّ
       لم يتبدّل لمن يقرؤه (الحرّاسُ · الشيفرةُ التي تبدّل الرمز).
     ▸ **وما يُرسَم بعدُ يُحوَّل** — مراقبٌ واحدٌ على الصفحة.
   ⛔ **والأزرارُ ذواتُ الكلماتِ لا تُمَسّ** («📓 حضِّرْه»): الإيموجي فيها
   جزءٌ من اللفظ.

   🏛️ **والمرحلةُ الأولى من إخراجِ الإيموجي** (أمرُ المالك ٢٠٢٦-٠٩-١٧: «الإيموجي
   يفقد المنصّةَ الفخامة… ابدأْ بالمرحلةِ الأولى»): زِيدَ على الأزرارِ الرمزيّةِ
   موضعان **بارزان** لا أكثر — **رمزُ بابِ اللوحِ وبطاقةِ الأداة** (`HOLDER`)
   و**رمزُ صدرِ عنوانِ الأداة** (`HEAD`). وسائرُ الإيموجي في المتنِ باقٍ على
   التدريج. ⚖️ **والقاعدةُ هي هي**: الإيموجي يبقى نصًّا مخفيًّا (`.fi-e`) فلا
   يتبدّل `textContent` لحارسٍ ولا لشيفرةٍ تقرؤه.

   📐 **والرسمُ بأسلوبِ Lucide** (خطٌّ ٢، زوايا مستديرة، مربّعُ ٢٤) — مساراتٌ
   مكتوبةٌ ههنا بيدٍ، فلا مكتبةَ ولا شبكة. ⚖️ **والسهامُ للعربيّة**:
   «رجوع» يشير إلى **اليمين**.

   🎞️ **ويعمل في العرضِ المنزَّل** أيضًا: `FrsanIcons.inline()` تردُّ هذه
   الشيفرةَ نصًّا يُضمَّن في ملفِّ العرضِ فيعمل بلا المنصّة.
   ============================================================ */
(function (root) {
  'use strict';
  function factory() {
    var PATHS = {
      back:     '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
      devtools: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M9 9l-2 2 2 2M15 9l2 2-2 2"/>',
      sync:     '<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7L21 16"/><path d="M16 16h5v5"/>',
      exit:     '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>',
      download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
      up:       '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
      down:     '<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>',
      doc:      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
      eye:      '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
      eyeoff:   '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.4 0 10 8 10 8a17 17 0 0 1-2.2 3.2"/><path d="M6.6 6.6C3.9 8.4 2 12 2 12s3.6 8 10 8a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/>',
      edit:     '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      plus:     '<path d="M12 5v14M5 12h14"/>',
      trash:    '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 1H8a2 2 0 0 1-2-1L5 6"/>',
      x:        '<path d="M18 6 6 18M6 6l12 12"/>',
      undo:     '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
      print:    '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
      pin:      '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      /* 📌 دبّوسُ التثبيت — غيرُ 📍 علامةِ المكان (أمرُ المالك ٢٠٢٦-١٠-٠٣: «أيقونةُ حفظِ الموضعِ دبّوسٌ لا موقع») */
      pushpin:  '<path d="M12 17v5"/><path d="M5 17h14v-1.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2Z"/>',
      note:     '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5Z"/><path d="M15 3v6h6"/><path d="M7 13h6M7 17h4"/>',
      book:     '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z"/>',
      laser:    '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
      board:    '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/><path d="M6 13l3-4 3 3 3-4 3 5"/>',
      /* 🎡 عجلةُ الحظّ — دولابٌ بمحورٍ وقاعدة (أمرُ المالك ٢٠٢٦-١٠-٠٥: «كنمطِ بقيّةِ الأيقوناتِ لا إيموجي») */
      wheel:    '<circle cx="12" cy="10" r="2"/><path d="M12 2v6M5.1 6 10.3 9M18.9 6l-5.2 3M5.1 14l5.2-3M18.9 14l-5.2-3"/><path d="M5.6 16.5a8 8 0 1 1 12.8 0"/><path d="m9 22 3-10 3 10M7.5 22h9"/>',
      pause:    '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
      play:     '<path d="M6 4l14 8-14 8Z"/>',
      lock:     '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      link:     '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
      search:   '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
      check:    '<path d="M20 6 9 17l-5-5"/>',
      chart:    '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
      message:  '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/><path d="M8 9h8M8 13h5"/>',
      /* ═══ الطقمُ الثاني — المرحلةُ الثانية: إخراجُ الإيموجي كلِّه (٢٠٢٦-٠٩-١٧) ═══ */
      warn:     '<path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
      ban:      '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
      hourglass:'<path d="M6 2h12M6 22h12"/><path d="M6 2c0 4 6 6 6 10S6 18 6 22"/><path d="M18 2c0 4-6 6-6 10s6 6 6 10"/>',
      clock:    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      bell:     '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
      flag:     '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1Z"/><path d="M4 22v-7"/>',
      star:     '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.2-5.4-2.9-5.4 2.9 1-6.2L3.2 9.5l6.1-.9Z"/>',
      sparkle:  '<path d="m12 3 1.9 4.7L18.6 9.6l-4.7 1.9L12 16.2l-1.9-4.7L5.4 9.6l4.7-1.9Z"/><path d="M19 15v4M17 17h4"/>',
      bulb:     '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a6 6 0 0 0-4 10.5c.8.9 1 1.7 1 2.5h6c0-.8.2-1.6 1-2.5A6 6 0 0 0 12 2Z"/>',
      key:      '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.8 12.2 21 2"/><path d="M17 6l3 3M14.5 8.5l3 3"/>',
      save:     '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M8 21v-7h8v7"/><path d="M8 3v5h6"/>',
      compass:  '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5.2-5.2 2 2-5.2Z"/>',
      cap:      '<path d="M12 4 2 9l10 5 10-5Z"/><path d="M6 11.5V17c0 1.5 3 3 6 3s6-1.5 6-3v-5.5"/>',
      scroll:   '<path d="M6 3h12a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6"/><path d="M4 6a2 2 0 0 1 4 0v12"/><path d="M11 8h6M11 12h6"/>',
      shuffle:  '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
      folders:  '<path d="M20 20H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2Z"/><path d="M2 16V6a2 2 0 0 1 2-2h4"/>',
      table:    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
      image:    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
      question: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><path d="M12 18h.01"/>',
      crescent: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5Z"/>',
      ruler:    '<path d="M2 15 15 2l7 7L9 22Z"/><path d="M6 11l2 2M9 8l2 2M12 5l2 2"/>',
      pulse:    '<path d="M2 12h4l2.5-7 4 14L15 12h7"/>',
      circle:   '<circle cx="12" cy="12" r="9"/>',
      dot:      '<circle cx="12" cy="12" r="6"/>',
      handshake:'<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 15 2.5 2.5a1.4 1.4 0 0 0 2-2L13 10"/><path d="M8.5 7 4 11.5a2.8 2.8 0 0 0 4 4l1.5-1.5"/><path d="M13 10 9 6l-4 4"/><path d="m15 8 4-4 3 3-4 4"/>',
      hand:     '<path d="M18 11V6a1.5 1.5 0 0 0-3 0"/><path d="M15 10V4a1.5 1.5 0 0 0-3 0v6"/><path d="M12 10V5a1.5 1.5 0 0 0-3 0v7"/><path d="M9 12V8a1.5 1.5 0 0 0-3 0v7a7 7 0 0 0 7 7h1a6 6 0 0 0 6-6v-5a1.5 1.5 0 0 0-3 0"/>',
      quiet:    '<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v1a7 7 0 0 1-11.5 5.4"/><path d="M5 10v1c0 .9.2 1.8.5 2.6"/><path d="M3 3l18 18"/>',
      fwd:      '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
      cloud:    '<path d="M17.5 19H7a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.75 4.75 0 0 1-.5 9.5Z"/>',
      castle:   '<path d="M3 21V8l3 2 3-3 3 3 3-3 3 3 3-2v13Z"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
      mirror:   '<rect x="6" y="2" width="12" height="15" rx="6"/><path d="M12 17v5M9 22h6"/>',
      puzzle:   '<path d="M10 3h4a1 1 0 0 1 1 1v1.5a1.5 1.5 0 1 0 3 0V4a1 1 0 0 1 1-1h1v4.5a1.5 1.5 0 1 1 0 3V21H3v-4.5a1.5 1.5 0 1 0 0-3V9h4.5a1.5 1.5 0 1 1 3 0V4a1 1 0 0 1-.5-1Z"/>',
      trenddown:'<path d="M22 17 13.5 8.5l-5 5L2 7"/><path d="M16 17h6v-6"/>',
      info:     '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
      gem:      '<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20M9 3 7 9l5 12M15 3l2 6-5 12"/>',
      feather:  '<path d="M20.2 3.8a6 6 0 0 0-8.5 0L4 11.5V20h8.5l7.7-7.7a6 6 0 0 0 0-8.5Z"/><path d="M16 8 2 22"/><path d="M17.5 10.5H9"/>',
      flame:    '<path d="M12 22c4 0 7-2.8 7-6.5 0-4.5-4.5-6.5-4-11.5-3 1-5 4-5 6.5 0 1.5-1 2-1.5 1.2C7.5 10 7 9 7 8c-1.3 1.6-2 3.6-2 7.5C5 19.2 8 22 12 22Z"/>',
      bolt:     '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
      cards:    '<rect x="3" y="7" width="12" height="14" rx="2"/><path d="M8 4h8a3 3 0 0 1 3 3v10"/>',
      expand:   '<path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/>',
      eraser:   '<path d="m19.5 12.5-7 7a2 2 0 0 1-3 0l-5-5a2 2 0 0 1 0-3l7-7a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3Z"/><path d="M8 21h13"/><path d="m9 10 5 5"/>',
      square:   '<rect x="4" y="4" width="16" height="16" rx="2"/>',
      phone:    '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
      archive:  '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
      camera:   '<path d="M20 19H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2Z"/><circle cx="12" cy="13" r="3.5"/>',
      tools:    '<path d="M14.7 6.3a4 4 0 0 0 5 5L22 20l-2 2-8.7-8.7a4 4 0 0 1-5-5Z"/><path d="m8 8-6 6 4 4 6-6"/>',
      bandage:  '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
      bag:      '<path d="M5 8h14l1 13H4Z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
      trophy:   '<path d="M8 3h8v6a4 4 0 0 1-8 0Z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 21h6M10 17h4"/>',
      basket:   '<path d="M3 9h18l-2 11H5Z"/><path d="m8 9 3-6M16 9l-3-6"/>',
      scale:    '<path d="M12 3v18M7 21h10"/><path d="M4 7h16"/><path d="m4 7-2 6h4Z"/><path d="m20 7-2 6h4Z"/>',
      clip:     '<path d="M21 9.5 12.5 18a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7.5-7.5"/>',
      teacher:  '<circle cx="8" cy="6" r="3"/><path d="M2 20v-1.5A4.5 4.5 0 0 1 6.5 14h3A4.5 4.5 0 0 1 14 18.5V20"/><rect x="13" y="3" width="9" height="7" rx="1"/><path d="M15.5 6h4"/>',
      bot:      '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M9 4h6"/><path d="M9 13h.01M15 13h.01"/><path d="M9.5 17h5"/>',
      sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
      /* ═══ أيقوناتُ المحتوى — أبوابُ اللوحِ وعناوينُ الأدوات (المرحلةُ الأولى ٢٠٢٦-٠٩-١٧) ═══ */
      users:    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
      user:     '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      listcheck:'<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 14l2 2 4-4"/>',
      notebook: '<path d="M6 2h13a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M4 7h4M4 12h4M4 17h4"/>',
      present:  '<rect x="2" y="3" width="20" height="13" rx="2"/><path d="M12 16v5"/><path d="M8 21h8"/><path d="M7 8h10M7 11.5h6"/>',
      library:  '<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M4 17.5h16"/><path d="M10 2v7l2.5-1.8L15 9V2"/>',
      filepen:  '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M14 3v5h5"/><path d="M18.4 13.6a2 2 0 0 1 2.8 2.8L17 20.6l-3 .7.7-3Z"/>',
      page:     '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M15 2v5h5"/>',
      swords:   '<path d="M21 3h-3l-9 9 3 3 9-9Z"/><path d="M3 3h3l9 9-3 3-9-9Z"/><path d="M6.5 16.5 3 20l1 1 3.5-3.5"/><path d="M17.5 16.5 21 20l-1 1-3.5-3.5"/>',
      trend:    '<path d="M22 7 13.5 15.5l-5-5L2 17"/><path d="M16 7h6v6"/>',
      target:   '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
      mic:      '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
      school:   '<path d="M12 2 2 8h20Z"/><path d="M6 8v14M18 8v14"/><path d="M3 22h18"/><path d="M14 22v-5a2 2 0 0 0-4 0v5"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>'
    };
    /* الإيموجي ← الأيقونة. ⚖️ و⬇️ رمزان: «تنزيلٌ» إن قال اسمُه ذلك، وإلّا «نزول» */
    var MAP = {
      '⬅': 'back', '←': 'back', '⚙': 'settings', '⚙🖥': 'devtools', '🔄': 'sync', '🔁': 'sync', '🚪': 'exit',
      '⬇': 'down', '⬆': 'up', '📋': 'doc', '👁': 'eye', '🙈': 'eyeoff', '✏': 'edit', '➕': 'plus',
      '🗑': 'trash', '✕': 'x', '✖': 'x', '↶': 'undo', '🖨': 'print', '📍': 'pin', '🗒': 'note',
      '📖': 'book', '🔴': 'laser', '🪧': 'board', '⏸': 'pause', '▶': 'play', '🔒': 'lock', '🔗': 'link', '🔎': 'search',
      '📊': 'chart', '📩': 'message', '🎡': 'wheel'
    };
    /* ⇄ ما يُقلَب للعربيّة: الورقُ والدفترُ لهما كعبٌ ومَطوًى، وموضعُهما
       في العربيّةِ يمينٌ لا يسار (وسهمُ «رجوع» قبلَهما على هذا). */
    var FLIP = { notebook: 1, filepen: 1, page: 1, doc: 1, note: 1, library: 1 };
    var DL = /تنزيل|نزِّل|نزّل|نزل/;
    /* ═══ أيقوناتُ المحتوى (المرحلةُ الأولى ٢٠٢٦-٠٩-١٧) ═══
       أمرُ المالك: «الإيموجي يفقد المنصّةَ الفخامة، فماذا تقترح بديلًا فخمًا
       معبِّرًا؟» — فاقتُرِحت الأيقونةُ الخطّيّةُ بلونِ الحبر (وهي الخطوةُ المنصوصةُ
       في `docs/madrasa-design-system.md` §٦) فأمرَ: «ابدأْ بالمرحلةِ الأولى» —
       فالأبوابُ والعناوينُ البارزةُ وحدَها، وسائرُ الإيموجي على التدريج.
       ⚖️ وهذه غيرُ `MAP`: تلك للزرِّ الرمزيِّ الذي نصُّه كلُّه إيموجي، وهذه
       لرمزٍ في وعاءٍ معلومٍ (بابُ اللوح · بطاقةُ الأداة) أو في صدرِ عنوان.
       ⛔ ولا توكيدَ بنجمتَين في تعليقِ `factory`: نصُّها يُضمَّن في ملفِّ
       العرضِ المنزَّل، فيقرؤه حارسُ «توكيدٌ لم يُعرَب» وسمًا لم يُحوَّل. */
    var MARK = {
      '👥': 'users', '👤': 'user', '✅': 'listcheck', '📓': 'notebook', '📒': 'notebook',
      '🎞': 'present', '🎬': 'present', '📘': 'book', '📖': 'book', '📚': 'library',
      '📝': 'filepen', '🧪': 'filepen', '✍': 'edit', '📄': 'page', '📋': 'doc',
      '⚔': 'swords', '📈': 'trend', '📊': 'chart', '🔁': 'sync', '🎯': 'target',
      '🗣': 'mic', '🔍': 'search', '🔎': 'search', '🏫': 'school', '📅': 'calendar',
      '🗓': 'calendar',
      /* ═══ المرحلةُ الثانية: ما بقيَ من إيموجي المنصّة (٧٢٢ موضعًا · ١٣٩ نوعًا) ═══ */
      '⚠': 'warn', '🚧': 'warn', '⛔': 'ban', '🚫': 'ban', '⏳': 'hourglass',
      '⏱': 'clock', '⏰': 'clock', '🔔': 'bell', '⚑': 'flag', '🏁': 'flag',
      '⭐': 'star', '✦': 'star', '✨': 'sparkle', '🆕': 'sparkle', '💡': 'bulb',
      '🔑': 'key', '🔐': 'lock', '💾': 'save', '🧭': 'compass', '🎓': 'cap',
      '📜': 'scroll', '🔀': 'shuffle', '🗂': 'folders', '▦': 'table', '🖼': 'image',
      '❓': 'question', '☪': 'crescent', '📐': 'ruler', '🩺': 'pulse', '⭕': 'circle',
      '🟢': 'dot', '▪': 'dot', '🤝': 'handshake', '🖐': 'hand', '✋': 'hand',
      '🤫': 'quiet', '➜': 'fwd', '⏭': 'fwd', '◀': 'fwd', '☁': 'cloud', '🏰': 'castle',
      '🪞': 'mirror', '🧩': 'puzzle', '📉': 'trenddown', 'ℹ': 'info', '💎': 'gem',
      '🕊': 'feather', '🔥': 'flame', '⚡': 'bolt', '🃏': 'cards', '⛶': 'expand',
      '🧽': 'eraser', '▢': 'square', '📲': 'phone', '🗄': 'archive', '📷': 'camera',
      '🛠': 'tools', '🩹': 'bandage', '🎒': 'bag', '🧳': 'bag', '🏆': 'trophy',
      '🧺': 'basket', '⚖': 'scale', '📎': 'clip', '👨‍🏫': 'teacher', '🧑‍🏫': 'teacher',
      '🤖': 'bot', '🏖': 'sun', '🏛': 'school', '📗': 'book', '📔': 'notebook',
      '🧾': 'doc', '📑': 'doc', '📌': 'pushpin', '✒': 'edit', '✎': 'edit', '🎬': 'present',
      '📬': 'message', '📨': 'message', '📣': 'message', '💬': 'message',
      '⤴': 'up', '⤒': 'up', '⤓': 'down', '✔': 'check', '✓': 'check', '✗': 'x',
      '⏸': 'pause', '🗺': 'compass', '🖥': 'devtools'
    };
    /* أوعيةُ الرمزِ المعلومة — بابُ اللوحِ وبطاقاتُ الأدواتِ ودورُها */
    var HOLDER = '.bd-ic,.tool-ic,.ptab-ic,.dar-ic,.door-ic';
    /* وعنوانُ الأداةِ وحدَه — ⛔ و`.paper` لا تُمَسّ: ورقةٌ تُطبَع وتُنزَّل لوورد. */
    var HEAD = '#panel > h2,.panel > h2';
    function norm(t) { return String(t || '').replace(/[\uFE0E\uFE0F\s]/g, ''); }
    function svg(name, cls) {
      var p = PATHS[name];
      if (!p) return '';
      if (FLIP[name]) p = '<g transform="translate(24,0) scale(-1,1)">' + p + '</g>';
      return '<svg class="' + (cls || 'fi') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
    }
    function nameFor(el) {
      if (el.querySelector('svg,img,.fi-e')) return '';
      if (el.children.length) return '';
      var key = norm(el.textContent);
      if (!key || !MAP[key]) return '';
      if (!el.getAttribute('aria-label') && !el.getAttribute('title')) return '';
      var n = MAP[key];
      if (n === 'down' && DL.test((el.getAttribute('aria-label') || '') + (el.getAttribute('title') || ''))) n = 'download';
      return n;
    }
    function enhanceOne(el) {
      var n = nameFor(el);
      if (!n) return;
      var raw = el.textContent;
      el.innerHTML = svg(n) + '<span class="fi-e">' + raw.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
      el.classList.add('fi-only');
    }
    /* 🏛️ رمزُ المحتوى في وعائِه: بابُ اللوحِ وبطاقةُ الأداة */
    function enhanceHolder(el) {
      if (el.children.length) return;
      var raw = el.textContent, n = MARK[norm(raw)];
      if (!n) return;
      el.innerHTML = svg(n, 'fi fi-m') + '<span class="fi-e">' +
        raw.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
    }
    /* ✒️ ورمزُ صدرِ العنوان: أوّلُ كلمةٍ وحدَها، وسائرُ العنوانِ لا يُمَسّ —
       فنصُّ `textContent` باقٍ حرفًا بحرفٍ (الإيموجي في `.fi-e` مكانَه). */
    function enhanceHead(el) {
      if (el.firstChild && el.firstChild.nodeType === 1 && el.firstChild.classList &&
          el.firstChild.classList.contains('fi')) return;
      if (el.closest && el.closest('.paper')) return;
      var t = el.firstChild;
      if (!t || t.nodeType !== 3) return;
      var m = /^(\s*)(\S+)(\s)/.exec(t.nodeValue);
      if (!m) return;
      var n = MARK[norm(m[2])];
      if (!n) return;
      var box = el.ownerDocument.createElement('span');
      box.innerHTML = svg(n, 'fi fi-h');
      var ic = box.firstChild;
      var keep = el.ownerDocument.createElement('span');
      keep.className = 'fi-e';
      keep.textContent = m[1] + m[2];
      t.nodeValue = t.nodeValue.slice(m[1].length + m[2].length);
      el.insertBefore(keep, t);
      el.insertBefore(ic, keep);
    }
    /* ═══ المرحلةُ الثانية (أمرُ المالك ٢٠٢٦-٠٩-١٧ «استبدِلْ كلَّ إيموجي في المنصّةِ
       المدرسيّة»): كلُّ إيموجي في كلِّ عقدةِ نصٍّ — في صدرِ الجملةِ أو وسطِها —
       يصير أيقونةً، والحرفُ باقٍ خلفَها مخفيًّا فلا يتبدّل `textContent`.
       ⛔ ويُستثنى ما لا يقبل `svg`: `.paper` (تُطبَع) · `option` · `textarea` ·
       `script` · `style` · `svg` · `.fi-e` نفسُها — وما في السِمات
       (`placeholder` · `title`) يُنظَّف في مصدرِه لا ههنا. */
    var SKIP_IN = 'script,style,svg,textarea,option,select,title,pre,code,.paper,.fi-e,#frsan-intro-madrasa';
    /* ⚖️ وخريطةُ المتنِ تجمع الخريطتَين (رمزُ التحكّمِ يقع في زرٍّ ذي كلماتٍ أيضًا:
       «⬅ رجوع» · «➕ أضفْ» · «🔒 أغلقْ») — ⛔ إلّا السهمَين المطبعيَّين ← → فهما
       في المتنِ حرفُ عطفٍ («١٤/٩ ← ١٧/٩») لا رمزَ رجوعٍ، وأيقونةُ الرجوعِ تعكس
       اتّجاهَهما. */
    var TEXTMAP = null;
    function textMap() {
      if (TEXTMAP) return TEXTMAP;
      TEXTMAP = {};
      var k;
      for (k in MAP) if (k !== '←' && k !== '→') TEXTMAP[k] = MAP[k];
      for (k in MARK) TEXTMAP[k] = MARK[k];
      TEXTMAP['↺'] = 'undo';
      return TEXTMAP;
    }
    var RX = null;
    function rx() {
      if (RX) return RX;
      var keys = Object.keys(textMap()).sort(function (a, b) { return b.length - a.length; });
      RX = new RegExp('(' + keys.map(function (k) {
        return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('').join('\\uFE0F?') + '\\uFE0F?';
      }).join('|') + ')');
      return RX;
    }
    function enhanceText(t) {
      var p = t.parentNode;
      if (!p || p.nodeType !== 1 || !t.nodeValue) return;
      if (p.closest && p.closest(SKIP_IN)) return;
      var r = rx(), m = r.exec(t.nodeValue);
      if (!m) return;
      var n = textMap()[norm(m[1])];
      if (!n) return;
      var doc = t.ownerDocument;
      var after = t.splitText(m.index);
      after.nodeValue = after.nodeValue.slice(m[1].length);
      var box = doc.createElement('span');
      box.innerHTML = svg(n, 'fi fi-t');
      var keep = doc.createElement('span');
      keep.className = 'fi-e';
      keep.textContent = m[1];
      p.insertBefore(box.firstChild, after);
      p.insertBefore(keep, after);
      enhanceText(after);
    }
    /* 🧹 و<option> و`placeholder` لا يقبلان `svg` — فيُنزَع الرمزُ منهما نزعًا
       (ولا `.fi-e` ههنا). ⛔ ولا تُمَسّ `aria-label` و`title`: حرّاسٌ تقرؤهما. */
    function stripEmoji(str) {
      var r = rx(), out = String(str), m, guard = 0;
      while ((m = r.exec(out)) && guard++ < 20) {
        out = out.slice(0, m.index) + out.slice(m.index + m[1].length).replace(/^\s+/, '');
      }
      return out;
    }
    function enhanceAttrs(rootEl) {
      var opts = rootEl.querySelectorAll ? rootEl.querySelectorAll('option,[placeholder]') : [];
      for (var i = 0; i < opts.length; i++) {
        var e = opts[i];
        if (e.tagName === 'OPTION') {
          var tx = e.textContent, nt = stripEmoji(tx);
          if (nt !== tx) e.textContent = nt;
        } else {
          var ph = e.getAttribute('placeholder'), np = stripEmoji(ph);
          if (np !== ph) e.setAttribute('placeholder', np);
        }
      }
    }
    function enhanceAllText(rootEl) {
      enhanceAttrs(rootEl);
      var doc = rootEl.ownerDocument || rootEl;
      var w = doc.createTreeWalker(rootEl, 4 /* SHOW_TEXT */, null, false);
      var nodes = [], n;
      while ((n = w.nextNode())) nodes.push(n);
      for (var i = 0; i < nodes.length; i++) enhanceText(nodes[i]);
    }
    function enhance(rootEl) {
      if (!rootEl || !rootEl.querySelectorAll) return;
      if (rootEl.matches && rootEl.matches('button,a,[role="button"]')) enhanceOne(rootEl);
      var list = rootEl.querySelectorAll('button,a,[role="button"]');
      for (var i = 0; i < list.length; i++) enhanceOne(list[i]);
      if (rootEl.matches && rootEl.matches(HOLDER)) enhanceHolder(rootEl);
      var hd = rootEl.querySelectorAll(HOLDER);
      for (var j = 0; j < hd.length; j++) enhanceHolder(hd[j]);
      if (rootEl.matches && rootEl.matches(HEAD)) enhanceHead(rootEl);
      var hs = rootEl.querySelectorAll(HEAD);
      for (var k = 0; k < hs.length; k++) enhanceHead(hs[k]);
      enhanceAllText(rootEl);
    }
    function watch(doc) {
      doc = doc || document;
      var go = function () {
        enhance(doc.body);
        if (!window.MutationObserver) return;
        new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var m = muts[i];
            if (m.type === 'characterData') {
              var p = m.target.parentNode;
              if (p && p.nodeType === 1) enhance(p.closest ? (p.closest('button,a,[role="button"]') || p) : p);
              if (m.target.nodeType === 3) enhanceText(m.target);
              continue;
            }
            var t = m.target;
            if (t && t.nodeType === 1 && t.matches) {
              if (t.matches('button,a,[role="button"]')) enhanceOne(t);
              if (t.matches(HOLDER)) enhanceHolder(t);
              if (t.matches(HEAD)) enhanceHead(t);
            }
            for (var j = 0; j < m.addedNodes.length; j++) {
              if (m.addedNodes[j].nodeType === 1) enhance(m.addedNodes[j]);
              else if (m.addedNodes[j].nodeType === 3) enhanceText(m.addedNodes[j]);
            }
          }
        }).observe(doc.body, { childList: true, subtree: true, characterData: true });
      };
      if (doc.body) go(); else doc.addEventListener('DOMContentLoaded', go);
    }
    return { svg: svg, enhance: enhance, watch: watch, MAP: MAP, MARK: MARK, PATHS: PATHS };
  }
  var api = factory();
  /* ملفُّ العرضِ المنزَّل يعيش بلا المنصّة — فتُضمَّن فيه الطبقةُ نصًّا */
  api.inline = function () { return '(' + factory.toString() + ')().watch(document);'; };
  root.FrsanIcons = api;
  api.watch(document);
})(window);
