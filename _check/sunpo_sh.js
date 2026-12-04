/* ★§1765 寸法写真作成：寸法の窓を小さく・フチ細く・最初から矢印・始点と終点に点
   ①PC：寸法の窓の幅＝1段目の幅（2段目で横に広がらない）・単位ボタンの左右の余白は片側12px以下
   ②窓のフチは2px以下 ③何も選ばずに引いた線は「矢印」 ④線の両はしに点（真ん中＝線の色・まわり＝白）
   ⑤スマホ縦・横でも窓が画面（写真の枠）に収まる
   使い方: node _check/sunpo_sh.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const open=async(p)=>{ await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
    const s=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
    await p.evaluate(s=>nnOsOpen(s),s); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(500); };
  const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), F=typeof nnOsFit==='function'?nnOsFit():null, S=nnOsState(), s=F?F.s:Math.min(r.width/S.W,r.height/S.H); return F?{x:r.left+F.x+x*s,y:r.top+F.y+y*s}:{x:r.left+(r.width-S.W*s)/2+x*s,y:r.top+(r.height-S.H*s)/2+y*s}; },[x,y]);
  const line=async(p,x1,y1,x2,y2)=>{ const A=await scr(p,x1,y1), B=await scr(p,x2,y2); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300); return [A,B]; };
  const box=p=>p.evaluate(()=>{ const sh=document.getElementById('osDimSh'), r=sh.getBoundingClientRect(), r1=sh.querySelector('.r1'), cs=getComputedStyle(sh), ph=document.getElementById('osPh').getBoundingClientRect();
    const pads=[...sh.querySelectorAll('[data-un]')].map(x=>{ const rg=document.createRange(); rg.selectNodeContents(x); return Math.round((x.getBoundingClientRect().width-rg.getBoundingClientRect().width)/2); });
    return {on:sh.classList.contains('on'), w:Math.round(r.width), w1:r1?Math.round(r1.getBoundingClientRect().width):null, bw:parseFloat(cs.borderTopWidth), pads, l:Math.round(r.left), r:Math.round(r.right), pl:Math.round(ph.left), pr:Math.round(ph.right)}; });
  let p=await b.newPage({viewport:{width:1600,height:880}}); await open(p);
  const [A,B]=await line(p,600,300,800,900); const bx=await box(p);
  ok('①PC：窓の幅＝1段目の幅・単位ボタンの左右の余白は片側12px以下', bx.on&&bx.w1&&bx.w<=bx.w1+24&&bx.pads.length===4&&bx.pads.every(v=>v<=12), bx);
  ok('②窓のフチは2px以下', bx.bw<=2, bx.bw);
  const en=await p.evaluate(()=>nnOsState().dims[0].en); ok('③何も選ばずに引いた線は矢印', en==='arrow', en);
  const dot=await p.evaluate(([A,B])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width, g=cv.getContext('2d'); const px=(x,y)=>[...g.getImageData(Math.round((x-r.left)*q),Math.round((y-r.top)*q),1,1).data].slice(0,3);
    return [A,B].map(P=>({c:px(P.x,P.y), ring:[[3.4,0],[-3.4,0],[0,3.4],[0,-3.4]].map(([dx,dy])=>Math.min(...px(P.x+dx,P.y+dy)))})); },[A,B]);
  ok('④線の両はしに点（真ん中＝赤・まわり＝白）', dot.every(d=>d.c[0]>200&&d.c[1]<120&&d.ring.filter(v=>v>215).length>=2), dot);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_pc.png')});
  await p.close();
  for(const [nm,vp] of [['縦',{width:393,height:852}],['横',{width:852,height:393}]]){
    p=await b.newPage({viewport:vp,deviceScaleFactor:2,isMobile:true,hasTouch:true}); await open(p);
    await line(p,700,600,1150,600); const bb=await box(p);
    ok('⑤スマホ'+nm+'：窓が写真の枠に収まる', bb.on&&bb.l>=bb.pl&&bb.r<=bb.pr, bb);
    if(SHOT&&nm==='縦') await p.screenshot({path:SHOT.replace('.png','_sp.png')});
    await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
