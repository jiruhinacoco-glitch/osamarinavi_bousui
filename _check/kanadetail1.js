/* パラペットの詳細（§1661・本人「入力欄がデカすぎる」「天端と立上りをタップして動かしても寸法が変わらない」「文字をタップしたら非表示」「十字キーのカメラアングルを右上に」）
   node _check/kanadetail1.js [zumen_sekisan.html の代わり]　（http://localhost:8899 が要る）
   スマホ（iPhone 13）で：
   ①入力欄（プルダウン・数字）の高さが 22px 以下、表のパネルが 240px 以下
   ②天端の線を指で押すと、絵の枠（.kv）が指の動きを受け取る（iPhoneは描き直しで消えた線に動きを送るため）＋指で上へ動かすと立上り高さが増える
   ③「防水層」の文字をタップすると消え、「文字を戻す」で戻る
   ④右上に十字キー。▶を押すと立体になり、奥行きの面の向きが変わる。「元」で戻る */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const E=()=>({k:'para',h:300,w:250}); state.polys=[{pts:[{x:0,y:0},{x:20,y:0},{x:20,y:14},{x:0,y:14}],edges:[E(),E(),E(),E()],genkyo:'new'}];
   try{saveState()}catch(_){} try{recalc()}catch(_){} try{draw()}catch(_){} nnKanaOpen(0,2); });
 await p.waitForFunction(()=>document.querySelector('#nnKana .kv svg'));
 /* ① */
 const m=await p.evaluate(()=>{ const h=e=>e?Math.round(e.getBoundingClientRect().height):-1;
   return {sel:Math.max(...[...document.querySelectorAll('#nnKana td select')].map(h)), inp:Math.max(...[...document.querySelectorAll('#nnKana .spn input')].map(h)), kp:h(document.querySelector('#nnKana .kp'))}; });
 ok('①入力欄の高さ 22px 以下・パネル 240px 以下', m.sel<=22&&m.inp<=22&&m.kp<=240, m);
 /* ② 本物のタッチ（CDP） */
 await p.evaluate(()=>{ window.__cap=null; const kv=document.querySelector('#nnKana .kv');
   window.addEventListener('pointermove',e=>{ if(window.__cap===null) window.__cap=kv.hasPointerCapture(e.pointerId); },true); });
 const hd=await p.evaluate(()=>{ const q=document.querySelector('#nnKana [data-hd="h"] polyline').getBoundingClientRect(); return {x:q.left+q.width*0.5,y:q.top+q.height/2}; });
 const c=await ctx.newCDPSession(p);
 const T=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await T('touchStart',hd.x,hd.y); for(let i=1;i<=10;i++){ await T('touchMove',hd.x,hd.y-i*6); await p.waitForTimeout(30);} await T('touchEnd');
 await p.waitForTimeout(300);
 const r2=await p.evaluate(()=>({cap:window.__cap, h:state.polys[0].edges[2].h}));
 ok('②天端の線を指で押すと絵の枠が指の動きを受け取り、上へ動かすと立上りが高くなる', r2.cap===true&&r2.h>300, r2);
 /* ③ */
 const lbPos=await p.evaluate(()=>{ const g=document.querySelector('#nnKana [data-lb="wp"] text'); if(!g) return null; const q=g.getBoundingClientRect(); return {x:q.left+q.width/2,y:q.top+q.height/2}; });
 if(lbPos){ await p.touchscreen.tap(lbPos.x,lbPos.y); await p.waitForTimeout(300); }
 const r3=await p.evaluate(()=>({gone:!document.querySelector('#nnKana [data-lb="wp"]'), btn:!!document.querySelector('#nnKana [data-z="showall"]'), others:!!document.querySelector('#nnKana [data-lb="conc"]')}));
 let back=false; if(r3.btn){ await p.click('#nnKana [data-z="showall"]'); await p.waitForTimeout(200); back=await p.evaluate(()=>!!document.querySelector('#nnKana [data-lb="wp"]')); }
 ok('③「防水層」をタップするとその文字だけ消え、「文字を戻す」で戻る', !!lbPos&&r3.gone&&r3.btn&&r3.others&&back, {lbPos,r3,back});
 /* ④ */
 if(!(await p.locator('#nnKana .kcam').count())){ ok('④右上に十字キー',false,'なし'); await b.close(); process.exit(1); }
 const cam=await p.evaluate(()=>{ const k=document.querySelector('#nnKana .kcam'), v=document.querySelector('#nnKana .kv'); if(!k) return null; const a=k.getBoundingClientRect(), r=v.getBoundingClientRect(); return {right:Math.round(r.right-a.right), top:Math.round(a.top-r.top), n:k.querySelectorAll('button').length}; });
 const sig=()=>p.evaluate(()=>[...document.querySelectorAll('#nnKana .kv svg linearGradient')].map(g=>g.getAttribute('x2')).join(','));
 await p.click('#nnKana .kcam [data-c="r"]'); await p.waitForTimeout(200); const s1=await sig(); const solid1=await p.evaluate(()=>!!document.querySelector('#nnKana [data-z="solid"].on'));
 await p.click('#nnKana .kcam [data-c="l"]'); await p.click('#nnKana .kcam [data-c="l"]'); await p.waitForTimeout(200); const s2=await sig();
 await p.click('#nnKana .kcam [data-c="0"]'); await p.waitForTimeout(200);
 ok('④右上に十字キー（5つ）。▶で立体になり、◀で奥行きの向きが変わる', !!cam&&cam.right<=12&&cam.top<=12&&cam.n===5&&solid1&&s1.length>0&&s1!==s2, {cam,solid1,s1:s1.slice(0,40),s2:s2.slice(0,40)});
 ok('ページのエラーなし', errs.length===0, errs.slice(0,3));
 /* ⑤§1662 スマホ横向き：絵が左・表が右に並び、表の幅は 300px 以下・はみ出さない */
 { const c2=await b.newContext({...devices['iPhone 13 landscape'],serviceWorkers:'block'}); const q=await c2.newPage();
   await q.goto('http://localhost:8899/'+ZF); await q.waitForTimeout(2500);
   await q.evaluate(()=>{ const E=()=>({k:'para',h:300,w:250}); state.polys=[{pts:[{x:0,y:0},{x:20,y:0},{x:20,y:14},{x:0,y:14}],edges:[E(),E(),E(),E()],genkyo:'new'}]; try{recalc()}catch(_){} try{draw()}catch(_){} nnKanaOpen(0,2); });
   await q.waitForFunction(()=>document.querySelector('#nnKana .kv svg'));
   const L=await q.evaluate(()=>{ const v=document.querySelector('#nnKana .kv').getBoundingClientRect(), k=document.querySelector('#nnKana .kp'), r=k.getBoundingClientRect(); return {side:r.left>=v.right-1&&Math.abs(r.top-v.top)<2, w:Math.round(r.width), over:k.scrollHeight-k.clientHeight}; });
   await c2.close(); ok('⑤スマホ横向き：絵が左・表が右（幅300px以下・はみ出しなし）', L.side&&L.w<=300&&L.over<=0, L); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'すべて○'); process.exit(ng?1:0); })();
