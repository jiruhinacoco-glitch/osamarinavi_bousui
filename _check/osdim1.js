/* ★§1746 納まり写真の「寸法」（本人の「寸法カメラ 試作」を移植）を端から端まで通す
   ①道具の列に「寸法」がある ②なぞると赤い線・離すと数字の窓 → 1200 を入れて確定＝線の両はしが なぞった所（写真の画素で3px以内）
   ③数字を押すと書き直せる ④線の端をつまんで動かせる ⑤戻る で動かす前に戻る ⑥回転で線も回る ⑦書き出しの絵に赤い線が入る
   使い方: node _check/osdim1.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,opt] of [['スマホよこ',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホたて',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['PC',{viewport:{width:1440,height:900}}]]){
  const p=await b.newPage(opt); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1200);
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=640; c.height=480; const g=c.getContext('2d'); g.fillStyle='#8d8f8c'; g.fillRect(0,0,640,480); g.fillStyle='#b8b9b4'; g.fillRect(160,200,320,120); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src);
  await p.waitForFunction(()=>document.getElementById('osv').classList.contains('on')&&nnOsState().img,null,{timeout:8000}).catch(()=>{});
  await p.waitForTimeout(300);
  const has=await p.evaluate(()=>{ const d=document.getElementById('osDim'); if(!d) return null; const r=d.getBoundingClientRect(); return {vis:!!d.offsetParent, b:r.bottom, h:document.documentElement.clientHeight, t:r.top}; });
  ok(nm+' ①道具の列に「寸法」ボタンがあり、画面の中に収まっている', !!has&&has.vis&&has.b<=has.h&&has.t>=0, has);
  if(!has){ await p.close(); continue; }
  await p.click('#osDim');
  const scr=async(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  const drag=async(x1,y1,x2,y2)=>{ const a=await scr(x1,y1), c=await scr(x2,y2); await p.mouse.move(a.x,a.y); await p.mouse.down(); for(let i=1;i<=8;i++) await p.mouse.move(a.x+(c.x-a.x)*i/8, a.y+(c.y-a.y)*i/8); await p.mouse.up(); await p.waitForTimeout(150); };
  await drag(160,200,480,200);
  const s2=await p.evaluate(()=>({sh:document.getElementById('osDimSh').classList.contains('on'), n:nnOsState().dims.length, d:nnOsState().dims.map(l=>[Math.round(l.a.x),Math.round(l.a.y),Math.round(l.b.x),Math.round(l.b.y)])}));
  ok(nm+' ②なぞると線ができ、数字の窓が開く', s2.sh&&s2.n===1, s2);
  ok(nm+' ②線の両はしは なぞった所（3px以内）', s2.n===1&&Math.abs(s2.d[0][0]-160)<=3&&Math.abs(s2.d[0][1]-200)<=3&&Math.abs(s2.d[0][2]-480)<=3&&Math.abs(s2.d[0][3]-200)<=3, s2.d);
  await p.fill('#osDimV','１２００'); await p.press('#osDimV','Enter'); await p.waitForTimeout(100);
  const v=await p.evaluate(()=>({v:nnOsState().dims[0]&&nnOsState().dims[0].v, sh:document.getElementById('osDimSh').classList.contains('on')}));
  ok(nm+' ②全角で「１２００」と入れて確定 → 1200・窓が閉じる', v.v===1200&&!v.sh, v);
  /* ③ 数字（線の中央の少し上）を押す → 窓・書き直し */
  const mid=await scr(320,200); await p.mouse.click(mid.x, mid.y-14); await p.waitForTimeout(150);
  const s3=await p.evaluate(()=>({sh:document.getElementById('osDimSh').classList.contains('on'), val:document.getElementById('osDimV').value, n:nnOsState().dims.length}));
  ok(nm+' ③数字を押すと窓が開き、いまの数字が入っている（線は増えない）', s3.sh&&s3.val==='1200'&&s3.n===1, s3);
  await p.fill('#osDimV','900'); await p.click('#osDimOk'); await p.waitForTimeout(100);
  ok(nm+' ③書き直せる（900）', await p.evaluate(()=>nnOsState().dims[0].v===900));
  /* ④ 端をつまんで動かす */
  await p.waitForTimeout(500); await drag(480,200,480,200); await p.waitForTimeout(250);   /* ★§1776 案1：端を動かせるのは窓が開いている線だけ。端をタップ＝その線の窓 */
  await drag(480,200,480,320); await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(150);
  const s4=await p.evaluate(()=>{ const l=nnOsState().dims[0]; return {n:nnOsState().dims.length, b:[Math.round(l.b.x),Math.round(l.b.y)], v:l.v}; });
  ok(nm+' ④線の端をつまんで動かせる（線は1本のまま・数字はそのまま）', s4.n===1&&Math.abs(s4.b[0]-480)<=3&&Math.abs(s4.b[1]-320)<=3&&s4.v===900, s4);
  /* ⑤ 戻る */
  await p.click('#osUndo'); await p.waitForTimeout(100);
  const s5=await p.evaluate(()=>{ const l=nnOsState().dims[0]; return l?[Math.round(l.b.x),Math.round(l.b.y),l.v]:null; });
  ok(nm+' ⑤「戻る」で動かす前の所に戻る', !!s5&&Math.abs(s5[1]-200)<=3&&s5[2]===900, s5);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
  /* ⑥ 回転 */
  await p.click('#osRot'); await p.waitForFunction(()=>nnOsState().W===480,null,{timeout:4000}).catch(()=>{});
  const s6=await p.evaluate(()=>{ const l=nnOsState().dims[0]; return [Math.round(l.a.x),Math.round(l.a.y)]; });
  ok(nm+' ⑥回転すると線も回る（(160,200)→(280,160)）', Math.abs(s6[0]-280)<=3&&Math.abs(s6[1]-160)<=3, s6);
  /* ⑦ 書き出し */
  const red=await p.evaluate(()=>new Promise(res=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); let n=0;
    const S=nnOsState(), l=S.dims[0]; const x=Math.round((l.a.x+l.b.x)/2), y0=Math.round(Math.min(l.a.y,l.b.y)), y1=Math.round(Math.max(l.a.y,l.b.y));
    for(let y=y0+5;y<y1-5;y+=2){ for(let dx=-3;dx<=3;dx++){ const d=g.getImageData(x+dx,y,1,1).data; if(d[0]-d[1]>25&&d[0]-d[2]>25) n++;   /* ★§1764 §1762 で線が細く（1px）なり JPEG でうすい赤になる→ゆるめる */ } } res(n); }; im.src=nnOsExport(); }));
  ok(nm+' ⑦書き出した絵に赤い寸法線が入る', red>10, red);
  ok(nm+' エラーなし', errs.length===0, errs);
  await p.close(); }
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+'件':'全部○');
})();
