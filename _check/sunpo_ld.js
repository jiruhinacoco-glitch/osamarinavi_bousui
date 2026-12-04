/* ★§1780 寸法写真作成：文字の引き出し線（本人「文字に選択線を。自由な所で折り曲げて、いろんな箇所に付けたい」「入力枠だと文字が見切れる」）
   ①長い文字を入れると入力欄が広がって全部見える（scrollWidth<=clientWidth）・窓は写真の枠の中
   ②「＋足す」で線が1本できる（指す先＋折れ点1つ）・窓は開いたまま ③指す先の丸をつまんで動かせる（離した所へ） ④辺の真ん中の四角をつまむと折れ点が増える
   ⑤「＋足す」をもう1回＝2本目（いろんな箇所へ） ⑥文字を動かすと折れ点は付いてくる・指す先は動かない ⑦書き出した画像に線の色が出る（指す先のそば）
   ⑧「−1本消す」で1本へる ⑨確定→もう一度タップして開ける・戻る（元に戻す）で線の数が戻る   PC・スマホ縦・横
   使い方: node _check/sunpo_ld.js [camera.html の代わり]  SHOT=/path/x.png */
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
   const drag=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move((A.x+B.x)/2,(A.y+B.y)/2,{steps:4}); await p.mouse.move(B.x,B.y,{steps:4}); await p.mouse.up(); await p.waitForTimeout(250); };
   const T=()=>p.evaluate(()=>{ const d=nnOsState().dims.filter(l=>l.t)[0]; return d?JSON.parse(JSON.stringify(d)):null; });
   const press=id=>p.evaluate(id=>{ const e=document.getElementById(id); e.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true})); },id);
   await scr(0,0); await p.evaluate(()=>document.getElementById('osTxt').click()); const P0=await scr(800,300); await p.mouse.click(P0.x,P0.y); await p.waitForTimeout(400);
   const LONG='改質アスファルトルーフィング1層目・増張り';
   await p.fill('#osTxtV',LONG); await p.waitForTimeout(200);
   const w=await p.evaluate(()=>{ const v=document.getElementById('osTxtV'), s=document.getElementById('osTxtSh').getBoundingClientRect(), R=document.getElementById('osPh').getBoundingClientRect(); return {sw:v.scrollWidth,cw:v.clientWidth,in:s.left>=R.left-1&&s.right<=R.right+1,room:Math.round(R.width)}; });
   ok(nm+' ①長い文字で入力欄が広がる（全部見える。狭い画面は写真の幅いっぱいまで）・窓は枠の中', w.in&&(w.sw<=w.cw+1||w.cw>=w.room-200), w);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_in.png')});
   await p.fill('#osTxtV','増張り'); await p.waitForTimeout(150);
   await press('osLdAdd'); await p.waitForTimeout(700);
   let t=await T(); const on1=await p.evaluate(()=>document.getElementById('osTxtSh').classList.contains('on'));
   ok(nm+' ②「＋足す」で線が1本（指す先＋折れ点1つ）・窓は開いたまま', !!t&&t.ld&&t.ld.length===1&&t.ld[0].length===2&&on1, t&&t.ld);
   // 窓が線にかぶると押せないので、窓を上へよける道具（つまみで動かすのと同じ translate）
   const tip0=await scr(t.ld[0][0].x,t.ld[0][0].y), to=await scr(300,150);
   const shR=()=>p.evaluate(()=>{ const r=document.getElementById('osTxtSh').getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom}; });
   const free=async(q)=>{ const r=await shR(); return !(q.x>r.l-4&&q.x<r.r+4&&q.y>r.t-4&&q.y<r.b+4); };
   const f0=await free(tip0)&&await free(to);
   await drag(tip0,to); t=await T(); const g1=await scr(t.ld[0][0].x,t.ld[0][0].y);
   ok(nm+' ③指す先の丸をつまんで動かせる', f0&&Math.hypot(g1.x-to.x,g1.y-to.y)<3, {f0,d:Math.round(Math.hypot(g1.x-to.x,g1.y-to.y))});
   // 辺の真ん中（指す先〜折れ点）をつまむ
   const a=await scr(t.ld[0][0].x,t.ld[0][0].y), bb=await scr(t.ld[0][1].x,t.ld[0][1].y), mid={x:(a.x+bb.x)/2,y:(a.y+bb.y)/2}, to2={x:mid.x-30,y:mid.y+40};
   await drag(mid,to2); t=await T(); const nb=t.ld[0].length, q2=await scr(t.ld[0][1].x,t.ld[0][1].y);
   ok(nm+' ④辺の真ん中をつまむと折れ点が増える（離した所に）', nb===3&&Math.hypot(q2.x-to2.x,q2.y-to2.y)<3, {nb});
   await press('osLdAdd'); await p.waitForTimeout(700); t=await T();
   ok(nm+' ⑤もう1回足す＝2本目', t.ld.length===2, t.ld.length);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   const b0=JSON.parse(JSON.stringify(t)), c0=await scr(t.a.x,t.a.y), c1={x:c0.x+40,y:c0.y+30};
   /* ★§1786 文字は写真の上に直接入力＝文字の上は入力欄。動かすのは左上の印 */ const GP=await p.evaluate(()=>nnOsTGrip()); await drag(GP,{x:GP.x+40,y:GP.y+30}); t=await T(); const k=await p.evaluate(()=>nnOsFit().s);
   const dx=(t.a.x-b0.a.x), dy=(t.a.y-b0.a.y);
   ok(nm+' ⑥文字を動かすと折れ点は付いてくる・指す先は動かない', Math.abs(dx*k-40)<3&&Math.abs(t.ld[0][2].x-b0.ld[0][2].x-dx)<0.5&&Math.abs(t.ld[0][2].y-b0.ld[0][2].y-dy)<0.5&&Math.abs(t.ld[0][0].x-b0.ld[0][0].x)<0.01, {dx:Math.round(dx*k),dy:Math.round(dy*k)});
   await press('osLdDel'); await p.waitForTimeout(500); t=await T();
   ok(nm+' ⑧「−1本消す」で1本へる', t.ld&&t.ld.length===1, t.ld&&t.ld.length);
   await p.evaluate(()=>document.getElementById('osTxtOk').click()); await p.waitForTimeout(700);
   const cl=await p.evaluate(()=>!document.getElementById('osTxtSh').classList.contains('on')); t=await T();
   const c2=await scr(t.a.x,t.a.y); await p.mouse.click(c2.x,c2.y); await p.waitForTimeout(500);
   const re=await p.evaluate(()=>document.getElementById('osTxtSh').classList.contains('on'));
   ok(nm+' ⑨確定で窓が閉じ線は残る→文字をタップでまた開く', cl&&t.ld.length===1&&t.s==='増張り'&&re, {cl,re,s:t.s});
   await p.evaluate(()=>document.getElementById('osTxtOk').click()); await p.waitForTimeout(700);
   const ex=await p.evaluate(async()=>{ const d=nnOsState().dims.filter(l=>l.t)[0], u=nnOsExport(); const im=new Image(); await new Promise(r=>{ im.onload=r; im.src=typeof u==='string'?u:u.toDataURL(); }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const kx=im.width/nnOsState().W;
     const A=d.ld[0][0], B=d.ld[0][1], mx=(A.x+B.x)/2*kx, my=(A.y+B.y)/2*kx; let red=0; const D=g.getImageData(Math.round(mx)-6,Math.round(my)-6,13,13).data; for(let i=0;i<D.length;i+=4) if(D[i]>200&&D[i+1]<90&&D[i+2]<90) red++; return {red,w:im.width}; }).catch(e=>({err:e.message}));
   ok(nm+' ⑦書き出した画像に線が出る（1本目の途中に赤い画素）', ex.red>=3, ex);
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
