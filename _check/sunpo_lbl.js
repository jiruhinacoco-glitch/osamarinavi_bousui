/* ★§1763 寸法写真作成：寸法の数字をつまんで動かす
   ①数字をつまんで下へ動かす＝数字がその場所へ（窓は出ない・画面のその場所に赤い画素） ②離れたら細い引き出し線が線の真ん中まで
   ③動かさずにタップ＝今までどおり数字の窓 ④戻る1回で元の場所へ ⑤線の端を動かすと数字も線の真ん中と一緒に動く ⑥書き出した絵の動かした場所に数字
   使い方: node _check/sunpo_lbl.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#8a8a8a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }   /* ★§1764 写真は枠いっぱい（はみ出す）で開くので、写真全体が見える大きさにしてから測る */
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  await scr(0,0); const k=await p.evaluate(()=>nnOsFit().s);
  // 画面の (x,y) のまわり 半径 rr の赤みの合計
  const red=(x,y,rr)=>p.evaluate(([x,y,rr])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width, d=cv.getContext('2d').getImageData(Math.round((x-r.left-rr)*q),Math.round((y-r.top-rr)*q),Math.round(2*rr*q),Math.round(2*rr*q)).data; let s=0; for(let i=0;i<d.length;i+=4) s+=Math.max(0,d[i]-d[i+1]-60); return Math.round(s/1000); },[x,y,rr]);
  const A=await scr(80,200), B=await scr(400,200); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(200);
  await p.fill('#osDimV','500'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
  const M=await scr(240,200), fs=11, L0={x:M.x,y:M.y-fs*0.75};
  const r0=await red(L0.x,L0.y,8), T={x:L0.x+30,y:L0.y+150}, rT0=await red(T.x,T.y,8);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_0.png')});
  await p.mouse.move(L0.x,L0.y); await p.mouse.down(); await p.mouse.move(T.x,T.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(200);
  const st=await p.evaluate(()=>({lp:nnOsState().dims[0].lp, sh:document.getElementById('osDimSh').classList.contains('on'), v:nnOsState().dims[0].v}));
  const r1=await red(L0.x,L0.y,8), rT1=await red(T.x,T.y,8);
  ok('①数字をつまんで動かす＝その場所に数字（窓は出ない・元の場所から消える）', st.lp&&Math.abs(st.lp.x-(240+30/k))<3&&Math.abs(st.lp.y-(200+(150-fs*0.75)/k))<3&&!st.sh&&st.v===500&&rT1>rT0+5&&r1<r0/3, {st,r0,r1,rT0,rT1});
  const mid=await red((M.x+T.x)/2,(M.y+T.y)/2,4);
  ok('②離れたら細い引き出し線（数字と線の真ん中の間に赤い画素）', mid>0, {mid});
  if(SHOT){ await p.waitForTimeout(1200); await p.screenshot({path:SHOT}); }
  await p.mouse.click(T.x,T.y); await p.waitForTimeout(250);
  const sh3=await p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
  ok('③動かさずにタップ＝数字の窓', sh3, {sh3});
  await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(150);
  await p.click('#osUndo'); await p.waitForTimeout(150);
  const u4=await p.evaluate(()=>nnOsState().dims[0].lp||null), r4=await red(L0.x,L0.y,8);
  ok('④戻る1回で元の場所へ', !u4&&r4>r0/2, {u4,r4});
  await p.click('#osRedo'); await p.waitForTimeout(150);
  const lp5=await p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims[0].lp||null)));
  const E=await scr(400,200), E2=await scr(400,280); await p.waitForTimeout(450); await p.mouse.click(E.x,E.y); await p.waitForTimeout(300);   /* ★§1776 案1：端をタップ＝窓を開く→その線の端だけ動かせる */
  await p.mouse.move(E.x,E.y); await p.mouse.down(); await p.mouse.move(E2.x,E2.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const lp6=await p.evaluate(()=>nnOsState().dims[0].lp);
  ok('⑤線の端を80下げる＝数字も40下がる', lp5&&lp6&&Math.abs(lp6.y-lp5.y-40)<2&&Math.abs(lp6.x-lp5.x)<2, {lp5,lp6});
  const ex=await p.evaluate(()=>new Promise(res=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const L=nnOsState().dims[0].lp, d=g.getImageData(Math.round(L.x-20),Math.round(L.y-10),40,20).data; let s=0; for(let i=0;i<d.length;i+=4) if(d[i]>d[i+1]+80) s++; res(s); }; im.src=nnOsExport(); }));
  ok('⑥書き出した絵の、動かした場所に数字', ex>20, {ex});
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
