/* §1568 増し張り：斜めに建つ屋根（壁が 20・30・37度）の平場で、壁と平行・直角・45度に引けるか（出来上がりを測る）。
   直す前は 45度きざみの0度が世界の東西（X軸）だったので、少しずれたクリックの長方形が 2.8度ゆがんだ四角形になった。
   縦横どおりの屋根（0度）は前から正しい＝比べの基準。
   使い方: node _check/rotmashi.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
/* 壁に沿った座標（u＝壁ぞい・v＝壁に直角）での狙い。人の手と同じく 1cm ほどずらしてある */
const SHAPES={
  '長方形 1.35×0.6m':{Q:[[6,3],[7.37,3.01],[7.38,3.62],[6.01,3.61]], want:[0,90,0,90]},
  '直角三角形（斜辺＝壁に45度）':{Q:[[6,3],[7.36,3.01],[6.01,4.37]], want:[0,135,90]},
};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const TH of [0,20,30,37]){
    const p=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(TH=>{ try{localStorage.clear();}catch(_){} state.scaleM=1; const r=TH*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
      const P0=[[0,0],[16,0],[16,12],[0,12]].map(([x,y])=>({x:20+x*c-y*s,y:5+x*s+y*c}));
      state.polys=[{name:'屋根①',lv:0,pts:P0,holes:[],edges:P0.map(()=>({h:300,w:250,k:'para'}))}];
      state.parts=[];state.d3sol=[];state.d3sheet=[];state.active=0;saveState();setTab('d3'); },TH);
    await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:25000});
    await p.addStyleTag({content:'#d3pad,#nnQuickPad,#nnCondBar,#nnSkyBar,#nnAxisBar,#nnAxisGiz,#nnD3Card,#toolbar,#nnFocusBtn,#nnQuickBar,#nnRoofTbl,#nnMatQty,#nnMkQty,#d3edit{display:none!important}'});
    const r=TH*Math.PI/180,c=Math.cos(r),s=Math.sin(r), loc=(u,v)=>[20+u*c-v*s, 5+u*s+v*c];
    const C=loc(7,3.6);
    await p.evaluate(C=>{ T.theta=Math.PI*0.5; T.phi=0.75; T.r=14; T.tx=C[0]; T.tz=C[1]; T.rev=(T.rev|0)+1; },C);
    await p.waitForTimeout(1500);
    const scr=pl=>p.evaluate(pl=>{ const el=T.renderer.domElement,R=el.getBoundingClientRect();
      const rc=new THREE.Raycaster(); rc.set(new THREE.Vector3(pl[0],50,pl[1]),new THREE.Vector3(0,-1,0));
      const h=rc.intersectObjects(T.group.children,true).filter(h=>h.object.isMesh)[0];
      const q=new THREE.Vector3(pl[0],h?h.point.y:0,pl[1]).project(T.camera); return {x:R.left+(q.x*.5+.5)*R.width,y:R.top+(-q.y*.5+.5)*R.height}; },pl);
    for(const [nm,S] of Object.entries(SHAPES)){
      await p.evaluate(()=>{ state.d3sheet=[]; try{nnD3DrawCancel&&nnD3DrawCancel();}catch(_){} nnSheetStart({n:'増し張り材',col:'#3f3b36',src:'t'},'draw'); });
      await p.waitForTimeout(400);
      for(const [u,v] of S.Q){ const sp=await scr(loc(u,v)); await p.mouse.move(sp.x,sp.y,{steps:4}); await p.waitForTimeout(120); await p.mouse.click(sp.x,sp.y); await p.waitForTimeout(350); }
      const W=await p.evaluate(()=>{ const d=nnD3DrawDbg(); return d?d.pts.map(q=>{const v=nnD3ToWorld(q[0],q[1]);return [v.x,v.z];}):[]; });
      /* 壁の向き（世界）を自分で計算した値＝TH。辺ごとに「壁から何度」を出して、ねらいの角度と比べる */
      const got=W.map((A,i)=>{ const B=W[(i+1)%W.length]; let a=Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI-TH; return ((a%360)+360)%360; });
      const gap=got.map((g,i)=>{ const w=S.want[i]; let d=Math.abs(g-w)%180; return Math.min(d,180-d); });
      const mx=gap.length?Math.max(...gap):99;
      ok('屋根'+TH+'度 '+nm+'：辺が壁に平行・直角・45度（ずれ0.3度以内）', W.length===S.Q.length && mx<=0.3,
         '点'+W.length+' 最大のずれ'+mx.toFixed(2)+'度');
      await p.evaluate(()=>{ try{nnD3DrawCancel&&nnD3DrawCancel();}catch(_){} });
    }
    ok('屋根'+TH+'度 ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
    await p.close();
  }
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
