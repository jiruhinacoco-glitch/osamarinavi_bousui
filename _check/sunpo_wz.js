/* ★§1772 寸法写真作成：寸法の線の太さ（細・中・太・特太）と数字の大きさ（小・中・大・特大）
   ①寸法の窓に「太さ」「数字」の段が4つずつ ②「太」「大」を押すと、その線が w=3.5・f=1.9 になる
   ③画面の線が「細」の線より太い（赤い画素の幅で測る） ④数字が「小」より大きい（赤い画素の量）
   ⑤次に引く線も、さっき選んだ太さ・大きさ ⑥あとから開いて変えて「戻る」1回で元の太さに ⑦書き出した絵でも太い
   使い方: node _check/sunpo_wz.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#8a8a8a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  await scr(0,0);
  /* 画面の点 (x,y) を通る縦の帯で、赤い画素が何px続くか（線の太さ）／四角の中の赤い画素の数（数字の大きさ） */
  const thick=(x,y)=>p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width, X=Math.round((x-r.left)*q), Y0=Math.round((y-r.top-15)*q), H=Math.round(30*q);
    const d=cv.getContext('2d').getImageData(X,Y0,1,H).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]>170&&d[i+1]<110&&d[i+2]<110) n++; return n/q; },[x,y]);
  const area=(x,y,w,h)=>p.evaluate(([x,y,w,h])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width;
    const d=cv.getContext('2d').getImageData(Math.round((x-r.left)*q),Math.round((y-r.top)*q),Math.round(w*q),Math.round(h*q)).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]>170&&d[i+1]<110&&d[i+2]<110) n++; return n/q/q; },[x,y,w,h]);
  const line=async(y)=>{ const A=await scr(60,y), B=await scr(420,y); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(250); };
  const done=async()=>{ await p.fill('#osDimV','500'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600); };   /* スマホは確定のあと0.35秒の後始末がある（change→dimOk）。それより早く次を開くと閉じられる */
  // 1本目：細・小（そのまま）
  await line(150);
  const rows=await p.evaluate(()=>({lw:document.querySelectorAll('#osDimSh [data-lw]').length, fz:document.querySelectorAll('#osDimSh [data-fz]').length, on:document.getElementById('osDimSh').classList.contains('on')}));
  ok('①寸法の窓に「太さ」「数字」が4段階ずつ', rows.lw===4&&rows.fz===4&&rows.on, rows);
  await done();
  // 2本目：太・大
  await line(400);
  if(rows.lw){ await p.click('#osDimSh [data-lw="3.5"]'); await p.click('#osDimSh [data-fz="1.9"]'); }
  await done();
  const D=await p.evaluate(()=>nnOsState().dims.map(d=>({w:d.w,f:d.f,v:d.v})));
  ok('②「太」「大」を押すと、その線が w=3.5・f=1.9', D[1]&&D[1].w===3.5&&D[1].f===1.9&&(D[0].w||1)===1, D);
  const P1=await scr(120,150), P2=await scr(120,400), t1=await thick(P1.x,P1.y), t2=await thick(P2.x,P2.y);
  ok('③画面の線が「細」より太い（3倍くらい）', t2>=t1*2.5&&t1>0, {t1,t2});
  const M1=await scr(240,150), M2=await scr(240,400), a1=await area(M1.x-40,M1.y-40,80,38), a2=await area(M2.x-60,M2.y-60,120,58);
  ok('④数字が「小」より大きい（赤い画素が2倍以上）', a2>=a1*2&&a1>0, {a1,a2});
  // 3本目：何も押さない＝さっきの太・大
  await line(550); await done();
  const D3=await p.evaluate(()=>{ const d=nnOsState().dims[2]; return d&&{w:d.w,f:d.f}; });
  ok('⑤次に引く線も、さっき選んだ太さ・大きさ', D3&&D3.w===3.5&&D3.f===1.9, D3);
  // 1本目を開いて特太にして確定→戻る
  await p.mouse.click(M1.x,M1.y-8); await p.waitForTimeout(250);
  const op=await p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
  if(op){ await p.click('#osDimSh [data-lw="5"]'); await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(150); }
  const w5=await p.evaluate(()=>nnOsState().dims[0].w);
  await p.evaluate(()=>document.getElementById('osUndo').click()); await p.waitForTimeout(150);
  const w6=await p.evaluate(()=>nnOsState().dims[0].w||1);
  ok('⑥あとから開いて「特太」→「戻る」1回で元の細さ', op&&w5===5&&w6===1, {op,w5,w6});
  // 書き出し：写真の上の y=150（細）と y=400（太）の線の太さを比べる
  const ex=await p.evaluate(async()=>{ const u=nnOsExport(), im=new Image(); im.src=u; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
    const S=nnOsState(), sx=im.width/S.W, col=(y)=>{ const d=g.getImageData(Math.round(120*sx),Math.round((y-15)*sx),1,Math.round(30*sx)).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]-d[i+1]>40&&d[i]-d[i+2]>40) n++; return n; };
    return {w:im.width, t1:col(150), t2:col(400)}; });
  ok('⑦書き出した絵でも太い（細の2倍以上）', ex.t2>=ex.t1*2&&ex.t1>0, ex);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
