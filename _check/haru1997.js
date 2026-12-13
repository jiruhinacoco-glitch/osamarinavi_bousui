/* §1997 納まり資料作成：貼った面を材料らしく（柄・継ぎ目・写真の明暗・下の影）。出来上がり（書き出しの絵）を読む
   写真＝左半分が暗い灰(60)・右半分が明るい灰(200)。横長の面（縦横比 約5）を左右にまたいで貼る。
   ①面の中がべた塗りでない（柄：色のばらつきがある） ②継ぎ目の線がある（面の真ん中の横1列に、まわりより暗い所が3か所以上） ③写真の暗い側の面は、明るい側より暗い（明暗が掛かる）
   ④写真の色は面に移らない（青い写真の上でも防水層は灰色のまま） ⑤面の外の写真は変わらない ⑥材料3つとも①〜③ ⑦エラーなし
   使い方: node _check/haru1997.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:1366,height:768}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru);
 const run=(m,blue)=>p.evaluate(async([m,blue])=>{ window.nnHaruReady=false; const s=document.createElement('canvas'); s.width=1200; s.height=900; const g=s.getContext('2d'); if(blue){ g.fillStyle='rgb(40,90,230)'; g.fillRect(0,0,1200,900); } else { g.fillStyle='rgb(60,60,60)'; g.fillRect(0,0,600,900); g.fillStyle='rgb(200,200,200)'; g.fillRect(600,0,600,900); }
   nnHaru.loadUrl(s.toDataURL('image/png')); await new Promise(r=>{ const t=setInterval(()=>{ if(window.nnHaruReady){ clearInterval(t); r(); } },20); });
   const cv=document.getElementById('cv'), R=cv.getBoundingClientRect(), ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{clientX:R.left+x,clientY:R.top+y,pointerId:1,pointerType:'mouse',bubbles:true,cancelable:true}));
   ev('pointerdown',300,300); ev('pointermove',500,300); ev('pointerup',500,300); ev('pointerdown',500,300); ev('pointermove',500,400); ev('pointerup',500,400);
   const C=nnHaru.cur; [[100,400],[1100,400],[1100,600],[100,600]].forEach((q,i)=>{ C.P[i]=q; }); document.querySelector('.mt[data-m="'+m+'"]').click();
   const e=nnHaru.exportCanvas(), k=e.width/1200, x=e.getContext('2d'), px=(ix,iy)=>{ const d=x.getImageData(Math.round(ix*k),Math.round(iy*k),1,1).data; return [d[0],d[1],d[2]]; }, lum=q=>q[0]*.3+q[1]*.59+q[2]*.11;
   const blk=(x0,x1,y0,y1)=>{ const d=x.getImageData(Math.round(x0*k),Math.round(y0*k),Math.round((x1-x0)*k),Math.round((y1-y0)*k)).data; let s=0,s2=0,n=0,r=0,gg=0,bb=0; for(let i=0;i<d.length;i+=4){ const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11; s+=l; s2+=l*l; n++; r+=d[i]; gg+=d[i+1]; bb+=d[i+2]; } return {m:s/n,sd:Math.sqrt(Math.max(0,s2/n-(s/n)*(s/n))),rgb:[Math.round(r/n),Math.round(gg/n),Math.round(bb/n)]}; };
   /* 継ぎ目：y=500 の横1列。5px幅でならした明るさが、左右30px先の両方より 8 以上暗い所を数える（左右の半分それぞれの中で） */
   const row=[]; for(let ix=110;ix<1090;ix+=2) row.push(lum(blk(ix,ix+4,480,520).rgb)); let dips=0, last=-99; for(let i=15;i<row.length-15;i++){ if(Math.abs(110+i*2-600)<70) continue; if(row[i]<row[i-15]-8&&row[i]<row[i+15]-8&&i-last>20){ dips++; last=i; } }
   return {L:blk(130,560,410,590),R:blk(640,1070,410,590),dips,outL:px(50,200),outR:px(1150,800),mid:blk(300,500,420,470)}; },[m,blue]);
 for(const m of ['bou','dan','uki']){ const r=await run(m,false), n={bou:'防水層',dan:'断熱材',uki:'絶縁シート'}[m];
  ok(r.L.sd>2.5&&r.R.sd>2.5,n+' ①べた塗りでない（面の中の明るさのばらつき）',[r.L.sd.toFixed(1),r.R.sd.toFixed(1)]);
  ok(r.dips>=3,n+' ②継ぎ目の線がある（暗い筋の数）',r.dips);
  ok(r.R.m-r.L.m>=18,n+' ③写真の暗い側の面は、明るい側より暗い',[r.L.m.toFixed(0),r.R.m.toFixed(0)]);
  if(m==='bou') ok(Math.abs(r.outL[0]-60)<=3&&Math.abs(r.outR[0]-200)<=3,'⑤面の外の写真は変わらない',[r.outL,r.outR]); }
 const z=await run('bou',true); ok(Math.abs(z.mid.rgb[2]-z.mid.rgb[0])<=14,'④写真の色（青）は面に移らない（防水層は灰色のまま）',z.mid.rgb);
 ok(errs.length===0,'⑦ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
