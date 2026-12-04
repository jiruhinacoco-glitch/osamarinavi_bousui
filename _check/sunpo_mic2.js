/* ★§1769 寸法写真作成：「声で入力」は目立つ特別なボタン／拡大・縮小ボタンは出さない（つまんで拡大縮小）
   ①拡大・縮小ボタンが見えない（PC・スマホ縦・横）。寸法写真作成でない画面では今までどおり出る
   ②指2本でつまむと拡大する（ボタンが無くても拡大縮小できる）
   ③声で入力はだいだい色・ほかのボタンより背が高い ④押してON＝緑（点滅しない。§1777：赤い点滅は「実際に聞いている間」だけ＝sunpo_micst.js）
   ⑤声で入力のボタンが欄からはみ出さない・字が切れない
   使い方: node _check/sunpo_mic2.js [camera.html の代わり] */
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
   const z=await p.evaluate(()=>['osZi','osZo'].map(i=>{ const e=document.getElementById(i); return !!(e&&e.offsetParent&&e.getBoundingClientRect().width>0); }));
   ok(nm+' ①拡大・縮小ボタンが見えない', !z[0]&&!z[1], z);
   if(nm==='スマホ縦'){
     const z0=await p.evaluate(()=>nnOsFit().s);
     await p.evaluate(()=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
       const ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,bubbles:true,cancelable:true}));
       ev('pointerdown',1,cx-30,cy); ev('pointerdown',2,cx+30,cy);
       for(let k=1;k<=6;k++){ ev('pointermove',1,cx-30-k*15,cy); ev('pointermove',2,cx+30+k*15,cy); }
       ev('pointerup',1,cx-120,cy); ev('pointerup',2,cx+120,cy); });
     await p.waitForTimeout(200);
     const z1=await p.evaluate(()=>nnOsFit().s), nd=await p.evaluate(()=>nnOsState().dims.length);
     ok(nm+' ②指2本でつまむと拡大する（線は引かれない）', z1>z0*1.5&&nd===0, {z0,z1,nd});
   }
   const m=await p.evaluate(()=>{ const x=document.getElementById('osMicAuto'), c=getComputedStyle(x), q=x.getBoundingClientRect(), pn=document.getElementById('osPn').getBoundingClientRect();
     const oth=[...document.querySelectorAll('#osPn .dsty button')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect().height);
     return {bg:c.backgroundImage,h:Math.round(q.height),oh:Math.round(Math.max(...oth)),out:q.left<pn.left-1||q.right>pn.right+1,cut:x.scrollWidth>x.clientWidth+1}; });
   ok(nm+' ③声で入力はだいだい色・ほかより背が高い', /255, 138, 0/.test(m.bg)&&m.h>=m.oh+4, m);
   ok(nm+' ⑤はみ出さない・字が切れない', !m.out&&!m.cut, m);
   if(nm==='PC'){
     await p.evaluate(()=>document.getElementById('osMicAuto').click()); await p.waitForTimeout(100);
     const on=await p.evaluate(()=>{ const x=document.getElementById('osMicAuto'), c=getComputedStyle(x); return {on:x.classList.contains('on'),bg:c.backgroundImage,an:c.animationName}; });
     ok(nm+' ④押してON＝緑・点滅しない（§1777）', on.on&&/34, 160, 56/.test(on.bg)&&on.an==='none', on);
     await p.evaluate(()=>document.getElementById('osMicAuto').click());
   }
   await p.close(); }
  const p=await b.newPage({viewport:{width:1440,height:830}}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  const n=await p.evaluate(()=>{ const v=document.getElementById('osv'); v.classList.remove('dimonly'); v.style.display='flex'; const e=document.getElementById('osZi'); return getComputedStyle(e).display; });
  ok('①b 寸法写真作成でない画面では拡大ボタンは今までどおり', n!=='none', n);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
