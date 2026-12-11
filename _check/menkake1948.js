/* ★§1948 寸法写真作成：面積で「掛ける線」を選べる（本人「(1800+500)×200 ではなく 1800×(500+200) にしたい」）
   ①3本（1800・500・200）を選ぶ＝今までどおり (1800＋500)×200＝0.46㎡・「掛ける線」の段に3つ、200 が選ばれている
   ②「1800」を押す＝1800 が掛ける側になり (500＋200)×1800＝1.26㎡ ③そのまま「天端」＝名札 1.26㎡・合計も 1.26
   ④名札を開いて「200」に戻す＝0.46㎡／「戻る」で 1.26㎡ に戻る ⑤2本のときは段が出ない（今までどおり）
   ⑥選び直すと決めた線は忘れる（短い線に戻る） ⑦スマホ（指）：段のボタンを指で押せる・帯が写真の枠からはみ出さない
   検算はこの検査の中で自分で掛け算した値。使い方: node _check/menkake1948.js [camera.html の代わり]　SHOT=前置き で画面写し */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const setup=async(o)=>{ const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400); return p; };
 const A1=((1800+500)*200/1e6).toFixed(2), A2=((500+200)*1800/1e6).toFixed(2);   /* 0.46 と 1.26 */
 const mk=(p)=>{ const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const bar=()=>p.evaluate(()=>{ const sh=document.getElementById('osMenSh'), X=document.getElementById('osMenX'), xs=X?[].map.call(X.querySelectorAll('[data-mx]'),x=>({t:x.textContent,on:x.classList.contains('on'),h:Math.round(x.getBoundingClientRect().height)})):[];
     const r=sh.getBoundingClientRect(), w=document.getElementById('osCv').getBoundingClientRect(); return {t:document.getElementById('osMenF').textContent, x:(X&&X.offsetParent)?xs:null, inW:r.left>=w.left-1&&r.right<=w.right+1&&r.bottom<=w.bottom+1&&r.top>=w.top-1}; });
   const D=()=>p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims))); return {scr,bar,D}; };
 try{
  let p=await setup({viewport:{width:1440,height:830}}); let {scr,bar,D}=mk(p);
  if(!(await p.$('#osMenX'))){ ok('「掛ける線」の段がある',false); throw new Error('no row'); }
  const drag=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(250); };
  const line=async(a,bb,v)=>{ await drag(await scr(a[0],a[1]),await scr(bb[0],bb[1])); await p.fill('#osDimV',String(v)); await p.press('#osDimV','Enter'); await p.waitForTimeout(500); };
  const tap=async(x,y)=>{ const q=await scr(x,y); await p.mouse.click(q.x,q.y); await p.waitForTimeout(200); };
  const px=async(t)=>{ await p.locator('#osMenX [data-mx]',{hasText:new RegExp('^'+t+'$')}).click(); await p.waitForTimeout(150); };
  await line([200,300],[1100,300],1800); await line([1100,300],[1400,500],500); await line([1400,150],[1400,450],200);
  await p.click('#osMen'); await tap(600,300); await tap(1250,400);
  let B=await bar(); ok('⑤2本のときは「掛ける線」の段が出ない', B.x===null&&B.t.includes('1800')&&B.t.includes('500'), B);
  await tap(1400,250); B=await bar();
  ok('①3本＝今までどおり (1800＋500)×200＝'+A1+'㎡・段に3つ・200 が選ばれている', B.t.includes(A1)&&B.t.includes('短い線')&&B.x&&B.x.length===3&&B.x.map(x=>x.t).join()==='1800,500,200'&&B.x.filter(x=>x.on).map(x=>x.t).join()==='200', B);
  await px('1800'); B=await bar();
  ok('②「1800」を押す＝(500＋200)×1800＝'+A2+'㎡・1800 が選ばれる', B.t.includes(A2)&&/\(500＋200\) × 1800/.test(B.t)&&!B.t.includes('短い線')&&B.x.filter(x=>x.on).map(x=>x.t).join()==='1800', B);
  if(SHOT) await p.screenshot({path:SHOT+'_pc.png'});
  await tap(1400,250); await tap(1400,250); B=await bar();
  ok('⑥線を選び直すと、決めた線は忘れて短い線に戻る', B.t.includes(A1)&&B.x.filter(x=>x.on).map(x=>x.t).join()==='200', B);
  await px('1800'); await p.click('#osMenSh [data-mk="天端"]'); await p.waitForTimeout(250);
  let d=await D(), T=d.filter(l=>l.k==='m'); const tot=await p.evaluate(()=>(document.getElementById('osYkT')||{}).textContent||''); B=await bar();
  ok('③「天端」＝名札ができて 1.26㎡・合計にも 1.26', T.length===1&&T[0].s==='天端'&&T[0].mx===0&&B.t.includes(A2)&&tot.includes(A2), {mx:T[0]&&T[0].mx,t:B.t,tot:tot.slice(0,60)});
  await px('200'); B=await bar(); d=await D(); const m1=d.filter(l=>l.k==='m')[0].mx;
  await p.click('#osUndo').catch(()=>{}); await p.waitForTimeout(250); d=await D(); const m2=(d.filter(l=>l.k==='m')[0]||{}).mx;
  ok('④名札を開いて「200」に変える＝'+A1+'㎡／「戻る」で 1800 に戻る', B.t.includes(A1)&&m1===2&&m2===0, {t:B.t,m1,m2});
  await p.close();
  /* スマホ（指） */
  for(const v of [{n:'スマホ縦',w:390,h:844},{n:'スマホ横',w:844,h:390}]){
    const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:true,hasTouch:true,deviceScaleFactor:SHOT?2:1}); p=await c.newPage(); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
    const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
    await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
    ({scr,bar,D}=mk(p));
    await p.evaluate(()=>{ const S=nnOsState(); S.dims.push({a:{x:200,y:300},b:{x:1100,y:300},v:'1800'},{a:{x:1100,y:300},b:{x:1400,y:500},v:'500'},{a:{x:1400,y:150},b:{x:1400,y:450},v:'200'}); });
    await p.locator('#osMen').tap(); await p.waitForTimeout(200);
    for(const q of [[600,300],[1250,400],[1400,250]]){ const s=await scr(q[0],q[1]); await p.touchscreen.tap(s.x,s.y); await p.waitForTimeout(250); }
    let B2=await bar(); const pre=B2.x&&B2.x.length===3&&B2.t.includes(A1);
    if(pre){ await p.locator('#osMenX [data-mx]',{hasText:/^1800$/}).tap(); await p.waitForTimeout(200); B2=await bar(); }
    ok('⑦'+v.n+'：指で「1800」を押せて '+A2+'㎡ になる・ボタンの高さ26px以上・帯が写真の枠からはみ出さない', pre&&B2.t.includes(A2)&&B2.x.every(x=>x.h>=26)&&B2.inW, B2);
    if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'.png'});
    await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,200)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
