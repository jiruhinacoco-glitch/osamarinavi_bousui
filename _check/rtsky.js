/* §1567 図面・積算（PC・3D）：屋根の表（#nnRoofTbl）が「光」の帯（#nnSkyBar：光・工程・外壁・仕上げの1枚・⇔寸法）を覆い、
   1280px では 夕・保護塗料・工程・外壁…が押せなかった。帯のどのボタンも表の下に隠れない／表は右の操作パッドにも重ならない。
   使い方: node _check/rtsky.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const W of [1280,1440,1600,1920]){
    const p=await b.newPage({viewport:{width:W,height:900}});
    const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
    await p.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:10000});
    await p.evaluate(()=>setTab('d3'));
    await p.waitForFunction(()=>{const t=document.getElementById('nnRoofTbl'),s=document.getElementById('nnSkyBar');return t&&t.offsetWidth>0&&s&&s.offsetWidth>0;},null,{timeout:15000});
    await p.waitForTimeout(1500);   /* 表は0.7秒ごとに置き直される。2回ぶん待つ */
    const g=await p.evaluate(()=>{
      const t=document.getElementById('nnRoofTbl'), s=document.getElementById('nnSkyBar'), pad=document.getElementById('d3pad');
      const hid=[...s.querySelectorAll('button,select,input')].filter(e=>e.offsetWidth>0).filter(e=>{const q=e.getBoundingClientRect();
        const h=document.elementFromPoint((q.left+q.right)/2,(q.top+q.bottom)/2); return h&&t.contains(h);}).map(e=>(e.innerText||e.value||e.className).trim().slice(0,8));
      const T=t.getBoundingClientRect(), P=pad&&pad.offsetWidth?pad.getBoundingClientRect():null;
      const padHit=P&&Math.min(T.right,P.right)-Math.max(T.left,P.left)>2&&Math.min(T.bottom,P.bottom)-Math.max(T.top,P.top)>2;
      return {hid, padHit, tb:Math.round(T.bottom), H:document.documentElement.clientHeight};
    });
    ok(W+'px 光の帯のボタンが屋根の表に隠れない', g.hid.length===0, g.hid.join(','));
    ok(W+'px 屋根の表が右の操作パッドに重ならない', !g.padHit);
    ok(W+'px 屋根の表が画面の下にはみ出さない', g.tb<=g.H, g.tb+'/'+g.H);
    ok(W+'px ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
    await p.close();
  }
  await b.close();
  console.log(R.join('\n'));
})();
