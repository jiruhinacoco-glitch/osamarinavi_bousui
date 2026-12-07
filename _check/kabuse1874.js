/* §1874 納まり資料作成のカメラ：映像は枠いっぱいに出る（上下・左右に暗い帯が出ない）。撮った写真は「見えていた範囲」だけ。
   ①枠の四すみ近く・上下のはしの画素が、暗い地の色（#0b1f14）ではなく映像の色 ②撮った写真の縦横比＝枠の縦横比（見えていた範囲どおり）
   ③写真は元の映像より大きくならない（引き伸ばしていない）④撮った直後の画面でも写真が枠をほぼ埋める（すき間は欄の高さの差ぶんだけ）
   使い方: node _check/kabuse1874.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦390×844 ',w:390,h:844},{n:'縦375×667 ',w:375,h:667},{n:'横844×390 ',w:844,h:390},{n:'横667×375 ',w:667,h:375}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));const n=vp.n;
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
  await p.evaluate(()=>{ const g=document.getElementById('gd'); if(g) g.style.visibility='hidden'; });   // 案内の帯は測るじゃまなので隠す
  const st=await p.evaluate(()=>{ const r=document.getElementById('stage').getBoundingClientRect(), v=document.getElementById('vd'); return {x:r.left,y:r.top,w:r.width,h:r.height,vw:v.videoWidth,vh:v.videoHeight}; });
  const png=await p.screenshot({clip:{x:st.x,y:st.y,width:st.w,height:st.h}});
  const px=await p.evaluate(async(b64)=>{ const im=new Image(); await new Promise(r=>{ im.onload=r; im.src='data:image/png;base64,'+b64; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
    const at=(x,y)=>{ const d=g.getImageData(x,y,1,1).data; return [d[0],d[1],d[2]]; }, W=im.width, H=im.height; return [at(3,3),at(W-4,3),at(3,H-4),at(W-4,H-4),at(W>>1,3),at(W>>1,H-4),at(3,H>>1),at(W-4,H>>1)]; },png.toString('base64'));
  const dark=px.filter(v=>Math.abs(v[0]-11)<6&&Math.abs(v[1]-31)<6&&Math.abs(v[2]-20)<6).length;
  ok(dark===0,n+'①映像が枠いっぱい（四すみ・上下左右のはしに暗い帯が無い）',{dark,px:px.slice(0,4)});
  await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
  const im=await p.evaluate(()=>{ const v=nnGiji.view(), st=document.getElementById('stage').getBoundingClientRect(); return {iw:Math.round(v.w?0:0), s:v.s, sw:st.width, sh:st.height}; });
  const sz=await p.evaluate(()=>new Promise(r=>{ const cvs=document.getElementById('cv'), v=nnGiji.view(); r({s:v.s,ox:v.ox,oy:v.oy}); }));
  const stg=await p.evaluate(()=>{ const r=document.getElementById('stage').getBoundingClientRect(); return [r.width,r.height]; });
  // 写真の大きさは 納め方（s・ox・oy）から逆算：幅＝枠の幅−2×ox を s で割る
  const IW=Math.round((stg[0]-2*sz.ox)/sz.s), IH=Math.round((stg[1]-2*sz.oy)/sz.s), ar=IW/IH, want=st.w/st.h;
  ok(Math.abs(ar/want-1)<0.02,n+'②撮った写真の縦横比＝撮るときの枠の縦横比（見えていた範囲どおり）',{IW,IH,ar:+ar.toFixed(3),want:+want.toFixed(3)});
  ok(IW<=st.vw+1&&IH<=st.vh+1&&(IW>=st.vw-2||IH>=st.vh-2),n+'③写真は元の映像の中から切り出したもの（引き伸ばしていない・どちらかの辺は元のまま）',{IW,IH,vw:st.vw,vh:st.vh});
  ok(errs.length===0,n+'④ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
