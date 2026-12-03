// §1713 国交省仕様（スマホ横・幅720px以上）：一覧の表が枠からはみ出さず「備考」まで見えるか
// 使い方: node _check/kktblfit1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kokkosho.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 13 landscape','iPhone 14 Pro Max landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>[...document.querySelectorAll('.sp-tblwrap')].map(w=>{const t=w.querySelector('table');
   const st=Math.min(...[...t.querySelectorAll('thead th')].slice(3,4).map(th=>th.getBoundingClientRect().width));
   return {over:t.scrollWidth-w.clientWidth,st:Math.round(st)};}));
 r.forEach((x,i)=>{const ok=x.over<=1&&x.st>=200;if(!ok)ng++;console.log(ok?'○':'★NG',dn,'表'+(i+1),'はみ出し'+x.over+'px','工程の列'+x.st+'px');});
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
