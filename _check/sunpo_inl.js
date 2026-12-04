/* ★§1786 寸法写真作成：文字は写真の上に直接入力／大きさを細かく
   ①文字の窓の中に入力欄が無い・入力欄は写真の文字の場所（中心が8px以内）に出て、そこに打てる（focus している）
   ②打った文字が確定でその場所に入る・確定後は入力欄が消える ③「＋」を3回＝130%（データ z=1.3・表示も130）・「－」で戻る・「大」を押すと150
   ④入力中、写真（canvas）に同じ文字を二重に描かない（入力欄を隠すと文字の所に文字色が無い） ⑤窓が画面からはみ出さない   PC・スマホ縦・横
   使い方: node _check/sunpo_inl.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const press=sel=>p.evaluate(sel=>document.querySelector(sel).dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true})),sel);
   await scr(0,0); await p.evaluate(()=>document.getElementById('osTxt').click()); const P0=await scr(800,300); await p.mouse.click(P0.x,P0.y); await p.waitForTimeout(500);
   const g=await p.evaluate(()=>{ const v=document.getElementById('osTxtV'), r=v.getBoundingClientRect(); return {inSh:!!v.closest('#osTxtSh'),vis:!!v.offsetParent,cx:(r.left+r.right)/2,cy:(r.top+r.bottom)/2,foc:document.activeElement===v}; });
   ok(nm+' ①入力欄は窓の中に無く、写真の文字の場所に出て、そこに打てる', !g.inSh&&g.vis&&g.foc&&Math.hypot(g.cx-P0.x,g.cy-P0.y)<8, {inSh:g.inSh,vis:g.vis,foc:g.foc,d:Math.round(Math.hypot(g.cx-P0.x,g.cy-P0.y))});
   await p.keyboard.type('1層目 ガムクールFS'); await p.waitForTimeout(200);
   const fitW=await p.evaluate(()=>{ const v=document.getElementById('osTxtV'); return v.scrollWidth<=v.clientWidth+1; });
   for(let i=0;i<3;i++){ await press('#osTxtSh [data-tzs="1"]'); await p.waitForTimeout(150); }
   const z3=await p.evaluate(()=>({z:nnOsState().dims[0].z,n:document.getElementById('osTzN').textContent}));
   await press('#osTxtSh [data-tzs="-1"]'); await p.waitForTimeout(150); const z2=await p.evaluate(()=>nnOsState().dims[0].z);
   await press('#osTxtSh [data-tz="1.5"]'); await p.waitForTimeout(150); const zb=await p.evaluate(()=>({z:nnOsState().dims[0].z,n:document.getElementById('osTzN').textContent}));
   ok(nm+' ③「＋」3回＝130%・「－」で120%・「大」＝150%', Math.abs(z3.z-1.3)<1e-6&&z3.n==='130'&&Math.abs(z2-1.2)<1e-6&&zb.z===1.5&&zb.n==='150', {z3,z2,zb});
   const dbl=await p.evaluate(()=>{ const v=document.getElementById('osTxtV'), r=v.getBoundingClientRect(), cv=document.getElementById('osCv'), cr=cv.getBoundingClientRect(), k=cv.width/cr.width;
     const D=cv.getContext('2d').getImageData(Math.round((r.left+16-cr.left)*k),Math.round((r.top+2-cr.top)*k),Math.round((r.width-32)*k),Math.round((r.height-4)*k))   /* 左右16pxは「選んでいる印」の点線が通るので外す */.data; let n=0; for(let i=0;i<D.length;i+=4) if(D[i]>200&&D[i+1]<100&&D[i+2]<100) n++; return n; });
   ok(nm+' ④入力中は写真の側に同じ文字を描かない（入力欄の下に赤い文字が無い）・長さに合わせて欄が広がる', dbl<6&&fitW, {dbl,fitW});
   const out=await p.evaluate(()=>{ const s=document.getElementById('osTxtSh').getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight; return Math.round(Math.max(s.right-W,-s.left,s.bottom-H,...[...document.querySelectorAll('#osTxtSh button')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect().right-s.right))); });
   ok(nm+' ⑤窓もボタンもはみ出さない', out<=1, out);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   await p.keyboard.press('Enter'); await p.waitForTimeout(700);
   const e=await p.evaluate(()=>{ const d=nnOsState().dims[0], v=document.getElementById('osTxtV'); return {s:d&&d.s,x:d&&Math.round(d.a.x),vis:!!v.offsetParent,on:document.getElementById('osTxtSh').classList.contains('on')}; });
   ok(nm+' ②確定でその場所に文字が入る・入力欄は消える', e.s==='1層目 ガムクールFS'&&e.x===800&&!e.vis&&!e.on, e);
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
