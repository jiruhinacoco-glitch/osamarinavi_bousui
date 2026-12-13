/* ★§1961 試作「横・縦・奥行きで貼る」：線を細く／指で動かしている間は拡大鏡
   ①横の線の太さ（色の付いた所）が画面で2.5px以下 ②丸の真ん中の近くは写真が見えている（べた塗りでない）
   ③指で動かしている間だけ、指の上に拡大鏡の輪が出る ④指をはなすと消える
   使い方: node _check/haru1961.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage();
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); });
  await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady);
  const r=await p.evaluate(()=>{ const s=document.getElementById('cv').getBoundingClientRect(), v=nnHaru.view(); return {l:s.left,t:s.top,v}; });
  const X=q=>[r.l+q[0]*r.v.s+r.v.ox, r.t+q[1]*r.v.s+r.v.oy];
  const cdp=await c.newCDPSession(p), T=(t,q)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:q[0],y:q[1]}]});
  const a=X([300,600]), z=X([900,600]);
  await T('touchStart',a); for(let i=1;i<=6;i++) await T('touchMove',[a[0]+(z[0]-a[0])*i/6,a[1]]); await T('touchMove',z); await p.waitForTimeout(80);
  /* 縦の1列を読む：写真は黒なので、色の付いた所＝線 */
  const col=(xq,y0,y1)=>p.evaluate(([xq,y0,y1])=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), x=Math.round((xq*v.s+v.ox)*v.dpr), g=cv.getContext('2d'), out=[];
    for(let y=Math.round((y0*v.s+v.oy)*v.dpr); y<=Math.round((y1*v.s+v.oy)*v.dpr); y++){ const d=g.getImageData(x,y,1,1).data; out.push([d[0],d[1],d[2]]); } return {out,dpr:v.dpr}; },[xq,y0,y1]);
  /* ③動かしている最中：指（横の線の先）の上、拡大鏡の輪（赤）がある */
  /* ★§1994 拡大鏡は「指の上を追いかける丸」から「決まった場所の四角い窓（#lp）」に変わった → 窓が見えていて、ふちが赤（横の色）かを読む */
  const ring=()=>p.evaluate(()=>{ const l=document.getElementById('lp'); if(!l||getComputedStyle(l).visibility!=='visible'||!l.width) return 0; const d=l.getContext('2d').getImageData(0,0,l.width,l.height).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]>190&&d[i+1]<70&&d[i+2]<70) n++; return n; });
  const n1=await ring();
  ok('③指で動かしている間、拡大の窓が出る（ふちは横の色）', n1>150, n1);
  await T('touchEnd'); await p.waitForTimeout(150);
  const n2=await ring();
  ok('④指をはなすと拡大の窓は消える', n2<20, n2);
  const k=await col(450,560,640), red=k.out.filter(q=>q[0]>150&&q[1]<90&&q[2]<90).length/k.dpr, any=k.out.filter(q=>q[0]+q[1]+q[2]>90).length/k.dpr;
  ok('①横の線は細い（色の付いた所が2.5px以下・白いふち込みで4.5px以下）', red>0.5&&red<=2.5&&any<=4.5, {red,any});
  const m=await p.evaluate(()=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), g=cv.getContext('2d'), u=nnHaru.cur.u, x=(u[0]*v.s+v.ox)*v.dpr, y=(u[1]*v.s+v.oy)*v.dpr; let dark=0,all=0;
    for(let dy=-5;dy<=5;dy++) for(let dx=-5;dx<=5;dx++){ const h=Math.hypot(dx,dy)/v.dpr; if(h<2.6||h>4.2) continue; const d=g.getImageData(Math.round(x+dx*v.dpr),Math.round(y+dy*v.dpr),1,1).data; all++; if(d[0]+d[1]+d[2]<60) dark++; } return {dark,all}; });
  ok('②丸の中は写真が見える（べた塗りでない）', m.all>0&&m.dark/m.all>0.5, m);
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
