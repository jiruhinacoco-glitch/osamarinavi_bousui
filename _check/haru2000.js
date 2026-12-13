/* §2000 納まり資料作成：拡大の窓にも、貼った面が出る（前に貼った分＋いま編集中の分）
   写真＝明るい灰(200)一色。1か所目に防水層（暗い）を貼って「＋もう1か所」。2か所目の横を引きはじめ、打点を1か所目の面の中／外へ動かす。
   ①打点が1か所目の面の中→窓の真ん中あたりが暗い（面が写っている） ②打点が面の外（遠く）→窓は写真の明るさのまま ③打点が面のふちの上→窓の左半分と右半分で明るさがちがう（ふちが見える）
   ④いま編集中の面（材料を貼ったあと角を動かす）も窓に出る ⑤エラーなし
   使い方: node _check/haru2000.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru);
 await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='rgb(200,200,200)'; g.fillRect(0,0,1200,900); nnHaru.loadUrl(cv.toDataURL('image/png')); }); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
 const r=await p.evaluate(()=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(), o={}, lp=document.getElementById('lp');
   const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x*V.s+V.ox,clientY:R.top+y*V.s+V.oy,pointerId:1,pointerType:'mouse',bubbles:true,cancelable:true}));   /* 写真のpxで指す（マウス＝ずらしなし） */
   /* 窓の中の四角（窓の幅・高さに対する割合）の明るさの平均 */
   const lum=(x0,x1,y0,y1)=>{ if(!lp||!lp.width||getComputedStyle(lp).visibility!=='visible') return -1; const d=lp.getContext('2d').getImageData(Math.round(lp.width*x0),Math.round(lp.height*y0),Math.max(1,Math.round(lp.width*(x1-x0))),Math.max(1,Math.round(lp.height*(y1-y0)))).data; let s=0,n=0; for(let i=0;i<d.length;i+=4){ s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11; n++; } return Math.round(s/n); };
   ev('pointerdown',200,300); ev('pointermove',700,300); ev('pointerup',700,300); ev('pointerdown',700,300); ev('pointermove',700,600); ev('pointerup',700,600);
   if(!nnHaru.cur.P) return {fail:'四角ができない'}; document.querySelector('.mt[data-m="bou"]').click();
   /* 横(200,300)→(700,300)・縦→(700,600) でできる形は平行四辺形 (200,300)(700,300)(1200,600)(700,600)。④いまの面：角(700,600)をつまんで少し動かす。窓の右上（面の中）は暗く、左下（面の外）は明るい */
   ev('pointerdown',700,600); ev('pointermove',705,605); o.cur=[lum(.6,.95,.08,.4),lum(.05,.4,.6,.92)]; ev('pointerup',705,605);
   document.getElementById('bNext').click(); o.done=nnHaru.done.length;
   ev('pointerdown',1000,800); ev('pointermove',700,450); o.inside=lum(.1,.9,.1,.9);
   ev('pointermove',1050,820); o.outside=lum(.1,.9,.1,.9);
   ev('pointermove',448,450); o.edge=[lum(.03,.3,.1,.9),lum(.7,.97,.1,.9)]; ev('pointerup',448,450); return o; });
 if(r.fail) ok(false,r.fail); else {
  ok(r.done===1&&r.inside>=0&&r.inside<175,'①打点が前に貼った面の中→拡大の窓に面が写る（暗い）',{done:r.done,lum:r.inside});
  ok(r.outside>185,'②打点が面の外→窓は写真の明るさのまま',r.outside);
  ok(r.edge[0]>185&&r.edge[1]<175,'③打点が面の左のふちの上→窓の左は写真・右は面（ふちが見える）',r.edge);
  ok(r.cur[0]>=0&&r.cur[0]<175&&r.cur[1]>185,'④いま編集中の面も窓に出る（角の右上＝面・左下＝写真）',r.cur); }
 ok(errs.length===0,'⑤ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
