// ★§2021 ①指でなぞったボタンが反応する（全ページ共通）②用途の窓は絵がそろってからパッと出る
//   ①-a 新規仕様登録の「工法の絵」：「なし」に指を置いて「ウレタン吹付」までなぞると、途中で指の下の札が光り、離した所の絵が選ばれる
//   ①-b ふつうのタップは今までどおり（1回だけ押される）
//   ①-c 一覧を指で送る（縦になぞる）ときは、押したことにならない
//   ①-d ホーム（別のページ）でも同じ仕組みが入っている
//   ② カメラの用途の窓：絵の読み込みを遅くしても、絵の無い小さい窓が見えない（見えた時点で絵が入っている）
// 使い方: node _check/slide2021.js
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const cdp=await ctx.newCDPSession(p);
 const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const mid=async sel=>{ const r=await p.locator(sel).first().boundingBox(); return [r.x+r.width/2,r.y+r.height/2]; };
 await p.goto('http://localhost:8899/shiyo_toroku.html'); await p.waitForTimeout(1500);
 await p.evaluate(()=>document.body.classList.remove('nn-pick'));
 await p.tap('header button[onclick="createBlank()"]'); await p.waitForTimeout(400);
 await p.fill('#nnSwz [data-k="name"]','なぞり'); await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(300);
 const A=await mid('#nnSwz [data-ic=""]'), M=await mid('#nnSwz [data-ic="./icons/kou_ure_micchaku.png"]'), Z=await mid('#nnSwz [data-ic="./icons/kou_ure_fukitsuke.png"]');
 await T('touchStart',A[0],A[1]); for(let i=1;i<=6;i++) await T('touchMove',A[0]+(M[0]-A[0])*i/6,A[1]+(M[1]-A[1])*i/6); await p.waitForTimeout(80);
 const lit=await p.evaluate(()=>{ const e=document.querySelector('.nn-slide-on'); return e?(e.getAttribute('data-ic')||e.tagName):''; });
 for(let i=1;i<=4;i++) await T('touchMove',M[0]+(Z[0]-M[0])*i/4,M[1]+(Z[1]-M[1])*i/4); await T('touchEnd'); await p.waitForTimeout(400);
 const R1=await p.evaluate(()=>({on:(document.querySelector('#nnSwz .ics button.on')||{getAttribute(){return '?'}}).getAttribute('data-ic'), lit:document.querySelectorAll('.nn-slide-on').length}));
 ok('①-a なぞっている途中、指の下の札（ウレタン密着）が光る',/ure_micchaku/.test(lit),lit);
 ok('①-a 指を離した所の絵（ウレタン吹付）が選ばれ、光は消える',/ure_fukitsuke/.test(R1.on)&&R1.lit===0,JSON.stringify(R1));
 await p.evaluate(()=>{ window.__c=0; document.querySelector('#nnSwz [data-ic="./icons/kou_frp.png"]').addEventListener('click',()=>window.__c++); });
 await p.tap('#nnSwz [data-ic="./icons/kou_frp.png"]'); await p.waitForTimeout(300);
 const R2=await p.evaluate(()=>({c:window.__c,on:document.querySelector('#nnSwz .ics button.on').getAttribute('data-ic')}));
 ok('①-b ふつうのタップは1回だけ押される',R2.c===1&&/frp/.test(R2.on),JSON.stringify(R2));
 await p.tap('#nnSwz [data-x]'); await p.waitForTimeout(300);
 // 一覧を縦に送る
 const L=await p.evaluate(()=>{ showView('std'); const l=document.getElementById('list'); const c=l.querySelector('[onclick],.spec-card,.mrow'); const r=c.getBoundingClientRect(); window.__sel0=JSON.stringify(sel); return {x:r.x+r.width/2,y:r.y+r.height/2,st:l.scrollTop,sh:l.scrollHeight>l.clientHeight}; });
 await T('touchStart',L.x,L.y+300); for(let i=1;i<=10;i++) await T('touchMove',L.x,L.y+300-i*30); await T('touchEnd'); await p.waitForTimeout(500);
 const R3=await p.evaluate(()=>({same:JSON.stringify(sel)===window.__sel0, detail:document.getElementById('mainview').classList.contains('show-detail')}));
 ok('①-c 一覧を指で送っても、行を押したことにならない',R3.same&&!R3.detail,JSON.stringify(R3)+' 一覧が送れる形か:'+L.sh);
 const p3=await ctx.newPage(); await p3.goto('http://localhost:8899/index.html'); await p3.waitForTimeout(1200);
 ok('①-d ホームにも同じ仕組みが入っている',await p3.evaluate(()=>window.__nnSlide===1&&!!document.getElementById('nn-slide-css'))); await p3.close();
 // ② 用途の窓
 const p2=await ctx.newPage(); p2.on('pageerror',e=>errs.push(e.message));
 await p2.route(/yoto_/,async r=>{ await new Promise(x=>setTimeout(x,500)); r.continue(); });   /* 絵の読み込みを 0.5秒 遅らせる */
 await p2.goto('http://localhost:8899/camera.html'); await p2.waitForTimeout(600);
 const Y=await p2.evaluate(async()=>{ const y=document.querySelector('.nnYoto[data-yoto="dim"]')||document.querySelector('.nnYoto[data-yoto]'); nnYotoOpen(y?y.getAttribute('data-yoto'):'dim');
   const w=document.getElementById('nnYotoW'), im=w.querySelector('.bx>img'), log=[]; const t0=performance.now();
   while(performance.now()-t0<2500){ const vis=!w.hidden&&getComputedStyle(w).visibility!=='hidden'; log.push([vis, !!(im.complete&&im.naturalWidth)]); if(vis&&im.complete&&im.naturalWidth) break; await new Promise(r=>setTimeout(r,40)); }
   return {emptyShown:log.some(x=>x[0]&&!x[1]), shown:log.some(x=>x[0]&&x[1]), n:log.length, wrapped:!!window.nnYotoOpen.__nnWait}; });
 ok('② 用途の窓は、絵が入るまで見せない（絵の無い窓が一瞬も出ない）・絵が入ったら出る',Y.wrapped&&!Y.emptyShown&&Y.shown,JSON.stringify(Y));
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
