/* §1926 記録帳の入口（現場ダッシュボード・現場記録一覧）：右の▶が無い／説明の帯が黒・1行／選んだ看板だけ説明が流れる／押し方
   使い方：node _check/kmenu1926.js [ファイル名]   （http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let ng=0;
const ok=(c,t,x)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+t+(c?'':'  '+JSON.stringify(x))); };
const st=p=>p.evaluate(()=>({menu:document.body.classList.contains('nn-kmenu'), c:[].map.call(document.querySelectorAll('#nnKMenu .nnKm'),c=>{ const sm=c.querySelector('small'), t=sm.querySelector('.nnTlp')||sm, cs=getComputedStyle(t), q=sm.getBoundingClientRect(), k=c.getBoundingClientRect();
  return {sel:c.classList.contains('sel'), an:cs.animationName, x:t.getBoundingClientRect().left, bg:getComputedStyle(sm).backgroundColor, h:q.height, in:q.left>=k.left-1&&q.right<=k.right+1&&q.bottom<=k.bottom+1, aft:getComputedStyle(c,'::after').display, tx:sm.textContent, lines:Math.round(q.height/parseFloat(getComputedStyle(sm).lineHeight))}; })}));
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  /* パソコン */
  let p=await b.newPage({viewport:{width:1366,height:768}}); await p.goto('http://localhost:8899/'+F+'?view=menu&x='+Date.now()); await p.waitForFunction(()=>document.body.classList.contains('nn-kmenu'),null,{timeout:20000}); await p.waitForTimeout(600);
  let s=await st(p);
  ok(s.c.length===2,'PC：看板が2枚',s.c.length);
  ok(s.c.every(x=>x.aft==='none'),'PC：右の▶が出ていない',s.c.map(x=>x.aft));
  ok(s.c.every(x=>x.bg==='rgb(17, 17, 17)'),'PC：説明の帯の地が黒',s.c.map(x=>x.bg));
  ok(s.c.every(x=>x.lines===1&&x.in),'PC：説明の帯は1行で枠の中',s.c.map(x=>[x.lines,x.in]));
  ok(s.c.every(x=>x.an!=='nnTlp'),'PC：はじめは、どの説明も流れていない',s.c.map(x=>x.an));
  ok(/最適です/.test(s.c[0].tx)&&/最適です/.test(s.c[1].tx)&&s.c[0].tx!==s.c[1].tx,'説明の文が新しい文（2枚とも）',s.c.map(x=>x.tx.slice(0,12)));
  /* §1927 題名は「現場記録帳」／用途ボタン：絵・題名・帯にかからない／押すと窓が開いて、看板は進まない */
  const yo=()=>p.evaluate(()=>[].map.call(document.querySelectorAll('#nnKMenu .nnKm'),c=>{ const R=e=>e.getBoundingClientRect(), y=c.querySelector('.nnYoto'); if(!y) return null; const a=R(y), im=R(c.querySelector('.kmIc img')), tt=R(c.querySelector('.kmT')), sm=R(c.querySelector('small')), k=R(c);
    return {tx:c.querySelector('.kmT').textContent, img:a.left>=im.right-0.5, ttl:a.top>=tt.bottom-0.5, band:a.bottom<=sm.top+0.5, in:a.right<=k.right&&a.left>=k.left, h:a.height}; }));
  let y=await yo(); ok(y.every(Boolean)&&y[1].tx==='現場記録帳'&&y[0].tx==='現場ダッシュボード','§1927 2枚目の題名が「現場記録帳」・2枚とも用途ボタンがある',y);
  ok(y.every(x=>x&&x.img&&x.ttl&&x.band&&x.in),'PC：用途ボタンが絵・題名・説明の帯にかからない',y);
  await p.click('#nnKMenu .nnKm.c-blue .nnYoto'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return !!w&&!w.hidden&&/現場ダッシュボードの用途/.test(w.textContent)&&document.body.classList.contains('nn-kmenu'); }),'PC：用途を押すと窓が開く・看板は進まない');
  await p.click('#nnYotoW .hd button'); await p.waitForTimeout(200);
  await p.hover('#nnKMenu .nnKm.c-green'); await p.waitForTimeout(300); s=await st(p); const x0=s.c[1].x;
  ok(s.menu&&s.c[1].an==='nnTlp'&&s.c[0].an!=='nnTlp','PC：マウスを置いた看板だけ流れる',s.c.map(x=>x.an));
  await p.waitForTimeout(700); s=await st(p); ok(s.c[1].x<x0-10,'PC：0.7秒で文字が実際に動いている',[x0,s.c[1].x]);
  await p.hover('#nnKMenu .nnKm.c-blue'); await p.waitForTimeout(300); s=await st(p); ok(s.c[0].an==='nnTlp'&&s.c[1].an!=='nnTlp','PC：となりへ移ると、流れる看板も移る',s.c.map(x=>x.an));
  if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+'_pc.png',clip:{x:0,y:0,width:1366,height:330}});
  await p.click('#nnKMenu .nnKm.c-blue'); await p.waitForTimeout(500); s=await st(p); ok(!s.menu,'PC：押せば1回で進む',s.menu);
  await p.close();
  /* スマホ縦 */
  const cx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}); p=await cx.newPage();
  await p.goto('http://localhost:8899/'+F+'?view=menu&x='+Date.now()); await p.waitForFunction(()=>document.body.classList.contains('nn-kmenu'),null,{timeout:20000}); await p.waitForTimeout(600);
  s=await st(p);
  ok(s.c.every(x=>x.aft==='none'&&x.bg==='rgb(17, 17, 17)'&&x.lines===1&&x.in&&x.an!=='nnTlp'),'スマホ：▶なし・黒い帯・1行・はじめは流れない',s.c);
  if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+'_sp0.png',clip:{x:0,y:0,width:393,height:420}});
  y=await yo(); ok(y.every(x=>x&&x.img&&x.ttl&&x.band&&x.in&&x.h>=14),'スマホ：用途ボタンが絵・題名・説明の帯にかからない（高さ14px以上）',y);
  { const q=await p.evaluate(()=>{ const r=document.querySelector('#nnKMenu .nnKm.c-green .nnYoto').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; }); await p.touchscreen.tap(q.x,q.y); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return !!w&&!w.hidden&&/現場記録帳の用途/.test(w.textContent)&&document.body.classList.contains('nn-kmenu')&&!document.querySelector('#nnKMenu .nnKm.sel'); }),'スマホ：用途を押すと窓が開く・看板は選ばれも進みもしない');
    if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+'_yoto.png',clip:{x:0,y:0,width:393,height:520}});
    await p.evaluate(()=>document.querySelector('#nnYotoW .hd button').click()); await p.waitForTimeout(200); }
  const tap=async i=>{ const q=await p.evaluate(i=>{ const r=document.querySelectorAll('#nnKMenu .nnKm')[i].getBoundingClientRect(); return {x:(r.left+r.right)/2+60,y:r.top+r.height*0.35}; },i); await p.touchscreen.tap(q.x,q.y); await p.waitForTimeout(400); };
  await tap(1); s=await st(p); ok(s.menu&&s.c[1].sel&&s.c[1].an==='nnTlp'&&s.c[0].an!=='nnTlp','スマホ：1回押す＝その看板だけ流れる・まだ進まない',{menu:s.menu,an:s.c.map(x=>x.an)});
  await tap(0); s=await st(p); ok(s.menu&&s.c[0].an==='nnTlp'&&s.c[1].an!=='nnTlp','スマホ：別の看板を押す＝流れる看板が移る・まだ進まない',{menu:s.menu,an:s.c.map(x=>x.an)});
  await p.waitForTimeout(1500); if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+'_sp1.png',clip:{x:0,y:0,width:393,height:420}});
  await tap(0); s=await st(p); ok(!s.menu,'スマホ：選んだ看板をもう一度押す＝進む',s.menu);
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'スマホ：画面が横にめくれない');
 }catch(e){ ng++; console.log('★NG 途中で止まった '+String(e.message).slice(0,200)); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
