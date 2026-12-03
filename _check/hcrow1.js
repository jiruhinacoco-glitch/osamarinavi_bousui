/* 発注（スマホ・幅320px）：発注作成「発注できる現場」の各行で、状態の札が縦に割れず、「選ぶ ▶」「受注確定後」・数量・単価が切れないか（§1702）
   ①状態の札（施工中・見積済）が1行 ②どの行も札・ボタン・数量・単価が行の中に収まる ④単価とボタンが重ならない ③行の高さ 96px 以下
   使い方: node _check/hcrow1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'hacchu.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear();});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 await p.locator('text=新規発注').first().click(); await p.waitForTimeout(1000);
 const r=await p.evaluate(()=>{ const R=[...document.querySelectorAll('.gl2 .grow.gr2')].filter(e=>e.offsetWidth);
  return {n:R.length, v:R.filter(r=>r.querySelector('.gst').getBoundingClientRect().height>24).length,
   cut:R.filter(r=>[...r.querySelectorAll('.gst,.gstart,.g2m,.gsp,.g2tk')].some(e=>e.scrollWidth>e.offsetWidth+1||e.getBoundingClientRect().right>r.getBoundingClientRect().right+1)).length,
   lap:R.filter(r=>{const t=r.querySelector('.g2tk'), g=r.querySelector('.gstart'), m=r.querySelector('.g2m'); const tr=t.getBoundingClientRect(), gr=g.getBoundingClientRect(), mr=m.getBoundingClientRect();
     return [...t.querySelectorAll('*')].concat([t]).some(x=>x.offsetWidth&&x.getBoundingClientRect().right>gr.left+1) || mr.right>tr.left+1;}).length,
   h:Math.max(...R.map(r=>r.offsetHeight))}; });
 ok(r.n>=20, dev+' 行の数 '+r.n);
 ok(r.v===0, dev+' ①状態の札が縦に割れている行 '+r.v);
 ok(r.cut===0, dev+' ②札・ボタン・数量・単価が切れている行 '+r.cut);
 ok(r.lap===0, dev+' ④単価がボタンの下にもぐっている行 '+r.lap);
 ok(r.h<=96, dev+' ③行の高さ 最大'+r.h+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
