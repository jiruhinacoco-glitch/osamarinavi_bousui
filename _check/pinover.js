/* §1594 3Dの屋根の番号の丸どうしが重ならないか（見本の学校・スマホたて／よこ・PC）。
   スマホたてで ①と④が 6×5px 重なっていた。丸（.rp > b）の画面上の四角を測り、2px より深く重なる組を数える。
   よこ向きは2つとも画面の上の端にあり、上へ逃がすと上の帯に隠れるので「逃がさない」のが正しい＝よこは数えない（記録のため表示だけ）。
   使い方: node _check/pinover.js [ファイル名]（直す前の版は スマホたて で★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html'; const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+JSON.stringify(ex):''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const [w,h,ph,lab,must] of [[1400,900,0,'PC',1],[393,852,1,'スマホたて',1],[852,393,1,'スマホよこ',0]]){
    const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:ph?2:1,isMobile:!!ph,hasTouch:!!ph}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://127.0.0.1:8899/'+F); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)()); await p.evaluate(()=>setTab('d3'));
    await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:30000});
    /* 丸の位置が止まるまで条件で待つ（カメラが動いているあいだは置き直される） */
    await p.waitForFunction(()=>{ const k=[...document.querySelectorAll('#nnRoofPins .rp > b')].map(e=>{const r=e.getBoundingClientRect(); return r.left.toFixed(0)+','+r.top.toFixed(0);}).join('|'); if(window.__pk===k) window.__pn=(window.__pn|0)+1; else { window.__pk=k; window.__pn=0; } return k.length>0&&window.__pn>=8; },null,{timeout:20000,polling:100}).catch(()=>{});
    const r=await p.evaluate(()=>{ const B=[...document.querySelectorAll('#nnRoofPins .rp > b')].filter(e=>getComputedStyle(e.parentElement).display!=='none').map(e=>({t:e.textContent.trim(),r:e.getBoundingClientRect()})).filter(q=>q.r.width>0);
      const ov=[]; for(let i=0;i<B.length;i++) for(let j=i+1;j<B.length;j++){ const a=B[i].r,c=B[j].r; const ix=Math.min(a.right,c.right)-Math.max(a.left,c.left), iy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top); if(ix>2&&iy>2) ov.push(B[i].t+'×'+B[j].t+' '+Math.round(ix)+'x'+Math.round(iy)); }
      /* ★§1622 建物に隠れたピンは出さない（data-occ）。見えている数＋隠れた数＝8 を数える（前は「8個とも見える」だった＝テストが古い） */
      const occ=[...document.querySelectorAll('#nnRoofPins .rp[data-occ="1"]')].length;
      return {n:B.length, occ, ov}; });
    if(must) ok(lab+'：番号の丸どうしが重ならない（見える'+r.n+'個＋建物に隠れた'+r.occ+'個）', r.n+r.occ>=8&&r.ov.length===0, r.ov);
    else RES.push('・'+lab+'（画面の上の端なので逃がさない）：重なり '+(r.ov.join(',')||'なし'));
    ok(lab+'：ページのエラーなし', errs.length===0, errs.slice(0,2));
    await p.close();
  }
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
