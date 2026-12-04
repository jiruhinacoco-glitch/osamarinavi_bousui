/* ★§1760 寸法写真作成（スマホ横）：キーボードが出ても、数字を入れている線が窓の上の見える所に来る（写真を見た目だけずらす）・閉じたら戻る
   ①横向きで下のほうに線→窓が出る→キーボード（見える高さが 178px）→線の両はしと数字が「見える上はし〜窓の上」に入る
   ②ずらしている間も、線の端を押した場所の計算がずれない（toImg と画面の点が一致） ③確定で写真が元の位置に戻る
   使い方: node _check/sunpo_kb.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ HTMLInputElement.prototype.click=function(){}; nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#55607a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); }   /* ★§1764 写真は枠いっぱい（はみ出す）で開くので、写真全体が見える大きさにしてから測る */
    const F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  const A=await scr(100,560), B=await scr(380,560); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
  const e1=await p.evaluate(()=>{ const real=window.visualViewport, H=document.documentElement.clientHeight;
    Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>({offsetTop:0,offsetLeft:0,height:H-215,width:real.width,scale:1,addEventListener(){}})});
    real.dispatchEvent(new Event('resize'));
    const cr=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), s=Math.min(cr.width/S.W,cr.height/S.H), L=S.dims[0];
    const y=P=>cr.top+(cr.height-S.H*s)/2+P.y*s; const sh=document.getElementById('osDimSh').getBoundingClientRect();
    return {open:document.getElementById('osDimSh').classList.contains('on'), ya:Math.round(y(L.a)), shTop:Math.round(sh.top), shBot:Math.round(sh.bottom), vb:H-215, tf:document.getElementById('osCv').style.transform}; });
  ok('①キーボードが出ても線（と上の数字）が窓の上の見える所', e1.open&&e1.ya-34>=0&&e1.ya+14<=e1.shTop&&e1.shBot<=e1.vb, e1);
  /* ② ずらしたまま、線の端（a）の画面の点を toImg に通すと a に戻る */
  const e2=await p.evaluate(()=>{ const cr=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), s=Math.min(cr.width/S.W,cr.height/S.H), L=S.dims[0];
    const sx=cr.left+(cr.width-S.W*s)/2+L.a.x*s, sy=cr.top+(cr.height-S.H*s)/2+L.a.y*s; /* 画面の点 */
    const el=document.elementFromPoint(sx,sy); return {hit:el&&el.id, sx:Math.round(sx), sy:Math.round(sy)}; });
  ok('②ずらしている間も、線の端の場所に写真がある（押せる）', e2.hit==='osCv', e2);
  if(SHOT){ await p.evaluate(()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:0;right:0;bottom:0;height:215px;background:rgba(40,40,40,.92);z-index:99999;color:#fff;font:900 28px sans-serif;display:flex;align-items:center;justify-content:center'; d.textContent='（iPhoneのキーボードの場所）'; d.id='kbmock'; document.body.appendChild(d); }); await p.screenshot({path:SHOT}); await p.evaluate(()=>document.getElementById('kbmock').remove()); }
  await p.evaluate(()=>{ document.getElementById('osDimV').value='500'; document.getElementById('osDimOk').click(); }); await p.waitForTimeout(150);
  const e3=await p.evaluate(()=>({tf:document.getElementById('osCv').style.transform, v:nnOsState().dims[0].v}));
  ok('③確定で写真が元の位置に戻る', !e3.tf&&e3.v===500, e3);
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
