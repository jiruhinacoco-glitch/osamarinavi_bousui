/* ★§1971 納まり資料作成（shisaku_haru.html）：最初の点も、指からずらした照準で決める（寸法写真作成と同じ 右24・上36）
   ①指を置いただけでは「横」のはじめは決まらない ②離した所の右24・上36がはじめ ③2回目に離した所（同じずらし）が終わり→「縦」の番
   ④角をつまんでも跳ばない（10px動かしたら10px動く） ⑤マウスは今までどおり、押した所からなぞる
   指の合図は pointerType:'touch' の PointerEvent を直接送る（p.mouse はマウス扱いでずれない）。使い方: node _check/haru1971.js [代わりのファイル] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,400):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844}}), p=await c.newPage();
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#ccc'; g.fillRect(0,0,1200,900); nnHaru.loadUrl(cv.toDataURL('image/png')); });
  await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
  const r=await p.evaluate(()=>{ const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), V=nnHaru.view(), D=163.25-V.oy;   /* ★§1993 スマホ縦は写真の枠＝写真と同じ形になった（前は枠の真ん中に写真・上に163pxの余白）。下の座標は前の画面のままなので、その差 D を引いて送り、読むとき足す */
    const ev=(t,x,y,pt)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x,clientY:R.top+y-D,pointerId:pt==='mouse'?1:7,pointerType:pt||'touch',bubbles:true,cancelable:true}));
    const sc=q=>q&&[Math.round(q[0]*V.s+V.ox),Math.round(q[1]*V.s+V.oy+D)], o={};
    ev('pointerdown',100,400); o.down=sc(nnHaru.cur.A); ev('pointermove',120,380); ev('pointerup',120,380); o.A=sc(nnHaru.cur.A); o.u0=nnHaru.cur.u;
    ev('pointerdown',250,420); ev('pointermove',260,400); ev('pointerup',260,400); o.u=sc(nnHaru.cur.u); o.mode=nnHaru.mode;
    ev('pointerdown',120,300); ev('pointermove',130,290); ev('pointerup',130,290); o.n=nnHaru.cur.P&&nnHaru.cur.P.length;
    const P1=sc(nnHaru.cur.P[1]); ev('pointerdown',P1[0]+3,P1[1]+2); o.g0=sc(nnHaru.cur.P[1]); ev('pointermove',P1[0]+13,P1[1]+2); ev('pointerup',P1[0]+13,P1[1]+2); o.g1=sc(nnHaru.cur.P[1]); o.P1=P1;
    document.getElementById('bDel').click(); document.getElementById('bDel').click();
    ev('pointerdown',100,380,'mouse'); o.md=sc(nnHaru.cur.A); ev('pointermove',250,390,'mouse'); ev('pointerup',250,390,'mouse'); o.mu=sc(nnHaru.cur.u); return o; });
  const near=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<=1&&Math.abs(a[1]-b[1])<=1;
  ok('①指を置いただけでは「横」のはじめは決まらない', r.down===null, r.down);
  ok('②離した所の右24・上36が「横」のはじめ（終わりはまだ無い）', near(r.A,[144,344])&&r.u0===null, {A:r.A,u:r.u0});
  ok('③2回目に離した所（同じずらし）が終わり→「縦」の番→縦で角4つ', near(r.u,[284,364])&&r.mode==='v'&&r.n===4, {u:r.u,mode:r.mode,n:r.n});
  ok('④角をつまんでも跳ばない（つまんだ瞬間そのまま・10px動かすと10px）', near(r.g0,r.P1)&&near(r.g1,[r.P1[0]+10,r.P1[1]]), {P1:r.P1,g0:r.g0,g1:r.g1});
  ok('⑤マウスは今までどおり、押した所からなぞる', near(r.md,[100,380])&&near(r.mu,[250,390]), {md:r.md,mu:r.mu});
  await c.close();
 }finally{ await b.close(); }
 console.log(NG?('★NG '+NG+' 件'):'全部○'); process.exit(NG?1:0);
})();
