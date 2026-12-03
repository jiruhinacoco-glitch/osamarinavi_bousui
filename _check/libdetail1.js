// ★§1684 ライブラリ（スマホ横向き）：詳細を開くと上の検索・絞り込みが隠れて詳細が広く見える／一覧へ戻ると出る／「転用 ◯回」が言葉の途中で折れない
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'library.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 const ok=(c,m,d)=>{ if(c) console.log('○',m); else { ng++; console.log('★NG',m,d||''); } };
 for(const dev of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const land=dev.includes('landscape');
  const bb=await p.locator('.l3go').first().boundingBox(); await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2); await p.waitForTimeout(1000);
  const d=await p.evaluate(()=>{ const bar=document.getElementById('nnLibBar'); const h=document.querySelector('.dhead').getBoundingClientRect(); const src=document.querySelector('.dhead .src');
   // 「転用」の2文字が同じ行か（1文字ずつの位置で見る）
   const w=document.createTreeWalker(src,NodeFilter.SHOW_TEXT); let n, tops=null; while((n=w.nextNode())){ const i=n.nodeValue.indexOf('転用'); if(i>=0){ const r=document.createRange(); r.setStart(n,i); r.setEnd(n,i+1); const a=r.getBoundingClientRect().top; r.setStart(n,i+1); r.setEnd(n,i+2); tops=[a,r.getBoundingClientRect().top]; break; } }
   return {bar:bar.getBoundingClientRect().height>0&&getComputedStyle(bar).display!=='none', top:Math.round(h.top), same:tops&&Math.abs(tops[0]-tops[1])<3}; });
  if(land) ok(!d.bar&&d.top<90, dev+' 詳細を開くと検索・絞り込みが隠れ、詳細が上から始まる（題名の箱の上端 '+d.top+'px）', JSON.stringify(d));
  else ok(d.bar, dev+' たて向きは今までどおり検索が出ている');
  ok(d.same, dev+' 「転用」が言葉の途中で折れない');
  await p.locator('.back-list').click(); await p.waitForTimeout(800);
  const back=await p.evaluate(()=>{ const bar=document.getElementById('nnLibBar'); return bar.getBoundingClientRect().height>0&&getComputedStyle(bar).display!=='none'; });
  ok(back, dev+' 一覧へ戻ると検索・絞り込みがまた出る');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
