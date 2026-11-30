#!/usr/bin/env node
/* ============================================================
   📐 **فاحصُ العروضِ على المقاساتِ الأربعة** (شكوى المالك ٢٠٢٦-١٠-١١: «لماذا لم تتأكّدْ من إتقانِ كلِّ شيءٍ قبل أن تعتمد؟»)
   ============================================================
   `node tools/audit-decks.js <الصف> <نمطُ الموضوع> <مجلدُ الخرج>` — مثلًا: `node tools/audit-decks.js 12 "لا تعذليه" /tmp/aud`

   يلتقط كلَّ عروضِ الموضوعِ كما يبنيها المعلّم، ثمّ يمشي على كلِّ شريحةٍ قبل الكشفِ وبعده في
   ١٩٢٠×١٠٨٠ (التلفاز) · ١٣٦٦×٧٦٨ · ٩٢٠×١٠٠٠ (اللوحيّ) · ٣٩٠×٨٤٤ (الهاتف)، ويذكر:
   ⛔ عرضًا بلا برديّ · شطرَ بيتٍ منكسرًا على سطرين · نصًّا يخرج عن الشريحة · شريحةً تُمرَّر (تُقسَم في البيانات).
   📱 **والتمريرُ مقبولٌ على الهاتفِ وحدَه** (قرارُ المالك ٢٠٢٦-١٠-١٢: ليس جهازَ العرض) — فلا يُعَدّ فيه خللًا، والخروجُ والانكسارُ يُعَدّان.
   وصورُ كلِّ خللٍ في `<الخرج>/bad`، والتقريرُ في `<الخرج>/report.txt`. ويخرج بـ١ إن وُجد خلل.
   ⚖️ **وهو شرطُ النشرِ لكلِّ درسٍ نموذجيّ** (مهارةُ `dars-namudhaji`): لا يُقال «تمّ» قبل أن يخرج نظيفًا،
   وبعد أن تُرى صورُه بالعين — فالفاحصُ نفسُه قد يكذب (صوَّرَ العروضَ بيجًا يومًا لأنّ خادمَه أرسل البلاطةَ بنوعٍ خاطئ).
   ============================================================ */
'use strict';
const path=require('path'),fs=require('fs');const ROOT=path.resolve(__dirname,'..');const A=require('./audit-ui.js');
let chromium;try{({ chromium }=require('playwright'));}catch(e){({ chromium }=require('/opt/node-tools/node_modules/playwright'));}
const SIZES=[[1920,1080],[1366,768],[920,1000],[390,844]];
(async()=>{const [grade,urx,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const drv=path.join(out,'d.js');fs.writeFileSync(drv,'');const file='__aud-'+Math.random().toString(36).slice(2,7)+'.html';
A.makePage({grade:+grade,seed:true},drv,file);const port=47000+Math.floor(Math.random()*2000);const srv=await A.serve(port);
const br=await chromium.launch({executablePath:A.chromePath(),args:['--no-sandbox','--force-prefers-reduced-motion']});
const pg=await br.newPage({viewport:{width:1400,height:900}});
await pg.goto('http://127.0.0.1:'+port+'/'+file);await pg.waitForTimeout(2500);await pg.evaluate(()=>{location.hash='#tool/slides'});await pg.waitForTimeout(3500);
const uo=await pg.$$eval('#pk-unit option',os=>os.map(o=>({v:o.value,t:o.textContent})));
const units=uo.filter(o=>new RegExp(urx).test(o.t));const decks=[];
for(const u of units){await pg.evaluate(v=>{const s=document.querySelector('#pk-unit');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},u.v);await pg.waitForTimeout(2200);
 const opts=await pg.$$eval('#pk-lesson option',os=>os.map(o=>({v:o.value,t:o.textContent})));
 for(const o of opts){if(!o.v)continue;await pg.evaluate(()=>{const f=document.getElementById('frsan-deck-frame');if(f)f.remove();});
  await pg.evaluate(v=>{const s=document.querySelector('#pk-lesson');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},o.v);await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{window.FrsanLastDeck=''});const ob=await pg.$('#deck-open');if(!ob)continue;await pg.evaluate(()=>document.querySelector('#deck-open').click());await pg.waitForTimeout(1800);
  const html=await pg.evaluate(()=>window.FrsanLastDeck||'');if(!html)continue;const fn=path.join(out,'deck'+(decks.length+1)+'.html');fs.writeFileSync(fn,html);decks.push({name:u.t+' / '+o.t,fn,pap:/<html[^>]*class="pap"/.test(html)});}}
await pg.close();
const report=[];
for(const d of decks){const html=fs.readFileSync(d.fn,'utf8');const lines=[];
 for(const [W,H] of SIZES){const p=await br.newPage({viewport:{width:W,height:H}});await p.setContent(html,{waitUntil:'load'});await p.waitForTimeout(700);
  const cnt=await p.$$eval('.slide',x=>x.length);
  for(let k=0;k<cnt;k++){
   if(k){for(let t=0;t<40;t++){const cur=await p.evaluate(()=>[...document.querySelectorAll('.slide')].findIndex(s=>s.classList.contains('on')));if(cur>=k)break;await p.keyboard.press('PageDown');await p.waitForTimeout(50);}await p.waitForTimeout(150);}
   for(const phase of ['a','b']){
    if(phase==='b'){await p.evaluate(()=>{const s=document.querySelector('.slide.on');const e=s&&s.querySelector('.eye');if(e){e.click();const w=s.querySelector('.wall');if(w)w.click();}});
     const st=await p.evaluate(()=>{const s=document.querySelector('.slide.on');return s?+(s.getAttribute('data-steps')||0):0});for(let i=0;i<st;i++){await p.keyboard.press('Space');await p.waitForTimeout(50);}}
    await p.waitForTimeout(450);
    const r=await p.evaluate(()=>{const s=document.querySelector('.slide.on');if(!s)return null;const sb=s.getBoundingClientRect();const iss=[];
     s.querySelectorAll('.bp-big.bp-poem .bp-sd,.bp-big.bp-poem .bp-aj').forEach(h=>{const fs=parseFloat(getComputedStyle(h.closest('.bp-poem')).fontSize);if(h.offsetHeight>fs*2.1*1.6)iss.push('شطرٌ منكسر: '+h.textContent.trim().slice(0,20));});
     let ov=0;s.querySelectorAll('*').forEach(el=>{if(ov>2)return;const b=el.getBoundingClientRect();if(!b.width||!el.textContent.trim()||el.children.length>3)return;if(b.left<sb.left-3||b.right>sb.right+3){ov++;iss.push('يخرج: '+el.textContent.trim().slice(0,20));}});
     const bw=s.querySelector('.body-wrap.scr');if(bw&&innerWidth>640)iss.push('تمرير');
     const tab=((s.querySelector('.bp-tab')||{}).textContent||'').trim().slice(0,30);return iss.length?tab+' → '+[...new Set(iss)].join(' | '):null;});
    if(r){lines.push(W+'x'+H+' #'+(k+1)+phase+' '+r);if(!fs.existsSync(path.join(out,'bad')))fs.mkdirSync(path.join(out,'bad'));await p.screenshot({path:path.join(out,'bad',path.basename(d.fn,'.html')+'-'+W+'-'+(k+1)+phase+'.png')});}
   }}
  await p.close();}
 report.push('### '+d.name+(d.pap?'':'  ⛔ بلا بردي')+'\n'+(lines.length?lines.map(l=>'  '+l).join('\n'):'  ✓ سليم'));}
const txt=report.join('\n');fs.writeFileSync(path.join(out,'report.txt'),txt);console.log(txt);
const bad=report.filter(r=>!/✓ سليم/.test(r)).length;console.log(bad?'⛔ عروضٌ فيها خلل: '+bad+' من '+report.length:'✓ العروضُ كلُّها سليمةٌ على المقاساتِ الأربعة ('+report.length+')');
await br.close();srv.close();try{fs.unlinkSync(path.join(ROOT,file))}catch(e){}process.exit(bad?1:0);})();
