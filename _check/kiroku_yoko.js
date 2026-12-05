/* §1797 現場記録帳：スマホ横向きの入口（ボタンが長すぎ・余白だらけ・数字が見切れる）と、通信中の帯が巨大
   使い方：node _check/kiroku_yoko.js [kirokucho_demo.html]   （http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html', SHOT=process.argv[3]||'';
let ng=0; const ok=(c,t)=>{ console.log((c?'○ ':'★NG ')+t); if(!c) ng++; };
const TR='<div class="rw"><i></i><b>通</b><b>信</b><b>中</b><em>42%</em></div><div class="bar"><i style="width:42%"></i></div>';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const open=async vp=>{ const p=await b.newPage({viewport:vp,deviceScaleFactor:SHOT?2:1,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+F); await p.waitForFunction(()=>document.querySelector('#dashboard .nn-dnav button')); await p.waitForTimeout(800); return p; };
  const tr=p=>p.evaluate(h=>{ const e=document.createElement('div'); e.id='nnTrans'; e.innerHTML=h; document.documentElement.appendChild(e); const r=e.getBoundingClientRect(); return {w:r.width,h:r.height}; },TR);
  /* 横向き */
  let p=await open({width:852,height:393});
  let m=await p.evaluate(()=>{ const q=s=>document.querySelector(s), R=e=>e.getBoundingClientRect();
    const bs=[...document.querySelectorAll('#dashboard .nn-dnav button')].map(R);
    const st=R(q('#dashboard .stbar')), nav=R(q('#dashboard .nn-dnav'));
    const bn=[...document.querySelectorAll('body *')].filter(e=>getComputedStyle(e).position==='fixed'&&R(e).bottom>=document.documentElement.clientHeight-2&&R(e).width>400&&R(e).height<120).map(e=>R(e).top).sort((a,b)=>a-b)[0];
    const pan=[...document.querySelectorAll('#dashboard .nn-dnav-wrap > *')].filter(e=>!e.classList.contains('nn-dnav')&&R(e).width>0)[0];
    const pr=pan?R(pan):null;
    return {bw:Math.max(...bs.map(r=>r.width)), sth:st.height, navR:nav.right, navB:nav.bottom, bn:bn, px:pr?pr.left:-1, pt:pr?pr.top:-1, sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth}; });
  ok(m.bw<=130,'①横向き：入口のボタンは長すぎない（いちばん長い幅 '+Math.round(m.bw)+'px ≦130）');
  ok(m.sth<=40,'②横向き：絞り込みと期間が1段に収まる（高さ '+Math.round(m.sth)+'px ≦40）');
  ok(m.px>=m.navR-1 && m.pt<200,'③横向き：数字の箱はボタンの右に並び、開いてすぐ見える（左 '+Math.round(m.px)+'／上 '+Math.round(m.pt)+'）');
  ok(m.sw<=m.cw+1,'④横向き：横にはみ出さない（'+m.sw+'／'+m.cw+'）');
  let t=await tr(p);
  ok(t.h<=56 && t.w<=230,'⑤横向き：通信中の帯は大きすぎない（'+Math.round(t.w)+'×'+Math.round(t.h)+'）');
  if(SHOT) await p.screenshot({path:SHOT});
  await p.close();
  /* 縦向きは今までどおり */
  p=await open({width:393,height:852});
  m=await p.evaluate(()=>{ const n=document.querySelector('#dashboard .nn-dnav'); return {cols:getComputedStyle(n).gridTemplateColumns.split(' ').length, pos:getComputedStyle(n).position}; });
  ok(m.cols===3 && m.pos!=='sticky','⑥縦向き：入口は今までどおり3列（'+m.cols+'列）');
  t=await tr(p);
  ok(t.h>=38 && t.h<=56 && t.w<=230,'⑦縦向き：通信中の帯は今までどおり（'+Math.round(t.w)+'×'+Math.round(t.h)+'）');
  await p.close(); await b.close();
  console.log(ng?'★NG '+ng+' 件':'すべて○'); process.exit(ng?1:0); })();
