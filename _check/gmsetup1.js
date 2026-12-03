/* 現場マップ：APIキー入力の見出しが言葉の途中で折れていないか・カードの余白（§1696）
   使い方: node _check/gmsetup1.js [ファイル]（直す前の版では たてSE が★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'genba_map_v36.html'; let NG=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{ const h=document.querySelector('#setup h2'); const rg=document.createRange(); rg.selectNodeContents(h);
  const L=new Set([...rg.getClientRects()].filter(x=>x.width>1).map(x=>Math.round(x.top))).size; const k=document.getElementById('keySave').getBoundingClientRect();
  return {L, box:document.querySelector('#setup .box').offsetHeight, btn:Math.round(k.height)}; });
 const ok=r.L===1&&r.btn>=36; if(!ok)NG++;
 console.log((ok?'○ ':'★NG ')+dev+' 見出し '+r.L+'行・カード '+r.box+'px・保存ボタン '+r.btn+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
