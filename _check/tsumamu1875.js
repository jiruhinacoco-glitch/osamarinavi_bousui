/* §1875 納まり資料作成：丸（打点）以外の所を2本指でつまむと、写真を拡大・縮小できる。
   写真の中に赤い四角（場所と大きさが分かっている）を描いておき、**画面写しの画素から**赤い四角の幅と中心を測る（ページの計算値を使わない）。
   ①2本指を広げる→赤い四角が広げた割合だけ大きくなる・つまんだ中心の下にあった所は動かない・角は増えない（1本目で勝手に置かれない）
   ②拡大したまま指で押す→角は指の右上（24/36）に置かれる（拡大中もずれない） ③2本指をせばめる→元の大きさまで戻る（それより小さくならない）
   ④置いてある丸を1本目でつまんでいるときは、2本目を置いても拡大しない（丸が動く） ⑤「材料を貼る」でつまんでも板は増えない・拡大はできる
   使い方: node _check/tsumamu1875.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,210):'')); };
const P=process.argv[2]||'shisaku_sekou.html', IW=1200, IH=900, RQ=[540,400,120,100];   // 赤い四角：x,y,幅,高さ（写真のpx）
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦 ',w:390,h:760},{n:'横 ',w:844,h:390}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));const n=vp.n;
  const cdp=await c.newCDPSession(p); const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:q[2]===undefined?i+1:q[2]}))});
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.evaluate(([w,h,R])=>new Promise(r=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#8a8f96'; g.fillRect(0,0,w,h); g.fillStyle='#ff0000'; g.fillRect(R[0],R[1],R[2],R[3]);
    cv.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const f=document.getElementById('fPick'); f.files=dt.files; f.dispatchEvent(new Event('change')); r(); }); }),[IW,IH,RQ]);
  await p.waitForFunction(()=>window.nnGijiReady&&!nnGiji.camUI(),null,{timeout:15000}); await raf(p);
  // 画面写しから赤い四角を探す（画素で測る）
  const red=async()=>{ await raf(p); const png=await p.screenshot(); return p.evaluate(async(b64)=>{ const im=new Image(); await new Promise(r=>{ im.onload=r; im.src='data:image/png;base64,'+b64; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const d=g.getImageData(0,0,c.width,c.height).data;
    let x0=1e9,x1=-1,y0=1e9,y1=-1; for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const i=(y*c.width+x)*4; if(d[i]>200&&d[i+1]<70&&d[i+2]<70){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } } return x1<0?null:{w:x1-x0+1,h:y1-y0+1,cx:(x0+x1+1)/2,cy:(y0+y1+1)/2}; },png.toString('base64')); };
  const N=()=>p.evaluate(()=>({pts:nnGiji.pts.length,bo:nnGiji.boards.length}));
  const r0=await red(); const cx=r0.cx, cy=r0.cy;
  // ①つまんで広げる：赤い四角の中心をはさんで 左右40px → 左右100px（2.5倍）
  await T('touchStart',[[cx-40,cy]]); await T('touchStart',[[cx-40,cy],[cx+40,cy]]); for(const d of [55,70,85,100]) await T('touchMove',[[cx-d,cy],[cx+d,cy]]); await T('touchEnd',[]);
  const r1=await red(), n1=await N();
  ok(!!r1&&Math.abs(r1.w/r0.w-2.5)<0.08&&Math.abs(r1.cx-cx)<2.5&&Math.abs(r1.cy-cy)<2.5&&n1.pts===0,n+'①2本指を広げると、広げた割合（2.5倍）だけ大きくなる・つまんだ中心は動かない・角は勝手に置かれない',{k:+(r1.w/r0.w).toFixed(3),dx:+(r1.cx-cx).toFixed(1),dy:+(r1.cy-cy).toFixed(1),pts:n1.pts});
  // ②拡大したまま指で1回押す：赤い四角の左上の角をねらう（指は 左24・下36 に置く）
  const tx=r1.cx-r1.w/2, ty=r1.cy-r1.h/2; await T('touchStart',[[tx-24,ty+36]]); await raf(p); await T('touchEnd',[]); await raf(p);
  const pt=await p.evaluate(()=>nnGiji.pts[0]);
  ok(!!pt&&Math.abs(pt[0]-RQ[0])<2.5&&Math.abs(pt[1]-RQ[1])<2.5,n+'②拡大したまま押すと、角は指の右上（24/36）＝ねらった所（赤い四角の左上）に置かれる',pt&&[+pt[0].toFixed(1),+pt[1].toFixed(1)]);
  // ④置いてある丸を1本目でつまみ、2本目を置いて広げても拡大しない・丸は1本目について動く
  await T('touchStart',[[tx,ty]]); await T('touchStart',[[tx,ty],[tx+120,ty+60]]); await T('touchMove',[[tx+20,ty+10],[tx+200,ty+120]]); await raf(p); const pt2=await p.evaluate(()=>nnGiji.pts[0]); await T('touchEnd',[]);
  const r4=await red(), n4=await N();
  ok(Math.abs(r4.w-r1.w)<1.5&&n4.pts===1&&Math.abs((pt2[0]-pt[0])-20/(r1.w/RQ[2]))<1.5,n+'④丸をつまんでいるときは、2本目を置いても拡大しない（丸が動く・角は増えない）',{w:[r1.w,r4.w],pts:n4.pts,mv:+(pt2[0]-pt[0]).toFixed(1)});
  // ③せばめる：元より小さくはならない
  const m=[r4.cx,r4.cy]; await T('touchStart',[[m[0]-150,m[1]+70]]); await T('touchStart',[[m[0]-150,m[1]+70],[m[0]+150,m[1]+70]]); for(const d of [100,60,30,12]) await T('touchMove',[[m[0]-d,m[1]+70],[m[0]+d,m[1]+70]]); await T('touchEnd',[]);
  const r3=await red(), n3=await N();
  ok(Math.abs(r3.w-r0.w)<1.5&&Math.abs(r3.cx-r0.cx)<1.5&&Math.abs(r3.cy-r0.cy)<1.5&&n3.pts===1,n+'③2本指をせばめると元の大きさ・元の位置に戻る（それより小さくならない・角は増えない）',{w:[r0.w,r3.w],pts:n3.pts});
  // ⑤材料を貼る の画面でも：つまんで板は増えない・拡大できる
  await p.evaluate(([w,h])=>nnGiji.setPts([[w*0.3,h*0.55],[w*0.7,h*0.55],[w*0.88,h*0.9],[w*0.12,h*0.9]]),[IW,IH]); await raf(p);
  await p.click('#bGo'); await raf(p); await p.click('#mats .fc[data-m="0"]'); await raf(p); const b0=await N(), z0=await p.evaluate(()=>nnGiji.view().s);
  const q=await p.evaluate(()=>{ const r=document.getElementById('stage').getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]; });
  await T('touchStart',[[q[0]-40,q[1]]]); await T('touchStart',[[q[0]-40,q[1]],[q[0]+40,q[1]]]); for(const d of [60,80]) await T('touchMove',[[q[0]-d,q[1]],[q[0]+d,q[1]]]); await T('touchEnd',[]); await raf(p);
  const b1=await N(), z1=await p.evaluate(()=>nnGiji.view().s);
  ok(b1.bo===b0.bo&&b0.bo>=1&&Math.abs(z1/z0-2)<0.08,n+'⑤「材料を貼る」でつまんでも板は増えない・2倍に拡大できる',{bo:[b0.bo,b1.bo],k:+(z1/z0).toFixed(3)});
  ok(errs.length===0,n+'⑥ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
