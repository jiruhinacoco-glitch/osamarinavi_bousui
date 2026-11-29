/* §1573 割付：斜めに建つ屋根（壁が 30度・-20度）でも、シートは「いちばん長い壁」に沿って流す。
   自分で計算した値と突き合わせる：
   ① 同じ形を回しても、シートの枚数・総長さ・巻数は 回す前（0度）と同じ（壁に沿って割るなら回しても変わらない）
   ② 3Dの平場の継目の棒は、壁と平行か直角（ずれ0.5度以内）
   ③ 防水層の1枚選択：タップした1枚の光る枠の辺が、壁と平行か直角
   ④ PDFの割付図：建物を紙にまっすぐ描き、全体の寸法が本当の大きさ（18.0m・12.0m）になる（§1575・傾けて描くと 21.6×15.9）
   使い方: node _check/wariang.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
const SHAPE=[[0,0],[18,0],[18,7],[11,7],[11,12],[0,12]];   /* L字 18×12m */
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  const setRoof=(TH)=>p.evaluate(([TH,SH])=>{ try{localStorage.clear();}catch(_){} state.scaleM=1; state.specCode='AS-T1'; state.dir='h';
    const r=TH*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const P0=SH.map(([x,y])=>({x:30+x*c-y*s,y:10+x*s+y*c}));
    state.polys=[{name:'屋根①',lv:0,pts:P0,holes:[],edges:P0.map(()=>({h:300,w:250,k:'para'}))}];
    state.parts=[];state.d3sol=[];state.d3sheet=[];state.active=0; saveState(); recalc&&recalc(); },[TH,SHAPE]);
  const agg=()=>p.evaluate(()=>{ const a=wariAgg(); return a?{n:a.nPieces, L:+a.totalLen.toFixed(3), rolls:a.rolls}:null; });
  await setRoof(0); const A0=await agg();
  for(const TH of [30,-20]){
    await setRoof(TH); const A=await agg();
    ok('① 屋根'+TH+'度：シートの枚数・総長さ・巻数が 0度のときと同じ', A&&A0&&A.n===A0.n&&Math.abs(A.L-A0.L)<0.01&&A.rolls===A0.rolls, JSON.stringify({回す前:A0,回した:A}));
    /* ② 3Dの継目 */
    await p.evaluate(()=>{ setTab('d3'); });
    await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:25000});
    await p.waitForTimeout(800);
    const g=await p.evaluate(TH=>{ const out=[]; const v=new THREE.Vector3(), q=new THREE.Quaternion(), sc=new THREE.Vector3(), M=new THREE.Matrix4();
      T.scene.updateMatrixWorld(true);
      const look=(mat)=>{ mat.decompose(v,q,sc); const ax=new THREE.Vector3(1,0,0).applyQuaternion(q), az=new THREE.Vector3(0,0,1).applyQuaternion(q); return [ax,az]; };
      T.scene.traverse(o=>{ if(o.name==='nnFlatSeam'&&o.isMesh){ o.updateMatrixWorld(true); out.push(look(o.matrixWorld)); }
        if(o.name==='nnBeadInst'&&o.isInstancedMesh&&o.geometry===undefined){} });
      /* まとめ描き（InstancedMesh）にされた継目も見る：平場の継目の材質の1本1本 */
      T.scene.traverse(o=>{ if(o.isInstancedMesh){ for(let i=0;i<o.count;i++){ o.getMatrixAt(i,M); M.premultiply(o.matrixWorld); const p0=new THREE.Vector3().setFromMatrixPosition(M); if(Math.abs(p0.y)<0.1) out.push(look(M)); } } });
      /* 棒の長い向き（X か Z）の水平の向きが、壁（TH度）と平行・直角か */
      let worst=0, n=0;
      out.forEach(([ax,az])=>{ [ax,az].forEach(d=>{ if(Math.abs(d.y)>0.5) return; const a=Math.atan2(d.z,d.x)*180/Math.PI - TH; let r=((a%90)+90)%90; if(r>45) r=90-r; worst=Math.max(worst,r); n++; }); });
      return {n, worst:+worst.toFixed(2)}; },TH);
    ok('② 屋根'+TH+'度：3Dの平場の継目が壁と平行・直角（0.5度以内）', g.n>0&&g.worst<=0.5, JSON.stringify(g));
    /* ③ 1枚選択 */
    await p.addStyleTag({content:'#d3pad,#nnQuickPad,#nnCondBar,#nnSkyBar,#nnAxisBar,#nnAxisGiz,#nnD3Card,#nnFocusBtn,#nnQuickBar,#nnRoofTbl,#nnRoofOpen,#nnMatQty,#nnMkQty,#d3edit,#hint{display:none!important}'});
    const r=TH*Math.PI/180, C={x:30+5*Math.cos(r)-3.5*Math.sin(r), z:10+5*Math.sin(r)+3.5*Math.cos(r)};
    await p.evaluate(C=>{ T.theta=Math.PI*0.5; T.phi=0.35; T.r=9; T.tx=C.x; T.tz=C.z; T.rev=(T.rev|0)+1; try{ setTool('sel'); }catch(_){} if(!nnSheet1On()) nnSheet1Toggle(); },C);
    await p.waitForTimeout(1500);
    const sp=await p.evaluate(C=>{ const el=T.renderer.domElement,R=el.getBoundingClientRect(); const q=new THREE.Vector3(C.x,0.012,C.z).project(T.camera); return {x:R.left+(q.x*.5+.5)*R.width,y:R.top+(-q.y*.5+.5)*R.height}; },C);
    await p.mouse.click(sp.x,sp.y); await p.waitForTimeout(1200);
    const h=await p.evaluate(TH=>{ const H=T.scene.getObjectByName('nnSheet1HL'); if(!H) return {none:1};
      const ln=H.children.find(o=>o.isLineSegments); if(!ln) return {none:2}; const a=ln.geometry.attributes.position; let worst=0, n=0;
      for(let i=0;i+1<a.count;i+=2){ const dx=a.getX(i+1)-a.getX(i), dz=a.getZ(i+1)-a.getZ(i); if(Math.hypot(dx,dz)<0.05) continue;
        let r=((Math.atan2(dz,dx)*180/Math.PI-TH)%90+90)%90; if(r>45) r=90-r; worst=Math.max(worst,r); n++; }
      return {n, worst:+worst.toFixed(2)}; },TH);
    ok('③ 屋根'+TH+'度：1枚選択の光る枠が壁と平行・直角（0.5度以内）', h.n>0&&h.worst<=0.5, JSON.stringify(h));
    await p.evaluate(()=>{ try{ if(nnSheet1On()) nnSheet1Toggle(); }catch(_){} setTab('zu'); });
    await p.waitForTimeout(500);
  }
  /* ④ PDF：書き出す中身（新しい窓へ書く HTML）を受け取り、全体の寸法の文字を見る */
  await setRoof(30);
  const pdf=await p.evaluate(async()=>{ let H=''; const ow=window.open; window.open=function(){ return {document:{open(){},write(h){H+=h;},close(){}},focus(){},print(){},location:{}}; };
    try{ nnWariPDF(); }catch(e){ return {err:String(e)}; } finally{ window.open=ow; } await new Promise(r=>setTimeout(r,300));
    const T=H.replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/g,''); return {w18:/>18\.0 m</.test(T), h12:/>12\.0 m</.test(T), len:H.length}; });
  ok('④ 30度の屋根：PDFの割付図の全体寸法が 18.0m・12.0m（建物をまっすぐ描く）', pdf.w18&&pdf.h12, JSON.stringify(pdf));
  /* ⑤ 平面図PDF も同じ（§1576）：全体寸法 18.0m・12.0m、北の矢印は図を回したぶん（-30度）回っている */
  const plan=await p.evaluate(async()=>{ let H=''; const ow=window.open; window.open=function(){ return {document:{open(){},write(h){H+=h;},close(){}},focus(){},print(){},location:{}}; };
    try{ nnPlanPDF(); }catch(e){ return {err:String(e)}; } finally{ window.open=ow; } await new Promise(r=>setTimeout(r,300));
    const T=H.replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/g,''); const m=T.match(/<g transform="rotate\(([-0-9.]+) [0-9.]+ [0-9.]+\)"><circle/);
    /* 屋根の輪郭（ハッチの塗りの path）の線が、縦か横だけか（傾いていないか） */
    const pm=T.match(/<path d="(M[^"]+)"[^>]*fill="url\(#hh\)"/)||T.match(/<path d="(M[^"]+Z)"/);
    let tilt=null; if(pm){ const P=[...pm[1].matchAll(/([-0-9.]+)[ ,]([-0-9.]+)/g)].map(x=>[+x[1],+x[2]]); tilt=0;
      for(let i=0;i<P.length;i++){ const a=P[i], b=P[(i+1)%P.length]; const dx=b[0]-a[0], dy=b[1]-a[1]; if(Math.hypot(dx,dy)<1) continue;
        let g=Math.abs(Math.atan2(dy,dx)*180/Math.PI)%90; g=Math.min(g,90-g); tilt=Math.max(tilt,g); } }
    return {tilt:tilt==null?null:+tilt.toFixed(2), north:m?+m[1]:null}; });
  ok('⑤ 30度の屋根：平面図PDFの屋根の輪郭が紙の縦横にそろう（傾き0.5度以内）', plan.tilt!=null&&plan.tilt<=0.5, JSON.stringify(plan));
  ok('⑤ 平面図PDFの北の矢印は、図を回したぶん回っている（-30度）', plan.north!=null&&Math.abs(((plan.north+30)%360+360)%360)<0.6, JSON.stringify(plan));
  ok('ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
