/* §1998 納まり資料作成：折れ目の番でも角を動かせる
   角6つの形（0..5）で、折れ目の番にして
   ①角をつまんで、何も無い所で離す→その角がそこへ動く（折れ目は増えない） ②角を別の角（となりでない）まで引いて離す→折れ目が1本入り、つまんだ角は元の場所のまま
   ③引いている途中（相手に届く前）は角が指に付いて動き、届いたら元の場所へ戻る ④となりの角まで引いた→折れ目は入らない（角が動く）
   ⑤形の中をつまむ→形ごと動く ⑥指（ずらした打点）でも①②ができる ⑦エラーなし
   使い方: node _check/haru1998.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru);
 await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#999'; g.fillRect(0,0,1200,900); nnHaru.loadUrl(cv.toDataURL('image/png')); }); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
 const r=await p.evaluate(()=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(), o={};
   const ev=(t,x,y,pt)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x,clientY:R.top+y,pointerId:pt==='touch'?7:1,pointerType:pt||'mouse',bubbles:true,cancelable:true}));
   const I=q=>[(q[0]-V.ox)/V.s,(q[1]-V.oy)/V.s], sc=q=>[Math.round(q[0]*V.s+V.ox),Math.round(q[1]*V.s+V.oy)];
   ev('pointerdown',60,150); ev('pointermove',300,150); ev('pointerup',300,150); ev('pointerdown',300,150); ev('pointermove',300,220); ev('pointerup',300,220);
   const C=nnHaru.cur; if(!C.P) return {fail:'四角ができない'};
   /* 0(60,60) 1(330,60) 2(330,130) 3(330,230) 4(60,230) 5(60,130)：折れ目にできるのは 5-2 など */
   const SP=[[60,60],[330,60],[330,130],[330,230],[60,230],[60,130]], set=()=>{ C.P.length=0; SP.forEach(q=>C.P.push(I(q))); C.F.length=0; }, snap=()=>C.P.map(sc);
   set(); document.querySelector('.ax[data-a="f"]').click(); o.mode=nnHaru.mode;
   ev('pointerdown',60,130); ev('pointermove',45,150); ev('pointermove',30,170); ev('pointerup',30,170); o.a={P:snap(),F:C.F.length};
   set(); ev('pointerdown',60,130); ev('pointermove',150,128); o.mid=snap()[5]; o.line=(()=>{ const d=cv.getContext('2d').getImageData(Math.round(105*V.dpr),Math.round(129*V.dpr-4*V.dpr),1,Math.round(8*V.dpr)).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i+1]>110&&d[i]<70&&d[i+2]<110) n++; return n; })(); ev('pointermove',322,133); o.near=snap()[5]; ev('pointerup',322,133); o.b={P:snap(),F:JSON.stringify(C.F)};
   set(); ev('pointerdown',60,130); ev('pointermove',62,70); ev('pointermove',63,64); ev('pointerup',63,64); o.d={P:snap()[5],F:C.F.length};
   set(); ev('pointerdown',200,180); ev('pointermove',210,190); ev('pointerup',210,190); o.e=snap();
   set(); ev('pointerdown',60,130,'touch'); ev('pointermove',40,160,'touch'); ev('pointerup',40,160,'touch'); o.f1={P:snap()[5],F:C.F.length};
   set(); ev('pointerdown',60,130,'touch'); ev('pointermove',200,130,'touch'); ev('pointermove',330,130,'touch'); ev('pointerup',330,130,'touch'); o.f2={P:snap()[5],F:JSON.stringify(C.F)}; return o; });
 if(r.fail) ok(false,r.fail); else {
  const nr=(a,b)=>a&&Math.abs(a[0]-b[0])<=1&&Math.abs(a[1]-b[1])<=1;
  ok(r.mode==='f'&&nr(r.a.P[5],[30,170])&&r.a.F===0,'①折れ目の番で角をつまんで、何も無い所で離す→角がそこへ動く',{mode:r.mode,P5:r.a.P[5],F:r.a.F});
  ok(r.b.F==='[[2,5]]'&&nr(r.b.P[5],[60,130])&&nr(r.b.P[2],[330,130]),'②別の角まで引いて離す→折れ目が入り、角は元の場所のまま',{F:r.b.F,P5:r.b.P[5]});
  ok(nr(r.mid,[150,128])&&nr(r.near,[60,130]),'③途中は角が指に付いて動き、相手に届くと元の場所へ戻る',{mid:r.mid,near:r.near});
  ok(r.line>=1,'③b引いている途中、元の角の場所から指まで緑の線が見える（§1999）',r.line);
  ok(r.d.F===0&&nr(r.d.P,[63,64]),'④となりの角まで引いた→折れ目は入らない（角が動く）',r.d);
  ok(nr(r.e[0],[70,70])&&nr(r.e[3],[340,240]),'⑤形の中をつまむ→形ごと動く',[r.e[0],r.e[3]]);
  ok(nr(r.f1.P,[40,160])&&r.f1.F===0&&r.f2.F==='[[2,5]]'&&nr(r.f2.P,[60,130]),'⑥指でも同じ（動かす／折れ目）',{f1:r.f1,f2:r.f2}); }
 ok(errs.length===0,'⑦ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
