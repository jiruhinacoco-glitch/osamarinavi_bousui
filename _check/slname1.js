// §1670 スマホのツールバー：名前（.nnSLt）を付けたボタンは、名前がちゃんと見えているか（役物🔩だけ名前が消えていた）
// 使い方: node _check/slname1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  for(const c of ['kaku','sentaku','kakou','sakujo','secchi','hyouji','miru']){
   const r=await p.evaluate(c=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); try{ setTab('zu'); nnTbCat(c); }catch(e){}
     return new Promise(res=>setTimeout(()=>{ const bad=[]; document.querySelectorAll('#toolbar [data-sl]').forEach(e=>{ const r=e.getBoundingClientRect(); if(!r.width) return;
       const sp=e.querySelector(':scope > .nnSLt'); if(sp&&getComputedStyle(sp).display==='none') bad.push(e.id); }); res(bad); },500)); },c);
   if(r.length){ ng++; console.log('★NG '+dev+' '+c+' 名前が消えている: '+r.join(',')); }
  }
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
