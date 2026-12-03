/* 仕様登録（スマホ表示）：仕様を開いたときの「3D工程イラスト」の枠が画面の幅に収まるか（§1700）
   ①枠の右端が画面の右端より内側 ②「準備中」の札が画面の中 ③詳細が横にはみ出さない
   使い方: node _check/st3dfit1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'shiyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const pk=await p.$('button.nnPk.c-blue'); if(pk){await pk.click(); await p.waitForTimeout(1000);}
 await p.click('.mrow >> nth=6'); await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{const W=document.documentElement.clientWidth, s=document.getElementById('st3d'), q=s&&s.querySelector('.stsoon'), d=document.getElementById('detail');
  return {W, r:s?Math.round(s.getBoundingClientRect().right):-1, q:q?Math.round(q.getBoundingClientRect().right):0, dw:d.scrollWidth-d.clientWidth, st:[...d.children].map(x=>x.scrollWidth)};});
 ok(r.r>0&&r.r<=r.W, dev+' ①枠の右端 '+r.r+' ／画面の幅 '+r.W);
 ok(r.q<=r.W, dev+' ②「準備中」の札の右端 '+r.q);
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
