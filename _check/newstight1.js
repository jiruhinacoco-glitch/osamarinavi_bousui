// §1717 ホーム（スマホ横）：お知らせの中に「数pxだけめくれる」むだなスクロールが出ていないか
//   めくれる量が 0 か、または 12px より大きい（本当に入らないとき）だけを許す
// 使い方: node _check/newstight1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'index.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 13 landscape','iPhone 14 Pro Max landscape','iPhone 8 landscape','iPhone SE landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(2200);
 const d=await p.evaluate(()=>[...document.querySelectorAll('.notice .npg')].map(e=>e.scrollHeight-e.clientHeight));
 const bad=d.filter(x=>x>0&&x<=12);const ok=bad.length===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'各ページのめくれる量 '+d.join('/')+'px');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
