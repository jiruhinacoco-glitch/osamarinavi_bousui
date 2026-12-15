/* §2029 メモ欄の🎤（声で入れる）。聞き取りは作り物に差し替えて確かめる。
   ①人工のメモ欄に🎤が付く ②押すと赤くなり、話した文が今の字の後ろに足される ③「収まり」→「納まり」に直る
   ④iPhoneのように途中で止まってもつなぎ直す ⑤もう一度押すと止まる ⑥欄の並び（PCで1行）が崩れない ⑦スマホ幅でも欄の中に収まる
   使い方: node _check/voice2029.js [kirokucho_demo.html] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):''));};
const MOCK=()=>{ window.__srs=[]; window.webkitSpeechRecognition=function(){ const r=this; r.start=function(){ r.on=1; window.__srs.push(r); }; r.stop=function(){ r.on=0; setTimeout(()=>r.onend&&r.onend(),0); }; };
  window.SpeechRecognition=window.webkitSpeechRecognition;
  window.__say=function(txt,fin){ const r=window.__srs[window.__srs.length-1]; const res=[{0:{transcript:txt},isFinal:!!fin,length:1}]; r.onresult({resultIndex:0,results:res}); };
  window.__cut=function(){ const r=window.__srs[window.__srs.length-1]; r.on=0; r.onend(); }; };
(async()=>{const b=await chromium.launch();
for(const phone of [0,1]){
const ctx=await b.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}:{viewport:{width:1400,height:900},serviceWorkers:'block'});
await ctx.addInitScript(()=>{sessionStorage.setItem('nn_vm_view','list');});await ctx.addInitScript(MOCK);
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8899/'+(process.argv[2]||'kirokucho_demo.html'));await p.waitForTimeout(3000);
const pid=await p.evaluate(()=>props[3].id);
await p.evaluate(pid=>{ selectedId=pid; showView('list'); openDetailFull(); },pid);await p.waitForTimeout(1200);
await p.evaluate(()=>{const bt=[...document.querySelectorAll('#detail .dmenu button, #detail .tabs button, #detail .tab, #detail [data-tab]')].find(x=>x.offsetParent&&x.textContent.trim().startsWith('人工')); if(bt) bt.click(); else setTab('人工');});await p.waitForTimeout(800);
const T=phone?'[スマホ] ':'[PC] ';
const a=await p.evaluate(()=>{const m=document.getElementById('j_m'),w=m&&m.parentNode,bt=w&&w.querySelector('.nnVoB');return {wrap:!!w&&w.classList.contains('nnVoW'),btn:!!bt};});
ok(a.wrap&&a.btn,T+'①人工のメモ欄に🎤が付く',a);
if(!a.btn){ await ctx.close(); continue; }
await p.screenshot({path:'/tmp/claude-0/s/697276946516/scratchpad/voice_'+(phone?'sp':'pc')+'_0.png'});
await p.fill('#j_m','北面');
await p.evaluate(()=>document.querySelector('#j_m').parentNode.querySelector('.nnVoB').click());
await p.evaluate(()=>{__say('立ち上がりの収まりを確認',false);});
const i1=await p.evaluate(()=>({v:document.getElementById('j_m').value,on:document.querySelector('.nnVoB').classList.contains('on')}));
ok(i1.on&&i1.v==='北面　立上りの納まりを確認',T+'②③押すと赤くなり、今の字の後ろに足される（聞き違いも直る）',i1);
await p.evaluate(()=>{__say('立ち上がりの収まりを確認',true); __cut(); __say('明日トップコート',true);});
const i2=await p.evaluate(()=>({v:document.getElementById('j_m').value,n:__srs.length}));
ok(i2.n===2&&i2.v==='北面　立上りの納まりを確認　明日トップコート',T+'④途中で止まってもつなぎ直し、前の分は消えない',i2);
await p.screenshot({path:'/tmp/claude-0/s/697276946516/scratchpad/voice_'+(phone?'sp':'pc')+'_1.png'});
await p.evaluate(()=>document.querySelector('#j_m').parentNode.querySelector('.nnVoB').click());await p.waitForTimeout(100);
const i3=await p.evaluate(()=>({on:document.querySelector('.nnVoB').classList.contains('on'),n:__srs.length,last:__srs[__srs.length-1].on}));
ok(!i3.on&&i3.n===2&&!i3.last,T+'⑤もう一度押すと止まる（つなぎ直さない）',i3);
const g=await p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),m=document.getElementById('j_m'),bt=m.parentNode.querySelector('.nnVoB'),row=m.closest('.addrow');
 const kids=[...row.children].map(R),mr=R(m),br=R(bt);
 return {rows:new Set(kids.map(r=>Math.round(r.top))).size,inside:br.left>=mr.left&&br.right<=mr.right+0.5&&br.top>=mr.top&&br.bottom<=mr.bottom+0.5,mw:Math.round(mr.width),rowW:Math.round(R(row).width),cw:Math.round(R(document.getElementById('j_c')).width)};});
ok(phone?g.inside&&Math.abs(g.mw-g.cw)<=2:(g.rows===1&&g.inside&&g.mw>=140),T+(phone?'⑦スマホで欄がとなりの欄と同じ幅・🎤が欄の中':'⑥PCで入力の段が1行のまま・🎤が欄の中'),g);
await p.fill('#j_n','3');await p.fill('#j_k','3');await p.locator('#detail button[onclick^="addJinku"]').click();await p.waitForTimeout(600);
const s=await p.evaluate(pid=>(props.find(x=>x.id===pid).jinku||[]).some(r=>/明日トップコート/.test(r.m||r.memo||'')),pid);
ok(s,T+'⑧声で入れたメモが「追加」で人工の表に入る',s);
ok(!errs.length,T+'⑨JSエラーなし',errs.slice(0,2));
await ctx.close();}
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
