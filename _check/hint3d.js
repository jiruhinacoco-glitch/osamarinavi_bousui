/* §1566 図面・積算：3D画面に平面図の案内（#hint「指を置くと赤い照準…」）が出て、
   左下の ✥（動かす丸）・材料の札と重なっていた（スマホだけ）。3Dでは出さない／平面図へ戻ったら出る。
   使い方: node _check/hint3d.js [ファイル名]（PC と スマホ の両方を見る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const PH of [false,true]){
    const ctx=await b.newContext(PH?{viewport:{width:393,height:852},isMobile:true,hasTouch:true}:{viewport:{width:1600,height:900}});
    const p=await ctx.newPage();
    if(PH)await p.addInitScript(()=>{try{Object.defineProperty(screen,'width',{get:()=>393});Object.defineProperty(screen,'height',{get:()=>852});}catch(e){}});
    const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
    await p.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:10000});
    await p.evaluate(()=>setTool('draw'));
    const shown=()=>p.evaluate(()=>{const h=document.getElementById('hint');if(!h)return false;const q=h.getBoundingClientRect();return getComputedStyle(h).display!=='none'&&q.width>0;});
    const L=PH?'スマホ':'PC';
    ok(L+' 平面図（描く）では案内が出る', await shown());
    await p.evaluate(()=>setTab('d3'));
    await p.waitForFunction(()=>typeof tab!=='undefined'&&tab==='d3');
    await p.evaluate(()=>{ try{ setTool('draw'); }catch(_){} try{ updateHint(); }catch(_){} });
    await p.waitForTimeout(300);
    ok(L+' 3Dでは平面図の案内を出さない', !(await shown()));
    /* 出ていたら、何と重なるか（✥・材料の札） */
    const hit=await p.evaluate(()=>{const h=document.getElementById('hint');const a=h.getBoundingClientRect();if(getComputedStyle(h).display==='none'||!a.width)return '';
      return ['nnQuickPad','nnMatQty'].filter(id=>{const e=document.getElementById(id);if(!e||!e.offsetWidth)return false;const q=e.getBoundingClientRect();
        return Math.min(a.right,q.right)-Math.max(a.left,q.left)>4&&Math.min(a.bottom,q.bottom)-Math.max(a.top,q.top)>4;}).join(',');});
    ok(L+' 3Dで案内が ✥・材料の札と重ならない', !hit, hit);
    await p.evaluate(()=>setTab('plan'));
    await p.waitForFunction(()=>tab==='plan');
    await p.evaluate(()=>{ setTool('draw'); });
    await p.waitForTimeout(300);
    ok(L+' 平面図へ戻ると案内がまた出る', await shown());
    ok(L+' ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
    await ctx.close();
  }
  await b.close();
  console.log(R.join('\n'));
})();
