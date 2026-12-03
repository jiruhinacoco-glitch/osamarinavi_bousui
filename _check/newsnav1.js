// §1674 ホーム（スマホ）：お知らせの ‹ › が指で押せる大きさ（30px以上）か／押せる所のはしを押しても次のお知らせへ送れるか
// 使い方: node _check/newsnav1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'index.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const bx=await (await p.$('.nvn')).boundingBox();
  const big=Math.min(bx.width,bx.height)>=30;
  // 見た目の矢印から上へ12px・右へ外れた所（指の先がずれた想定）を押す
  const t=await p.evaluate(()=>{ const r=document.querySelector('.nvn').closest('.ttl').getBoundingClientRect(); return {x:r.right-6,y:r.top-5}; });
  await p.mouse.click(t.x,t.y); await p.waitForTimeout(800);
  const sl=await p.evaluate(()=>document.querySelector('.notice .bd').scrollLeft);
  const ok=big&&sl>50; if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' ›の押せる所 '+Math.round(bx.width)+'×'+Math.round(bx.height)+' ／ ずれた所を押して送れた:'+(sl>50));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
