/* ★§2066 用途の窓：スワイプでめくる／めくるときに次の絵が右から滑りこむ（2026-12-18）
   本人「左にスワイプしたら、右から次の画像が素早くスライドして出てくるような演出にして。用途の動き全てそうして」
   5ページ（記録帳・発注・カメラ・仕様登録・図面積算）で、iPhone の大きさ・本物の指の動き（CDP のタッチ）で：
   ① 左にスワイプ → 次の絵（1/N → 2/N）。窓は閉じない
   ② めくった直後（途中）：前の絵の写しが左へ、新しい絵は右から（新しい絵が右にずれている）
   ③ 動きが終わると、写しは消え、新しい絵は元の位置（ずれ0）
   ④ 右にスワイプ → 前の絵へ戻る。途中は新しい絵が左にずれている（逆向き）
   ⑤ ▶ボタンでも同じ動き（右から）
   ⑥ 縦に動かしただけではめくらない
   使い方：node _check/yotoswipe.js（http://localhost:8899 が要る） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
const PAGES=[['kirokucho_demo.html','kdash'],['hacchu.html',null],['camera.html','daicho'],['shiyo_toroku.html',null],['zumen_sekisan.html',null]];
(async()=>{ const b=await chromium.launch();
 for(const [f,k0] of PAGES){
  const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const cdp=await ctx.newCDPSession(p);
  const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const swipe=async(x0,y0,x1,y1)=>{ await T('touchStart',x0,y0); for(let i=1;i<=6;i++){ await T('touchMove',x0+(x1-x0)*i/6,y0+(y1-y0)*i/6); await p.waitForTimeout(12); } await T('touchEnd'); };
  await p.goto('http://localhost:8899/'+f); await p.waitForTimeout(1500);
  /* 紙芝居（.sl）になる用途を1つ探して開く */
  const k=await p.evaluate(k0=>{ const ks=k0?[k0]:[...document.querySelectorAll('.nnYoto[data-yoto]')].map(y=>y.getAttribute('data-yoto'));
    for(const k of ks){ try{ window.nnYotoOpen(k); }catch(_){ continue; } const w=document.getElementById('nnYotoW'); if(w&&!w.hidden&&w.classList.contains('sl')&&!w.querySelector('.nx').disabled) return k; if(w) w.hidden=true; } return null; },k0);
  if(!k){ ok(false,f+'：めくれる用途の窓が開けない'); await ctx.close(); continue; }
  await p.waitForFunction(()=>{ const w=document.getElementById('nnYotoW'); const im=w.querySelector('img'); return getComputedStyle(w).visibility!=='hidden'&&im.complete&&im.naturalWidth>0; },null,{timeout:5000}).catch(()=>{});
  await p.waitForTimeout(300);
  const st=()=>p.evaluate(()=>{ const w=document.getElementById('nnYotoW'), im=w.querySelector('img'), cl=w.querySelector('img.nn-ysl');
    const mx=e=>{ const m=getComputedStyle(e).transform; if(!m||m==='none') return 0; return +(m.split(',')[4]); };
    return {hid:w.hidden, n:(w.querySelector('.nv i')||{}).textContent, imX:mx(im), cl:!!cl, clX:cl?mx(cl):null}; });
  const r=await p.evaluate(()=>{ const im=document.querySelector('#nnYotoW img'); const b=im.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2,b.width]; });
  const s0=await st();
  await swipe(r[0]+r[2]*0.3,r[1],r[0]-r[2]*0.3,r[1]+4); await p.waitForFunction(()=>{ const c=document.querySelector('#nnYotoW img.nn-ysl'); const a=c&&c.getAnimations()[0]; return a&&a.currentTime>40&&a.currentTime<160; },null,{timeout:2000,polling:'raf'}).catch(()=>{});  /* 絵の読み込み待ちがあるので、動きが始まってから測る（時間で待たない） */
  const s1=await st();
  ok(!s1.hid&&/^2 \//.test(s1.n||''),`${f}（${k}）①左スワイプで次へ（${s0.n} → ${s1.n}・窓${s1.hid?'閉じた':'開いたまま'}）`);
  ok(s1.cl&&s1.imX>0&&s1.clX<0,`${f} ②途中：新しい絵は右から（ずれ ${Math.round(s1.imX)}）・前の絵の写しは左へ（${Math.round(s1.clX)}）`);
  await p.waitForFunction(()=>!document.querySelector('#nnYotoW img.nn-ysl'),null,{timeout:3000}).catch(()=>{});
  const s2=await st();
  ok(!s2.cl&&Math.abs(s2.imX)<0.5,`${f} ③終わると写しは消え、絵は元の位置（ずれ ${s2.imX}）`);
  await swipe(r[0]-r[2]*0.3,r[1],r[0]+r[2]*0.3,r[1]+4); await p.waitForFunction(()=>{ const c=document.querySelector('#nnYotoW img.nn-ysl'); const a=c&&c.getAnimations()[0]; return a&&a.currentTime>40&&a.currentTime<160; },null,{timeout:2000,polling:'raf'}).catch(()=>{});
  const s3=await st();
  ok(/^1 \//.test(s3.n||'')&&s3.imX<0&&s3.clX>0,`${f} ④右スワイプで前へ（${s3.n}）・新しい絵は左から（${Math.round(s3.imX)}）`);
  await p.waitForFunction(()=>!document.querySelector('#nnYotoW img.nn-ysl'),null,{timeout:3000}).catch(()=>{});
  await p.tap('#nnYotoW .nx'); await p.waitForFunction(()=>{ const c=document.querySelector('#nnYotoW img.nn-ysl'); const a=c&&c.getAnimations()[0]; return a&&a.currentTime>40&&a.currentTime<160; },null,{timeout:2000,polling:'raf'}).catch(()=>{});
  const s4=await st();
  ok(/^2 \//.test(s4.n||'')&&s4.imX>0,`${f} ⑤▶でも右から（${s4.n}・ずれ ${Math.round(s4.imX)}）`);
  await p.waitForFunction(()=>!document.querySelector('#nnYotoW img.nn-ysl'),null,{timeout:3000}).catch(()=>{});
  await swipe(r[0],r[1]-60,r[0]+10,r[1]+60); await p.waitForTimeout(300);
  const s5=await st();
  ok(s5.n===s4.n&&!s5.hid,`${f} ⑥縦に動かしただけではめくらない（${s5.n}）`);
  ok(!errs.length,`${f} JSエラーなし`+(errs.length?'：'+errs[0].slice(0,100):''));
  await ctx.close(); }
 console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close(); process.exit(ng?1:0); })();
