/* ★§1750 カメラ「納まり写真」の回転ボタンの絵＝本人の絵 icons/btn_rotate.png（緑の丸に白い回転矢印）
   ①回転ボタンに btn_rotate.png が読めて出る ②戻る・進むの絵と同じ大きさ ③押すと写真が90度まわる（幅と高さが入れ替わる）
   使い方: node _check/rotico.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,opt] of [['PC',{viewport:{width:1440,height:900}}],['スマホたて',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
  const p=await b.newPage(opt); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=640; c.height=480; const g=c.getContext('2d'); g.fillStyle='#55607a'; g.fillRect(0,0,640,480); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{});
  await p.waitForFunction(()=>{ const i=document.querySelector('#osRot img'); return i&&i.complete; },null,{timeout:5000}).catch(()=>{});
  const e=await p.evaluate(()=>{ const i=document.querySelector('#osRot img'), u=document.querySelector('#osUndo img'); if(!i) return {img:false};
    const r=i.getBoundingClientRect(), q=u.getBoundingClientRect(); return {img:/btn_rotate\.png/.test(i.src), loaded:i.naturalWidth>0, w:Math.round(r.width), uw:Math.round(q.width)}; });
  ok(nm+' ①回転ボタンに本人の絵（btn_rotate.png）が出る', e.img&&e.loaded, e);
  ok(nm+' ②戻るの絵と同じ大きさ', e.img&&Math.abs(e.w-e.uw)<=1, e);
  const w0=await p.evaluate(()=>[nnOsState().W,nnOsState().H]); await p.click('#osRot'); await p.waitForTimeout(300);
  const w1=await p.evaluate(()=>[nnOsState().W,nnOsState().H]);
  ok(nm+' ③押すと90度まわる', w0[0]===w1[1]&&w0[1]===w1[0], [w0,w1]);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
  await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
