// ★§1679 ホーム（スマホ横向き）：お知らせの見出しが右の列（設定・用語集）の下にもぐらない／次へ（›）が押せる
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'index.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE landscape','iPhone 13 landscape','iPhone 8 landscape','iPhone 13']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3500);
  const pages=await p.evaluate(()=>document.querySelectorAll('#nnNewsSw .npg').length);
  for(let k=0;k<pages;k++){
   const r=await p.evaluate(()=>{ const out=[]; const t=document.querySelector('.notice .ttl').getBoundingClientRect();
    if(innerWidth>innerHeight){ const q=document.querySelector('.quick').getBoundingClientRect(); if(t.right>q.left&&t.top<q.bottom) out.push('見出しが右の列に '+Math.round(q.bottom-t.top)+'px もぐる'); }
    for(const s of ['.nvp','.nvn']){ const e=document.querySelector('.notice .ttl '+s), r=e.getBoundingClientRect(); const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); if(!h||!(e===h||e.contains(h))) out.push(s+' が押せない（上に '+(h?(h.className||h.tagName):'なし')+'）'); }
    const sp=document.querySelector('.fusen.speccard'); if(sp){ const a=sp.getBoundingClientRect(), n=document.querySelector('.notice').getBoundingClientRect(); const oy=Math.min(a.bottom,n.bottom)-Math.max(a.top,n.top), ox=Math.min(a.right,n.right)-Math.max(a.left,n.left); if(ox>2&&oy>2) out.push('登録仕様数の箱に '+Math.round(oy)+'px かぶる'); }
    return out.join(' / '); });
   if(r){ ng++; console.log('★NG',dev,(k+1)+'ページ目',r); } else console.log('○',dev,(k+1)+'ページ目');
   await p.evaluate(()=>document.querySelector('.notice .ttl .nvn').click()); await p.waitForTimeout(900);
  }
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶOK'); })();
