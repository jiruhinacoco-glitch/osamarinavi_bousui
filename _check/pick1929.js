/* §1929 発注・仕様材料・図面積算の入口：記録帳・カメラの入口と同じデザイン仕様か
   ・説明の帯＝黒・1行 ・最初はどれも流れない ・選んだ看板だけ流れる
   ・スマホ：1回目に押す＝選ぶ（進まない）／もう一度＝進む ・パソコン：マウスを置く＝選ぶ／押せば1回で進む
   ・発注・仕様材料には「用途」ボタン（押すと窓。看板は進まない）
   使い方：node _check/pick1929.js [hacchu の別ファイル名]   ※ http://localhost:8899 が要る */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const alt=process.argv[2];
const PG=[['hacchu',alt||'hacchu.html','#nnPick .nnPk',true],['shiyo_toroku','shiyo_toroku.html','#nnPick .nnPk',true],['zumen_sekisan','zumen_sekisan.html','#nnZMenu .zmPick .zmPk',false]];
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const ph of [1,0]) for(const [nm,file,CS,yoto] of PG){ const tag=nm+(ph?'／スマホ':'／PC');
    const c=await b.newContext(ph?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
    const p=await c.newPage(); await p.goto('http://localhost:8899/'+file,{waitUntil:'load'}); await p.waitForSelector(CS,{state:'visible'}); await p.waitForTimeout(600);
    const st=()=>p.evaluate(CS=>[...document.querySelectorAll(CS)].map(k=>{ const s=k.querySelector('small'), cs=getComputedStyle(s), t=s.querySelector('.nnTlp'), r=k.getBoundingClientRect();
      return {bg:cs.backgroundColor, h:s.getBoundingClientRect().height, lh:parseFloat(cs.lineHeight), sel:k.classList.contains('sel'), run:!!t&&getComputedStyle(t).animationName==='nnTlp', vis:r.width>0&&r.height>0&&!!k.offsetParent}; }),CS);
    let s=await st();
    ok(s.every(x=>x.bg==='rgb(17, 17, 17)'),tag+'：説明の帯が黒（'+s[0].bg+'）');
    ok(s.every(x=>x.h<x.lh*1.5),tag+'：説明は1行');
    ok(s.every(x=>!x.run&&!x.sel),tag+'：最初はどれも流れていない');
    if(yoto){ const n=await p.locator(CS+' .nnYoto').count(); ok(n===s.length,tag+'：用途ボタンが看板ごとにある（'+n+'）');
      if(n){ const hit=await p.evaluate(CS=>{ const k=document.querySelector(CS), y=k.querySelector('.nnYoto').getBoundingClientRect(), t=k.querySelector('.pkT').getBoundingClientRect(), i=k.querySelector('.pkIc').getBoundingClientRect(), sm=k.querySelector('small').getBoundingClientRect();
          return y.top<t.bottom-1&&y.left<t.right&&y.right>t.left || y.left<i.right-1&&y.top<i.bottom || y.bottom>sm.top+1; },CS);
        ok(!hit,tag+'：用途ボタンが題名・絵・帯に重ならない');
        await p.locator(CS+' .nnYoto').first().click(); await p.waitForTimeout(300);
        const w=await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return !!w&&!w.hidden&&w.querySelector('.bx').getBoundingClientRect().height>40; });   /* §1932 hidden でないだけでは足りない（入口の「ほかを隠す」指定で見えていなかった）→ 実際の大きさで見る */ s=await st();
        ok(w&&s[0].vis&&(!ph||!s[0].sel),tag+'：用途を押すと窓が出て、看板は進まない'+(ph?'（選びもしない）':''));   /* PC はマウスを置いた時点で選ばれるのが正しい */
        await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); if(w) w.hidden=true; }); } }
    const k0=p.locator(CS).first();
    if(ph){ await k0.click({position:{x:200,y:20}}); await p.waitForTimeout(400); s=await st();
      ok(s[0].vis&&s[0].sel&&s[0].run&&s.slice(1).every(x=>!x.run),tag+'：1回目に押すと選ぶだけ（進まない）・その看板だけ流れる');
      await k0.click({position:{x:200,y:20}}); await p.waitForFunction(CS=>{ const k=document.querySelector(CS); return !k||!k.offsetParent||k.getBoundingClientRect().height===0; },CS,{timeout:4000}).then(()=>ok(true,tag+'：もう一度押すと進む'),()=>ok(false,tag+'：もう一度押すと進む'));
    }else{ await k0.hover({position:{x:300,y:20}}); await p.waitForTimeout(400); s=await st();
      ok(s[0].sel&&s[0].run&&s.slice(1).every(x=>!x.run),tag+'：マウスを置くとその看板だけ流れる');
      await k0.click({position:{x:300,y:20}}); await p.waitForFunction(CS=>{ const k=document.querySelector(CS); return !k||!k.offsetParent||k.getBoundingClientRect().height===0; },CS,{timeout:4000}).then(()=>ok(true,tag+'：1回押すと進む'),()=>ok(false,tag+'：1回押すと進む')); }
    await c.close(); }
  await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
