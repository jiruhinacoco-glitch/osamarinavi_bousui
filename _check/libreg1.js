// ★§1685 ライブラリ（スマホ）：「＋ 納まりを登録」の窓で 入力欄が窓の右へはみ出さない／「登録する」がナビに隠れず押せる
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'library.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 const ok=(c,m,d)=>{ if(c) console.log('○',m); else { ng++; console.log('★NG',m,d||''); } };
 for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const bb=await p.locator('text=納まりを登録').first().boundingBox(); await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2); await p.waitForTimeout(1000);
  const r=await p.evaluate(()=>{ const mb=document.getElementById('modalBody'), card=mb.getBoundingClientRect(); const over=[...mb.querySelectorAll('input,select,textarea')].filter(e=>e.getBoundingClientRect().right>card.right-1).map(e=>e.id+':'+Math.round(e.getBoundingClientRect().right-card.right)+'px');
   const go=[...mb.querySelectorAll('button')].find(e=>/登録する/.test(e.textContent)); go.scrollIntoView({block:'nearest'}); const g=go.getBoundingClientRect(); const h=document.elementFromPoint(g.left+g.width/2,g.top+g.height/2);
   return {over, hit:!!h&&(h===go||go.contains(h)), on:h?(h.id||h.className||h.tagName).toString().slice(0,20):'-'}; });
  ok(r.over.length===0, dev+' 入力欄が窓の右へはみ出さない', r.over.join(' '));
  ok(r.hit, dev+' 「登録する」が押せる（上に何もない）', '上に '+r.on);
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
