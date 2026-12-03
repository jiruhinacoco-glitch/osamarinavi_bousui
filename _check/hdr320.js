// §1715 上帯：幅320px（初代SE）の縦〜iPhone 13 横で、上帯の部品が画面の右外に出ていないか
// 使い方: node _check/hdr320.js [ページ.html ...]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const files=process.argv.slice(2).length?process.argv.slice(2):['kirokucho_demo.html','zumen_sekisan.html','kokkosho.html'];let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const f of files)for(const dn of ['iPhone SE','Galaxy S8','iPhone SE landscape','iPhone 8','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{const h=document.querySelector('header');const W=document.documentElement.clientWidth;
  const out=[...h.children].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+0.5}).map(e=>(e.id||e.tagName)+'→'+Math.round(e.getBoundingClientRect().right));
  return {out,W};});
 const ok=r.out.length===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',f,dn,ok?'はみ出しなし':'画面外: '+r.out.join(','));
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
