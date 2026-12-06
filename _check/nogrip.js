/* §1817 「つかんで移動」のつまみは、どのページのどの窓にも出ない。窓の地をつかめば動く。
   使い方：node _check/nogrip.js [nn_dragwin.js の代わりのファイル]（省略＝本物） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs'); const ALT=process.argv[2]||'';
let ng=0; const ok=(n,c,d)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+n+'  '+(d===undefined?'':JSON.stringify(d))); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const pg of ['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku']){
    const p=await b.newPage({viewport:{width:1440,height:830}});
    if(ALT) await p.route('**/nn_dragwin.js*',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync(ALT,'utf8')}));
    await p.goto('http://localhost:8899/'+pg+'.html'); await p.waitForTimeout(1200);
    /* 検査用の窓：画面いっぱいの半透明の幕＋まん中の箱（どのページでも同じ条件で試す） */
    await p.evaluate(()=>{ const k=document.getElementById('nnPick'); if(k) k.remove(); });   /* 発注・仕様登録は開いた直後に選ぶ窓（#nnPick）が出ていて、検査用の窓への操作を横取りする */
    await p.evaluate(()=>{ const v=document.createElement('div'); v.id='tVeil'; v.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.4);display:block !important;';   /* 発注・仕様登録は body 直下の知らない箱を隠す決まりがある → 必ず見せる */ const x=document.createElement('div'); x.id='tBox'; x.style.cssText='position:absolute;left:400px;top:200px;width:300px;height:200px;background:#fff;'; x.textContent='検査'; v.appendChild(x); document.body.appendChild(v); });
    await p.waitForTimeout(150);
    const r0=await p.evaluate(()=>{ const r=document.getElementById('tBox').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height}; });
    await p.mouse.move(r0.x+r0.w/2,r0.y+r0.h/2); await p.mouse.down(); await p.mouse.move(r0.x+r0.w/2+40,r0.y+r0.h/2+30,{steps:4}); await p.mouse.move(r0.x+r0.w/2+100,r0.y+r0.h/2+60,{steps:4}); await p.mouse.up(); await p.waitForTimeout(150);
    const o=await p.evaluate(()=>{ const r=document.getElementById('tBox').getBoundingClientRect(); return {x:r.left,y:r.top,grip:document.querySelectorAll('[data-nngrip="1"]').length, txt:/つかんで移動/.test(document.body.innerText)}; });
    const k=r0.w/300;   /* 表示倍率 */
    ok(pg+'：つまみが出ない・窓の地をつかむと指と同じだけ動く', o.grip===0&&!o.txt&&Math.abs((o.x-r0.x)-100)<=3&&Math.abs((o.y-r0.y)-60)<=3, {grip:o.grip,dx:Math.round(o.x-r0.x),dy:Math.round(o.y-r0.y)});
    await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
