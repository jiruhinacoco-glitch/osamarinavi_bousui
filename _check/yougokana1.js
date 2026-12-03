// §1727 用語集：かな（全 あ〜わ 英）の12個がスマホで1行に収まるか
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'yougo.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','Galaxy S8','iPhone 8','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForSelector('#kanabar button');await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const bar=document.getElementById('kanabar');const bs=[...bar.children];
  const rows=new Set(bs.map(x=>Math.round(x.getBoundingClientRect().top))).size;
  const cut=bs.filter(x=>x.scrollWidth>x.clientWidth+1).length;
  const out=bar.scrollWidth>bar.clientWidth+1;
  const minW=Math.min(...bs.map(x=>x.getBoundingClientRect().width));return {n:bs.length,rows,cut,out,minW:Math.round(minW)};});
 const ok=r.n>=12&&r.rows===1&&!r.cut&&!r.out&&r.minW>=20;if(!ok)ng++;
 console.log((ok?'○':'★NG'),dn,JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
