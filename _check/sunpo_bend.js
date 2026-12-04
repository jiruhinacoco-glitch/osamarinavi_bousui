/* ★§1785 寸法写真作成：折れる寸法線（本人「緑色のような真っすぐでない部位に線を引きたい」→「作って」）
   ①線を引いて窓が開いている間、線の真ん中に四角のつまみが出て、つまむと折れ点が1つできる（離した所）・窓は開いたまま
   ②もう1つ足せる（折れ点2つ）・並びは始点→終点の順 ③折れ点をつまんで動かせる ④数字は線全体に1つ（書き出しに折れた線が出る＝折れ点のそばに線の色）
   ⑤確定しても折れは残る・まっすぐの線（折れ点なし）は今までどおり ⑥折れ点をとなりの点に重ねて離すと消える ⑦戻る（元に戻す）で折れ点が1つへる   PC・スマホ縦・横
   使い方: node _check/sunpo_bend.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const drag=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move((A.x+B.x)/2,(A.y+B.y)/2,{steps:4}); await p.mouse.move(B.x,B.y,{steps:4}); await p.mouse.up(); await p.waitForTimeout(250); };
   const L=()=>p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims[0]||null)));
   const on=()=>p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
   await scr(0,0); const A=await scr(300,200), B=await scr(1300,200); await drag(A,B);
   const mid=await scr(800,200), t1=await scr(800,330); await drag(mid,t1);
   let l=await L(); const q1=l&&l.m&&l.m[0]?await scr(l.m[0].x,l.m[0].y):{x:-99,y:-99};
   ok(nm+' ①真ん中の四角をつまむと折れ点が1つ（離した所）・窓は開いたまま', !!l&&!!l.m&&l.m.length===1&&Math.hypot(q1.x-t1.x,q1.y-t1.y)<3&&await on(), l&&l.m);
   if(!l||!l.m){ await p.close(); continue; }
   // 2つ目：折れ点〜終点の区間の真ん中
   const m2={x:(t1.x+B.x)/2,y:(t1.y+B.y)/2}, t2={x:m2.x+10,y:m2.y+35}; await drag(m2,t2); l=await L();
   ok(nm+' ②もう1つ足せる（折れ点2つ・始点→終点の順）', l.m.length===2&&l.m[0].x<l.m[1].x, l.m.map(q=>Math.round(q.x)));
   const p0=await scr(l.m[0].x,l.m[0].y), t3={x:p0.x-25,y:p0.y+20}; await drag(p0,t3); l=await L(); const q3=await scr(l.m[0].x,l.m[0].y);
   ok(nm+' ③折れ点をつまんで動かせる', l.m.length===2&&Math.hypot(q3.x-t3.x,q3.y-t3.y)<3, Math.round(Math.hypot(q3.x-t3.x,q3.y-t3.y)));
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   await p.fill('#osDimV','8600'); await p.press('#osDimV','Enter'); await p.waitForTimeout(700); l=await L();
   const ex=await p.evaluate(async()=>{ const d=nnOsState().dims[0], u=nnOsExport(), im=new Image(); await new Promise(r=>{ im.onload=r; im.src=u; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
     const red=(x,y)=>{ const D=g.getImageData(Math.round(x)-5,Math.round(y)-5,11,11).data; let n=0; for(let i=0;i<D.length;i+=4) if(D[i]>D[i+1]+25&&D[i]>D[i+2]+10) n++;   /* 細い赤線はJPEGでにじむ＝赤みで拾う */ return n; };
     const M=d.m, s1=red((d.a.x+M[0].x)/2,(d.a.y+M[0].y)/2), s2=Math.max(red((M[1].x+d.b.x)/2,(M[1].y+d.b.y)/2),red(M[1].x*0.7+d.b.x*0.3,M[1].y*0.7+d.b.y*0.3))   /* 真ん中は数字のふち取りが重なることがある＝3割の所も見る */, st=red((d.a.x*0.75+d.b.x*0.25),(d.a.y*0.75+d.b.y*0.25)); return {s1,s2,st,M:M.map(q=>[Math.round(q.x),Math.round(q.y)]),b:[Math.round(d.b.x),Math.round(d.b.y)],w:im.width}; });
   if(SHOT){ const u=await p.evaluate(()=>nnOsExport()); require('fs').writeFileSync(SHOT.replace('.png','_'+nm+'_exp.jpg'),Buffer.from(u.split(',')[1],'base64')); }
   ok(nm+' ④⑤確定しても折れは残る（数字1つ）・書き出しは折れた道すじに線、まっすぐ結んだ所には線が無い', l.m&&l.m.length===2&&String(l.v)==='8600'&&ex.s1>=2&&ex.s2>=2&&ex.st===0, {v:l.v,ex});
   // まっすぐの線は今までどおり
   const A2=await scr(300,900), B2=await scr(1300,900); await drag(A2,B2); await p.fill('#osDimV','500'); await p.press('#osDimV','Enter'); await p.waitForTimeout(700);
   const l2=await p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims[1]||null)));
   ok(nm+' ⑤bまっすぐの線は折れ点なしのまま', !!l2&&!l2.m&&String(l2.v)==='500', l2&&{m:l2.m,v:l2.v});
   // 開き直して、折れ点をとなり（もう1つの折れ点）に重ねる＝消える
   const ep=await scr(l.a.x,l.a.y); await p.mouse.click(ep.x,ep.y); await p.waitForTimeout(500); const reo=await on();
   const pa=await scr(l.m[1].x,l.m[1].y), pb=await scr(l.m[0].x,l.m[0].y); await drag(pa,{x:pb.x+3,y:pb.y+2}); l=await L();
   ok(nm+' ⑥線の端をタップで開き直す→折れ点をとなりに重ねて離すと消える', reo&&l.m&&l.m.length===1, {reo,n:l.m&&l.m.length});
   await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(600);
   await p.evaluate(()=>document.getElementById('osUndo').click()); await p.waitForTimeout(300); l=await L();
   ok(nm+' ⑦戻る（元に戻す）で消した折れ点が戻る', !!l&&!!l.m&&l.m.length===2, l&&l.m&&l.m.length);
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
