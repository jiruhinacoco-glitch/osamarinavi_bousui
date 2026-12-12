/* §1863 納まり資料作成：カメラの入口のカードを押すと、写真の場所にそのままカメラの映像が出る →「● 撮る」で写して「面を合わせる」へ進む。
   端から端まで：カード → 映像が出る（黒いままにしない）→ 撮る → 写真が入ってカメラが止まる → 「カメラ」で撮り直せる → 「見本で試す」でも入れる。
   カメラを使えないとき：理由が出て、撮るボタンは押せず、見本・写真を選ぶへ進める。?cam=1 が無ければ今までどおり見本から始まる。
   使い方: node _check/cam1863.js [カメラのページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const C=process.argv[2]||'camera.html', B='http://localhost:8899/';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'スマホ縦',w:390,h:844},{n:'スマホ横',w:844,h:390}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await p.goto(B+C,{waitUntil:'load'});await p.waitForFunction(()=>document.querySelector('#nnEntry .nnEnCard.c-red'),null,{timeout:20000});
  await p.evaluate(()=>document.querySelector('#nnEntry .nnEnCard.c-red').click());
  let moved=true; try{ await p.waitForURL(/shisaku_haru\.html/,{timeout:8000}); }catch(_){ moved=false; }
  if(moved) await p.goto(B+'shisaku_sekou.html?cam=1&v=x',{waitUntil:'load'});   /* §1963 入口は新しい画面へ変わった。ここから下は前の画面（ファイルは残してある）のカメラを確かめ続ける */
  ok(moved,vp.n+'①カードを押すと、カメラから始まる画面へ移る',p.url().split('/').pop());
  if(!moved){ await c.close(); continue; }
  await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await raf(p);
  const s1=await p.evaluate(()=>{const v=document.getElementById('vd'),r=v.getBoundingClientRect(),st=document.getElementById('stage').getBoundingClientRect(),pn=document.getElementById('pn'),q=pn.getBoundingClientRect(),bs=document.getElementById('bShot').getBoundingClientRect();
    return {on:nnGiji.camOn(),vw:v.videoWidth,vis:!v.hidden&&r.width>100&&r.height>100,fill:Math.abs(r.width-st.width)<2&&Math.abs(r.height-st.height)<2,shot:!document.getElementById('bShot').disabled,tabs:getComputedStyle(document.getElementById('tabs')).display,msg:document.getElementById('camMsg').textContent,
      inPn:bs.left>=q.left-0.5&&bs.right<=q.right+0.5&&bs.bottom<=document.documentElement.clientHeight+0.5,over:pn.scrollHeight-pn.clientHeight};});
  ok(s1.on&&s1.vw>0&&s1.vis&&s1.fill,vp.n+'②写真の場所いっぱいにカメラの映像が出る（黒いままでない）',s1);
  ok(s1.shot&&s1.tabs==='none'&&s1.msg===''&&s1.inPn&&s1.over<=0,vp.n+'③「● 撮る」が押せる・画面に収まる（合わせる／貼るの欄はまだ出ない）',[s1.shot,s1.tabs,s1.inPn,s1.over]);
  await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
  const s2=await p.evaluate(()=>{const v=nnGiji.view(),cvs=document.getElementById('cv'),d=cvs.getContext('2d').getImageData(Math.round((v.ox+v.w/2*0+ (cvs.clientWidth/2))*v.dpr),Math.round((cvs.clientHeight/2)*v.dpr),1,1).data;
    return {on:nnGiji.camOn(),vhid:document.getElementById('vd').hidden,cvVis:getComputedStyle(cvs).visibility,tabs:getComputedStyle(document.getElementById('tabs')).display,p1:!document.getElementById('p1').hidden,pts:nnGiji.pts.length,px:[d[0],d[1],d[2]],bCam:!document.getElementById('bCam').hidden};});
  ok(!s2.on&&s2.vhid&&s2.cvVis==='visible'&&s2.tabs==='flex'&&s2.p1&&s2.pts===0&&(s2.px[0]+s2.px[1]+s2.px[2])>60,vp.n+'④撮ると写真が入り、カメラは止まり、「角を押す」（角はまだ0・自分で4つ押す）になる',s2);
  await p.click('#bCam'); await p.waitForFunction(()=>nnGiji.camOn()&&!document.getElementById('bShot').disabled,null,{timeout:15000});
  ok(true,vp.n+'⑤「カメラ」で撮り直しに戻れる');
  /* §1893 見本の写真（shisaku_kaidan.jpg）はまだリポジトリに無い。無いときは「準備中」と出ること、あるときは見本が入ること */
  const hasS=await p.evaluate(()=>fetch('./shisaku_kaidan.jpg?v=1').then(r=>r.ok).catch(()=>false));
  await p.click('#bSample');
  if(hasS){ await p.waitForFunction(()=>!nnGiji.camUI()&&nnGiji.boards.length===2,null,{timeout:15000});
    ok(await p.evaluate(()=>!nnGiji.camOn()&&document.getElementById('vd').hidden),vp.n+'⑥「見本で試す」で見本が入り、カメラは止まる'); }
  else { const m=await p.waitForFunction(()=>/準備中/.test(document.getElementById('camMsg').textContent),null,{timeout:8000}).then(()=>true).catch(()=>false);
    ok(m,vp.n+'⑥見本の写真がまだ無いので「見本で試す」は「準備中」と知らせる（だまって何も起きない、にしない）'); }
  ok(errs.length===0,vp.n+'⑦ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close();
/* カメラを使えないとき（許可の窓に答えない設定＝断られる） */
const b2=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
{ const c=await b2.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await p.goto(B+'shisaku_sekou.html?cam=1'); let rd=true; try{ await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); }catch(_){ rd=false; }
  const s=rd?await p.evaluate(()=>({has:!!document.getElementById('bShot'),dis:(document.getElementById('bShot')||{}).disabled,msg:(document.getElementById('camMsg')||{}).textContent||'',ui:window.nnGiji&&nnGiji.camUI&&nnGiji.camUI()})):{};
  ok(rd&&s.has&&s.dis===true&&/写真を選ぶ/.test(s.msg)&&s.ui===true,'断⑧カメラを使えないときは理由と案内が出る（撮るは押せない）',s);
  const hasS=await p.evaluate(()=>fetch('./shisaku_kaidan.jpg?v=1').then(r=>r.ok).catch(()=>false));   /* §1893 見本の写真はまだリポジトリに無い */
  if(s.has&&hasS){ await p.click('#bSample'); await p.waitForFunction(()=>nnGiji.boards.length===2&&!nnGiji.camUI(),null,{timeout:15000}); ok(true,'断⑨そこから「見本で試す」で進める'); }
  else if(s.has){ await p.click('#bSample'); ok(await p.waitForFunction(()=>/準備中/.test(document.getElementById('camMsg').textContent),null,{timeout:8000}).then(()=>true).catch(()=>false),'断⑨見本の写真がまだ無いので「見本で試す」は「準備中」と知らせる'); }
  if(hasS){ await p.goto(B+'shisaku_sekou.html'); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
    ok(await p.evaluate(()=>nnGiji.boards.length===2&&document.getElementById('p0').hidden&&!!nnGiji.cam),'⑩ ?cam=1 が無ければ今までどおり見本から始まる'); }
  else console.log('－ ⑩ 見本の写真（shisaku_kaidan.jpg）がまだ無いので確かめない（本人から写真が届いたら .gitignore に !/shisaku_kaidan.jpg を足して載せる）');
  ok(errs.length===0,'⑪ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b2.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
