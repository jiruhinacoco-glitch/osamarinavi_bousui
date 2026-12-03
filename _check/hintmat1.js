// ★§1683 図面・積算（スマホ横向き）：道具の説明（#hint）が 材料の箱・提案書・積算・図形へ に重ならない（最後の行が隠れない）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); setTab('zu'); try{nnFitView();}catch(e){} draw(); });
  await p.waitForTimeout(1200);
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('.tbtab')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.textContent.trim()));
  for(const t of tabs){ await p.evaluate(t=>{ [...document.querySelectorAll('.tbtab')].find(x=>x.textContent.trim()===t).click(); },t); await p.waitForTimeout(500);
   const r=await p.evaluate(()=>{ const h=document.getElementById('hint'); if(!h) return ''; const cs=getComputedStyle(h); const a=h.getBoundingClientRect(); if(cs.display==='none'||+cs.opacity<0.5||a.height<4||!h.textContent.trim()) return '';
    const out=[]; ['nnMatQty','nnDocBtn','nnSideBtn','nnGoShape','navShowTab'].forEach(id=>{ const e=document.getElementById(id); if(!e) return; const c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden') return; const r=e.getBoundingClientRect(); if(r.width<2) return;
     const ox=Math.min(a.right,r.right)-Math.max(a.left,r.left), oy=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top); if(ox>2&&oy>2) out.push(id+'に'+Math.round(oy)+'px'); });
    if(a.top<0) out.push('上へはみ出し'); return out.join(' '); });
   if(r){ ng++; console.log('★NG',dev,t,'説明が',r,'重なる'); } }
  console.log('…',dev,tabs.length+'タブ見た');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
