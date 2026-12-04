/* ★§1778 寸法写真作成：①「線を消す」「文字を消す」が「確定」のとなりに無い（別の段・横に22px以上はなれている）PC・スマホ縦・横
   ②「線を消す」を押すとその線が消える（場所を変えても働く） ③引き終わった線の端に丸い点が残らない（窓を開いている線には出る）
   ④メニューへ等の文字のふち取りが 1.8px 以下（前は 2.5px）
   使い方: node _check/sunpo_del.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const line=async(y)=>{ const A=await scr(400,y), B=await scr(1200,y); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300); };
   /* 端の点（画面）の白さ：点の中心から 3.6px 上（白い輪の所）の画素 */
   const ring=async(ix,iy)=>{ const P=await scr(ix,iy); return p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width, d=cv.getContext('2d').getImageData(Math.round((x-r.left)*q),Math.round((y-r.top-3.6)*q),1,1).data; return [d[0],d[1],d[2]]; },[P.x,P.y]); };
   await scr(0,0); await line(300);
   const pos=await p.evaluate(()=>{ const q=id=>{ const e=document.getElementById(id); const r=e.getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom,vis:!!e.offsetParent}; }; return {del:q('osDimDel'),ok:q('osDimOk')}; });
   const sameRow=Math.abs((pos.del.t+pos.del.b)/2-(pos.ok.t+pos.ok.b)/2)<14, gap=Math.max(pos.del.l-pos.ok.r,pos.ok.l-pos.del.r);
   ok(nm+' ①「線を消す」が「確定」のとなりに無い（別の段）', pos.del.vis&&pos.ok.vis&&!sameRow, {sameRow,gap:Math.round(gap)});
   const w1=await ring(400,300);
   await p.fill('#osDimV','500'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
   const w2=await ring(400,300);
   ok(nm+' ③引いている間（窓が開いている線）は端に白い点・確定したら点は消える', w1.every(c=>c>215)&&!w2.every(c=>c>215), {w1,w2});
   await line(700); const n1=await p.evaluate(()=>nnOsState().dims.length);
   await p.evaluate(()=>{ const e=document.getElementById('osDimDel'); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); e.click(); }); await p.waitForTimeout(300);
   const n2=await p.evaluate(()=>({n:nnOsState().dims.length,sh:document.getElementById('osDimSh').classList.contains('on')}));
   ok(nm+' ②「線を消す」でその線が消える', n1===2&&n2.n===1&&!n2.sh, {n1,n2});
   // 文字
   await p.waitForTimeout(400); await p.evaluate(()=>document.getElementById('osTxt').click()); const T=await scr(800,900); await p.mouse.click(T.x,T.y); await p.waitForTimeout(300);
   const pt=await p.evaluate(()=>{ const q=id=>{ const r=document.getElementById(id).getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom}; }; return {del:q('osTxtDel'),ok:q('osTxtOk'),on:document.getElementById('osTxtSh').classList.contains('on')}; });
   ok(nm+' ①b「文字を消す」も「確定」のとなりに無い', pt.on&&Math.abs((pt.del.t+pt.del.b)/2-(pt.ok.t+pt.ok.b)/2)>=14, pt.on);
   const sk=await p.evaluate(()=>[...document.querySelectorAll('#osPn .bar button,#osMicAuto')].filter(x=>x.offsetParent).map(x=>parseFloat(getComputedStyle(x).webkitTextStrokeWidth)||0));
   ok(nm+' ④文字のふち取りが細い（1〜2px・上のボタンは1.8px以下）', sk.length>=4&&sk.every(v=>v>=1&&v<=2)&&sk.slice(0,3).every(v=>v<=1.8), sk);
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
