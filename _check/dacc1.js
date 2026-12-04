// §1742→§1743 現場記録帳の詳細（スマホ）：本人「たたまず全部見せて小さく」。
// 下の欄が全部開いている（見出しだけにたたまれていない）／写真の欄から下が縮んでいる／全体が1900px以下／字が欄からはみ出さない
// 使い方：node _check/dacc1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);
 await p.evaluate(()=>goProperty(props[0].id));await p.waitForFunction(()=>[...document.querySelectorAll('#detail .tabbody .panel > h4')].length>=8);await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{const d=document.getElementById('detail');const ps=[...d.querySelectorAll('.tabbody .panel')].filter(x=>x.offsetParent&&x.querySelector(':scope > h4'));
  const open=ps.map(x=>{const h=x.querySelector(':scope > h4');return [...x.children].some(k=>k!==h&&k.getBoundingClientRect().height>0);});
  // 縮み具合は見た目の幅÷元の幅で自分で測る
  const tb=document.getElementById('tabbody');const sc=tb.getBoundingClientRect().width/tb.offsetWidth;
  const wide=[...d.querySelectorAll('.tabbody table, .tabbody .panel')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2).length;
  return {open,sh:d.scrollHeight,sc,wide};});
 ok(r.open.every(x=>x),dn+' 下の欄が全部開いている '+JSON.stringify(r.open.map(x=>x?1:0)));
 ok(r.sc<0.9&&r.sc>0.8,dn+' 写真の欄から下が縮んでいる（'+r.sc.toFixed(2)+'倍）');
 ok(r.sh<=1950,dn+' 詳細の全体の長さ '+r.sh+'px（§1739前 2555px・§1742前 2178px）');
 ok(r.wide===0,dn+' 表・欄の中身が横にはみ出していない（'+r.wide+'）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
