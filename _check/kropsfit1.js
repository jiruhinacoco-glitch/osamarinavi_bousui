/* 現場記録帳（スマホ表示）の詳細：上のボタンの段（作る・編集・PDF・提案書・LINE・✉）が画面に収まり、全部押せるか・1段か（§1694）
   使い方: node _check/kropsfit1.js [ファイル]（直す前の版では たてSE が★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let NG=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 await p.click('text=現場一覧'); await p.waitForTimeout(800);
 await p.evaluate(()=>document.querySelector('#list .pcard .spgo').click()); await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{ const d=[...document.querySelectorAll('#detail .dhead .dops')].find(e=>e.offsetWidth); if(!d) return null; const vw=document.documentElement.clientWidth;
  const bs=[...d.children].filter(k=>k.offsetWidth); const bad=[];
  bs.forEach(k=>{ const q=k.getBoundingClientRect(); const h=(q.right<=vw&&q.left>=0)?document.elementFromPoint(q.left+q.width/2,q.top+q.height/2):null;
    if(q.right>vw+0.5||q.left<0||!h||!(k.contains(h)||h.contains(k))) bad.push(k.textContent.trim().slice(0,5)||'✉');
    if(k.scrollWidth>k.clientWidth+1) bad.push('文字切れ:'+k.textContent.trim().slice(0,5)); });
  return {n:bs.length, rows:new Set(bs.map(k=>Math.round(k.getBoundingClientRect().top))).size, bad}; });
 const ok=r&&r.bad.length===0&&r.rows===1; if(!ok)NG++;
 console.log((ok?'○ ':'★NG ')+dev+' ボタン'+(r&&r.n)+'個・'+(r&&r.rows)+'段 '+(r&&r.bad.length?'押せない/切れ: '+r.bad.join(','):'全部押せる'));
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
