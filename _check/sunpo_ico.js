/* ★§1766 寸法写真作成：本人の絵 撮り直す＝icons/btn_retake.png・声で入力／🎤＝icons/btn_mic.png
   ①「撮り直す」に btn_retake.png（読めている） ②「声で入力」に btn_mic.png（ON/OFF を押しても残る） ③寸法の窓の🎤ボタンに btn_mic.png
   ④上の3つのボタン（メニューへ・撮り直す・写真を選ぶ）の高さがそろい、文字が1行（PC・スマホ縦・横）
   使い方: node _check/sunpo_ico.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const s=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),s); await p.waitForTimeout(900);
   const img=(sel,f)=>p.evaluate(([sel,f])=>{ const i=document.querySelector(sel+' img'); return !!(i&&i.complete&&i.naturalWidth>0&&i.src.indexOf(f)>=0&&i.getBoundingClientRect().height>10); },[sel,f]);
   const r1=await img('#osPn [data-a="retake"]','btn_retake.png');
   const r5=await img('#osPn [data-a="pick"]','btn_pick.png');
   if(nm==='PC'){ ok(nm+' ①「撮り直す」に本人の絵', r1); ok(nm+' ⑤「写真を選ぶ」に本人の絵（§1767）', r5);
     await p.click('#osMicAuto'); await p.waitForTimeout(200); const r2=await img('#osMicAuto','btn_mic.png'); const w2=await p.evaluate(()=>{ const i=document.querySelector('#osMicAuto img'); return i.naturalWidth/i.naturalHeight; }); await p.click('#osMicAuto'); await p.waitForTimeout(200); const r2b=await img('#osMicAuto','btn_mic.png');
     ok(nm+' ②「声で入力」に本人の絵（ON/OFF後も・§1767 新しい横長の絵）', r2&&r2b&&w2>1.6, {r2,r2b,w2});
     await p.evaluate(()=>{ document.getElementById('osDimSh').classList.add('on'); }); await p.waitForTimeout(200);
     ok(nm+' ③寸法の窓のマイクボタンに本人の絵', await img('#osMic','btn_mic.png'));
     if(SHOT) await p.screenshot({path:SHOT.replace('.png','_pc.png')});
     await p.evaluate(()=>{ document.getElementById('osDimSh').classList.remove('on'); }); }
   const bar=await p.evaluate(()=>[...document.querySelectorAll('#osPn .bar button')].filter(x=>x.offsetParent).map(x=>{ const r=x.getBoundingClientRect(), lh=parseFloat(getComputedStyle(x).fontSize); const rs=[]; const tw=document.createTreeWalker(x,NodeFilter.SHOW_TEXT); let n; while((n=tw.nextNode())){ if(!n.textContent.trim()) continue; const rg=document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(q=>rs.push(Math.round(q.top/4))); } return {t:x.textContent.trim(),h:Math.round(r.height),lines:new Set(rs).size}; }));
   const hs=bar.map(x=>x.h); ok(nm+' ④上のボタンの高さがそろい「撮り直す」は1行（'+(nm==='スマホ横'?'縦に並ぶ':'横に並ぶ')+'）', bar.length===3&&Math.max(...hs)-Math.min(...hs)<=2&&bar.filter(x=>x.t.indexOf('撮り直す')>=0||(nm!=='PC'&&x.t.indexOf('写真を選ぶ')>=0)).every(x=>x.lines===1)&&r1&&r5, {bar,r1});
   if(SHOT&&nm!=='PC') await p.screenshot({path:SHOT.replace('.png','_'+(nm==='スマホ縦'?'v':'h')+'.png')});
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
