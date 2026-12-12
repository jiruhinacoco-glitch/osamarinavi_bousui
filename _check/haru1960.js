/* ★§1960 試作「横・縦・奥行きで貼る」（shisaku_haru.html）：出来上がりを測る
   ①横をなぞる→線1本・案内が②へ ②縦をなぞる→材料が押せる ③材料を押す→平らな面の真ん中がその材料の色
   ④奥行きも引く→面が3つ・上の面の真ん中が明るい色 ⑤「＋もう1か所」で残り、新しい形を始められる ⑥ページのエラーなし
   使い方: node _check/haru1960.js */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(String(e).slice(0,100)));
  await p.goto('http://localhost:8899/shisaku_haru.html?v=x'); await p.waitForTimeout(500);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); });
  await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady);
  const r=await p.evaluate(()=>{ const s=document.getElementById('cv').getBoundingClientRect(), v=nnHaru.view(); return {l:s.left,t:s.top,v}; });
  const X=q=>[r.l+q[0]*r.v.s+r.v.ox, r.t+q[1]*r.v.s+r.v.oy];   /* 写真のpx→画面 */
  const cdp=await c.newCDPSession(p), T=(t,q)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:q[0],y:q[1]}]});
  const nazoru=async(a,z)=>{ a=X(a); z=X(z); await T('touchStart',a); for(let i=1;i<=6;i++) await T('touchMove',[a[0]+(z[0]-a[0])*i/6,a[1]+(z[1]-a[1])*i/6]); await T('touchMove',z); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(150); };
  const osu=async sel=>{ const q=await p.evaluate(sel=>{ const r=document.querySelector(sel).getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]; },sel); await T('touchStart',q); await T('touchEnd'); await p.waitForTimeout(200); };
  const px=q=>p.evaluate(q=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), d=cv.getContext('2d').getImageData(Math.round((q[0]*v.s+v.ox)*v.dpr),Math.round((q[1]*v.s+v.oy)*v.dpr),1,1).data; return [d[0],d[1],d[2]]; },q);
  const gd=()=>p.evaluate(()=>document.getElementById('gd').textContent);
  const near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<24;
  const A=[300,600], U=[800,600], Vp=[300,350], W=[450,700];
  await nazoru(A,U); let s=await p.evaluate(()=>({u:!!nnHaru.cur.u,m:nnHaru.mode}));
  ok('①横をなぞると線が1本でき、次は縦の番になる', s.u&&s.m==='v'&&/縦/.test(await gd()), s);
  ok('　材料はまだ押せない（線が1本だけ）', await p.evaluate(()=>document.querySelector('.mt').disabled));
  await nazoru([310,590],Vp); s=await p.evaluate(()=>({v:nnHaru.cur.v,dis:document.querySelector('.mt').disabled}));
  ok('②縦をなぞると、縦の線はオレンジの丸から指の位置まで・材料が押せる', s.v&&Math.abs(s.v[0]-300)<6&&Math.abs(s.v[1]-350)<6&&!s.dis, s);
  await p.click('.mt[data-m="bou"]'); await p.waitForTimeout(150); await p.waitForTimeout(100);
  const c1=await px([550,475]);   /* 平らな面（横×縦）の真ん中。防水層の正面の色 #5a6168 */
  ok('③材料を押すと、囲んだ面がその材料の色になる', near(c1,[0x5a,0x61,0x68]), c1);
  ok('　面の外は写真のまま（白）', near(await px([900,200]),[255,255,255]));
  await p.click('.ax[data-a="w"]'); await p.waitForTimeout(150); await nazoru([305,605],W); await p.waitForTimeout(100); await p.click('.mt[data-m="dan"]'); await p.waitForTimeout(100);   /* §1962 箱になるのは厚みのある材料（断熱材）だけ */
  const nf=await p.evaluate(()=>nnHaru.faces(nnHaru.cur).length), c2=await px([625,400]), c3=await px([620,560]);
  /* 奥行きが手前下向き＝箱は手前へ出る。上の面（横×奥行き・縦の上がわ）の真ん中は [300+250+75, 350+50]=[625,400]。正面は奥行きの先がわ [450..950]×[450..700] */
  ok('④奥行きも引いて断熱材にすると面が3つ（箱）。上の面は明るい色・正面は中くらいの色', nf===3&&near(c2,[0xb9,0xd6,0xdf])&&near(c3,[0x8f,0xb4,0xc2]), {nf,c2,c3});
  await p.click('#bNext'); await p.waitForTimeout(150); s=await p.evaluate(()=>({d:nnHaru.done.length,a:nnHaru.cur.A,m:nnHaru.mode}));
  ok('⑤「＋もう1か所」で貼った形が残り、新しい形を横から始められる', s.d===1&&!s.a&&s.m==='u'&&near(await px([620,560]),[0x8f,0xb4,0xc2]), s);
  ok('⑥ページのエラーなし', er.length===0, er);
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
