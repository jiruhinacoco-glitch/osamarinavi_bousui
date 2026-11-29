/* §1587 防水層の1枚選択：立上りのシートの断面を測るとき、壁の手前の役物（ドレンなど）に光線が当たり、
   「長さ 0.19m・光る枠が平場の上（ドレンの手前）」の謎の状態になっていた（本人のスクショ：校舎 東・辺3。見本の学校はその辺のまん中にドレンがある）。
   見本の学校の 校舎東・辺3・校舎西・辺3 のまん中の壁から1m内側に脱気筒を置き、（下の辺 z=58m）と 校舎西・辺3 の立上りをタップして、
   ①カードの「長さ」が断面どおり（平場0.12＋立上り0.3＋面取り＋天端0.25 ⇒ 0.6m 以上・1.0m 以下）
   ②光る枠の点がすべて壁ぎわ（壁の線から 1m 以内）   使い方: node _check/tachisel.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
  await p.waitForFunction(()=>state.polys&&state.polys.length>5);
  /* 本人の屋根と同じく、辺のまん中の近く（壁から1m内側）に背の高い役物（脱気筒 p3）を置く。
     見本のままのドレンは床とほぼ同じ高さで光線の下を通るので、それだけでは起きない */
  await p.evaluate(()=>{ state.parts=(state.parts||[]).concat([{p:'p3',x:176,y:114,r:0},{p:'p3',x:88,y:114,r:0}]); saveState(); });
  await p.evaluate(()=>setTab('d3'));
  await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:30000});
  await p.addStyleTag({content:'#d3pad,#nnQuickPad,#nnCondBar,#nnSkyBar,#nnAxisBar,#nnAxisGiz,#nnD3Card,#nnFocusBtn,#nnQuickBar,#nnRoofTbl,#nnRoofOpen,#nnMatQty,#nnMkQty,#d3edit,#hint,#nnRoofBox{display:none!important}'});
  /* 辺3（下の辺）は図面の y=116（×0.5＝z 58m）。まん中に ドレン（校舎東 x=88m・校舎西 x=44m・どちらも z=56.8m） */
  for(const [nm,x] of [['校舎 東',89],['校舎 西',45]]){
    await p.evaluate(x=>{ T.theta=Math.PI*1.5; T.phi=0.5; T.r=30; T.tx=x; T.tz=64;   /* カメラは地面の高さ（0.4m）を見る作り。屋上（15m）の上から、パラペットの上面（天端）を見下ろす */ T.rev=(T.rev|0)+1; },x);
    await p.waitForTimeout(1500);
    await p.evaluate(()=>{ try{ if(!nnSheet1On()) nnSheet1Toggle(); }catch(_){} });
    
    const sp=await p.evaluate(x=>{ const el=T.renderer.domElement,R=el.getBoundingClientRect();
      /* 天端（パラペットの上面）のまん中：線 z=58 の内側に立つ壁（厚み0.25）の上を、上から光線で探す */
      const rc=new THREE.Raycaster(); rc.set(new THREE.Vector3(x,22,57.875),new THREE.Vector3(0,-1,0)); const objs=[]; T.group.traverse(o=>{ if(o.isMesh&&o.visible&&o.userData&&o.userData.nnRoofOwner!=null) objs.push(o); });
      const h=rc.intersectObjects(objs,false)[0]; const w=h?h.point:new THREE.Vector3(x,15.3,57.875);
      const q=w.clone().project(T.camera); return {x:R.left+(q.x*.5+.5)*R.width, y:R.top+(-q.y*.5+.5)*R.height, wz:+w.z.toFixed(3)}; },x);
    await p.mouse.click(sp.x,sp.y); await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>{ const card=[...document.querySelectorAll('div,section')].find(e=>e.offsetWidth&&/立上りのシート/.test(e.textContent)&&/寸法/.test(e.textContent)&&e.children.length>1&&e.textContent.length<600);
      const txt=card?card.textContent:''; const m=txt.match(/長さ\s*([0-9.]+)\s*m/);
      const H=T.scene.getObjectByName('nnSheet1HL'); let zmin=1e9,zmax=-1e9; if(H){ H.traverse(o=>{ if(o.isLineSegments){ const a=o.geometry.attributes.position; for(let i=0;i<a.count;i++){ zmin=Math.min(zmin,a.getZ(i)); zmax=Math.max(zmax,a.getZ(i)); } } }); }
      return {tachi:/立上りのシート/.test(txt), L:m?+m[1]:null, zmin:+zmin.toFixed(2), zmax:+zmax.toFixed(2)}; });
    ok(nm+' 辺3：立上りのシートが選べる', r.tachi, JSON.stringify(r));
    ok(nm+' 辺3：長さが断面どおり（0.6〜1.0m）', r.L!=null&&r.L>=0.6&&r.L<=1.0, JSON.stringify(r));
    ok(nm+' 辺3：光る枠が壁ぎわ（壁の線 z=58 から1m以内）', r.zmax>-1e8&&r.zmin>=57.0&&r.zmax<=58.6, JSON.stringify(r));
    await p.evaluate(()=>{ try{ if(nnSheet1On()) nnSheet1Toggle(); }catch(_){} }); await p.waitForTimeout(300);
  }
  /* ③ 平場の1枚：脱気筒（x=88m・z=57m）のすぐ横の平場をタップ → 光る枠は脱気筒の所で削られず、脱気筒の下までつながる（シートは役物の下にもある） */
  {
    const x=88;
    await p.evaluate(x=>{ T.theta=Math.PI*1.5; T.phi=0.5; T.r=30; T.tx=x; T.tz=64; T.rev=(T.rev|0)+1; },x);
    await p.waitForTimeout(1500);
    await p.evaluate(()=>{ try{ if(!nnSheet1On()) nnSheet1Toggle(); }catch(_){} });
    const sp=await p.evaluate(()=>{ const el=T.renderer.domElement,R=el.getBoundingClientRect(); const rc=new THREE.Raycaster(); rc.set(new THREE.Vector3(89.2,22,57.3),new THREE.Vector3(0,-1,0));
      const objs=[]; T.group.traverse(o=>{ if(o.isMesh&&o.visible&&o.userData&&o.userData.nnRoofOwner!=null) objs.push(o); }); const h=rc.intersectObjects(objs,false)[0]; const w=h?h.point:new THREE.Vector3(89.2,15.01,57.3);
      const q=w.clone().project(T.camera); return {x:R.left+(q.x*.5+.5)*R.width, y:R.top+(-q.y*.5+.5)*R.height}; });
    await p.mouse.click(sp.x,sp.y); await p.waitForTimeout(1800);
    const r=await p.evaluate(()=>{ const H=T.scene.getObjectByName('nnSheet1HL'); let x0=1e9,x1=-1e9,zz0=1e9,zz1=-1e9; if(H){ H.traverse(o=>{ if(o.isLineSegments){ const a=o.geometry.attributes.position; for(let i=0;i<a.count;i++){ x0=Math.min(x0,a.getX(i)); x1=Math.max(x1,a.getX(i)); zz0=Math.min(zz0,a.getZ(i)); zz1=Math.max(zz1,a.getZ(i)); } } }); }
      const card=[...document.querySelectorAll('div,section')].find(e=>e.offsetWidth&&/平場のシート/.test(e.textContent)&&/寸法/.test(e.textContent)&&e.textContent.length<600);
      return {flat:!!card, x0:+x0.toFixed(2), x1:+x1.toFixed(2), z0:+zz0.toFixed(2), z1:+zz1.toFixed(2)}; });
    ok('平場の1枚：脱気筒の横をタップして平場のシートが選べる', r.flat, JSON.stringify(r));
    ok('平場の1枚：光る枠が脱気筒（x=88m）の所で削られず、その下までつながる', r.x0<=87.7&&r.x1>=88.3, JSON.stringify(r));
  }
  ok('ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
