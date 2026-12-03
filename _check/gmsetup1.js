// §1729 現場マップ：APIキー入力の画面が、スマホで縦スクロールにならないか
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'genba_map_v36.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>{const e=document.getElementById('setup');if(!e||!e.offsetParent&&getComputedStyle(e).position!=='fixed')return {shown:false};
  const bx=e.querySelector('.box').getBoundingClientRect(),R=e.getBoundingClientRect();
  return {shown:true,over:e.scrollHeight-e.clientHeight,boxIn:bx.top>=R.top&&bx.bottom<=R.bottom+0.5};});
 const ok=r.shown&&r.over<=0&&r.boxIn;if(!ok)ng++;console.log(ok?'○':'★NG',dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
