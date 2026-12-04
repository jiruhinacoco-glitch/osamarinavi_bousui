/* ★§1768 寸法写真作成の欄：色の正方形を小さく・ボタンを現場記録帳（作成図面・人工情報）の作りに
   ①色の正方形は 24px 以下（PC・スマホ縦は1行に10色） ②ボタン＝角9px・ふち1〜1.5px（§1770で2pxから細く）・白→灰のグラデーション・白い字に灰色のふち取り
   ③選んでいるボタン（実線・矢印）は黄色のグラデーション ④ボタンが欄からはみ出さない・字が欄の中で切れない（PC・スマホ縦・横）
   使い方: node _check/sunpo_btn.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const s=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),s); await p.waitForTimeout(900);
   const r=await p.evaluate(()=>{ const pn=document.getElementById('osPn').getBoundingClientRect();
     const sq=[...document.querySelectorAll('#osPn [data-col]')].map(x=>x.getBoundingClientRect()); const rows=new Set(sq.map(q=>Math.round((q.top-Math.min(...sq.map(z=>z.top)))/14))).size;
     const bt=[...document.querySelectorAll('#osPn .bar button,#osPn .dsty button,#osPn .dmic button')].filter(x=>x.offsetParent);
     const st=bt.map(x=>{ const c=getComputedStyle(x), q=x.getBoundingClientRect(); return {t:x.textContent.trim().slice(0,8),mic:x.id==='osMicAuto',on:x.classList.contains('on'),br:c.borderTopLeftRadius,bw:c.borderTopWidth,bg:c.backgroundImage,sk:c.webkitTextStrokeWidth||c.getPropertyValue('-webkit-text-stroke-width'),out:q.left<pn.left-1||q.right>pn.right+1,cut:x.scrollWidth>x.clientWidth+1}; });
     return {sq:Math.round(Math.max(...sq.map(q=>q.width))), rows, st}; });
   ok(nm+' ①色の正方形は24px以下'+(nm==='スマホ横'?'':'・1行'), r.sq<=24&&(nm==='スマホ横'||r.rows===1), {sq:r.sq,rows:r.rows});
   const off=r.st.filter(x=>!x.on&&!x.mic), on=r.st.filter(x=>x.on&&!x.mic);   /* ★§1769 声で入力は特別なボタン（sunpo_mic2.js で見る） */
   ok(nm+' ②ボタンが記録帳の作り（角9px・ふち1〜1.5px（§1770で2pxから細く）・白→灰・字にふち取り）', off.length>=4&&off.every(x=>x.br==='9px'&&parseFloat(x.bw)>=1&&parseFloat(x.bw)<=1.5&&/255, 255, 255/.test(x.bg)&&/191, 202, 183/.test(x.bg)&&parseFloat(x.sk)>=1.4&&parseFloat(x.sk)<=1.8), off.slice(0,2));
   ok(nm+' ③選んでいるボタン（実線・矢印）は黄色', on.length===2&&on.every(x=>/255, 228, 90/.test(x.bg)), on.map(x=>x.t));
   const bad=r.st.filter(x=>x.out||x.cut); ok(nm+' ④ボタンが欄からはみ出さない・字が切れない', !bad.length, bad.map(x=>x.t));
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
