/* ★§1793 寸法写真作成・スマホ横：役物「自由」の窓＋キーボード（本人の画面写し「バグってる」）
   使い方: node _check/sunpo_fkb.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const p=await b.newPage({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+(process.argv[2]||'camera.html')); await p.waitForTimeout(1500);
 await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#8a9aa8'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.9)); });
 await p.waitForFunction(()=>nnOsState().img); await p.waitForTimeout(500);
 const kb=on=>p.evaluate(on=>{ const H=document.documentElement.clientHeight; window.__rv=window.__rv||window.visualViewport; const L=window.__ls=window.__ls||[]; Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>({offsetTop:0,offsetLeft:0,height:on?H-215:H,width:window.__rv.width,scale:1,addEventListener(){}})}); },on);
 const info=()=>p.evaluate(()=>{ const cv=document.getElementById('osCv'), sh=document.getElementById('osYkSh'), r=sh.getBoundingClientRect(), q=document.getElementById('osYkQ').closest('.tsz').getBoundingClientRect(), f=document.getElementById('osYkF').getBoundingClientRect(); let mx=0; document.querySelectorAll('#osYkF *').forEach(e=>{ if(e.offsetParent&&!e.closest('svg')) mx=Math.max(mx,e.getBoundingClientRect().right); }); return {cvT:cv.style.transform,on:sh.classList.contains('on'),shTop:Math.round(r.top),shBot:Math.round(r.bottom),kbo:sh.classList.contains('kbo'),qL:Math.round(q.left),qT:Math.round(q.top),fR:Math.round(f.right),fB:Math.round(f.bottom),fInnerR:Math.round(mx)}; });
 await p.evaluate(()=>document.getElementById('osYk').click());
 const r=await p.evaluate(()=>{const r=document.getElementById('osCv').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height};});
 await kb(true); await p.touchscreen.tap(r.x+r.w*0.5,r.y+r.h*0.55); await p.waitForTimeout(600);
 await p.evaluate(()=>{ const b=document.querySelector('#osYkSh [data-ys="f"]'); b.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true})); b.click(); }); await p.waitForTimeout(450);
 await p.evaluate(()=>document.querySelector('#osYkF [data-fadd]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))); await p.waitForTimeout(600);
 await p.fill('#osYkF [data-fp="0"]','100'); await p.fill('#osYkF [data-fh="0"]','20'); await p.waitForTimeout(500);
 const a=await info(), fo=await p.evaluate(()=>{ const e=document.activeElement, r=e.getBoundingClientRect(); return {tag:e.tagName,top:Math.round(r.top),bot:Math.round(r.bottom)}; }), vb=393-215-8;
 ok('①キーボードが出ている間：窓が画面の上へはみ出さない・下はキーボードの上・打っている欄が見える・写真を大きく飛ばさない', a.on&&a.shTop>=0&&a.shBot<=vb+1&&fo.tag==='INPUT'&&fo.top>=0&&fo.bot<=vb+1&&Math.abs(parseFloat((/-?[\d.]+/.exec(a.cvT)||[0])[0]))<=120, {a,fo});
 ok('②「個数」の段が段の欄に重ならない', a.qL>=a.fInnerR-1||a.qT>=a.fB-1, {qL:a.qL,qT:a.qT,fR:a.fInnerR,fB:a.fB});
 if(process.env.SHOT) await p.screenshot({path:process.env.SHOT});
 await kb(false); await p.evaluate(()=>document.getElementById('osYkOk').click()); await p.waitForTimeout(600);
 const c=await info(), foc=await p.evaluate(()=>!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.dimsh')));
 ok('③確定したあと：写真のずれが残らない・窓の中の欄にカーソルが残らない（キーボードを残さない）', !c.on&&c.cvT===''&&!foc, {c,foc});
 await p.evaluate(()=>{ document.getElementById('osCv').style.transform='translateY(-200px)'; }); const r2=await p.evaluate(()=>{const r=document.getElementById('osPh').getBoundingClientRect(); return {x:r.left+r.width*0.3,y:r.top+r.height*0.2};}); await p.touchscreen.tap(r2.x,r2.y); await p.waitForTimeout(300);
 ok('④念のための守り：窓が無いのに写真がずれていたら、触った瞬間に戻る', (await p.evaluate(()=>document.getElementById('osCv').style.transform))==='' );
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0); })();
