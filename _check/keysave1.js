// ★§1682 現場マップ：APIキーの「保存して地図を開く」が 詰められて高さ22pxにならない（入力欄と同じくらい＝36px以上）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'genba_map_v36.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const e=document.getElementById('keySave'), i=document.getElementById('keyInput'); const a=e.getBoundingClientRect(), c=i.getBoundingClientRect(); const h=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2); return {h:Math.round(a.height), ih:Math.round(c.height), top:h===e, inView:a.bottom<=document.documentElement.clientHeight}; });
  const good=r.h>=36&&r.top&&r.inView; if(!good) ng++; console.log(good?'○':'★NG',dev,'保存ボタンの高さ',r.h+'px（入力欄 '+r.ih+'px）',r.top?'':'上に何か',r.inView?'':'画面の外');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
