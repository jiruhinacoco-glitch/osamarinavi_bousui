/* 仕様登録（スマホ表示）：一覧用の帯（タブ・メーカー・検索・絞り込み）が、詳細を開いたとき／一覧を下へめくったときに隠れるか（§1699）
   ①詳細で帯が隠れ、詳細の上端が 170px より上 ②一覧を下へめくると隠れる ③いちばん上へ戻すと出る ④一覧へ戻ると出る
   使い方: node _check/syfold1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'shiyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const pk=await p.$('button.nnPk.c-blue'); if(pk){await pk.click(); await p.waitForTimeout(1000);}
 const vis=()=>p.evaluate(()=>{const t=document.querySelector('body > .toolbar'); return !!(t&&t.offsetHeight>0);});
 await p.evaluate(()=>{document.getElementById('list').scrollTop=600;}); await p.waitForTimeout(400);
 ok(!(await vis()), dev+' ②一覧を下へめくると帯が隠れる');
 await p.evaluate(()=>{document.getElementById('list').scrollTop=0;}); await p.waitForTimeout(400);
 ok(await vis(), dev+' ③いちばん上へ戻すと帯が出る');
 await p.click('.mrow >> nth=3'); await p.waitForTimeout(800);
 const top=await p.evaluate(()=>Math.round(document.getElementById('detail').getBoundingClientRect().top));
 ok(!(await vis()) && top<170, dev+' ①詳細で帯が隠れる（詳細の上端 '+top+'px）');
 await p.evaluate(()=>backToList()); await p.waitForTimeout(400);
 ok(await vis(), dev+' ④一覧へ戻ると帯が出る');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
