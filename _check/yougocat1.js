// §1728 用語集：分類ボタン（すべて〜覚え中）がスマホ横向きで切れず、縦向きでも行が増えないか
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'yougo.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const [dn,maxRows] of [['iPhone SE landscape',1],['iPhone 13 landscape',1],['iPhone SE',2],['Galaxy S8',2]]){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForSelector('#catbar .ct');await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const e=document.getElementById('catbar');const bs=[...e.children];const R=e.getBoundingClientRect();
  return {rows:new Set(bs.map(x=>Math.round(x.getBoundingClientRect().top))).size,over:e.scrollWidth-e.clientWidth,
   cut:bs.filter(x=>x.getBoundingClientRect().right>R.right+0.5).length};});
 const ok=r.over<=0&&r.cut===0&&r.rows<=maxRows;if(!ok)ng++;console.log(ok?'○':'★NG',dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
