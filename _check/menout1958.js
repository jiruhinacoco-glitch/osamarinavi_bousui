/* ★§1958 納まり資料作成：面の角が画面の外へ行くと何もできない／あやしい自動読み取りで貼ると変な帯になる
   A（あやしい読み取りは使わない）①奥行きの向きを読めない形（本人の写真と同じ、ほぼ真上から見た形）を自動読み取りの結果として渡す＝当てはめない（角0個・立上り0・①面を決めるのまま）
     ②ちゃんと読める形は今までどおり当てはまる（角が写真の外にあっても）
   B（画面の外の角もつまめる）③角を1つ写真の外（右下）に置く＝丸は4つとも画面の中に出る（外の角は画面のふちに出る）
     ④そのふちの丸を指でつまんで内へ引く＝その角が写真の中へ入る・ほかの3つは動かない ⑤入ったあとは丸が角の本当の位置に出る
   使い方: node _check/menout1958.js [shisaku_sekou.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_sekou.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(String(e).slice(0,100)));
  await p.goto('http://localhost:8899/'+FILE+'?cam=1&men=0&v=x'); await p.waitForTimeout(1200);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1512; cv.height=2016; const g=cv.getContext('2d'); g.fillStyle='#999'; g.fillRect(0,0,1512,2016); return cv.toDataURL('image/jpeg',0.8); });
  await p.evaluate(s=>{ window.nnGijiReady=false; nnGiji.loadUrl(s); },src); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:10000});
  const st=()=>p.evaluate(()=>({pts:nnGiji.pts.length,walls:nnGiji.walls.length,cam:!!nnGiji.cam,guess:!!(nnGiji.cam&&nnGiji.cam.guess),p1:!document.getElementById('p1').hidden,rej:nnGiji.men().rej}));
  /* A① 本人の画面写しから読んだ形（写真の幅・高さに対する割合）。幅2839・奥行620・無い立上り2つ */
  const bad={ok:true,floor:{pts:[[0.07,0.72],[1.06,1.09],[0.84,0.24],[0.08,0.27]],RW:2839,RD:620},walls:[{a:[0,0],b:[2839,0],h:300},{a:[2839,0],b:[2839,620],h:300}]};
  const r1=await p.evaluate(sc=>nnGiji.applyScene(sc),bad), s1=await st();
  ok('①奥行きの向きを読めない形は当てはめない（角0・立上り0・①面を決めるのまま）', r1===false&&s1.pts===0&&s1.walls===0&&s1.p1&&s1.rej==='guess', {r1,s1});
  /* A② menauto1878 の見本で実際に読めた形（角は写真の外）。写真は横長にして確かめる */
  const src2=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1036; cv.height=784; const g=cv.getContext('2d'); g.fillStyle='#999'; g.fillRect(0,0,1036,784); return cv.toDataURL('image/jpeg',0.8); });
  await p.evaluate(s=>{ window.nnGijiReady=false; nnGiji.loadUrl(s); },src2); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:10000});
  const good={ok:true,floor:{pts:[[-1.41,1.04],[2.76,0.94],[0.89,0.22],[0.18,0.21]],RW:9000,RD:9000},walls:[]};
  const r2=await p.evaluate(sc=>nnGiji.applyScene(sc),good), s2=await st();
  ok('②ちゃんと読める形は今までどおり当てはまる（角が写真の外でも）', r2===true&&s2.pts===4&&s2.cam&&!s2.guess&&!s2.p1, {r2,s2});
  /* B 縦長の写真に戻して、角を1つ写真の外へ */
  await p.evaluate(s=>{ window.nnGijiReady=false; nnGiji.loadUrl(s); },src); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:10000});
  await p.evaluate(()=>{ nnGiji.setPts([[150,1500],[1700,2300],[1250,500],[200,520]]); }); await p.waitForTimeout(300);
  const geo=()=>p.evaluate(()=>{ const s=document.getElementById('stage').getBoundingClientRect(), v=nnGiji.view(); return {st:[s.left,s.top,s.width,s.height], sp:nnGiji.pts.map(q=>[q[0]*v.s+v.ox,q[1]*v.s+v.oy]), ip:nnGiji.pts.map(q=>[Math.round(q[0]),Math.round(q[1])])}; });
  /* 丸の場所は絵（canvas）から自分で探す：橙の丸（外の角）と黄色の丸 */
  const marks=()=>p.evaluate(()=>{ const cv=document.getElementById('cv'), v=nnGiji.view(), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data, W=cv.width, H=cv.height; let ox=0,oy=0,on=0, red=[];
    for(let y=0;y<H;y+=1) for(let x=0;x<W;x+=1){ const i=(y*W+x)*4, r=d[i],g=d[i+1],b2=d[i+2]; if(r>235&&g>105&&g<150&&b2<60){ ox+=x; oy+=y; on++; } if(r>190&&g<30&&b2<30) red.push([x/v.dpr,y/v.dpr]); }
    const cl=[]; red.forEach(q=>{ const c=cl.find(k=>Math.hypot(k[0]/k[2]-q[0],k[1]/k[2]-q[1])<8); if(c){ c[0]+=q[0]; c[1]+=q[1]; c[2]++; } else cl.push([q[0],q[1],1]); });
    return {orange:on>40?[ox/on/v.dpr,oy/on/v.dpr]:null, dots:cl.filter(k=>k[2]>=4).map(k=>[Math.round(k[0]/k[2]),Math.round(k[1]/k[2])]), w:v.w, h:v.h}; });
  const g0=await geo(), m0=await marks();
  const inS=q=>q[0]>=4&&q[1]>=4&&q[0]<=m0.w-4&&q[1]<=m0.h-4;
  ok('③角を1つ写真の外に置いても、丸は4つとも画面の中に出る（外の角はふちに橙の丸）', m0.dots.length===4&&m0.dots.every(inS)&&!!m0.orange&&g0.sp.filter(q=>!inS(q)).length===1, {dots:m0.dots,orange:m0.orange&&m0.orange.map(Math.round),sp:g0.sp.map(q=>q.map(Math.round)),w:m0.w,h:m0.h});
  if(m0.orange){ const cdp=await c.newCDPSession(p), T=(t,X,Y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:X,y:Y}]});
    const x0=g0.st[0]+m0.orange[0], y0=g0.st[1]+m0.orange[1];
    await T('touchStart',x0,y0); for(let i=1;i<=10;i++){ await T('touchMove',x0-9*i,y0-12*i); await p.waitForTimeout(20); } await T('touchEnd',0,0); await p.waitForTimeout(350);
    const g1=await geo(), m1=await marks(), mv=g1.ip.map((q,i)=>Math.hypot(q[0]-g0.ip[i][0],q[1]-g0.ip[i][1])>2), k=mv.indexOf(true), q=g1.ip[k]||[-1,-1];
    ok('④ふちの丸を指でつまんで内へ引く＝その角が写真の中へ入る・ほかの3つは動かない', mv.filter(Boolean).length===1&&q[0]>=0&&q[0]<=1512&&q[1]>=0&&q[1]<=2016&&g0.ip[k][0]>1512, {前:g0.ip,後:g1.ip});
    const near=g1.sp.every(s=>m1.dots.some(d=>Math.hypot(d[0]-s[0],d[1]-s[1])<4));
    ok('⑤入ったあとは、丸が4つとも角の本当の位置に出る（橙の丸は無い）', near&&!m1.orange&&m1.dots.length===4, {dots:m1.dots,sp:g1.sp.map(q=>q.map(Math.round))});
  } else { ok('④ふちの丸をつまめる',false); ok('⑤',false); }
  ok('⑥ページのエラーなし', er.length===0, er);
  await c.close();
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
