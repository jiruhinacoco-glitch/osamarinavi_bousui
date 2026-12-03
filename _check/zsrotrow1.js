// §1730 図面・積算：スマホの引き出しで「選択部位を回転」の行がはみ出して横スクロールにならないか
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'zumen_sekisan.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>{const s=document.getElementById('side');const row=document.getElementById('rotdeg').parentElement;const R=row.getBoundingClientRect();
  const last=[...row.children].pop().getBoundingClientRect();const inp=document.getElementById('rotdeg').getBoundingClientRect();
  return {sideOver:s.scrollWidth-s.clientWidth,btnOut:Math.round(last.right-R.right),inpW:Math.round(inp.width)};});
 const ok=r.sideOver<=0&&r.btnOut<=0&&r.inpW>=44;if(!ok)ng++;console.log(ok?'○':'★NG',dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
