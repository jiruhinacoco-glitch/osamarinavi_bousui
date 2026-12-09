/* §1887 カメラの入口：4枚のカードの枠の中の左下すみ（絵の下）に「用途」ボタンがいつも出ていて、押すとイラストの窓が開く（カードの先のページへは飛ばない）。
   ①4枚ぶんある・カードのすぐ下・画面の中 ②題名・件数の札・説明の文字・となりのボタンと重ならない（絵の下はしには乗せる） ③スマホ縦390×844は4枚＋ボタンが1画面に収まる（スクロールなし）
   ④押すと窓が開き、題名はその機能名。ページは移らない・寸法写真の画面にもならない ⑤絵が無いときは「準備中」・絵があればその絵が出る ⑥とじるで消え、カード本体は今までどおり開ける ⑦エラーなし
   使い方: node _check/yoto1887.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,230):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'/tmp/yoto1887';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
for(const v of [{n:'スマホ縦 ',w:390,h:844,m:true,one:true},{n:'スマホ横 ',w:740,h:360,m:true},{n:'PC ',w:1366,h:768,m:false,one:true}]){
  const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m,deviceScaleFactor:v.m?2:1}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await c.route('**/icons/yoto_dim.png*',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#fa0"/></svg>'}));   // 寸法写真だけ「絵がある」ことにする
  await p.goto(B+P); await p.waitForFunction(()=>document.body.classList.contains('nn-entry')&&document.querySelectorAll('.nnEnCard').length>=4,null,{timeout:20000}); await p.waitForTimeout(700);
  const g=await p.evaluate(()=>{ const W=document.documentElement.clientWidth, R=e=>{ const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom}; }, hit=(a,b)=>a.l<b.r-0.5&&b.l<a.r-0.5&&a.t<b.b-0.5&&b.t<a.b-0.5;
    let ys=[].map.call(document.querySelectorAll('.nnYoto[data-yoto]'),e=>(e.scrollIntoView({block:'center'}),{k:e.dataset.yoto,txt:e.textContent,title:R(e.closest('.nnEnCard').querySelector('.nnEnT')),ic:R(e.closest('.nnEnCard').querySelector('.ic img')),sm:(sm=>getComputedStyle(sm).display==='none'?null:R(sm))(e.closest('.nnEnCard').querySelector('small')),r:R(e),card:R(e.closest('.nnEnCard')),vis:(()=>{ e.scrollIntoView({block:'center'}); const q=R(e); return document.elementFromPoint((q.l+q.r)/2,(q.t+q.b)/2)===e; })()})).map(y=>y);   // 横向きは下へ送らないと見えないので、見える所まで送ってから「いちばん上に出ているか」を見る
    document.getElementById('nnEntry').scrollTop=0; [].forEach.call(document.querySelectorAll('.nnYoto[data-yoto]'),(e,i)=>{ ys[i].r=R(e); ys[i].card=R(e.closest('.nnEnCard')); });
    const others=[].map.call(document.querySelectorAll('.nnEnCard .nnHkC, .nnEnCard .nnEnT'),R).filter(r=>r.r>r.l); document.querySelectorAll('#nnEntry .nnEnCard small').forEach(sm=>{ if(getComputedStyle(sm).display==='none') return; const rg=document.createRange(); rg.selectNodeContents(sm); [].forEach.call(rg.getClientRects(),r=>others.push({l:r.left,t:r.top,r:r.right,b:r.bottom})); });   /* 説明の文字（帯そのものではなく文字の行）にもかからない */ let hits=0; ys.forEach((y,i)=>{ others.forEach(o=>{ if(hit(y.r,o)){ hits++; (window.__h=window.__h||[]).push([y.k,Math.round(o.l),Math.round(o.t),Math.round(o.r),Math.round(o.b)]); } }); ys.forEach((z,j)=>{ if(j>i&&hit(y.r,z.r)) hits++; }); });
    const en=document.getElementById('nnEntry'); return {ys,hits,hh:window.__h,W,scroll:en.scrollHeight-en.clientHeight}; });
  if(!g.ys.length){ ok(false,v.n+'①「用途を見る」のボタンがある'); await c.close(); continue; }
  ok(g.ys.length===4&&g.ys.map(y=>y.k).join()==='giji,dim,daicho,zumen'&&g.ys.every(y=>y.vis&&y.r.t>=y.card.t+2&&y.r.b<=y.card.b-2&&y.r.l>=y.title.l+2&&y.r.t>=y.title.b-4&&y.r.r<(y.card.l+y.card.r)/2&&y.r.r-y.r.l>=44&&y.r.b-y.r.t>=15&&y.r.t>=y.title.b+3&&y.txt==='用途'),v.n+'①4枚ぶん・文字は「用途」・カードの枠の中・題名の下の左寄り（§1891 黒枠）・押せる大きさ（§1906 本人「フレームは小型で」→高さ15px以上）・題名と3px以上はなれる',g.ys.map(y=>[y.k,y.txt,Math.round(y.r.t-y.card.b),Math.round(y.r.b-y.card.b),Math.round(y.r.r-y.r.l),y.vis,Math.round(y.r.l-y.title.l),Math.round(y.r.t-y.title.b),Math.round((y.card.l+y.card.r)/2-y.r.r),Math.round(y.r.t-y.card.t)]));
  if(v.n.indexOf('縦')>=0||(v.w===390&&v.h===844)){ const y=g.ys; ok(y.every(q=>q.ic.t>=q.card.t+2&&q.ic.l>=q.card.l+2&&q.sm&&q.ic.b<=q.sm.t+1&&q.r.l>=q.ic.r),v.n+'①b絵はカードの枠の中の左（上へはみ出さない・説明の帯より上）で、用途は絵の右（§1891 青丸）',y.map(q=>[Math.round(q.ic.t-q.card.t),Math.round(q.sm?q.sm.t-q.ic.b:-99),Math.round(q.r.l-q.ic.r)]));
    const H=y.map(q=>Math.round(q.card.b-q.card.t)); ok(H[2]>=H[0]+20&&H[3]>=H[1]+20&&H[2]===H[3]&&H[0]===H[1],v.n+'①c下の2枚（写真台帳・図面）は上の2枚より高い（§1891 赤枠）',H); }
  ok(g.hits===0,v.n+'②題名・件数の札・説明の文字・となりのボタンと重ならない（絵の下はしには乗せる）',{hits:g.hits,hh:g.hh});
  if(v.one) ok(g.scroll<=1,v.n+'③4枚＋ボタンが1画面に収まる（スクロールなし）',{scroll:g.scroll});
  await p.screenshot({path:SHOT+'_'+v.w+'.png'});
  const url0=p.url(); await p.click('.nnYoto[data-yoto="giji"]'); await p.waitForTimeout(500);
  const w1=await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return w?{open:!w.hidden,t:w.querySelector('b').textContent,no:!w.querySelector('.no').hidden,img:!w.querySelector('img').hidden,entry:document.body.classList.contains('nn-entry')}:null; });
  ok(w1&&w1.open&&/納まり資料作成の用途/.test(w1.t)&&p.url()===url0&&w1.entry,v.n+'④押すと窓が開く（題名＝機能名・ページは移らない）',Object.assign({moved:p.url()!==url0},w1));
  ok(w1&&w1.no&&!w1.img,v.n+'⑤絵が無いとき「準備中」',w1);
  await p.click('#nnYotoW .hd button'); await p.click('.nnYoto[data-yoto="dim"]'); await p.waitForFunction(()=>{ const i=document.querySelector('#nnYotoW img'); return i&&i.complete&&i.naturalWidth>0; },null,{timeout:5000}).catch(()=>{});
  const w2=await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'), i=w.querySelector('img'), r=i.getBoundingClientRect(), bx=w.querySelector('.bx').getBoundingClientRect(); return {t:w.querySelector('b').textContent,img:!i.hidden&&i.naturalWidth>0,no:!w.querySelector('.no').hidden,in:bx.left>=0&&bx.top>=0&&bx.right<=document.documentElement.clientWidth+0.5&&bx.bottom<=document.documentElement.clientHeight+0.5&&r.width>100,dimScreen:!document.body.classList.contains('nn-entry')}; });
  ok(/寸法写真作成の用途/.test(w2.t)&&w2.img&&!w2.no&&w2.in&&!w2.dimScreen,v.n+'⑤絵があるときその絵が出る（窓は画面の中・寸法写真の画面にはならない）',w2);
  if(v.w===390) await p.screenshot({path:SHOT+'_win.png'});
  await p.click('#nnYotoW .hd button'); const closed=await p.evaluate(()=>document.getElementById('nnYotoW').hidden);
  await p.evaluate(()=>{ window.__pick=0; const f=window.nnEntryPick; window.nnEntryPick=function(){ window.__pick++; return f.apply(this,arguments); }; }); await p.click('.nnEnCard.c-orange .nnEnT'); await p.waitForTimeout(300); const went=await p.evaluate(()=>window.__pick===1);   // カード本体を押すと、寸法写真作成を開く処理が1回だけ走る
  ok(closed&&went,v.n+'⑥とじるで消え、カード本体は今までどおり開ける',{closed,went}); await c.close(); }
ok(errs.length===0,'⑦ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
