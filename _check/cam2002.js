/* §2002 カメラ：4つの大きなボタン（納まり資料作成・寸法写真作成・写真台帳作成・図面作成＋材料積算）は、押している間も下に沈まない
   ①〜④ 各ボタン：マウスを押したまま測って、上端の位置が押す前と同じ（1px未満）・枠の下の影（::before の box-shadow）も同じ  ×（PC／スマホ縦）
   ⑤エラーなし   使い方: node _check/cam2002.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'camera.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 for(const [nm,o] of [['PC',{viewport:{width:1366,height:768}}],['スマホ縦',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'}]]){
  const c=await b.newContext(o); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto(B+P+'?v=x'); await p.waitForSelector('#nnEntry .nnEnCard'); await p.waitForTimeout(700);
  const n=await p.locator('#nnEntry .nnEnCard').count(); ok(n===4,nm+'：大きなボタンが4つ',n);
  for(let i=0;i<n;i++){ const m=()=>p.evaluate(i=>{ const e=document.querySelectorAll('#nnEntry .nnEnCard')[i], r=e.getBoundingClientRect(); return {x:r.left+40,y:r.top+r.height/2,top:r.top,sh:getComputedStyle(e,'::before').boxShadow+'|'+getComputedStyle(e).boxShadow,tf:getComputedStyle(e).transform}; },i);
   const a0=await m(); await p.mouse.move(a0.x,a0.y); await p.waitForTimeout(120); const a=await m();   /* PCは乗せただけで橙色に光る（別の指定）ので、「乗せた状態」と比べる */ await p.mouse.down(); await p.waitForTimeout(250); const d=await m(); await p.mouse.move(2,2); await p.mouse.up(); await p.waitForTimeout(80);
   ok(Math.abs(d.top-a.top)<1&&d.sh===a.sh,nm+'：'+(i+1)+'つ目 押している間も沈まない（位置・下の影が同じ）',{前:Math.round(a.top*10)/10,押:Math.round(d.top*10)/10,tf:d.tf,影同じ:d.sh===a.sh}); }
  await c.close(); }
 ok(errs.length===0,'⑤ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
