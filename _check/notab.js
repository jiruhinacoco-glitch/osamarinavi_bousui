/* §1804 タブ（ダッシュボード｜現場一覧）をやめて入口を分けた。
   使い方：node _check/notab.js [kirokucho のファイル名]   （http://localhost:8899 が要る）
   直す前のファイル（_before.html）では ★NG が出る。 */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs'), path=require('path');
const F=process.argv[2]||'kirokucho_demo.html', B='http://localhost:8899/';
let ng=0; const ok=(c,t,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+(x!==undefined?' → '+JSON.stringify(x):'')); } };
const st=pg=>pg.evaluate(()=>({v:document.body.dataset.nnview, ttl:document.querySelector('#nnHdr h1 .nnTtl').textContent.trim(),
  tabs:[...document.querySelectorAll('#viewtabs button')].filter(b=>b.getBoundingClientRect().height>0).length, th:Math.round(document.getElementById('viewtabs').getBoundingClientRect().height),
  list:document.getElementById('mainview').getBoundingClientRect().height>0, dash:document.getElementById('dashboard').getBoundingClientRect().height>0,
  over:[...document.querySelectorAll('#nnHdr > *')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0&&(r.right>document.documentElement.clientWidth+0.5||r.left<-0.5);}).map(e=>e.id||e.className)}));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const [nm,w,h,mob] of [['PC',1440,900,false],['スマホ縦',393,852,true],['スマホ縦(幅360)',360,780,true],['スマホ横',852,393,true]]){
    const cx=await b.newContext({viewport:{width:w,height:h},isMobile:mob,hasTouch:mob}); const pg=await cx.newPage();
    /* 現場記録帳から入る */
    await pg.goto(B+F+'?view=list'); await pg.waitForFunction(()=>document.querySelectorAll('#list .pcard').length>0,null,{timeout:15000}).catch(()=>{});
    let s=await st(pg);
    ok(s.tabs===0&&s.th===0, nm+' ①タブが出ていない（段の高さ0）', s);
    ok(s.v==='list'&&s.list&&!s.dash&&s.ttl==='現場記録帳', nm+' ②現場記録帳から入ると一覧・題字は「現場記録帳」', s);
    ok(s.over.length===0, nm+' ③一覧：上の帯のボタンが画面からはみ出さない', s.over);
    const hasBtn=await pg.evaluate(()=>{const e=document.getElementById('nnDashBtn'); return !!e&&e.getBoundingClientRect().width>0;});
    {   /* §1805 スマホ縦にも近道（絵だけの細いボタン） */
      ok(hasBtn, nm+' ④一覧に「ダッシュボードへ」の近道がある');
      if(hasBtn){ await pg.evaluate(()=>document.getElementById('nnDashBtn').click()); await pg.waitForFunction(()=>document.body.dataset.nnview==='dash'); s=await st(pg);
        ok(s.dash&&!s.list&&s.ttl==='ダッシュボード', nm+' ⑤近道でダッシュボードへ・題字は「ダッシュボード」', s);
        await pg.evaluate(()=>nnBack()); await pg.waitForTimeout(200); s=await st(pg);
        ok(s.v==='list'&&s.list, nm+' ⑥↩で入ってきた一覧へ戻る（ダッシュボードで止まらない）', s); }
    }
    await Promise.all([pg.waitForURL(/index\.html/,{timeout:8000}).catch(()=>{}), pg.evaluate(()=>nnBack())]);
    ok(/index\.html/.test(pg.url()), nm+' ⑦一覧から↩でホームへ（ダッシュボードを通らない）', pg.url());
    /* ホームの入口 */
    const ban=await pg.evaluate(()=>{const e=document.getElementById('nnDashBan'); if(!e) return null; const r=e.getBoundingClientRect(); return {w:Math.round(r.width), in:r.bottom<=document.documentElement.clientHeight&&r.right<=document.documentElement.clientWidth};});
    ok(ban&&ban.w>0&&ban.in, nm+' ⑧ホームに「ダッシュボード」の入口がある（画面の中）', ban);
    if(ban){ await Promise.all([pg.waitForURL(/kirokucho/,{timeout:8000}).catch(()=>{}), pg.evaluate(()=>document.getElementById('nnDashBan').click())]); }
    if(F!=='kirokucho_demo.html') await pg.goto(B+F+'?view=dash');
    await pg.waitForFunction(()=>document.querySelector('#dashboard .dpanel, #dashboard .kgrp'),null,{timeout:15000}).catch(()=>{});
    s=await st(pg);
    ok(s.v==='dash'&&s.dash&&!s.list&&s.ttl==='ダッシュボード'&&s.tabs===0, nm+' ⑨入口からダッシュボードが開く・タブなし', s);
    ok(s.over.length===0, nm+' ⑩ダッシュボード：上の帯のボタンが画面からはみ出さない', s.over);
    await pg.evaluate(()=>document.querySelector('.go-list-btn').click()); await pg.waitForTimeout(250); s=await st(pg);
    ok(s.v==='list'&&s.list, nm+' ⑪「個別の現場記録へ」で一覧へ', s);
    await pg.evaluate(()=>nnBack()); await pg.waitForTimeout(250); s=await st(pg);
    ok(s.v==='dash'&&s.dash, nm+' ⑫↩で入ってきたダッシュボードへ戻る', s);
    await pg.evaluate(()=>navGo('kiroku','現場記録帳')); await pg.waitForTimeout(250); s=await st(pg);
    ok(s.v==='list', nm+' ⑬ダッシュボードで下の「現場記録帳」を押すと一覧へ', s);
    await cx.close();
  }
  await b.close();
  /* 全ページの下のメニュー：現場記録帳の行き先は一覧 */
  const P='index kirokucho_demo zumen_sekisan genba_map_v36 hacchu kokkosho camera library shiyo_toroku yougo zairyo_toroku'.split(' ');
  const bad=P.filter(p=>!/kiroku:'\.\/kirokucho_demo\.html\?view=menu'/.test(fs.readFileSync(path.join(__dirname,'..',p+'.html'),'utf8')));
  ok(bad.length===0, '⑭全11ページ：下の「現場記録帳」の行き先が入口メニュー（?view=menu・§1840）', bad);
  console.log(ng?('★NG '+ng+' 件'):'すべて○'); process.exit(ng?1:0);
})();
