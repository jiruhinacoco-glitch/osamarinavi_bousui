/* ★§1755 寸法写真作成（スマホ）：向きを変えても写真が伸びない・横向きは写真を大きく
   ①写真の枠の大きさが「画面の大きさの変化の合図なし」で変わっても、絵の板（canvas）の縦横比が枠と同じ（＝伸びない）
   ②縦→横→縦と変えたあとも伸びない ③スマホ横：右の欄は 180px 以下・写真の欄は画面の幅の75%以上 ④スマホ横：右の欄のボタンの文字が折れない・欄からはみ出さない
   使い方: node _check/sunpo_rot.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const ctx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#55607a'; g.fillRect(0,0,480,640); g.fillStyle='#eee'; g.beginPath(); g.arc(240,320,100,0,7); g.fill(); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const asp=()=>p.evaluate(()=>{ const c=document.getElementById('osCv'), r=c.getBoundingClientRect(); return {cv:+(c.width/c.height).toFixed(3), box:+(r.width/r.height).toFixed(3)}; });
  /* ① 合図なしで枠だけ変える（iPhone の向き変えで resize が先に来た状態をまねる） */
  await p.evaluate(()=>{ document.querySelector('#osv .pn').style.flex='0 0 50%'; }); await p.waitForTimeout(300);
  const a1=await asp(); ok('①枠だけ大きさが変わっても写真が伸びない（板と枠の縦横比が同じ）', Math.abs(a1.cv-a1.box)<0.02, a1);
  await p.evaluate(()=>{ document.querySelector('#osv .pn').style.flex=''; }); await p.waitForTimeout(300);
  await p.setViewportSize({width:852,height:393}); await p.waitForTimeout(600); const a2=await asp();
  await p.setViewportSize({width:393,height:852}); await p.waitForTimeout(600); const a3=await asp();
  ok('②縦→横→縦と変えても伸びない', Math.abs(a2.cv-a2.box)<0.02&&Math.abs(a3.cv-a3.box)<0.02, {a2,a3});
  await p.setViewportSize({width:852,height:393}); await p.waitForTimeout(600);
  const e3=await p.evaluate(()=>{ const pn=document.getElementById('osPn').getBoundingClientRect(), ph=document.getElementById('osPh').getBoundingClientRect(), W=document.documentElement.clientWidth;
    const bs=[...document.querySelectorAll('#osPn button')].filter(x=>x.offsetParent&&!x.hasAttribute('data-col'));
    const wrap=bs.filter(x=>{ const lh=parseFloat(getComputedStyle(x).lineHeight)||parseFloat(getComputedStyle(x).fontSize)*1.3; return x.getBoundingClientRect().height>lh*2+14; }).map(x=>x.textContent.trim());
    const out=[...document.querySelectorAll('#osPn button')].filter(x=>x.offsetParent).filter(x=>{ const r=x.getBoundingClientRect(); return r.right>pn.right+0.5||r.left<pn.left-0.5||r.bottom>pn.bottom+0.5; }).length;
    const ov=[...document.querySelectorAll('#osPn button')].filter(x=>x.offsetParent&&x.scrollWidth>x.clientWidth+1).map(x=>x.textContent.trim());
    return {pnW:Math.round(pn.width), phW:Math.round(ph.width), W, ratio:+(ph.width/W).toFixed(2), wrap, out, ov}; });
  ok('③スマホ横：右の欄 180px 以下・写真の欄が幅の75%以上', e3.pnW<=180&&e3.ratio>=0.75, e3);
  ok('④スマホ横：右の欄のボタンの文字が折れない・はみ出さない', e3.wrap.length===0&&e3.out===0&&e3.ov.length===0, e3);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_横.png')});
  await p.setViewportSize({width:393,height:852}); await p.waitForTimeout(600);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_縦.png')});
  await ctx.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
