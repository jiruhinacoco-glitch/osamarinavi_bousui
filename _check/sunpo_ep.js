/* ★§1776 寸法写真作成：線の端から新しい線（本人了承・案1）
   ①（マウス）すでにある線の端を押して引く＝新しい線。前の線は動かない・新しい線の始点は端にぴったり
   ②線の端をタップ（動かさない）＝その線の数字の窓が開く
   ③窓が開いている線の端は、つまんで動かせる（窓は開いたまま）・「戻る」1回で元の場所
   ④終点を、いまある線の端の近く（16px以内）で離す＝その端にぴったり
   ⑤（指・2回で引く）照準を線の端に合わせて1回目＝始点がその端にぴったり・前の線は動かない
   使い方: node _check/sunpo_ep.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
const same=(a,b)=>a&&b&&Math.abs(a.x-b.x)<0.01&&Math.abs(a.y-b.y)<0.01;
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const setup=async(o)=>{ const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400); return p; };
 try{
  let p=await setup({viewport:{width:1440,height:830}});
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  const drag=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(250); };
  const enter=async(v)=>{ await p.fill('#osDimV',String(v)); await p.press('#osDimV','Enter'); await p.waitForTimeout(600); };
  const D=()=>p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims)));
  await drag(await scr(300,600),await scr(1000,600)); await enter(500);
  const E1=await scr(1000,600); await drag({x:E1.x+3,y:E1.y-2},await scr(1000,250)); 
  let d=await D(); ok('①線の端を押して引く＝新しい線（前の線は動かない・始点は端にぴったり）', d.length===2&&same(d[0].b,{x:1000,y:600})&&same(d[1].a,{x:1000,y:600}), d.map(x=>[x.a,x.b]));
  await enter(350);
  await p.mouse.click(E1.x+2,E1.y+2); await p.waitForTimeout(300);
  const op=await p.evaluate(()=>({on:document.getElementById('osDimSh').classList.contains('on'), v:document.getElementById('osDimV').value, n:nnOsState().dims.length}));
  ok('②線の端をタップ＝その線の数字の窓が開く（線は増えない）', op.on&&op.n===2&&(op.v==='500'||op.v==='350'), op);
  const cur=op.v==='500'?0:1, key=cur===0?'b':'a';
  await drag({x:E1.x+2,y:E1.y+2},await scr(1100,700));
  d=await D(); const sh=await p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
  const moved=d[cur][key];
  await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
  await p.evaluate(()=>document.getElementById('osUndo').click()); await p.waitForTimeout(150);
  const back=(await D())[cur][key];
  ok('③窓が開いている線の端はつまんで動かせる（窓は開いたまま）・戻る1回で元へ', sh&&Math.abs(moved.x-1100)<6&&Math.abs(moved.y-700)<6&&same(back,{x:1000,y:600}), {cur,sh,moved,back});
  const A1=await scr(300,600); await drag(await scr(500,950),{x:A1.x+8,y:A1.y+6}); await enter(200);
  d=await D(); ok('④終点を線の端の近くで離す＝その端にぴったり', d.length===3&&same(d[2].b,{x:300,y:600}), d[2]&&d[2].b);
  await p.close();
  // 指
  p=await setup({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const scr2=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  const touch=(pts)=>p.evaluate(pts=>{ const cv=document.getElementById('osCv'); const f=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,buttons:t==='pointerup'?0:1}));
    f('pointerdown',pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) f('pointermove',pts[i][0],pts[i][1]); const l=pts[pts.length-1]; f('pointerup',l[0],l[1]); },pts);
  const tapAim=async(T)=>{ const fx=T.x-24, fy=T.y+36; await touch([[fx,fy],[fx+1,fy],[fx,fy]]); await p.waitForTimeout(200); };   /* 照準は指の右へ24px・上へ36px（§1873 本人の指示。前は36・52） */
  await tapAim(await scr2(300,500)); await tapAim(await scr2(1300,500));
  await p.fill('#osDimV','800'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
  const F1=await scr2(1300,500); await tapAim({x:F1.x+4,y:F1.y-3});
  const pend=await p.evaluate(()=>nnOsState().dPend);
  await tapAim(await scr2(1300,900));
  const d2=await p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims)));
  ok('⑤（指）照準を線の端に合わせる＝新しい線の始点がその端にぴったり・前の線は動かない', d2.length===2&&same(pend,{x:1300,y:500})&&same(d2[1].a,{x:1300,y:500})&&same(d2[0].b,{x:1300,y:500}), {pend,n:d2.length,a:d2[1]&&d2[1].a,b0:d2[0].b});
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
