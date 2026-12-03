/* 仕様・材料（材料登録・スマホ表示）：一覧・詳細の箱が小さすぎないか（§1692）
   ①一覧を下へめくると上の帯がたたまれ、一覧が画面の半分以上になる ②いちばん上へ戻すと検索欄がまた出る
   ③材料を開くと詳細が画面の半分以上 ④「材料一覧へ戻る」で検索欄が出る
   使い方: node _check/zrfold1.js [ファイル]（直す前の版では ①③ が★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zairyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE landscape','iPhone SE','iPhone 13 landscape']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const vh=await p.evaluate(()=>document.documentElement.clientHeight);
 const vis=()=>p.evaluate(()=>{ const q=document.querySelector('.toolbar input'); return !!q&&q.getBoundingClientRect().height>0; });
 await p.evaluate(()=>{ const L=document.getElementById('list'); L.scrollTop=400; L.dispatchEvent(new Event('scroll')); }); await p.waitForTimeout(500);
 const h1=await p.evaluate(()=>document.getElementById('list').clientHeight);
 ok(h1>=vh*0.5, dev+' ①めくると一覧が広がる '+h1+'px／画面'+vh);
 await p.evaluate(()=>{ const L=document.getElementById('list'); L.scrollTop=0; L.dispatchEvent(new Event('scroll')); }); await p.waitForTimeout(500);
 ok(await vis(), dev+' ②いちばん上へ戻すと検索欄が出る');
 await p.evaluate(()=>document.querySelector('#list .mrow').click()); await p.waitForTimeout(800);
 const h2=await p.evaluate(()=>document.getElementById('detail').clientHeight);
 ok(h2>=vh*0.5, dev+' ③詳細の高さ '+h2+'px／画面'+vh);
 await p.locator('text=材料一覧へ戻る').first().click(); await p.waitForTimeout(800);
 ok(await vis(), dev+' ④一覧へ戻ると検索欄が出る');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
