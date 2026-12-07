/* §1876 納まり資料作成：題名の横の「◀ 戻る」は 1手戻す。出来上がりを端から端まで通す（その場で作った絵）。
   ①角を4つ置く→戻る＝3つ ②置き直して 角を動かす→戻る＝動かす前の位置 ③次へ→断熱材→防水層 と進め、戻るたびに 防水層だけ消える→断熱材も消え材料は未選択→①の画面
   ④さらに戻ると角が1つずつ減って0 ⑤拡大しただけ・選んだだけは1手に数えない ⑥戻す物が無い：選んだ写真は前の画面（camera.html）へ
   ⑦撮った写真で何もしていなければ カメラへ戻る・カメラ中の戻るは前の画面へ
   使い方: node _check/modoru1876.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html', IW=1200, IH=900, C=[[0.30,0.45],[0.70,0.45],[0.88,0.88],[0.12,0.88]];
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦 ',w:390,h:760},{n:'横 ',w:844,h:390}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));const n=vp.n;
  const cdp=await c.newCDPSession(p); const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i+1}))});
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.evaluate(([w,h])=>new Promise(r=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#8a7a66'; g.fillRect(0,0,w,h);
    cv.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const f=document.getElementById('fPick'); f.files=dt.files; f.dispatchEvent(new Event('change')); r(); }); }),[IW,IH]);
  await p.waitForFunction(()=>window.nnGijiReady&&!nnGiji.camUI(),null,{timeout:15000}); await raf(p);
  const geo=()=>p.evaluate(([w,h])=>{ const st=document.getElementById('stage'),q=st.getBoundingClientRect(),s=Math.min(st.clientWidth/w,st.clientHeight/h); return {l:q.left,t:q.top,s,ox:(st.clientWidth-w*s)/2,oy:(st.clientHeight-h*s)/2}; },[IW,IH]);
  const XY=async(ix,iy)=>{ await raf(p); const g=await geo(); return [g.l+g.ox+ix*g.s,g.t+g.oy+iy*g.s]; };
  const tap=async(ix,iy)=>{ const q=await XY(ix,iy); await p.mouse.move(q[0],q[1]); await p.mouse.down(); await p.mouse.up(); await raf(p); };
  const St=()=>p.evaluate(()=>({pts:nnGiji.pts.map(q=>[Math.round(q[0]),Math.round(q[1])]),m0:nnGiji.boards.filter(b=>!b.m).length,m1:nnGiji.boards.filter(b=>b.m===1).length,on:[].map.call(document.querySelectorAll('#mats .fc.on'),e=>e.textContent),p1:!document.getElementById('p1').hidden,p2:!document.getElementById('p2').hidden,un:nnGiji.undoN(),url:location.pathname.split('/').pop()}));
  const back=async()=>{ await p.click('#bHome'); await raf(p); };
  for(const q of C) await tap(q[0]*IW,q[1]*IH);
  const a4=await St(); await back(); const a3=await St();
  ok(a4.pts.length===4&&a3.pts.length===3&&a3.url!=='camera.html',n+'①角を4つ置いて「戻る」＝角が3つに戻る（画面は移らない）',[a4.pts.length,a3.pts.length,a3.url]);
  await tap(C[3][0]*IW,C[3][1]*IH); const b4=await St();
  const k=b4.pts.findIndex(q=>Math.abs(q[0]-C[1][0]*IW)<3&&Math.abs(q[1]-C[1][1]*IH)<3), f=await XY(C[1][0]*IW,C[1][1]*IH);
  await p.mouse.move(f[0],f[1]); await p.mouse.down(); await p.mouse.move(f[0]+30,f[1]-20,{steps:4}); await p.mouse.up(); await raf(p); const mv=await St(); await back(); const mb=await St();
  ok(k>=0&&Math.hypot(mv.pts[k][0]-b4.pts[k][0],mv.pts[k][1]-b4.pts[k][1])>8&&JSON.stringify(mb.pts)===JSON.stringify(b4.pts),n+'②角を動かして「戻る」＝動かす前の位置に戻る',[b4.pts[k],mv.pts[k],mb.pts[k]]);
  // ⑤拡大しただけ・タブを見ただけでは 1手に数えない
  const u0=(await St()).un, q0=await XY(600,300); await T('touchStart',[[q0[0]-30,q0[1]]]); await T('touchStart',[[q0[0]-30,q0[1]],[q0[0]+30,q0[1]]]); await T('touchMove',[[q0[0]-60,q0[1]],[q0[0]+60,q0[1]]]); await T('touchEnd',[]); await raf(p);
  const z1=await p.evaluate(()=>nnGiji.zoom()); await T('touchStart',[[q0[0]-60,q0[1]]]); await T('touchStart',[[q0[0]-60,q0[1]],[q0[0]+60,q0[1]]]); await T('touchMove',[[q0[0]-10,q0[1]],[q0[0]+10,q0[1]]]); await T('touchEnd',[]); await raf(p);
  const u1=await St(); ok(z1>1.5&&u1.un===u0&&u1.pts.length===4,n+'⑤拡大・縮小しただけでは 1手に数えない（角も増えない）',[+z1.toFixed(2),u0,u1.un,u1.pts.length]);
  await p.click('#bGo'); await raf(p); await p.click('#mats .fc[data-m="0"]'); await raf(p); await p.click('#mats .fc[data-m="1"]'); await raf(p); const s2=await St();
  await back(); const r1=await St(); await back(); const r2=await St(); await back(); const r3=await St();
  ok(s2.m0>=1&&s2.m1>=1&&r1.m0===s2.m0&&r1.m1===0&&r1.on[0]==='断熱材'&&r2.m0===0&&r2.on.length===0&&r2.p2&&r3.p1&&!r3.p2&&r3.pts.length===4,n+'③戻るたびに：防水層だけ消える→断熱材も消えて未選択→「①面を決める」の画面（角4つ）',[[s2.m0,s2.m1],[r1.m0,r1.m1,r1.on],[r2.m0,r2.on,r2.p2],[r3.p1,r3.pts.length]]);
  const seq=[]; for(let i=0;i<4;i++){ await back(); seq.push((await St()).pts.length); } const e0=await St();
  ok(seq.join()==='3,2,1,0'&&e0.un===0&&e0.url!=='camera.html',n+'④さらに戻ると角が1つずつ減って0になる',seq);
  await Promise.all([p.waitForURL(/camera\.html/,{timeout:10000}).catch(()=>{}),p.click('#bHome')]);
  ok(/camera\.html/.test(p.url()),n+'⑥戻す物が無い（選んだ写真）ときは、前の画面へ戻る',p.url().split('/').pop());
  // ⑦撮った写真
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});
  await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
  await tap(600,450); const c1=await St(); await back(); const c0=await St(); await p.click('#bHome');
  let cam=true; try{ await p.waitForFunction(()=>nnGiji.camUI()&&nnGiji.camOn()&&!document.getElementById('bShot').disabled,null,{timeout:8000}); }catch(_){ cam=false; }
  ok(c1.pts.length===1&&c0.pts.length===0&&cam&&!/camera\.html/.test(p.url()),n+'⑦撮った写真：角を戻したあと もう一度「戻る」＝カメラ（撮り直し）へ戻る',[c1.pts.length,c0.pts.length,cam]);
  await Promise.all([p.waitForURL(/camera\.html/,{timeout:10000}).catch(()=>{}),p.click('#bHome')]);
  ok(/camera\.html/.test(p.url()),n+'⑦カメラ中の「戻る」は、前の画面へ戻る',p.url().split('/').pop());
  ok(errs.length===0,n+'⑧ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
