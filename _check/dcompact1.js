// §1739 現場記録帳の詳細（概要）スマホ：上下を詰めたか（全体の長さ）・詰めた所の字が切れていないか・円グラフと凡例が横並びか
// §1740 スマホは請負ルートを最初からたたむ・屋根の内訳の説明文を1行に → 全体2250px以下
// 使い方：node _check/dcompact1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max','iPhone 13','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);
 await p.evaluate(()=>goProperty(props[0].id));await p.waitForFunction(()=>document.querySelector('#detail .donut-wrap.dn2 svg'));await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{const d=document.getElementById('detail');
  const cut=[...d.querySelectorAll('.drinfo .dib, .rail > span, th, .dnleg td')].filter(e=>e.offsetParent&&(e.scrollHeight>e.clientHeight+1)).map(e=>e.textContent.trim().slice(0,8));
  const sv=d.querySelector('.donut-wrap.dn2 > svg').getBoundingClientRect(),lg=d.querySelector('.donut-wrap.dn2 > .dnleg').getBoundingClientRect();
  return {fold:!!d.querySelector('.dhead > .nnSr.fold'),sh:d.scrollHeight,cut,side:lg.left>=sv.right-1&&lg.top<sv.bottom,lgR:Math.round(lg.right),dR:Math.round(d.getBoundingClientRect().right)};});
 ok(r.sh<=2250||dn!=='iPhone 15 Pro Max',dn+' 詳細の全体の長さ '+r.sh+'px（§1739前 2555px・§1740前 2346px）');
 ok(r.fold,dn+' 請負ルートが最初はたたまれている（要約1行）');
 ok(!r.cut.length,dn+' 詰めた所の字が切れていない '+JSON.stringify(r.cut));
 ok(r.side&&r.lgR<=r.dR,dn+' 円グラフの横に凡例（はみ出しなし）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
