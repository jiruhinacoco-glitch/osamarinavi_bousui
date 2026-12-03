/* 人の目線の操作板（§1662・本人「視界が遮られる。十字キー不要。デカすぎ」）。node _check/lookbar1.js [図面のファイル名]
   PC・スマホ（iPhone 13）で人の目線に入って：①十字キーが無い ②ボタン（元の見え方に戻る など3つ）は横1列・高さ 28px 以下・板全体の面積が3D画面の 3% 以下
   ③「元の見え方に戻る」を押すとふだんの3Dに戻る */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [nm,opt] of [['PC',{viewport:{width:1440,height:900}}],['スマホ',devices['iPhone 13 landscape']]]){
  const ctx=await b.newContext({...opt,serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
    const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
    state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; state.parts=[]; state.repairs=[]; saveState(); renderPolyList(); draw(); setTab('d3'); });
  await p.waitForTimeout(1800); await p.evaluate(()=>{ d3ViewIso(); }); await p.waitForTimeout(800);
  await p.locator('.rcl').first().dispatchEvent('pointerdown').catch(()=>{}); await p.waitForTimeout(300);
  await p.evaluate(()=>{ nnLookStart(); }); await p.waitForTimeout(500);
  const c=await p.evaluate(()=>{ const el=T.renderer.domElement, r=el.getBoundingClientRect(), v=new THREE.Vector3(7,9,6).project(T.camera); return {x:r.left+(v.x+1)/2*r.width, y:r.top+(1-v.y)/2*r.height}; });
  await p.mouse.click(c.x,c.y); await p.waitForFunction(()=>nnLookState().mode===2,null,{timeout:5000}).catch(()=>{}); await p.waitForTimeout(500);
  const m=await p.evaluate(()=>{ const bar=document.getElementById('nnLookBar'), w=T.renderer.domElement.getBoundingClientRect(); if(!bar) return null; const r=bar.getBoundingClientRect();
    const bs=[...bar.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect());
    return {mode:nnLookState().mode, n:bs.length, pad:[...bar.querySelectorAll('[data-k="f"],[data-k="tl"]')].filter(x=>x.offsetParent).length, maxH:Math.max(...bs.map(q=>Math.round(q.height))), tops:[...new Set(bs.map(q=>Math.round(q.top)))].length, area:Math.round(r.width*r.height/(w.width*w.height)*1000)/10}; });
  ok(nm+'：①十字キーが無い', m&&m.mode===2&&m.pad===0, m);
  ok(nm+'：②ボタン3つが横1列・高さ28px以下・板の面積が3D画面の3%以下', m&&m.n===3&&m.tops===1&&m.maxH<=28&&m.area<=3, m);
  if(m&&m.n) await p.click('#nnLookBar [data-k="x"]'); await p.waitForTimeout(400);
  ok(nm+'：③「元の見え方に戻る」でふだんの3Dに戻る', !!(m&&m.n)&&await p.evaluate(()=>nnLookState().mode===0));
  ok(nm+'：ページのエラーなし', errs.length===0, errs.slice(0,2));
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'すべて○'); process.exit(ng?1:0); })();
