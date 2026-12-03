// ★§1681 仕様・材料（スマホ）：単価のマス（押すと単価を入れられる）の押せる所が 行の高さいっぱい・左へ広い／押すと入力が出る／となりの札は取らない
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zairyo_toroku.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 const ok=(c,m,d)=>{ if(c) console.log('○',m); else { ng++; console.log('★NG',m,d||''); } };
 for(const dev of ['iPhone SE landscape','iPhone 13']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
  const r=await p.evaluate(()=>{ const e=document.querySelector('.mrow .rc.pr.pe'), row=e.closest('.mrow'); const er=e.getBoundingClientRect(), rr=row.getBoundingClientRect(), pr=e.querySelector('.price').getBoundingClientRect();
   const hit=(x,y)=>{ const h=document.elementFromPoint(x,y); return !!h&&(h===e||e.contains(h)); };
   // 単価の文字の 左30px（CSS）・行の上端の少し下・下端の少し上 を押してもそのマス
   const k=er.height/e.offsetHeight||1;
   return {left:hit(pr.left-30*k, pr.top+pr.height/2), top:hit(pr.left+pr.width/2, rr.top+2*k), bot:hit(pr.left+pr.width/2, rr.bottom-2*k), rowH:Math.round(rr.height), cellH:Math.round(er.height)}; });
  ok(r.left&&r.top&&r.bot, dev+' 単価の左30px・行の上下の端を押しても単価のマス', JSON.stringify(r));
  // 札（登録済・サイズ数など）があるマスは取らない
  await p.evaluate(()=>{ const x=[...document.querySelectorAll('.mrow .rc.tg')].find(x=>x.children.length&&x.nextElementSibling&&x.nextElementSibling.classList.contains('pe')); if(x) x.scrollIntoView({block:'center'}); }); await p.waitForTimeout(400);
  const t=await p.evaluate(()=>{ const tg=[...document.querySelectorAll('.mrow .rc.tg')].find(x=>x.children.length&&x.getBoundingClientRect().height>0&&x.getBoundingClientRect().top>0&&x.getBoundingClientRect().bottom<document.documentElement.clientHeight-80&&x.nextElementSibling&&x.nextElementSibling.classList.contains('pe')); if(!tg) return 'なし';
   const c=tg.lastElementChild.getBoundingClientRect(); const h=document.elementFromPoint(c.right-2,c.top+c.height/2); return h&&tg.contains(h)?'ok':'取られた '+(h&&h.className); });
  ok(t==='ok'||t==='なし', dev+' となりの札は取らない（'+t+'）', t);
  await p.evaluate(()=>{ const e=document.querySelector('.mrow .rc.pr.pe'); e.scrollIntoView({block:'center'}); }); await p.waitForTimeout(300);
  // 実際に 単価の文字の左20px をタップ → 入力欄が出る
  const bx=await p.evaluate(()=>{ const pr=document.querySelector('.mrow .rc.pr.pe .price').getBoundingClientRect(), e=document.querySelector('.mrow .rc.pr.pe'), k=e.getBoundingClientRect().height/e.offsetHeight||1; return {x:pr.left-20*k,y:pr.top+pr.height/2}; });
  await p.mouse.click(bx.x,bx.y); await p.waitForTimeout(500);
  const inp=await p.evaluate(()=>!!document.querySelector('.mrow .rc.pr.pe input'));
  ok(inp, dev+' 単価の左を押すと単価の入力欄が出る');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
