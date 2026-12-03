// §1671 スマホ横向き：「設備」の一覧が画面に収まり全部押せるか／「⋯ その他」の全体表示ボタンに名前があるか
// 使い方: node _check/menuland1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13 landscape','iPhone SE landscape','iPhone SE']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); setTab('zu'); nnTbCat('secchi'); });
  await p.waitForTimeout(400); await p.click('#tl_setsubi'); await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{ const vh=document.documentElement.clientHeight; let bad=[];
    document.querySelectorAll('#nnSetsubiMenu button').forEach(e=>{ const r=e.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2;
      const hit=y<vh&&y>0&&document.elementFromPoint(x,y); if(!(hit&&(hit===e||e.contains(hit)))) bad.push(e.textContent); }); return bad; });
  if(r.length){ ng++; console.log('★NG '+dev+' 設備の一覧で押せない: '+r.join(',')); } else console.log('○ '+dev+' 設備の一覧は全部押せる');
  const t=await p.evaluate(()=>document.getElementById('tl_fit').textContent.trim());
  if(!/全体/.test(t)){ ng++; console.log('★NG '+dev+' その他の全体表示ボタンが「'+t+'」だけ'); } else console.log('○ '+dev+' 全体表示ボタン「'+t+'」');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
