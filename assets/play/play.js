/* ============================================================
   منطقُ اللوح — play.html (فُكَّ من الصفحة ٢٠٢٦-٠٩)
   ============================================================
   كان ألفًا ومئتي سطرٍ داخل الصفحة نفسِها فلا يُخزَّن على حدة ولا
   يُختبَر وحداتٍ ولا يُقرأ. فُكَّ **بلا تغييرٍ في المضمون**: الدوالُّ
   عامّةٌ كما كانت (تستدعيها وسومُ onclick في الصفحة)، والترتيبُ هو هو
   بعد assets/academy/feedback.js. والتفكيكُ إلى وحداتٍ (board · modal ·
   setup · results) خطوةٌ تالية على هذا الأساس.
   ============================================================ */
    // كل رقم يُدرَج في نصٍّ ظاهر يمرّ بهذه — فلا تتكلّم اللوحة بلسانين
    // (المكتوب يدويًّا هنديّ والمحسوب لاتينيّ). انظر assets/arabic-num.js.
    const AR = (v) => window.FrsanNum.ar(v);

    // ===== انتقال العالم (٨A) — نفس النمط مكرَّر من index.html، لا اعتماد مشترك =====
    function worldTransitionReveal(){
        const el = document.getElementById('world-transition');
        if(!el) return;
        requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('wt-hidden')));
    }
    function worldTransitionLeave(nextUrl, delay){
        // علامة كي لا تظهر القصة الافتتاحية عند العودة للرئيسية من داخل اللعبة
        try{ sessionStorage.setItem('frsan-from-game','1'); }catch(e){}
        const el = document.getElementById('world-transition');
        if(!el){ location.href = nextUrl; return; }
        el.classList.remove('wt-hidden');
        setTimeout(()=>{ location.href = nextUrl; }, delay || 380);
    }
    // زر البيت أثناء جولة جارية: تأكيد قبل الخروج كي لا يضيع تقدّم بضغطة عابرة
    /* رئيسةُ هذا القسم بوابةُ المبارزات لا المدخلُ العامّ (قرارُ المالك
       ٢٠٢٦-٠٩): من خرج من اللوح وقع على الألعاب لا على شاشة البوابات. */
    /* والمنصّةُ المدرسيّةُ (alsad.html) بابٌ ثانٍ (٢٠٢٦-٠٩): من جاء
       منها عاد إليها — والعلامةُ `source: 'madrasa'` في عقد الاختيار. */
    function homeUrl(){
        return 'alsad-qal3a.html#tool/duel';
    }
    function leaveToHome(){
        if(answeredCount > 0 && answeredCount < totalCells && !confirm('جولة جارية — هل تريد الخروج وفقدان تقدّمها؟')) return;
        worldTransitionLeave(homeUrl(), 380);
    }

    // ================= الحالة =================
    let SELECTION = null;   // {topics, cols, rows, mode, title}
    let BOARD = null;       // ناتج المحرك
    let MODE = 'group';     // group | solo
    let wakeLock = null;

    let scores = { 1: 0, 2: 0, 3: 0, 4: 0 };
    // سلسلة اللهب: عدد الإجابات الصحيحة المتتالية لكل فرقة → مضاعف نقاط
    let teamStreak = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let inTiebreaker = false, tiebreakTeams = [];  // سؤال الحسم عند التعادل
    let reviewRound = false;                        // جولة «راجع أخطاءك»
    let currentTurn = 1;
    let currentQuestion = null, currentQuestionPoints = 0, currentBasePoints = 0, currentBtnId = null;
    let isHintUsed = false, timerInterval = null, timeLeft = 0;
    let questionTurnOrder = [], currentQuestionTurnIndex = 0;
    let answeredCount = 0, totalCells = 0, lastAction = null;
    let solo = { known: 0, review: 0, score: 0 };
    let soloTimedOut = false; // في الفردي: هل انتهى الوقت؟ (يصير الجواب الصحيح بنصف النقاط)
    let goldenId = null, gameSaved = false;
    // حالة الاختيار من متعدد للسؤال المفتوح حاليًا
    let mcOptions = [], mcCorrectIdx = -1, mcAnswered = false, mcPickedRight = null;
    // إحصاء صحة كل عمود (ميدان) بفهرسه — عرضي بحت، لا يُحفظ ولا يمسّ qHistory/النقاط؛
    // يُستخدم فقط لتقرير هل يستحق الميدان احتفال «اكتمل» الصادق (٦٠٪ فأكثر، ٨A).
    let columnStats = {};

    // ===== م٤ (خطة التطوير الموحّد): قلوبُ المنارة على اللوح =====
    // فرديًّا: ٣ قلوب، يُفقَد قلبٌ عند «أراجعها» — ونفادُها يختم الجولة مبكرًا
    // كما في المنارة. جماعيًّا: لكل فرقةٍ ٣ قلوب، يُفقَد قلبٌ عند اختيارٍ خاطئ
    // صريح في دورها — **بلا إقصاء**: الفرقة الخاسرة قلوبَها تُكمل اللعب، لأن
    // اللوحة درسُ صفٍّ لا تصفية. وما بقي من القلوب عند **تمام اللوحة** يُثاب:
    // +١٠٠ نقطة لكل قلب، تُطبَّق قبل كشف التعادل فتدخل في الحسم. (التلميح 💡
    // قائم أصلًا بنصف النقاط — وصار في م٤ للفردي والجماعي معًا.)
    const HEARTS_START = 3, HEART_BONUS = 100;
    /* سببُ ضياع الفرصة (مراجعة المالك ٢٠٢٦-٠٨): كان التقريرُ يقول
       «سؤالٌ للمراجعة» ولا يقول لِمَ ضاع — وفرقٌ بيّنٌ عند المعلم بين
       فرقةٍ **أخطأت** وفرقةٍ **نفد وقتُها**: الأولى نقصُ علمٍ يُعالَج،
       والثانية ضغطُ الصفّ أو تمهُّلٌ في الإدارة. فيُقيَّد السببُ مع كلِّ
       سؤالٍ ضائع ويظهر في تقرير الجولة وسجلّ المعلم. */
    let qTimedOut = false, qWrongPicks = 0;
    const LOSS_LABEL = { timeout: '⏱ انتهى الوقت', wrong: '❌ إجابة خاطئة',
                         closed: '🚪 أُغلق بلا إجابة', self: '🕯️ قيّمتَها للمراجعة' };
    let soloHearts = HEARTS_START, heartsOut = false;
    let teamHearts = { 1: HEARTS_START, 2: HEARTS_START, 3: HEARTS_START, 4: HEARTS_START };
    let qHeartLosses = [];          // خسائرُ السؤال الجاري (للتراجع الكامل ولإلغاء السؤال)
    let heartBonusApplied = false;

    function heartsStr(n){ return n>0 ? '❤️'.repeat(n) : '🖤'; }
    function updateHeartsUI(){
        if(MODE==='solo'){ const e=document.getElementById('solo-hearts'); if(e) e.innerText=heartsStr(soloHearts); return; }
        for(let t=1;t<=4;t++){ const e=document.getElementById('hearts-'+t); if(e) e.innerText=heartsStr(teamHearts[t]); }
    }
    function loseTeamHeart(t){
        if(inTiebreaker || MODE!=='group') return;
        if(teamHearts[t] > 0){ teamHearts[t]--; qHeartLosses.push(t); updateHeartsUI(); }
    }

    // ===== سُلّم النقاط الموحَّد (١٠.٦) =====
    // اختيار الأسئلة يبقى على مستويات الصعوبة الداخلية الستة [100..600] كما هي
    // في FRSAN.levels وboard-engine.js وبنوك الأسئلة — بلا أي مسّ، فكل الأسئلة
    // تبقى قابلة للظهور والتجدّد. العرض والاحتساب فقط يُعاد تعيينهما إلى السُّلّم
    // الموحَّد 100/100/300/300/500/500 (كل مستويين متتاليين يحملان النقطة نفسها).
    const POINTS_LADDER = { 100: 100, 200: 100, 300: 300, 400: 300, 500: 500, 600: 500 };
    function displayPoints(d){ return POINTS_LADDER[d] != null ? POINTS_LADDER[d] : d; }
    // اسمٌ مختصرٌ للميدان (طلب المالك ٨-١): نأخذ ما بعد آخر «القسم: » ونقطع
    // التفصيلات بعد الشرطة الطويلة أو القوس — «البيان: التشبيه — أركانه» ← «التشبيه».
    function shortTopicName(name){
        var s = String(name==null?'':name);
        var ci = s.lastIndexOf(': '); if(ci !== -1) s = s.slice(ci+2);
        s = s.split(' — ')[0].split(' (')[0];
        return s.trim() || String(name==null?'':name);
    }

    // أسماء الفرق الافتراضية — نسخة مختصرة على الجوال (لا تُقلّص أي وظيفة: الاسم المخصَّص يبقى كما كُتب)
    const isMobileDims = Math.min(window.innerWidth, window.innerHeight) < 640;
    const TEAM_NAMES_FULL  = [null,'الفرقة الأولى','الفرقة الثانية','الفرقة الثالثة','الفرقة الرابعة'];
    const TEAM_NAMES_SHORT = [null,'الأولى','الثانية','الثالثة','الرابعة'];
    function applyResponsiveTeamLabels(){
        const names = isMobileDims ? TEAM_NAMES_SHORT : TEAM_NAMES_FULL;
        for(let i=1;i<=4;i++){
            const label = document.getElementById('team'+i+'-label');
            if(label) label.textContent = '⚔️ ' + names[i];
            const input = document.getElementById('team'+i+'-input');
            if(input) input.placeholder = names[i];
        }
    }

    // إعدادات الجولة (محفوظة بين الجلسات)
    let TEAM_COUNT = 2, MAIN_TIME = 40;
    try{ const n=+localStorage.getItem('frsan-teams'); if(n>=2&&n<=4) TEAM_COUNT=n; }catch(e){}
    try{ const t=+localStorage.getItem('frsan-timer'); if([30,40,60,90].indexOf(t)!==-1) MAIN_TIME=t; }catch(e){}
    function followTime(){ return MAIN_TIME >= 60 ? 15 : 10; }

    // ================= أدوات =================
    // فتح نافذة الملاحظات من الزر العائم على اللوحة (٨-٣). نُركّب زر
    // FrsanFeedback مرّةً في حاوية مخفية ونضغطه برمجيًّا، فتظهر نافذته.
    let _fbHiddenBtn = null;
    function openFeedbackModal(){
        AudioEngine.click();
        if(!_fbHiddenBtn && window.FrsanFeedback){
            const h=document.createElement('div'); h.style.display='none'; document.body.appendChild(h);
            window.FrsanFeedback.mount(h, {});
            _fbHiddenBtn = h.querySelector('button');
        }
        if(_fbHiddenBtn) _fbHiddenBtn.click();
    }
    async function requestWakeLock(){ try{ if('wakeLock' in navigator && !wakeLock){ wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release',()=>wakeLock=null);} }catch(e){} }
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') requestWakeLock(); });
    document.addEventListener('click',requestWakeLock);

    const AudioEngine = { ctx:null, muted:false,
        init(){ try{ if(!this.ctx){ window.AudioContext=window.AudioContext||window.webkitAudioContext; this.ctx=new AudioContext(); } if(this.ctx.state==='suspended') this.ctx.resume(); }catch(e){} },
        tone(f,t,d,v=0.7){ if(this.muted) return; this.init(); if(!this.ctx) return; const o=this.ctx.createOscillator(),g=this.ctx.createGain(); o.type=t; o.frequency.setValueAtTime(f,this.ctx.currentTime); g.gain.setValueAtTime(v,this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+d); o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime+d); },
        click(){ this.tone(800,'sine',0.1,0.5); }, open(){ this.tone(600,'sine',0.1,0.5); setTimeout(()=>this.tone(800,'sine',0.2,0.5),100); },
        undo(){ this.tone(400,'sine',0.1,0.5); setTimeout(()=>this.tone(300,'sine',0.2,0.5),100); }, tick(f){ this.tone(f||1200,'triangle',0.05,0.4); },
        timeout(){ this.tone(200,'sawtooth',0.8,0.8); }, transfer(){ this.tone(600,'square',0.1,0.6); setTimeout(()=>this.tone(800,'square',0.2,0.6),150); },
        hint(){ this.tone(600,'sine',0.1,0.5); setTimeout(()=>this.tone(900,'sine',0.3,0.6),100); },
        success(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,'sine',i===3?0.4:0.1,0.8),i*100)); },
        fanfare(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,'square',0.2,0.8),i*150)); setTimeout(()=>this.tone(1046,'square',0.6,0.9),600); }
    };

    function toggleFullscreen(){ if(!document.fullscreenElement){ document.documentElement.requestFullscreen().catch(()=>{}); } else if(document.exitFullscreen){ document.exitFullscreen(); } AudioEngine.click(); }

    // الصوت مُفعَّل دائمًا (أُزيل زر الكتم بطلب المالك)؛ من أراد الكتم فمن جهازه.
    AudioEngine.muted = false;
    function syncMuteIcon(){}
    function toggleMute(){}

    // ===== سجل الأسئلة لتقرير نهاية الجولة =====
    let qHistory = [];
    function recordQuestion(ok){
        if(!currentQuestion) return;
        /* ذاكرةُ المراجعة المتباعدة: تُقيَّد نتيجةُ السؤال بمعرّفه،
           والطبقةُ تحرس ما لا تعرفه أو ما كان مدرسيًّا. */
        try{
            const R = window.FrsanReview;
            if(R && currentQuestion.q && currentQuestion.q.id){
                if(ok) R.hit(currentQuestion.q.id); else R.miss(currentQuestion.q.id);
            }
        }catch(e){}
        /* سببُ الضياع: الخطأُ الصريحُ أوّلًا (إن وقع فهو السبب ولو نفد
           الوقتُ بعده)، فانتهاءُ الوقت، وإلّا فإغلاقُ المعلم بلا إجابة. */
        /* والفرديُّ لا «تضيع» فرصتُه بانتهاء الوقت (يبقى السؤالُ ويُجاب
           بنصف النقاط) — فما لم يقع خطأٌ صريحٌ فسببُه تقييمُ الفارس نفسِه. */
        var why = ok ? null
                : (qWrongPicks ? 'wrong'
                : (MODE === 'solo' ? 'self' : (qTimedOut ? 'timeout' : 'closed')));
        qHistory.push({
            col: currentQuestion.col.name, topicId: currentQuestion.col.topicId,
            q: currentQuestion.q.q, a: currentQuestion.q.a, ok: ok, why: why,
            // مرجع كامل لإعادة بناء لوحة «راجع أخطاءك» (٢)
            colRef: { topicId: currentQuestion.col.topicId, name: currentQuestion.col.name, land: currentQuestion.col.land, color: currentQuestion.col.color, effect: currentQuestion.col.effect },
            difficulty: currentQuestion.cell.difficulty, question: currentQuestion.q,
        });
    }
    function buildReport(){
        const missed = qHistory.filter(h=>!h.ok);
        if(!missed.length) return qHistory.length ? '<div class="tv-text-md text-emerald-700 font-bold my-[2vh]">👏 لا أسئلة للمراجعة — أُجيب عن كل ما فُتح!</div>' : '';
        return `<div id="review-report" class="bg-slate-50 border border-slate-200 rounded-[1.5vh] p-[2vh] text-right my-[2vh]">
            <h3 class="tv-text-lg font-black text-amber-700 m-0" style="margin-bottom:1vh">📝 أسئلة للمراجعة (${missed.length})</h3>
            ${missed.map(h=>`<div class="tv-text-sm text-slate-700 font-bold" style="border-bottom:1px solid #e2e8f0;padding:.8vh 0">
                <span class="text-cyan-700">[${h.col}]</span> ${h.q}
                ${h.why?`<span class="text-slate-500" style="font-size:.85em">— ${LOSS_LABEL[h.why]||''}</span>`:''}<br>
                <span class="text-emerald-700">الإجابة:</span> ${h.a}</div>`).join('')}
        </div>
        <button onclick="downloadReport()" class="bg-indigo-600 hover:bg-indigo-500 text-white font-black py-[1vh] px-[3vh] rounded-[1.5vh] tv-text-md border border-indigo-400">📸 حمّل قائمة المراجعة صورة</button>`;
    }
    // نصائح للتقويم (طلب المالك ١٣-١): توجيهٌ بحسب الأداء + أضعف الميادين.
    function tipsHtml(){
        const rows = [];
        Object.keys(columnStats).forEach(ci=>{
            const st = columnStats[ci];
            if(!st || !st.total) return;
            const col = BOARD && BOARD.columns && BOARD.columns[ci];
            rows.push({ name: col ? col.name : ('ميدان ' + ci), acc: st.correct/st.total, correct: st.correct, total: st.total });
        });
        if(!rows.length) return '';
        rows.sort((a,b)=>a.acc-b.acc);
        const weak = rows.filter(r=>r.acc < 0.6).slice(0,3);
        const totC = rows.reduce((s,r)=>s+r.correct,0), totT = rows.reduce((s,r)=>s+r.total,0);
        const overall = totT ? totC/totT : 0;
        let advice;
        if(overall >= 0.85) advice = 'أداءٌ ممتاز أيها الفارس! ثبّت تفوّقك بمراجعةٍ خفيفة، ثم انتقل إلى علومٍ جديدة.';
        else if(overall >= 0.6) advice = 'أداءٌ جيّد. ركّز مراجعتك على الميادين الأضعف أدناه لترتقي.';
        else advice = 'البداية طريق الإتقان — أعِد جولة المراجعة، وابدأ بالميادين الأضعف أدناه.';
        const weakHtml = weak.length
            ? `<div class="tv-text-sm text-slate-700 font-bold" style="margin-top:.8vh">🎯 ركّز على: ${weak.map(r=>`${escHtml(r.name)} (${AR(Math.round(r.acc*100))}٪)`).join('، ')}</div>`
            : '';
        return `<div class="bg-amber-50 border-2 border-amber-300 rounded-[1.5vh] p-[1.5vh] text-right my-[2vh]">
            <h3 class="tv-text-lg font-black text-amber-700 m-0" style="margin-bottom:.5vh">🧭 نصائح للتقويم</h3>
            <div class="tv-text-md text-slate-800 font-bold">${advice}</div>${weakHtml}
        </div>`;
    }
    function downloadReport(){
        const el = document.getElementById('review-report');
        if(!el) return;
        AudioEngine.click();
        const run = () => html2canvas(el, { backgroundColor: '#0f172a', scale: 2 }).then(c=>{
            c.toBlob(function(blob){
                const a = document.createElement('a');
                a.download = 'frsan-review-' + new Date().toISOString().slice(0,10) + '.png';
                a.href = URL.createObjectURL(blob);
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(function(){ URL.revokeObjectURL(a.href); }, 5000);
            }, 'image/png');
        });
        if(typeof html2canvas !== 'undefined') run();
        else window.FrsanLazy.loadScript('assets/html2canvas.min.js').then(run);
    }
    // تهريب HTML لأي نص مصدره المستخدم (أسماء الفرق) قبل حقنه في innerHTML — سدّ XSS
    function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function flashScreen(cls){ const f=document.getElementById('screen-flash'); f.className=`flash-overlay opacity-50 ${cls}`; setTimeout(()=>f.classList.remove('opacity-50'),50); setTimeout(()=>f.classList.add('opacity-0'),150); setTimeout(()=>f.className='flash-overlay',600); }
    /* ============================================================
       سجلُّ الإيموجي — مصدرٌ واحدٌ لا اجتهادَ في كلِّ موضع
       ============================================================
       (مراجعة المالك ٢٠٢٦-٠٩): كانت الإشاراتُ مختلطةً — الصوابُ ✅
       مرّةً و✨ أخرى و🕯️ ثالثة، والخطأُ ❌ و💔، **وفي الفرديّ يطفوان
       معًا فيتراكبان**. فصار:
         🕯️ **الصواب** — شمعةٌ تُضاء (وهي هويّةُ المنصّة: ضياءٌ يُستعاد)
         💔 **الخطأ** — قلبٌ يُكسَر، واحدٌ لا اثنان
         ⏱️ انتهاءُ الوقت — لا خطأَ صريحٌ فلا قلبَ يُكسَر (§٥)
         🔥 سلسلةُ اللهب · 👑 حسمُ التعادل — حدثانِ مستقلّانِ يبقيان
       ولا تُنادى الطافيةُ مرّتين لحدثٍ واحد: `showFloatingEmoji`
       تُلغي ما قبلَها إن لم يمضِ عليه ربعُ ثانية. */
    const EMO = { right: '🕯️', wrong: '💔', timeout: '⏱️', streak: '🔥', crown: '👑' };

    let _floatEl = null;
    function showFloatingEmoji(e){
        /* **واحدةٌ في الشاشة لا اثنتان**: ما زال في الشاشة إيموجي طافٍ
           يُنزَع قبل الجديد، فلا يعلو قلبٌ مكسورٌ على شمعة. */
        if(_floatEl){ try{ _floatEl.remove(); }catch(err){} _floatEl=null; }
        const el=document.createElement('div');
        el.innerText=e;
        el.className='fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[18vh] z-[9999] pointer-events-none transition-all duration-700 opacity-100';
        el.style.transform='translate(-50%,-50%) scale(0.5)';
        document.body.appendChild(el);
        _floatEl = el;
        setTimeout(()=>{ el.style.transform='translate(-50%,-50%) scale(1.4)'; },10);
        setTimeout(()=>{ el.style.opacity='0'; },800);
        setTimeout(()=>{ el.remove(); if(_floatEl===el) _floatEl=null; },1500);
    }

    // ================= التحميل =================
    function loadSelection(){
        // الرابط أولاً (روابط المعارك المشتركة)، ثم sessionStorage
        const p = new URLSearchParams(location.search);
        if(p.get('topics')){
            SELECTION = { topics: p.get('topics').split(','), cols: +p.get('cols')||6, rows: +p.get('rows')||6, mode: p.get('mode')||'group', title: p.get('title')||'' };
        } else {
            try { SELECTION = JSON.parse(sessionStorage.getItem('frsan-selection') || 'null'); } catch(e){ SELECTION = null; }
        }
        if(!SELECTION || !SELECTION.topics || !SELECTION.topics.length){
            document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;flex-direction:column;gap:2vh;text-align:center;padding:2vh"><h1 class="tv-text-2xl font-black">لم تُحدَّد حصون للّعب</h1><a href="alsad-qal3a.html" style="color:#0e7490;font-weight:bold;font-size:1.3rem">🏰 عودة إلى الدار</a></div>';
            return false;
        }
        /* القفلُ بحساب (قرارُ المالك ٢٠٢٦-٠٩-٠٥): لاعبُ المدرسة بلا
           حسابٍ يُعاد إلى مدخلها ليدخل — ولا يقع هذا إلّا إذا نُشر
           الوركرُ وضُبط عنوانُه؛ وإلّا فاللوحُ كما كان. */
        if(SELECTION.source === 'madrasa' && window.FrsanAccount && window.FrsanAccount.enabled() && !window.FrsanAccount.user()){
            location.replace('alsad.html');
            return false;
        }
        MODE = SELECTION.mode || 'group';
        return true;
    }

    /* ============================================================
       الفصلُ التامُّ بين المنصّتين (قرارُ المالك ٢٠٢٦-٠٩)
       ============================================================
       اللوحُ مشتركٌ بين الأكاديمية والمدرسة، **وأبوابُه لا تكون**:
       فمن جاءه من المدرسة لا يجد فيه بابًا إلى الأكاديمية بحال — لا
       في أيقونة البيت (وسمُها `index.html` احتياطًا لو تعطّل
       `onclick`)، ولا في شريط التنقّل، ولا في زرّ الملخّصات (وملخّصاتُ
       المدرسة في قلعتها هي). ويُضبَط ذلك **عند البدء** لا عند النهاية،
       فالخروجُ ممكنٌ في كلِّ لحظةٍ من الجولة. */
    function fromMadrasa(){ return !!(SELECTION && SELECTION.source === 'madrasa'); }
    function applySourceSkin(){
        if(!fromMadrasa()) return;
        /* 🏫 **والعودةُ إلى اللوحِ رأسًا** (مراجعةُ المالك ٢٠٢٦-٠٩-١٨): كانت إلى
           `alsad.html#duel` — صفحةِ المدخلِ — فتمرُّ ببوّابةِ الحسابِ ثمّ تُحوَّل،
           والمعلّمُ يراها قفزةً غريبة. فصارت إلى بابِ التحدّي في اللوح. */
        window.FRSAN_SECTION_HREF = 'alsad-qal3a.html#tool/duel';
        window.FRSAN_SECTION_LABEL = '⚔️ تحدّي س&ج';
        document.querySelectorAll('a[href="index.html"]').forEach(a=>a.setAttribute('href','alsad-qal3a.html#tool/duel'));
        /* وزرُّ العودة في شاشة النتيجة: وجهتُه مكتوبةٌ في وسم onclick
           بالصفحة، فتُبدَّل ههنا لا عند بناء النتيجة وحدَه. */
        const back = document.getElementById('btn-back-primary');
        if(back){
            back.removeAttribute('onclick');
            back.textContent = '🏫 عودة إلى اللوح';
            back.onclick = ()=>{ worldTransitionLeave('alsad-qal3a.html#tool/duel', 380); };
        }
    }

    // ===== إعدادات شاشة التجهيز: عدد الفرق وزمن الإجابة =====
    function syncSetupControls(){
        [...document.querySelectorAll('#teams-count-seg .pick-btn')].forEach(b=>b.classList.toggle('on', +b.dataset.n===TEAM_COUNT));
        [...document.querySelectorAll('#timer-seg .pick-btn')].forEach(b=>b.classList.toggle('on', +b.dataset.t===MAIN_TIME));
        document.getElementById('team3-wrap').style.display = TEAM_COUNT>=3 ? '' : 'none';
        document.getElementById('team4-wrap').style.display = TEAM_COUNT>=4 ? '' : 'none';
    }
    function wireSetupControls(){
        document.getElementById('teams-count-seg').addEventListener('click', e=>{
            const b=e.target.closest('[data-n]'); if(!b) return;
            TEAM_COUNT=+b.dataset.n;
            try{ localStorage.setItem('frsan-teams', TEAM_COUNT); }catch(err){}
            AudioEngine.click(); syncSetupControls();
        });
        document.getElementById('timer-seg').addEventListener('click', e=>{
            const b=e.target.closest('[data-t]'); if(!b) return;
            MAIN_TIME=+b.dataset.t;
            try{ localStorage.setItem('frsan-timer', MAIN_TIME); }catch(err){}
            AudioEngine.click(); syncSetupControls();
        });
    }

    function init(){
        worldTransitionReveal();
        syncMuteIcon();
        if(!loadSelection()) return;
        applySourceSkin();
        document.getElementById('board-title').innerText = SELECTION.title || 'تحدٍّ مركّب';
        if(MODE === 'solo'){
            startGame(); // الوضع الفردي يبدأ مباشرة
        } else {
            applyResponsiveTeamLabels();
            wireSetupControls();
            syncSetupControls();
            const portal = document.getElementById('setup-portal');
            document.getElementById('setup-subtitle').innerText = SELECTION.title || '';
            portal.classList.remove('hidden');
            setTimeout(()=>portal.classList.remove('opacity-0'),10);
        }
    }

    // ================= بدء اللعبة =================
    let starting = false;
    function startGame(){
        if(starting) return; // يمنع نقرة مزدوجة من تحميل نفس البنك مرتين أثناء التحميل الكسول
        starting = true;
        const startBtn = document.querySelector('#setup-portal button[onclick="startGame()"]');
        if(startBtn){ startBtn.disabled = true; startBtn.textContent = '⏳ يُبدَّد الظلام...'; }
        window.FrsanLazy.loadTopicBanks(SELECTION.topics).then(function(){ startGameNow(false); }).catch(function(err){
            starting = false;
            if(startBtn){ startBtn.disabled = false; startBtn.textContent = '🕯️ افتح الباب!'; }
            console.error(err);
            alert('تعذّر تحميل بيانات المعركة. تحقّق من الاتصال وحاول مجددًا.');
        });
    }
    function buildParams(){ return { topics: SELECTION.topics, cols: SELECTION.cols, rows: SELECTION.rows, levels: SELECTION.levels || window.FRSAN.levels, gradeExpand: SELECTION.gradeExpand || null, gradeDisciplines: SELECTION.gradeDisciplines || null, ministryFirst: fromMadrasa(),
                                       qiraa: !!SELECTION.qiraa, grade: SELECTION.grade || null }; }
    function startGameNow(retried){
        /* 📖 **لوحةُ القراءةِ تُبنى من النصوصِ لا من البنك** (أمرُ المالك
           ٢٠٢٦-٠٩-١٨): خليّتُها مقطعٌ يُقرأُ جهرًا، وعقدُها عقدُ اللوحةِ
           نفسُه — فما بعدَ البناءِ لا يعرف من أين جاءت. */
        BOARD = (SELECTION.qiraa && window.FrsanQiraa)
            ? window.FrsanQiraa.build(buildParams())
            : window.FrsanBoard.build(buildParams());
        if(!BOARD.columns.length){
            // نادرًا ما يكتمل تحميل بنك أسئلة بلا خلايا رغم اكتمال وعد التحميل — محاولة واحدة إضافية قبل الاستسلام
            if(!retried){ setTimeout(function(){ startGameNow(true); }, 250); return; }
            starting = false;
            const startBtn = document.querySelector('#setup-portal button[onclick="startGame()"]');
            if(startBtn){ startBtn.disabled = false; startBtn.textContent = '🕯️ افتح الباب!'; }
            alert('تعذّر تحضير التحدي. أعد المحاولة من فضلك.');
            return;
        }
        AudioEngine.success();
        requestWakeLock();

        if(MODE === 'group'){
            const defaults = isMobileDims ? TEAM_NAMES_SHORT : TEAM_NAMES_FULL;
            for(let i=1;i<=4;i++){
                const active = i<=TEAM_COUNT;
                const name = active ? ((document.getElementById('team'+i+'-input').value||'').trim()||defaults[i]) : defaults[i];
                document.getElementById('team'+i+'-display').innerText=name;
                document.getElementById('btn-team'+i+'-name').innerText=name;
                document.getElementById('team'+i+'-box').style.display = active ? 'flex' : 'none';
                document.getElementById('award-'+i).style.display = active ? '' : 'none';
            }
            document.getElementById('teams-row').classList.remove('hidden'); document.getElementById('teams-row').style.display='flex';
            document.getElementById('solo-row').classList.add('hidden'); document.getElementById('solo-row').style.display='none';
            updateTurnUI();
        } else {
            document.getElementById('teams-row').classList.add('hidden'); document.getElementById('teams-row').style.display='none';
            document.getElementById('solo-row').classList.remove('hidden'); document.getElementById('solo-row').style.display='flex';
            document.getElementById('turn-indicator').classList.add('hidden');
        }

        const portal=document.getElementById('setup-portal'); portal.classList.add('opacity-0'); setTimeout(()=>portal.classList.add('hidden'),300);
        document.getElementById('game-app').classList.remove('hidden');
        buildBoard();
    }

    function restartSame(){ location.reload(); }

    // ================= بناء اللوحة =================
    // ألوان الممالك السبع — مطابقة حرفيًا لتوكينز الكتاب المرجعي (نفس KHEX في
    // index.html)، مفاتيح col.color القديمة (land.color) أُبقيت
    // لتفادي لمس board-engine.js/data/topics.js كما هو مطلوب صراحة.
    const COLOR_HEX = { cyan:'#0E7490', teal:'#A15C07', fuchsia:'#A21CAF', amber:'#78350F', violet:'#7C3AED', sky:'#0369A1', orange:'#C2410C',
        rose:'#f43f5e', emerald:'#10b981', indigo:'#6366f1', purple:'#a855f7', blue:'#3b82f6', yellow:'#eab308', lime:'#84cc16', slate:'#64748b' };


    function buildBoard(){
        const board = document.getElementById('game-board');
        board.innerHTML='';
        const cols = BOARD.columns.length;
        totalCells = 0;
        // اللوحة منطقة واحدة بلا مناطق سردية ولا عناوين صفوف (بطلب المالك):
        // صفٌّ لكل مستوى صعوبة من الأسهل إلى الأصعب، وصفُّ رؤوس الأعمدة فقط.
        const nRows = BOARD.levels.length;
        board.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
        board.style.gridTemplateRows = ['auto'].concat(BOARD.levels.map(()=> 'minmax(0,1fr)')).join(' ');
        // لوحةٌ قليلة الأعمدة (ميدان مدرسيّ للصفوف ١–٩: عمودٌ واحد، إذ
        // أسئلة الصف كلها موسومة بوسمٍ واحد) كانت تُمَطّ على عرض الشاشة
        // فتبدو أشرطةً عملاقة كأنها عطلٌ في العرض. تُحصر الآن في عرضٍ
        // يناسب عددها وتُتوسَّط، فتبدو لوحةً صغيرة مقصودة لا مكسورة.
        board.style.maxWidth = cols <= 3 ? `${cols * 26}vw` : '';
        board.style.marginInline = cols <= 3 ? 'auto' : '';

        /* 🪔 **ولونُ العمودِ من قشرةِ صاحبِه** (مراجعةُ المالك ٢٠٢٦-٠٩-١٨): ميدانُ
           المدرسةِ لونُه `violet` في سجلِّ الميادين — لونُ الأكاديمية — فكانت
           خلايا اللوحِ بنفسجيّةً على ورقِ القنديل. فالقادمُ من المدرسةِ تأخذ
           أعمدتُه جلدَ القنديلِ الأخضر (`--leather-500` في `alsad-theme.css`)،
           ولا يُمَسُّ لونُ الأكاديمية. */
        const colHex = col => fromMadrasa() ? '#2F5A46' : (COLOR_HEX[col.color]||'#6366f1');
        // رؤوس الأعمدة — كل عمود ميدان معرفة داخل قاعته
        BOARD.columns.forEach(col=>{
            const hex = colHex(col);
            const land = window.FRSAN.landById ? window.FRSAN.landById(col.land) : null;
            const icon = land ? land.icon : '🏰';
            const head=document.createElement('div');
            head.className='category-header';
            head.style.background = hex+'22'; head.style.borderBottom = `.6vh solid ${hex}`;
            // الاسم الكامل («المعاني: الإنشاء الطلبي — الاستفهام والنداء والتمني»)
            // كان يُحشر في ستة أسطر بحجم ١٢px فلا يُقرأ — وهو ما يخبر الطالب بمَ يُسأل.
            // فيُعرَض المختصر، ويبقى الكامل في title لمن أراده.
            head.title = col.name;
            head.innerHTML = `<h2 class="tv-text-xs md:tv-text-sm font-black m-0" style="color:${hex}">${icon} ${escHtml(shortTopicName(col.name))}</h2>`;
            board.appendChild(head);
        });

        // الخلايا صفًّا صفًّا (منطقة واحدة موحّدة)
        for(let r=0; r<nRows; r++){
            BOARD.columns.forEach((col, ci)=>{
                const cell = col.cells[r];
                const hex = colHex(col);
                const btn=document.createElement('button');
                if(cell && cell.question){
                    totalCells++;
                    btn.className='card-btn fortress-cell tv-text-2xl font-black cursor-pointer';
                    btn.style.setProperty('--k-hex', hex);
                    btn.innerHTML = `<span class="relative z-10 drop-shadow-md fortress-points">${AR(displayPoints(cell.difficulty))}</span>`;
                    btn.id = `cell-${ci}-${r}`;
                    /* 📜 نوعُ مصدرِ الخانة — وما من صياغتِنا يحمل وسمًا ظاهرًا (✎) في المدرسة */
                    if(window.FrsanSrcKind){
                        const sk = window.FrsanSrcKind.kind(cell.question.src);
                        btn.dataset.srcKind = sk;
                        if(fromMadrasa() && !window.FrsanSrcKind.ministry(cell.question)){
                            btn.classList.add('cell-ours');
                            btn.title = 'صياغةُ المنصّة — ليس سؤالًا وزاريًّا بعينِه';
                        }
                    }
                    btn.onclick = ()=>{ AudioEngine.open(); openQuestion(col, cell, btn.id); };
                } else {
                    btn.className='card-btn empty'; btn.style.background='var(--vellum-deep)'; btn.style.border='.4vh dashed var(--line)';
                    btn.innerHTML = `<span class="tv-text-md" style="color:var(--ink-faint)">—</span>`;
                }
                board.appendChild(btn);
            });
        }

        goldenId = null; // أُلغيت الخانة الذهبية بطلب المالك
        updateSoloCounters();
    }

    // سلسلة اللهب (مضاعف الإجابات المتتالية) أُلغيت بطلب المالك: النقاط ثابتة
    // بلا مضاعفة، ولا مؤشّر لهبٍ يظهر. تُركت الدالتان فارغتين (تُستدعيان في
    // مواضع عدّة) حفاظًا على عدم كسر أي نداء قائم.
    function flameMult(streak){ return 1; }
    function updateStreakUI(){
        if(MODE!=='group') return;
        for(let i=1;i<=4;i++){
            const b=document.getElementById('streak-'+i);
            if(b) b.innerHTML='';
        }
    }

    // ================= الوضع الجماعي: الأدوار =================
    function getNextTeam(t){ return t>=TEAM_COUNT?1:t+1; }
    function updateTurnUI(){
        if(MODE!=='group') return;
        const names=[null,document.getElementById('team1-display').innerText,document.getElementById('team2-display').innerText,document.getElementById('team3-display').innerText,document.getElementById('team4-display').innerText];
        ['team1-box','team2-box','team3-box','team4-box'].forEach(id=>document.getElementById(id).classList.remove('turn-active'));
        const ind=document.getElementById('turn-indicator');
        const map={1:['rose','244,63,94'],2:['cyan','6,182,212'],3:['emerald','16,185,129'],4:['amber','245,158,11']};
        const [c,rgb]=map[currentTurn];
        document.getElementById('team'+currentTurn+'-box').classList.add('turn-active');
        document.getElementById('turn-label').innerHTML = `الآن دور: <span class="text-white">${escHtml(names[currentTurn])}</span>`;
        ind.className=`inline-block bg-${c}-900/80 text-${c}-100 tv-text-md font-bold px-[2vh] py-[.5vh] rounded-full border-2 border-${c}-500 whitespace-nowrap`;
        document.getElementById('game-app').style.boxShadow=`inset 0 0 5vh rgba(${rgb},0.15)`;
        updateStreakUI();
    }

    // ================= فتح السؤال =================
    function openQuestion(col, cell, btnId){
        requestWakeLock();
        document.body.classList.add('modal-open'); // يخفي أزرار الأدوات العائمة عن محتوى النافذة على الجوال
        /* ✏️ **تعديلُ المديرِ يُلبَسُ السؤالَ قبلَ كلِّ شيء** — فالخياراتُ
           تُبنى على الجوابِ المحرَّرِ لا على الأصل، وإلّا صحَّحَ اللوحُ
           على جوابٍ لم يعدْ جوابًا. */
        const q = (window.FrsanGameEdit && window.FrsanGameEdit.apply(cell.question)) || cell.question;
        currentQuestion = { col, cell, q };
        currentBasePoints = displayPoints(cell.difficulty);
        currentQuestionPoints = currentBasePoints;
        currentBtnId = btnId;
        isHintUsed = false;
        qHeartLosses = [];
        qTimedOut = false; qWrongPicks = 0;

        const btn=document.getElementById(btnId); btn.classList.add('disabled');

        // اسم الميدان مختصرٌ كبيرٌ بارز (بطلب المالك)، والنقاط سطرٌ ثانويّ أصغر.
        document.getElementById('modal-category').innerHTML =
            `<span class="tv-text-2xl font-black" style="color:var(--royal)">${escHtml(shortTopicName(col.name))}</span>`
            + `<span class="tv-text-md text-slate-600 block mt-[.3vh]">${AR(currentQuestionPoints)} نقطة</span>`;
        document.getElementById('modal-question').innerText = q.q;
        document.getElementById('modal-answer').innerText = q.a;
        setupOptions(q);
        const fbMount = document.getElementById('question-feedback-mount');
        if(fbMount && window.FrsanFeedback){ fbMount.innerHTML=''; window.FrsanFeedback.mount(fbMount, { compact:true, questionId: q.id, questionText: q.q }); }
        document.getElementById('modal-explanation').innerHTML = q.exp || '';

        // لوحة الأثر البلاغي: تظهر فقط لو للميدان أثر (البلاغة)
        const effPanel=document.getElementById('effect-panel');
        if(col.effect){ effPanel.style.display=''; document.getElementById('modal-effect').innerText = col.effect; document.getElementById('explanation-panel').classList.remove('flex-1'); document.getElementById('explanation-panel').classList.add('flex-1'); }
        else { effPanel.style.display='none'; }

        document.getElementById('modal-hint-content').innerText = q.hint || 'ركّز في معنى الجملة جيداً.';
        paintAnswerOrigin(q);
        mountOwnerEdit(q);
        // م٥: إشارة المصدر الموجزة — كتابُ ميدان هذا العمود (من سجل الأراضي)
        const srcEl = document.getElementById('modal-source');
        if(srcEl){
            const srcLand = window.FRSAN && window.FRSAN.landById ? window.FRSAN.landById(col.land) : null;
            /* 📜 **وفي المدرسةِ يُكتَب مصدرُ السؤالِ نفسِه** (أمرُ المالك ٢٠٢٦-٠٩-١٨): سؤالُ
               اختبارٍ وزاريٍّ بعزوِه، أو تدريبُ الكتاب، أو «صياغةُ المنصّة» صراحةً —
               فلا يُلبَس سؤالٌ من عندنا ثوبَ الوزارة. */
            if(fromMadrasa() && window.FrsanSrcKind){
                srcEl.style.display=''; srcEl.innerText = window.FrsanSrcKind.label(q);
                srcEl.dataset.srcKind = window.FrsanSrcKind.kind(q.src);
            }
            else if(srcLand && srcLand.book){ srcEl.style.display=''; srcEl.innerText = '📜 كتابُ الميدان: ' + srcLand.book; }
            else srcEl.style.display='none';
        }
        document.getElementById('answer-section').classList.add('hidden');
        // م٤: التلميح للفردي والجماعي معًا (كان جماعيًّا فقط) — بنفس ثمنه: نصف النقاط.
        document.getElementById('hint-container').style.display = 'flex';
        document.getElementById('btn-get-hint').classList.remove('hidden');
        document.getElementById('hint-text-display').classList.add('hidden');

        if(MODE==='group'){
            document.getElementById('group-controls').style.display='';
            document.getElementById('solo-controls').style.display='none';
            document.getElementById('modal-turn-status').style.display='';
            document.getElementById('timer-container').style.display='flex';
            questionTurnOrder = Array.from({length: TEAM_COUNT}, (_,i)=>((currentTurn-1+i)%TEAM_COUNT)+1);
            currentQuestionTurnIndex=0;
            document.getElementById('btn-show-answer').classList.remove('hidden');
            document.getElementById('btn-skip-turn').classList.remove('hidden');
            updateModalTurnStatus();
            startModalTimer();
        } else {
            document.getElementById('group-controls').style.display='none';
            document.getElementById('solo-controls').style.display='block';
            document.getElementById('modal-turn-status').style.display='none';
            document.getElementById('solo-reveal-btn').style.display='';
            document.getElementById('solo-assess').style.display='none';
            // الفردي صار مؤقّتًا ومُنقَّطًا (طلب المالك): جوابٌ في الوقت = نقاط كاملة،
            // وبعد انتهاء الوقت = نصفها. المؤقّت يظهر ويبدأ، والتقييم الذاتي يبقى.
            soloTimedOut = false;
            document.getElementById('timer-container').style.display='flex';
            currentQuestionTurnIndex=0;
            startModalTimer();
        }

        /* ⚑ **وآخرُ الدالّةِ موضعُه** (زلّةٌ قِيسَت في متصفّح): نُودِيَ أوّلًا
           فكشفَ لوحةَ الجوابِ، ثمّ جاء `answer-section.add('hidden')` بعدَه
           فأخفاها — فلا تظهر أزرارُ المنحِ في القراءةِ أبدًا. */
        setupQiraa(q);

        const modal=document.getElementById('question-modal'); modal.classList.remove('hidden'); setTimeout(()=>modal.classList.remove('opacity-0'),10);
    }

    function cancelQuestion(){
        // إلغاء سؤال الحسم (قبل الكشف أو بعده) = إنهاء التعادل بلا فصل وإعلان النتيجة
        // كما هي — وإلا بقيت الجولة معلّقة بلا نافذة فائز أبدًا.
        if(inTiebreaker){ closeNoPoints(); return; }
        // بعد كشف الإجابة لا يعود الإلغاء ممكنًا: إعادة الخانة حيّةً بعد أن رأى
        // الجميع الجواب تفتح ثغرة «ألغِ ثم أعد الفتح وأجب». تُعامل كإغلاق بلا نقاط.
        if(currentQuestion && !document.getElementById('answer-section').classList.contains('hidden')){
            if(MODE==='group') closeNoPoints(); else soloMark('review');
            return;
        }
        AudioEngine.undo(); clearInterval(timerInterval);
        // م٤: إلغاءُ السؤال قبل كشفه يردّ ما فُقد فيه من قلوبٍ — لم يُحسَب السؤال.
        if(qHeartLosses.length){ qHeartLosses.forEach(t=>{ teamHearts[t]=Math.min(HEARTS_START,teamHearts[t]+1); }); qHeartLosses=[]; updateHeartsUI(); }
        document.body.classList.remove('modal-open');
        const mb = document.querySelector('#question-modal > div');
        if(mb) mb.classList.remove('golden-glow');
        const modal=document.getElementById('question-modal'); modal.classList.add('opacity-0');
        setTimeout(()=>{ modal.classList.add('hidden');
            if(currentBtnId && currentQuestion){ const b=document.getElementById(currentBtnId); b.classList.remove('disabled'); b.innerHTML=`<span class="relative z-10 drop-shadow-md fortress-points">${displayPoints(currentQuestion.cell.difficulty)}</span>`; }
            currentQuestion=null; currentBtnId=null;
        },300);
    }

    // ================= التلميح =================
    function useHint(){
        if(isHintUsed) return; AudioEngine.hint(); isHintUsed=true;
        currentQuestionPoints=Math.floor(currentBasePoints/2);
        document.getElementById('modal-category').innerHTML = `<span class="tv-text-2xl font-black" style="color:var(--royal)">${escHtml(shortTopicName(currentQuestion.col.name))}</span><span class="tv-text-md block mt-[.3vh]"><span class="text-amber-700 animate-pulse">${AR(currentQuestionPoints)}</span> نقطة <span class="strike-through">(بدل ${AR(currentBasePoints)})</span></span>`;
        document.getElementById('btn-get-hint').classList.add('hidden');
        const h=document.getElementById('hint-text-display'); h.classList.remove('hidden'); h.classList.add('animate-pop');
    }

    // ================= المؤقت =================
    // حلقة الوقت ضوء يخفت لا رقم مجرّد — نفس منطق العدّ التنازلي بالضبط،
    // العرض فقط يترجم الوقت المتبقي إلى امتداد قوس ذهبي يتقلّص.
    function updateTimerRing(pct, warning){
        const ring = document.getElementById('timer-ring');
        if(!ring) return;
        const deg = Math.max(0, Math.round(pct*360));
        const color = warning ? 'var(--warn)' : 'var(--gold)';
        ring.style.background = `conic-gradient(${color} ${deg}deg, var(--line) ${deg}deg)`;
    }
    function startModalTimer(){
        clearInterval(timerInterval);
        const total = currentQuestionTurnIndex===0 ? MAIN_TIME : followTime();
        timeLeft = total;
        const tEl=document.getElementById('timer-text');
        tEl.innerText=AR(timeLeft); tEl.classList.remove('timer-warning');
        updateTimerRing(1, false);
        timerInterval=setInterval(()=>{
            timeLeft--; tEl.innerText=AR(timeLeft);
            const warning = timeLeft<=5 && timeLeft>0;
            updateTimerRing(timeLeft/total, warning);
            // دقّات المهلة الأخيرة تتسارع وترتفع نبرتها كلما اقترب الصفر (٦)
            if(warning){
                tEl.classList.add('timer-warning');
                AudioEngine.tick(1200 + (6-timeLeft)*280);
                if(timeLeft<=3) setTimeout(()=>{ if(!AudioEngine.muted) AudioEngine.tone(1500 + (4-timeLeft)*200,'triangle',0.05,0.4); }, 420);
            }
            if(timeLeft<=0){
                clearInterval(timerInterval); AudioEngine.timeout();
                /* انتهاءُ الوقت ليس خطأً صريحًا — فلا قلبَ يُكسَر ولا
                   شمعةَ تُطفَأ، وإنّما ساعةٌ تُعلِن (§٥). */
                showFloatingEmoji(EMO.timeout);
                qTimedOut = true;   // سببُ الضياع إن ضاع (لا يُخلَط بالخطأ الصريح)
                if(MODE==='solo'){ soloTimedOut = true; } // لا تخطّي دور — يبقى السؤال ليُجاب بنصف النقاط
                else skipTurn();
            }
        },1000);
    }
    function updateModalTurnStatus(){
        const team=questionTurnOrder[currentQuestionTurnIndex];
        const name=document.getElementById('team'+team+'-display').innerText;
        const el=document.getElementById('modal-turn-status');
        if(currentQuestionTurnIndex===0){ el.className="bg-indigo-900/60 border-2 border-indigo-500 text-indigo-100 py-[.5vh] px-[2vh] rounded-full inline-block my-[1vh] tv-text-md font-bold"; el.innerHTML=`الوقت لـ: <span class="text-yellow-400 font-black">${escHtml(name)}</span> (${AR(MAIN_TIME)}ث)`; }
        else { el.className="bg-orange-900/80 border-2 border-orange-500 text-orange-100 py-[.5vh] px-[2vh] rounded-full inline-block my-[1vh] tv-text-md font-bold animate-pulse"; el.innerHTML=`⚠️ فرصة لـ: <span class="text-yellow-400 font-black">${escHtml(name)}</span> (${AR(followTime())}ث)`; }
    }
    function skipTurn(){
        clearInterval(timerInterval); AudioEngine.transfer();
        currentQuestionTurnIndex++;
        if(currentQuestionTurnIndex<TEAM_COUNT){ updateModalTurnStatus(); startModalTimer(); }
        else {
            document.getElementById('timer-text').innerText='0';
            const el=document.getElementById('modal-turn-status'); el.className="bg-slate-800 border-2 border-slate-500 text-slate-300 py-[.5vh] px-[2vh] rounded-full inline-block my-[1vh] tv-text-md font-bold";
            const orig=document.getElementById('team'+questionTurnOrder[0]+'-display').innerText;
            el.innerHTML=`انتهت الفرص! (الدور كان لـ <span class="text-yellow-400">${escHtml(orig)}</span>)`;
            revealAnswer();
        }
    }

    // ================= كشف الإجابة =================
    // ================= الاختيار من متعدد =================
    function shuffleInPlace(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
    const MC_LETTERS = ['أ','ب','ج','د'];

    // يهيّئ خيارات السؤال: يخلط [الجواب + ٣ مشتّتات] ويعرضها أزرارًا. والصندوق
    // يُخفى تمامًا في حالين — سؤالٌ بلا opts، أو اختيار اللاعب نمطَ الاستذكار —
    // فيبقى مسار «كشف الإجابة» القديم كما هو دون فرعٍ جديد في المنطق.
    /* ============================================================
       📗🤖✏️ وسمُ مصدرِ الجواب (أمرُ المالك ٢٠٢٦-٠٩-١٨)
       ============================================================
       «لا بأسَ أن يكونَ الجوابُ مولَّدًا بشرطِ أن يُوسَمَ بذلك، وإذا
       عدَّلتُ أنا عليها يُحذَفُ هذا الوسم — بالضبطِ كالعرض».
       ⚑ **وفي المدرسةِ وحدَها**: الأكاديميّةُ تنقل عن كتبٍ تراثيّةٍ
       بأعيانِها، وهذا الوسمُ عقدٌ بين المنصّةِ ومادّةِ الوزارة. */
    function paintAnswerOrigin(q){
        const el = document.getElementById('answer-origin');
        if(!el) return;
        if(!fromMadrasa() || !window.FrsanSrcKind){ el.style.display='none'; return; }
        const ed = !!q.edited;
        el.style.display='';
        el.dataset.mark = window.FrsanSrcKind.answerMark(q, ed);
        el.innerText = window.FrsanSrcKind.answerLabel(q, ed);
    }

    /* ✏️ صندوقُ التحرير — لا يُركَّب إلّا لحسابِ المدير (FrsanGameEdit.canEdit) */
    function mountOwnerEdit(q){
        const wrap = document.getElementById('owner-edit');
        if(!wrap) return;
        const GE = window.FrsanGameEdit;
        if(!GE || !GE.canEdit() || !fromMadrasa() || !q.id){ wrap.style.display='none'; return; }
        wrap.style.display='';
        const box = document.getElementById('owner-edit-box');
        const ta  = document.getElementById('oe-a');
        const tx  = document.getElementById('oe-exp');
        const rst = document.getElementById('btn-owner-reset');
        box.classList.add('hidden');
        rst.style.display = GE.edited(q) ? '' : 'none';
        document.getElementById('btn-owner-edit').onclick = ()=>{
            ta.value = q.a || ''; tx.value = (q.exp || '').replace(/<[^>]*>/g,'');
            box.classList.toggle('hidden');
        };
        document.getElementById('oe-cancel').onclick = ()=>{ box.classList.add('hidden'); };
        document.getElementById('oe-save').onclick = ()=>{
            if(!GE.set(q.id, { a: ta.value, exp: tx.value })) return;
            /* الأصلُ يبقى في الخليّةِ ويُلبَسُ التعديلَ عند كلِّ فتح */
            const q2 = GE.apply(currentQuestion.cell.question);
            currentQuestion.q = q2;
            document.getElementById('modal-answer').innerText = q2.a;
            document.getElementById('modal-explanation').innerHTML = q2.exp || '';
            box.classList.add('hidden'); rst.style.display='';
            paintAnswerOrigin(q2);
        };
        rst.onclick = ()=>{
            if(!GE.remove(q.id)) return;
            const q3 = currentQuestion.cell.question;
            currentQuestion.q = q3;
            document.getElementById('modal-answer').innerText = q3.a;
            document.getElementById('modal-explanation').innerHTML = q3.exp || '';
            rst.style.display='none'; box.classList.add('hidden');
            paintAnswerOrigin(q3);
        };
    }

    /* ============================================================
       📖 خليّةُ القراءة: متنٌ يُقرأُ جهرًا والحكمُ للمعلّم
       ============================================================
       «المعلّمُ يجعل قائدَ الفريقِ يقرأ، فإذا أخطأَ خسِرَ السؤالَ وإذا
       أتقنَ كسبَه». ⚖️ **ولا آلةَ تحكم**: لا خياراتٍ ولا جوابَ يُخبَّأ —
       فيُكشَفُ المقطعُ في الحال، وتظهر أزرارُ المنحِ نفسُها: منحُ الفرقةِ
       كسبٌ، و«إغلاق» خسارة.
       ⛔ **ولا تحريرَ لمتنِ القراءة** ولو كان المديرَ: متنُه متنُ كتابِ
       الطالبِ مقروءًا من صورةِ صفحتِه (§٣ الثابت ٢) — يُصحَّح في مصدرِه
       لا في اللوحة. */
    function setupQiraa(q){
        const on = q.kind === 'qiraa';
        document.body.classList.toggle('qiraa-on', on);
        const note = document.getElementById('qiraa-note');
        const sa0 = document.getElementById('solo-assess');
        if(sa0 && !on){ const b1 = sa0.querySelector('button'); if(b1) b1.textContent = '✅ أعرفها'; }
        const heading = document.getElementById('answer-heading');
        const expP = document.getElementById('explanation-panel');
        const oe   = document.getElementById('owner-edit');
        const org  = document.getElementById('answer-origin');
        const hint = document.getElementById('hint-container');
        const mq   = document.getElementById('modal-question');
        if(note) note.style.display = on ? '' : 'none';
        if(!on){
            /* تُردُّ ما أخفاه الوضعُ السابقُ ممّا لا تتولّاه الصفحةُ الأسلوبيّة */
            if(mq) mq.classList.remove('qr-verse');
            if(expP) expP.style.display = '';
            return;
        }
        /* ⚑ الشعرُ يُعرَض على أبياتِه: صدرٌ فعجزٌ في سطر */
        if(mq) mq.classList.toggle('qr-verse', q.nusKind === 'shi3r');
        /* ⚖️ **والإخفاءُ في الصفحةِ الأسلوبيّةِ لا في الشيفرة**: `revealAnswer`
           تُعيد إظهارَ سطرِ «الإجابة» بعدَها، فيسبق الأسلوبُ الشيفرةَ. */
        void heading; void oe; void org; void hint;
        /* والوضعُ الفرديُّ: «أعرفها» لا تليق بمقطعٍ يُقرأ */
        const sa = document.getElementById('solo-assess');
        if(sa){ const b0 = sa.querySelector('button'); if(b0) b0.textContent = '✅ أتقنَ القراءة'; }
        document.getElementById('modal-category').innerHTML =
            `<span class="tv-text-2xl font-black" style="color:var(--royal)">${escHtml(q.nusTitle || 'قراءة')}</span>`
            + `<span class="tv-text-md text-slate-600 block mt-[.3vh]">${escHtml(q.nusQail || '')} · ${AR(currentQuestionPoints)} نقطة</span>`;
        revealAnswer();
    }

    function setupOptions(q){
        const box = document.getElementById('mc-options');
        mcAnswered = false; mcOptions = []; mcCorrectIdx = -1; mcPickedRight = null;
        box.classList.remove('mc-options-compact');
        box.classList.remove('harakat');
        // نمط الاستذكار (اختيار اللاعب): يُعرض السؤال بلا خيارات فيسترجع
        // الطالبُ جوابه من ذاكرته ثم يكشفه ويقيس نفسه — استرجاعٌ لا تعرُّف.
        if(!q.opts || !q.opts.length || window.FrsanPrefs.isRecall()){
            box.classList.add('hidden'); box.innerHTML = ''; return;
        }
        const arr = shuffleInPlace([q.a].concat(q.opts));
        mcOptions = arr;
        mcCorrectIdx = arr.indexOf(q.a);
        // سؤالٌ لا يفرّق بين خياراته إلا الشكل: نكبّر الخطّ وننبّه القارئ.
        // (تلوين الخيارات لاحقًا يجري بالمعرّف mc-opt-i لا بترتيب الأبناء،
        //  فإقحام سطر التنبيه في الصندوق لا يزحزح شيئًا.)
        const byShakl = window.FrsanHarakat
            && window.FrsanHarakat.mark(box, arr);
        box.innerHTML = (byShakl ? '<div class="harakat-note">☝ الفرق في الحركات — تأنَّ في القراءة</div>' : '')
            + arr.map((opt,i) =>
            `<button type="button" id="mc-opt-${i}" class="mc-btn" onclick="pickOption(${i})">`
            + `<span class="mc-letter">${MC_LETTERS[i]}</span>`
            + `<span class="mc-text">${opt}</span></button>`).join('');
        box.classList.remove('hidden');
    }

    // يقفل الخيارات: الصحيح ذهبي، والمختار الخاطئ أحمر، والبقيةُ تُحذَف —
    // فلا يبقى غيرُ ما يفيد اللاعبَ، ويتّسع المكانُ لشرح الجواب بلا تمرير.
    function lockOptions(pickedIdx){
        for(let k=0;k<mcOptions.length;k++){
            const b = document.getElementById('mc-opt-'+k); if(!b) continue;
            b.classList.add('mc-locked');
            if(k===mcCorrectIdx) b.classList.add('mc-correct');
            else if(k===pickedIdx) b.classList.add('mc-wrong');
            else b.classList.add('mc-hide');
        }
        document.getElementById('mc-options').classList.add('mc-options-compact');
    }

    function pickOption(i){
        if(mcAnswered) return;
        const pickedBtn = document.getElementById('mc-opt-'+i);
        if(pickedBtn && pickedBtn.classList.contains('mc-locked')) return; // خيار استُبعد في دور سابق
        // سؤال الحسم: لا أدوار — يُظهر الصواب فقط والمعلم يمنح الفرقة المجيبة
        if(inTiebreaker){
            mcAnswered = true; lockOptions(i);
            if(i===mcCorrectIdx){ AudioEngine.success(); showFloatingEmoji(EMO.right); }
            else { AudioEngine.timeout(); showFloatingEmoji(EMO.wrong); }
            revealAnswer();
            return;
        }
        if(i === mcCorrectIdx){
            mcAnswered = true;
            clearInterval(timerInterval);
            lockOptions(i);
            mcPickedRight = true;
            AudioEngine.success(); showFloatingEmoji(EMO.right); flashScreen('bg-emerald-500');
            // إشارة للمعلم: الفرقة صاحبة الدور الحالي هي التي أصابت — توهّج زرّها
            if(MODE==='group'){
                const t = questionTurnOrder[currentQuestionTurnIndex];
                const ab = document.getElementById('award-'+t);
                if(ab) ab.classList.add('golden-glow');
            }
            // الفردي: نقاطٌ كاملة في الوقت، ونصفها بعد انتهاء الوقت.
            if(MODE==='solo'){
                const pts = soloTimedOut ? Math.round(currentQuestionPoints/2) : currentQuestionPoints;
                solo.score += pts;
                updateSoloCounters();
                showFloatingEmoji(soloTimedOut ? ('+'+AR(pts)+' ⏱') : ('+'+AR(pts)));
            }
            revealAnswer();
            return;
        }
        // اختيار خاطئ في الوضع الجماعي وما زالت فرق لم تأخذ فرصتها:
        // يُستبعد الخيار فقط ويُمرَّر الدور — السؤال يبقى حيًّا للفرقة التالية.
        // (م٤: الخطأ الصريح يُفقد فرقتَه قلبًا — وانتهاءُ الوقت لا يُفقده،
        //  فقد يكون من تمهّل المعلم لا من جهل الفرقة.)
        if(MODE==='group' && currentQuestionTurnIndex < TEAM_COUNT-1){
            loseTeamHeart(questionTurnOrder[currentQuestionTurnIndex]);
            qWrongPicks++;
            if(pickedBtn) pickedBtn.classList.add('mc-locked','mc-wrong','mc-dim');
            showFloatingEmoji(EMO.wrong);
            skipTurn();
            return;
        }
        if(MODE==='group') loseTeamHeart(questionTurnOrder[currentQuestionTurnIndex]);
        qWrongPicks++;
        mcAnswered = true;
        clearInterval(timerInterval);
        lockOptions(i);
        mcPickedRight = false;
        AudioEngine.timeout(); showFloatingEmoji(EMO.wrong);
        revealAnswer();
    }

    function revealAnswer(){
        clearInterval(timerInterval); AudioEngine.click();
        // العدّ يتوقّف فعلًا، لكن الرقم كان يبقى مجمَّدًا في حلقته الذهبية بعد
        // ظهور الجواب والشرح — فيظنّ المعلّم الوقتَ ما زال يجري. يُخفى الآن.
        const tc = document.getElementById('timer-container');
        if(tc) tc.style.display = 'none';
        // إن كان السؤال اختيارًا من متعدد ولم يُجَب بعد (كشف يدوي أو انتهاء وقت):
        // أظهِر الخيار الصحيح مضاءً دون احتساب اختيار خاطئ.
        if(mcOptions.length && !mcAnswered){ mcAnswered = true; lockOptions(-1); }
        document.getElementById('answer-section').classList.remove('hidden');
        if(MODE==='group'){
            document.getElementById('btn-show-answer').classList.add('hidden');
            document.getElementById('btn-skip-turn').classList.add('hidden');
        } else {
            document.getElementById('solo-reveal-btn').style.display='none';
            document.getElementById('solo-assess').style.display='flex';
        }
        // سطر «الإجابة» يُكتفى به فقط حين لا خيارات (كشف فقط)؛ مع الخيارات
        // الجواب مُعلَّم بالذهبي فيُخفى تفاديًا للتكرار وتوفيرًا للمساحة للشرح.
        var ah = document.getElementById('answer-heading');
        if(ah) ah.style.display = mcOptions.length ? 'none' : '';
        fitExplanationText();
    }

    // يبقي خط الشرح كبيرًا واضحًا للقراءة من التلفاز؛ لا يصغّر إلا عند الضرورة
    // القصوى، وبأرضيّةٍ لا ينزل تحتها (خطٌّ مقروء دومًا) — فإن ندَر شرحٌ طويل
    // جدًّا تمرّر البطاقة بدل أن يصير الخط مجهريًّا كما كان.
    function fitExplanationText(){
        const FLOOR = 20; // بكسل — أدنى حجم يبقى مقروءًا من مسافة التلفاز
        const panels = [
            ['explanation-panel','modal-explanation'],
            ['effect-panel','modal-effect']
        ];
        panels.forEach(([panelId, textId])=>{
            const panel = document.getElementById(panelId);
            const textEl = document.getElementById(textId);
            if(!panel || !textEl || panel.style.display === 'none') return;
            textEl.style.fontSize = '';
            requestAnimationFrame(()=>requestAnimationFrame(()=>{
                let fontSize = parseFloat(getComputedStyle(textEl).fontSize);
                let guard = 0;
                while(panel.scrollHeight > panel.clientHeight + 1 && fontSize > FLOOR && guard < 40){
                    fontSize -= 1;
                    textEl.style.fontSize = fontSize + 'px';
                    guard++;
                }
            }));
        });
    }

    // ================= الوضع الجماعي: منح النقاط =================
    function awardPoints(team){
        if(inTiebreaker){ awardTiebreaker(team); return; }
        if(!currentQuestion) return;
        AudioEngine.success();
        const col=(team===1)?'bg-rose-500':(team===2)?'bg-cyan-500':(team===3)?'bg-emerald-500':'bg-amber-500';
        flashScreen(col); showFloatingEmoji(EMO.right);
        try{ confetti({ particleCount:120, spread:80, origin:{y:0.6} }); }catch(e){}
        // سلسلة اللهب: تتصاعد للفرقة المصيبة، وتنطفئ لبقية الفرق
        const prevStreaks = Object.assign({}, teamStreak);
        teamStreak[team] = (teamStreak[team]||0) + 1;
        for(let i=1;i<=4;i++){ if(i!==team) teamStreak[i]=0; }
        const mult = flameMult(teamStreak[team]);
        const pts = currentQuestionPoints * mult;
        if(mult>1){ showFloatingEmoji(EMO.streak); AudioEngine.fanfare(); }
        scores[team]+=pts;
        document.getElementById('score-'+team).innerText=AR(scores[team]);
        updateStreakUI();
        recordQuestion(true);
        finishQuestion(true, true, { team, points: pts, prevStreaks });
    }
    function closeNoPoints(){
        if(inTiebreaker){ // المعلم أغلق سؤال الحسم بلا إجابة → إعلان النتيجة كما هي
            inTiebreaker=false; document.body.classList.remove('modal-open');
            for(let i=1;i<=4;i++){ const ab=document.getElementById('award-'+i); if(ab) ab.style.display = i<=TEAM_COUNT?'':'none'; }
            const modal=document.getElementById('question-modal'); modal.classList.add('opacity-0'); setTimeout(()=>modal.classList.add('hidden'),300);
            currentQuestion=null; setTimeout(()=>endGame(true), 350); return;
        }
        AudioEngine.undo(); recordQuestion(false);
        const mb = document.querySelector('#question-modal > div');
        if(mb){ mb.classList.add('modal-shadow-pulse'); setTimeout(()=>mb.classList.remove('modal-shadow-pulse'), 500); }
        finishQuestion(true, false, null);
    }
    // تراجع كامل عن آخر سؤال: يعيد النقاط والسلسلة والخانة والعدّادات والسجل والدور (٣)
    function undoLast(){
        if(!lastAction) return; AudioEngine.undo();
        const la = lastAction;
        if(la.award){
            scores[la.award.team]-=la.award.points; document.getElementById('score-'+la.award.team).innerText=AR(scores[la.award.team]);
            if(la.award.prevStreaks){ teamStreak=Object.assign({},la.award.prevStreaks); updateStreakUI(); }
        }
        if(la.soloKind){ if(la.soloKind==='known') solo.known=Math.max(0,solo.known-1); else solo.review=Math.max(0,solo.review-1); }
        // م٤: ردُّ قلوب السؤال المُتراجَع عنه
        if(la.hearts && la.hearts.length){ la.hearts.forEach(t=>{ teamHearts[t]=Math.min(HEARTS_START,teamHearts[t]+1); }); updateHeartsUI(); }
        if(la.soloHeart){ soloHearts=Math.min(HEARTS_START,soloHearts+1); heartsOut=false; updateHeartsUI(); }
        if(la.btnId){ const b=document.getElementById(la.btnId); if(b){ b.classList.remove('disabled','cell-lit','cell-shadowed','cell-wrong','fortress-sweep'); b.innerHTML=`<span class="relative z-10 drop-shadow-md fortress-points">${displayPoints(la.cellDiff)}</span>`; } }
        const st=columnStats[la.ci]; if(st){ st.total=Math.max(0,st.total-1); if(la.ok) st.correct=Math.max(0,st.correct-1); }
        answeredCount=Math.max(0,answeredCount-1);
        if(qHistory.length) qHistory.pop();
        currentTurn = la.prevTurn || currentTurn;
        if(MODE==='group') updateTurnUI();
        updateSoloCounters();
        lastAction=null;
        document.getElementById('global-undo-btn').classList.add('hidden');
    }

    // ================= الوضع الفردي =================
    function soloMark(kind){
        let heartLost = false;
        if(kind==='known'){ solo.known++; AudioEngine.success(); showFloatingEmoji(EMO.right); }
        else {
            solo.review++; AudioEngine.undo(); showFloatingEmoji(EMO.wrong);
            // م٤: «أراجعها» تُطفئ قلبًا — كما كان الخطأ يفعل في المنارة.
            if(soloHearts > 0){ soloHearts--; heartLost = true; updateHeartsUI(); }
            const mb = document.querySelector('#question-modal > div');
            if(mb){ mb.classList.add('modal-shadow-pulse'); setTimeout(()=>mb.classList.remove('modal-shadow-pulse'), 500); }
        }
        recordQuestion(kind==='known');
        finishQuestion(true, kind==='known', { soloKind: kind, soloHeart: heartLost });
        // نفادُ القلوب يختم الجولةَ مبكرًا (قانون المنارة على اللوح) — إلا أن
        // تكون هذه آخرَ خانةٍ أصلًا فالختامُ جارٍ من finishQuestion نفسِها.
        if(kind!=='known' && soloHearts===0 && answeredCount < totalCells && !heartsOut){
            heartsOut = true;
            setTimeout(()=>endGame(true), 800);
        }
    }
    function updateSoloCounters(){
        if(MODE!=='solo') return;
        document.getElementById('solo-score').innerText=AR(solo.score);
        document.getElementById('solo-known').innerText=AR(solo.known);
        document.getElementById('solo-review').innerText=AR(solo.review);
        document.getElementById('solo-left').innerText=AR(Math.max(0,totalCells-answeredCount));
    }

    // ================= إنهاء السؤال =================
    // ok: هل استُعيد ضوء هذه الغرفة (إجابة صحيحة/أعرفها) أم بقي عليها ظلّ هادئ؟
    function finishQuestion(advanceTurn, ok, award){
        clearInterval(timerInterval);
        document.body.classList.remove('modal-open');
        answeredCount++;
        const finishedBtnId = currentBtnId;
        const cellDiff = currentQuestion ? currentQuestion.cell.difficulty : 0;
        let ci = null;
        if(finishedBtnId){
            const cellBtn = document.getElementById(finishedBtnId);
            if(cellBtn){
                cellBtn.classList.add(ok ? 'cell-lit' : 'cell-wrong');
                cellBtn.innerHTML = `<span class="fortress-points">${ok ? EMO.right : EMO.wrong}</span>`;
            }
            ci = finishedBtnId.split('-')[1];
            const st = columnStats[ci] || (columnStats[ci] = { correct:0, total:0 });
            st.total++; if(ok) st.correct++;
        }
        // لقطة للتراجع الكامل عن آخر سؤال (٣) — ومعها قلوبُ السؤال المفقودة (م٤)
        lastAction = { btnId: finishedBtnId, ci, cellDiff, ok, prevTurn: currentTurn,
            award: (award && award.team) ? award : null, soloKind: (award && award.soloKind) || null,
            hearts: qHeartLosses.slice(), soloHeart: (award && award.soloHeart) || false };
        qHeartLosses = [];
        document.getElementById('global-undo-btn').classList.remove('hidden');
        const modalBox = document.querySelector('#question-modal > div');
        if(modalBox) modalBox.classList.remove('golden-glow');
        for(let i=1;i<=4;i++){ const ab=document.getElementById('award-'+i); if(ab) ab.classList.remove('golden-glow'); }
        const modal=document.getElementById('question-modal'); modal.classList.add('opacity-0');
        setTimeout(()=>modal.classList.add('hidden'),300);
        if(MODE==='group' && advanceTurn){ currentTurn=getNextTeam(currentTurn); updateTurnUI(); }
        currentQuestion=null; currentBtnId=null;
        updateSoloCounters();
        if(finishedBtnId) checkFortressComplete(finishedBtnId);
        if(answeredCount>=totalCells){ setTimeout(endGame,500); }
    }

    // ميدان «يكتمل» فقط إن اكتملت كل خلاياه *و* بلغت دقّته نفس عتبة الالتقاط
    // الحقيقية على الخريطة (FrsanWorld.THRESHOLD، ٦٠٪) — لا احتفال كاذب يناقض
    // حالة العالم الفعلية (٨A). احتفال ذهبي مرّة واحدة فقط لكل عمود.
    function checkFortressComplete(btnId){
        const ci = btnId.split('-')[1];
        const colCells = [...document.querySelectorAll('.fortress-cell')].filter(c=>c.id.startsWith(`cell-${ci}-`));
        if(!colCells.length || !colCells.every(c=>c.classList.contains('disabled'))) return;
        const headers = document.querySelectorAll('.category-header');
        const head = headers[+ci];
        if(!head || head.classList.contains('fortress-restored')) return;
        const st = columnStats[ci];
        const threshold = (window.FrsanWorld && window.FrsanWorld.THRESHOLD) || 0.6;
        if(!st || !st.total || (st.correct/st.total) < threshold) return; // ظلّ لا يزال قائمًا — لا احتفال
        head.classList.add('fortress-restored');
        AudioEngine.success();
        colCells.forEach(c=>c.classList.add('fortress-sweep'));
        setTimeout(()=>colCells.forEach(c=>c.classList.remove('fortress-sweep')), 1200);
    }

    // ================= حفظ سجل الجولة (للوحة المعلم) =================
    function saveGameRecord(){
        if(gameSaved) return; gameSaved = true;
        try{
            const rec = {
                date: new Date().toISOString(),
                title: (SELECTION && SELECTION.title) || 'تحدٍّ مركّب',
                mode: MODE,
                teams: MODE==='group' ? Array.from({length:TEAM_COUNT},(_,i)=>({ name: document.getElementById('team'+(i+1)+'-display').innerText, score: scores[i+1], hearts: teamHearts[i+1] })) : null,
                solo: MODE==='solo' ? { known: solo.known, review: solo.review, score: solo.score, hearts: soloHearts, heartsOut: heartsOut } : null,
                missed: qHistory.filter(h=>!h.ok).map(h=>({ col:h.col, q:h.q, a:h.a, why:h.why||null })),
                answered: qHistory.length,
                total: totalCells,
            };
            const hist = JSON.parse(localStorage.getItem('frsan-games')||'[]')||[];
            hist.unshift(rec);
            localStorage.setItem('frsan-games', JSON.stringify(hist.slice(0,100)));
            // م٧: نقاط الهمّة التراكمية (ألقاب لا تتوقف) — نقطة لكل جواب صحيح
            if(window.FrsanHonors) window.FrsanHonors.onRound(rec);
            /* «صفّي» (٢٠٢٦-٠٩): من جاء من المدرسة وانضمَّ إلى صفّه بلغت
               جولتُه معلّمَه. وطبقةٌ زائدةٌ لا شرط — بلا وركرٍ ولا انضمامٍ
               لا يقع شيء، والإخفاقُ صامتٌ لا يُفسد على الطالب جولته. */
            try{
                if(fromMadrasa() && window.FrsanClassroom){
                    const gm = (window.FRSAN && window.FRSAN.topicById && SELECTION && SELECTION.topics)
                        ? (window.FRSAN.topicById(SELECTION.topics[0]) || {}).name : '';
                    window.FrsanClassroom.sendRound(rec, gm || '');
                }
            }catch(e){}
        }catch(e){}
    }

    // ================= احتلال الخريطة (حملة عالمية جماعية) =================
    // ميدان «يُفتح» إن أُنهيت كل خلاياه المتاحة في هذه اللوحة بنسبة صحة ≥ 60%.
    function applyConquest(){
        if(!BOARD || !window.FrsanWorld) return [];
        const totalByTopic = {};
        BOARD.columns.forEach(col=>{
            const n = col.cells.filter(c=>c.question).length;
            totalByTopic[col.topicId] = (totalByTopic[col.topicId]||0) + n;
        });
        return window.FrsanWorld.applyBoardResult(qHistory, totalByTopic);
    }
    function conquestBanner(newIds){
        if(!newIds.length) return '';
        const names = newIds.map(id=>{ const t=window.FRSAN.topicById(id); return t?t.name:id; });
        return `<div class="bg-gradient-to-l from-emerald-900/70 to-teal-900/70 border-2 border-emerald-400 rounded-[1.5vh] p-[2vh] my-[2vh]">
            <div class="tv-text-lg font-black text-emerald-300">🏳️ فتحتم ميادين جديدة:</div>
            <div class="tv-text-md text-white font-bold mt-[.5vh]">${names.map(n=>'⚔️ '+n).join('<br>')}</div>
        </div>`;
    }

    // ================= سؤال الحسم (تعادل الفرق الأولى) (٤) =================
    function pickTieQuestion(){
        const pool=[];
        (BOARD && BOARD.columns || []).forEach(col=>col.cells.forEach(c=>{ if(c.question) pool.push({ col, q:c.question }); }));
        const withOpts=pool.filter(p=>p.q.opts && p.q.opts.length);
        const arr=withOpts.length?withOpts:pool;
        return arr.length ? arr[Math.floor(Math.random()*arr.length)] : null;
    }
    // عدّاد استعداد كبير وسط الشاشة (بطلب المالك) قبل ظهور سؤال الحسم — للحماسة.
    function showReadyCountdown(seconds, done){
        let n = seconds;
        const ov = document.createElement('div');
        ov.id = 'ready-countdown';
        ov.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;background:rgba(2,6,23,.9);backdrop-filter:blur(4px)';
        ov.innerHTML = '<div style="color:var(--gold-bright);font-weight:900;font-size:clamp(1.2rem,4vw,2.4rem);text-shadow:0 0 2vh rgba(252,211,77,.6)">⚔️ استعدّوا لسؤال الحسم!</div><div id="ready-num" style="color:#fff;font-weight:900;font-size:clamp(6rem,26vw,16rem);line-height:1;text-shadow:0 0 4vh rgba(99,102,241,.85)"></div>';
        document.body.appendChild(ov);
        const numEl = ov.querySelector('#ready-num');
        (function tick(){
            if(n<=0){ ov.remove(); if(done) done(); return; }
            numEl.textContent = AR(n);
            numEl.style.animation='none'; void numEl.offsetWidth; numEl.style.animation='readyPop .9s ease-out';
            AudioEngine.tick(700 + (5-n)*120);
            n--; setTimeout(tick, 1000);
        })();
    }

    function startTiebreaker(tied){
        const pick=pickTieQuestion(); if(!pick){ endGame(true); return; }
        inTiebreaker=true; tiebreakTeams=tied;
        currentQuestion={ col: Object.assign({}, pick.col, { name:'⚔️ سؤال الحسم' }), cell:{ difficulty:pick.q.difficulty, question:pick.q }, q:pick.q };
        currentQuestionPoints=displayPoints(pick.q.difficulty); currentBasePoints=currentQuestionPoints; currentBtnId=null; isHintUsed=false;
        document.body.classList.add('modal-open');
        const names=tied.map(t=>escHtml(document.getElementById('team'+t+'-display').innerText)).join(' و ');
        document.getElementById('modal-category').innerHTML=`⚔️ <span class="text-amber-700">سؤال الحسم — تعادل: ${names}</span>`;
        document.getElementById('modal-question').innerText=pick.q.q;
        document.getElementById('modal-answer').innerText=pick.q.a;
        setupOptions(pick.q);
        const fbMount=document.getElementById('question-feedback-mount'); if(fbMount) fbMount.innerHTML='';
        document.getElementById('modal-explanation').innerHTML=pick.q.exp||'';
        document.getElementById('effect-panel').style.display='none';
        document.getElementById('answer-section').classList.add('hidden');
        document.getElementById('hint-container').style.display='none';
        document.getElementById('group-controls').style.display='';
        document.getElementById('solo-controls').style.display='none';
        const st=document.getElementById('modal-turn-status'); st.style.display='';
        st.className="bg-amber-900/80 border-2 border-amber-500 text-amber-100 py-[.5vh] px-[2vh] rounded-full inline-block my-[1vh] tv-text-md font-bold animate-pulse";
        st.innerHTML='⚔️ أول فرقة تجيب صحيحًا تفوز!';
        document.getElementById('timer-container').style.display='none';
        document.getElementById('btn-show-answer').classList.remove('hidden');
        document.getElementById('btn-skip-turn').classList.add('hidden');
        for(let i=1;i<=4;i++){ const ab=document.getElementById('award-'+i); if(ab) ab.style.display = tied.indexOf(i)!==-1 ? '' : 'none'; }
        // عدّاد استعداد ٥ ثوانٍ ثم يظهر السؤال
        showReadyCountdown(5, function(){
            const modal=document.getElementById('question-modal'); modal.classList.remove('hidden'); setTimeout(()=>modal.classList.remove('opacity-0'),10);
        });
    }
    function awardTiebreaker(team){
        AudioEngine.success(); flashScreen('bg-amber-500'); showFloatingEmoji(EMO.crown);
        try{ confetti({ particleCount:160, spread:90, origin:{y:0.6} }); }catch(e){}
        scores[team]+=currentQuestionPoints; document.getElementById('score-'+team).innerText=AR(scores[team]);
        inTiebreaker=false; document.body.classList.remove('modal-open');
        for(let i=1;i<=4;i++){ const ab=document.getElementById('award-'+i); if(ab) ab.style.display = i<=TEAM_COUNT?'':'none'; }
        const modal=document.getElementById('question-modal'); modal.classList.add('opacity-0'); setTimeout(()=>modal.classList.add('hidden'),300);
        currentQuestion=null; setTimeout(()=>endGame(false), 400); // إعادة التقييم؛ زال التعادل غالبًا
    }

    // ================= راجع أخطاءك: لوحة جديدة من الأسئلة المُخطأة (٢) =================
    function hasReviewable(){ return qHistory.filter(h=>!h.ok && h.question).length>0; }
    function replayMissed(){
        const missed=qHistory.filter(h=>!h.ok && h.question);
        if(!missed.length) return;
        const byCol={};
        missed.forEach(m=>{ (byCol[m.col]=byCol[m.col]||{ ref:m.colRef, items:[] }).items.push(m); });
        const names=Object.keys(byCol);
        const maxLen=Math.max.apply(null, names.map(n=>byCol[n].items.length));
        const levels=Array.from({length:maxLen},(_,i)=>i);
        const columns=names.map(n=>{
            const g=byCol[n];
            const cells=levels.map(i=> g.items[i] ? { difficulty:g.items[i].difficulty, question:g.items[i].question } : { difficulty:0, question:null });
            return { topicId:g.ref.topicId, name:g.ref.name, land:g.ref.land, discipline:g.ref.land, color:g.ref.color, effect:g.ref.effect, cells };
        });
        BOARD={ columns, levels };
        // تصفير حالة الجولة لبدء دورة مراجعة
        scores={1:0,2:0,3:0,4:0}; teamStreak={1:0,2:0,3:0,4:0};
        [1,2,3,4].forEach(t=>{ const e=document.getElementById('score-'+t); if(e) e.innerText=AR(0); });
        currentTurn=1; answeredCount=0; qHistory=[]; columnStats={}; solo={known:0,review:0,score:0}; soloTimedOut=false;
        lastAction=null; gameSaved=false; reviewRound=true; goldenId=null;
        // م٤: قلوبٌ جديدة لجولة المراجعة
        soloHearts=HEARTS_START; heartsOut=false; heartBonusApplied=false; qHeartLosses=[];
        teamHearts={1:HEARTS_START,2:HEARTS_START,3:HEARTS_START,4:HEARTS_START}; updateHeartsUI();
        for(let i=1;i<=4;i++){ const sc=document.getElementById('score-'+i); if(sc) sc.innerText=0; }
        ['solo-known','solo-review'].forEach(id=>{ const e=document.getElementById(id); if(e) e.innerText=0; });
        document.getElementById('global-undo-btn').classList.add('hidden');
        const wm=document.getElementById('winner-modal'); wm.classList.add('opacity-0'); setTimeout(()=>wm.classList.add('hidden'),300);
        if(MODE==='group') updateTurnUI();
        AudioEngine.open(); buildBoard(); updateStreakUI();
    }

    // ================= إحصاءات الفارس: أضعف الميادين عبر كل الجولات المحفوظة (٥) =================
    function knightStatsHtml(){
        let games=[]; try{ games=JSON.parse(localStorage.getItem('frsan-games')||'[]')||[]; }catch(e){}
        const miss={}; games.forEach(g=>(g.missed||[]).forEach(m=>{ miss[m.col]=(miss[m.col]||0)+1; }));
        const weak=Object.entries(miss).sort((a,b)=>b[1]-a[1]).slice(0,5);
        if(!weak.length) return '';
        const max=weak[0][1];
        return `<details class="bg-slate-50 border border-slate-200 rounded-[1.5vh] p-[2vh] text-right my-[2vh]">
            <summary class="tv-text-lg font-black text-indigo-700 cursor-pointer">📊 إحصاءات الفارس — أضعف ميادينك</summary>
            <div style="margin-top:1vh">${weak.map(([c,n])=>`
                <div style="padding:.5vh 0">
                    <div class="flex justify-between tv-text-sm font-bold text-slate-700"><span>${c}</span><span class="text-red-600">${AR(n)} مراجعة</span></div>
                    <div style="height:.55vh;border-radius:999px;background:var(--warn);opacity:.6;width:${Math.max(10,Math.round(n/max*100))}%"></div>
                </div>`).join('')}</div>
        </details>`;
    }

    // ================= النتيجة =================
    function promptEndGame(){ AudioEngine.click(); const m=document.getElementById('confirm-end-modal'); m.classList.remove('hidden'); setTimeout(()=>m.classList.remove('opacity-0'),10); }
    function cancelEndGame(){ const m=document.getElementById('confirm-end-modal'); m.classList.add('opacity-0'); setTimeout(()=>m.classList.add('hidden'),300); }
    function confirmEndGame(){ cancelEndGame(); endGame(); }

    function endGame(force){
        // م٤: ثوابُ القلوب الباقية (+١٠٠ لكل قلب) — عند **تمام اللوحة** فقط، لئلا
        // يُكافأ الانسحابُ المبكر. يُطبَّق قبل كشف التعادل فيدخل الثوابُ في الحسم.
        if(!heartBonusApplied && answeredCount >= totalCells){
            heartBonusApplied = true;
            if(MODE==='group'){
                for(let t=1;t<=TEAM_COUNT;t++){
                    const b = teamHearts[t]*HEART_BONUS;
                    if(b){ scores[t]+=b; const se=document.getElementById('score-'+t); if(se) se.innerText=AR(scores[t]); }
                }
            } else {
                solo.score += soloHearts*HEART_BONUS;
            }
        }
        // سؤال الحسم: إن تعادلت الفرق الأولى بنقاط موجبة ولدينا سؤال، نفصل قبل الإعلان (٤)
        if(MODE==='group' && !force){
            const teamsT=Array.from({length:TEAM_COUNT},(_,i)=>i+1);
            const maxT=Math.max.apply(null, teamsT.map(t=>scores[t]));
            const tied=teamsT.filter(t=>scores[t]===maxT);
            if(maxT>0 && tied.length>1 && pickTieQuestion()){ startTiebreaker(tied); return; }
        }
        AudioEngine.fanfare();
        try{ confetti({ particleCount:200, spread:120, origin:{y:0.5} }); }catch(e){}
        saveGameRecord();
        const body=document.getElementById('winner-body');
        // عنوان ولمسة «منسيّ → مُستعاد» صادقان معًا: يسمّيان فقط الميادين التي بلغت
        // فعليًّا عتبة الاستعادة الحقيقية (نفس ٦٠٪ على الخريطة)، لا اسم القاعة
        // كاملة، ولا ادّعاء استعادة ما لم يُستعَد فعلًا (٨A).
        const threshold = (window.FrsanWorld && window.FrsanWorld.THRESHOLD) || 0.6;
        const restoredFortresses = [], attemptedFortresses = [];
        (BOARD && BOARD.columns || []).forEach((col, ci)=>{
            attemptedFortresses.push(col.name);
            const st = columnStats[ci];
            if(st && st.total && (st.correct/st.total) >= threshold) restoredFortresses.push(col.name);
        });
        let titleText, motifHtml;
        if(restoredFortresses.length===1){ titleText = `اكتمل ميدان: ${restoredFortresses[0]}!`; motifHtml = `🕯️ منسيّ <span style="color:var(--gold-deep)">— — —</span> 🏰✨ مُستعاد`; }
        else if(restoredFortresses.length>1){ titleText = `اكتملت ميادين: ${restoredFortresses.join('، ')}!`; motifHtml = `🕯️ منسيّ <span style="color:var(--gold-deep)">— — —</span> 🏰✨ مُستعاد`; }
        else if(attemptedFortresses.length){ titleText = `الظلّ لا يزال في ${attemptedFortresses.length>1?'هذه الميادين':'هذا الميدان'} — أعيدوا الكرّة!`; motifHtml = `🕯️ منسيّ <span style="color:var(--ink-faint)">— — —</span> 🕯️ لا يزال منسيًّا`; }
        else { titleText = (SELECTION && SELECTION.title) ? `اكتمل ${SELECTION.title}!` : 'اكتمل التحدي!'; motifHtml = `🕯️ منسيّ <span style="color:var(--gold-deep)">— — —</span> 🏰✨ مُستعاد`; }
        document.getElementById('winner-title').textContent = titleText;
        body.innerHTML = `<div class="tv-text-md font-bold" style="color:var(--ink-faint)">${motifHtml}</div>`;
        if(MODE==='group'){
            const teams=Array.from({length:TEAM_COUNT},(_,i)=>i+1);
            const n=[null,document.getElementById('team1-display').innerText,document.getElementById('team2-display').innerText,document.getElementById('team3-display').innerText,document.getElementById('team4-display').innerText];
            const max=Math.max(...teams.map(t=>scores[t]));
            const winners=teams.filter(t=>scores[t]===max).map(t=>n[t]);
            const cols={1:'rose',2:'cyan',3:'emerald',4:'amber'};
            let cards='<div class="flex flex-row justify-center gap-[2vh] w-full my-[2vh]">';
            teams.forEach(t=>{ cards+=`<div class="flex-1 bg-${cols[t]}-900/60 p-[1.5vh] rounded-[2vh] border-2 border-${cols[t]}-500"><h3 class="tv-text-md font-bold text-${cols[t]}-300 truncate">${escHtml(n[t])}</h3><div class="tv-text-3xl font-black text-${cols[t]}-400">${scores[t]}</div><div class="tv-text-md">${heartsStr(teamHearts[t])}</div></div>`; });
            cards+='</div>';
            const heartsNote = heartBonusApplied ? `<div class="tv-text-md font-bold" style="color:var(--gold-deep)">❤️ ثوابُ القلوب الباقية: +${AR(HEART_BONUS)} نقطة لكل قلبٍ — دخل في الحساب</div>` : '';
            body.innerHTML += `<h2 class="tv-text-2xl font-black text-slate-900 m-0">الفرسان الفائزون:</h2><div class="text-amber-700 text-[5vh] font-black leading-none mt-[1vh]">${winners.map(escHtml).join(' و ')}</div>${cards}${heartsNote}`;
        } else {
            const total=solo.known+solo.review;
            const pct = total? Math.round(solo.known/total*100) : 0;
            const soloHeartsLine = heartsOut
                ? `<div class="tv-text-md font-bold" style="color:var(--warn)">🖤 انطفأت قلوبُك قبل تمام اللوحة — راجع أخطاءك وعُد أقوى</div>`
                : (heartBonusApplied && soloHearts
                    ? `<div class="tv-text-md font-bold" style="color:var(--gold-deep)">${heartsStr(soloHearts)} ثوابُ قلوبك الباقية: +${AR(soloHearts*HEART_BONUS)} نقطة — دخل في الحساب</div>`
                    : '');
            body.innerHTML += `<h2 class="tv-text-2xl font-black text-slate-900 m-0">${heartsOut ? 'سقط الفارس واقفًا!' : 'أحسنت أيها الفارس!'}</h2>
                <div class="text-amber-700 text-[6vh] font-black leading-none my-[1vh]">✨ ${AR(solo.score)} نقطة</div>
                <div class="flex flex-row justify-center gap-[2vh] w-full my-[2vh]">
                  <div class="flex-1 bg-emerald-900/60 p-[1.5vh] rounded-[2vh] border-2 border-emerald-500"><h3 class="tv-text-md font-bold text-emerald-300">أعرفها ✅</h3><div class="tv-text-3xl font-black text-emerald-400">${AR(solo.known)}</div></div>
                  <div class="flex-1 bg-amber-900/60 p-[1.5vh] rounded-[2vh] border-2 border-amber-500"><h3 class="tv-text-md font-bold text-amber-300">أراجعها ↻</h3><div class="tv-text-3xl font-black text-amber-400">${AR(solo.review)}</div></div>
                </div>
                <div class="text-amber-700 text-[4vh] font-black">إتقانك: ${pct}%</div>${soloHeartsLine}`;
        }
        // «حالة العالم» (الاحتلال) أُزيلت من العرض بطلب المالك؛ يبقى التراكم
        // مسجَّلًا في الخلفية (applyConquest) لكن بلا لافتةٍ مرئية. وتظهر بدلها
        // نصائح التقويم.
        applyConquest();
        body.innerHTML += tipsHtml() + buildReport();
        // زر إعادة مراجعة الأخطاء (٢) + مراجعة الملخّصات (٩-٧) + إحصاءات الفارس (٥)
        if(hasReviewable()){
            body.innerHTML += `<button onclick="replayMissed()" class="mt-[1vh] bg-amber-600 hover:bg-amber-500 text-white font-black py-[1vh] px-[3vh] rounded-[1.5vh] tv-text-md border border-amber-400">🔁 راجع أخطاءك الآن</button>`;
        }
        // الملخّصاتُ في القلعة — ولا `teacher.html` في هذا المستودَع بعد الفصل (مراجعة ٢٠٢٦-١٠-١٤)
        const sumHref = 'alsad-qal3a.html';
        body.innerHTML += `<button onclick="window.open('${sumHref}','_blank')" class="mt-[1vh] mr-[1vh] bg-indigo-600 hover:bg-indigo-500 text-white font-black py-[1vh] px-[3vh] rounded-[1.5vh] tv-text-md border border-indigo-400">📖 مراجعة الملخّصات</button>`;
        body.innerHTML += knightStatsHtml();
        // المرحلة ١٤ (التنظيف الكبير): أُزيل مسار الحملة/الزعيم القديم
        // (SELECTION.campaign/boss) مع تقاعد الخريطة القديمة نهائيًّا —
        // لم يعُد أي مسار حيّ يضبط هذه الحقول. زرّ العودة الافتراضي في
        // الـHTML يقود للأكاديمية، مع انتقال ناعم لمعارك الأكاديمية:
        if(SELECTION && SELECTION.source === 'academy'){
            const btn = document.getElementById('btn-back-primary');
            btn.onclick = ()=>{ worldTransitionLeave('alsad-qal3a.html#tool/duel', 380); };
        }
        // ولاعبُ المدرسة ضُبطت أبوابُه عند البدء (applySourceSkin) فلا يُعاد ضبطُها.
        const m=document.getElementById('winner-modal'); m.classList.remove('hidden'); setTimeout(()=>m.classList.remove('opacity-0'),10);
    }

    // اختصارات لوحة المفاتيح: ١-٤ (أو 1-4) لاختيار أ/ب/ج/د، وEsc لإغلاق السؤال
    document.addEventListener('keydown', function(e){
        const qOpen = currentQuestion && !document.getElementById('question-modal').classList.contains('hidden');
        if(!qOpen) return;
        if(e.key === 'Escape'){ cancelQuestion(); return; }
        const map = {'1':0,'2':1,'3':2,'4':3,'١':0,'٢':1,'٣':2,'٤':3};
        if(map[e.key] != null && mcOptions.length && !mcAnswered) pickOption(map[e.key]);
    });

    window.addEventListener('DOMContentLoaded', init);
