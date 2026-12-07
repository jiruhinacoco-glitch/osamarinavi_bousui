/* §1871→§1872 納まり資料作成：指で押したとき、角は指の位置ではなく指の右上（右24・上36）に置かれる。写真の左はし・下はしでは ずらしが減り、押せない場所が無い。
   ①指で押す→角は指から(+36,-52)の所（写真の納まり方は自分で計算して突き合わせる） ②そのまま指をずらす→角は同じだけ動く（差は保つ）
   ③置いた角は「指をその角の上に置いて」つまめる（跳ばない） ④「打点の位置が角に重なる所」に指を置いてもつまめる（角は増えない）
   ⑤マウスは今までどおり押した所 ⑥写真の左下の角・左はし・下はしにも指で置ける（押せない場所が無い） ⑧ずらしは寸法写真作成より小さい
   使い方: node _check/uchi1871.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html', IW=1200, IH=900, DX=24, DY=-36;
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦 ',w:390,h:760},{n:'横 ',w:844,h:390}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));const n=vp.n;
  const cdp=await c.newCDPSession(p); const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.evaluate(([w,h])=>new Promise(r=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#8a7a66'; g.fillRect(0,0,w,h);
    cv.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const f=document.getElementById('fPick'); f.files=dt.files; f.dispatchEvent(new Event('change')); r(); }); }),[IW,IH]);
  await p.waitForFunction(()=>window.nnGijiReady&&!nnGiji.camUI(),null,{timeout:15000}); await raf(p);
  const geo=()=>p.evaluate(([w,h])=>{ const st=document.getElementById('stage'),q=st.getBoundingClientRect(),s=Math.min(st.clientWidth/w,st.clientHeight/h); return {l:q.left,t:q.top,s,ox:(st.clientWidth-w*s)/2,oy:(st.clientHeight-h*s)/2}; },[IW,IH]);
  const scr=async i=>{ const g=await geo(), q=await p.evaluate(i=>nnGiji.pts[i],i); return q?{x:g.l+g.ox+q[0]*g.s,y:g.t+g.oy+q[1]*g.s}:null; };
  const g=await geo(), cx=g.l+g.ox+IW*g.s*0.5, cy=g.t+g.oy+IH*g.s*0.6;
  await T('touchStart',cx,cy); await raf(p); const a=await scr(0);
  ok(!!a&&Math.abs(a.x-(cx+DX))<1.5&&Math.abs(a.y-(cy+DY))<1.5,n+'①指で押すと、角は指から 右24・上36 の所に置かれる',a&&[+(a.x-cx).toFixed(1),+(a.y-cy).toFixed(1)]);
  await T('touchMove',cx+20,cy+14); await raf(p); const a2=await scr(0); await T('touchEnd'); await raf(p);
  ok(!!a2&&Math.abs(a2.x-(cx+20+DX))<1.5&&Math.abs(a2.y-(cy+14+DY))<1.5,n+'②そのまま指をずらすと、角は同じだけ動く（指との差は変わらない）',a2&&[+(a2.x-cx-20).toFixed(1),+(a2.y-cy-14).toFixed(1)]);
  const d0=await scr(0); await T('touchStart',d0.x+3,d0.y+2); await raf(p); const k1=await scr(0), n1=await p.evaluate(()=>nnGiji.pts.length);
  await T('touchMove',d0.x+3-25,d0.y+2+10); await raf(p); const k2=await scr(0); await T('touchEnd'); await raf(p);
  ok(n1===1&&Math.hypot(k1.x-d0.x,k1.y-d0.y)<1&&Math.abs(k2.x-(d0.x-25))<1.5&&Math.abs(k2.y-(d0.y+10))<1.5,n+'③角の上に指を置いてつまめる（跳ばない・角は増えない）',[n1,+(k1.x-d0.x).toFixed(1),+(k2.x-d0.x).toFixed(1),+(k2.y-d0.y).toFixed(1)]);
  const e0=await scr(0); await T('touchStart',e0.x-DX,e0.y-DY); await raf(p); const n2=await p.evaluate(()=>nnGiji.pts.length), m1=await scr(0);
  await T('touchMove',e0.x-DX+15,e0.y-DY); await raf(p); const m2=await scr(0); await T('touchEnd'); await raf(p);
  ok(n2===1&&Math.hypot(m1.x-e0.x,m1.y-e0.y)<1&&Math.abs(m2.x-(e0.x+15))<1.5,n+'④打点の位置が角に重なる所に指を置いてもつまめる（角は増えない）',[n2,+(m2.x-e0.x).toFixed(1)]);
  const mx=g.l+g.ox+IW*g.s*0.25, my=g.t+g.oy+IH*g.s*0.3; await p.mouse.move(mx,my); await p.mouse.down(); await p.mouse.up(); await raf(p); const mm=await scr(1);
  ok(!!mm&&Math.abs(mm.x-mx)<1.5&&Math.abs(mm.y-my)<1.5,n+'⑤マウスは今までどおり、押した所に置かれる',mm&&[+(mm.x-mx).toFixed(1),+(mm.y-my).toFixed(1)]);
  await p.click('#bRe'); await raf(p); const g2=await geo(), L=g2.l+g2.ox, Bm=g2.t+g2.oy+IH*g2.s, R6=[];
  for(const [fx,fy,wx,wy] of [[L+0.5,Bm-0.5,L,Bm],[L+0.5,Bm-150,L,null],[L+150,Bm-0.5,null,Bm]]){ await T('touchStart',fx,fy); await raf(p); await T('touchEnd'); await raf(p); const k=await p.evaluate(()=>nnGiji.pts.length-1), q=await scr(k); R6.push([wx===null?0:+(q.x-wx).toFixed(1),wy===null?0:+(q.y-wy).toFixed(1)]); }
  ok(R6.length===3&&R6.every(v=>Math.abs(v[0])<1.6&&Math.abs(v[1])<1.6),n+'⑥写真の左下の角・左はし・下はしにも、指で押して置ける',R6);
  ok(errs.length===0,n+'⑦ページのエラーなし',errs.slice(0,2)); await c.close(); }
const cam=fs.readFileSync('camera.html','utf8').match(/var DAIM_DX=(-?\d+), DAIM_DY=(-?\d+);/), me=fs.readFileSync(P,'utf8').match(/var AIM_DX=(-?\d+), AIM_DY=(-?\d+);/);
ok(!!cam&&!!me&&+me[1]===DX&&+me[2]===DY&&me[1]===cam[1]&&me[2]===cam[2],'⑧ずらしは 右24・上36（§1873 寸法写真作成 camera.html も同じ値）',[cam&&cam.slice(1),me&&me.slice(1)]);
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
