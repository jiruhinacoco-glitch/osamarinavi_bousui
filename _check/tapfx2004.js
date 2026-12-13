/* §2004 用途の窓の上でも、タッチの光・なぞりの線が見える（窓の下に隠れない）
   現場記録帳（スマホ縦）で「用途」の窓を開き、窓のまん中を押す／なぞる。
   ①窓が開いている ②光（.tapfx）が出る ③光の重なり順が、押した所にある物（窓とその親すべて）のどれよりも上
   ④画面の写しで、押した所が光の色（明るい黄〜白）になっている ⑤なぞりの線のキャンバスも窓より上 ⑥エラーなし
   使い方: node _check/tapfx2004.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'kirokucho_demo.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>typeof window.nnYotoOpen==='function'); await p.waitForTimeout(800);
 await p.evaluate(()=>window.nnYotoOpen('klist')); await p.waitForTimeout(500);
 const r=await p.evaluate(async()=>{ const w=document.getElementById('nnYotoW'), o={open:!!w&&!w.hidden}; if(!o.open) return o;
   const bx=w.querySelector('.bx').getBoundingClientRect(), x=Math.round(bx.left+bx.width/2), y=Math.round(bx.top+bx.height*.45); o.x=x; o.y=y;
   /* 押した所にある物と、その親すべての重なり順のうち、いちばん大きい数 */
   let top=0; document.elementsFromPoint(x,y).forEach(e=>{ for(let q=e;q&&q!==document.documentElement;q=q.parentElement){ const z=parseInt(getComputedStyle(q).zIndex,10); if(z>top) top=z; } }); o.top=top;
   const ev=(t,X,Y,id)=>document.elementFromPoint(x,y).dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:X,clientY:Y,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
   ev('pointerdown',x,y,3); const g=document.querySelector('.tapfx'); o.glow=!!g; if(g){ o.gz=parseInt(getComputedStyle(g).zIndex,10); g.getAnimations({subtree:true}).forEach(a=>{ a.pause(); a.currentTime=a.effect.getComputedTiming().duration*.3; }); }
   return o; });
 ok(r.open,'①用途の窓が開いている');
 if(r.open){ ok(r.glow,'②窓の上を押すと光が出る');
  ok(r.glow&&r.gz>r.top,'③光の重なり順が、押した所の窓より上',{光:r.gz,窓:r.top});
  const px=await p.evaluate(async q=>{ return q; },r); const buf=await p.screenshot({clip:{x:r.x-1,y:r.y-1,width:3,height:3}});
  const col=await p.evaluate(async b64=>{ const im=new Image(); im.src='data:image/png;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=3; c.height=3; const g=c.getContext('2d'); g.drawImage(im,0,0); const d=g.getImageData(1,1,1,1).data; return [d[0],d[1],d[2]]; },buf.toString('base64'));
  ok(col[0]>=240&&col[1]>=200,'④画面の写し：押した所が光の色（明るい黄〜白）',col);
  const tz=await p.evaluate(async o=>{ const ev=(t,X,Y)=>window.dispatchEvent(new PointerEvent(t,{pointerId:4,clientX:X,clientY:Y,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
    ev('pointerdown',o.x-60,o.y+40); for(let i=1;i<=6;i++){ await new Promise(r=>setTimeout(r,12)); ev('pointermove',o.x-60+i*20,o.y+40); } await new Promise(r=>requestAnimationFrame(r)); const c=document.getElementById('nnTrail'); return c?parseInt(getComputedStyle(c).zIndex,10):-1; },r);
  ok(tz>r.top,'⑤なぞりの線も窓より上',{線:tz,窓:r.top}); }
 ok(errs.length===0,'⑥ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
