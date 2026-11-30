/* ============================================================
   التشخيصُ دورةَ تعلُّم — الواجهة (المرحلة ١١)
   ============================================================
   التصميمُ في `ARCHITECTURE_DIAGNOSTIC.md`. وهذه الوحدةُ **عرضٌ محض**:
   لا تحسب إتقانًا ولا تخزّن نتيجةً — إنّما تستدعي `FrsanStore`
   (`saveDiagnostic` · `enterDiagnostic` · `suggestPlans` · `savePlan` ·
   `planEffect`) وتعرض ما يردُّ.

   ⚖️ **ثلاثةُ مبادئ في العرض**:
   ▸ **«—» ليست حكمًا**: خليّةٌ لم تُرصَد لا تُنتج دليلًا ولا تُحسَب خطأً.
   ▸ **أساسُ الاقتراحِ مُعلَن**: «قطعيّ» أو «مبدئيّ» — فلا يُوهَم المعلّمُ
     بأنّ تشخيصًا واحدًا حكمٌ في إتقان.
   ▸ **«لم يُقَسْ» ليست «لم يستجب»**: من لا دليلَ بعديَّ له لا يُحكَم عليه.

   وهي مفصولةٌ عن `mu3allim.js` عمدًا (الخطّةُ المعماريّة §١١-٢: الملفُّ
   تجاوز ثلاثةَ آلافِ سطر). وتأخذ أدواتِ العرضِ من `FrsanMu3allim.ui`
   فلا تُكرَّر دالّةٌ واحدة.
   ============================================================ */
window.FrsanTashkhis = (function () {
  'use strict';

  function U() { return (window.FrsanMu3allim && window.FrsanMu3allim.ui) || null; }
  function ST() { return window.FrsanStore || null; }
  function DG() { return window.FRSAN_SCHOOL_DIAGNOSTIC || null; }
  function REG() { return window.FRSAN_SCHOOL_REGISTRY || null; }

  var KIND_NAME = {
    'bidaya':    'تشخيصُ بدايةِ العام',
    'mahara':    'تشخيصُ مهارة',
    'qabl-dars': 'تشخيصٌ قبل الدرس',
    'ilaji':     'تشخيصٌ علاجيّ',
    'i3ada':     'إعادةُ قياس',
  };
  var MODE_NAME = { jama3i: 'علاجٌ جماعيّ', saghira: 'مجموعةٌ صغيرة', fardi: 'علاجٌ فرديّ' };
  var STATUS_NAME = { muqtarah: '📌 مقترَحة', mu3tamad: '✅ معتمَدة', munaffadh: '🎯 نُفِّذت', muqas: '📊 قِيست' };
  var VERDICT = {
    atqan:          { name: '✅ أتقن',        cls: 'badge ok' },
    tahassan:       { name: '📈 تحسَّن',       cls: 'badge ok' },
    'lam-yastajib': { name: '⚠️ لم يستجبْ',   cls: 'badge' },
    'lam-yuqas':    { name: '— لم يُقَسْ بعد', cls: 'badge' },
  };

  /* ============================================================
     ١) بناءُ تشخيصٍ من الورقةِ الرسميّة — لقطةٌ لا إحالة
     ============================================================ */
  function fromSurvey(grade, classId, kind) {
    var D = DG(), R = REG(); if (!D || !R) return null;
    var items = D.surveyItems(grade);
    if (!items.length) return null;
    return {
      yearId: R.YEAR.id, grade: +grade, classId: classId, kind: kind || 'bidaya',
      origin: 'moe',
      source: { type: 'moe-survey', id: 'survey-g' + grade, year: R.YEAR.id,
                title: (D.surveyFor(grade) || {}).title || '' },
      skillIds: D.surveySkills(grade),
      items: items,
      at: new Date().toISOString(),
    };
  }
  /* تشخيصُ إعادةِ قياسٍ لمهارةِ خطّة — بندان: تطبيقٌ وإعراب */
  function reassessFor(plan) {
    var D = DG(), R = REG(); if (!D || !R || !plan) return null;
    var sk = D.skillById(plan.skillId); if (!sk) return null;
    return {
      yearId: R.YEAR.id, grade: 0, classId: plan.classId, kind: 'i3ada',
      origin: 'ours', reof: { planId: plan.id },
      source: { type: 'teacher', id: null, year: R.YEAR.id, title: 'إعادةُ قياسٍ بعد العلاج' },
      skillIds: [plan.skillId],
      items: [{ n: '١', text: 'تطبيقٌ في ' + sk.name, skills: [plan.skillId] },
              { n: '٢', text: 'تطبيقٌ ثانٍ في ' + sk.name, skills: [plan.skillId] }],
      at: new Date().toISOString(),
    };
  }

  /* ============================================================
     ١-ب) تشخيصٌ من البنكِ — لِمَا لا ورقةَ رسميّةَ له
     ============================================================
     الورقةُ الرسميّةُ تقيس **السلامةَ اللغويّةَ** وحدَها، والتوصيفُ يزن
     الفهمَ ٢١ درجةً من ٥٦. فمِن أينَ يقيس المعلّمُ البلاغةَ والثروةَ
     والتعبيرَ والفهم؟ **من بنكِ الصفِّ نفسِه** — أسئلتُه موجودةٌ وميادينُها
     موصولةٌ بالمهاراتِ في `school-diagnostic.js`.

     ⚖️ **والقاعدةُ محفوظة**: «لا مهارةَ بلا ميدانٍ فيه أسئلةٌ تقيسُها» —
     فلا تُعرَض إلّا مهارةٌ في بنكِ هذا الصفِّ سؤالٌ لها. والتشخيصُ
     **`origin: 'ours'`** لا `moe`: هو أداتُنا لا نصُّ الوثيقة.
     ============================================================ */
  function BR() { return window.FrsanBoard || null; }

  /* مهاراتُ صفٍّ يقيسها البنكُ فعلًا — ومعها عددُ أسئلةِ كلٍّ */
  function bankSkillsOf(gradeMeta) {
    var D = DG(), B = BR();
    if (!D || !B || !gradeMeta) return [];
    var pool = B.questionsFor(gradeMeta, B.allQuestions());
    var byTopic = {};
    pool.forEach(function (q) { (byTopic[q.topic] = byTopic[q.topic] || []).push(q); });
    return D.ALL_SKILLS
      .filter(function (sk) { return sk.topic && byTopic[sk.topic] && byTopic[sk.topic].length; })
      .map(function (sk) { return { skill: sk, n: byTopic[sk.topic].length, qs: byTopic[sk.topic] }; });
  }

  function shuffled(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* لقطةُ تشخيصٍ من البنك: `perSkill` سؤالًا لكلِّ مهارةٍ مختارة.
     والسؤالُ يُنسَخ نصًّا في اللقطة (`qId` و`topic` معه) — فلو تبدّل
     البنكُ بقيَ ما فُرِّغَ عليه مفهومًا. */
  function fromBank(gradeMeta, classId, skillIds, perSkill) {
    var D = DG(), R = REG(), u = U();
    if (!D || !R || !gradeMeta || !(skillIds || []).length) return null;
    var have = {}, avail = bankSkillsOf(gradeMeta);
    avail.forEach(function (x) { have[x.skill.id] = x; });
    var per = Math.max(1, +perSkill || 2);
    var items = [], used = [], n = 0;
    skillIds.forEach(function (id) {
      var x = have[id]; if (!x) return;
      used.push(id);
      shuffled(x.qs).slice(0, per).forEach(function (q) {
        n++;
        var opts = shuffled([q.a].concat(q.opts || []));
        items.push({
          n: String(n), text: u ? u.plain(q.q) : q.q, skills: [id],
          qId: q.id, topic: q.topic,
          a: u ? u.plain(q.a) : q.a,
          opts: opts.map(function (o) { return u ? u.plain(o) : o; }),
        });
      });
    });
    if (!items.length) return null;
    return {
      yearId: R.YEAR.id, grade: +gradeMeta.gradeMatch, classId: classId, kind: 'mahara',
      origin: 'ours',
      source: { type: 'bank', id: gradeMeta.id, year: R.YEAR.id, title: 'من بنكِ ' + (gradeMeta.name || 'الصفّ') },
      skillIds: used,
      items: items,
      at: new Date().toISOString(),
    };
  }

  /* ورقةُ التشخيصِ مطبوعةً — أسئلةٌ ثمّ مفتاحُ إجابةٍ (البنكُ يحمل جوابَه) */
  function bankPaper(diag, gradeMeta, withKey) {
    var u = U(), D = DG(); if (!u || !diag) return '';
    var L = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
    var names = (diag.skillIds || []).map(function (id) { var s = D.skillById(id); return s ? s.name : id; });
    var body = u.headerBlock('ورقةُ تشخيصٍ — اللغة العربية', (gradeMeta && gradeMeta.name) || '');
    body += '<p>الاسم: <span class="line"></span> &nbsp; الصفّ: <span class="line" style="min-width:4em"></span> &nbsp; التاريخ: <span class="line" style="min-width:5em"></span></p>';
    body += '<p class="meta">المهاراتُ المقيسة: ' + u.esc(names.join(' · ')) + '</p>';
    body += '<h3>اخترِ الإجابةَ الصحيحة:</h3>';
    (diag.items || []).forEach(function (it, i) {
      body += '<div class="q"><b>' + u.AR(i + 1) + ')</b> ' + u.esc(it.text) +
        (it.opts && it.opts.length
          ? '<ul class="opts">' + it.opts.map(function (o, k) { return '<li>' + L[k] + ') ' + u.esc(o) + '</li>'; }).join('') + '</ul>'
          : '<div class="ans"></div>') + '</div>';
    });
    if (withKey) {
      body += '<div class="pb"><h2>مفتاح الإجابة</h2><table class="key"><tr>' +
        (diag.items || []).map(function (it, i) {
          var k = it.opts ? it.opts.indexOf(it.a) : -1;
          return '<td>' + u.AR(i + 1) + ') ' + (k >= 0 ? L[k] + ' — ' : '') + u.esc(it.a || '') + '</td>' +
            (((i + 1) % 2 === 0) ? '</tr><tr>' : '');
        }).join('') + '</tr></table></div>';
    }
    return body;
  }

  /* ============================================================
     ٢) شاشةُ التفريغ: طالب × مهارة — ثلاثُ قيمٍ بنقرة
     ============================================================ */
  var CELL = [
    { v: null,  txt: '—',  cls: 'frsan-btn-ghost', tip: 'لم يُرصَد — لا يُنتج دليلًا' },
    { v: true,  txt: '✓',  cls: 'frsan-btn-gold',  tip: 'أتقنَ البند' },
    { v: false, txt: '✗',  cls: 'frsan-btn-primary', tip: 'أخطأ البند' },
  ];
  function cellAt(v) { for (var i = 0; i < CELL.length; i++) if (CELL[i].v === v) return CELL[i]; return CELL[0]; }
  function nextVal(v) { return v === null || v === undefined ? true : (v === true ? false : null); }

  function tafrighHtml(diag, studs) {
    var u = U(), D = DG(), s = ST();
    var skills = (diag.skillIds || []).map(D.skillById).filter(Boolean);
    var marks = s.diagnosticMarks(diag.id);
    var done = 0;
    studs.forEach(function (x) { skills.forEach(function (sk) { if ((marks[x.id] || {})[sk.id] != null) done++; }); });
    var total = studs.length * skills.length;

    return '<div class="card prep-edit" id="tf-card">' +
      '<div class="card-t">📝 تفريغُ ' + u.esc(KIND_NAME[diag.kind] || 'تشخيص') +
        ' <span class="faint">— ' + u.esc(String(diag.at).slice(0, 10)) + ' · ' +
        u.TAM(skills.length, 'مهارة', 'مهارات') + '</span></div>' +
      '<div class="note">انقرِ الخليّةَ فتدور: <b>—</b> لم يُرصَد ← <b>✓</b> أتقن ← <b>✗</b> أخطأ. ' +
        '<b>و«—» ليست حكمًا</b>: لا تُنتج دليلًا ولا تُحسَب خطأً — فارصدْ ما رأيتَه واتركْ ما لم تره.</div>' +
      (studs.length && skills.length
        ? '<div style="overflow-x:auto"><table class="prep" style="width:100%"><tr><th>الطالب</th>' +
            skills.map(function (sk) {
              return '<th style="writing-mode:vertical-rl;white-space:nowrap">' + u.esc(sk.name) + '</th>';
            }).join('') + '</tr>' +
            studs.map(function (x) {
              return '<tr><td style="white-space:nowrap">' + u.AR(x.no) + ' — ' + u.esc(x.name) + '</td>' +
                skills.map(function (sk) {
                  var v = (marks[x.id] || {})[sk.id];
                  var c = cellAt(v === undefined ? null : v);
                  return '<td style="text-align:center"><button type="button" class="frsan-btn frsan-btn-sm ' + c.cls +
                    '" data-tf="' + u.esc(x.id) + '|' + u.esc(sk.id) + '" title="' + u.esc(c.tip) + '">' + c.txt + '</button></td>';
                }).join('') + '</tr>';
            }).join('') +
          '</table></div>'
        : '<div class="faint">لا طلّابَ في هذا الفصل — أضفْهم في «👥 صفّي».</div>') +
      '<div class="row"><span id="tf-msg" class="faint" aria-live="polite">رُصد ' + u.AR(done) + ' من ' + u.AR(total) + '</span>' +
        '<button type="button" id="tf-print" class="frsan-btn frsan-btn-ghost frsan-btn-sm">🖨️ اطبعِ الجدولَ فارغًا</button></div>' +
    '</div>';
  }

  /* الربط: كلُّ نقرةٍ تُحفَظ فورًا — بلا زرِّ حفظ */
  function bindTafrigh(panel, diag, studs, onChange) {
    var s = ST(), u = U(), D = DG();
    var marks = s.diagnosticMarks(diag.id);
    panel.querySelectorAll('[data-tf]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-tf').split('|'), sid = p[0], skid = p[1];
        var cur = (marks[sid] || {})[skid];
        var v = nextVal(cur === undefined ? null : cur);
        (marks[sid] = marks[sid] || {})[skid] = v;
        if (v === null) delete marks[sid][skid];
        var c = cellAt(v);
        b.textContent = c.txt;
        b.className = 'frsan-btn frsan-btn-sm ' + c.cls;
        b.title = c.tip;
        s.enterDiagnostic(diag.id, marks);
        var skills = (diag.skillIds || []).map(D.skillById).filter(Boolean);
        var done = 0;
        studs.forEach(function (x) { skills.forEach(function (sk) { if ((marks[x.id] || {})[sk.id] != null) done++; }); });
        var m = panel.querySelector('#tf-msg');
        var total = studs.length * skills.length;
        if (m) m.textContent = 'رُصد ' + u.AR(done) + ' من ' + u.AR(total);
        if (onChange) onChange(done, total);
      });
    });
    var pr = panel.querySelector('#tf-print');
    if (pr) pr.addEventListener('click', function () { u.printPaper('جدولُ التفريغ', tafrighPaper(diag, studs)); });
  }

  function tafrighPaper(diag, studs) {
    var u = U(), D = DG();
    var skills = (diag.skillIds || []).map(D.skillById).filter(Boolean);
    var n = Math.max(20, studs.length);
    var body = u.headerBlock('جدول تفريغ المهارات', u.esc(KIND_NAME[diag.kind] || '') + ' — ' + u.esc(String(diag.at).slice(0, 10)));
    body += '<table class="key" style="width:100%;font-size:10pt"><tr><th>م</th><th>الاسم / المهارة</th>' +
      skills.map(function (x) { return '<th style="writing-mode:vertical-rl">' + u.esc(x.name) + '</th>'; }).join('') + '</tr>';
    for (var i = 0; i < n; i++) {
      body += '<tr><td>' + u.AR(i + 1) + '</td><td style="min-width:8em">' + u.esc(studs[i] ? studs[i].name : '') + '</td>' +
        skills.map(function () { return '<td>&nbsp;</td>'; }).join('') + '</tr>';
    }
    body += '</table><p class="meta">✓ أتقن · ✗ أخطأ · اتركِ الخانةَ فارغةً لِما لم يُرصَد — فالفراغُ ليس حكمًا.</p>';
    return body;
  }

  /* ============================================================
     ٣) الخطط: اقتراحٌ ← اعتمادٌ ← تنفيذٌ ← إعادةُ قياسٍ ← أثر
     ============================================================ */
  function suggestHtml(classId, studsN) {
    var s = ST(), u = U();
    var sug = s.suggestPlans(classId).filter(function (x) { return !x.existing; });
    if (!sug.length) return '';
    return '<div class="card"><div class="card-t">🩺 اقتراحُ خططِ العلاج <span class="faint">— ' +
        u.TAM(sug.length, 'مهارة', 'مهارات') + '</span></div>' +
      '<div class="note">المجموعةُ تُبنى من الأدلّة، والعتباتُ في البيانات لا في المحرّك ' +
        '(جماعيٌّ إن بلغ الضعفُ نصفَ الفصل · مجموعةٌ صغيرةٌ من ثلاثةٍ · وإلّا فرديّ). ' +
        '<b>والقرارُ لك</b>: تعتمد أو تُهمِل.</div>' +
      sug.map(function (x) {
        return '<div class="ex"><div class="ex-q"><b>' + u.esc(x.skill.name) + '</b> ' +
            '<span class="badge">' + u.esc(MODE_NAME[x.mode]) + '</span> ' +
            '<span class="faint">— ' + u.TAM(x.studentIds.length, 'طالب', 'طلّاب', 'طالبًا') +
            ' من ' + u.AR(studsN) + ' · أساسُه ' +
            (x.basis === 'qat3i' ? '<b>قطعيّ</b> (ثلاثةُ أدلّةٍ فأكثر)' : '<b>مبدئيّ</b> (أدلّةٌ قليلةٌ أخطأ فيها أكثرَ ممّا أصاب)') +
            '</span></div>' +
          '<div class="faint">' + x.students.map(function (st) { return u.esc(st.name); }).join(' · ') + '</div>' +
          '<div class="row"><button type="button" class="frsan-btn frsan-btn-gold frsan-btn-sm" data-plan-ok="' + u.esc(x.skillId) + '">✅ اعتمدِ الخطّة</button>' +
            (x.skill.topic ? '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm" data-plan-sheet="' + u.esc(x.skillId) + '">📄 ورقةُ عملٍ في المهارة</button>' : '') +
          '</div></div>';
      }).join('') + '</div>';
  }

  function plansHtml(classId) {
    var s = ST(), u = U(), D = DG();
    var list = s.plansOf(classId);
    if (!list.length) return '';
    return '<div class="card"><div class="card-t">🧾 خططُ العلاج <span class="faint">(' +
        u.TAM(list.length, 'خطّة', 'خطط', 'خطّةً') + ')</span></div>' +
      list.map(function (p) {
        var sk = D.skillById(p.skillId);
        var eff = s.planEffect(p.id) || { tally: {}, rows: [] };
        var t = eff.tally;
        return '<div class="ex"><div class="ex-q"><b>' + u.esc(sk ? sk.name : p.skillId) + '</b> ' +
            '<span class="badge">' + u.esc(MODE_NAME[p.mode] || p.mode) + '</span> ' +
            '<span class="badge' + (p.status === 'munaffadh' || p.status === 'muqas' ? ' ok' : '') + '">' +
            u.esc(STATUS_NAME[p.status] || p.status) + '</span> ' +
            '<span class="faint">— ' + u.TAM((p.studentIds || []).length, 'طالب', 'طلّاب', 'طالبًا') + '</span></div>' +
          (eff.rows.length
            ? '<div class="faint">' + ['atqan', 'tahassan', 'lam-yastajib', 'lam-yuqas'].map(function (k) {
                return t[k] ? VERDICT[k].name + ': ' + u.AR(t[k]) : '';
              }).filter(Boolean).join(' · ') + '</div>'
            : '') +
          '<div class="row">' +
            (p.status === 'mu3tamad' ? '<button type="button" class="frsan-btn frsan-btn-gold frsan-btn-sm" data-plan-done="' + u.esc(p.id) + '">🎯 نُفِّذت</button>' : '') +
            (p.status === 'munaffadh' ? '<button type="button" class="frsan-btn frsan-btn-primary frsan-btn-sm" data-plan-re="' + u.esc(p.id) + '">🔁 أعِدِ القياس</button>' : '') +
            (sk && sk.topic ? '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm" data-plan-sheet="' + u.esc(p.skillId) + '">📄 ورقةُ عمل</button>' : '') +
            (sk && sk.card ? '<a class="frsan-btn frsan-btn-ghost frsan-btn-sm" style="text-decoration:none" href="../' + u.esc(sk.card) + '" target="_blank" rel="noopener">📖 القاعدة</a>' : '') +
            '<button type="button" class="frsan-btn frsan-btn-ghost frsan-btn-sm" data-plan-del="' + u.esc(p.id) + '">🗑</button>' +
          '</div></div>';
      }).join('') +
      '<div class="note">⚖️ <b>«لم يُقَسْ» ليست «لم يستجب»</b>: من لا دليلَ بعديَّ له لا يُحكَم على علاجِه بفشلٍ ولا نجاح.</div>' +
    '</div>';
  }

  /* تقريرُ أثرِ الخطّة — للطباعةِ والتحرير */
  function planReportBody(planId, nameOf) {
    var s = ST(), u = U(), D = DG();
    var eff = s.planEffect(planId); if (!eff) return '';
    var p = eff.plan, sk = D.skillById(p.skillId);
    var body = u.headerBlock('تقريرُ خطّةِ علاج', u.esc(sk ? sk.name : p.skillId) + ' — ' + u.esc(MODE_NAME[p.mode] || ''));
    body += '<p class="meta">الحال: ' + u.esc((STATUS_NAME[p.status] || '').replace(/^\S+\s/, '')) +
      ' · التنفيذ: ' + u.esc(p.doneAt ? String(p.doneAt).slice(0, 10) : 'لم يُنفَّذْ بعد') + '</p>';
    body += '<table class="prep" style="width:100%"><tr><th>الطالب</th><th>قبل</th><th>بعد</th><th>الحكم</th></tr>' +
      eff.rows.map(function (r) {
        return '<tr><td>' + u.esc(nameOf(r.studentId)) + '</td>' +
          '<td>' + (r.before.n ? u.AR(Math.round(r.before.score * 100)) + '٪ (' + u.AR(r.before.n) + ')' : '—') + '</td>' +
          '<td>' + (r.after.n ? u.AR(Math.round(r.after.score * 100)) + '٪ (' + u.AR(r.after.n) + ')' : '—') + '</td>' +
          '<td>' + u.esc(VERDICT[r.verdict].name) + '</td></tr>';
      }).join('') + '</table>';
    body += '<p class="meta">النسبةُ من أدلّةٍ مرجَّحةٍ بالحداثةِ وبثقلِ نوعِ الدليل، والعددُ بين القوسين عددُ الأدلّة. ' +
      'و«لم يُقَسْ» تعني ألّا دليلَ بعد التنفيذ — لا فشلَ العلاج.</p>';
    body += '<h2>رأيُ المعلّم</h2><div class="ans"></div><div class="ans"></div>';
    return body;
  }

  return {
    KIND_NAME: KIND_NAME, MODE_NAME: MODE_NAME, STATUS_NAME: STATUS_NAME, VERDICT: VERDICT,
    fromSurvey: fromSurvey, reassessFor: reassessFor,
    bankSkillsOf: bankSkillsOf, fromBank: fromBank, bankPaper: bankPaper,
    tafrighHtml: tafrighHtml, bindTafrigh: bindTafrigh, tafrighPaper: tafrighPaper,
    suggestHtml: suggestHtml, plansHtml: plansHtml, planReportBody: planReportBody,
  };
})();
