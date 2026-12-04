/* ★§1747 カメラの入口「寸法写真作成」（本人「このカメラ機能に寸法写真作成を作って。スマホ版にも」）
   ①入口に4枚目の看板「寸法写真作成」があり、看板どうし重ならない ②押すと PC は「寸法の写真」（カメラ／写真から選ぶ）・スマホはすぐ写真を選ぶ（§1756）
   ③写真を入れると寸法だけの画面（すぐ寸法・描画・材料の一覧は出ない） ④なぞると線→数字 ⑤「納まり資料作成」は今までどおり材料の一覧が出る
   使い方: node _check/sunpo1.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,opt] of [['PC',{viewport:{width:1440,height:900}}],['スマホたて',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホよこ',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
  const p=await b.newPage(opt); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  const e1=await p.evaluate(()=>{ const cs=[...document.querySelectorAll('#nnEntry .nnEnCard')]; const rs=cs.map(c=>{ const r=c.getBoundingClientRect(); return {t:(c.querySelector('.nnEnT')||{}).textContent, top:r.top, bot:r.bottom, l:r.left, r:r.right}; });
    let over=0; for(let i=0;i<rs.length;i++) for(let j=i+1;j<rs.length;j++){ const a=rs[i],c=rs[j]; if(a.l<c.r-1&&c.l<a.r-1&&a.top<c.bot-1&&c.top<a.bot-1) over++; }
    const img=document.querySelector('#nnEntry .c-orange .ic img'); return {ts:rs.map(x=>x.t), over, img:!!img&&img.complete&&img.naturalWidth>0}; });
  ok(nm+' ①入口に「寸法写真作成」の看板（4枚・重ならない・絵が出る）', e1.ts.length===4&&e1.ts.includes('寸法写真作成')&&e1.over===0&&e1.img, e1);
  if(!e1.ts.includes('寸法写真作成')){ await p.close(); continue; }
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_入口_'+nm+'.png')});
  await p.evaluate(()=>{ window.__cam=0; window.__pick=0; const o=HTMLInputElement.prototype.click; HTMLInputElement.prototype.click=function(){ if(this.id==='osCam') window.__cam++; else if(this.id==='osPick') window.__pick++; else return o.call(this); }; });
  await p.evaluate(()=>[...document.querySelectorAll('#nnEntry .nnEnCard')].find(c=>/寸法写真作成/.test(c.textContent)).click());
  const e2=await p.evaluate(()=>{ const w=document.getElementById('osChoose'); return {vis:!!w&&getComputedStyle(w).display!=='none', t:w&&w.querySelector('.oct').textContent, pick:window.__pick}; });
  if(nm==='PC'){
    ok(nm+' ②押すと「寸法の写真」の選ぶ画面', e2.vis&&e2.t==='寸法の写真', e2);
    await p.evaluate(()=>[...document.querySelectorAll('#osChoose button')].find(x=>/カメラで撮る/.test(x.textContent)).click());
    ok(nm+' ②「カメラで撮る」でカメラが起動', await p.evaluate(()=>window.__cam===1));
  }else{
    /* ★§1756 スマホ：選ぶ画面を出さず、すぐ写真を選ぶ（capture なし＝iPhone の一覧に写真ライブラリ・写真を撮るの両方） */
    ok(nm+' ②押すとすぐ写真を選ぶ（選ぶ画面は出ない）', !e2.vis&&e2.pick===1, e2);
    ok(nm+' ②写真を選ぶ入力は capture なし', await p.evaluate(()=>!document.getElementById('osPick').hasAttribute('capture')));
  }
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=640; c.height=480; const g=c.getContext('2d'); g.fillStyle='#8d8f8c'; g.fillRect(0,0,640,480); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img&&document.getElementById('osv').classList.contains('on'),null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(300);
  const e3=await p.evaluate(()=>{ const v=s=>{ const e=document.querySelector(s); return !!e&&!!e.offsetParent&&getComputedStyle(e).display!=='none'; };
    return {dimOn:nnOsState().dimOn, pen:v('#osPen'), mats:v('#osPn .mg'), dimoff:!!document.querySelector('#osNow [data-n=dimoff]'), undo:v('#osUndo'), send:v('#osPn [data-a=send]')}; });
  ok(nm+' ③寸法だけの画面（すぐ寸法・描画と材料の一覧は無し・「寸法を終わる」も無し・戻る・送信はある）', e3.dimOn&&!e3.pen&&!e3.mats&&!e3.dimoff&&e3.undo&&e3.send, e3);
  const scr=async(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }   /* ★§1764 写真は枠いっぱい（はみ出す）で開くので、写真全体が見える大きさにしてから測る */
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  const a=await scr(150,240), c=await scr(500,240); await p.mouse.move(a.x,a.y); await p.mouse.down(); await p.mouse.move(c.x,c.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(150);
  await p.fill('#osDimV','2400'); await p.press('#osDimV','Enter'); await p.waitForTimeout(100);
  const e4=await p.evaluate(()=>nnOsState().dims.map(l=>[Math.round(l.a.x),Math.round(l.b.x),l.v]));
  ok(nm+' ④なぞると線 → 2400 を入れて確定', e4.length===1&&Math.abs(e4[0][0]-150)<=3&&Math.abs(e4[0][1]-500)<=3&&e4[0][2]===2400, e4);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_画面_'+nm+'.png')});
  /* ⑤ 納まり資料作成は今までどおり */
  await p.evaluate(()=>{ nnOsClose(); nnEntryPick(); document.getElementById('osChoose').style.display='none'; });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForTimeout(500);
  const e5=await p.evaluate(()=>({cls:document.getElementById('osv').classList.contains('dimonly'), dimOn:nnOsState().dimOn, tiles:document.querySelectorAll('#osPn .mt').length, pen:!!document.getElementById('osPen').offsetParent, dims:nnOsState().dims.length, t:document.getElementById('osChoose').querySelector('.oct').textContent}));
  ok(nm+' ⑤「納まり資料作成」は今までどおり（材料の一覧・描画あり・寸法は切れている・前の寸法は残らない）', !e5.cls&&!e5.dimOn&&e5.tiles>0&&e5.pen&&e5.dims===0&&e5.t==='納まりの写真', e5);
  ok(nm+' エラーなし', errs.length===0, errs);
  await p.close(); }
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+'件':'全部○');
})();
