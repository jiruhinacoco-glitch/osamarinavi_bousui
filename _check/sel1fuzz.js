/* §1588 防水層の1枚選択：タップした所の1枚が光るか（取り違えの仲間探し・§1587）。
   見本の学校を真上から見て、平場・天端のあちこち（屋根ごとに決まった並びの点）をタップし、光った枠（線の点）の範囲が
   タップした点を含む（まわり 0.35m のゆとり）ことを、自分で投げた光線の当たり位置と突き合わせる。
   SEEDS=点の数（屋根ごと）・VENT=1 なら辺のまん中の壁から1m内側に脱気筒も置く。使い方: node _check/sel1fuzz.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html', NPT=+(process.env.SEEDS||8);
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
  await p.waitForFunction(()=>state.polys&&state.polys.length>5);
  if(process.env.VENT==='1') await p.evaluate(()=>{ const add=[]; state.polys.forEach(poly=>{ const P=poly.pts, N=P.length, s=state.scaleM||0.5;
      for(let i=0;i<N;i++){ const e=(poly.edges||[])[i]||{}; if(!(e.h>0)) continue; const A=P[i], B=P[(i+1)%N], L=Math.hypot(B.x-A.x,B.y-A.y); if(L*s<3) continue;
        let nx=-(B.y-A.y)/L, ny=(B.x-A.x)/L; const mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
        const inside=(x,y)=>{ let c=false; for(let a=0,j=N-1;a<N;j=a++){ const u=P[a], v=P[j]; if(((u.y>y)!==(v.y>y))&&x<(v.x-u.x)*(y-u.y)/(v.y-u.y)+u.x) c=!c; } return c; };
        if(!inside(mx+nx*0.5,my+ny*0.5)){ nx=-nx; ny=-ny; } add.push({p:'p3', x:+(mx+nx*(1.0/s)).toFixed(2), y:+(my+ny*(1.0/s)).toFixed(2), r:0}); } });
    state.parts=(state.parts||[]).concat(add); saveState(); });
  await p.evaluate(()=>setTab('d3'));
  await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:30000});
  await p.addStyleTag({content:'#d3pad,#nnQuickPad,#nnCondBar,#nnSkyBar,#nnAxisBar,#nnAxisGiz,#nnD3Card,#nnFocusBtn,#nnQuickBar,#nnRoofTbl,#nnRoofOpen,#nnMatQty,#nnMkQty,#d3edit,#hint,#nnRoofBox,#toolbar,#nnTbTabs,header{display:none!important}'});
  await p.waitForTimeout(2500);
  await p.evaluate(()=>{ try{ if(!nnSheet1On()) nnSheet1Toggle(); }catch(_){} });
  /* 屋根ごとに：平場の点（決まった並び）と、各辺の天端のまん中・1/4 */
  await p.evaluate(y=>{ window.__yaku=y; }, process.env.YAKU==='1');
  const targets=await p.evaluate(NPT=>{ const s=state.scaleM||0.5, out=[];
    let seed=7; const rnd=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
    state.polys.forEach((poly,pi)=>{ let sp=null; try{ sp=specOfPoly(poly); }catch(_){} if(!sp||sp.type!=='sheet') return;   /* 塗膜などの屋根にはシートが無い＝光らないのが正しい */
      const P=poly.pts, N=P.length; let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; P.forEach(q=>{x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);});
      const inside=(x,y)=>{ let c=false; for(let a=0,j=N-1;a<N;j=a++){ const u=P[a], v=P[j]; if(((u.y>y)!==(v.y>y))&&x<(v.x-u.x)*(y-u.y)/(v.y-u.y)+u.x) c=!c; } return c; };
      let n=0, guard=0; while(n<NPT&&guard++<500){ const x=x0+(x1-x0)*rnd(), y=y0+(y1-y0)*rnd(); if(!inside(x,y)) continue; out.push({pi, kind:'平場', x:x*s, z:y*s}); n++; }
      for(let i=0;i<N;i++){ const e=(poly.edges||[])[i]||{}; if(!(e.k==='para'&&e.h>0&&e.w>0)) continue; const A=P[i], B=P[(i+1)%N], L=Math.hypot(B.x-A.x,B.y-A.y); if(L*s<2) continue;
        let nx=-(B.y-A.y)/L, ny=(B.x-A.x)/L; const mx=(A.x+B.x)/2, my=(A.y+B.y)/2; if(!inside(mx+nx*0.5,my+ny*0.5)){ nx=-nx; ny=-ny; }
        [0.5,0.27].forEach(t=>{ const x=A.x+(B.x-A.x)*t, y=A.y+(B.y-A.y)*t, inw=(e.w/1000)/2/s; out.push({pi, kind:'天端', ei:i, x:(x+nx*inw)*s, z:(y+ny*inw)*s}); }); } });
    /* 役物（ドレン・脱気筒など）：その上をタップ → 役物まわりの防水層が光る（YAKU=1 のとき） */
    if(window.__yaku) (state.parts||[]).forEach((pt,k)=>{ const pi=state.polys.findIndex(q=>{ const P=q.pts, N=P.length; let c=false; for(let a=0,j=N-1;a<N;j=a++){ const u=P[a], v=P[j]; if(((u.y>pt.y)!==(v.y>pt.y))&&pt.x<(v.x-u.x)*(pt.y-u.y)/(v.y-u.y)+u.x) c=!c; } return c; });
      if(pi<0) return; let sp=null; try{ sp=specOfPoly(state.polys[pi]); }catch(_){} if(!sp||sp.type!=='sheet') return; const P=nnPartsLib().find(x=>x.id===pt.p)||{}, nm=P.name, ya=state.polys[pi].yaku&&state.polys[pi].yaku[nm]&&+state.polys[pi].yaku[nm].a>0;
      out.push({pi, kind:'役物', part:k, x:pt.x*s, z:pt.y*s, none:!(ya||+P.addM2>0)}); });   /* 面積の入っていない役物＝選べない（何も光らないのが正しい・§1589） */
    return out; },NPT);
  const bad=[]; let tried=0, skipped=0;
  for(const t of targets){
    /* 真上から見る（カメラは地面の高さを見る作りなので、その屋根の上に高く置く） */
    await p.evaluate(t=>{ T.theta=Math.PI/2; T.phi=0.16; T.r=60; T.tx=t.x; T.tz=t.z; T.rev=(T.rev|0)+1; window.__q=null; window.__n=0; },t);
    /* カメラは目的の位置へゆっくり移る。止まるまで条件で待つ（途中でタップすると、別の場所を押したことになる） */
    await p.waitForFunction(()=>{ try{ const q=T.camera.getWorldPosition(new THREE.Vector3()).toArray().map(v=>v.toFixed(3)).join(','); if(window.__q===q){ window.__n=(window.__n|0)+1; } else { window.__q=q; window.__n=0; } return (window.__n|0)>=6; }catch(_){ return false; } },null,{timeout:15000,polling:60}).catch(()=>{});
    const sp=await p.evaluate(t=>{ const el=T.renderer.domElement,R=el.getBoundingClientRect();
      /* その点の、いちばん上の屋根の本体の面（上から光線） */
      const own=[]; T.group.traverse(o=>{ if(!o.isMesh||!o.visible) return; if(t.kind==='役物'){ let q=o; while(q&&!(q.userData&&q.userData.partIdx!=null)) q=q.parent; if(q&&q.userData.partIdx===t.part) own.push(o); } else if(o.userData&&o.userData.nnRoofOwner===t.pi) own.push(o); });
      const rc=new THREE.Raycaster(); rc.set(new THREE.Vector3(t.x,60,t.z),new THREE.Vector3(0,-1,0)); const h=rc.intersectObjects(own,false)[0]; if(!h) return null;
      const q=h.point.clone().project(T.camera), x=R.left+(q.x*.5+.5)*R.width, y=R.top+(-q.y*.5+.5)*R.height;
      /* カメラから見て最初に当たる物が その面か（役物などに隠れていれば試さない） */
      const rc2=new THREE.Raycaster(); rc2.setFromCamera(new THREE.Vector2(q.x,q.y),T.camera); const all=rc2.intersectObjects(T.group.children,true).filter(z=>z.object.isMesh&&z.object.visible&&!(z.object.userData&&z.object.userData.pick)&&!/nnSheet1HL/.test(z.object.parent&&z.object.parent.name||''));
      if(!all.length||all[0].point.distanceTo(h.point)>0.05) return {skip:1};
      const top=document.elementFromPoint(x,y); if(top!==el) return {skip:1};   /* 寸法・番号ピンなどの札が上に重なっている所は試さない（3Dに届かない） */
      return {x,y,w:[h.point.x,h.point.y,h.point.z]}; },t);
    if(!sp||sp.skip){ skipped++; continue; }
    await p.mouse.click(sp.x,sp.y); await p.waitForTimeout(700);
    const r=await p.evaluate(w=>{ const H=T.scene.getObjectByName('nnSheet1HL'); if(!H) return {none:1}; let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      H.traverse(o=>{ if(o.isLineSegments||o.isMesh){ const a=o.geometry&&o.geometry.attributes.position; if(!a) return; for(let i=0;i<a.count;i++){ x0=Math.min(x0,a.getX(i)); x1=Math.max(x1,a.getX(i)); z0=Math.min(z0,a.getZ(i)); z1=Math.max(z1,a.getZ(i)); } } });
      const g=0.35; return {inside:w[0]>=x0-g&&w[0]<=x1+g&&w[2]>=z0-g&&w[2]<=z1+g, box:[x0,x1,z0,z1].map(v=>+v.toFixed(2))}; },sp.w);
    tried++;
    if(t.none){ if(!r.none) bad.push(t.kind+' '+t.part+' （面積なし）@('+sp.w[0].toFixed(2)+','+sp.w[2].toFixed(2)+') → 選べないのに光っている x'+r.box[0]+'〜'+r.box[1]+' z'+r.box[2]+'〜'+r.box[3]); }
    else if(r.none||!r.inside) bad.push((t.kind+' '+t.pi+(t.ei!=null?(' 辺'+(t.ei+1)):'')+' @('+sp.w[0].toFixed(2)+','+sp.w[2].toFixed(2)+') → '+(r.none?'光らない':'光った範囲 x'+r.box[0]+'〜'+r.box[1]+' z'+r.box[2]+'〜'+r.box[3])));
    await p.evaluate(()=>{ try{ const x=[...document.querySelectorAll('button')].find(b=>b.offsetWidth&&b.textContent.trim()==='✕'&&b.closest('[class*=card],[id*=Sheet1],[id*=sel]')); if(x) x.click(); }catch(_){} });
  }
  const msgs=bad.filter(x=>typeof x==='string');
  ok('タップした点を、光った1枚が含む（'+tried+'点・隠れて試さない '+skipped+'点）', msgs.length===0&&tried>=10, msgs.slice(0,8).join(' ／ ')+(msgs.length>8?' …ほか'+(msgs.length-8):''));
  ok('ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
