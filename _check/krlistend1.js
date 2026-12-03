/* 現場記録帳（スマホ表示）：一覧をいちばん下までめくったとき、最後のカードのボタンが右下の ▲（#navShowTab）に隠れないか（§1691）
   使い方: node _check/krlistend1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let NG=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone SE landscape','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear();});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 await p.click('text=現場一覧'); await p.waitForTimeout(1000);
 await p.evaluate(async()=>{ const l=document.getElementById('list'); for(let i=0;i<60;i++){ l.scrollTop=1e7; await new Promise(r=>setTimeout(r,100)); } });
 await p.waitForFunction(()=>{ const t=document.getElementById('navShowTab'); return t&&t.getBoundingClientRect().height>10; },null,{timeout:8000}).catch(()=>{});
 await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{ const cards=[...document.querySelectorAll('#list .pcard')]; const last=cards[cards.length-1]; const bad=[];
  last.querySelectorAll('button').forEach(e=>{ const q=e.getBoundingClientRect(); if(q.width<2) return; const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
   if(!h||!(e.contains(h)||h.contains(e))) bad.push((e.textContent||'').trim().slice(0,8)+' 上='+(h?(h.id||h.className):'なし')); });
  return {n:cards.length,bad}; });
 const ok=r.bad.length===0; if(!ok)NG++; console.log((ok?'○ ':'★NG ')+dev+' 最後のカード（全'+r.n+'件）のボタン '+(ok?'全部押せる':'隠れ:'+r.bad.join(' / ')));
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
