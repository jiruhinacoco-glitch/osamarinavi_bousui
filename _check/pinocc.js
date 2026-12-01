/* 屋根の番号のピン：建物に隠れた所には出さない（§1622）。node _check/pinocc.js [図面のファイル名]
   高い屋根A（x2〜12・z2〜10・GL+12m）と低い屋根B（x14〜18・z4〜8・GL+3m）、L字の屋根C（x−14〜−2・z2〜14 から x−8〜−2・z8〜14 を欠いた形・GL+6m）。立上りなし＝建物は高さ GL+◯m の箱。
   8つの向きから見て、ここで計算して突き合わせる：
   ・出ているピンの位置（data-w）は、カメラから見える（その点か1.5m上の点の どちらかの線が建物に当たらない）
   ・出ていないピンの屋根は、21×21 の点で調べて 95% 以上が隠れている（屋根がほぼまるごと見えない）
   ・隠れて消える例と、根元が隠れて見える所へ移る例の両方が起きる
   ・移したピンは、見えている所の見た目の芯（画面の上で、隠れた所・屋根の外からの距離が いちばん遠い点の65%以上）（§1623） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const P=a=>a.map(q=>({x:q[0]*2,y:q[1]*2})), R=(x0,y0,x1,y1)=>P([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]), E=n=>Array.from({length:n},()=>({h:0,w:0,k:'para'}));
   state.scaleM=0.5; state.polys=[{name:'A',lv:12,pts:R(2,2,12,10),edges:E(4)},{name:'B',lv:3,pts:R(14,4,18,8),edges:E(4)},
     {name:'C',lv:6,pts:P([[-14,2],[-2,2],[-2,8],[-8,8],[-8,14],[-14,14]]),edges:E(6)}]; state.parts=[]; state.repairs=[];
   saveState(); renderPolyList(); draw(); setTab('d3'); });
 await p.waitForTimeout(2000);
 await p.locator('.rcl').first().dispatchEvent('pointerdown').catch(()=>{});
 /* 建物の箱（L字は2つの箱） */
 const boxes=[[2,12,0,12,2,10],[14,18,0,3,4,8],[-14,-2,0,6,2,8],[-14,-8,0,6,8,14]];
 const blocked=(a,c)=>{ const len=Math.hypot(c.x-a.x,c.y-a.y,c.z-a.z); return boxes.some(([x0,x1,y0,y1,z0,z1])=>{ let t0=0,t1=1;
   for(const [k,lo,hi] of [['x',x0,x1],['y',y0,y1],['z',z0,z1]]){ const d=c[k]-a[k]; if(Math.abs(d)<1e-9){ if(a[k]<lo||a[k]>hi) return false; continue; }
     let u0=(lo-a[k])/d, u1=(hi-a[k])/d; if(u0>u1){ const w=u0; u0=u1; u1=w; } t0=Math.max(t0,u0); t1=Math.min(t1,u1); if(t0>t1) return false; }
   return t0*len<len-0.3; }); };
 const seen=(cam,x,y,z)=>!(blocked(cam,{x,y:y+0.05,z})&&blocked(cam,{x,y:y+1.5,z}));
 const inside=(pts,x,z)=>{ let on=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const a=pts[i],c=pts[j]; if(((a[1]>z)!==(c[1]>z))&&x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0]) on=!on; } return on; };
 const ROOF=[{lv:12,pts:[[2,2],[12,2],[12,10],[2,10]]},{lv:3,pts:[[14,4],[18,4],[18,8],[14,8]]},{lv:6,pts:[[-14,2],[-2,2],[-2,8],[-8,8],[-8,14],[-14,14]]}];
 const bad=[]; let nHid=0, nMoved=0, nShown=0;
 for(let k=0;k<8;k++){
   const th=k*Math.PI/4+0.2;
   await p.evaluate(th=>{ d3View(th, 1.2); },th); await p.waitForTimeout(1100);
   const r=await p.evaluate(()=>{ const cp=T.camera.position; return {cam:{x:cp.x,y:cp.y,z:cp.z}, pins:[...document.querySelectorAll('#nnRoofPins .rp')].map(e=>({disp:e.style.display!=='none', occ:e.getAttribute('data-occ')==='1', moved:e.getAttribute('data-moved')==='1', w:(e.getAttribute('data-w')||'').split(',').map(Number)}))}; });
   /* 画面へ写す（three.js の project を使う＝ピンを選ぶ関数とは別） */
   const pts=[]; ROOF.forEach((Rf,ri)=>{ const xs=Rf.pts.map(q=>q[0]), zs=Rf.pts.map(q=>q[1]), X0=Math.min(...xs), X1=Math.max(...xs), Z0=Math.min(...zs), Z1=Math.max(...zs);
     for(let a=-1;a<=21;a++) for(let c=-1;c<=21;c++){ const gx=X0+(X1-X0)*(a+.5)/21, gz=Z0+(Z1-Z0)*(c+.5)/21; const inn=a>=0&&c>=0&&a<21&&c<21&&inside(Rf.pts,gx,gz); pts.push({ri,x:gx,z:gz,y:Rf.lv,vis:inn&&seen(r.cam,gx,Rf.lv,gz)}); } });
   r.pins.forEach((pn,pi)=>{ const w=(pn.w&&pn.w.length===3&&pn.w.every(Number.isFinite))?pn.w:[0,0,0]; pts.push({pin:1,pi,x:w[0],y:w[1],z:w[2]}); });
   const SP=await p.evaluate(L=>{ const el=T.renderer.domElement, W=el.clientWidth, H=el.clientHeight; return L.map(q=>{ const v=new THREE.Vector3(q.x,q.y,q.z).project(T.camera); return [(v.x+1)/2*W,(1-v.y)/2*H]; }); },pts.map(q=>({x:q.x,y:q.y,z:q.z})));
   pts.forEach((q,j)=>{ q.sx=SP[j][0]; q.sy=SP[j][1]; });
   const pinPts=[]; pts.filter(q=>q.pin).forEach(q=>{ pinPts[q.pi]=q; });
   r.pj=ROOF.map((Rf,ri)=>{ const G=pts.filter(q=>q.ri===ri&&!q.pin); const dep=q=>{ let d=1e9; G.forEach(o=>{ if(!o.vis){ const e=Math.hypot(o.sx-q.sx,o.sy-q.sy); if(e<d) d=e; } }); return d; };
     const vis=G.filter(o=>o.vis); return {depth:dep, best:vis.length?Math.max(...vis.map(dep)):0, pin:pinPts[ri]}; });
   r.pins.forEach((pn,i)=>{ const Rf=ROOF[i];
     if(pn.disp){ nShown++; if(pn.moved) nMoved++; const [x,y,z]=pn.w; if(!seen(r.cam,x,y,z)) bad.push({k,i,why:'出ているのに見えない所',w:pn.w});
       /* §1623 移したピンは「見えている所の見た目の芯」：21×21 の点（外に1まわり「屋根の外」の点を足す）を画面へ写し、
          ピンの画面の位置から いちばん近い「隠れた点・屋根の外の点」までの距離（px）が、見えている点の中でいちばん遠い点の 65%以上 */
       if(pn.moved){ const PJ=r.pj; const sc=PJ[i]; const got=sc.depth(sc.pin), best=sc.best;
         if(process.env.DBG) console.log('moved',k,i,got.toFixed(1),best.toFixed(1));
         if(got<best*0.65) bad.push({k,i,why:'移したピンが見えている所の端（画面）',got:+got.toFixed(1),best:+best.toFixed(1)}); } }
     else { nHid++; let tot=0, vis=0; const xs=Rf.pts.map(q=>q[0]), zs=Rf.pts.map(q=>q[1]);
       for(let a=0;a<21;a++) for(let c=0;c<21;c++){ const x=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*(a+.5)/21, z=Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*(c+.5)/21;
         if(!inside(Rf.pts,x,z)) continue; tot++; if(seen(r.cam,x,Rf.lv,z)) vis++; }
       if(vis/tot>0.05) bad.push({k,i,why:'屋根が見えているのに出ていない',vis,tot}); } });
 }
 ok('出ているピンは見える所・消えたピンの屋根はほぼ隠れている（8つの向き×3つの屋根）', bad.length===0, bad.slice(0,6));
 ok('隠れて消える例・見える所へ移る例の両方が起きる', nHid>0&&nMoved>0, {nHid,nMoved,nShown});
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
