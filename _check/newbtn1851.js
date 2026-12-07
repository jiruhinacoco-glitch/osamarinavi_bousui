/* §1851 スマホ縦の上帯「新規登録」ボタン：①文字が「新規登録」②1行 ③黄色（オレンジではない・白緑でもない）④題字にぶつからない ⑤右のボタンが画面の中 ⑥押すと登録の窓が開く ⑦PCは白緑のまま
   使い方: node _check/newbtn1851.js [kirokucho_demo.html]。直す前の版は★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const w of [390,360]){const c=await b.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F+'?view=list');
 await p.waitForFunction(()=>{const e=document.querySelector('header button.newbig');return e&&e.getBoundingClientRect().width>0&&!/作成/.test(e.textContent);},null,{timeout:15000}).catch(()=>{});
 const m=await p.evaluate(()=>{const e=document.querySelector('header button.newbig'),r=e.getBoundingClientRect(),cs=getComputedStyle(e);
   const rg=document.createRange();rg.selectNodeContents(e);const tr=rg.getClientRects();const tt=document.querySelector('header#nnHdr h1 .nnTtl');const rt=document.createRange();rt.selectNodeContents(tt);
   const last=[...document.querySelectorAll('header#nnHdr > *')].filter(x=>x.getBoundingClientRect().width>0).pop().getBoundingClientRect();
   return {t:e.textContent,lines:new Set([...tr].map(x=>Math.round(x.top))).size,bg:cs.backgroundImage,col:cs.color,l:r.left,ttlR:rt.getBoundingClientRect().right,tw:rg.getBoundingClientRect().width,iw:r.width,lastR:last.right,vw:document.documentElement.clientWidth};});
 const P='幅'+w+' ';
 ok(m.t==='新規登録',P+'①文字が「新規登録」',m.t);
 ok(m.lines===1&&m.tw<=m.iw,P+'②1行で枠に収まる',[m.lines,+m.tw.toFixed(1),+m.iw.toFixed(1)]);
 ok(/255, 200, 0/.test(m.bg)&&!/255, 145, 36/.test(m.bg)&&m.col==='rgb(58, 36, 0)',P+'③黄色＋濃い茶の字（オレンジではない）',m.bg.slice(0,70));
 ok(m.l>=m.ttlR+2,P+'④題字にぶつからない（すき間 '+(m.l-m.ttlR).toFixed(1)+'px）');
 ok(m.lastR<=m.vw-4,P+'⑤右端のボタンが画面の中',[+m.lastR.toFixed(1),m.vw]);
 if(w===390){ await p.screenshot({path:process.env.SHOT||'/dev/null',clip:{x:0,y:0,width:w,height:330}}).catch(()=>{});
  await p.locator('header button.newbig').tap(); await p.waitForFunction(()=>document.getElementById('modalbg').classList.contains('open'),null,{timeout:5000}).catch(()=>{});
  ok(await p.evaluate(()=>document.getElementById('modalbg').classList.contains('open')),P+'⑥押すと登録の窓が開く'); }
 await c.close();}
const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();await p.goto('http://localhost:8899/'+F+'?view=list');await p.waitForTimeout(1500);
const q=await p.evaluate(()=>{const e=document.querySelector('header button.newbig');return {t:e.textContent,bg:getComputedStyle(e).backgroundImage};});
ok(q.t==='＋ 新規作成'&&/255, 255, 255/.test(q.bg)&&!/255, 200, 0/.test(q.bg),'⑦PCは「＋ 新規作成」・白緑のまま（§967）',q.t);
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
