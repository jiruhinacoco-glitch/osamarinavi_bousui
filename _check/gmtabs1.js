// §1722 現場マップ（スマホ）：現場一覧の札4つ（すべて／見積済／施工中／完成済）が、どれを選んでも1行に収まるか
// 使い方: node _check/gmtabs1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'genba_map_v36.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['Galaxy S8','iPhone 8','iPhone 13','iPhone 13 landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 await p.evaluate(()=>document.getElementById('panelBtn').click());await p.waitForTimeout(1000);
 for(let k=0;k<4;k++){
  await p.evaluate(k=>document.querySelectorAll('#tabs .tab')[k].click(),k);await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const t=[...document.querySelectorAll('#tabs .tab')];const on=t.find(x=>x.classList.contains('on'));return {rows:new Set(t.map(x=>Math.round(x.getBoundingClientRect().top))).size,on:on?on.textContent.trim():''};});
  const ok=r.rows===1;if(!ok)ng++;
  console.log(ok?'○':'★NG',dn,'「'+r.on+'」を選んだとき '+r.rows+'行');}
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
