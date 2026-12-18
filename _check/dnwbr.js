/* ★§2057 PC表示のダッシュボード目次に <wbr> を入れない（iPad の Safari は nowrap でも <wbr> で折れて「完成工…／予実」になる）。直す前の版は★NG。使い方：node _check/dnwbr.js [x] [ページ] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[3]||'kirokucho_demo.html';
(async()=>{const b=await chromium.launch(); let ng=0;
for(const w of [1024,1180,1366,1600]){
const c=await b.newContext({viewport:{width:w,height:Math.round(w*.7)},screen:{width:w,height:Math.round(w*.75)}}); const p=await c.newPage();
await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(1500);
await p.evaluate(()=>showView('dash')); await p.waitForTimeout(1000);
const r=await p.evaluate(()=>[...document.querySelectorAll('#dashboard .nn-dnav button b')].map(b=>({t:b.textContent,wbr:b.querySelectorAll('wbr').length,cut:b.scrollWidth>b.clientWidth+1})));
const bad=r.filter(x=>x.wbr||x.cut); if(bad.length) ng++;
console.log((bad.length?'★NG ':'○ ')+w+'px PC表示の目次：<wbr>なし・切れなし '+(bad.length?JSON.stringify(bad):''));
await c.close();}
console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close();})();
