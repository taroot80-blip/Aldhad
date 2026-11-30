/* ============================================================
   مانيفست أصوات الأكاديمية (اختياري) — منصة فرسان العربية
   ============================================================
   نقطة الاستبدال الوحيدة لأصوات حقيقية مسجَّلة بدل التركيب اللحظي.
   الوضع الافتراضي المشحون: فارغ = كل الأحداث تُركَّب لحظيًّا عبر
   assets/academy/audio-manager.js (صفر أصول ثنائية، يعمل دون اتصال).

   لتفعيل ملف حقيقي لحدثٍ ما لاحقًا (بلا أي تعديل على الكود):
   ضع الملف في assets/audio/ ثم أضِف سطرًا هنا، مثلًا:
     window.FRSAN_AUDIO_MANIFEST['enterHall'] = 'assets/audio/wooden-door.ogg';
   المدير يحمّله كسولًا عند أول استخدام، يخزّنه، ويحلّ محل النسخة
   المُركَّبة لذلك الحدث وحده. أي حدث لا يُذكَر هنا يبقى مُركَّبًا.

   أسماء الأحداث المتاحة (انظر REGISTRY في audio-manager.js):
   journeySelected • enterHall • mentorAppears • gateOpened •
   battleStarted • correctAnswer • wrongAnswer • hallUnlocked •
   introWinds • introGoalRevealed • introPathRevealed •
   introResolve • introCall  (أحداث القصة الافتتاحية في assets/intro.js)

   ملاحظة أصول: التزم أصواتًا طبيعية بيئية فقط (رياح، طيور، حفيف ورق،
   أبواب، خطى...) وحقوقًا حرة — لا موسيقى ولا آلات (فلسفة الصوت في
   ترويسة audio-manager.js).
   ============================================================ */
window.FRSAN_AUDIO_MANIFEST = window.FRSAN_AUDIO_MANIFEST || {};
