/* ★§2058 元請別受注の「表／年ごと」を押したとき、ほかの枠（請求記録など）が一瞬も映らないこと。
   押してから30コマのあいだ、見えている枠を毎コマ記録して、元請別以外が見えたら★NG。直す前の版は★NG。
   使い方：node _check/motoflash.js [ページ]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
(async()=>{const b=await chromium.launch(); const errs=[];
const c=await b.newContext({viewport:{width:1500,height:900},screen:{width:1920,height:1080}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(1500);
await p.evaluate(()=>{ try{ localStorage.removeItem('nn_moto_view_v1'); }catch(_){ } showView('dash'); }); await p.waitForTimeout(1200);
await p.locator('text=元請別受注').first().click(); await p.waitForTimeout(800);
for(const [btn,want] of [['年ごと','.myr-tbl'],['表','.moto-tbl:not(.myr-tbl)']]){
  const seen=await p.evaluate(async([btn])=>{ const out=new Set(); const vis=()=>[...document.querySelectorAll('#dashboard .dpanel,#dashboard .nn-xpanel')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden';}).map(e=>e.dataset.panelId||'?');
    const b=[...document.querySelectorAll('#dashboard .motab button')].find(x=>x.textContent.trim()===btn); b.click(); vis().forEach(x=>out.add(x));
    for(let i=0;i<30;i++){ await new Promise(r=>requestAnimationFrame(r)); vis().forEach(x=>out.add(x)); } return [...out]; },[btn]);
  const other=seen.filter(x=>x!=='moto');
  ok(!other.length,`「${btn}」を押したあと30コマ、見えた枠は元請別だけ（見えた枠：${seen.join(',')}）`);
  ok(await p.locator('#dashboard '+want).count()>0,`「${btn}」の中身に切り替わった`);
}
ok(!errs.length,'JSエラーなし'+(errs.length?'：'+errs[0].slice(0,100):''));
console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close(); process.exit(ng?1:0); })();
