/* §1867 納まり資料作成：スマホ横向きのカメラは、映像を広く出す（右の欄はボタン2つだけなので細くする・映像は横長16:9で受け取る）。
   測るもの＝出来上がり：実際に映っている絵の幅（映像の縦横比から自分で計算）が、題名の下の高さ×16/9 か、使える幅の9割以上あること。
   撮ったあとは欄が元の幅（284px）に戻り、ボタンがはみ出さない。縦向きは今までどおり。
   使い方: node _check/yokocam1867.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const M=p=>p.evaluate(()=>{const v=document.getElementById('vd'),st=document.getElementById('stage').getBoundingClientRect(),pn=document.getElementById('pn'),q=pn.getBoundingClientRect(),W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,hd=document.getElementById('hd').getBoundingClientRect();
  const ar=v.videoWidth/v.videoHeight, pw=Math.min(st.width,st.height*ar);   /* 実際に絵が出ている幅（はみ出さず収める＝contain を自分で計算） */
  let out=0;[].forEach.call(pn.querySelectorAll('button'),e=>{if(e.offsetParent===null)return;const r=e.getBoundingClientRect();if(r.right>q.right+0.5||r.left<q.left-0.5||r.bottom>H+0.5)out++;});
  const bs=document.getElementById('bShot').getBoundingClientRect();
  return {W,pw:Math.round(pw),sw:Math.round(st.width),sh:Math.round(st.height),free:Math.round(H-hd.bottom),pnw:Math.round(q.width),ar:+ar.toFixed(3),out,over:pn.scrollHeight-pn.clientHeight,bs:[Math.round(bs.width),Math.round(bs.height)]};});
for(const sz of [[844,390],[740,340],[667,375]]){
  const c=await b.newContext({viewport:{width:sz[0],height:sz[1]},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);const n='横'+sz.join('×')+' ';
  const m=await M(p), want=Math.min(m.free*16/9,sz[0]*0.8);
  ok(m.pw>=want-3&&m.sh>=m.free-2,n+'①映像が広い（絵の幅 '+m.pw+'px／目安 '+Math.round(want)+'px）',m);
  ok(m.out===0&&m.over<=0&&m.bs[0]>=80&&m.bs[1]>=44,n+'②「● 撮る」は欄に収まり、指で押せる大きさ',[m.out,m.over,m.bs]);
  await p.click('#bShot');await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000});await raf(p);
  const m2=await M(p); ok(m2.pnw>=280&&m2.out===0&&m2.over<=0,n+'③撮ったあとは欄が元の幅に戻り、ボタンは収まる',[m2.pnw,m2.out,m2.over]);
  ok(errs.length===0,n+'④ページのエラーなし',errs.slice(0,2)); await c.close(); }
{ const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
  const m=await M(p); ok(m.sw===390&&m.pnw===390&&m.out===0,'縦⑤縦向きは今までどおり（欄は下・横幅いっぱい）',m); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
