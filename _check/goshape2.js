/* §1595 平面図の右はしの「⌖ 図形へ」が、開いている屋根の表（#nnRoofTbl）の下に隠れない（PC 1400×900・1280×720／見本の学校）。
   ボタンの四角と表の四角が重ならない＋ボタンのまん中を押すとボタンに当たる。直す前の版は 1400×900 で★NG。使い方: node _check/goshape2.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html'; const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+JSON.stringify(ex):''));
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const [w,h] of [[1400,900],[1280,720]]){ const p=await b.newPage({viewport:{width:w,height:h}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://127.0.0.1:8899/'+F); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)()); await p.evaluate(()=>setTab('zu'));
    await p.waitForFunction(()=>{ const g=document.getElementById('nnGoShape'); return g&&g.classList.contains('on'); },null,{timeout:8000}).catch(()=>{});
    await p.waitForTimeout(900);   /* よける処理は 0.4 秒ごと */
    const r=await p.evaluate(()=>{ const g=document.getElementById('nnGoShape'), t=document.getElementById('nnRoofTbl'); if(!g||!g.classList.contains('on')) return {none:1};
      const R=g.getBoundingClientRect(), Q=t&&t.offsetParent?t.getBoundingClientRect():null;
      const ov=!!Q&&R.right>Q.left&&R.left<Q.right&&R.bottom>Q.top&&R.top<Q.bottom;
      const e=document.elementFromPoint((R.left+R.right)/2,(R.top+R.bottom)/2);
      return {ov, hit:!!e&&(e===g||g.contains(e)), go:[R.top,R.bottom].map(Math.round), tbl:Q?[Q.top,Q.bottom].map(Math.round):null, inView:R.bottom<=innerHeight&&R.top>=0}; });
    if(r.none){ ok(w+'×'+h+'：図形へボタンが出る',false,r); }
    else ok(w+'×'+h+'：「⌖ 図形へ」が屋根の表に隠れない・押せる・画面の中',!r.ov&&r.hit&&r.inView,r);
    ok(w+'×'+h+'：ページのエラーなし',errs.length===0,errs.slice(0,2)); await p.close(); }
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0); })();
