// §1739 現場記録帳の詳細（概要）スマホ：上下を詰めたか（全体の長さ）・詰めた所の字が切れていないか・円グラフと凡例が横並びか
// §1740 スマホは請負ルートを最初からたたむ・屋根の内訳の説明文を1行に → 全体2250px以下
// §1741 上のアイコン帯58px以下・工事名の欄88px以下・ボタンの字が切れない
// 使い方：node _check/dcompact1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max','iPhone 13','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);
 await p.evaluate(()=>goProperty(props[0].id));await p.waitForFunction(()=>document.querySelector('#detail .donut-wrap.dn2 svg'));await p.waitForTimeout(800);
 const sh0=await p.evaluate(()=>document.getElementById('detail').scrollHeight);
 // §1742 下の欄はたたまれているので、円グラフを測る前に「コスト構成」を開く
 await p.evaluate(()=>{const h=[...document.querySelectorAll('#detail .panel.nnAcc:not(.nnAccOpen) > h4')].find(x=>/コスト構成/.test(x.textContent));if(h)h.click();});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const d=document.getElementById('detail');
  const cut=[...d.querySelectorAll('.drinfo .dib, .rail > span, th, .dnleg td')].filter(e=>e.offsetParent&&(e.scrollHeight>e.clientHeight+1)).map(e=>e.textContent.trim().slice(0,8));
  const sv=d.querySelector('.donut-wrap.dn2 > svg').getBoundingClientRect(),lg=d.querySelector('.donut-wrap.dn2 > .dnleg').getBoundingClientRect();
  const mb=d.querySelector('.dmenu').getBoundingClientRect().height,hb=d.querySelector('.drh').getBoundingClientRect().height;
  const cut2=[...d.querySelectorAll('.dmenu button,.dops button,.drh h2')].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)).map(e=>e.textContent.trim().slice(0,6));
  return {mb:Math.round(mb),hb:Math.round(hb),cut2,fold:!!d.querySelector('.dhead > .nnSr.fold'),sh:d.scrollHeight,cut,side:lg.left>=sv.right-1&&lg.top<sv.bottom,lgR:Math.round(lg.right),dR:Math.round(d.getBoundingClientRect().right)};});
 r.sh=sh0;ok(r.sh<=2250||dn!=='iPhone 15 Pro Max',dn+' 詳細の全体の長さ '+r.sh+'px（§1739前 2555px・§1740前 2346px）');
 ok(r.mb<=58&&r.hb<=88,dn+' アイコン帯 '+r.mb+'px（前78）・工事名の欄 '+r.hb+'px（前107）');
 ok(!r.cut2.length,dn+' アイコン帯・操作ボタン・工事名の字が切れていない '+JSON.stringify(r.cut2));
 ok(r.fold,dn+' 請負ルートが最初はたたまれている（要約1行）');
 ok(!r.cut.length,dn+' 詰めた所の字が切れていない '+JSON.stringify(r.cut));
 ok(r.side&&r.lgR<=r.dR,dn+' 円グラフの横に凡例（はみ出しなし）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
