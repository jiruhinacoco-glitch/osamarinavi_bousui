// ★§1687 現場マップ（スマホ）：新規登録の窓の ✕ と「住所を検索して登録」が、横向きでもめくって押せる（ナビに隠れない）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'genba_map_v36.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape','iPhone 13 landscape']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const s=document.getElementById('setup'); if(s) s.style.display='none'; const m=document.getElementById('regModal'); m.style.display='flex';
   const out=[]; ['regSave','regClose'].forEach(id=>{ const go=document.getElementById(id); go.scrollIntoView({block:'nearest'}); const g=go.getBoundingClientRect(); const h=document.elementFromPoint(g.left+g.width/2,g.top+g.height/2); if(!(h&&(h===go||go.contains(h)))) out.push(id+'←'+(h?(h.id||h.tagName):'画面の外')); });
   return out.join(' , '); });
  if(r){ ng++; console.log('★NG',dev,'押せない',r); } else console.log('○',dev,'✕ と 登録 の両方が押せる');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
