/* §1593 3D：2本目の指が「辺」（選択ツール）・どこか（範囲ツール）に乗っても、ピンチ（拡大縮小）が効くか。
   §1592（面のドラッグが2本目の指で始まる）と同じ形が、辺・頂点のドラッグと範囲選択にもあった。
   1本目＝何もない空・2本目＝辺の上（選択）／屋根の上（範囲）。広げたらカメラの距離 T.r が 0.9 倍未満になること。
   使い方: node _check/pinch3.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html'; const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+JSON.stringify(ex):''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+F); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  await p.evaluate(()=>loadSample()); await p.evaluate(()=>setTab('d3'));
  await p.waitForFunction(()=>typeof T!=='undefined'&&T&&T.group&&T.group.children.length>0,{timeout:25000}); await p.waitForTimeout(1500);
  const cdp=await p.context().newCDPSession(p);
  await p.addStyleTag({content:'#nnRoofPins{display:none!important}'});   /* 屋根の番号ピン（ボタン）は3Dの上の札。あとから出てきて指を受け取るので隠す（ピンの上でピンチが効かないのは正しい） */
  await p.evaluate(()=>{
    window.__el=()=>T.renderer.domElement;
    window.__mk=(t,id,x,y)=>__el().dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));
  });
  for(const [tool,lab] of [['sel','選択ツール：2本目が辺の上'],['rect','範囲ツール：2本目が屋根の上']]){
    await p.evaluate(t=>{ setTool('none'); setTool(t,1); },tool); await p.waitForTimeout(300);
    /* 1本目＝空（何も当たらない所）・2本目＝辺の上（選択）／屋根の面（範囲）。画面を細かく走査して探す（自分で光線を投げる） */
    const pos=await p.evaluate(tool=>{ const R=T.renderer.domElement.getBoundingClientRect(); let empty=null, on=null;
      const hitAt=(x,y)=>{ const rc=new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((x-R.left)/R.width*2-1,-((y-R.top)/R.height)*2+1),T.camera); return rc.intersectObjects(T.group.children,true).find(h=>h.face&&h.object.visible&&!(h.object.userData&&h.object.userData.pick)); };
      for(let y=R.top+120;y<R.bottom-140&&(!empty||!on);y+=6) for(let x=R.left+40;x<R.right-80&&(!empty||!on);x+=6){
        const top=document.elementFromPoint(x,y); if(top!==T.renderer.domElement) continue;
        const h=hitAt(x,y);
        if(!empty&&!h) empty={x,y};
        if(!on&&h&&(tool==='sel'?!!nnD3EdgeAt(x,y):h.object.userData&&h.object.userData.nnRoofOwner!=null)) on={x,y}; }
      return {empty,on}; },tool);
    if(!pos.empty||!pos.on){ ok(lab+' の指の置き場所が見つかる',false,pos); continue; }
    const r0=await p.evaluate(()=>T.r), g0=await p.evaluate(()=>JSON.stringify(state.polys.map(q=>q.pts))+JSON.stringify(state.polys.map(q=>q.lv)));
    /* 本物の指（ブラウザの機能で2本の指を順に置く）。作り物の PointerEvent だと setPointerCapture が失敗して、ドラッグが始まらず検査にならない */
    const a=pos.empty, c=pos.on, mx=(a.x+c.x)/2, my=(a.y+c.y)/2, ux=(c.x-a.x)/2, uy=(c.y-a.y)/2;
    const P=k=>[{x:mx-ux*k,y:my-uy*k,id:1},{x:mx+ux*k,y:my+uy*k,id:2}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1}]}); await p.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:P(1)}); await p.waitForTimeout(60);
    for(let i=1;i<=10;i++){ const k=1-i*0.06; await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:P(1/k)}); await p.waitForTimeout(25); }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForTimeout(300);
    const r1=await p.evaluate(()=>T.r);
    ok(lab+' でも、広げると拡大する',r1<r0*0.9,{r0:+r0.toFixed(3),r1:+r1.toFixed(3),pos});
    const g1=await p.evaluate(()=>JSON.stringify(state.polys.map(q=>q.pts))+JSON.stringify(state.polys.map(q=>q.lv)));
    ok(lab+' でも、図面（点・高さ）は動かない',g1===g0,g1===g0?undefined:'変わった');
  }
  ok('ページのエラーなし',errs.length===0,errs.slice(0,2));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
