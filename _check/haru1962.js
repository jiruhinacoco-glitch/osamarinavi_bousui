/* ★§1962 試作「横・縦・奥行きで貼る」：シート系は箱にせず、折って貼る（折れ目つき）
   横・縦・奥行きの3本を引いて防水層を押す ＝ ①面は2枚（横×奥行き・横×縦） ②2枚とも材料の色 ③箱なら出るはずの横の面は出ない（写真のまま）
   ④折れ目（横の線の所）はふつうのふちより太い ⑤断熱材に押し替えると箱（面3つ）に戻り、横の面が出る
   使い方: node _check/haru1962.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}), p=await c.newPage();
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); });
  await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady);
  const r=await p.evaluate(()=>{ const s=document.getElementById('cv').getBoundingClientRect(), v=nnHaru.view(); return {l:s.left,t:s.top,v}; });
  const X=q=>[r.l+q[0]*r.v.s+r.v.ox, r.t+q[1]*r.v.s+r.v.oy];
  const cdp=await c.newCDPSession(p), T=(t,q)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:q[0],y:q[1]}]});
  const nazoru=async(a,z)=>{ a=X(a); z=X(z); await T('touchStart',a); for(let i=1;i<=6;i++) await T('touchMove',[a[0]+(z[0]-a[0])*i/6,a[1]+(z[1]-a[1])*i/6]); await T('touchMove',z); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(150); };
  const px=q=>p.evaluate(q=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), d=cv.getContext('2d').getImageData(Math.round((q[0]*v.s+v.ox)*v.dpr),Math.round((q[1]*v.s+v.oy)*v.dpr),1,1).data; return [d[0],d[1],d[2]]; },q);
  const near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<24;
  /* 縦の1列で「面の色でも白でもない所」（＝線）の太さを画面pxで測る */
  const futosa=(xq,y0,y1,cols)=>p.evaluate(([xq,y0,y1,cols])=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), g=cv.getContext('2d'), x=Math.round((xq*v.s+v.ox)*v.dpr); let n=0;
    for(let y=Math.round((y0*v.s+v.oy)*v.dpr); y<=Math.round((y1*v.s+v.oy)*v.dpr); y++){ const d=g.getImageData(x,y,1,1).data; if(!cols.some(k=>Math.abs(d[0]-k[0])+Math.abs(d[1]-k[1])+Math.abs(d[2]-k[2])<40)) n++; } return n/v.dpr; },[xq,y0,y1,cols]);
  await nazoru([300,600],[800,600]); await nazoru([305,595],[300,350]); await nazoru([305,605],[450,700]);
  await p.click('.mt[data-m="bou"]'); await p.waitForTimeout(120);
  const nf=await p.evaluate(()=>nnHaru.faces(nnHaru.cur).length);
  ok('①防水層（シート）は面が2枚', nf===2, nf);
  const cw=await px([550,475]), cf=await px([625,650]);   /* 横×縦の真ん中／横×奥行きの真ん中 [300+250+75, 600+50] */
  ok('②2枚とも材料の色（立ち上がる面は中くらい・ねている面は明るい）', near(cw,[0x5a,0x61,0x68])&&near(cf,[0x7d,0x85,0x8c]), {cw,cf});
  const cs=await px([875,525]);   /* 箱なら出る横の面（縦×奥行き・横の先がわ）の真ん中 */
  ok('③箱なら出るはずの横の面は出ない（写真のまま）', near(cs,[255,255,255]), cs);
  const FC=[[0x5a,0x61,0x68],[0x7d,0x85,0x8c],[255,255,255]];
  await p.click('.mt[data-m="dan"]'); await p.waitForTimeout(120);
  const nf2=await p.evaluate(()=>nnHaru.faces(nnHaru.cur).length), cs2=await px([875,525]);
  ok('⑤断熱材に押し替えると箱（面3つ）になり、横の面が出る', nf2===3&&!near(cs2,[255,255,255]), {nf2,cs2});
  /* 折れ目は y=600（x=450 の所。札や丸をさける）／ふつうのふちは横×縦の上の辺 y=350 */
  await p.click('.mt[data-m="bou"]'); await p.click('#bNext'); await p.waitForTimeout(120);   /* 貼り終えた形で測る（引いた線や丸が消えたあと） */
  const tf=await futosa(450,585,615,FC), te=await futosa(450,335,365,FC);
  ok('④折れ目はふつうのふちより太い（1.5倍以上）', te>0.5&&tf>=te*1.5, {tf,te});
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
