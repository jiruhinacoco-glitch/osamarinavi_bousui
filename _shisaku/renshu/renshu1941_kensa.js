/* §1941 見本：最初の練習（記録帳。?renshu=1）
   node _check/renshu1941.js [別のファイル]   SHOT=前置き で画面写しを残す
   出来上がりを測る：はじめる→現場の札→金額→「詳細」を実際に押す→中身の6つ→「写真」を実際に押す→説明→新規登録→おわる、まで通す。
   枠が本当にその部品の上にあるか（±6px）、吹き出しが画面からはみ出さないか、枠の外側は押せるか（詳細が実際に開く）を見る。 */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const P=process.argv[2]||'kirokucho_demo.html', SHOT=process.env.SHOT||'';
let ng=0; const out=(ok,t,d)=>{ if(!ok) ng++; console.log((ok?'○ ':'★NG ')+t+(d!==undefined?'  '+JSON.stringify(d):'')); };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const v of [{n:'スマホ',w:390,h:844,m:true},{n:'PC',w:1366,h:768,m:false}]){
    const c=await b.newContext({viewport:{width:v.w,height:v.h}, isMobile:v.m, hasTouch:v.m, deviceScaleFactor:SHOT?2:1}); const p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(e.message));
    await p.goto('http://localhost:8899/'+P+'?renshu=1',{waitUntil:'load'});
    const up=await p.waitForFunction(()=>document.getElementById('nnRsBub')&&window.nnRenshuState&&window.nnRenshuState.i===0,null,{timeout:8000}).then(()=>true,()=>false);
    out(up, v.n+' ①開くと練習の案内が出る'); if(!up){ await c.close(); continue; }
    if(!v.m){ const t=await p.evaluate(()=>document.querySelector('#nnRsBub .tx').textContent); await p.locator('#nnRsBub button.go').click(); await p.waitForTimeout(100);
      out(/スマホ/.test(t)&&await p.evaluate(()=>!document.getElementById('nnRsBub')), v.n+' ②PCでは「スマホ用です」と出て、とじるで消える（見本はスマホだけ）',t.slice(0,20)); await c.close(); continue; }
    const press=async()=>{ const g=p.locator('#nnRsBub button.go'); if(v.m) await g.tap(); else await g.click(); };
    const at=n=>p.waitForFunction(k=>window.nnRenshuState&&window.nnRenshuState.i===k&&(k===6||!!window.nnRenshuState.ring),n,{timeout:8000}).then(()=>true,()=>false);
    /* 枠と部品の位置を別々に読んで突き合わせる（部品はここで選び直す） */
    const meas=(sel,txt)=>p.evaluate(([sel,txt])=>{ const H=document.documentElement; let e=null;
      if(sel) e=document.querySelector(sel); else { e=[...document.querySelectorAll('#detail button,#detail a')].find(x=>x.getBoundingClientRect().height>20&&x.textContent.replace(/\s/g,'')==='写真'); if(e&&txt==='row') e=e.parentElement; }
      const r=e&&e.getBoundingClientRect(), g=document.getElementById('nnRsRing').getBoundingClientRect(), bb=document.getElementById('nnRsBub').getBoundingClientRect(), tx=document.querySelector('#nnRsBub .tx').textContent;
      const d=r?Math.max(Math.abs(g.left+4-r.left),Math.abs(g.top+4-r.top),Math.abs(g.right-4-r.right),Math.abs(g.bottom-4-r.bottom)):999;
      const ov=!(bb.right<g.left||bb.left>g.right||bb.bottom<g.top||bb.top>g.bottom);
      return {ずれ:Math.round(d), 中:bb.left>=0&&bb.right<=H.clientWidth+1&&bb.top>=0&&bb.bottom<=H.clientHeight+1, 重なる:ov, 見える:!!r&&r.top>=0&&r.bottom<=H.clientHeight+1, 文:tx.slice(0,14)}; },[sel,txt]);
    const good=m=>m.ずれ<=6&&m.中&&!m.重なる&&m.見える;
    await press(); let a=await at(1); let m=a?await meas('#list .pcard'):{}; out(a&&good(m), v.n+' ②「はじめる」で、現場の札に枠が付く',m); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_1.png'});
    await press(); a=await at(2); m=a?await meas('#list .pcard .sptb .r.rb'):{}; out(a&&good(m), v.n+' ③「次へ」で、金額の段に枠が付く',m); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_2.png'});
    await press(); a=await at(3); m=a?await meas('#list .pcard .spgo'):{}; const noNext=await p.evaluate(()=>!document.querySelector('#nnRsBub button.go')&&!!document.querySelector('#nnRsBub .do'));
    out(a&&good(m)&&noNext, v.n+' ④「詳細」に枠が付き、「次へ」ではなく「押してください」と出る',m); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_3.png'});
    const go=p.locator('#list .pcard .spgo').first(); if(v.m) await go.tap(); else await go.click();
    a=await at(4); const det=await p.evaluate(()=>document.getElementById('mainview').classList.contains('show-detail')); m=a?await meas('', 'row'):{};
    out(a&&det&&good(m), v.n+' ⑤枠の中の「詳細」を実際に押せて、現場が開き、6つの札の段に枠が移る',Object.assign({開いた:det},m)); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_4.png'});
    await press(); a=await at(5); m=a?await meas('', 'tab'):{}; out(a&&good(m), v.n+' ⑥「写真」に枠が付く',m);
    const tb=await p.evaluateHandle(()=>[...document.querySelectorAll('#detail button,#detail a')].find(x=>x.getBoundingClientRect().height>20&&x.textContent.replace(/\s/g,'')==='写真')); if(v.m) await tb.asElement().tap(); else await tb.asElement().click();
    a=await at(6); const mid=a?await p.evaluate(()=>{ const bb=document.getElementById('nnRsBub').getBoundingClientRect(), H=document.documentElement; return {枠なし:document.getElementById('nnRsRing').hidden, 中:bb.top>=0&&bb.bottom<=H.clientHeight+1}; }):{};
    out(a&&mid.枠なし&&mid.中, v.n+' ⑦「写真」を押すと、写真の説明へ進む',mid); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_5.png'});
    await press(); a=await at(7); m=a?await meas('.new-btn.newbig'):{}; out(a&&good(m), v.n+' ⑧最後は「新規登録」に枠が付く',m); if(SHOT&&v.m) await p.screenshot({path:SHOT+'_6.png'});
    await press(); await p.waitForTimeout(150);
    out(await p.evaluate(()=>!document.getElementById('nnRsBub')&&!document.getElementById('nnRsRing')&&!document.getElementById('nnRsDim'))&&er.length===0, v.n+' ⑨「おわる」で全部消える（エラーなし）',er.slice(0,2));
    await c.close();
  }
  /* やめる／ふつうに開いたときは出ない */
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await c.newPage();
  await p.goto('http://localhost:8899/'+P+'?renshu=1',{waitUntil:'load'}); await p.waitForSelector('#nnRsBub'); await p.locator('#nnRsBub button.q').tap(); await p.waitForTimeout(100);
  const q=await p.evaluate(()=>!document.getElementById('nnRsBub')&&!document.getElementById('nnRsRing')&&!document.getElementById('nnRsDim'));
  await p.goto('http://localhost:8899/'+P,{waitUntil:'load'}); await p.waitForTimeout(900);
  out(q&&await p.evaluate(()=>!document.getElementById('nnRsBub')), '⑩「やめる」で消える／ふつうに開いたときは出ない');
  await b.close(); console.log(ng?('★NG '+ng+'件'):'全部 ○'); process.exit(ng?1:0);
})();
