/* ============================================================
   المشهدُ الافتتاحيُّ للمنصّة المدرسيّة — دارُ الضاد
   ============================================================
   🪔 **«مكتبةُ القنديل»** غرفةً وقنديلًا ورفوفًا كما هي (⛔ ولا تُستبدَل
   رفوفُ القصّةِ برفوفِ اللوحِ — أمرُ المالك ٢٠٢٦-٠٩-١٧: «خلفيّةُ القصّةِ
   هي التي كانت أفخمَ وأجمل»).

   ✍️ **والقصّةُ قصّتُه هو** (أمرُه ٢٠٢٦-٠٩-١٩ مع نصِّها بلقطاتِها الخمس):
   «أريد تغييرَ منصّتي لكسرِ النمطيّة، من (دار الضاد) إلى (**دار الضاد**)،
   وهذه هويّتي وقصّتي». فسقطَ السيناريو القديمُ (السكونُ · الغبارُ ·
   السهرُ · الإشراقُ · الباب) وحلَّ محلَّه نصُّه **بلفظِه**:

     ١ الهوية   — الاسمُ يظهر تدريجيًّا، وتحته الصاداتُ الستّ
     ٢ البداية  — كتابٌ عربيٌّ قديمٌ تُقلَب صفحاتُه، ثمّ تخفت الأصوات
     ٣ الصادق   — معلّمٌ أمامَ أوراقِه: يكتب، ويمسح، ويعيد الصياغة
     ٤ الصدى    — كلمةٌ تخرج منها دوائرُ تبلغ كلماتٍ ثمّ طالبًا
     ٥ الرسالة  — الكلماتُ تتجمّع حولَ (ص) ثمّ يظهر الشعارُ بهدوء

   ⚖️ **والتعليقُ الصوتيُّ نصٌّ على الشاشة**: لا صوتَ في المنصّة، فما كان
   في النصِّ تعليقًا صار سطرًا يُقرأ — **ولفظُه لفظُه لم يُبدَّلْ**.
   ⛔ **والنصُّ حيٌّ لا صورة**: كلُّ حرفٍ عربيٍّ يُكتَب بالخطّ، والصورةُ
   CSS خالص — لا صورَ ولا طلباتِ شبكة، فتعمل بلا اتصال.

   🔁 **وتظهر مرّةً وتغيب مرّةً** (أمرُ المالك ٢٠٢٦-٠٩-١٦: «مرّةً ومرّتان
   لا تظهر وهكذا») — عدّادٌ في `frsan-madrasa-intro-n` يرتفع في كلِّ فتحٍ
   للمدخل، والقصّةُ للفتحةِ الفرديّةِ وحدَها (١ · ٣ · ٥ …). متنقّلةٌ يدويًّا،
   و«تخطَّ» دائمًا، ولا تُعَدُّ للعائدِ من اللوحِ (`frsan-from-game`) ولا
   للقادمِ بوصلةٍ عميقة. وزرُّ «أعِدْ عرضَ القصّة» في الإعداداتِ يصفّر العدّادَ.
   ⛔ **ولا حركةَ تدور بلا نهاية**، وكلُّها تسكن بطلبِ الجهاز.
   ============================================================ */
(function () {
  try {
    if (sessionStorage.getItem('frsan-from-game')) { sessionStorage.removeItem('frsan-from-game'); return; }
    if (location.hash) return;
    var n = (parseInt(localStorage.getItem('frsan-madrasa-intro-n'), 10) || 0) + 1;
    localStorage.setItem('frsan-madrasa-intro-n', String(n));
    if (n % 2 === 0) return;
  } catch (e) {}

  /* الدعوةُ الأخيرةُ بحسبِ الداخل: المعلّمُ دفترُه، والطالبُ صفُّه */
  var ROLE = '';
  try { ROLE = JSON.parse(localStorage.getItem('frsan-madrasa-role') || '""') || ''; } catch (e) { ROLE = ''; }
  var CTA = ROLE === 'teacher' ? 'افتحْ دفترَك' : ROLE === 'student' ? 'ادخلْ صفَّك' : 'ادخلِ الدار';

  var style = document.createElement('style');
  /* ============================================================
     🎞️ **الصورةُ صورةُ رسمٍ متحرّك — بطبقاتٍ لا بلوحةٍ واحدة**
     ============================================================
     أمرُ المالك ٢٠٢٦-٠٩-١٩: «استخدمْ مهاراتٍ لإعدادِ تصاميمَ بصريّةٍ
     أقوى للقصّةِ وأكثرَ احترافيّة، صورَ فيديوهاتٍ كالأنيمي».

     ⚖️ **وحيلةُ الأنيمي القديمةُ طبقاتٌ تتحرّك بسرعاتٍ مختلفة**
     (multiplane) — فالبعيدُ يزحف والقريبُ يسرع، فتولد العُمقُ من غيرِ
     مجسَّم. فصارت الغرفةُ **أربعَ طبقاتٍ** لكلٍّ سرعتُها:

       `.mi-far`   الرفوفُ في العمق      — أبطأُ ما يتحرّك
       `.mi-mid`   عتمةُ الغرفةِ وحجابُها
       `.mi-rays`  أعمدةُ ضوءِ القنديل   — تنساب مائلةً
       `.mi-near`  ذرّاتٌ تطفو في الضوء  — أسرعُ ما يتحرّك

     🎥 **وللكاميرا دفعةٌ في كلِّ لقطة** (`--cam`): تقترب قليلًا ثمّ
     تثبت — وهي حركةُ «الدفعِ البطيء» التي تُفتَح بها المشاهد.
     🎞️ **وحُبيباتُ الفِلمِ فوقَ الكلّ** (`.mi-grain`): نسيجُ ضجيجٍ خفيفٌ
     يوحّد الطبقاتِ فلا تبدو قصاصاتٍ ملصوقة.
     ✒️ **والنصُّ يُكتَب حبرًا**: ينكشف من اليمينِ مع ذهابِ ضبابِه.

     ⛔ **ولا حركةَ تدور بلا نهاية** — كلُّ حركةٍ لها عددُ دوراتٍ ثمّ
     تسكن (حارسٌ يقيس `infinite`)، **وكلُّها تسقط بطلبِ الجهاز**
     (`prefers-reduced-motion`) فتبقى الصورةُ ساكنةً مقروءة.
     ⛔ **ولا صورةَ ولا فيديو من ملفّ**: CSS خالصٌ — فالقصّةُ تعمل في
     فصلٍ بلا إنترنت، ولا تزيد المنصّةَ بايتًا واحدًا من وسائط. */
  style.textContent =
    /* ---------- المسرحُ والكاميرا ---------- */
    '#frsan-intro-madrasa{position:fixed;inset:0;z-index:99999;overflow:hidden;direction:rtl;color:#EFE2C8;' +
      'font-family:"Markazi Text","Noto Naskh Arabic",Tajawal,serif;background:#150E09;transition:opacity .8s ease}' +
    '#frsan-intro-madrasa.out{opacity:0;pointer-events:none}' +
    /* 🎥 دفعةُ الكاميرا: تقترب في أوّلِ كلِّ لقطةٍ ثمّ تثبت */
    '.mi-stage{position:absolute;inset:-6%;transform:scale(1.06);' +
      'animation:mi-cam 9s cubic-bezier(.22,.61,.36,1) forwards}' +
    '@keyframes mi-cam{to{transform:scale(1) translate3d(var(--cx,0),var(--cy,0),0)}}' +

    /* ① الطبقةُ البعيدة: رفوفُ المكتبةِ — ⚖️ وهي رفوفُ القصّةِ بعينِها
       (أمرُ المالك ٢٠٢٦-٠٩-١٧: «خلفيّةُ القصّةِ هي التي كانت أفخمَ وأجمل») */
    '.mi-far{position:absolute;inset:-8%;opacity:.26;transition:opacity .9s ease-in-out;' +
      'background:repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 21%,#3B2616 21% 23.5%,#24170E 23.5% 25%),' +
      'repeating-linear-gradient(90deg,#4A2F1D 0 2.2%,#2F5A46 2.2% 3.6%,#5B3A24 3.6% 5.9%,#7A2E3E 5.9% 7.1%,#3D2A16 7.1% 9.4%,#6B4F1C 9.4% 10.6%,#2A1F16 10.6% 12%);' +
      'animation:mi-drift 22s linear forwards}' +
    '@keyframes mi-drift{to{transform:translate3d(2.2%,-1.1%,0)}}' +
    '#frsan-intro-madrasa[data-s="1"] .mi-far{opacity:.32}' +
    '#frsan-intro-madrasa[data-s="3"] .mi-far,#frsan-intro-madrasa[data-s="4"] .mi-far{opacity:.46}' +
    /* ② عتمةُ الغرفة: الوسطُ أفتحُ حيث المكتب */
    '.mi-mid{position:absolute;inset:0;background:radial-gradient(ellipse 74% 60% at 50% 46%,rgba(21,14,9,.32),rgba(21,14,9,.95) 76%)}' +
    /* 🪔 بقعةُ القنديل — تشتعل مرّةً في أوّلِ كلِّ لقطة */
    '.mi-lamp{position:absolute;inset:0;opacity:0;transition:opacity 1.1s ease-in-out;pointer-events:none;' +
      'background:radial-gradient(ellipse 52% 46% at 50% 40%,rgba(231,179,102,.36),rgba(231,179,102,.10) 46%,rgba(231,179,102,0) 72%)}' +
    '#frsan-intro-madrasa.lit .mi-lamp{opacity:1}' +
    /* ③ أعمدةُ الضوء: خيوطٌ مائلةٌ تنساب من مصدرِ القنديل ثمّ تسكن */
    '.mi-rays{position:absolute;inset:-30% -10%;opacity:0;pointer-events:none;transform:rotate(-17deg);' +
      'background:repeating-linear-gradient(90deg,rgba(231,179,102,0) 0 5.5%,rgba(231,179,102,.085) 5.5% 7.4%,rgba(231,179,102,0) 7.4% 13%);' +
      '-webkit-mask-image:radial-gradient(ellipse 58% 62% at 62% 22%,#000 12%,transparent 72%);' +
      'mask-image:radial-gradient(ellipse 58% 62% at 62% 22%,#000 12%,transparent 72%);' +
      'animation:mi-rays 14s ease-out forwards;animation-delay:.5s}' +
    '@keyframes mi-rays{0%{opacity:0;transform:rotate(-17deg) translateX(-4%)}' +
      '22%{opacity:1}100%{opacity:.85;transform:rotate(-17deg) translateX(3%)}}' +
    /* ④ الطبقةُ القريبة: ذرّاتٌ تطفو في الضوء — أسرعُ ما يتحرّك */
    '.mi-near{position:absolute;inset:0;pointer-events:none}' +
    '.mi-near b{position:absolute;width:3px;height:3px;border-radius:50%;background:rgba(244,234,214,.75);' +
      'box-shadow:0 0 6px rgba(231,179,102,.9);opacity:0;' +
      'animation:mi-mote 13s cubic-bezier(.4,0,.6,1) forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-mote{0%{opacity:0;transform:translate3d(0,0,0) scale(.6)}' +
      '14%{opacity:.85}78%{opacity:.5}100%{opacity:0;transform:translate3d(var(--x),-46vh,0) scale(1.1)}}' +
    /* 🎞️ حُبيباتُ الفِلم: نسيجُ ضجيجٍ يوحّد الطبقات */
    '.mi-grain{position:absolute;inset:0;pointer-events:none;opacity:.24;mix-blend-mode:overlay;' +
      'background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'140\' height=\'140\'%3E%3Cfilter id=\'g\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'140\' height=\'140\' filter=\'url(%23g)\' opacity=\'.5\'/%3E%3C/svg%3E")}' +
    /* 🌅 الفجرُ في اللقطتَين الرابعةِ والخامسة: ضوءٌ باردٌ يخالط دفءَ القنديل */
    '.mi-dawn{position:absolute;inset:0;opacity:0;transition:opacity 1.8s ease-in-out;pointer-events:none;' +
      'background:linear-gradient(250deg,rgba(214,226,232,.28) 0%,rgba(214,226,232,.06) 38%,rgba(214,226,232,0) 60%)}' +
    '#frsan-intro-madrasa[data-s="3"] .mi-dawn,#frsan-intro-madrasa[data-s="4"] .mi-dawn{opacity:1}' +
    /* حجابٌ سينمائيٌّ فوقَ الكلّ — يشدُّ العينَ إلى القلب */
    '.mi-vig{position:absolute;inset:0;pointer-events:none;' +
      'background:radial-gradient(ellipse 80% 70% at 50% 48%,transparent 42%,rgba(10,6,3,.55) 100%)}' +

    /* ---------- اللقطة ---------- */
    '.mi-scene{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;' +
      'padding:calc(3.5rem + env(safe-area-inset-top)) 1.2rem calc(8rem + env(safe-area-inset-bottom));box-sizing:border-box;' +
      'opacity:0;transform:translateX(-22px) scale(.985);transition:opacity .5s ease,transform .5s cubic-bezier(.2,.8,.2,1);pointer-events:none}' +
    /* ⚠️ **ولا يفيض المشهدُ عرضًا** (زلّةٌ قِيسَت بلقطةٍ ٢٠٢٦-٠٩-١٩:
       ظهرَ شريطا تمريرٍ حولَ القصّة): هالةُ الاسمِ `::before` أعرضُ من
       صندوقِ اسمِه، فتدفع الصندوقَ فيفيض. ✅ فالطولُ يُمرَّر والعرضُ
       يُقَصّ، والهالةُ زينةٌ لا تُلمَس. */
    '.mi-scene.active{opacity:1;transform:none;pointer-events:auto;overflow-y:auto;overflow-x:hidden}' +
    '.mi-no{font-weight:600;font-size:1.0625rem;color:#C9A56B;margin-bottom:.4rem;opacity:0;' +
      'animation:mi-fade .9s ease forwards;animation-delay:.25s}' +
    /* ✒️ **السطرُ يُكتَب حبرًا**: ينكشف من اليمينِ مع ذهابِ ضبابِه */
    '.mi-line{font-size:clamp(1.15rem,3.9vw,1.6rem);font-weight:500;line-height:1.95;width:100%;max-width:38rem;box-sizing:border-box;margin:.9rem 0 0;color:#EFE2C8;' +
      'clip-path:inset(0 0 0 100%);filter:blur(4px);opacity:.2;' +
      'animation:mi-ink 1.7s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--dl,.8s);' +
      'text-shadow:0 .1rem .9rem rgba(10,6,3,.75)}' +
    '@keyframes mi-ink{60%{filter:blur(0);opacity:1}to{clip-path:inset(0 0 0 0);filter:blur(0);opacity:1}}' +
    '.mi-line .r{color:#E7B366;font-weight:600}' +
    '.mi-sub{font-size:clamp(.95rem,3vw,1.1rem);font-weight:500;color:#CDBB9C;margin-top:.7rem;opacity:0;width:100%;box-sizing:border-box;' +
      'animation:mi-fade 1.2s ease forwards;animation-delay:var(--dl,1.8s)}' +
    '@keyframes mi-fade{to{opacity:1}}' +

    /* ---------- ① الهوية: الاسمُ يُختَم ويمرُّ عليه الضوء ---------- */
    '.mi-name{position:relative;display:flex;flex-direction:column;align-items:center;gap:.4rem}' +
    /* هالةٌ دافئةٌ تتفتّح خلفَ الاسم */
    '.mi-name::before{content:"";position:absolute;left:50%;top:44%;width:28rem;height:16rem;margin:-8rem 0 0 -14rem;pointer-events:none;' +
      'background:radial-gradient(ellipse,rgba(231,179,102,.34),rgba(231,179,102,0) 66%);opacity:0;' +
      'animation:mi-bloom 2.6s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:.35s}' +
    '@keyframes mi-bloom{40%{opacity:1;transform:scale(1)}to{opacity:.7;transform:scale(1.12)}}' +
    '.mi-name .n{position:relative;font-family:"Reem Kufi","Markazi Text",serif;font-weight:700;' +
      'font-size:clamp(2.4rem,9vw,4.2rem);line-height:1.15;color:#F4EAD6;opacity:0;' +
      'animation:mi-stamp 1.6s cubic-bezier(.22,1.3,.36,1) forwards;animation-delay:.55s;' +
      'text-shadow:0 0 2.6rem rgba(231,179,102,.42),0 .15rem .5rem rgba(10,6,3,.8)}' +
    /* ✦ ختمٌ يهبط: يكبرُ ضبابيًّا ثمّ يستقرّ — لا قفزةَ ولا ارتداد */
    '@keyframes mi-stamp{0%{opacity:0;transform:scale(1.5);filter:blur(10px)}' +
      '55%{opacity:1;filter:blur(0)}to{opacity:1;transform:scale(1);filter:blur(0)}}' +
    /* ضوءٌ يمرُّ على الاسمِ مرّةً واحدة */
    '.mi-name .n::after{content:"";position:absolute;inset:-10% -22%;pointer-events:none;' +
      'background:linear-gradient(105deg,rgba(244,234,214,0) 40%,rgba(244,234,214,.42) 50%,rgba(244,234,214,0) 60%);' +
      'transform:translateX(120%);animation:mi-sweep 2.1s cubic-bezier(.4,0,.2,1) forwards;animation-delay:1.9s}' +
    '@keyframes mi-sweep{to{transform:translateX(-120%)}}' +
    '.mi-name .t{font-size:clamp(1.05rem,3.6vw,1.45rem);font-weight:600;color:#E7B366;opacity:0;' +
      'animation:mi-rise 1.5s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:1.7s}' +
    '@keyframes mi-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    /* الصاداتُ الستُّ تُضاء واحدةً واحدةً كعقدٍ يُنظَم */
    '.mi-sads{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem .55rem;width:100%;max-width:32rem;box-sizing:border-box;margin-top:1.3rem}' +
    '.mi-sads span{font-size:clamp(.95rem,3vw,1.15rem);font-weight:600;color:#EFE2C8;opacity:0;max-width:100%;box-sizing:border-box;' +
      'padding:.2rem .75rem;border-radius:2px;background:linear-gradient(180deg,rgba(47,90,70,.5),rgba(31,64,50,.5));' +
      'box-shadow:inset 0 0 0 1px rgba(205,181,140,.4),0 .35rem .9rem rgba(10,6,3,.5);' +
      'animation:mi-rise .9s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--dl)}' +
    '.mi-sads b{color:#E7B366;font-weight:700}' +

    /* ---------- ② البداية: كتابٌ تُقلَب صفحاتُه والصدى يخفت ---------- */
    '.mi-book{position:relative;width:min(21rem,76vw);aspect-ratio:8/5;margin-bottom:.5rem;perspective:46rem;' +
      'filter:drop-shadow(0 1.4rem 2.8rem rgba(0,0,0,.72))}' +
    '.mi-book .pg{position:absolute;top:0;bottom:0;width:50%;' +
      'background:linear-gradient(180deg,#F8F1E1,#E0D0AE);box-shadow:inset 0 0 0 1px #CDB58C}' +
    '.mi-book .pg.r{right:0;border-radius:0 7px 7px 0}.mi-book .pg.l{left:0;border-radius:7px 0 0 7px}' +
    /* ظلُّ التجليدِ في منتصفِ الكتاب — يعطي الورقَ انحناءَه */
    '.mi-book .spine{position:absolute;top:0;bottom:0;left:50%;width:14%;margin-left:-7%;z-index:3;pointer-events:none;' +
      'background:linear-gradient(90deg,rgba(74,47,29,0),rgba(74,47,29,.42) 46%,rgba(74,47,29,.42) 54%,rgba(74,47,29,0))}' +
    '.mi-book i{position:absolute;height:2px;background:rgba(74,47,29,.36);border-radius:2px}' +
    '.mi-book .flip{position:absolute;top:0;bottom:0;right:50%;width:50%;transform-origin:100% 50%;z-index:2;' +
      'background:linear-gradient(90deg,#EFE2C8,#F8F1E1);box-shadow:-.5rem 0 1.4rem rgba(0,0,0,.45);' +
      'backface-visibility:hidden;border-radius:7px 0 0 7px;' +
      'animation:mi-flip 4.6s cubic-bezier(.45,0,.2,1) .9s 2 forwards}' +
    '@keyframes mi-flip{0%{transform:rotateY(0)}46%,100%{transform:rotateY(-170deg)}}' +
    /* 🔇 **والصدى يخفت أمامَ العين**: دوائرُ تصغر حتّى تموت — لا تكبر */
    '.mi-hushrings{position:absolute;left:50%;top:50%;width:0;height:0;z-index:4;pointer-events:none}' +
    '.mi-hushrings u{position:absolute;left:0;top:0;width:11rem;height:11rem;margin:-5.5rem 0 0 -5.5rem;border-radius:50%;' +
      'border:1.5px solid rgba(231,179,102,.5);opacity:0;' +
      'animation:mi-hushring 3.6s cubic-bezier(.4,0,.2,1) 2 forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-hushring{0%{transform:scale(1.5);opacity:.6}100%{transform:scale(.15);opacity:0}}' +
    /* كلماتٌ عربيّةٌ جميلةٌ يذهب لونُها ويخفت صوتُها */
    '.mi-words{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem .6rem;margin-top:.9rem;width:100%;max-width:30rem;box-sizing:border-box}' +
    '.mi-words span{font-family:"Amiri","Markazi Text",serif;font-size:clamp(1rem,3.2vw,1.3rem);color:#F4EAD6;' +
      'text-shadow:0 0 .8rem rgba(231,179,102,.5);' +
      'animation:mi-hush 3.8s ease forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-hush{0%{opacity:1;filter:none}100%{opacity:.13;filter:blur(1.5px) saturate(.2)}}' +

    /* ---------- ③ الصادق: يدٌ تكتب وتمسح وتعيد الصياغة ---------- */
    '.mi-desk{position:relative;display:flex;align-items:flex-end;justify-content:center;gap:.6rem;margin-bottom:.4rem}' +
    '.mi-sheet{position:relative;width:min(20rem,74vw);aspect-ratio:4/3;' +
      'background:linear-gradient(170deg,#FAF3E4,#E7D9BB);' +
      'border-radius:3px;box-shadow:0 0 0 1px #CDB58C,0 1.2rem 2.6rem rgba(0,0,0,.66);overflow:hidden}' +
    /* ظلُّ اليدِ يمرُّ على الورقةِ مع القلم */
    '.mi-sheet::after{content:"";position:absolute;right:-30%;top:-10%;width:62%;height:130%;pointer-events:none;' +
      'background:radial-gradient(ellipse at 30% 40%,rgba(28,18,10,.34),rgba(28,18,10,0) 62%);' +
      'animation:mi-hand 5.4s cubic-bezier(.4,0,.2,1) .6s forwards}' +
    '@keyframes mi-hand{0%{transform:translateX(0)}28%{transform:translateX(-52%)}42%{transform:translateX(-52%)}' +
      '58%{transform:translateX(0)}72%{transform:translateX(0)}100%{transform:translateX(-64%)}}' +
    '.mi-sheet i{position:absolute;right:9%;height:.42rem;border-radius:3px;' +
      'background:linear-gradient(90deg,#4A2F1D,#6B4F1C);width:0;' +
      'animation:mi-write 5.4s cubic-bezier(.4,0,.2,1) forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-write{0%{width:0;opacity:1}28%{width:var(--w1);opacity:1}42%{width:var(--w1);opacity:1}' +
      '58%{width:0;opacity:.3}72%{width:0;opacity:1}100%{width:var(--w2);opacity:1}}' +
    '.mi-pen{position:absolute;top:0;width:.5rem;height:1.9rem;z-index:2;' +
      'background:linear-gradient(180deg,#2A1F16 0 62%,#8A6A2E 62% 82%,#F4EAD6 82% 100%);' +
      'border-radius:2px 2px 1px 1px;transform:rotate(15deg);' +
      'box-shadow:.15rem .3rem .5rem rgba(0,0,0,.5);' +
      'animation:mi-pen 5.4s cubic-bezier(.4,0,.2,1) .6s forwards}' +
    '@keyframes mi-pen{0%{right:9%;top:14%}28%{right:56%;top:14%}42%{right:56%;top:14%}' +
      '58%{right:9%;top:14%}72%{right:9%;top:14%}100%{right:68%;top:14%}}' +
    /* مسوّداتٌ مكوَّرةٌ إلى جانبِ الورقة — أثرُ إعادةِ الصياغة */
    '.mi-balls{position:relative;width:3.4rem;height:5rem;flex:0 0 auto}' +
    '.mi-balls u{position:absolute;border-radius:50%;background:radial-gradient(circle at 34% 30%,#EFE2C8,#BFAD８C);' +
      'background:radial-gradient(circle at 34% 30%,#EFE2C8,#B9A67F);box-shadow:0 .3rem .7rem rgba(0,0,0,.55);opacity:0;' +
      'animation:mi-rise .8s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--dl)}' +

    /* ---------- ④ الصدى: دوائرُ تخرج من كلمةٍ فتبلغ ما حولَها ---------- */
    '.mi-echo{position:relative;width:min(23rem,84vw);aspect-ratio:1/.74;display:flex;align-items:center;justify-content:center}' +
    '.mi-echo .w0{position:relative;z-index:3;font-family:"Amiri","Markazi Text",serif;font-size:clamp(1.5rem,5.4vw,2.2rem);' +
      'background:linear-gradient(180deg,#F8F1E1,#EADCC0);color:#8C2F1E;padding:.28rem 1.15rem;border-radius:3px;' +
      'box-shadow:inset 0 0 0 1px #8A6A4A,0 .6rem 1.6rem rgba(0,0,0,.6);' +
      'animation:mi-pulse 2.8s cubic-bezier(.4,0,.2,1) 2 forwards}' +
    '@keyframes mi-pulse{0%,100%{transform:scale(1)}18%{transform:scale(1.06)}}' +
    '.mi-echo u{position:absolute;left:50%;top:50%;width:6rem;height:6rem;margin:-3rem 0 0 -3rem;border-radius:50%;' +
      'border:2px solid rgba(231,179,102,.55);opacity:0;' +
      'animation:mi-ring 3.4s cubic-bezier(.2,.8,.2,1) 3 forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-ring{0%{transform:scale(.3);opacity:.9}100%{transform:scale(3.4);opacity:0}}' +
    /* ما تبلغه الدوائر: قارئٌ ثمّ كاتبٌ ثمّ فاهمٌ ثمّ متقن — يُضاء كلٌّ حين تبلغه */
    '.mi-echo b{position:absolute;z-index:2;font-size:clamp(.85rem,2.7vw,1.05rem);font-weight:600;color:#EFE2C8;opacity:0;' +
      'padding:.12rem .5rem;border-radius:2px;background:rgba(21,14,9,.5);' +
      'box-shadow:inset 0 0 0 1px rgba(231,179,102,.4);' +
      'animation:mi-spark 1.4s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-spark{0%{opacity:0;transform:scale(.85);text-shadow:none}' +
      '45%{opacity:1;transform:scale(1.06);text-shadow:0 0 1rem rgba(231,179,102,.95)}' +
      '100%{opacity:1;transform:scale(1);text-shadow:0 0 .5rem rgba(231,179,102,.35)}}' +
    '.mi-steps{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem .5rem;margin-top:.8rem;width:100%;max-width:34rem;box-sizing:border-box}' +
    '.mi-steps span{font-size:clamp(.9rem,2.9vw,1.1rem);font-weight:600;color:#EFE2C8;opacity:0;max-width:100%;box-sizing:border-box;' +
      'padding:.18rem .7rem;border-radius:2px;background:linear-gradient(180deg,rgba(47,90,70,.46),rgba(31,64,50,.46));' +
      'box-shadow:inset 0 0 0 1px rgba(205,181,140,.34),0 .3rem .8rem rgba(10,6,3,.45);' +
      'animation:mi-rise .8s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--dl)}' +

    /* ---------- ⑤ الرسالة: الكلماتُ تدور ثمّ تتجمّع في (ص) ---------- */
    '.mi-gather{position:relative;width:min(18rem,68vw);aspect-ratio:1;display:flex;align-items:center;justify-content:center;margin-bottom:.35rem}' +
    /* تفتُّحُ الضوءِ لحظةَ اجتماعِ الكلمات */
    '.mi-gather::before{content:"";position:absolute;inset:-18%;border-radius:50%;opacity:0;' +
      'background:radial-gradient(circle,rgba(231,179,102,.5),rgba(231,179,102,0) 62%);' +
      'animation:mi-flash 2.4s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:1.7s}' +
    '@keyframes mi-flash{35%{opacity:1;transform:scale(1.05)}to{opacity:.45;transform:scale(1)}}' +
    '.mi-core{position:relative;z-index:2;font-family:"Reem Kufi","Markazi Text",serif;font-weight:700;' +
      'font-size:clamp(3.4rem,13vw,5.4rem);line-height:1;color:#8C2F1E;' +
      'background:linear-gradient(170deg,#F8F1E1,#E9DAB9);padding:.1em .3em .18em;border-radius:4px;' +
      'box-shadow:inset 0 0 0 2px #8A6A4A,inset 0 0 0 6px #F1E6CF,inset 0 0 0 7px #CDB58C,0 .9rem 2.4rem rgba(0,0,0,.66);' +
      'opacity:0;animation:mi-stamp 1.5s cubic-bezier(.22,.9,.3,1) forwards;animation-delay:1.9s}' +
    '.mi-gather s{position:absolute;text-decoration:none;font-size:clamp(.8rem,2.6vw,1rem);font-weight:600;color:#E7B366;' +
      'text-shadow:0 0 .7rem rgba(231,179,102,.6);' +
      'animation:mi-pull 2.3s cubic-bezier(.45,0,.2,1) forwards;animation-delay:var(--dl)}' +
    '@keyframes mi-pull{0%{opacity:0;transform:translate(0,0) scale(1)}12%{opacity:.95}' +
      '100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.45)}}' +
    '.mi-title{font-family:"Reem Kufi","Markazi Text",serif;font-weight:700;font-size:clamp(1.6rem,6vw,2.4rem);' +
      'color:#F4EAD6;margin-top:.5rem;opacity:0;text-shadow:0 0 1.8rem rgba(231,179,102,.4);' +
      'animation:mi-rise 1.3s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:2.7s}' +

    /* ---------- التنقّل ---------- */
    '.mi-nav{position:absolute;left:0;right:0;bottom:calc(1.4rem + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:.6rem;z-index:3}' +
    '.mi-dots{display:flex;gap:0}.mi-dot{position:relative;width:40px;height:40px;background:transparent;cursor:pointer;border:none;padding:0}' +
    '.mi-dot::before{content:"";position:absolute;inset:0;margin:auto;width:.55rem;height:.55rem;border-radius:50%;background:rgba(239,226,200,.28);transition:.25s}' +
    '.mi-dot.on::before{background:#E7B366;transform:scale(1.35);box-shadow:0 0 .7rem rgba(231,179,102,.8)}' +
    '.mi-dot.done::before{background:rgba(239,226,200,.65)}' +
    '.mi-next{font-family:inherit;font-weight:600;font-size:1.25rem;min-height:48px;padding:.55rem 2.4rem;border-radius:4px;cursor:pointer;' +
      'background:linear-gradient(180deg,#356450,#2A5340);color:#F8F1E1;border:1px solid #1F4032;' +
      'box-shadow:inset 0 0 0 1px rgba(248,241,225,.22),0 .7rem 1.8rem rgba(0,0,0,.55);transition:transform 80ms}' +
    '.mi-next:active{transform:scale(.98)}' +
    '.mi-next:focus-visible,.mi-skip:focus-visible,.mi-dot:focus-visible{outline:3px solid #E7B366;outline-offset:3px}' +
    '.mi-skip{position:absolute;top:calc(1rem + env(safe-area-inset-top));left:1rem;z-index:3;font-family:inherit;font-weight:500;font-size:1rem;min-height:40px;' +
      'padding:.3rem .9rem;border-radius:4px;cursor:pointer;background:rgba(21,14,9,.45);color:#CDBB9C;border:1px solid rgba(205,187,156,.45)}' +
    '@media (max-height:640px){.mi-book{width:min(15rem,56vw)}.mi-sheet{width:min(14rem,52vw)}' +
      '.mi-gather{width:min(12rem,50vw)}.mi-echo{width:min(17rem,66vw)}.mi-line{margin-top:.5rem}}' +
    /* ⛔ **وكلُّ حركةٍ تسقط بطلبِ الجهاز** — وتبقى الصورةُ ساكنةً مقروءة */
    '@media (prefers-reduced-motion:reduce){#frsan-intro-madrasa *,#frsan-intro-madrasa{transition:none!important;animation:none!important}' +
      '.mi-line{clip-path:none;filter:none;opacity:1}.mi-scene{transform:none}' +
      '.mi-no,.mi-name .n,.mi-name .t,.mi-name::before,.mi-sads span,.mi-steps span,.mi-core,.mi-title,.mi-sub,' +
      '.mi-echo b,.mi-balls u,.mi-rays,.mi-gather::before{opacity:1}' +
      '.mi-near,.mi-grain,.mi-gather s{display:none}.mi-sheet i{width:var(--w2)}' +
      '.mi-stage{transform:none;inset:0}}';
  document.head.appendChild(style);

  /* ⓪ ذرّاتُ الضوءِ في الطبقةِ القريبة — تُولَّد بمواضعَ ثابتةٍ لا عشوائيّة
     فلا يتبدّل المشهدُ بين فتحةٍ وأخرى */
  function motesHtml() {
    var s = '';
    for (var i = 0; i < 14; i++) {
      s += '<b style="right:' + (6 + (i * 13) % 88) + '%;top:' + (52 + (i * 17) % 44) + '%;' +
           '--x:' + ((i % 2 ? 1 : -1) * (8 + (i * 5) % 26)) + 'px;--dl:' + (i * 0.62).toFixed(2) + 's"></b>';
    }
    return '<div class="mi-near" aria-hidden="true">' + s + '</div>';
  }

  /* ⓵ الصاداتُ الستُّ من نصِّ المالكِ بلفظِه */
  var SADAT = [['الصوت', 'الصواب'], ['الصرف', 'الصياغة'], ['الصورة', 'الصلة']];
  function sadatHtml() {
    return '<div class="mi-sads">' + SADAT.map(function (p, i) {
      return '<span style="--dl:' + (2.5 + i * 0.5).toFixed(2) + 's">من صادِ <b>' + p[0] +
             '</b> إلى صادِ <b>' + p[1] + '</b></span>';
    }).join('') + '</div>';
  }

  /* ⓶ الكتابُ وسطورُه، ودوائرُ الصدى وهي **تصغر حتّى تموت** */
  var PAGE_LINES = [18, 34, 50, 66, 82];
  function bookHtml() {
    var lines = '';
    PAGE_LINES.forEach(function (t, i) {
      lines += '<i style="top:' + t + '%;right:6%;width:' + (32 - (i % 3) * 5) + '%"></i>' +
               '<i style="top:' + t + '%;left:6%;width:' + (30 - (i % 2) * 7) + '%"></i>';
    });
    var rings = '';
    for (var k = 0; k < 3; k++) rings += '<u style="--dl:' + (0.6 + k * 1.2).toFixed(1) + 's"></u>';
    return '<div class="mi-book" aria-hidden="true"><div class="pg r"></div><div class="pg l"></div>' +
           lines + '<div class="flip"></div><div class="spine"></div>' +
           '<div class="mi-hushrings">' + rings + '</div></div>';
  }
  var WORDS = ['الفصاحةُ', 'البيانُ', 'الحكمةُ', 'المعنى', 'الجَرْسُ', 'الصدى'];
  function wordsHtml() {
    return '<div class="mi-words" aria-hidden="true">' + WORDS.map(function (w, i) {
      return '<span style="--dl:' + (1.2 + i * 0.32).toFixed(2) + 's">' + w + '</span>';
    }).join('') + '</div>';
  }

  /* ⓷ الورقةُ والقلمُ ومسوّداتُ إعادةِ الصياغة */
  var BALLS = [['1.5rem', '0', '2.4rem', '2.2s'], ['1.15rem', '1.5rem', '.6rem', '2.7s'], ['.9rem', '.3rem', '0', '3.2s']];
  function deskHtml() {
    var b = BALLS.map(function (x, i) {
      return '<u style="width:' + x[0] + ';height:' + x[0] + ';right:' + x[1] + ';bottom:' + x[2] +
             ';--dl:' + x[3] + '"></u>';
    }).join('');
    return '<div class="mi-desk" aria-hidden="true">' +
      '<div class="mi-balls">' + b + '</div>' +
      '<div class="mi-sheet">' +
        '<i style="top:16%;--w1:46%;--w2:60%;--dl:.6s"></i>' +
        '<i style="top:40%;--w1:38%;--w2:54%;--dl:1.1s"></i>' +
        '<i style="top:64%;--w1:30%;--w2:48%;--dl:1.6s"></i>' +
        '<span class="mi-pen"></span></div></div>';
  }

  /* ⓸ الصدى: دوائرُ من الكلمةِ تبلغ ما حولَها فيُضيء كلٌّ حين تبلغه */
  function echoHtml() {
    var rings = '';
    for (var i = 0; i < 3; i++) rings += '<u style="--dl:' + (i * 1.1).toFixed(1) + 's"></u>';
    var far = [['قارئٌ', '12%', '16%', '1.4s'], ['كاتبٌ', '76%', '22%', '1.9s'],
               ['فاهمٌ', '18%', '76%', '2.4s'], ['مُتقِنٌ', '72%', '74%', '2.9s']];
    var b = far.map(function (f) {
      return '<b style="right:' + f[1] + ';top:' + f[2] + ';--dl:' + f[3] + '">' + f[0] + '</b>';
    }).join('');
    return '<div class="mi-echo">' + rings + b + '<span class="w0">كلمةٌ</span></div>';
  }
  /* والدرجاتُ الستُّ من نصِّه: صوتٌ ← صرفٌ ← صياغةٌ ← صوابٌ ← صورةٌ ← صلة */
  var STEPS = ['من صوتٍ يُسمع', 'إلى صرفٍ يُفهَم', 'إلى صياغةٍ تُتقَن',
               'إلى صوابٍ يُطمأنُّ إليه', 'إلى صورةٍ توقظ المعنى', 'وإلى صلةٍ تجعل اللغةَ حيّةً في صاحبها'];
  function stepsHtml() {
    return '<div class="mi-steps">' + STEPS.map(function (t, i) {
      return '<span style="--dl:' + (1.3 + i * 0.34).toFixed(2) + 's">' + t + '</span>';
    }).join('') + '</div>';
  }

  /* ⓹ الكلماتُ تُسحَب إلى (ص) فتجتمع فيها */
  var GATHER = [['صوت', -8, -112], ['صرف', 98, -64], ['صياغة', 106, 60],
                ['صواب', 6, 114], ['صورة', -106, 62], ['صلة', -102, -60]];
  function gatherHtml() {
    return '<div class="mi-gather" aria-hidden="true">' + GATHER.map(function (g, i) {
      return '<s style="right:calc(50% + ' + g[1] + 'px);top:calc(50% + ' + g[2] + 'px);' +
             '--tx:' + (-g[1]) + 'px;--ty:' + (-g[2]) + 'px;--dl:' + (0.5 + i * 0.17).toFixed(2) + 's">' + g[0] + '</s>';
    }).join('') + '<div class="mi-core">ض</div></div>';
  }

  var scenes = [
    { t: 'الهوية', html:
      '<div class="mi-no">اللقطةُ الأولى — الهويّة</div>' +
      '<div class="mi-name"><span class="n">دارُ الضاد</span>' +
        '<span class="t">صِدْقُ صَنعةِ اللغة</span></div>' +
      sadatHtml() },
    { t: 'البداية', html:
      '<div class="mi-no">اللقطةُ الثانية — البداية</div>' +
      bookHtml() + wordsHtml() +
      '<p class="mi-line" style="--dl:1.1s">كانت العربيةُ يومًا…<br>' +
        'صوتًا يُسمع، وكلمةً تُتقَن، ومعنًى يُدرَك.<br>' +
        'ثمّ صار كثيرٌ من أبنائها يمرّون بها… <span class="r">دون أن يسمعوا صداها.</span></p>' +
      '<div class="mi-sub" style="--dl:3s">وحين خفتَ الصدى… بدأ السؤال.</div>' },
    { t: 'الصادق', html:
      '<div class="mi-no">اللقطةُ الثالثة — الصادق</div>' + deskHtml() +
      '<p class="mi-line" style="--dl:1.2s">لم أبحثْ عن لغةٍ جديدة، ولم أُرِدْ أن أضعَ العربيةَ في قالبٍ آخر.<br>' +
        'أردتُ فقط أن أقدِّمَها كما أُحِبُّها… واضحةً، عميقةً، قريبةً، ومصنوعةً بعناية.<br>' +
        '<span class="r">لأنّ من أحبَّ العربيةَ حقًّا لا يكتفي بأن يتحدّثَ عنها، بل يصنعُ لها أثرًا.</span></p>' },
    { t: 'الصدى', html:
      '<div class="mi-no">اللقطةُ الرابعة — الصدى</div>' +
      echoHtml() + stepsHtml() +
      '<p class="mi-line" style="--dl:3.2s">ومن هنا بدأتِ الحكاية… خطوةٌ بعد خطوة.<br>' +
        '<span class="r">لعلّ الكلمةَ التي نعلّمها اليوم، تجدُ لها صدًى في إنسانٍ غدًا.</span></p>' },
    { t: 'الرسالة', html:
      '<div class="mi-no">اللقطةُ الخامسة — الرسالة</div>' +
      gatherHtml() +
      '<div class="mi-title">دارُ الضاد</div>' +
      '<p class="mi-line" style="--dl:3.1s">هذه ليست دارًا للحروفِ فحسب… إنّها محاولةٌ لاستعادةِ الصدى.<br>' +
        '<span class="r">نصنعُ للغةِ طريقًا… ليعودَ صداها.</span></p>' }
  ];

  var overlay = document.createElement('div');
  overlay.id = 'frsan-intro-madrasa';
  overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', 'القصّة الافتتاحيّة');
  /* 🎞️ **المسرحُ طبقاتٌ لا لوحةٌ واحدة** — البعيدُ يزحف والقريبُ يسرع،
     وعليها حُبيباتُ الفِلمِ وحجابُه، وكلُّ لقطةٍ لها دفعةُ كاميرتِها. */
  overlay.innerHTML =
    '<div class="mi-stage" id="mi-stage" aria-hidden="true">' +
      '<div class="mi-far"></div><div class="mi-mid"></div>' +
      '<div class="mi-lamp"></div><div class="mi-rays"></div><div class="mi-dawn"></div>' +
      motesHtml() +
    '</div>' +
    '<div class="mi-grain" aria-hidden="true"></div><div class="mi-vig" aria-hidden="true"></div>' +
    '<button type="button" class="mi-skip" id="mi-skip">تخطَّ القصّة</button>' +
    scenes.map(function (s) { return '<section class="mi-scene" aria-label="' + s.t + '">' + s.html + '</section>'; }).join('') +
    '<div class="mi-nav"><div class="mi-dots" id="mi-dots">' +
      scenes.map(function (s, i) { return '<button type="button" class="mi-dot" data-i="' + i + '" aria-label="اللقطة ' + (i + 1) + ': ' + s.t + '"></button>'; }).join('') +
    '</div><button type="button" class="mi-next" id="mi-next">التالي</button></div>';
  document.body.appendChild(overlay);

  var sceneEls = overlay.querySelectorAll('.mi-scene');
  var dotEls = overlay.querySelectorAll('.mi-dot');
  var nextBtn = overlay.querySelector('#mi-next');
  var current = -1, finished = false, lampT = null;

  /* 🎥 **ولكلِّ لقطةٍ اتّجاهُ دفعتِها** — فلا تتكرّر الحركةُ نفسُها خمسًا */
  var CAM = [['0', '0'], ['-1.2%', '1%'], ['1.4%', '-.8%'], ['-1%', '-1.2%'], ['0', '1.2%']];
  var stage = null;
  function show(i) {
    if (i === current) return;
    current = i;
    overlay.setAttribute('data-s', String(i));
    /* والكاميرا تُعيد دفعتَها كلَّما دخلت اللقطةَ — بإعادةِ تشغيلِ الحركة */
    stage = stage || overlay.querySelector('#mi-stage');
    if (stage) {
      stage.style.setProperty('--cx', CAM[i] ? CAM[i][0] : '0');
      stage.style.setProperty('--cy', CAM[i] ? CAM[i][1] : '0');
      stage.style.animation = 'none';
      /* قراءةُ التخطيطِ تُجبر المتصفّحَ على استئنافِ الحركةِ من أوّلِها */
      void stage.offsetWidth;
      stage.style.animation = '';
    }
    /* 🪔 القنديلُ يخبو لحظةً ثمّ يشتعل في أوّلِ كلِّ مشهد */
    overlay.classList.remove('lit');
    clearTimeout(lampT);
    lampT = setTimeout(function () { overlay.classList.add('lit'); }, i === 0 ? 700 : 120);
    for (var k = 0; k < sceneEls.length; k++) sceneEls[k].classList.toggle('active', k === i);
    for (var d = 0; d < dotEls.length; d++) { dotEls[d].classList.toggle('on', d === i); dotEls[d].classList.toggle('done', d < i); }
    nextBtn.textContent = (i === scenes.length - 1) ? CTA : 'التالي';
    try { if (window.FrsanAudio) window.FrsanAudio.emit(i === scenes.length - 1 ? 'battleStarted' : 'gateOpened'); } catch (e) {}
  }
  function next() { if (current >= scenes.length - 1) { finish(); return; } show(current + 1); }
  function finish() {
    if (finished) return;
    finished = true;
    overlay.classList.add('out');
    /* 🚪 من ينتظر خبوَّها لينتقل إلى اللوح (`alsad-shell.js: goBoard`) */
    setTimeout(function () {
      overlay.remove(); style.remove();
      try { document.dispatchEvent(new CustomEvent('frsan-intro-done')); } catch (e) {}
    }, 850);
  }

  overlay.querySelector('#mi-skip').addEventListener('click', finish);
  nextBtn.addEventListener('click', next);
  overlay.querySelector('#mi-dots').addEventListener('click', function (e) {
    var dot = e.target.closest('.mi-dot');
    if (dot) show(+dot.getAttribute('data-i'));
  });
  document.addEventListener('keydown', function onKey(e) {
    if (finished) { document.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (current > 0) show(current - 1); }
    else if (e.key === 'Escape') finish();
  });
  show(0);
})();
