const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const p=await b.newPage({viewport:{width:1600,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(1800);
  await p.evaluate(()=>showView('list')); await p.waitForTimeout(900);
  /* 進行度がカードの枠内にあるか */
  const pr=await p.evaluate(()=>{
    const Z=window.nnPZ||1, c=document.querySelector('#list .pcard');
    const g=e=>{const b=e.getBoundingClientRect();return{t:b.top/Z,b:b.bottom/Z,l:b.left/Z,r:b.right/Z};};
    /* ★2026-08-24y 進行度バーは §130（2026-08-17a）で写真の列（.pcol）から
   本文の中（.rprog）へ移った。古い場所を見ていて丸ごと落ちていた。 */
const bar=[...c.querySelectorAll('.pcx .pcxprog, .rprog .pprog, .pprog, .pexn .pexbar, .ybar')].find(e=>e.offsetParent&&e.getBoundingClientRect().width>0)||c.querySelector('.pprog'), card=g(c);   /* ★2026-11-15 2列のカードは左下の「進捗」の棒（.pexn .pexbar）が見える＝見えている棒を測る */   /* ★2026-11-03 PCは表の中の進行度（.pcxprog §1022） */
    const gb=g(bar);
    return {inside: gb.b<=card.b+1 && gb.t>=card.t && gb.l>=card.l && gb.r<=card.r+1,
      barW:Math.round(gb.r-gb.l), pvText:(bar.querySelector('.pv,.pxt')||{}).textContent};
  });
  ok('進行度バーはカードの枠内・写真の列の幅', pr.inside, JSON.stringify(pr));
  /* 契約（材工）のその場編集 */
  await p.locator('#list .pcard [data-f="kbn"] >> visible=true').first().click(/* ★2026-11-03 PCのカードは表（.pcx §1022）に作り直した */); await p.waitForTimeout(300);
  ok('契約はタップでプルダウン', await p.evaluate(()=>!![...document.querySelectorAll('#list .pcard [data-f="kbn"] select')].find(e=>e.offsetParent)));
  const opts=await p.evaluate(()=>[...document.querySelectorAll('#list .pcard [data-f="kbn"] select option')].map(o=>o.value).join(','));
  ok('選択肢＝材工・材のみ・工のみ', opts==='材工,材のみ,工のみ', opts);
  await p.evaluate(()=>{const s=[...document.querySelectorAll('#list .pcard [data-f="kbn"] select')].find(e=>e.offsetParent); s.value='工のみ';
    s.dispatchEvent(new Event('change'));});
  await p.waitForTimeout(500);
  ok('選ぶと反映される', await p.evaluate(()=>/工のみ|手間/.test([...document.querySelectorAll('#list .pcard [data-f="kbn"]')].find(e=>e.offsetParent).textContent)   /* ★表では「工のみ」を「手間」と出す（本人の指示 11-01） */));
  /* 長い名前を入れると文字が縮む（枠からあふれない） */
  const fit=await p.evaluate(async()=>{
    const c=document.querySelector('#list .pcard');
    const p0=props.find(x=>x.id===+c.dataset.pid);
    p0.name='いあああアイコンアイコンアイコンアイコンアイコンアむむむむむむむむむむむイコンアイコンアイコン検証用の長い名前';
    render(); await new Promise(r=>setTimeout(r,600));
    if(window.nnTtlFitAll)nnTtlFitAll();
    const t=document.querySelector('#list .pcard .ebox.ttl');
    const h=document.querySelector('#list .pcard .rhead');
    return {fs:getComputedStyle(t).fontSize, cut:t.scrollWidth>t.clientWidth+1,
      half: t.getBoundingClientRect().width <= h.getBoundingClientRect().width*0.5+2,
      oneLine: t.getBoundingClientRect().height < parseFloat(getComputedStyle(t).lineHeight)*1.6};
  });
  ok('長い名前が欠けずに全部入る',
     !fit.cut, JSON.stringify(fit));   /* ★2026-11-03 PCは工事名の枠が行いっぱい・長い名前は2行に折り返す（§1023）＝欠けないことだけ見る */
  ok('JSエラーなし', errs.length===0, errs.join(' / '));
  console.log(R.join('\n'));
  await b.close();
})();
