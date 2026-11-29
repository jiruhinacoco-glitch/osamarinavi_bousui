/* 図面・積算：①図面／②割付／③断面／④3D の4つのタブで、
   画面にあるボタンを片っぱしから押してもJSエラーが出ないか。
   ★押すたびに「いま画面にあるボタン」を取り直すこと（まとめて集めると古いボタンを押してしまう）。
   使い方: node _check/deepzu.js   （先に python3 -m http.server 8899 を立てる） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1500,height:950},serviceWorkers:'block'})).newPage();   /* ★§1580 サービスワーカーを切る（ページ移動の止めがすり抜けないように） */
const errs=[]; p.on('pageerror',e=>errs.push((e&&e.stack?e.stack:String(e)).split('\n').slice(0,2).join(' | ').slice(0,200)));
p.on('dialog',d=>d.dismiss().catch(()=>{}));
await p.goto('http://localhost:8899/zumen_sekisan.html',{waitUntil:'load'});
await p.evaluate(()=>{try{nnZMenuClose()}catch(_){}}); await p.waitForTimeout(900);
/* ★2026-11-29（§1580）ボタンの中に、ほかのページへ移るもの（3Dの「▶工程ごとに見る：作り方を登録する」→ 仕様・材料）がある。
   押すとページが入れ替わり検査ごと止まっていた（Execution context was destroyed）。ページ移動の共通の入口 nnGoPage を、
   検査の中だけ「移らずに記録する」に差し替える（製品は変えない）。※移動を遮断すると「表示できません」の画面に変わるので使わない */
let navs=[];
const r=await p.evaluate(async()=>{
  const ow=window.open; window.open=()=>({document:{open(){},write(){},close(){}},focus(){},print(){},close(){}});
  const og=window.nnGoPage; window.__navs=[]; window.nnGoPage=function(u){ window.__navs.push(String(u).split('/').pop()); };
  const skip=/全削除|すべて消|消去|リセット|保存|開く/;
  // サンプル形状で中身を用意
  try{ loadSample&&loadSample(); }catch(e){}
  await new Promise(s=>setTimeout(s,400));
  let n=0; const seen=new Set(); const log=[];
  for(const t of ['zu','wf','sec','d3']){   /* ★§1580 タブの名前は wf（割付）・sec（断面）。前の 'wari'・'sect' は無いタブだった */
    try{ setTab(t); }catch(e){ log.push(t+':'+e.message); continue; }
    await new Promise(s=>setTimeout(s, t==='d3'?3000:400));
    /* ★§1580 ツールバーはタブ式（描く・選択する・加工する…）になり、一度に見えるボタンが減った。ツールバーのタブも順に開いて押す */
    const cats=[...document.querySelectorAll('.tbtab')].map(e=>e.dataset.c);
    for(const cat of (cats.length?cats:[null])){
    if(cat){ try{ const tb=document.querySelector('.tbtab[data-c="'+cat+'"]'); if(tb&&tb.offsetParent) tb.click(); }catch(_){} await new Promise(s=>setTimeout(s,120)); }
    for(let i=0;i<70;i++){
      const btns=[...document.querySelectorAll('button')]
        .filter(x=>x.offsetParent!==null && !skip.test(x.textContent||''));
      const x=btns[i]; if(!x)break;
      const key=t+'|'+(cat||'')+'|'+(x.id||'')+'|'+(x.textContent||'').trim().slice(0,8);
      if(seen.has(key))continue; seen.add(key);
      window.__last=key; try{ sessionStorage.setItem('__deepzu_last',key); }catch(_){}
      try{ x.click(); n++; }catch(e){ log.push(key+':'+e.message); }
      await new Promise(s=>setTimeout(s,45));
      // 開いたパネル・小窓は閉じる
      try{ if(window.nnZMenuClose) nnZMenuClose(); }catch(e){}
      if(typeof tab!=='undefined' && tab!==t){ try{ setTab(t); }catch(e){} await new Promise(s=>setTimeout(s,150)); }
    }
    }
  }
  window.open=ow; window.nnGoPage=og;
  return {pressed:n, log:log.slice(0,6), last:window.__last, navs:window.__navs};
});
const bad=[...new Set(errs.filter(e=>!/favicon|404/.test(e)))];
let ng=0; const NGM=[];
navs=r.navs||[];
console.log('     押したボタン '+r.pressed+'個'+(navs.length?'（ページ移動を止めた: '+[...new Set(navs)].join(',')+'）':''));
if(r.pressed<200){ console.log('★NG 押せた数が少ない（'+r.pressed+'個）'); ng++; NGM.push('押せた数が少ない('+r.pressed+')'); }
else console.log('○   4つのタブで十分な数を押せた ('+r.pressed+'個)');
if(r.log.length){ console.log('★NG 押せなかったボタン: '+r.log.join(' / ')); ng++; NGM.push('押せなかった: '+r.log.slice(0,3).join(' / ')); }
if(bad.length){ console.log('★NG JSエラー\n     '+bad.slice(0,8).join('\n     ')); ng++; NGM.push('JSエラー: '+bad[0].slice(0,80)); }
else console.log('○   JSエラーなし');
console.log(ng?('\n★NG '+ng+'件  '+NGM.join('  ／  ')):'\n全部○');
await b.close(); process.exit(ng?1:0);})();
