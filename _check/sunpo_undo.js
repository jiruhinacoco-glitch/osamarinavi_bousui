/* ★§1791 寸法写真作成：「戻る」は1つ前の動作に戻る（本人「戻るを押すと線が消えてしまう」）
   ①線を引く→（窓を開いたまま）線の途中をつまんで曲げる→数字を入れて確定→「戻る」1回＝線は残る（数字だけ戻る）
   ②「進む」で数字が戻る ③戻る3回で空・進む3回で元どおり ④引いてすぐ数字を入れただけ＝今までどおり1手（戻る1回で線ごと消える・進むで戻る）
   ⑤引いた線を動かしてから「線を消す」→戻るを押しても数字なしの線がよみがえらない
   使い方: node _check/sunpo_undo.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:1440,height:830}}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.95)); });
   await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const drag=async(a,b2)=>{ const A=await scr(a[0],a[1]), B=await scr(b2[0],b2[1]); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move((A.x+B.x)/2,(A.y+B.y)/2,{steps:4}); await p.mouse.move(B.x,B.y,{steps:4}); await p.mouse.up(); await p.waitForTimeout(350); };
   const st=()=>p.evaluate(()=>{ const d=nnOsState().dims; return {n:d.length,v:d[0]?d[0].v:undefined,lp:!!(d[0]&&(d[0].lp||(d[0].m&&d[0].m.length)))}; });
   const btn=async id=>{ await p.evaluate(id=>document.getElementById(id).click(),id); await p.waitForTimeout(250); };
   await scr(0,0); await drag([400,300],[1200,300]);
   await drag([800,300],[800,560]);                               /* 窓を開いたまま線の途中をつまんで曲げる（lp＝曲げた・動かした印） */
   const s0=await st(); await p.fill('#osDimV','1205'); await p.press('#osDimV','Enter'); await p.waitForTimeout(400); const s1=await st();
   await btn('osUndo'); const s2=await st();
   ok('①引く→数字を動かす→数字を入れる→「戻る」1回＝線は残り、数字だけ戻る', s0.n===1&&s0.lp&&s1.v===1205&&s2.n===1&&s2.v==null&&s2.lp, {s0,s1,s2});
   await btn('osRedo'); const s3=await st(); ok('②「進む」で数字が戻る', s3.n===1&&s3.v===1205&&s3.lp, s3);
   await btn('osUndo'); await btn('osUndo'); const s4=await st(); await btn('osUndo'); const s5=await st();
   await btn('osRedo'); await btn('osRedo'); await btn('osRedo'); const s6=await st();
   ok('③戻る2回＝動かす前の線／3回＝空／進む3回で元どおり', s4.n===1&&!s4.lp&&s4.v==null&&s5.n===0&&s6.n===1&&s6.v===1205&&s6.lp, {s4,s5,s6});
   await btn('osUndo'); await btn('osUndo'); await btn('osUndo');
   await drag([400,700],[1200,700]); await p.fill('#osDimV','86'); await p.press('#osDimV','Enter'); await p.waitForTimeout(400); const t1=await st();
   await btn('osUndo'); const t2=await st(); await btn('osRedo'); const t3=await st();
   ok('④引いてすぐ数字を入れただけ＝1手（戻る1回で線ごと・進むで数字つきで戻る）', t1.n===1&&t1.v===86&&t2.n===0&&t3.n===1&&t3.v===86, {t1,t2,t3});
   await btn('osUndo');
   await drag([400,900],[1200,900]); await drag([800,900],[800,1050]); const u0=await st();
   await p.evaluate(()=>document.getElementById('osDimDel').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))); await p.evaluate(()=>document.getElementById('osDimDel').click()); await p.waitForTimeout(400); const u1=await st();
   await btn('osUndo'); const u2=await st();
   ok('⑤引いて動かしてから「線を消す」→戻るを押しても数字なしの線がよみがえらない', u0.n===1&&u0.lp&&u1.n===0&&u2.n===0, {u0,u1,u2});
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
