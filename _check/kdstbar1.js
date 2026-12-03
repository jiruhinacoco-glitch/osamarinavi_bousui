/* 現場記録帳（スマホ表示）：ダッシュボード上の絞り込みの帯（§1711）
   ①日付の枠に「2026/04/01」が入る（年が切れない）②絞り込みの札6つが1行（「仕様▼」だけ2行目に落ちない）③帯の高さ 64px 以下
   使い方: node _check/kdstbar1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],locale:'ja-JP',serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F,{timeout:90000}); await p.waitForTimeout(5000);
 const r=await p.evaluate(()=>{ const s=document.querySelector('#dashboard .stbar'); const need=[], have=[];
  for(const id of ['rg_f','rg_t']){ const d=document.getElementById(id), cs=getComputedStyle(d), t=document.createElement('span'); t.textContent='2026/04/01';
   t.style.cssText='font:'+cs.font+';letter-spacing:'+cs.letterSpacing+';position:absolute;visibility:hidden;white-space:nowrap'; document.body.appendChild(t);
   need.push(t.offsetWidth+4); have.push(Math.round(d.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight))); t.remove(); }
  const chips=[...s.children].filter(e=>!e.classList.contains('rng'));
  return {need, have, rows:new Set(chips.map(e=>Math.round(e.getBoundingClientRect().top))).size, h:s.offsetHeight}; });
 ok(r.have.every((h,i)=>h>=r.need[i]), dev+' ①日付の枠 '+r.have.join('/')+'px（要る幅 '+r.need.join('/')+'）');
 ok(r.rows===1, dev+' ②絞り込みの札 '+r.rows+'行');
 ok(r.h<=64, dev+' ③帯の高さ '+r.h+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
