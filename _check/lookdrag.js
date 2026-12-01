/* 「👤 見る」のボタンから人をドラッグで置く（§1620）。node _check/lookdrag.js [図面のファイル名]
   屋根A：x 2〜12m・y 2〜10m・GL+9m（勾配なし）。
   ①平面図の (7m,6m) で離す → 3D・人の目線・足元 x7 z6・高さ 9m 前後（防水層の上）②平面図の屋根の外 (13m,6m)＝東の辺から1m外 → 地面（高さ0）
   ③3Dの絵の屋根の真ん中で離す → そこに立つ（高さ 9m 前後）④動かさずに押す → 今までどおり「立つ場所を選ぶ」⑤上の帯の上で離す → 人を置かない ⑥動かしている間はアイコンがついて来る */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 const setup=async()=>{ await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); if(window.nnLookRemove) try{ nnLookRemove(); }catch(_){}
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; state.parts=[]; state.repairs=[];
   saveState(); renderPolyList(); draw(); setTab('zu'); nnFitView(); if(window.nnTbCat) try{ nnTbCat('miru'); }catch(_){} }); await p.waitForTimeout(600);
   await p.evaluate(()=>{ const b=document.getElementById('tl_look'); if(b&&!b.offsetParent){ const c=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&x.textContent.trim()==='見る'); if(c) c.click(); } }); await p.waitForTimeout(300); };
 const btnAt=async()=>p.evaluate(()=>{ const r=document.getElementById('tl_look').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,vis:r.width>0}; });
 const planPt=async(xm,ym)=>p.evaluate(([x,y])=>{ const c=document.getElementById('cv'), r=c.getBoundingClientRect(); const W=c.width/devicePixelRatio, H=c.height/devicePixelRatio;
   return {x:r.left+gx2px(x*2)*r.width/W, y:r.top+gy2px(y*2)*r.height/H}; },[xm,ym]);
 const dragTo=async(to,mid)=>{ const s=await btnAt(); await p.mouse.move(s.x,s.y); await p.mouse.down(); await p.mouse.move(s.x+20,s.y+30,{steps:3});
   const m=mid||{x:(s.x+to.x)/2,y:(s.y+to.y)/2}; await p.mouse.move(m.x,m.y,{steps:6}); const gh=await p.evaluate(()=>{ const g=document.getElementById('nnLookGhost'); return !!(g&&g.classList.contains('on')); });
   await p.mouse.move(to.x,to.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(1500); return gh; };
 await setup();
 const b0=await btnAt(); ok('（前提）「👤 見る」のボタンが見えている', b0.vis, b0);
 /* ① */
 let gh=await dragTo(await planPt(7,6));
 let st=await p.evaluate(()=>({tab, s:nnLookState()}));
 ok('⑥ドラッグの間、人のアイコンがついて来る', gh);
 ok('①平面図の屋根の上で離す → 3D・人の目線・足元 (7,6)・高さ 9m 前後', st.tab==='d3'&&st.s.mode===2&&st.s.P&&Math.abs(st.s.P.x-7)<0.05&&Math.abs(st.s.P.z-6)<0.05&&Math.abs(st.s.P.fy-9)<0.15, st);
 /* ② */
 await setup(); await dragTo(await planPt(13,6)); st=await p.evaluate(()=>({tab, s:nnLookState()}));
 ok('②屋根の外で離す → 地面（高さ0）', st.s.mode===2&&st.s.P&&Math.abs(st.s.P.x-13)<0.05&&Math.abs(st.s.P.fy)<0.05, st);
 /* ③ 3D */
 await setup(); await p.evaluate(()=>{ setTab('d3'); }); await p.waitForTimeout(1500); await p.evaluate(()=>{ d3ViewIso(); }); await p.waitForTimeout(800);
 await p.locator('.rcl').first().dispatchEvent('pointerdown').catch(()=>{}); await p.waitForTimeout(300);   /* 屋根の表の小窓を閉じる（重なっていると、その上で離すことになる） */
 const c3=await p.evaluate(()=>{ const el=T.renderer.domElement, r=el.getBoundingClientRect(), v=new THREE.Vector3(7,9,6).project(T.camera); return {x:r.left+(v.x+1)/2*r.width, y:r.top+(1-v.y)/2*r.height}; });
 await dragTo(c3); st=await p.evaluate(()=>({tab, s:nnLookState()}));
 ok('③3Dの屋根の真ん中で離す → そこ（±0.5m）に立つ・高さ 9m 前後', st.s.mode===2&&st.s.P&&Math.hypot(st.s.P.x-7,st.s.P.z-6)<0.5&&Math.abs(st.s.P.fy-9)<0.15, st);
 /* ④ 押すだけ */
 await setup(); const s4=await btnAt(); await p.mouse.click(s4.x,s4.y); await p.waitForTimeout(800); st=await p.evaluate(()=>({tab, s:nnLookState()}));
 ok('④動かさずに押す → 今までどおり「立つ場所を選ぶ」（3D・mode1）', st.tab==='d3'&&st.s.mode===1&&!st.s.P, st);
 /* ⑤ 帯の上で離す */
 await setup(); const hd=await p.evaluate(()=>{ const h=document.querySelector('header'), r=h.getBoundingClientRect(); return {x:r.left+r.width*0.45,y:r.top+r.height/2}; }); await dragTo(hd); st=await p.evaluate(()=>({tab, s:nnLookState()}));
 ok('⑤上の帯（見出し）の上で離す → 人を置かない', st.s.mode===0&&!st.s.P, st);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
