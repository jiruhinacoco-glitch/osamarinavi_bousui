/* ★§1781 寸法写真作成：役物の名札と個数
   ①左の道具に「役物」がある・押してから写真をタップ＝役物の窓が開く ②名前・幅・奥行・高さ・個数を入れて確定＝名札が1つ（窓は閉じる）
   ③3種入れたときの合計が、別に手計算した値と合う（立上り 17.46m²・天端 10.98m²・入隅 48.6m・出隅 64か所・16個）＝画面の欄の表示
   ④名札をつまんで動かせる ⑤名札をタップ＝また窓が開き、個数を変えると合計が変わる ⑥送る画像の右下に表が出る（緑の見出し・黄色の合計の段）
   ⑦「役物を消す」で1つへる・戻る（元に戻す）で戻る ⑧窓と欄が画面からはみ出さない   PC・スマホ縦・横
   使い方: node _check/sunpo_yk.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
const ITEMS=[['基礎A',600,600,300,12,400,300],['基礎B',1200,600,400,3,900,450],['大基礎',3000,1500,500,1,500,620]];
/* 手計算（検査したい関数は使わない） */
const EXP={q:0,up:0,top:0,ir:0,de:0}; ITEMS.forEach(([n,w,d,h,q])=>{ EXP.q+=q; EXP.up+=(w+d)*2*h*q/1e6; EXP.top+=w*d*q/1e6; EXP.ir+=(w+d)*2*q/1e3; EXP.de+=4*q; });
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const YS=()=>p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims.filter(l=>l.k==='y'))));
   const shOn=()=>p.evaluate(()=>{ const e=document.getElementById('osYkSh'); return !!e&&e.classList.contains('on'); });
   await scr(0,0);
   const has=await p.evaluate(()=>{ const e=document.getElementById('osYk'); return !!e&&!!e.offsetParent; });
   if(!has){ ok(nm+' ①左の道具に「役物」がある',false); await p.close(); continue; }
   await p.evaluate(()=>document.getElementById('osYk').click());
   let first=true, on1=false, closed=true;
   for(const [n,w,d,h,q,ix,iy] of ITEMS){ const P=await scr(ix,iy); await p.mouse.click(P.x,P.y); await p.waitForTimeout(400); if(first){ on1=await shOn(); first=false; }
     await p.fill('#osYkN',n); await p.fill('#osYkW',String(w)); await p.fill('#osYkD',String(d)); await p.fill('#osYkH',String(h)); await p.fill('#osYkQ',String(q));
     if(SHOT&&n==='基礎B') await p.screenshot({path:SHOT.replace('.png','_'+nm+'_sh.png')});
     const fit=await p.evaluate(()=>{ const s=document.getElementById('osYkSh').getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight; return s.left>=-1&&s.right<=W+1&&s.top>=-1&&s.bottom<=H+1&&[...document.querySelectorAll('#osYkSh input,#osYkSh button')].filter(e=>e.offsetParent).every(e=>{ const r=e.getBoundingClientRect(); return r.right<=s.right+1&&r.left>=s.left-1; }); });
     if(!fit) closed=false;
     await p.evaluate(()=>document.getElementById('osYkOk').click()); await p.waitForTimeout(500); if(await shOn()) closed=false; }
   let ys=await YS();
   ok(nm+' ①「役物」を押して写真をタップ＝役物の窓が開く', on1);
   ok(nm+' ②3種入れて確定＝名札が3つ・窓は閉じる・⑧窓がはみ出さない', ys.length===3&&closed&&ys[0].s==='基礎A'&&+ys[0].q===12, {n:ys.length,closed});
   const txt=await p.evaluate(()=>{ const e=document.getElementById('osYkT'); const r=e.getBoundingClientRect(), pn=document.getElementById('osPn').getBoundingClientRect(); return {t:e.innerText.replace(/\s+/g,' '),in:r.left>=pn.left-1&&r.right<=pn.right+1&&r.bottom<=document.documentElement.clientHeight+1&&e.scrollWidth<=e.clientWidth+1,vis:!!e.offsetParent}; });
   const want=[EXP.up.toFixed(2)+' m²',EXP.top.toFixed(2)+' m²',EXP.ir.toFixed(1)+' m',EXP.de+' か所',EXP.q+'個'];
   ok(nm+' ③合計が手計算と合う（17.46m²・10.98m²・48.6m・64か所・16個）・欄からはみ出さない', txt.vis&&txt.in&&want.every(w=>txt.t.includes(w)), {t:txt.t,in:txt.in,want});
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   await p.evaluate(()=>document.getElementById('osYk').click());   // 役物の道具を切る
   const a0=ys[0].a, c0=await scr(a0.x,a0.y), c1={x:c0.x+50,y:c0.y-30};
   await p.mouse.move(c0.x,c0.y); await p.mouse.down(); await p.mouse.move(c0.x+20,c0.y-10,{steps:3}); await p.mouse.move(c1.x,c1.y,{steps:3}); await p.mouse.up(); await p.waitForTimeout(300);
   ys=await YS(); const g1=await scr(ys[0].a.x,ys[0].a.y);
   ok(nm+' ④名札をつまんで動かせる', Math.hypot(g1.x-c1.x,g1.y-c1.y)<3&&!(await shOn()), Math.round(Math.hypot(g1.x-c1.x,g1.y-c1.y)));
   await p.mouse.click(g1.x,g1.y); await p.waitForTimeout(400); const re=await shOn(), nv=await p.evaluate(()=>document.getElementById('osYkN').value);
   await p.fill('#osYkQ','10'); await p.waitForTimeout(150);
   const t2=await p.evaluate(()=>document.getElementById('osYkT').innerText.replace(/\s+/g,' '));
   const up2=(EXP.up-(600+600)*2*300*2/1e6).toFixed(2)+' m²';
   ok(nm+' ⑤名札をタップ＝また開く（名前が入っている）・個数12→10で合計が変わる', re&&nv==='基礎A'&&t2.includes(up2)&&t2.includes('14個'), {re,nv,up2,t2});
   await p.fill('#osYkQ','12'); await p.evaluate(()=>document.getElementById('osYkOk').click()); await p.waitForTimeout(400);
   const ex=await p.evaluate(async()=>{ const u=nnOsExport(), im=new Image(); await new Promise(r=>{ im.onload=r; im.src=u; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
     const D=g.getImageData(im.width/2,im.height/2,im.width/2,im.height/2).data; let gr=0, ye=0; for(let i=0;i<D.length;i+=4){ if(D[i]<70&&D[i+1]>85&&D[i+1]<135&&D[i+2]<90) gr++; if(D[i]>235&&D[i+1]>205&&D[i+2]<130&&D[i+2]>50) ye++; } return {gr,ye}; });
   ok(nm+' ⑥送る画像の右下に表（緑の見出し・黄色の合計の段）', ex.gr>800&&ex.ye>800, ex);
   if(SHOT&&nm==='PC'){ const u=await p.evaluate(()=>nnOsExport()); require('fs').writeFileSync(SHOT.replace('.png','_exp.jpg'),Buffer.from(u.split(',')[1],'base64')); }
   ys=await YS(); const g2=await scr(ys[1].a.x,ys[1].a.y); await p.mouse.click(g2.x,g2.y); await p.waitForTimeout(400);
   await p.evaluate(()=>document.getElementById('osYkDel').click()); await p.waitForTimeout(400); const n1=(await YS()).length;
   await p.evaluate(()=>document.getElementById('osUndo').click()); await p.waitForTimeout(400); const n2=(await YS()).length;
   ok(nm+' ⑦「役物を消す」で1つへる・戻るで戻る', n1===2&&n2===3, {n1,n2});
   /* ★§1782 丸い役物：直径200・高さ300・5本。手計算＝立上り π×0.2×0.3×5／天端は数えない（§1783 本人の指示）／入隅 π×0.2×5／出隅は増えない */
   const hasR=await p.evaluate(()=>!!document.querySelector('#osYkSh [data-ys="r"]'));
   if(!hasR) ok(nm+' ⑨丸い役物が入れられる',false);
   else{ await p.evaluate(()=>{ const b=document.getElementById('osYk'); if(!b.classList.contains('on')) b.click(); }); const PR=await scr(1200,900); await p.mouse.click(PR.x,PR.y); await p.waitForTimeout(400);
     await p.evaluate(()=>document.querySelector('#osYkSh [data-ys="r"]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))); await p.waitForTimeout(150);
     const dHid=await p.evaluate(()=>!document.getElementById('osYkD').offsetParent&&document.getElementById('osYkWL').textContent==='直径');
     await p.fill('#osYkN','配管'); await p.fill('#osYkW','200'); await p.fill('#osYkH','300'); await p.fill('#osYkQ','5'); await p.waitForTimeout(150);
     if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_r.png')});
     const fitR=await p.evaluate(()=>{ const s=document.getElementById('osYkSh').getBoundingClientRect(), W=document.documentElement.clientWidth; return s.left>=-1&&s.right<=W+1&&[...document.querySelectorAll('#osYkSh input,#osYkSh button')].filter(e=>e.offsetParent).every(e=>{ const r=e.getBoundingClientRect(); return r.right<=s.right+1; }); });
     await p.evaluate(()=>document.getElementById('osYkOk').click()); await p.waitForTimeout(400);
     const tr=await p.evaluate(()=>document.getElementById('osYkT').innerText.replace(/\s+/g,' ')), R=(await YS()).pop();
     const w2=[(EXP.up+Math.PI*0.2*0.3*5).toFixed(2)+' m²',EXP.top.toFixed(2)+' m²',(EXP.ir+Math.PI*0.2*5).toFixed(1)+' m',EXP.de+' か所',(EXP.q+5)+'個'];
     ok(nm+' ⑨丸い役物：奥行の欄が消えて「直径」・合計が手計算と合う（天端・出隅は増えない）・窓がはみ出さない', dHid&&fitR&&R&&R.ys==='r'&&w2.every(w=>tr.includes(w)), {dHid,fitR,tr,w2});
     // 四角に戻すと奥行が出る
     const g3=await scr(R.a.x,R.a.y); await p.evaluate(()=>{ const b=document.getElementById('osYk'); if(b.classList.contains('on')) b.click(); }); await p.mouse.click(g3.x,g3.y); await p.waitForTimeout(400);
     const st=await p.evaluate(()=>({rnd:document.getElementById('osYkSh').classList.contains('rnd'),w:document.getElementById('osYkW').value}));
     ok(nm+' ⑩丸の名札を開き直すと丸のまま（直径200）', st.rnd&&st.w==='200', st); }
   /* ★§1788 自由な形（周長で入れる）：L字で段つきの役物 1個。1段目 周長9200×高さ150／2段目 周長8400×高さ600／3段目 周長9000×高さ400、天端 4.6m²、出隅 5。
      手計算＝立上り (9.2×0.15+8.4×0.6+9.0×0.4)＝10.02m²／天端 4.6／入隅（根元）9.2m／出隅 5 */
   const hasF=await p.evaluate(()=>!!document.querySelector('#osYkSh [data-ys="f"]'));
   if(!hasF) ok(nm+' ⑪自由な形（周長）が入れられる',false);
   else{ await p.evaluate(()=>{ if(document.getElementById('osYkSh').classList.contains('on')) document.getElementById('osYkOk').click(); }); await p.waitForTimeout(400);   /* ⑩で開いたままの窓を閉じる */
     const before=await p.evaluate(()=>document.getElementById('osYkT').innerText.replace(/\s+/g,' ')); const num=re=>parseFloat((before.match(re)||[])[1]);
     const B={up:num(/立上り ([\d.]+)/),top:num(/天端 ([\d.]+)/),ir:num(/入隅 ([\d.]+)/),de:num(/出隅 (\d+)/),q:num(/・(\d+)個/)};
     await p.evaluate(()=>{ const b=document.getElementById('osYk'); if(!b.classList.contains('on')) b.click(); }); const PF=await scr(1280,330); await p.mouse.click(PF.x,PF.y); await p.waitForTimeout(400);
     const md=sel=>p.evaluate(sel=>document.querySelector(sel).dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true})),sel);
     await md('#osYkSh [data-ys="f"]'); await p.waitForTimeout(150);
     const hid=await p.evaluate(()=>!document.getElementById('osYkW').offsetParent&&!!document.querySelector('#osYkF [data-fp="0"]').offsetParent);
     await p.fill('#osYkN','L字基礎'); await p.fill('#osYkF [data-fp="0"]','9200'); await p.fill('#osYkF [data-fh="0"]','150');
     await md('#osYkF [data-fadd]'); await p.waitForTimeout(150); await p.fill('#osYkF [data-fp="1"]','8400'); await p.fill('#osYkF [data-fh="1"]','600'); await p.waitForTimeout(450);   /* 二重押し防止（0.35秒）より長く待つ */
     await md('#osYkF [data-fadd]'); await p.waitForTimeout(150); await p.fill('#osYkF [data-fp="2"]','9000'); await p.fill('#osYkF [data-fh="2"]','400');
     const kept=await p.evaluate(()=>document.querySelector('#osYkF [data-fp="0"]').value+'/'+document.querySelector('#osYkF [data-fh="1"]').value);
     await p.fill('#osYkA','4.6'); await p.fill('#osYkC','5'); await p.waitForTimeout(150);
     if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_f.png')});
     const fitF=await p.evaluate(()=>{ const s=document.getElementById('osYkSh').getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight; return s.left>=-1&&s.right<=W+1&&s.top>=-1&&s.bottom<=H+1&&[...document.querySelectorAll('#osYkSh input,#osYkSh button')].filter(e=>e.offsetParent).every(e=>{ const r=e.getBoundingClientRect(); return r.right<=s.right+1; }); });
     await p.evaluate(()=>document.getElementById('osYkOk').click()); await p.waitForTimeout(400);
     const tf=await p.evaluate(()=>document.getElementById('osYkT').innerText.replace(/\s+/g,' ')), Fd=(await YS()).pop();
     const wf=[(B.up+9.2*0.15+8.4*0.6+9.0*0.4).toFixed(2)+' m²',(B.top+4.6).toFixed(2)+' m²',(B.ir+9.2).toFixed(1)+' m',(B.de+5)+' か所',(B.q+1)+'個'];
     ok(nm+' ⑪自由な形：幅・奥行の段が消えて「周長・高さ」の段になる・段を足しても前の段の数字が残る・合計が手計算と合う・窓がはみ出さない', hid&&kept==='9200/600'&&fitF&&Fd&&Fd.ys==='f'&&wf.every(w=>tf.includes(w)), {hid,kept,fitF,tf,wf});
     const gF=await scr(Fd.a.x,Fd.a.y); await p.evaluate(()=>{ const b=document.getElementById('osYk'); if(b.classList.contains('on')) b.click(); }); await p.mouse.click(gF.x,gF.y); await p.waitForTimeout(400);
     const st=await p.evaluate(()=>({fre:document.getElementById('osYkSh').classList.contains('fre'),n:document.querySelectorAll('#osYkF [data-fp]').length,p2:(document.querySelector('#osYkF [data-fp="2"]')||{}).value,a:document.getElementById('osYkA').value}));
     await md('#osYkF [data-fx="1"]'); await p.waitForTimeout(200); const n2=await p.evaluate(()=>({n:document.querySelectorAll('#osYkF [data-fp]').length,p1:document.querySelector('#osYkF [data-fp="1"]').value,t:document.getElementById('osYkT').innerText.replace(/\s+/g,' ')}));
     ok(nm+' ⑫開き直すと3段・天端4.6が入っている／2段目を×で消すと2段になり合計がへる', st.fre&&st.n===3&&st.p2==='9000'&&st.a==='4.6'&&n2.n===2&&n2.p1==='9000'&&n2.t.includes((B.up+9.2*0.15+9.0*0.4).toFixed(2)+' m²'), {st,n2});
     /* ★§1790 ⑬絵：打っている欄の場所に色が付く（本人「これどこの分ってなるよ絶対」） */
     const fg=async sel=>{ await p.evaluate(sel=>document.querySelector(sel).focus(),sel); await p.waitForTimeout(150); return p.evaluate(()=>{ const g=document.getElementById('osYkFg'), r=g.getBoundingClientRect(), sh=document.getElementById('osYkSh').getBoundingClientRect(), rows=document.querySelector('#osYkF .yfr').getBoundingClientRect(), c=document.getElementById('osYkFc'); return {hot:[...new Set([].map.call(g.querySelectorAll('[data-hot]'),x=>x.getAttribute('data-hot')))].join(','), n:g.querySelectorAll('polygon').length, cap:c.textContent, w:Math.round(r.width), h:Math.round(r.height), inSh:r.left>=sh.left-1&&r.right<=sh.right+1&&r.bottom<=sh.bottom+1, left:r.right<=rows.left+1, capFit:c.scrollWidth<=c.clientWidth+1, shIn:sh.left>=-1&&sh.right<=document.documentElement.clientWidth+1&&sh.bottom<=document.documentElement.clientHeight+1}; }); };
     const f1=await fg('#osYkF [data-fp="1"]'), f0=await fg('#osYkF [data-fh="0"]'), fa=await fg('#osYkA'), fc=await fg('#osYkC');
     ok(nm+' ⑬絵：2段ぶんの絵が欄の左に出る／2段目の欄＝2段目の帯・1段目＝1段目の帯・天端＝上の面・出隅＝●に色／説明が1行に入る・窓が画面内', f1.n===6&&f1.w>=50&&f1.h>=36&&f1.inSh&&f1.left&&f1.hot==='s1'&&f1.cap.startsWith('2段目')&&f0.hot==='s0'&&f0.cap.startsWith('1段目')&&fa.hot==='a'&&fa.cap.startsWith('天端')&&fc.hot==='c'&&fc.cap.startsWith('出隅')&&[f1,f0,fa,fc].every(x=>x.capFit&&x.shIn), {f1,f0,fa,fc});
     if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_fig.png')}); }
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
