/* ★§1957 用途の窓は固定（指やマウスでつかんでも動かない・暗い所をなぞっても うしろが動かない）
   ①窓の地（見出しの横）をつかんで 120px 引く＝窓の位置が変わらない ②絵の上を斜めになぞる＝変わらない ③暗い所をなぞる＝窓もうしろのページも動かない
   ④暗さは前と同じ（.72）・暗い所を押すと閉じる・とじるで閉じる　4ページ×PC（マウス）／スマホ縦（指）
   使い方: node _check/yotofix1957.js [直す前の版の名前の頭（例 _b_）] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const DIR=process.argv[2]||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const pg of ['camera.html','kirokucho_demo.html','hacchu.html','shiyo_toroku.html']) for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
   const c=await b.newContext(o), p=await c.newPage(); await p.goto('http://localhost:8899/'+DIR+pg); await p.waitForTimeout(2500);
   const k=await p.evaluate(()=>document.querySelector('.nnYoto[data-yoto]').getAttribute('data-yoto'));
   await p.evaluate(k=>window.nnYotoOpen(k),k); await p.waitForTimeout(700);
   const pos=()=>p.evaluate(()=>{ const r=document.querySelector('#nnYotoW .bx').getBoundingClientRect(); const s=document.scrollingElement; return {l:Math.round(r.left),t:Math.round(r.top),sx:Math.round(s.scrollLeft),sy:Math.round(s.scrollTop),open:!document.getElementById('nnYotoW').hidden}; });
   const cdp=nm==='PC'?null:await c.newCDPSession(p);
   const drag=async(x,y,dx,dy)=>{ if(cdp){ const T=(t,X,Y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:X,y:Y}]});
       await T('touchStart',x,y); for(let i=1;i<=8;i++){ await T('touchMove',x+dx*i/8,y+dy*i/8); await p.waitForTimeout(20); } await T('touchEnd',0,0); }
     else { await p.mouse.move(x,y); await p.mouse.down(); await p.mouse.move(x+dx,y+dy,{steps:8}); await p.mouse.up(); } await p.waitForTimeout(250); };
   const g=await p.evaluate(()=>{ const q=s=>document.querySelector('#nnYotoW '+s).getBoundingClientRect(), bx=q('.bx'), tb=q('.hd .tb'), im=q('img'), cl=q('.hd button'); return {hx:(tb.right+cl.left)/2-4,hy:tb.top+8,ix:im.left+im.width/2,iy:im.top+im.height/2,dx:Math.max(4,bx.left/2),dy:bx.top/2>20?bx.top/2:bx.bottom+ (document.documentElement.clientHeight-bx.bottom)/2,mx:bx.left+bx.width/2}; });
   const p0=await pos(); await drag(g.hx,g.hy,40,110); const p1=await pos();
   ok(pg.replace('.html','')+' '+nm+' ①窓の地をつかんで引いても動かない', p1.open&&p1.l===p0.l&&p1.t===p0.t, {p0,p1});
   await drag(g.ix,g.iy,60,90); const p2=await pos();
   ok(pg.replace('.html','')+' '+nm+' ②絵の上をなぞっても動かない', p2.l===p0.l&&p2.t===p0.t, {p2});
   if(!p2.open){ await p.evaluate(k=>window.nnYotoOpen(k),k); await p.waitForTimeout(500); }
   await drag(g.mx,g.dy,50,-12); const p3=await pos();
   ok(pg.replace('.html','')+' '+nm+' ③暗い所をなぞっても窓もうしろも動かない', p3.l===p0.l&&p3.t===p0.t&&p3.sx===p0.sx&&p3.sy===p0.sy, {p3});
   if(!p3.open){ await p.evaluate(k=>window.nnYotoOpen(k),k); await p.waitForTimeout(500); }
   const dark=await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return getComputedStyle(w,'::before').backgroundColor.replace(/\s/g,'')+'|'+getComputedStyle(w).backgroundColor.replace(/\s/g,''); });
   if(cdp) await p.touchscreen.tap(g.mx,g.dy); else await p.mouse.click(g.mx,g.dy); await p.waitForTimeout(250); const c1=!(await pos()).open;
   await p.evaluate(k=>window.nnYotoOpen(k),k); await p.waitForTimeout(400); await p.evaluate(()=>document.querySelector('#nnYotoW .hd button').click()); await p.waitForTimeout(200); const c2=!(await pos()).open;
   ok(pg.replace('.html','')+' '+nm+' ④暗さは前と同じ・暗い所を押すと閉じる・とじるで閉じる', /0\.72/.test(dark)&&c1&&c2, {dark,c1,c2});
   await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
