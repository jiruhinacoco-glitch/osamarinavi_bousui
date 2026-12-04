/* ★§1758 寸法線：細く・点線を選べる・両端を矢印に
   ①下の欄に「線：実線／点線」「端：直角／矢印」 ②線が細い（書き出し 4200px の写真で 5px 以下・前は6px）
   ③点線を選んで引く＝線に切れ目がある（書き出しを画素で見る） ④矢印を選んで引く＝端に三角（太い）・直角の線は出ない
   ⑤数字の窓が出ている線で「実線」「直角」を押す＝その線が変わる・戻るで戻る ⑥スマホ横：ボタンが欄に収まる
   使い方: node _check/sunpo_sty.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ HTMLInputElement.prototype.click=function(){}; nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1600; const g=c.getContext('2d'); g.fillStyle='#808080'; g.fillRect(0,0,1600,1600); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const btn=await p.evaluate(()=>['[data-st="solid"]','[data-st="dash"]','[data-en="tick"]','[data-en="arrow"]'].map(s=>{ const e=document.querySelector('#osPn '+s); return !!e&&!!e.offsetParent; }));
  ok('①下の欄に 実線／点線／直角／矢印', btn.every(Boolean), btn);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }   /* ★§1764 写真は枠いっぱい（はみ出す）で開くので、写真全体が見える大きさにしてから測る */
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  const drawL=async(x0,x1,y,v)=>{ const A=await scr(x0,y), B=await scr(x1,y); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(120);
    await p.evaluate(v=>{ document.getElementById('osDimV').value=v; document.getElementById('osDimOk').click(); },String(v)); await p.waitForTimeout(80); };
  const clk=s=>p.evaluate(s=>{ const e=document.querySelector('#osPn '+s); if(e) e.click(); },s);
  await drawL(200,1400,400,3000);                 /* 実線・直角 */
  await clk('[data-st="dash"]'); await drawL(200,1400,800,3000);   /* 点線 */
  await clk('[data-st="solid"]'); await clk('[data-en="arrow"]'); await drawL(200,1400,1200,3000);   /* 矢印 */
  const ex=await p.evaluate(()=>new Promise(res=>{ const im=new Image(); im.onerror=()=>res({err:1}); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0);
    const D=g.getImageData(0,0,c.width,c.height).data, W=c.width, H=c.height, S=nnOsState(), L=S.dims, k=W/S.W;   /* 書き出しは長い辺が小さくなる＝写真の画素×k */
    const red=(x,y)=>{ x=Math.round(x); y=Math.round(y); if(x<0||y<0||x>=W||y>=H) return false; const i=(y*W+x)*4; return D[i]>170&&D[i+1]<120&&D[i+2]<120; };
    const yOf=i=>L[i].a.y*k, xA=i=>L[i].a.x*k;
    const thick=(x,y0)=>{ let n=0; for(let y=Math.round(y0)-30;y<=Math.round(y0)+30;y++) if(red(x,y)) n++; return n; };
    const gapsOf=i=>{ let g2=0, prev=null; for(let x=Math.round(xA(i)+200*k);x<=Math.round(xA(i)+1000*k);x++){ const y=yOf(i); let t=0; for(let yy=Math.round(y)-4;yy<=Math.round(y)+4;yy++){ const i=(yy*W+x)*4; t+=Math.max(0,Math.min(1,(D[i]-D[i+1])/210)); } const r=t>0.6; if(prev===true&&r===false) g2++; prev=r; } return g2; };
    res({W, k:+k.toFixed(3), sty:L.map(d=>[d.st,d.en]), th:+(()=>{ let t=0; const x=Math.round(xA(0)+600*k); for(let y=Math.round(yOf(0))-12;y<=Math.round(yOf(0))+12;y++){ const i=(y*W+x)*4; t+=Math.max(0,Math.min(1,(D[i]-D[i+1])/210)); } return t; })().toFixed(2), gaps:gapsOf(1), solidGaps:gapsOf(0), arrowIn:thick(xA(2)+6,yOf(2)), arrowTip:thick(xA(2)+1,yOf(2))}); }; im.src=nnOsExport(); }));
  ok('②線が細い（書き出し1600pxで太さ1.75px以下・前は約2px（赤の濃さの合計で測る））', ex.th>0.5&&ex.th<=1.75, ex);
  ok('③点線＝切れ目がある（実線は切れ目なし）', ex.sty[1][0]==='dash'&&ex.gaps>=10&&ex.solidGaps===0, ex);
  ok('④矢印＝端に三角（端から少し内側が太い）', ex.sty[2][1]==='arrow'&&ex.arrowIn>=4&&ex.arrowIn>ex.arrowTip, ex);
  /* ⑤ 3本目の数字を押して窓を出し、「直角」を押す */
  const L2=await scr(800,1200); await p.mouse.click(L2.x,L2.y-12); await p.waitForTimeout(150);
  const open=await p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
  await clk('[data-en="tick"]'); const e5=await p.evaluate(()=>nnOsState().dims[2].en);
  await p.evaluate(()=>document.getElementById('osDimOk').click()); await p.click('#osUndo'); await p.waitForTimeout(100);
  const e5u=await p.evaluate(()=>nnOsState().dims.map(d=>d.en));
  ok('⑤窓が出ている線で「直角」＝その線が直角に・戻るで矢印に戻る', open&&e5==='tick'&&e5u[2]==='arrow', {open,e5,e5u});
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_縦.png')});
  await p.setViewportSize({width:852,height:393}); await p.waitForTimeout(600);
  const e6=await p.evaluate(()=>{ const pn=document.getElementById('osPn').getBoundingClientRect(); const bs=[...document.querySelectorAll('#osPn button')].filter(x=>x.offsetParent);
    return {out:bs.filter(x=>{ const r=x.getBoundingClientRect(); return r.right>pn.right+0.5||r.left<pn.left-0.5||r.bottom>pn.bottom+0.5; }).map(x=>x.textContent.trim()||x.getAttribute('data-col')), ov:bs.filter(x=>x.scrollWidth>x.clientWidth+1).length}; });
  ok('⑥スマホ横：ボタンが欄に収まる', e6.out.length===0&&e6.ov===0, e6);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_横.png')});
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
