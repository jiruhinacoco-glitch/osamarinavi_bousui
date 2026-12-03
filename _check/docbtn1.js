// ★§1678 小さいスマホで「📑 提案書・見積」(#nnDocBtn) が 工程の帯・材料の箱にかぶらない／画面の外へ出ない
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const [dev,tb] of [['iPhone SE','zu'],['iPhone SE','d3'],['iPhone SE landscape','d3'],['iPhone 13 landscape','d3']]){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(tb=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); setTab(tb); try{nnFitView();}catch(e){} draw(); },tb);
  await p.waitForFunction(()=>document.getElementById('nnDocBtn')&&document.getElementById('nnDocBtn').getBoundingClientRect().width>0,null,{timeout:8000});
  await p.waitForTimeout(tb==='d3'?3500:800);
  const r=await p.evaluate(()=>{ const vis=id=>{const e=document.getElementById(id); if(!e) return null; const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') return null; const r=e.getBoundingClientRect(); return r.width>2?r:null;};
   const d=vis('nnDocBtn'), out=[]; if(!d) return 'ボタンなし'; const vw=document.documentElement.clientWidth;
   if(d.left<0||d.right>vw) out.push('画面の外 left='+Math.round(d.left));
   ['nnMatQty','nnMkQty','nnSideBtn','navShowTab'].forEach(id=>{ const c=vis(id); if(!c) return; const ox=Math.min(d.right,c.right)-Math.max(d.left,c.left), oy=Math.min(d.bottom,c.bottom)-Math.max(d.top,c.top); if(ox>1&&oy>1) out.push(id+'に'+Math.round(ox)+'x'+Math.round(oy)+'かぶり'); });
   return out.join(' / '); });
  if(r){ ng++; console.log('★NG',dev,tb,r); } else console.log('○',dev,tb,'かぶりなし・画面内');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶOK'); })();
