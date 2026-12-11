/* §1939 見回す写真（360度・パノラマ）の試作
   node _check/pano1939.js [別のファイル]   SHOT=前置き で画面写しを残す
   ①見本が開いて絵が出る ②なぞると向きが変わり、絵も変わる ③ぐるっと1周して戻る ④全体図の黄色い枠 ⑤とじる
   ⑥写真を大きく見る画面：横長の写真にだけ「360° 見回す」が出る ⑦貼り方の決め方（2:1＝全周／横長＝筒／ふつうの写真＝出さない） */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const P=process.argv[2]||'kirokucho_demo.html', SHOT=process.env.SHOT||'';
let ng=0; const out=(ok,t,d)=>{ if(!ok) ng++; console.log((ok?'○ ':'★NG ')+t+(d!==undefined?'  '+JSON.stringify(d):'')); };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const v of [{n:'PC',w:1366,h:768,m:false},{n:'スマホ',w:390,h:844,m:true}]){
    const c=await b.newContext({viewport:{width:v.w,height:v.h}, isMobile:v.m, hasTouch:v.m, deviceScaleFactor:SHOT?2:1}); const p=await c.newPage();
    await p.goto('http://localhost:8899/'+P+'?pano=1',{waitUntil:'load'});
    const ok=await p.waitForFunction(()=>window.nnPanoState&&window.nnPanoState.ready,null,{timeout:15000}).then(()=>true,()=>false);
    if(!ok){ out(false,v.n+' ①見本が開く',await p.evaluate(()=>({has:typeof window.nnPanoOpen, st:window.nnPanoState||null}))); await c.close(); continue; }
    await p.waitForTimeout(150);
    /* 絵のまん中1列の色を読む（空色だけ・1色だけなら絵が出ていない） */
    const col=()=>p.evaluate(()=>{ const cv=document.querySelector('#nnPano canvas.gl'), gl=cv.getContext('webgl'), w=cv.width, h=cv.height, a=new Uint8Array(4), o=[];
      for(let i=1;i<10;i++){ gl.readPixels(Math.round(w*i/10),Math.round(h/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a); o.push(a[0]+','+a[1]+','+a[2]); }
      for(let i=1;i<6;i++){ gl.readPixels(Math.round(w/2),Math.round(h*i/6),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a); o.push(a[0]+','+a[1]+','+a[2]); } return o; });
    await p.waitForFunction(()=>{ const cv=document.querySelector('#nnPano canvas.gl'); return cv&&cv.width>10; });
    const c0=await col(), r0=await p.evaluate(()=>{ const o=document.getElementById('nnPano').getBoundingClientRect(), H=document.documentElement; return {w:Math.round(o.width),h:Math.round(o.height),cw:H.clientWidth,ch:H.clientHeight,full:window.nnPanoState.kind.full}; });
    out(new Set(c0).size>=3&&r0.full&&r0.w>=r0.cw-1&&r0.h>=r0.ch-1, v.n+' ①見本が画面いっぱいに開いて、絵が出る（全周として貼る）',{色の種類:new Set(c0).size,r0});
    if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'_a.png'});
    /* なぞる */
    const y0=await p.evaluate(()=>window.nnPanoState.yaw), mx=v.w/2, my=v.h*0.35;
    await p.mouse.move(mx,my); await p.mouse.down(); await p.mouse.move(mx-120,my+30,{steps:6}); await p.mouse.up(); await p.waitForTimeout(120);
    const s1=await p.evaluate(()=>({yaw:window.nnPanoState.yaw,pit:window.nnPanoState.pit})), c1=await col();
    /* 動く角度を別に計算：なぞった幅÷画面の幅×横に見えている角度（長い辺が95度） */
    const tx=Math.tan(95*Math.PI/360)*v.w/Math.max(v.w,v.h), ex=120/v.w*2*Math.atan(tx);
    out(Math.abs((s1.yaw-y0)-ex)<ex*0.12&&s1.pit>0.02&&c1.join('|')!==c0.join('|'), v.n+' ②左へなぞると、なぞった分だけ右を向き、絵も変わる',{yaw:+s1.yaw.toFixed(3),見込み:+ex.toFixed(3),pit:+s1.pit.toFixed(2)});
    if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'_b.png'});
    /* 1周 */
    const c2=await p.evaluate(()=>{ const S=window.nnPanoState; S.yaw=0.3; S.pit=0; return 0; });
    await p.mouse.move(mx,my); await p.mouse.down(); await p.mouse.move(mx-1,my); await p.mouse.up(); await p.waitForTimeout(120); const ca=await col();
    await p.evaluate(()=>{ const S=window.nnPanoState; S.yaw=0.3+Math.PI*2; }); await p.mouse.move(mx,my); await p.mouse.down(); await p.mouse.move(mx+1,my); await p.mouse.up(); await p.waitForTimeout(120); const cb=await col();
    const near=ca.filter((x,i)=>{ const A=x.split(',').map(Number), B=cb[i].split(',').map(Number); return Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1])+Math.abs(A[2]-B[2])<40; }).length;
    out(near>=ca.length-2, v.n+' ③ぐるっと1周すると同じ景色に戻る',{同じ点:near+'/'+ca.length});
    /* 全体図 */
    const mi=await p.evaluate(()=>{ const m=document.querySelector('#nnPano .mini'), r=m.getBoundingClientRect(), d=m.getContext('2d').getImageData(0,0,m.width,m.height).data; let y=0; for(let i=0;i<d.length;i+=4){ if(d[i]>235&&d[i+1]>170&&d[i+1]<225&&d[i+2]<90) y++; }
      const cl=document.querySelector('#nnPano .cl').getBoundingClientRect(), H=document.documentElement; return {w:Math.round(r.width),h:Math.round(r.height),黄:y,inW:r.left>=0&&r.right<=H.clientWidth+1&&r.bottom<=H.clientHeight+1,clh:Math.round(cl.height),clIn:cl.right<=H.clientWidth+1&&cl.top>=0}; });
    out(mi.黄>80&&mi.inW&&mi.w>=150&&mi.clIn&&mi.clh>=34, v.n+' ④下に全体図と黄色い枠が出て、はみ出さない',mi);
    const mr=await p.evaluate(()=>{ const r=document.querySelector('#nnPano .mini').getBoundingClientRect(); return {x:r.left+r.width*0.25,y:r.top+r.height*0.5}; });
    await p.mouse.click(mr.x,mr.y); await p.waitForTimeout(100);
    const ym=await p.evaluate(()=>window.nnPanoState.yaw); out(Math.abs(ym-(-Math.PI/2))<0.15, v.n+' ④b 全体図を押すと、そこを向く',{yaw:+ym.toFixed(2)});
    await p.locator('#nnPano .cl').click(); out(await p.evaluate(()=>!document.getElementById('nnPano')), v.n+' ⑤とじるで消える');
    /* 写真を大きく見る画面 */
    const bt=async(url)=>{ await p.evaluate(u=>window.nnPhotoView({name:'検査',files:[]},[{url:u,name:'a'}],0),url);
      await p.waitForFunction(()=>{ const i=document.querySelector('#nnPhotoBig > img'); return i&&i.complete&&i.naturalWidth>0; }); await p.waitForTimeout(80);
      return p.evaluate(()=>{ const x=document.querySelector('#nnPhotoBig .p360'); return !!x&&!x.hidden&&x.getBoundingClientRect().height>20; }); };
    const w1=await bt('./icons/pano_mihon.jpg'); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_'+v.w+'_c.png'});
    await p.locator('#nnPhotoBig .p360').click().catch(()=>{}); const op=await p.waitForFunction(()=>window.nnPanoState&&window.nnPanoState.ready&&document.getElementById('nnPano'),null,{timeout:8000}).then(()=>true,()=>false);
    const still=await p.evaluate(()=>!!document.getElementById('nnPhotoBig')); await p.keyboard.press('Escape'); const aft=await p.evaluate(()=>({pano:!!document.getElementById('nnPano'),big:!!document.getElementById('nnPhotoBig')}));
    const w2=await bt('./icons/yoto_daicho_1.png');
    out(w1&&op&&still&&!aft.pano&&aft.big&&!w2, v.n+' ⑥横長の写真にだけ「360° 見回す」が出て、押すと開く（Escは見回す画面だけ閉じる）',{横長:w1,開く:op,元の画面が残る:still,aft,ふつうの写真:w2});
    await c.close();
  }
  const c=await b.newContext(); const p=await c.newPage(); await p.goto('http://localhost:8899/'+P,{waitUntil:'load'});
  const k=await p.evaluate(()=>{ const f=window.nnPanoKind, d=x=>x?{full:x.full,deg:Math.round(x.HA*180/Math.PI)}:null; return [d(f(5760,2880)),d(f(16000,3900)),d(f(4032,3024)),d(f(1920,1080)),d(f(8000,3900))]; });
  /* 筒の横の角度を別に計算：横たて比×2×tan(27°)。16000×3900 → 約239.7度 */
  const e1=Math.round((16000/3900)*2*Math.tan(27*Math.PI/180)*180/Math.PI), e2=Math.round((8000/3900)*2*Math.tan(27*Math.PI/180)*180/Math.PI);
  out(k[0]&&k[0].full&&k[0].deg===360&&k[1]&&!k[1].full&&k[1].deg===e1&&k[2]===null&&k[3]===null&&k[4]&&k[4].full, '⑦貼り方：2:1＝全周／iPhoneのパノラマ＝筒（約'+e1+'度）／ふつうの写真＝出さない',k);
  await b.close(); console.log(ng?('★NG '+ng+'件'):'全部 ○'); process.exit(ng?1:0);
})();
