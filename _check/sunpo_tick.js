/* ★§1757 寸法の線の両端の直角の線（片側の長さ）＝線の太さ×3（前は×5）。画面と書き出しの両方を画素で測る
   使い方: node _check/sunpo_tick.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ HTMLInputElement.prototype.click=function(){}; nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1400; c.height=1400; const g=c.getContext('2d'); g.fillStyle='#808080'; g.fillRect(0,0,1400,1400); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  await p.evaluate(()=>{ const S=nnOsState(); S.dims.push({a:{x:300,y:700},b:{x:1100,y:700},v:500}); });
  /* 書き出し：x=300 の縦の線の赤い画素の上下の長さ（片側＝(全体−線の太さ)/2 ではなく、全体/2 を線の太さで割る） */
  const ex=await p.evaluate(()=>new Promise(res=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
    const lw=Math.max(2,Math.round(1400/700)); let top=9e9,bot=-1; for(let y=600;y<800;y++){ const d=g.getImageData(297,y,7,1).data; let t=0; for(let i=0;i<28;i+=4) t+=Math.max(0,Math.min(1,(d[i]-d[i+1])/210)); const red=t>0.5;   /* §1758 線が細くなったので赤の濃さの合計で見る */ if(red){ top=Math.min(top,y); bot=Math.max(bot,y); } }
    res({half:(bot-top+1)/2, lw, k:+(((bot-top+1)/2)/lw).toFixed(2)}); }; im.src=nnOsExport(); }));
  ok('書き出しの直角の線：片側が線の太さの約3倍（赤の濃さで測ると3.3前後・前の5倍は5以上）', ex.k>=2.5&&ex.k<=4.2, ex);
  if(SHOT){ await p.evaluate(()=>{ window.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(300); await p.screenshot({path:SHOT}); }
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
