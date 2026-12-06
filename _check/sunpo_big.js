/* ★§1815 で仕様が変わった：本人「ズームされた状態で始まるのはやめて。そのままの写真の拡大縮小度で」→ はじめは写真全体（切れない）。拡大すれば枠いっぱいにできる。
   （下は元の §1764 の説明。①③④は「全体が見える」に、②は「拡大できる→縮小で全体に戻る」に書き換えた）
   ★§1764 寸法写真作成：写真を枠いっぱいに（本人「写真が小さすぎる。大きくしなさい」）
   ①スマホ縦・横長の写真＝写真が枠（写真の場所）を全部うめる（すき間なし） ②「縮小」が押せる→押していくと写真全体が見える大きさで止まる
   ③スマホ横：写真が枠を全部うめる・右の欄は 150px 以下 ④PC：写真が枠を全部うめる
   使い方: node _check/sunpo_big.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
const whole=()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(); const w=S.W*F.s, h=S.H*F.s; return {all:w<=r.width+1&&h<=r.height+1&&(Math.abs(w-r.width)<=1||Math.abs(h-r.height)<=1)&&F.x>=-1&&F.y>=-1, w:Math.round(w), h:Math.round(h), cw:Math.round(r.width), ch:Math.round(r.height)}; };
const cover=()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), c=document.getElementById('osCv'), d=c.width/r.width;
  /* 画面の四すみ近くの画素が写真（黒っぽい枠の色 #1e2420 ではない）か */
  const g=c.getContext('2d'), pts=[[3,3],[r.width-4,3],[3,r.height-4],[r.width-4,r.height-4],[r.width/2,3],[r.width/2,r.height-4]].map(([x,y])=>{ const q=g.getImageData(Math.round(x*d),Math.round(y*d),1,1).data; return q[0]+q[1]+q[2]>200; });
  return {all:pts.every(Boolean), pts, w:Math.round(r.width), h:Math.round(r.height)}; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const src=async p=>p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#c8b89a'; g.fillRect(0,0,1600,1200); g.fillStyle='#6a7ab0'; g.fillRect(0,0,800,1200); return c.toDataURL('image/jpeg',0.9); });
  const open=async(p)=>{ await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
    await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
    const s=await src(p); await p.evaluate(s=>nnOsOpen(s),s); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(500); };
  let p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await open(p);
  const c1=await p.evaluate(whole); ok('①スマホ縦：はじめは写真全体が見える（切れない・縦か横は枠ぴったり）', c1.all, c1);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_1.png')});
  for(let i=0;i<3;i++){ await p.evaluate(()=>document.getElementById('osZi').click()); await p.waitForTimeout(80); }
  const cz=await p.evaluate(cover);
  const zo=cz.all&&await p.evaluate(()=>!document.getElementById('osZo').disabled); let n=0;
  while(n<8&&await p.evaluate(()=>!document.getElementById('osZo').disabled)){ await p.evaluate(()=>document.getElementById('osZo').click()); n++; await p.waitForTimeout(80); }
  const c2=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=typeof nnOsFit==='function'?nnOsFit():null; return F?{x:Math.round(F.x),y:Math.round(F.y),w:Math.round(S.W*F.s),h:Math.round(S.H*F.s),cw:Math.round(r.width),ch:Math.round(r.height)}:null; });
  ok('②拡大すると枠いっぱいになる→「縮小」で写真全体が見える大きさ（はば＝枠のはば）に戻って止まる', zo&&c2&&c2.x>=-1&&c2.y>=0&&Math.abs(c2.w-c2.cw)<=2&&n<8, {zo,n,c2});
  await p.close();
  p=await b.newPage({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await open(p);
  const c3=await p.evaluate(whole), pw=await p.evaluate(()=>Math.round(document.getElementById('osPn').getBoundingClientRect().width));
  ok('③スマホ横：はじめは写真全体が見える・右の欄は150px以下', c3.all&&pw<=150, {c3,pw});
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_3.png')});
  await p.close();
  p=await b.newPage({viewport:{width:1440,height:830}}); await open(p);
  const c4=await p.evaluate(whole); ok('④PC：はじめは写真全体が見える', c4.all, c4);
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
