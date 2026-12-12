/* §1861 カメラの入口「納まり資料作成」＝新しい画面（写真の中で貼る・shisaku_sekou.html）に入れ替え。
   赤いカードを押す → 新しい画面が開いて使える／前の「写真の入れ方を選ぶ窓・エッジを引く画面」は出ない／「戻る」でカメラへ戻る／寸法写真作成は今までどおり開く。
   使い方: node _check/osiri1861.js [カメラのページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const C=process.argv[2]||'camera.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const vp of [{n:'パソコン',o:{viewport:{width:1400,height:900}}},{n:'スマホ',o:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}}]){
  const c=await b.newContext(vp.o);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await p.goto('http://localhost:8899/'+C,{waitUntil:'load'}); await p.waitForFunction(()=>window.nnEntryPick&&document.querySelector('#nnEntry .nnEnCard.c-red'),null,{timeout:20000});
  const t=await p.evaluate(()=>{const e=document.querySelector('#nnEntry .nnEnCard.c-red');return {b:e.querySelector('b').textContent,s:e.querySelector('small').textContent,vis:e.offsetParent!==null};});
  ok(t.vis&&t.b==='納まり資料作成'&&!/エッジ/.test(t.s)&&/貼る/.test(t.s),vp.n+'①入口のカードは「納まり資料作成」のまま、説明は新しい内容（貼る）',t.s);
  await p.evaluate(()=>document.querySelector('#nnEntry .nnEnCard.c-red').click());
  let moved=true; try{ await p.waitForURL(/shisaku_haru\.html/,{timeout:8000}); }catch(_){ moved=false; }
  if(moved) await p.goto('http://localhost:8899/shisaku_sekou.html?cam=1&v=x',{waitUntil:'load'});   /* §1963 入口は新しい画面へ変わった。ここから下は前の画面を確かめ続ける */
  ok(moved,vp.n+'②カードを押すと新しい画面へ移る',p.url().split('/').pop());
  if(moved){ await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
    const h=await p.evaluate(()=>{const hd=document.getElementById('hd'),r=hd.getBoundingClientRect(),W=document.documentElement.clientWidth;let over=0;[].forEach.call(hd.children,e=>{const q=e.getBoundingClientRect();if(q.width&&(q.right>W+0.5||q.left<-0.5))over++;});
      return {t:hd.querySelector('b').textContent,tt:document.title,cam:!document.getElementById('p0').hidden,over,wrap:hd.scrollHeight>hd.clientHeight+1,old:!!document.getElementById('osChoose')};});
    ok(h.t==='納まり資料作成'&&/納まり資料作成/.test(h.tt)&&h.cam&&!h.old,vp.n+'③題名は「納まり資料作成」・カメラの画面から始まる（§1863・前の窓は出ない）',h);
    ok(h.over===0&&!h.wrap,vp.n+'④題名とボタンが画面の幅に収まる',h);
    await Promise.all([p.waitForURL(/camera\.html/,{timeout:10000}),p.click('#bHome')]);
    ok(true,vp.n+'⑤「戻る」でカメラへ戻る'); }
  else { await p.goto('http://localhost:8899/'+C,{waitUntil:'load'}); }
  await p.waitForFunction(()=>window.nnEntryPick&&document.querySelector('#nnEntry .nnEnCard.c-orange'),null,{timeout:20000});
  const fc=p.waitForEvent('filechooser',{timeout:6000}).catch(()=>null);
  await p.evaluate(()=>document.querySelector('#nnEntry .nnEnCard.c-orange').click());
  const d=await Promise.race([fc.then(x=>x?'file':null),p.waitForFunction(()=>{const w=document.getElementById('osChoose');return w&&getComputedStyle(w).display!=='none';},null,{timeout:6000}).then(()=>'choose').catch(()=>null)]);
  ok(d==='file'||d==='choose',vp.n+'⑥寸法写真作成は今までどおり写真を入れる所へ進む',d);
  ok(errs.length===0,vp.n+'⑦ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
