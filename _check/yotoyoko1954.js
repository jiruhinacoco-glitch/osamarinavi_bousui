/* ★§1954 カメラ：用途の窓 ― スマホ横で絵が小さい／説明文の字が太い
   ①スマホ横（844×390・667×375）：絵が前（341幅・317幅）より大きい（844 で幅480以上・667 で幅370以上）・画面からはみ出さない・7枚とも同じ大きさ
   ②スマホ横：説明文は絵の右・矢印は説明文の下（§1938 の約束）・とじるが押せる
   ③説明文の字：太さ500以下・12.5px以下（PC・スマホ縦横とも）
   ④スマホ縦・PC は今までどおり（絵の下に説明文、その下に矢印・絵の幅は変わらない）
   使い方: node _check/yotoyoko1954.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,vp,minW] of [['スマホ横844',{width:844,height:390},480],['スマホ横667',{width:667,height:375},370],['スマホ縦',{width:390,height:844},0],['PC',{width:1440,height:830},0]]){
   const c=await b.newContext(nm==='PC'?{viewport:vp}:{viewport:vp,isMobile:true,hasTouch:true}), p=await c.newPage(); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>document.querySelector('.nnYoto[data-yoto="dim"]').click()); await p.waitForTimeout(300);
   const st=async()=>{ await p.waitForFunction(()=>{ const im=document.querySelector('#nnYotoW img'); return im&&im.complete&&im.naturalWidth>0; }); await p.waitForTimeout(150);
     return p.evaluate(()=>{ const q=s=>document.querySelector('#nnYotoW '+s), r=e=>{const x=e.getBoundingClientRect(); return {l:x.left,t:x.top,r:x.right,b:x.bottom,w:x.width,h:x.height};}, cs=getComputedStyle(q('.cap')), cap=q('.cap');
       return {vw:document.documentElement.clientWidth,vh:document.documentElement.clientHeight,bx:r(q('.bx')),img:r(q('img')),cap:r(cap),nv:r(q('.nv')),fw:+cs.fontWeight,fs:parseFloat(cs.fontSize),clip:cap.scrollHeight>cap.clientHeight+1,n:q('.nv i').textContent}; }); };
   const all=[]; let g=await st(); all.push(g); for(let i=2;i<=7;i++){ await p.evaluate(()=>document.querySelector('#nnYotoW .nx').click()); g=await st(); all.push(g); }
   const ws=all.map(a=>Math.round(a.img.w)), same=ws.every(w=>Math.abs(w-ws[0])<=1), inV=all.every(a=>a.bx.l>=0&&a.bx.t>=0&&a.bx.r<=a.vw+0.5&&a.bx.b<=a.vh+0.5&&a.img.b<=a.bx.b&&a.nv.b<=a.bx.b+0.5), noclip=all.every(a=>!a.clip);
   if(minW){
     ok(nm+' ①絵が大きい（幅'+minW+'以上）・はみ出さない・7枚とも同じ大きさ・説明文が切れない', ws[0]>=minW&&same&&inV&&noclip&&g.n.replace(/\s/g,'')==='7/7', {ws,inV,noclip,n:g.n});
     const side=all.every(a=>a.cap.l>=a.img.r-1&&a.nv.t>=a.cap.b-1&&a.nv.l>=a.img.r-1);
     const cl=await p.evaluate(()=>{ const bt=document.querySelector('#nnYotoW .hd button'), r=bt.getBoundingClientRect(), t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return t===bt; });
     ok(nm+' ②説明文は絵の右・矢印は説明文の下・とじるが押せる', side&&cl, {side,cl});
   } else {
     const stack=all.every(a=>a.cap.t>=a.img.b-8&&a.nv.t>=a.cap.b-1&&Math.abs(a.cap.l-a.img.l)<=Math.max(2,(a.bx.w-a.img.w)/2+2));
     ok(nm+' ④今までどおり（絵の下に説明文・その下に矢印）・はみ出さない・7枚とも同じ大きさ', stack&&same&&inV&&noclip&&Math.abs(ws[0]-(nm==='PC'?856:342))<=1, {ws,stack,inV,noclip});
   }
   ok(nm+' ③説明文の字は太さ500以下・12.5px以下', g.fw<=500&&g.fs<=12.5, {fw:g.fw,fs:g.fs});
   await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
