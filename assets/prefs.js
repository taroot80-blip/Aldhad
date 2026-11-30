/* ============================================================
   تفضيلات اللاعب — منصة فرسان العربية
   ============================================================
   تفضيلاتٌ يختارها اللاعب قبل الجولة وتبقى محفوظةً في جهازه، تُقرأ
   من صفحات الاختيار ومن لوحة اللعب معًا — فلذلك وحدةٌ مستقلّة لا
   نسختان متباعدتان.

   • وضعُ اللعب (`frsan-play-mode`) — **الافتراضُ فرديّ** (قرارُ المالك
     ٢٠٢٦-٠٩): تجربةُ المنصّة كلِّها فرديّةٌ حتى يحوّلها المعلّمُ إلى
     الجماعيّ بزرٍّ واحدٍ في المدخل (بجوار سجلّ المعلم)، فيبقى التحويلُ
     محفوظًا في جهازه. وبه سقط سؤالُ «فرديّ أم جماعيّ» من كل شاشةِ بدء.

   • نمط السؤال (`frsan-mcq`):
       'mcq'   — أربعة خيارات (أ/ب/ج/د) كما كانت اللعبة، وهو الأصل.
       'recall'— بلا خيارات: يُعرض السؤال وحده فيستذكر الطالبُ جوابه،
                 ثم يُكشف الجواب فيقيس نفسه عليه.
     الفرق بينهما تربويٌّ لا شكليّ: الاختيار من متعدد يقيس **التعرّف**،
     والاستذكار يقيس **الاسترجاع** — وهو أشقّ وأرسخ أثرًا. ومحرّك
     اللوحة يدعم النمطين أصلًا، إذ كانت الأسئلة بلا خيارات هي الأصل
     قبل مرحلة الاختيار من متعدد، ومسارها في play.html لم يُحذف.
   ============================================================ */
(function () {
  var KEY_MCQ = 'frsan-mcq';
  var KEY_PLAY = 'frsan-play-mode';

  function get(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function set(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
  }

  window.FrsanPrefs = {
    /* وضعُ اللعب: 'solo' افتراضًا، و'group' لمن حوّله. */
    playMode: function () { return get(KEY_PLAY, 'solo') === 'group' ? 'group' : 'solo'; },
    setPlayMode: function (m) { set(KEY_PLAY, m === 'group' ? 'group' : 'solo'); },
    isGroup: function () { return window.FrsanPrefs.playMode() === 'group'; },
    togglePlayMode: function () {
      var next = window.FrsanPrefs.isGroup() ? 'solo' : 'group';
      window.FrsanPrefs.setPlayMode(next);
      return next;
    },

    // 'mcq' افتراضًا — فلا تتبدّل تجربةُ من لم يختر شيئًا.
    questionMode: function () { return get(KEY_MCQ, 'mcq') === 'recall' ? 'recall' : 'mcq'; },
    setQuestionMode: function (mode) { set(KEY_MCQ, mode === 'recall' ? 'recall' : 'mcq'); },
    isRecall: function () { return window.FrsanPrefs.questionMode() === 'recall'; },

    /* ============================================================
       سويتشُ وضع اللعب (طلبُ المالك ٢٠٢٦-٠٩)
       ============================================================
       مِفتاحٌ يمينًا وشمالًا لا زرٌّ يتبدّل نصُّه: **الطرفان مكتوبان
       دائمًا**، والمُفعَّلُ ظاهرٌ والآخرُ مُغبَّش — فيُرى الوضعان معًا
       ويُعرَف موضعُك منهما بنظرة. بنيةٌ واحدةٌ يستعملها المدخلُ
       والبوابة، فلا تختلف صورتُه بينهما. */
    playSwitchHtml: function (opts) {
      opts = opts || {};
      var group = window.FrsanPrefs.isGroup();
      var sm = opts.small ? ';font-size:.72rem' : '';
      function side(on, label) {
        return '<span style="font-weight:900;white-space:nowrap;transition:opacity .2s,color .2s' + sm +
          (on ? ';color:var(--ink);opacity:1' : ';color:var(--ink-faint);opacity:.42') + '">' +
          label + '</span>';
      }
      return (
        '<button type="button" class="frsan-play-switch" role="switch" ' +
          'aria-checked="' + (group ? 'true' : 'false') + '" ' +
          'aria-label="وضع اللعب: ' + (group ? 'جماعي' : 'فردي') + '" ' +
          'style="display:inline-flex;align-items:center;gap:.5rem;cursor:pointer;font-family:inherit;' +
          'background:var(--vellum-card);border:2px solid var(--line);border-radius:999px;padding:.28rem .6rem">' +
          side(!group, '🛡️ فردي') +
          '<span style="position:relative;width:2.5rem;height:1.35rem;border-radius:999px;flex:none;' +
            'background:' + (group ? 'var(--gold)' : 'var(--line)') + ';transition:background .2s">' +
            '<span style="position:absolute;top:.15rem;' + (group ? 'left:.15rem' : 'right:.15rem') + ';' +
              'width:1.05rem;height:1.05rem;border-radius:50%;background:var(--vellum-card);' +
              'box-shadow:0 1px 3px rgba(0,0,0,.25);transition:all .2s"></span>' +
          '</span>' +
          side(group, '👥 جماعي') +
        '</button>'
      );
    },

    /* يربط كلَّ سويتشٍ داخل جذرٍ ما، ويستدعي onChange بعد التبديل */
    bindPlaySwitch: function (root, onChange) {
      if (!root) return;
      root.querySelectorAll('.frsan-play-switch').forEach(function (b) {
        b.addEventListener('click', function () {
          window.FrsanPrefs.togglePlayMode();
          try { if (window.FrsanAudio) window.FrsanAudio.emit('gateOpened'); } catch (e) {}
          if (onChange) onChange();
        });
      });
    },

    /* أزرار اختيار النمط — بنيةٌ واحدة تستعملها كل شاشات البدء
       (فارس وحيد، كتيبة فرسان، ميدان مدرسي) فلا يختلف شكلُها بينها.
       تُعاد كسلسلة HTML؛ والربط بـ bindModeToggle بعد الإدراج. */
    modeToggleHtml: function () {
      var recall = window.FrsanPrefs.isRecall();
      function btn(mode, label, on) {
        return '<button type="button" data-qmode="' + mode + '" class="frsan-btn frsan-btn-sm' +
          (on ? ' frsan-btn-gold' : ' frsan-btn-ghost') + '" style="font-weight:800">' + label + '</button>';
      }
      return (
        '<div class="frsan-qmode" style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap">' +
          '<span class="frsan-ink-faint" style="font-size:.8rem;font-weight:800">نمط السؤال:</span>' +
          btn('mcq', '📋 أربعة خيارات', !recall) +
          btn('recall', '🧠 بلا خيارات', recall) +
        '</div>'
      );
    },

    // يربط أزرار النمط داخل جذرٍ ما، ويستدعي onChange بعد كل تبديل.
    bindModeToggle: function (root, onChange) {
      if (!root) return;
      root.querySelectorAll('[data-qmode]').forEach(function (b) {
        b.addEventListener('click', function () {
          window.FrsanPrefs.setQuestionMode(b.getAttribute('data-qmode'));
          if (onChange) onChange();
        });
      });
    },
  };
})();
