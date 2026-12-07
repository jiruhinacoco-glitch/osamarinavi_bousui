/* ★§1752 寸法写真作成：指（タッチ）で線を引くと、打点は指の位置から「右へ24px・上へ36px」（§1873 納まり資料作成と同じ。前は 36/52）
   ①（§1759）指は2回：1回目を離す＝始点・2回目を離す＝終点。どちらも指の右上24/36pxの所 ②引いた線の端を指の位置でつまんで動かしても点が跳ばない（動かした分だけ動く）
   ③マウスは今までどおり（ずらさない） 使い方: node _check/sunpo_aim.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#55607a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  /* 画面の点 → 写真の画素（検査側で別に計算：写真は欄の中央に収める） */
  const toI=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(), s=F.s; return {x:(x-r.left-F.x)/s, y:(y-r.top-F.y)/s}; },[x,y]);
  const touch=(pts)=>p.evaluate(pts=>{ const cv=document.getElementById('osCv'); const f=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,buttons:t==='pointerup'?0:1}));
    f('pointerdown',pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) f('pointermove',pts[i][0],pts[i][1]); const l=pts[pts.length-1]; f('pointerup',l[0],l[1]); },pts);
  const r=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(); return {l:r.left,t:r.top,w:r.width,h:r.height}; });
  const X0=r.l+120, X1=r.l+260, Y=r.t+r.h*0.6;
  /* ★§1759 指は2回：1回目（置いて動かして離す）＝始点だけ決まる・照準が出る／2回目＝終点 */
  const t1=await p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'); const f=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,buttons:1}));
    f('pointerdown',x-30,y+20); f('pointermove',x,y); const aim=nnOsState().dAim&&{...nnOsState().dAim}; f('pointerup',x,y); return {aim, pend:nnOsState().dPend&&{...nnOsState().dPend}, n:nnOsState().dims.length}; },[X0,Y]);
  const ep=await toI(X0+24,Y-36);
  ok('①a 1回目：指の右上に照準が出て、離すと始点だけ決まる（線はまだ無い）', t1.aim&&t1.pend&&t1.n===0&&Math.hypot(t1.pend.x-ep.x,t1.pend.y-ep.y)<2.5, {t1,ep});
  await touch([[X1-60,Y+30],[X1-20,Y],[X1,Y]]); await p.waitForTimeout(150);
  const L=await p.evaluate(()=>nnOsState().dims.map(d=>({a:d.a,b:d.b})));
  const ea=await toI(X0+24,Y-36), eb=await toI(X1+24,Y-36);
  const d1=L.length?Math.max(Math.hypot(L[0].a.x-ea.x,L[0].a.y-ea.y),Math.hypot(L[0].b.x-eb.x,L[0].b.y-eb.y)):999;
  ok('①b 2回目を離すと終点＝線の両はしが指の右上（右24px・上36px）', L.length===1&&d1<2.5, {L,ea,eb,d1});
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_1.png')});
  /* 窓を閉じる */
  await p.evaluate(()=>{ document.getElementById('osDimV').value='900'; document.getElementById('osDimOk').click(); }); await p.waitForTimeout(150);
  /* ② 端 b の真上（指の位置）でつまんで右へ30px */
  const bs=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(), s=F.s, d=S.dims[0].b; return {x:r.left+F.x+d.x*s, y:r.top+F.y+d.y*s}; });
  const b0=await p.evaluate(()=>({...nnOsState().dims[0].b}));
  /* ★§1776 案1：端を動かせるのは「数字の窓が開いている線」だけ。先に数字を指でタップして窓を開く */
  const lb=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(), d=S.dims[0]; return {x:r.left+F.x+(d.a.x+d.b.x)/2*F.s, y:r.top+F.y+(d.a.y+d.b.y)/2*F.s-8}; });
  await p.waitForTimeout(450); await touch([[lb.x,lb.y],[lb.x,lb.y]]); await p.waitForTimeout(300);
  await touch([[bs.x,bs.y],[bs.x+10,bs.y],[bs.x+30,bs.y]]); await p.waitForTimeout(150);
  await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(150);
  const b1=await p.evaluate(()=>({...nnOsState().dims[0].b, n:nnOsState().dims.length}));
  const want=await toI(bs.x+30,bs.y), d2=Math.hypot(b1.x-want.x,b1.y-want.y);
  ok('②線の端を指でつまんで動かすと、動かした分だけ動く（跳ばない）', b1.n===1&&d2<2.5, {b0,b1,want,d2});
  /* ③ マウスはずらさない */
  await p.evaluate(()=>{ const S=nnOsState(); }); const M0=r.l+120, MY=r.t+r.h*0.3;
  await p.mouse.move(M0,MY); await p.mouse.down(); await p.mouse.move(M0+130,MY,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const L3=await p.evaluate(()=>nnOsState().dims.slice(-1)[0]); const m0=await toI(M0,MY);
  ok('③マウスは押した所にそのまま打つ', L3&&Math.hypot(L3.a.x-m0.x,L3.a.y-m0.y)<2.5, {a:L3&&L3.a,m0});
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
