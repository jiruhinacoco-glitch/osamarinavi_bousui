/* ★§1807 寸法写真作成（スマホ横）：数字の窓を小さく（本人「下のウィンドウがデカすぎる。画面が見えにくい」）
   本人の画面と同じ幅（写真の枠が約600px＝画面幅740）で：①窓のボタンが2段 ②高さ80px以下（マイクの知らせが出ても100px以下。前は107／135）
   ③幅460px以下（前は584＝写真の幅いっぱい） ④確定は右はし・32px以上・「線を消す」とは別の段で横にも14px以上はなれる ⑤太さの段と数字の段が重ならない・窓からはみ出さない
   ★§1808 本人「もっとコンパクトにできるはず」で、しきい値をさらに厳しく（高さ62・幅400・知らせあり80）。確定は 32→26px（スマホ横だけ）
   使い方: node _check/sunpo_yoko.js [camera.html の代わり]   直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
const geo=()=>{ const R=e=>e.getBoundingClientRect(), sh=document.getElementById('osDimSh'), s=R(sh), o=R(document.getElementById('osDimOk')), d=R(document.getElementById('osDimDel')), op=[...sh.querySelectorAll('.tsz.opt')].map(R);
  const bs=[...sh.querySelectorAll('button')].map(R).filter(r=>r.width>0);
  return {w:Math.round(s.width), h:Math.round(s.height), rows:[...new Set(bs.map(r=>Math.round(r.top+r.height/2)))].length, okR:Math.round(s.right-o.right), okH:Math.round(o.height), delok:Math.round(o.left-d.right), dy:Math.round(Math.abs((o.top+o.bottom)/2-(d.top+d.bottom)/2)),
    optGap:Math.round(op[1].left-op[0].right), out:Math.round(Math.max(...bs.map(r=>Math.max(r.right-s.right, s.left-r.left, r.bottom-s.bottom))))}; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:740,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const r=await p.evaluate(()=>{const r=document.getElementById('osCv').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height};});
   await p.mouse.move(r.x+r.w*0.3,r.y+r.h*0.3); await p.mouse.down(); await p.mouse.move(r.x+r.w*0.7,r.y+r.h*0.3,{steps:5}); await p.mouse.up();
   await p.waitForFunction(()=>document.getElementById('osDimSh').classList.contains('on'),null,{timeout:5000}).catch(()=>{}); await p.waitForTimeout(300);
   const g=await p.evaluate(geo);
   ok('①窓のボタンが2段', g.rows===2, g.rows);
   ok('②高さ62px以下（はじめは107・§1807で78）', g.h<=62, g.h);
   ok('③幅400px以下（はじめは584・§1807で446）', g.w<=400, g.w);
   ok('④確定は右はし・ほかのボタンより大きい（26px以上）・「線を消す」とは別の段で横にも8px以上はなれる', g.okR<=12&&g.okH>=26&&g.delok>=8&&g.dy>=14, {okR:g.okR,okH:g.okH,delok:g.delok,dy:g.dy});
   ok('⑤太さと数字の段が重ならない（6px以上あく）・ボタンが窓からはみ出さない', g.optGap>=6&&g.out<=0, {optGap:g.optGap,out:g.out});
   await p.evaluate(()=>{const e=document.getElementById('osMicSt'); e.textContent='マイクが見つかりません'; e.className='micst fail';});
   const g2=await p.evaluate(geo);
   ok('②マイクの知らせが出ても高さ80px以下（はじめは135）・幅は変わらない', g2.h<=80&&g2.w===g.w, {h:g2.h,w:g2.w});
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
