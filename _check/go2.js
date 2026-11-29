/* ★2026-08-17a 詳細へは「詳細」ボタンからだけ（2回タップの移動は廃止） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const M=process.argv[2]||'pc';
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const p=await b.newPage(M==='pc'?{viewport:{width:1600,height:900}}
    :{viewport:{width:393,height:852},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  if(M!=='pc')await p.addInitScript(()=>{try{Object.defineProperty(screen,'width',{get:()=>393});Object.defineProperty(screen,'height',{get:()=>852});}catch(e){}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(2000);
  await p.evaluate(()=>showView('list'));
  /* ★2026-11-29（§1584）一覧は開いてから札を順に描く（PC 1600 で約1秒）。0.9秒の決め打ちでは「詳細」ボタンが まだ 0×0 のことがあった。出るまで条件で待つ */
  /* ★§1584 PC の広い画面は札が「横長4段」（§1350）で、詳細ボタンは右はしの別の部品（古い .pgo は隠れている）。札の中で見えている「詳細」を探す */
  await p.waitForFunction(()=>{ const c=document.querySelector('#list .pcard'); return !!c&&[...c.querySelectorAll('button')].some(x=>x.offsetWidth>0&&x.textContent.trim()==='詳細'); },null,{timeout:15000});
  const inDetail=()=>p.evaluate(()=>document.getElementById('mainview').classList.contains('show-detail'));
  /* 何も無い場所（日付）を2回タップしても移動しない */
  const pos=await p.evaluate(()=>{const e=document.querySelector('#list .pcard .pdate');
    const r=e.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2};});
  await p.mouse.click(pos.x,pos.y); await p.waitForTimeout(300);
  ok('1回タップ＝選ばれる（黄色）', await p.evaluate(()=>document.querySelector('#list .pcard').classList.contains('sel')));
  await p.mouse.click(pos.x,pos.y); await p.waitForTimeout(500);
  ok('2回タップしても詳細へ移動しない', !(await inDetail()));
  await p.mouse.click(pos.x,pos.y); await p.mouse.click(pos.x,pos.y); await p.waitForTimeout(500);
  ok('何度タップしても移動しない', !(await inDetail()));
  /* 「詳細」ボタンで移動する */
  const bp=await p.evaluate(()=>{const e=[...document.querySelector('#list .pcard').querySelectorAll('button')].find(x=>x.offsetWidth>0&&x.textContent.trim()==='詳細');
    const r=e.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width/(window.nnPZ||1), h:r.height/(window.nnPZ||1)};});
  /* ★§1584 本人「詳細ボタンがデカすぎ」（§969・11-01m）で小さくした。PC は高さ30px以上のまま、スマホは押せる大きさ（高さ20px以上）を見る */
  const hMin=(M==='pc')?30:20;
  ok('④詳細ボタンは押しやすい大きさ（幅60px・高さ'+hMin+'px以上）', bp.w>=60&&bp.h>=hMin, Math.round(bp.w)+'x'+Math.round(bp.h));
  /* ★2026-11-29（§1584）PC は「詳細」で同じブラウザの新しいタブに詳細を開く（2026-11-18r 本人の指示・nnGoDetail）。元のタブは一覧のまま。
     PC は新しいタブが ?open=物件 で開いて詳細が出るか、スマホは同じ画面で詳細へ移るかを見る */
  if(M==='pc'){
    const pid=await p.evaluate(()=>+document.querySelector('#list .pcard').getAttribute('data-pid')||null);
    const [np]=await Promise.all([p.context().waitForEvent('page',{timeout:10000}).catch(()=>null), p.mouse.click(bp.x,bp.y)]);
    let shown=false, url='';
    if(np){ url=np.url(); try{ await np.waitForFunction(()=>{ const d=document.getElementById('detail'); return !!d&&getComputedStyle(d).display!=='none'&&d.getBoundingClientRect().height>100; },null,{timeout:15000}); shown=true; }catch(_){} }
    ok('⑦「詳細」ボタンで新しいタブに その物件の詳細が開く', !!np&&/[?&]open=/.test(url)&&shown, JSON.stringify({url:url.split('/').pop(), shown, pid}));
  } else {
    await p.mouse.click(bp.x,bp.y); await p.waitForTimeout(700);
    ok('⑦「詳細」ボタンで詳細ページへ移る', await inDetail());
  }
  ok('JSエラーなし', errs.length===0, errs.join(' / '));
  console.log('['+M+']'); console.log(R.join('\n'));
  await b.close();
})();
