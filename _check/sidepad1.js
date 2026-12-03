// §1673 スマホ：「積算・設定」をいちばん下までめくったとき、最後の中身が右下の▲に隠れていないか
// 使い方: node _check/sidepad1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage(); 
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); setTab('zu'); draw(); });
  await p.click('#nnSideBtn'); await p.waitForFunction(()=>document.getElementById('side').classList.contains('open'));
  await p.waitForTimeout(600);
  const r=await p.evaluate(async()=>{ const S=document.getElementById('side'); for(let i=0;i<4;i++){ S.scrollTop=1e6; await new Promise(r=>setTimeout(r,300)); }
    const t=document.getElementById('navShowTab').getBoundingClientRect(); let lb=0;
    S.querySelectorAll('*').forEach(e=>{ const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); if(r.width&&r.height&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.bottom>lb&&r.bottom<=S.getBoundingClientRect().bottom+1) lb=r.bottom; });
    return {lb, tt:t.top}; });
  const ok=r.lb<=r.tt+1; if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' 中身の下端'+Math.round(r.lb)+' ／ ▲の上端'+Math.round(r.tt));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
