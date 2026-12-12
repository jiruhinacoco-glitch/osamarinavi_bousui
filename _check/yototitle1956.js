/* ★§1956 記録帳・発注・仕様材料：用途の窓の見出しをカメラ（§1955）と同じ形に
   ①見出しは名前だけ（「の用途」が無い）・色は押した看板と同じ ②「用途」の札が題字の下・アイコンの置き場（.yi）がある
   ③題字が「とじる」に重ならない・窓が画面からはみ出さない ④スマホ横は絵が大きい（幅480以上）・説明文は絵の右 ⑤説明文の字は太さ500以下・12.5px以下
   使い方: node _check/yototitle1956.js [直す前の版の名前の頭（例 _b_ → _b_hacchu.html を開く）] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const DIR=process.argv[2]||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const pg of ['kirokucho_demo.html','hacchu.html','shiyo_toroku.html']) for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
   const c=await b.newContext(o), p=await c.newPage(); await p.goto('http://localhost:8899/'+DIR+pg); await p.waitForTimeout(2500);
   const ks=await p.evaluate(()=>[...document.querySelectorAll('.nnYoto[data-yoto]')].map(e=>e.getAttribute('data-yoto'))); const R=[];
   for(const k of ks){ await p.evaluate(k=>window.nnYotoOpen(k),k);
     await p.waitForFunction(()=>{ const im=document.querySelector('#nnYotoW img'); return im&&(im.hidden||(im.complete&&im.naturalWidth>0)); },null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(250);
     R.push(await p.evaluate(k=>{ const w=document.getElementById('nnYotoW'), q=s=>w.querySelector(s), t=q('.hd b'), bx=q('.bx').getBoundingClientRect(), tr=t.getBoundingClientRect(), cl=q('.hd button').getBoundingClientRect(), yb=q('.yb'), yi=q('.yi'), im=q('img'), ir=im.getBoundingClientRect(), cap=q('.cap'), cr=cap.getBoundingClientRect(), cs=getComputedStyle(cap);
       const y=document.querySelector('.nnYoto[data-yoto="'+k+'"]'), g1=getComputedStyle(y.parentElement).getPropertyValue('--g').replace(/\s/g,''), g2=getComputedStyle(t).getPropertyValue('--g').replace(/\s/g,'');
       const o={k,name:t.textContent,nm:!/の用途/.test(q('.hd').textContent)&&t.textContent.length>1,col:!!g1&&g1===g2,yb:!!yb&&yb.getBoundingClientRect().top>=tr.bottom-3,yi:!!yi,
         fit:tr.left>=bx.left&&tr.right<=cl.left+1&&bx.left>=0&&bx.top>=0&&bx.right<=document.documentElement.clientWidth+1&&bx.bottom<=document.documentElement.clientHeight+1&&ir.bottom<=bx.bottom+1,
         iw:Math.round(ir.width),side:cr.left>=ir.right-1,fw:+cs.fontWeight,fs:parseFloat(cs.fontSize)};
       q('.hd button').click(); return o; },k)); await p.waitForTimeout(120); }
   const h=pg.replace('.html','')+' '+nm+' ';
   ok(h+'①名前だけ・看板と同じ色', R.length>=2&&R.every(o=>o.nm&&o.col), R.map(o=>[o.name,o.nm,o.col]));
   ok(h+'②用途の札が題字の下・アイコンの置き場がある', R.length>=2&&R.every(o=>o.yb&&o.yi), R.map(o=>[o.k,o.yb,o.yi]));
   ok(h+'③題字がとじるに重ならない・窓がはみ出さない', R.length>=2&&R.every(o=>o.fit), R.map(o=>[o.k,o.fit]));
   if(nm==='スマホ横') ok(h+'④絵が大きい（幅480以上）・説明文は絵の右', R.every(o=>o.iw>=480&&o.side), R.map(o=>[o.k,o.iw,o.side]));
   ok(h+'⑤説明文の字は太さ500以下・12.5px以下', R.length>=2&&R.every(o=>o.fw<=500&&o.fs<=12.5), R.map(o=>[o.fw,o.fs]));
   await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
