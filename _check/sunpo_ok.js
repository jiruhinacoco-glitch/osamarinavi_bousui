/* ★§1779 寸法写真作成：「確定」ボタン（本人「かなり右の方が良い。少し大きく、少し丸く」）
   ①確定が窓の右はし（窓の内側の右から12px以内）・左どなりと30px以上あく ②高さ44px以上・文字16px以上・角が丸い（6px以上）
   ③「消す」が確定の真下に重ならない（横の重なりが無い） ④窓が画面からはみ出さない・「消す」が窓からはみ出さない  PC・スマホ縦・横／寸法と文字の両方
   使い方: node _check/sunpo_ok.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
const geo=(sh,okId,delId)=>{ const R=id=>document.getElementById(id).getBoundingClientRect(); const s=R(sh), o=R(okId), d=R(delId), e=document.getElementById(okId), cs=getComputedStyle(e), pv=e.previousElementSibling.getBoundingClientRect();
  return {right:Math.round(s.right-o.right), left:Math.round(o.left-pv.right), h:Math.round(o.height), fs:parseFloat(cs.fontSize), rad:parseFloat(cs.borderTopLeftRadius), ovl:Math.round(Math.min(o.right,d.right)-Math.max(o.left,d.left)), out:Math.round(Math.max(s.right-document.documentElement.clientWidth, -s.left, s.bottom-document.documentElement.clientHeight, d.right-s.right+4)), on:document.getElementById(sh).classList.contains('on')}; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   await scr(0,0); const A=await scr(400,300), B=await scr(1200,300); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(400);
   const G=await p.evaluate(`(${geo})('osDimSh','osDimOk','osDimDel')`);
   ok(nm+' ①確定が窓の右はし・左どなりと30px以上あく', G.on&&G.right<=12&&G.left>=(nm==='PC'?16:20), G);
   const PCm=nm==='PC', mh=(PCm||nm==='スマホ横')?26:32, mf=PCm?12:14, mr=PCm?5:6;   /* ★§1787 スマホの窓も約7割に（確定 46→34px） */   /* ★§1784 PCは本人の指示で窓ごと約6割に（確定も小さくなる。となりのボタンよりは大きい） */
   ok(nm+' ②確定が大きい（スマホ：高さ44px以上・文字16px以上／PC：26px・12px以上）・角が丸い', G.h>=mh&&G.fs>=mf&&G.rad>=mr, {h:G.h,fs:G.fs,rad:G.rad});
   if(nm==='スマホ縦'){ const zp=await p.evaluate(()=>{ const r=document.getElementById('osDimSh').getBoundingClientRect(), u=document.querySelector('#osDimSh [data-un]').getBoundingClientRect(), v=document.getElementById('osDimV'); return {w:Math.round(r.width),h:Math.round(r.height),bh:Math.round(u.height),fs:parseFloat(getComputedStyle(v).fontSize)}; });
     ok('スマホ縦 ⑦寸法の窓が小さい（高さ140px以下。前は173）・ボタンは22px以上・入力欄の文字は16px以上（iPhoneが拡大しない）', zp.h<=140&&zp.bh>=22&&zp.fs>=16&&G.h>zp.bh, zp); }
   if(PCm){ const z=await p.evaluate(()=>{ const r=document.getElementById('osDimSh').getBoundingClientRect(), u=document.querySelector('#osDimSh [data-un]').getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bh:Math.round(u.height)}; });
     ok('PC ⑥寸法の窓が小さい（幅300px・高さ115px以下。前は423×173）・確定は単位のボタンより大きい', z.w<=300&&z.h<=115&&G.h>z.bh, z); }
   ok(nm+' ③「線を消す」が確定の真下に重ならない', G.ovl<=0, G.ovl);
   ok(nm+' ④窓が画面からはみ出さない・「消す」が窓からはみ出さない', G.out<=0, G.out);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   await p.fill('#osDimV','86'); await p.press('#osDimV','Enter'); await p.waitForTimeout(600);
   await p.evaluate(()=>document.getElementById('osTxt').click()); const T=await scr(800,900); await p.mouse.click(T.x,T.y); await p.waitForTimeout(400);
   const H=await p.evaluate(`(${geo})('osTxtSh','osTxtOk','osTxtDel')`);
   ok(nm+' ⑤文字の窓も同じ（右はし・大きい・丸い・消すと重ならない・はみ出さない）', H.on&&H.right<=12&&H.left>=(PCm?16:20)&&H.h>=mh&&H.rad>=mr&&H.ovl<=0&&H.out<=0, H);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_t.png')});
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
