// §1714 国交省仕様（スマホ表示）：上帯が1段に収まっているか（SE横で3段・111pxになっていた）
// 使い方: node _check/kkhdr1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kokkosho.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{const h=document.getElementById('nnHdr');const hr=h.getBoundingClientRect();
  const kids=[...h.children].filter(e=>e.getBoundingClientRect().width>0);
  const tops=new Set(kids.map(e=>Math.round(e.getBoundingClientRect().top/12)));
  const out=kids.filter(e=>e.getBoundingClientRect().right>hr.right+0.5).length;
  return {h:Math.round(hr.height),rows:tops.size,out};});
 const ok=r.h<=48&&r.out===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'上帯の高さ'+r.h+'px','はみ出し'+r.out);
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
