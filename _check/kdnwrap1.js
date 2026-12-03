/* 現場記録帳（スマホ表示）：ダッシュボードの目次の札で、名前の右が切れていないか（「ステータス分」「完成工事の予」）（§1710）
   SE・iPhone13：どの札も名前が札の中に収まる／札の高さ 24px のまま（2行にしても伸ばさない）
   使い方: node _check/kdnwrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],locale:'ja-JP',serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F,{timeout:90000}); await p.waitForTimeout(5000);
 const r=await p.evaluate(()=>{const B=[...document.querySelectorAll('#dashboard .nn-dnav button')].filter(e=>e.offsetWidth);
  return {n:B.length, cut:B.map(x=>x.querySelector('b')).filter(b=>b&&(b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().right>b.closest('button').getBoundingClientRect().right+1)).map(b=>b.textContent), h:Math.max(...B.map(x=>x.offsetHeight))};});
 ok(r.n>=10, dev+' 札 '+r.n+'枚');
 ok(r.cut.length===0, dev+' 名前の切れ '+(r.cut.join('/')||'なし'));
 ok(r.h<=24, dev+' 札の高さ '+r.h+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
