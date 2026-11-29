/* §1566 図面・積算（PC）：3Dの左下で「▶工程ごとに見る：作り方…」の帯（#nnMkQty）が、
   何も選んでいないときの案内カード（#d3edit「選択を押してから…」）の最後の行にかぶって読めなかった。
   1280/1440/1600px で 重ならない・帯が画面の右へはみ出さない・✥（動かす丸）とも重ならない。
   使い方: node _check/mkchip.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const W of [1280,1440,1600]){
    const p=await b.newPage({viewport:{width:W,height:900}});
    const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
    await p.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:10000});
    await p.evaluate(()=>setTab('d3'));
    await p.waitForFunction(()=>{const e=document.getElementById('nnMkQty');return e&&e.offsetWidth>0;},null,{timeout:15000});
    const g=await p.evaluate(()=>{
      const r=id=>{const e=document.getElementById(id);if(!e||!e.offsetWidth||getComputedStyle(e).display==='none')return null;return e.getBoundingClientRect();};
      const hit=(a,c)=>a&&c&&Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2;
      const m=r('nnMkQty'), d=r('d3edit'), q=r('nnQuickPad'), w=document.getElementById('three-wrap').getBoundingClientRect();
      return {d:!!d, dm:hit(d,m), qm:hit(q,m), out:m?Math.round(m.right-w.right):0};
    });
    ok(W+'px 案内カードが出ている（前提）', g.d);
    ok(W+'px 工程の帯が案内カードに重ならない', !g.dm);
    ok(W+'px 工程の帯が ✥ と重ならない', !g.qm);
    ok(W+'px 工程の帯が右へはみ出さない', g.out<=0, g.out);
    ok(W+'px ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
    await p.close();
  }
  await b.close();
  console.log(R.join('\n'));
})();
