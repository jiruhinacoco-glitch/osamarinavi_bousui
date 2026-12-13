/* §2006 入口の画面（仕様・材料／発注＝body.nn-pick）でも、タッチの光・なぞりの線が見える
   入口の画面は「帯と入口以外は全部隠す」指定なので、body 直下に足す光（.tapfx）と線（#nnTrail）まで display:none になっていた。
   ①入口の画面が出ている ②何も無い所を押すと光が出て、隠れていない（display が none でない・大きさがある） ②b 画面の上での芯の大きさは26px前後
   ③画面の写しで、押した所が光の色 ④なぞりの線のキャンバスも隠れていない ⑤入口以外の中身は今までどおり隠れている ⑥エラーなし
   使い方: node _check/tapfx2006.js [ページ]（既定＝shiyo_toroku.html。hacchu.html でも流す）   ※直す前の版では★NG */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shiyo_toroku.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});   /* iPhone として開く（そうしないと仕様登録は幅980のPC用の並びで開き、写しの座標がずれる） */ const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForTimeout(1500);
 const pick=await p.evaluate(()=>document.body.classList.contains('nn-pick')); ok(pick,'①入口の画面が出ている');
 const r=await p.evaluate(()=>{ const x=200,y=560; document.elementFromPoint(x,y).dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,clientX:x,clientY:y,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
   const g=document.querySelector('.tapfx'); if(!g) return {glow:false}; g.getAnimations({subtree:true}).forEach(a=>{ a.pause(); a.currentTime=a.effect.getComputedTiming().duration*.3; });
   return {glow:true,disp:getComputedStyle(g).display,w:g.getBoundingClientRect().width,scr:Math.round(parseFloat(getComputedStyle(g).width)*visualViewport.scale*10)/10}; });
 ok(r.glow&&r.disp!=='none'&&r.w>10,'②何も無い所を押すと光が出て、隠れていない',r);
 ok(r.glow&&r.scr>=24&&r.scr<=28,'②b 画面の上での光の芯は 26px 前後（縮めて見せるページでも小さくならない）',r.scr);
 const buf=await p.screenshot({clip:{x:199,y:559,width:3,height:3}});
 const col=await p.evaluate(async b64=>{ const im=new Image(); im.src='data:image/png;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=3; c.height=3; const g=c.getContext('2d'); g.drawImage(im,0,0); const d=g.getImageData(1,1,1,1).data; return [d[0],d[1],d[2]]; },buf.toString('base64'));
 ok(col[0]>=240&&col[1]>=240&&col[2]>=240,'③画面の写し：押した所が光の色（白い芯。背景のクリーム色は青みが 221〜227 で届かない）',col);
 const t=await p.evaluate(async()=>{ const ev=(t,X,Y)=>window.dispatchEvent(new PointerEvent(t,{pointerId:4,clientX:X,clientY:Y,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
   ev('pointerdown',100,620); for(let i=1;i<=6;i++){ await new Promise(r=>setTimeout(r,12)); ev('pointermove',100+i*25,620); } await new Promise(r=>requestAnimationFrame(r)); const c=document.getElementById('nnTrail');
   const hid=[...document.body.children].filter(e=>!/^(HEADER|NAV|SCRIPT|STYLE)$/.test(e.tagName)&&!/^(nnPick|toast|nnBtmProbe|navShowTab|nnTrail)$/.test(e.id)&&!e.classList.contains('tapfx'));
   return {disp:c?getComputedStyle(c).display:'無い',w:c?c.getBoundingClientRect().width:0,others:hid.length,shown:hid.filter(e=>getComputedStyle(e).display!=='none').map(e=>e.tagName+'#'+e.id).slice(0,4)}; });
 ok(t.disp!=='none'&&t.disp!=='無い'&&t.w>300,'④なぞりの線のキャンバスも隠れていない',{disp:t.disp,w:t.w});
 ok(t.others>0&&t.shown.length===0,'⑤入口以外の中身は今までどおり隠れている',{数:t.others,出ている:t.shown});
 ok(errs.length===0,'⑥ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
