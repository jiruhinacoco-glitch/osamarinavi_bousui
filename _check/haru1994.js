/* §1994 納まり資料作成（shisaku_haru.html）：拡大表示は、指のそばの丸ではなく「決まった場所の四角い窓（#lp）」
   スマホ縦 ①動かしている間だけ見える ②写真の外（写真・道具・案内のどれとも重ならない）・画面の左・道具と同じ下はし ③指を動かしても窓の場所は変わらない
            ④窓の真ん中に打点の下の写真が3倍で出る（写真に置いた目印の色で確かめる） ⑤窓の出入りで写真が動かない ⑥写真の上に丸い拡大鏡は出ない ⑦縦長の写真でも窓は写真の外・画面の中
   スマホ横・PC ⑧窓は写真の外（§1995：スマホ横＝写真の左の列／PC＝左の欄の下）・道具と重ならない ⑨打点を写真のすみへ動かしても窓の場所は変わらない
   使い方: node _check/haru1994.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html', SHOT=process.env.SHOT||'';
/* 目印の写真：地は灰色、(600,450) を中心に 20px 角の緑、(100,60) を中心に 20px 角の青 */
const load=async(p,w,h)=>{ await p.evaluate(([w,h])=>{ window.nnHaruReady=false; const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#888'; g.fillRect(0,0,w,h); g.fillStyle='#00ff00'; g.fillRect(w/2-10,h/2-10,20,20); g.fillStyle='#0000ff'; g.fillRect(90,50,20,20); nnHaru.loadUrl(cv.toDataURL('image/png')); },[w,h]); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(250); };
const geo=p=>p.evaluate(()=>{ const R=e=>{ if(!e) return null; const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}; }, l=document.getElementById('lp'), V=nnHaru.view();
  let mid=null; if(l&&l.width){ const d=l.getContext('2d').getImageData(Math.round(l.width/2)+8,Math.round(l.height/2)+8,1,1).data; mid=[d[0],d[1],d[2]]; }
  return {W:document.documentElement.clientWidth,H:document.documentElement.clientHeight,lp:R(l),vis:!!l&&getComputedStyle(l).visibility==='visible',mid,st:R(document.getElementById('stage')),gd:R(document.getElementById('gd')),tl:[].map.call(document.querySelectorAll('#tl button'),R),V:{s:V.s,ox:V.ox,oy:V.oy}}; });
const hit=(a,b)=>a&&b&&a.l<b.r-0.5&&b.l<a.r-0.5&&a.t<b.b-0.5&&b.t<a.b-0.5;
/* 写真の点 (ix,iy) が打点になるように指を置く（指の右24・上36が打点） */
const ev=(p,t,ix,iy)=>p.evaluate(([t,ix,iy])=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(); cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+ix*V.s+V.ox-24,clientY:R.top+iy*V.s+V.oy+36,pointerId:7,pointerType:'touch',bubbles:true,cancelable:true})); },[t,ix,iy]);
const ringOnPhoto=p=>p.evaluate(()=>{ const cv=document.getElementById('cv'), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]>200&&d[i+1]<60&&d[i+2]<60) n++; return n; });
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 { const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru); await load(p,1200,900); const g0=await geo(p);
  await ev(p,'pointerdown',600,450); await ev(p,'pointermove',600,450); const g1=await geo(p); const ring=await ringOnPhoto(p); if(SHOT) await p.screenshot({path:SHOT+'_tate.png'});
  await ev(p,'pointermove',900,700); const g2=await geo(p); await ev(p,'pointerup',900,700); const g3=await geo(p);
  ok(!g0.vis&&g1.vis&&g2.vis&&!g3.vis,'スマホ縦 ①動かしている間だけ見える',[g0.vis,g1.vis,g2.vis,g3.vis]);
  ok(g1.lp&&g1.lp.w>=120&&g1.lp.h>=80&&!hit(g1.lp,g1.st)&&!hit(g1.lp,g1.gd)&&g1.tl.every(t=>!hit(g1.lp,t))&&g1.lp.r<g1.W/2&&g1.lp.t>=0&&Math.abs(g1.lp.b-g1.tl[0].b)<=3&&g1.st.t-g1.lp.b<=10,'スマホ縦 ②窓は写真の外（道具の左・写真のすぐ上・どれとも重ならない）',{lp:g1.lp,st:g1.st&&g1.st.t,tb:g1.tl[0]&&g1.tl[0].b});
  ok(g1.lp&&g2.lp&&Math.abs(g1.lp.l-g2.lp.l)<0.5&&Math.abs(g1.lp.t-g2.lp.t)<0.5,'スマホ縦 ③指を動かしても窓の場所は変わらない',[g1.lp&&[g1.lp.l,g1.lp.t],g2.lp&&[g2.lp.l,g2.lp.t]]);
  ok(g1.mid&&g1.mid[1]>200&&g1.mid[0]<80&&g1.mid[2]<80&&g2.mid&&Math.abs(g2.mid[0]-136)<12&&Math.abs(g2.mid[1]-136)<12,'スマホ縦 ④窓の真ん中＝打点の下の写真（緑の目印→地の灰色）',[g1.mid,g2.mid]);
  ok(Math.abs(g0.st.t-g1.st.t)<0.5&&Math.abs(g0.st.t-g3.st.t)<0.5&&Math.abs(g0.st.h-g1.st.h)<0.5,'スマホ縦 ⑤窓の出入りで写真が動かない',[g0.st.t,g1.st.t,g3.st.t]);
  ok(ring<600,'スマホ縦 ⑥写真の上に丸い拡大鏡（赤い輪）は出ない（打点の小さい赤丸だけ＝約180。前は約3200）',ring);
  await load(p,900,1600); await ev(p,'pointerdown',450,800); await ev(p,'pointermove',450,800); const h=await geo(p); await ev(p,'pointerup',450,800);
  ok(h.vis&&h.lp.t>=0&&!hit(h.lp,h.st)&&h.tl.every(t=>!hit(h.lp,t))&&h.lp.h>=80&&h.st.h>250,'スマホ縦 ⑦縦長の写真でも窓は写真の外・画面の中',{lp:h.lp,st:[h.st.t,h.st.h]}); if(SHOT) await p.screenshot({path:SHOT+'_tate2.png'}); await c.close(); }
 for(const v of [{n:'スマホ横 ',w:740,h:360,m:true},{n:'PC ',w:1366,h:768,m:false}]){ const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m,deviceScaleFactor:2}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru); await load(p,1200,900);
  await ev(p,'pointerdown',600,450); await ev(p,'pointermove',600,450); const g=await geo(p); if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'.png'});
  ok(g.vis&&!hit(g.lp,g.st)&&g.tl.every(t=>!hit(g.lp,t))&&g.lp.l>=0&&g.lp.t>=0&&g.lp.r<=g.W&&g.lp.b<=g.H&&g.lp.w>=110&&g.mid&&g.mid[1]>200&&g.mid[0]<80,v.n+'⑧窓は写真の外・画面の中・道具と重ならない・真ん中は打点の下（§1995）',{lp:g.lp,st:g.st,mid:g.mid});
  await ev(p,'pointermove',100,60); const g2=await geo(p); await ev(p,'pointermove',1150,850); const g3=await geo(p); await ev(p,'pointerup',600,450);
  ok(g2.vis&&g2.mid&&g2.mid[2]>200&&g2.mid[0]<80&&[g2,g3].every(q=>Math.abs(q.lp.l-g.lp.l)<0.5&&Math.abs(q.lp.t-g.lp.t)<0.5)&&Math.abs(g2.st.l-g.st.l)<0.5&&Math.abs(g2.st.w-g.st.w)<0.5,v.n+'⑨写真のすみ（左上・右下）へ打点を動かしても窓の場所は変わらない・そこも窓に写る（青の目印）',{lp:[g.lp.l,g2.lp.l,g3.lp.l],mid:g2.mid});
  if(v.m) ok(g.tl.every(t=>!hit(t,g.st))&&Math.abs(g.st.h-v.h)<1&&g.st.w>=v.w-140-3-124-1,v.n+'⑨b道具も写真の外（左の列）・写真は高さいっぱい',{st:g.st,tl0:g.tl[0]});
  await c.close(); }
 ok(errs.length===0,'⑩ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
