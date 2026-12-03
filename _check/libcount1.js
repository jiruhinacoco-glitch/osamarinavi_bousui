/* ライブラリ（スマホ）：「◯件 / 全◯件」が検索欄と同じ行にあり、検索の帯が1行ぶん低いか（§1695）
   使い方: node _check/libcount1.js [ファイル]（直す前の版では たてSE が★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'library.html'; let NG=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{ const M=e=>{const q=e.getBoundingClientRect();return q.top+q.height/2}; const q=document.getElementById('q'), n=document.getElementById('nnLibCount');
  return {bar:document.getElementById('nnLibBar').offsetHeight, d:Math.round(Math.abs(M(q)-M(n))), cut:n.scrollWidth>n.clientWidth+1||q.offsetWidth<150}; });
 const ok=r.d<=6&&r.bar<=80&&!r.cut; if(!ok)NG++;
 console.log((ok?'○ ':'★NG ')+dev+' 検索の帯 '+r.bar+'px・件数と検索欄の中心の差 '+r.d+'px'+(r.cut?'・切れ/欄が狭い':''));
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
