/* ★§1806 寸法写真作成：数字は下の窓ではなく、線の「?」の所で直接入れる
   ①線を引くと入力欄が写真の上（窓の外）に出て、そこに入力のしるし（フォーカス）がある ②欄の場所＝線の真ん中のすぐ上（自分で計算した場所と突き合わせ）
   ③打った数字が欄に出る・絵には二重に出ない（Enterで確定→線の値になる・欄は消える） ④ななめの線では欄も線と同じ向き ⑤スマホは字が16px以上 ⑥数字を押して開き直すと、前の値が欄に入っている
   使い方: node _check/sunpo_inl.js [camera.html の代わり]  SHOT=/path/x.png   直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
const inp=()=>{ const v=document.getElementById('osDimV'), r=v.getBoundingClientRect(), cs=getComputedStyle(v), m=/matrix\(([-\d.e]+), ([-\d.e]+)/.exec(cs.transform||'');
  return {vis:r.width>0&&cs.display!=='none', inWin:!!v.closest('#osDimSh'), cx:r.left+r.width/2, cy:r.top+r.height/2, fs:parseFloat(cs.fontSize), foc:document.activeElement===v, val:v.value, ang:m?Math.atan2(+m[2],+m[1]):0, win:document.getElementById('osDimSh').classList.contains('on')}; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const line=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(500); };
   await scr(0,0); const A=await scr(400,400), B=await scr(1200,400); await line(A,B);
   let s=await p.evaluate(inp);
   ok(nm+' ①入力欄が写真の上（窓の外）に出て、入力のしるしがそこにある', s.vis&&!s.inWin&&s.foc&&s.win, s);
   const dx=Math.abs(s.cx-(A.x+B.x)/2), up=A.y-s.cy;
   ok(nm+' ②欄の場所＝線の真ん中のすぐ上（横のずれ3px以内・線の上へ6〜40px）', dx<=3&&up>=6&&up<=40, {dx:+dx.toFixed(1),up:+up.toFixed(1)});
   if(nm!=='PC') ok(nm+' ⑤欄の字が16px以上（iPhoneが勝手に拡大しない）', s.fs>=16, s.fs);
   await p.keyboard.type('1234'); await p.waitForTimeout(200); s=await p.evaluate(inp);
   ok(nm+' ③打った数字がその場の欄に出る', s.val==='1234'&&s.vis, s.val);
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
   await p.keyboard.press('Enter'); await p.waitForTimeout(600);
   const d=await p.evaluate(()=>({v:nnOsState().dims.map(x=>x.v), vis:getComputedStyle(document.getElementById('osDimV')).display!=='none', win:document.getElementById('osDimSh').classList.contains('on')}));
   ok(nm+' ③Enterで確定：線の値が1234・欄と窓は消える', d.v.length===1&&d.v[0]===1234&&!d.vis&&!d.win, d);
   /* 数字を押して開き直す（数字は線の真ん中のすぐ上） */
   await p.mouse.click((A.x+B.x)/2, s.cy); await p.waitForTimeout(500); s=await p.evaluate(inp);
   ok(nm+' ⑥数字を押すと、その場の欄に前の値が入って開く', s.vis&&s.val==='1234'&&s.win, s);
   await p.keyboard.press('Enter'); await p.waitForTimeout(500);
   /* ななめの線 */
   const C=await scr(500,700), D=await scr(1100,1000); await line(C,D); s=await p.evaluate(inp);
   const want=Math.atan2(D.y-C.y,D.x-C.x);
   ok(nm+' ④ななめの線：欄も線と同じ向き（差0.02rad以内）', s.vis&&Math.abs(s.ang-want)<=0.02, {ang:+s.ang.toFixed(3),want:+want.toFixed(3)});
   if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'_n.png')});
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
