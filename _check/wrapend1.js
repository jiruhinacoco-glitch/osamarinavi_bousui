// §1731 ライブラリ・用語集：スマホで一覧をいちばん下までめくったとき、最後の項目の下に大きな空白が残らないか（かつ下のメニューに隠れないか）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const pages=process.argv[2]?[process.argv[2]]:['library.html','yougo.html'];let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const f of pages)for(const dn of ['Galaxy S8','iPhone SE landscape','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 await p.evaluate(()=>{document.querySelector('main').scrollTop=1e7;});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const e=document.getElementById('content');
  const last=Math.max(...[...e.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>0).map(x=>x.getBoundingClientRect().bottom));
  // 下のメニュー（#nav）の上端
  const nv=document.getElementById('nav');const navTop=nv?nv.getBoundingClientRect().top:document.documentElement.clientHeight;
  return {gap:Math.round(navTop-last)};});
 const ok=r.gap>=4&&r.gap<=48;if(!ok)ng++;console.log(ok?'○':'★NG',f,dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
