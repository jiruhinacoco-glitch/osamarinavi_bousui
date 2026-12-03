// §1669 スマホで「⌖ 図形へ」が図面のまん中（屋根の番号の上）に重ならず、▲の丸のすぐ上に小さく出るか
// 使い方: node _check/goshape1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); draw(); setTab('zu'); });
  await p.waitForFunction(()=>{const g=document.getElementById('nnGoShape'); return g&&g.classList.contains('on');},null,{timeout:5000}).catch(()=>{});
  await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{ const g=document.getElementById('nnGoShape').getBoundingClientRect(), t=document.getElementById('navShowTab').getBoundingClientRect();
   return {gt:g.top,gb:g.bottom,gh:g.height,gr:g.right,tt:t.top,tl:t.left,tr:t.right}; });
  const above=r.gb<=r.tt && r.tt-r.gb<=16, small=r.gh<=30, right=Math.abs(r.gr-r.tr)<=6;
  const ok=above&&small&&right; if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' 図形へ: 下端'+Math.round(r.gb)+' ▲上端'+Math.round(r.tt)+' 高さ'+Math.round(r.gh)+' 右端'+Math.round(r.gr)+'/'+Math.round(r.tr));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
