/* ★§1748・§1749・§1751 寸法写真作成（スマホ）：本人「写真がレイアウトの半分しかないのは操作性悪い」「納まりナビ専用の数字入れを削除、デフォルトの数字入れに」
   ①スマホたて：写真の欄が画面の高さの 70% 以上（直す前は約50%） ②線を引いたあと数字の欄を押しても専用の数字パッド（#nnNumpad）が出ない
   ③数字の欄は端末の標準キーボード（inputmode=decimal（§1762 小数点も打てる）・none にされない） ④入れた数字で確定できる
   使い方: node _check/sunpo2.js [camera.html の代わり]  SHOT=/path/x.png で画面写し */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#55607a'; g.fillRect(0,0,480,640); g.fillStyle='#eee'; g.fillRect(180,200,120,160); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img&&document.getElementById('osv').classList.contains('on'),null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const e1=await p.evaluate(()=>{ const r=document.getElementById('osPh').getBoundingClientRect(), H=document.documentElement.clientHeight, q=document.getElementById('osPn').getBoundingClientRect(); return {ph:Math.round(r.height), H, ratio:+(r.height/H).toFixed(2), pnBottom:Math.round(q.bottom)}; });
  ok('①スマホたて：写真の欄が画面の高さの70%以上・下の欄が画面内', e1.ratio>=0.70&&e1.pnBottom<=e1.H+1, e1);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_1写真.png')});
  /* ★§1749 案内の帯（上の文字と枠）は出さない・道具ボタンは小さく（幅40px以下・縦に重ならない・写真の欄の中） */
  const e5=await p.evaluate(()=>{ const n=document.getElementById('osNow'); const ph=document.getElementById('osPh').getBoundingClientRect();
    const bs=[...document.querySelectorAll('#osTl button')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect());
    let over=0; for(let i=1;i<bs.length;i++) if(bs[i].top<bs[i-1].bottom-0.5) over++;
    return {now:getComputedStyle(n).display, n:bs.length, w:Math.max(...bs.map(r=>Math.round(r.width))), h:Math.max(...bs.map(r=>Math.round(r.height))), over, inPh:bs.every(r=>r.top>=ph.top&&r.bottom<=ph.bottom)}; });
  ok('⑤案内の帯（寸法：指でなぞる…）が出ない', e5.now==='none', e5);
  ok('⑥道具ボタンが小さい（幅・高さ44px未満）・重ならない・写真の欄の中', e5.n===6&&e5.w<44&&e5.h<44&&!e5.over&&e5.inPh, e5);
  const scr=async(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), s=Math.min(r.width/S.W,r.height/S.H); return {x:r.left+(r.width-S.W*s)/2+x*s, y:r.top+(r.height-S.H*s)/2+y*s}; },[x,y]);
  const a=await scr(180,380), c=await scr(300,380); await p.mouse.move(a.x,a.y); await p.mouse.down(); await p.mouse.move(c.x,c.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(200);
  await p.tap('#osDimV').catch(()=>{}); await p.waitForTimeout(400);
  const e2=await p.evaluate(()=>{ const n=document.getElementById('nnNumpad'); const v=document.getElementById('osDimV'); return {sh:document.getElementById('osDimSh').classList.contains('on'), pad:!!n&&n.classList.contains('open'), im:v.getAttribute('inputmode'), focus:document.activeElement===v}; });
  ok('②数字の欄を押しても専用の数字パッドが出ない', e2.sh&&!e2.pad, e2);
  ok('③端末の標準キーボード（inputmode=decimal・欄にカーソル）', e2.im==='decimal'&&e2.focus, e2);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_2数字.png')});
  /* ★§1751 数字の窓は写真の欄の下側（中より下・欄の中）・下の欄の大きい戻る進むは出ない（左の道具の列の戻る進むはある） */
  const e7=await p.evaluate(()=>{ const r=document.getElementById('osDimSh').getBoundingClientRect(), ph=document.getElementById('osPh').getBoundingClientRect(), ur=document.querySelector('#osPn .bar.ur');
    return {top:Math.round(r.top), bot:Math.round(r.bottom), phMid:Math.round((ph.top+ph.bottom)/2), phBot:Math.round(ph.bottom), ur:!!ur&&!!ur.offsetParent, tlUndo:!!document.getElementById('osUndo').offsetParent, tlRedo:!!document.getElementById('osRedo').offsetParent}; });
  ok('⑦数字の窓が写真の欄の下側に出る', e7.top>e7.phMid&&e7.bot<=e7.phBot, e7);
  ok('⑧下の欄の「戻る・進む」が出ない（左の列の戻る・進むはある）', !e7.ur&&e7.tlUndo&&e7.tlRedo, e7);
  /* ⑨ 標準キーボードが出た（見えている範囲が下から 330px 狭くなった）とき、窓はその上まで持ち上がる */
  const e9=await p.evaluate(()=>{ const real=window.visualViewport, H=document.documentElement.clientHeight;
    Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>({offsetTop:0,offsetLeft:0,height:H-330,width:real.width,scale:1,addEventListener(){}})});
    real.dispatchEvent(new Event('resize')); const b=document.getElementById('osDimSh').getBoundingClientRect().bottom; return {bot:Math.round(b), kb:H-330}; });
  ok('⑨キーボードが出たら窓がその上まで上がる', e9.bot<=e9.kb, e9);
  await p.keyboard.type('1500'); await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.waitForTimeout(200);
  const e4=await p.evaluate(()=>({v:nnOsState().dims.map(d=>d.v), sh:document.getElementById('osDimSh').classList.contains('on')}));
  ok('④入れた数字（1500）で確定・窓が閉じる', e4.v.length===1&&e4.v[0]===1500&&!e4.sh, e4);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_3確定.png')});
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
