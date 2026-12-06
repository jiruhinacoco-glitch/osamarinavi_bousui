/* ★§1789 寸法写真作成：文字の入力欄が大きい画面で右下へずれる（表示倍率＝罠1）／文字の窓の「写真の上の枠に直接入力」を消して確定を「大きさ」の段へ
   使い方: node _check/sunpo_pz.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||''; let NG=0;
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [nm,vp] of [['PC大',{viewport:{width:2000,height:985}}],['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
  const p=await b.newPage(vp); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#8a9aa8'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.9)); });
  await p.waitForFunction(()=>nnOsState().img); await p.waitForTimeout(500);
  await p.evaluate(()=>document.getElementById('osTxt').click()).catch(()=>{});
  const r=await p.evaluate(()=>{const r=document.getElementById('osCv').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height};});
  const tx=r.x+r.w*0.4, ty=r.y+r.h*0.45;   /* §1815 はじめは写真全体が見える大きさ（スマホ縦は上下に黒い帯）→ 写真の中を押す */
  if(vp.hasTouch) await p.touchscreen.tap(tx,ty); else await p.mouse.click(tx,ty);
  await p.waitForTimeout(600); await p.keyboard.type('ああああああ'); await p.waitForTimeout(400);
  const o=await p.evaluate(()=>{ const v=document.getElementById('osTxtV').getBoundingClientRect(), s=document.getElementById('osTxtSh'), sr=s.getBoundingClientRect(), k=document.getElementById('osTxtOk').getBoundingClientRect(), d=document.getElementById('osTxtDel').getBoundingClientRect(); return {on:s.classList.contains('on'),cx:Math.round(v.left+v.width/2),cy:Math.round(v.top+v.height/2),sh:[Math.round(sr.width),Math.round(sr.height)],ok:[Math.round(k.width),Math.round(k.height)],okBg:getComputedStyle(document.getElementById('osTxtOk')).backgroundImage.slice(0,30),delUnderOk:d.right>k.left&&d.left<k.right,txt:s.innerText.includes('直接入力'),okRow:Math.abs((k.top+k.bottom)/2-(function(){var q=s.querySelector('[data-tz]').getBoundingClientRect();return (q.top+q.bottom)/2;})())<8&&k.left>s.querySelector('[data-tzs="1"]').getBoundingClientRect().right,z:window.nnPZ}; });
  const dx=Math.round(o.cx-tx), dy=Math.round(o.cy-ty);
  const c1=o.on&&Math.abs(dx)<=3&&Math.abs(dy)<=3, c2=!o.txt&&o.ok[1]>=26&&!o.delUnderOk&&o.okRow; if(!c1)NG++; if(!c2)NG++;
  console.log((c1?'○ ':'★NG ')+nm+' ①入力欄のまんなか＝押した所（表示倍率がかかっても）',JSON.stringify({dx,dy,z:o.z}));
  console.log((c2?'○ ':'★NG ')+nm+' ②「写真の上の枠に直接入力」の項目が無い・確定は「大きさ」の段の右はし',JSON.stringify(o));
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')}); await p.close(); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0); })();
