// ★§2022 スワイプしても画面全体・一覧が引っぱられない（弾み止め・全ページ共通）
//   iPhone の弾みそのものは実機でしか起きないので、「送れない向きへの指の動きを、最初の1回目から止めているか」「送れる向きは止めていないか」を測る。
//   ① 仕様・材料の入口：下へ引く／上へ引く → 止める（画面を動かさない）
//   ② 一覧のいちばん上で下へ引く → 止める　③ 一覧を上へ送る → 止めない・実際に送れる　④ 送ったあと下へ戻す → 止めない
//   ⑤ 全11ページ：html/body の弾み止め（overscroll-behavior:none）と仕組みが入っている　⑥ 入力欄の上は止めない　⑦ 指2本は止めない
// 使い方: node _check/hazumi2022.js
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
const PAGES=['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const cdp=await ctx.newCDPSession(p);
 const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i}))});
 const spy=()=>p.evaluate(()=>{ window.__mv=[]; if(!window.__spy){ window.__spy=1; document.addEventListener('touchmove',e=>window.__mv.push(e.defaultPrevented),{passive:true}); } });
 const swipe=async(x,y,dx,dy)=>{ await spy(); await T('touchStart',[[x,y]]); for(let i=1;i<=6;i++) await T('touchMove',[[x+dx*i/6,y+dy*i/6]]); await T('touchEnd',[]); await p.waitForTimeout(250); return p.evaluate(()=>window.__mv); };
 await p.goto('http://localhost:8899/shiyo_toroku.html'); await p.waitForTimeout(1500);
 const pick=await p.evaluate(()=>document.body.classList.contains('nn-pick'));
 let m=await swipe(200,500,0,180); ok('① 入口の画面：下へ引いても画面を動かさない（1回目から止める）',pick&&m.length>0&&m.every(v=>v===true),'入口='+pick+' '+JSON.stringify(m));
 m=await swipe(200,500,0,-180); ok('① 入口の画面：上へ引いても画面を動かさない',m.length>0&&m.every(v=>v===true),JSON.stringify(m));
 await p.evaluate(()=>{ document.body.classList.remove('nn-pick'); showView('std'); }); await p.waitForTimeout(600);
 const L=await p.evaluate(()=>{ const l=document.getElementById('list'); const r=l.getBoundingClientRect(); l.scrollTop=0; return {x:r.x+r.width/2,y:r.y+r.height/2,can:l.scrollHeight>l.clientHeight+50}; });
 m=await swipe(L.x,L.y,0,160); const top0=await p.evaluate(()=>document.getElementById('list').scrollTop);
 ok('② 一覧のいちばん上で下へ引いても、一覧を引っぱらない',L.can&&m.length>0&&m.every(v=>v===true)&&top0===0,JSON.stringify(m));
 m=await swipe(L.x,L.y+100,0,-220); const top1=await p.evaluate(()=>document.getElementById('list').scrollTop);
 ok('③ 一覧を上へ送るのは止めない・実際に送れる',m.every(v=>v===false)&&top1>50,'送った量='+Math.round(top1)+' '+JSON.stringify(m.slice(0,3)));
 m=await swipe(L.x,L.y-80,0,120); const top2=await p.evaluate(()=>document.getElementById('list').scrollTop);
 ok('④ 送ったあと下へ戻すのも止めない',m.every(v=>v===false)&&top2<top1,'いま='+Math.round(top2));
 const S=await p.evaluate(()=>{ const i=document.getElementById('q')||document.querySelector('input[type="search"],input[type="text"]'); const r=i.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; });
 m=await swipe(S.x,S.y,60,4); ok('⑥ 入力欄の上では止めない',m.every(v=>v===false),JSON.stringify(m.slice(0,3)));
 await p.evaluate(()=>{ document.getElementById('list').scrollTop=0; }); await spy();
 await T('touchStart',[[150,L.y],[260,L.y]]); for(let i=1;i<=4;i++) await T('touchMove',[[150-i*10,L.y+i*12],[260+i*10,L.y+i*12]]); await T('touchEnd',[]); await p.waitForTimeout(200);
 m=await p.evaluate(()=>window.__mv); ok('⑦ 指2本（拡大・縮小）は止めない',m.every(v=>v===false),JSON.stringify(m.slice(0,3)));
 for(const pg of PAGES){ const q=await ctx.newPage(); await q.goto('http://localhost:8899/'+pg+'.html'); await q.waitForTimeout(900);
   const r=await q.evaluate(()=>({h:getComputedStyle(document.documentElement).overscrollBehaviorY, src:[].some.call(document.scripts,s=>/nn_scrolllock\.js\?v=2026-12-14[r-z]/.test(s.src)), tall:document.scrollingElement.scrollHeight>document.scrollingElement.clientHeight+50}));
   ok('⑤ '+pg+'：画面全体の弾み止めが入っている',r.h==='none'&&r.src,JSON.stringify(r));
   if(r.tall){ await q.mouse.move(195,400); await q.mouse.wheel(0,300); await q.waitForTimeout(300); const y=await q.evaluate(()=>document.scrollingElement.scrollTop);
     ok('⑤ '+pg+'：画面全体を送るページは、今までどおり送れる（§2023：12-14r で送れなくなった）',y>100,'送った量='+Math.round(y)); }
   await q.close(); }
 // ⑧ §2023 いちばん外側の縦に送れる箱は、端で弾ませない（指をはじいて端に着いたとき用）
 for(const [pg,sel] of [['kirokucho_demo','#dashboard'],['zumen_sekisan','#side'],['genba_map_v36','#list'],['library','main'],['yougo','main'],['zairyo_toroku','#list']]){ const q=await ctx.newPage(); await q.goto('http://localhost:8899/'+pg+'.html'); await q.waitForTimeout(2600);
   const r=await q.evaluate(s=>{ const e=document.querySelector(s); return e?{ob:getComputedStyle(e).overscrollBehaviorY,can:e.scrollHeight>e.clientHeight+1}:null; },sel);
   ok('⑧ '+pg+' '+sel+'：端で弾ませない',!!r&&(!r.can||r.ob==='none'),JSON.stringify(r)); await q.close(); }
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
