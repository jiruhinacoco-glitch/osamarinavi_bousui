/* §1862 納まり資料作成（shisaku_sekou.html）スマホ横向き：操作の欄は写真の右に立ち、写真は題名の下の高さをすべて使う。
   欄は3つの場面（面を合わせる／貼る／材料・積算）とも高さに収まり、ボタンは欄からはみ出さない。横向きのまま板を指で動かせる。縦向きは今までどおり（欄は写真の下）。
   使い方: node _check/yoko1862.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const M=p=>p.evaluate(()=>{const st=document.getElementById('stage').getBoundingClientRect(),pn=document.getElementById('pn'),q=pn.getBoundingClientRect(),hd=document.getElementById('hd').getBoundingClientRect(),H=document.documentElement.clientHeight;
  let out=0;[].forEach.call(pn.querySelectorAll('button,select,input,label,#info'),e=>{if(e.offsetParent===null)return;const r=e.getBoundingClientRect();if(r.right>q.right+0.5||r.left<q.left-0.5)out++;});
  return {sh:Math.round(st.height),sw:Math.round(st.width),free:Math.round(H-hd.bottom),right:q.left>=st.right-1,below:q.top>=st.bottom-1,over:pn.scrollHeight-pn.clientHeight,out};});
for(const sz of [[844,390],[740,340]]){
  const c=await b.newContext({viewport:{width:sz[0],height:sz[1]},isMobile:true,hasTouch:true,deviceScaleFactor:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto('http://localhost:8899/'+P);await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});const n='横'+sz.join('×')+' ';
  const m1=await M(p); ok(m1.right&&m1.sh>=m1.free-2&&m1.sw>=sz[0]*0.6,n+'①欄は写真の右・写真は題名の下の高さをすべて使う（'+m1.sh+'／'+m1.free+'px）',m1);
  ok(m1.over<=0&&m1.out===0,n+'②「面を合わせる」の欄が収まる',[m1.over,m1.out]);
  await p.click('#bGo');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m2=await M(p); ok(m2.right&&m2.sh>=m2.free-2&&m2.over<=0&&m2.out===0,n+'③「貼る」の欄が収まる（送らずに全部のボタンが見える）',m2);
  const q=await p.evaluate(()=>{const G=nnGiji,bb=G.boards[0],v=G.view(),t=G.proj(bb.x+300,bb.y+300,50);return {x:bb.x,y:bb.y,sx:t[0]*v.s+v.ox,sy:t[1]*v.s+v.oy};});
  const r=await p.locator('#cv').boundingBox();
  await p.mouse.move(r.x+q.sx,r.y+q.sy);await p.mouse.down();await p.mouse.move(r.x+q.sx+50,r.y+q.sy+20,{steps:6});await p.mouse.up();
  const q2=await p.evaluate(()=>({x:nnGiji.boards[0].x,y:nnGiji.boards[0].y,sel:nnGiji.sel}));
  ok(q.sy>0&&q.sy<r.height&&(q2.x!==q.x||q2.y!==q.y)&&q2.sel===0,n+'④横向きのまま、板を指で動かせる',[q,q2]);
  await p.click('#bMat');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m3=await M(p); ok(m3.right&&m3.over<=0&&m3.out===0,n+'⑤「材料・積算」の欄が収まる',m3);
  ok(errs.length===0,n+'⑥ページのエラーなし',errs.slice(0,2)); await c.close(); }
{ const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const p=await c.newPage();
  await p.goto('http://localhost:8899/'+P);await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.click('#bGo');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m=await M(p); ok(m.below&&!m.right&&m.sw===390&&m.sh>250,'縦⑦縦向きは今までどおり（欄は写真の下・写真は横幅いっぱい）',m); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
