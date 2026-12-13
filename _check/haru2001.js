/* §2001 納まり資料作成：書き出した絵（送信・LINE・保管）には、折れ目の点線を出さない（編集中の画面には出す）
   写真＝灰(200)一色。角6つの形に折れ目 (60..)-(…) を1本。防水層を貼る。
   ①書き出しの絵：折れ目の線の上に、白い点（点線）が無い ②書き出しの絵：折れ目の所は、まわりの面より少し暗い筋になっている（折り目は分かる）
   ③編集中の画面：折れ目の線の上に白い点線がある（今までどおり） ④書き出しでも面は貼られている・面の外は写真のまま ⑤エラーなし
   使い方: node _check/haru2001.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:1366,height:768}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru);
 await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='rgb(200,200,200)'; g.fillRect(0,0,1200,900); nnHaru.loadUrl(cv.toDataURL('image/png')); }); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
 const r=await p.evaluate(()=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(), o={};
   const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x*V.s+V.ox,clientY:R.top+y*V.s+V.oy,pointerId:1,pointerType:'mouse',bubbles:true,cancelable:true}));
   ev('pointerdown',200,300); ev('pointermove',700,300); ev('pointerup',700,300); ev('pointerdown',700,300); ev('pointermove',700,600); ev('pointerup',700,600);
   const C=nnHaru.cur; if(!C.P) return {fail:'四角ができない'};
   [[200,200],[1000,200],[1000,450],[1000,700],[200,700],[200,450]].forEach((q,i)=>{ C.P[i]=q; }); C.F.length=0; C.F.push([2,5]);   /* 折れ目＝y=450 の横線（x 200〜1000） */
   document.querySelector('.mt[data-m="bou"]').click();
   /* y=450 の線の上を x=260〜940 で読む：白い点（3色とも 205 以上）の数と、明るさの平均。比べる相手＝線から 40px 上下の面 */
   const scan=(g,k,ox,oy)=>{ let white=0, s=0, n=0, s2=0, n2=0; for(let x=260;x<=940;x+=1){ const d=g.getImageData(Math.round(x*k+ox),Math.round(450*k+oy),1,1).data; if(d[0]>205&&d[1]>205&&d[2]>205) white++; s+=d[0]*.3+d[1]*.59+d[2]*.11; n++;
       [410,490].forEach(y=>{ const e=g.getImageData(Math.round(x*k+ox),Math.round(y*k+oy),1,1).data; s2+=e[0]*.3+e[1]*.59+e[2]*.11; n2++; }); } return {white,line:Math.round(s/n),face:Math.round(s2/n2)}; };
   const e=nnHaru.exportCanvas(), ke=e.width/1200, ge=e.getContext('2d'); o.ex=scan(ge,ke,0,0);
   const px=(x,y)=>{ const d=ge.getImageData(Math.round(x*ke),Math.round(y*ke),1,1).data; return [d[0],d[1],d[2]]; }; o.out=px(100,100); o.inn=px(600,300);
   /* 画面の点線は幅1px弱で、にじんで「真っ白」にはならない（実測で明るさ130前後・下の濃い線は80前後）。だから「同じ横1列の中で、いちばん暗い点より25以上明るい点」の数で数える */
   const gs=cv.getContext('2d'), k=V.s*V.dpr; let best=0; for(let dy=-2;dy<=2;dy++){ const row=[]; for(let x=260;x<=940;x++){ const d=gs.getImageData(Math.round(x*k+V.ox*V.dpr),Math.round(450*k+V.oy*V.dpr)+dy,1,1).data; row.push(Math.min(d[0],d[1],d[2])); }
     const mn=Math.min.apply(null,row), dark=row.filter(v=>v<=mn+8).length, lit=row.filter(v=>v>=mn+25).length; if(dark>=100&&lit>best) best=lit; } o.scr={dots:best}; return o; });
 if(r.fail) ok(false,r.fail); else {
  ok(r.ex.white===0,'①書き出しの絵：折れ目の上に白い点線が無い',r.ex);
  ok(r.ex.line<=r.ex.face-8,'②書き出しの絵：折れ目は、まわりの面より少し暗い筋（折り目は分かる）',r.ex);
  ok(r.scr.dots>=100,'③編集中の画面：折れ目の白い点線は今までどおりある',r.scr);
  ok(Math.abs(r.out[0]-200)<=3&&r.inn[0]<170,'④書き出しでも面は貼られている・面の外は写真のまま',[r.out,r.inn]); }
 ok(errs.length===0,'⑤ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
