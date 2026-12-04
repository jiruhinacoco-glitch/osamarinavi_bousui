/* ★§1773・§1774 寸法写真作成：入力の窓をつまんで動かす／文字を動かす・文字の背景色
   ①窓のフチが 1.5px ②寸法の窓の上のつまみをつまんで動かせる（写真の枠の中に収まる） ③動かした窓でも数字が入る・次に開いても同じ場所
   ④文字の窓が出ている間に、まだ空の「文字」をつまんで動かせる（消えない・窓は開いたまま） ⑤そのあと文字を入れて確定＝その場所に文字
   ⑥「戻る」1回で文字ごと消える（置いて動かして入れた＝1手） ⑦背景「白」を押すと白い四角（画面の画素） ⑧次に置く文字も白い背景
   使い方: node _check/sunpo_shmv.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:830}});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#5a6f88'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  await scr(0,0);
  const A=await scr(300,600), B=await scr(1300,600); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
  const rect=id=>p.evaluate(id=>{ const r=document.getElementById(id).getBoundingClientRect(), R=document.getElementById('osPh').getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),in:r.left>=R.left-1&&r.right<=R.right+1&&r.top>=R.top-1&&r.bottom<=R.bottom+1,on:document.getElementById(id).classList.contains('on')}; },id);
  const bw=await p.evaluate(()=>getComputedStyle(document.getElementById('osDimSh')).borderTopWidth);
  ok('①窓のフチが 1〜1.5px（前は2px。画面の細かさ1倍だと1.5は1で描かれる）', parseFloat(bw)>=1&&parseFloat(bw)<=1.5, bw);
  const r0=await rect('osDimSh'); const g=await p.evaluate(()=>{ const e=document.querySelector('#osDimSh .grip'); if(!e) return null; const q=e.getBoundingClientRect(); return {x:q.left+q.width/2,y:q.top+q.height/2}; });
  const G=g||{x:r0.x+6,y:r0.y+4};
  await p.mouse.move(G.x,G.y); await p.mouse.down(); await p.mouse.move(G.x-250,G.y-300,{steps:8}); await p.mouse.up(); await p.waitForTimeout(150);
  const r1=await rect('osDimSh');
  ok('②寸法の窓をつまんで動かせる（枠の中）', r1.on&&Math.abs((r1.x-r0.x)+250)<=3&&Math.abs((r1.y-r0.y)+300)<=3&&r1.in, {r0,r1});
  await p.fill('#osDimV','750'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
  const v=await p.evaluate(()=>nnOsState().dims[0].v);
  const C=await scr(300,900), D=await scr(1300,900); await p.mouse.move(C.x,C.y); await p.mouse.down(); await p.mouse.move(D.x,D.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
  const r2=await rect('osDimSh');
  ok('③動かした窓でも数字が入る・次に開いても同じ場所', v===750&&r2.on&&Math.abs(r2.x-r1.x)<=2&&Math.abs(r2.y-r1.y)<=2, {v,r1,r2});
  await p.press('#osDimV','Escape'); await p.waitForTimeout(600);
  // 文字
  const n0=await p.evaluate(()=>nnOsState().dims.length);
  await p.click('#osTxt'); const T0=await scr(500,300); await p.mouse.click(T0.x,T0.y); await p.waitForTimeout(300);
  const t0=await p.evaluate(()=>{ const S=nnOsState(), d=S.dims[S.dims.length-1]; return {t:d.t,a:d.a,on:document.getElementById('osTxtSh').classList.contains('on')}; });
  /* ★§1786 文字は写真の上に直接入力＝文字の上は入力欄。動かすのは左上の印 */ const GP=await p.evaluate(()=>nnOsTGrip()); await p.mouse.move(GP.x,GP.y); await p.mouse.down(); await p.mouse.move(GP.x+150,GP.y+120,{steps:8}); await p.mouse.up(); await p.waitForTimeout(200);
  const t1=await p.evaluate(()=>{ const S=nnOsState(), d=S.dims[S.dims.length-1]; return {n:S.dims.length,t:d.t,a:d.a,on:document.getElementById('osTxtSh').classList.contains('on')}; });
  const k=await p.evaluate(()=>nnOsFit().s);
  ok('④窓が出ている間に、まだ空の文字をつまんで動かせる（消えない・窓は開いたまま）', t0.t&&t1.t&&t1.n===n0+1&&t1.on&&Math.abs(t1.a.x-(500+150/k))<3&&Math.abs(t1.a.y-(300+120/k))<3, {t0,t1});
  await p.fill('#osTxtV','テスト'); await p.press('#osTxtV','Enter'); await p.waitForTimeout(600);
  const t2=await p.evaluate(()=>{ const S=nnOsState(), d=S.dims[S.dims.length-1]; return {n:S.dims.length,s:d.s,a:d.a}; });
  ok('⑤文字を入れて確定＝動かした場所に文字', t2.n===n0+1&&t2.s==='テスト'&&Math.abs(t2.a.x-t1.a.x)<1, t2);
  await p.evaluate(()=>document.getElementById('osUndo').click()); await p.waitForTimeout(150);
  const n3=await p.evaluate(()=>nnOsState().dims.length);
  ok('⑥「戻る」1回で文字ごと消える', n3===n0, {n0,n3});
  // 背景
  await p.click('#osTxt').catch(()=>{}); const on=await p.evaluate(()=>document.getElementById('osTxt').classList.contains('on')); if(!on) await p.click('#osTxt');
  const T4=await scr(800,300); await p.mouse.click(T4.x,T4.y); await p.waitForTimeout(300);
  const hasB=await p.evaluate(()=>document.querySelectorAll('#osTxtSh [data-tb]').length);
  if(hasB) await p.click('#osTxtSh [data-tb="#ffffff"]');
  await p.fill('#osTxtV','ABC'); await p.press('#osTxtV','Enter'); await p.waitForTimeout(600);
  const t4=await p.evaluate(()=>{ const S=nnOsState(), d=S.dims[S.dims.length-1]; return {bg:d.bg,s:d.s}; });
  const P4=await scr(800,300), f2=18;
  const wpx=await p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), q=cv.width/r.width; const d=cv.getContext('2d').getImageData(Math.round((x-r.left)*q),Math.round((y-r.top)*q),1,1).data; return [d[0],d[1],d[2]]; },[P4.x-6,P4.y+f2/2+1]);
  ok('⑦背景「白」＝白い四角（文字のすぐ下も白）', hasB===4&&t4.bg==='#ffffff'&&wpx.every(c=>c>235), {hasB,t4,wpx});
  const T5=await scr(800,800); await p.mouse.click(T5.x,T5.y); await p.waitForTimeout(300);
  const t5=await p.evaluate(()=>{ const S=nnOsState(), d=S.dims[S.dims.length-1]; return {t:d.t,bg:d.bg}; });
  ok('⑧次に置く文字も白い背景', t5.t&&t5.bg==='#ffffff', t5);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
