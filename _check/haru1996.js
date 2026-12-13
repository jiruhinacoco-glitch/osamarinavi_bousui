/* §1996 納まり資料作成：指で直接触った角を最優先でつかむ（前は「指の右24・上36」の近くの角を先に探し、触った角の右上にある別の角をつかんでいた）
   本人の写しと同じ形（細長い四角・左下の角の右上に別の角）で確かめる。
   ①左の角を直接触る→その角が選ばれる ②そのまま20px動かす→その角だけが20px動く（となりの角は動かない） ③下の角も同じ
   ④「＋」を直接触る→右上に角があっても「＋」が効く（角が1つ増える） ⑤何も無い所を触り、ずらした打点が角に乗る→その角をつかめる（§1971 のまま）
   使い方: node _check/haru1996.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru);
 await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#999'; g.fillRect(0,0,1200,900); nnHaru.loadUrl(cv.toDataURL('image/png')); }); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
 /* 画面のpx（写真の枠の左上から）で指を置く。マウスで横→縦をなぞって四角を作り、角を本人の写しの並びに置き直す */
 const r=await p.evaluate(()=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(), o={};
   const ev=(t,x,y,pt)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x,clientY:R.top+y,pointerId:pt==='mouse'?1:7,pointerType:pt||'touch',bubbles:true,cancelable:true}));
   const I=q=>[(q[0]-V.ox)/V.s,(q[1]-V.oy)/V.s], sc=q=>[Math.round(q[0]*V.s+V.ox),Math.round(q[1]*V.s+V.oy)];
   ev('pointerdown',60,150,'mouse'); ev('pointermove',300,150,'mouse'); ev('pointerup',300,150,'mouse'); ev('pointerdown',300,150,'mouse'); ev('pointermove',300,220,'mouse'); ev('pointerup',300,220,'mouse');
   const C=nnHaru.cur; if(!C.P||C.P.length!==4){ o.fail='四角ができない'; return o; }
   /* A＝左の角(42,190)、B＝その右上(80,175)＝Aから(＋38,−15)…指の右24・上36の点(66,154)から Bまで約25px。C＝右(272,217)、D＝下(245,236)＝Dの右上(269,200)から Cまで約17px */
   const SP=[[42,190],[80,175],[272,217],[245,236]]; SP.forEach((q,i)=>{ C.P[i]=I(q); });
   const snap=()=>C.P.map(sc);
   ev('pointerdown',42,190); o.selA=nnHaru.sel; ev('pointermove',42,210); ev('pointerup',42,210); o.afterA=snap();
   C.P[0]=I(SP[0]); ev('pointerdown',245,236); o.selD=nnHaru.sel; ev('pointermove',245,256); ev('pointerup',245,256); o.afterD=snap(); C.P[3]=I(SP[3]);
   /* ④「＋」：下の辺 D→A の真ん中 (143.5,213)。その右上(167.5,177)には角が無いので、辺 A→B を長くして B を「＋」の右上に置いた形で確かめる */
   const SP2=[[40,230],[120,150],[300,150],[300,230]]; SP2.forEach((q,i)=>{ C.P[i]=I(q); }); const m=[(40+300)/2,230];   /* 下の辺の「＋」(170,230) */
   C.P[1]=I([194,194+0]);   /* 角Bを「＋」の右上（＋24,−36）へ */
   const n0=C.P.length; ev('pointerdown',m[0],m[1]); ev('pointerup',m[0],m[1]); o.nPlus=[n0,C.P.length]; o.selPlus=nnHaru.sel;
   /* ⑤何も無い所（形の外）を触り、ずらした打点が角に乗る */
   const SP3=[[100,100],[300,100],[300,220],[100,220]]; while(C.P.length>4) C.P.pop(); SP3.forEach((q,i)=>{ C.P[i]=I(q); });
   ev('pointerdown',100-24,220+36); o.selAim=nnHaru.sel; ev('pointermove',100-24+10,220+36); ev('pointerup',100-24+10,220+36); o.afterAim=snap(); return o; });
 if(r.fail){ ok(false,r.fail); } else {
  ok(r.selA===0,'①左の角を直接触る→その角（0番）が選ばれる（前は右上の角＝1番）',r.selA);
  ok(r.afterA&&Math.abs(r.afterA[0][1]-210)<=1&&Math.abs(r.afterA[0][0]-42)<=1&&Math.abs(r.afterA[1][0]-80)<=1&&Math.abs(r.afterA[1][1]-175)<=1,'②20px動かす→触った角だけ動く（となりは動かない）',r.afterA&&r.afterA.slice(0,2));
  ok(r.selD===3&&Math.abs(r.afterD[3][1]-256)<=1&&Math.abs(r.afterD[2][1]-217)<=1,'③下の角も同じ（3番が動き、右上の2番は動かない）',{sel:r.selD,P:r.afterD&&r.afterD.slice(2)});
  ok(r.nPlus[1]===r.nPlus[0]+1,'④「＋」を直接触る→右上に角があっても角が1つ増える',r.nPlus);
  ok(r.selAim===3&&Math.abs(r.afterAim[3][0]-110)<=1,'⑤何も無い所を触って、ずらした打点が角に乗る→その角をつかめる（今までどおり）',{sel:r.selAim,P:r.afterAim&&r.afterAim[3]}); }
 ok(errs.length===0,'⑥ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
