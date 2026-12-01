/* 下地処理の入力を使いやすく（§1624）。node _check/shitaji5.js [図面のファイル名]
   ①種類のボタンから面を拾うと「四角（2点）」で始まる：向かい合う角を2点タップ → 四角が1つ記録される（4つの角・2m×1m＝2.0㎡）
   ②2点目が1点目とまっすぐ横（同じ高さ）なら記録しない（細すぎる四角を作らない）
   ③1点目のあと、マウスを動かすと四角の予告が描かれる
   ④「自由な形」に切り替えると、今までどおり順にタップ → 確定（L字 6点）
   ⑤「自由に名前を付けて拾う：面で拾う」は自由な形のまま
   ⑥スマホ：記録の画面を開いた時点で「記録を保存」が画面の中に見えている（直す前は下に隠れていた） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
const setup=()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
  const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}]; const E=()=>({h:300,w:250,k:'para'});
  state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; state.repairs=[];
  saveState(); renderPolyList(); draw(); recalc(); nnFitView(); };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 { const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} });
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500); await p.evaluate(setup); await p.waitForTimeout(400);
  const scr=async(xm,ym)=>p.evaluate(([x,y])=>{ const c=document.getElementById('cv'), r=c.getBoundingClientRect(); const W=c.width/devicePixelRatio, H=c.height/devicePixelRatio;
    return {x:r.left+gx2px(x*2)*r.width/W, y:r.top+gy2px(y*2)*r.height/H}; },[xm,ym]);
  const tap=async(xm,ym)=>{ const q=await scr(xm,ym); await p.mouse.click(q.x,q.y); await p.waitForTimeout(150); };
  const pix=async(xm,ym)=>p.evaluate(([x,y])=>{ const c=document.getElementById('cv'), d=c.getContext('2d').getImageData(Math.round(gx2px(x*2)*devicePixelRatio),Math.round(gy2px(y*2)*devicePixelRatio),1,1).data; return [d[0],d[1],d[2]]; },[xm,ym]);
  /* ① */
  await p.evaluate(()=>nnRepairOpen()); await p.click('#nnRepairDialog [data-type="osae"]'); await p.waitForTimeout(300);
  const b0=await p.evaluate(()=>{ const x=document.querySelector('#nnRepairBar'); return {txt:x&&x.innerText, on:!!(x&&x.querySelector('[data-shape="rect"][aria-pressed="true"]'))}; });
  ok('①種類のボタンから面を拾うと「四角（2点）」で始まる', b0.on&&/四角/.test(b0.txt), b0);
  await tap(3,3);
  /* ③予告：(4,3.5) はまだ何もない所。マウスを (5,4) へ動かすと四角の中になり色が付く */
  const before=await pix(4,3.5); const q=await scr(5,4); await p.mouse.move(q.x,q.y); await p.waitForTimeout(200); const after=await pix(4,3.5);
  ok('③1点目のあと、マウスの位置まで四角の予告が描かれる', JSON.stringify(before)!==JSON.stringify(after), {before,after});
  /* ② 同じ高さの2点目は断る */
  await tap(6,3);
  const r2=await p.evaluate(()=>({n:state.repairs.length, bar:!document.getElementById('nnRepairBar').hidden}));
  ok('②2点目が1点目と同じ高さなら記録しない（拾い中のまま）', r2.n===0&&r2.bar, r2);
  await tap(5,4); await p.waitForTimeout(400);
  const r1=await p.evaluate(()=>{ const r=state.repairs[0]; return r&&{n:state.repairs.length, pts:r.pts.map(q=>Math.round(q.x/2*100)/100+','+Math.round(q.y/2*100)/100), q:nnRepairList()[0].q, dlg:!!document.querySelector('#nnRepairDialog #rpType')}; });
  /* 自分で計算：(3,3)-(5,4) は 2m×1m＝2.0㎡、角は (3,3)(5,3)(5,4)(3,4) */
  ok('①2点で四角が1つ：4つの角・2.0㎡・記録の画面が開く', r1&&r1.n===1&&r1.pts.join(' ')==='3,3 5,3 5,4 3,4'&&Math.abs(r1.q-2)<0.01&&r1.dlg, r1);
  /* ④自由な形へ切り替え（L字：自分で計算 4×2 ＋ 2×1 ＝ 10㎡） */
  await p.evaluate(()=>nnRepairOpen()); await p.click('#nnRepairDialog [data-type="chosei"]'); await p.waitForTimeout(300);
  await p.click('#nnRepairBar [data-shape="free"]'); await p.waitForTimeout(200);
  for(const v of [[6,5],[10,5],[10,8],[8,8],[8,7],[6,7]]) await tap(v[0],v[1]);
  const fin=await p.locator('#nnRepairBar [data-finish]').count(); if(fin) await p.click('#nnRepairBar [data-finish]'); await p.waitForTimeout(400);
  const r4=await p.evaluate(()=>{ const L=nnRepairList(); const r=state.repairs[1]; return r&&{n:state.repairs.length,k:r.pts.length,q:L[1].q}; });
  ok('④「自由な形」ではL字（6点）を拾える：10.0㎡', fin===1&&r4&&r4.n===2&&r4.k===6&&Math.abs(r4.q-10)<0.01, {fin,r4});
  /* ⑤ 自由に名前を付けて拾う：面 は自由な形 */
  await p.evaluate(()=>nnRepairOpen()); await p.click('#nnRepairDialog [data-new="area"]'); await p.waitForTimeout(300);
  const r5=await p.evaluate(()=>({free:!!document.querySelector('#nnRepairBar [data-shape="free"][aria-pressed="true"]'), fin:!!document.querySelector('#nnRepairBar [data-finish]')}));
  ok('⑤「面で拾う（自由に名前）」は自由な形のまま（確定ボタンあり）', r5.free&&r5.fin, r5);
  ok('JSエラーなし（PC）', !errs.length, errs.slice(0,3));
  await ctx.close(); }
 /* ⑥スマホ */
 { const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','sp')}catch(_){} });
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept());
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500); await p.evaluate(setup); await p.waitForTimeout(400);
  await p.evaluate(()=>{ state.repairs=nnRepairNormalize([{id:'s1',kind:'area',type:'osae',pts:[{x:6,y:6},{x:10,y:6},{x:10,y:8},{x:6,y:8}],name:'押えコンクリート 撤去',price:6500,t:80,photos:[]}]); saveState(); nnRepairOpen(); });
  await p.click('#nnRepairDialog [data-id="s1"]'); await p.waitForTimeout(400);
  const v=await p.evaluate(()=>{ const s=document.querySelector('#nnRepairDialog [data-save]'), sec=document.querySelector('#nnRepairDialog section'); if(!s) return null; const a=s.getBoundingClientRect(), c=sec.getBoundingClientRect();
    const hit=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2); return {top:Math.round(a.top),bottom:Math.round(a.bottom),secB:Math.round(c.bottom),vh:document.documentElement.clientHeight, hit:hit===s||s.contains(hit)}; });
  ok('⑥スマホ：開いた時点で「記録を保存」が画面の中に見えていて押せる', v&&v.bottom<=v.secB&&v.bottom<=v.vh&&v.top>0&&v.hit, v);
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
