/* ★§1794 寸法写真作成：短い線の矢印と数字の自動補正（本人「寸法が小さいところだと矢印が見えにくい。自動補正できる？」）
   ①短い線2本（角で集まる）の数字どうしが重ならない ②数字が線のはし（矢印）に重ならない ③長い線だけの絵は数字の場所が今までどおり（線の真ん中のすぐ上）
   ④本人が動かした数字（lp）はその場所のまま ⑤書き出した絵でも短い線の数字が線の外に出る（線の上に黒い字が無い）
   数字の場所は画面の「押せる場所」（nnOsDHit）で測る＝描く関数の中の計算は使わず、箱どうしの重なりをここで計算する
   使い方: node _check/sunpo_auto.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#d9d2c6'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.9)); });
   await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await p.waitForTimeout(500);
   const put=async L=>{ await p.evaluate(L=>{ const S=nnOsState(); S.dims.length=0; L.forEach(q=>S.dims.push({a:{x:q[0],y:q[1]},b:{x:q[2],y:q[3]},v:q[4],c:'#111111',st:'',en:'arrow',lp:q[5]||undefined})); window.dispatchEvent(new Event('resize')); },L); await p.waitForTimeout(400);
     return p.evaluate(()=>{ const S=nnOsState(), F=nnOsFit(), H=nnOsDHit(); return S.dims.map((l,i)=>({x:H[i].x,y:H[i].y,ax:F.x+l.a.x*F.s,ay:F.y+l.a.y*F.s,bx:F.x+l.b.x*F.s,by:F.y+l.b.y*F.s,v:l.v})); }); };
   /* 数字の箱（字の高さ11px・幅は1字あたり約6.5px。線の向きに回して外接の四角にする） */
   const box=d=>{ const a=Math.atan2(d.by-d.ay,d.bx-d.ax), w=String(d.v).length*6.5, h=11; return {x:d.x,y:d.y,hw:Math.abs(Math.cos(a))*w/2+Math.abs(Math.sin(a))*h/2,hh:Math.abs(Math.sin(a))*w/2+Math.abs(Math.cos(a))*h/2}; };
   const hitB=(A,B)=>Math.abs(A.x-B.x)<A.hw+B.hw&&Math.abs(A.y-B.y)<A.hh+B.hh, hitP=(A,x,y)=>Math.abs(A.x-x)<A.hw+2&&Math.abs(A.y-y)<A.hh+2;
   const d1=await put([[695,520,695,480,100],[700,525,740,525,100],[735,470,748,470,30]]), B1=d1.map(box);
   const lap=[]; for(let i=0;i<B1.length;i++) for(let j=i+1;j<B1.length;j++) if(hitB(B1[i],B1[j])) lap.push(i+'-'+j);
   ok('①角に集まる短い線3本の数字どうしが重ならない', lap.length===0, {lap,B1:B1.map(q=>[Math.round(q.x),Math.round(q.y)])});
   const onEnd=[]; B1.forEach((q,i)=>d1.forEach((d,j)=>{ if(hitP(q,d.ax,d.ay)||hitP(q,d.bx,d.by)) onEnd.push(i+'→線'+j); }));
   ok('②数字が線のはし（矢印の先）に重ならない', onEnd.length===0, onEnd);
   const d3=await put([[300,300,1300,300,2500],[300,700,300,1100,1200]]), m0={x:(d3[0].ax+d3[0].bx)/2,y:(d3[0].ay+d3[0].by)/2};
   ok('③長い線だけ＝数字は今までどおり線の真ん中のすぐ上（8px ほど）', Math.abs(d3[0].x-m0.x)<1&&m0.y-d3[0].y>5&&m0.y-d3[0].y<12, {dx:d3[0].x-m0.x,dy:m0.y-d3[0].y});
   const d4=await put([[695,520,695,480,100],[700,525,740,525,100,{x:900,y:800}]]), F=await p.evaluate(()=>nnOsFit());
   ok('④本人が動かした数字（lp）はその場所のまま', Math.abs(d4[1].x-(F.x+900*F.s))<1&&Math.abs(d4[1].y-(F.y+800*F.s))<1, d4[1]);
   /* ⑤書き出し：短い線（横 40px）の線の上（線の両はしの間・線から上下 ±字の高さ）に黒い字のかたまりが無い＝数字は外へ出ている */
   await put([[700,525,740,525,100],[695,520,695,480,100]]);
   const e=await p.evaluate(async()=>{ const u=nnOsExport(), im=new Image(); await new Promise(r=>{ im.onload=r; im.src=u; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const k=im.width/1600;
     const cnt=(x0,y0,x1,y1)=>{ const d=g.getImageData(Math.round(x0*k),Math.round(y0*k),Math.max(1,Math.round((x1-x0)*k)),Math.max(1,Math.round((y1-y0)*k))).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]+d[i+1]+d[i+2]<150) n++; return n; };
     return {above:cnt(702,490,738,518), w:im.width}; });
   ok('⑤書き出した絵：短い横線のすぐ上に数字の黒が乗っていない（外へ出ている）', e.above<40, e);
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
