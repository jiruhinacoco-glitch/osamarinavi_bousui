// §1672 仕様・材料（スマホ）：材料一覧をいちばん下までめくったとき、最後の材料が下のナビの絵に隠れていないか
// 使い方: node _check/listpad1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zairyo_toroku.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
  const r=await p.evaluate(async()=>{ const L=document.getElementById('list'); L.scrollTop=1e7; await new Promise(r=>setTimeout(r,400));
    const rows=[...L.querySelectorAll('*')].filter(e=>e.children.length&&e.getBoundingClientRect().height>8); let last=0; rows.forEach(e=>{ const r=e.getBoundingClientRect(); if(r.bottom>last) last=r.bottom; });
    const lb=L.getBoundingClientRect().bottom; let top=1e9; document.querySelectorAll('#nav img').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.height&&r.top<top) top=r.top; });
    return {last:Math.min(last,lb),top}; });
  const ok=r.last<=r.top+1; if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' 最後の材料の下端'+Math.round(r.last)+' ／ ナビの絵の上端'+Math.round(r.top));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
