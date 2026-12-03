// §1732 現場記録帳：スマホでダッシュボードをいちばん下までめくったとき、最後の下に大きな空白が残らないか（下のメニューに隠れないか）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['Galaxy S8','iPhone SE landscape','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 await p.evaluate(()=>{document.getElementById('dashboard').scrollTop=1e7;});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const d=document.getElementById('dashboard');const D=d.getBoundingClientRect();
  const last=Math.max(...[...d.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>0).map(x=>x.getBoundingClientRect().bottom));
  const nv=document.getElementById('nav');const lim=Math.min(D.bottom,nv?nv.getBoundingClientRect().top:1e9);return {gap:Math.round(lim-last)};});
 const ok=r.gap>=4&&r.gap<=48;if(!ok)ng++;console.log(ok?'○':'★NG',dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
