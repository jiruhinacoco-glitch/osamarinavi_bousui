// §1726 現場マップ・ライブラリ（スマホ表示）：上帯が1段（48px以下）に収まっているか（幅360〜390px）
// 使い方: node _check/hdr1row1.js [現場マップ.html] [ライブラリ.html]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const files=process.argv.slice(2).length?process.argv.slice(2):['genba_map_v36.html','library.html'];let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const f of files)for(const dn of ['Galaxy S8','iPhone 8','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{const h=document.querySelector('header');const W=document.documentElement.clientWidth;return {h:Math.round(h.getBoundingClientRect().height),out:[...h.children].filter(e=>e.getBoundingClientRect().right>W+0.5).length};});
 const ok=r.h<=48&&r.out===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',f,dn,'上帯の高さ'+r.h+'px','はみ出し'+r.out);await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
