/* ★§1792 寸法写真作成：数字だけをつまんで動かせる（本人「数字だけ移動できないよ？」）
   ①短い線（数字が端のすぐそば）でも、数字をつまんで動かせる（新しい線が始まらない）
   ②数字の窓が開いている間も、数字をつまんで動かせる（線が曲がらない・窓は開いたまま）
   ③端そのものを押したら今までどおり新しい線（§1776） ④窓が開いている間に区間の真ん中の印をつまむ＝今までどおり曲がる
   使い方: node _check/sunpo_lmv.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:1440,height:830}}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.95)); });
   await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s, s:F.s}; },[x,y]);
   const dragS=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move((A.x+B.x)/2,(A.y+B.y)/2,{steps:4}); await p.mouse.move(B.x,B.y,{steps:4}); await p.mouse.up(); await p.waitForTimeout(350); };
   const st=()=>p.evaluate(()=>{ const d=nnOsState().dims; return {n:d.length,lp:d.map(l=>!!l.lp),m:d.map(l=>(l.m||[]).length),on:document.getElementById('osDimSh').classList.contains('on')}; });
   const F=await scr(0,0), L=50/F.s;   /* 画面で50pxの短い線（数字の当たりは端の24px以内に入る） */
   const A=await scr(600,400), B=await scr(600+L,400); await dragS(A,B); await p.fill('#osDimV','120'); await p.press('#osDimV','Enter'); await p.waitForTimeout(400);
   const lab={x:(A.x+B.x)/2+14,y:A.y-13};                    /* 数字（線の上 約13px）。終点寄りを押す＝端から約16px */
   await dragS(lab,{x:lab.x,y:lab.y-90}); const s1=await st();
   ok('①短い線でも数字をつまんで動かせる（新しい線が始まらない）', s1.n===1&&s1.lp[0]&&!s1.on, s1);
   const E=await scr(600+L,400); await dragS({x:E.x,y:E.y},{x:E.x+200,y:E.y+60}); const s3=await st();
   ok('③端そのものを押してなぞる＝今までどおり新しい線', s3.n===2&&s3.on, s3);
   await p.fill('#osDimV','300'); await p.press('#osDimV','Enter'); await p.waitForTimeout(400);
   /* 長い線：数字をタップして窓を開く→数字をつまむ */
   const C=await scr(300,900), D=await scr(1300,900); await dragS(C,D); await p.fill('#osDimV','1205'); await p.press('#osDimV','Enter'); await p.waitForTimeout(400);
   const lab2={x:(C.x+D.x)/2,y:C.y-13}; await p.mouse.click(lab2.x,lab2.y); await p.waitForTimeout(400); const s20=await st();
   await dragS(lab2,{x:lab2.x+40,y:lab2.y-80}); const s2=await st();
   ok('②窓が開いている間も数字をつまんで動かせる（線は曲がらない・窓は開いたまま）', s20.on&&s2.n===3&&s2.lp[2]&&s2.m[2]===0&&s2.on, {s20,s2});
   const mid={x:(C.x+D.x)/2,y:C.y}; await dragS(mid,{x:mid.x,y:mid.y+70}); const s4=await st();
   ok('④窓が開いている間に区間の真ん中をつまむ＝今までどおり曲がる', s4.m[2]===1&&s4.on, s4);
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
