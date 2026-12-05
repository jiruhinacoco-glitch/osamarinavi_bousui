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
  await p.evaluate(()=>{ const e=document.getElementById('nnTrans'); if(e) e.remove(); });
  /* §1798 iPhoneのカメラ（黒い所）をよける・スクロールしない・白い棒を出さない。カメラの幅は --nnsal で59pxのつもりにする */
  for(const sd of ['l','r','']){
    const k=await p.evaluate(sd=>{ const h=document.documentElement; h.style.setProperty('--nnsal','59px'); if(sd) h.setAttribute('data-nnnotch',sd); else h.removeAttribute('data-nnnotch');
      const D=document.getElementById('dashboard'), R=e=>e.getBoundingClientRect(); void D.offsetHeight;
      const xs=[...D.querySelectorAll('.stbar, .nn-dnav, .nn-panel-grid, .go-list-btn')].map(R);
      return {L:Math.min(...xs.map(r=>r.left)), Rr:Math.max(...xs.map(r=>r.right)), sh:D.scrollHeight, ch:D.clientHeight, W:document.documentElement.clientWidth,
        bar:getComputedStyle(D).scrollbarWidth, wrap:[...D.querySelectorAll('.kgrp .kgs')].filter(e=>R(e).height>22).length}; },sd);
    const nm=sd==='l'?'カメラが左':sd==='r'?'カメラが右':'どちらか不明';
    ok((sd==='r'||k.L>=59) && (sd==='l'||k.Rr<=k.W-59),'⑧'+nm+'：中身がカメラの黒い所に入らない（左 '+Math.round(k.L)+'／右 '+Math.round(k.W-k.Rr)+'）');
    if(sd) ok(k.L<=70||k.W-k.Rr<=70,'⑨'+nm+'：カメラの無い側は広く使う（左 '+Math.round(k.L)+'／右 '+Math.round(k.W-k.Rr)+'）');
    if(sd!=='') ok(k.sh<=k.ch,'⑩'+nm+'：「全体」は1画面に収まりスクロールしない（中身 '+k.sh+'／枠 '+k.ch+'）');
    ok(k.bar==='none','⑪'+nm+'：スクロール棒を出さない（'+k.bar+'）');
  }
  /* §1799 ステータス分布・工法別受注情報もスクロールなし（カメラが左のつもりのまま＝いちばん狭い条件） */
  await p.evaluate(()=>document.documentElement.setAttribute('data-nnnotch','l'));
  for(const nm of ['ステータス','工法別']){
    await p.evaluate(n=>{ [...document.querySelectorAll('#dashboard .nn-dnav button')].find(b=>b.textContent.replace(/\s/g,'').includes(n)).click(); },nm);
    await p.waitForFunction(n=>{ const t=[...document.querySelectorAll('#dashboard .nn-panel-grid '+(n==='ステータス'?'.st-tbl':'.hou-tbl'))].find(e=>e.getBoundingClientRect().width>0); return !!t; },nm);
    await p.waitForTimeout(300);
    const k=await p.evaluate(()=>{ const D=document.getElementById('dashboard'), R=e=>e.getBoundingClientRect(); const pn=[...D.querySelectorAll('.nn-panel-grid .dpanel')].find(e=>R(e).width>0);
      const t=[...pn.querySelectorAll('table')].find(e=>R(e).width>0), bd=pn.querySelector('.nn-panel-body'), pie=pn.querySelector('.stpiebox svg'), dr=R(D);
      return {sh:D.scrollHeight, ch:D.clientHeight, tb:R(t).bottom, tr:R(t).right, pr:R(pn).right, db:dr.bottom, bsh:bd.scrollHeight, bch:bd.clientHeight, bsw:bd.scrollWidth, bcw:bd.clientWidth, pie:pie?[R(pie).width,R(pie).bottom,R(pie).right]:null, rows:t.rows.length}; });
    ok(k.sh<=k.ch && k.tb<=k.db && k.bsh<=k.bch+1,'⑫'+nm+'：1画面に収まりスクロールしない（中身 '+k.sh+'／枠 '+k.ch+'・表の下 '+Math.round(k.tb)+'≦'+Math.round(k.db)+'・行 '+k.rows+'）');
    ok(k.tr<=k.pr+1 && k.bsw<=k.bcw+1,'⑬'+nm+'：表が横にはみ出さない（表の右 '+Math.round(k.tr)+'≦枠 '+Math.round(k.pr)+'）');
    if(nm==='ステータス') ok(k.pie && k.pie[0]>=120 && k.pie[1]<=k.db && k.pie[2]<=k.pr+1,'⑭ステータス：円グラフも同じ画面に見える（幅 '+(k.pie?Math.round(k.pie[0]):'-')+'）');
  }
  await p.evaluate(()=>{ document.documentElement.removeAttribute('data-nnnotch'); });
  await p.evaluate(()=>{ const h=document.documentElement; h.style.removeProperty('--nnsal'); });
  /* §1799 現場一覧：自前のスクロール棒が右端にあり、動かすとつまみが下がる */
  await p.evaluate(()=>{ [...document.querySelectorAll('#viewtabs *')].find(e=>e.textContent.trim()==='現場一覧').click(); });
  await p.waitForFunction(()=>{ const L=document.getElementById('list'); return L&&L.getBoundingClientRect().height>50&&L.scrollHeight>L.clientHeight+50; });
  await p.waitForTimeout(400);
  const sbq=()=>p.evaluate(()=>{ const L=document.getElementById('list'), sb=document.getElementById('nnListSb'); if(!sb) return null; const r=sb.getBoundingClientRect(), t=sb.firstChild.getBoundingClientRect(), l=L.getBoundingClientRect(), c=getComputedStyle(sb);
    return {vis:c.display!=='none'&&c.visibility!=='hidden', l:r.left, r:r.right, w:r.width, top:r.top, bot:r.bottom, tt:t.top, tb:t.bottom, lr:l.right, lt:l.top, lb:l.bottom, nat:getComputedStyle(L).scrollbarWidth,
      card:Math.max(...[...L.querySelectorAll('*')].slice(0,60).map(e=>e.getBoundingClientRect().right))}; });
  /* §1801 開いて少し待てば、棒は一覧の位置にぴったり付いている（位置だけ動いたときも追いかける） */
  await p.waitForFunction(()=>{ const L=document.getElementById('list'), sb=document.getElementById('nnListSb'); if(!sb) return false; const r=sb.getBoundingClientRect(), l=L.getBoundingClientRect();
    return Math.abs(r.top-(l.top+2))<=1.5 && Math.abs(r.bottom-(l.bottom-2))<=1.5; },null,{timeout:2500,polling:100}).catch(()=>{});
  let q0=null; const al=q=>q && Math.abs(q.top-(q.lt+2))<=2 && Math.abs(q.bot-(q.lb-2))<=2;
  /* 開いて約1秒後に上の段が一瞬出入りして一覧が14px上下する（棒は0.3秒以内に追う）。その一瞬を避けて最大4回測る。ずっとずれていれば4回とも落ちる */
  for(let i=0;i<4;i++){ q0=await sbq(); if(al(q0)) break; await p.waitForTimeout(450); }
  ok(q0 && Math.abs(q0.top-(q0.lt+2))<=2 && Math.abs(q0.bot-(q0.lb-2))<=2,'⑳現場一覧：棒の上下が一覧の枠にそろっている（棒 '+(q0?Math.round(q0.top)+'〜'+Math.round(q0.bot):'-')+'／一覧 '+(q0?Math.round(q0.lt)+'〜'+Math.round(q0.lb):'-')+'）');
  ok(q0 && q0.vis && q0.w>=7 && q0.lr-q0.r<=6 && q0.r<=q0.lr && q0.nat==='none','⑮現場一覧：見えるスクロール棒が右端にある（幅 '+(q0?Math.round(q0.w):'-')+'・右端まで '+(q0?Math.round(q0.lr-q0.r):'-')+'px・標準の棒は消す）');
  ok(q0 && q0.card<=q0.l+1,'⑯現場一覧：棒が札に重ならない（札の右 '+(q0?Math.round(q0.card):'-')+'≦棒の左 '+(q0?Math.round(q0.l):'-')+'）');
  /* 一覧は送るたびに行が足されて中身が伸びる（「半分」「いちばん下」は当てにならない）。
     → 下のほうへ送り、その瞬間の「送った割合」を別に計算して、つまみの位置と突き合わせる */
  await p.evaluate(()=>{ const L=document.getElementById('list'); L.scrollTop=L.scrollHeight; });
  /* 行が足されて中身が伸びた直後は、棒が合わせ直すまで最大0.3秒ある → 合うのを条件で待つ（合わなければ下の判定で★NG） */
  await p.waitForFunction(()=>{ const L=document.getElementById('list'), sb=document.getElementById('nnListSb'); if(!sb) return true; const r=sb.getBoundingClientRect(), t=sb.firstChild.getBoundingClientRect();
    return Math.abs((t.top-r.top)-(r.height-t.height)*(L.scrollTop/(L.scrollHeight-L.clientHeight)))<=2 && Math.abs(r.top-(L.getBoundingClientRect().top+2))<=1.5 && Math.abs(r.bottom-(L.getBoundingClientRect().bottom-2))<=1.5; },null,{timeout:3000,polling:100}).catch(()=>{});
  let q1=null; const good=q=>q && q.frac>0.5 && Math.abs(q.got-q.want)<=4 && Math.abs(q.top-(q.lt+2))<=2 && Math.abs(q.bot-(q.lb-2))<=2;
  for(let i=0;i<4;i++){
  q1=await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>{ const L=document.getElementById('list'), sb=document.getElementById('nnListSb'); if(!sb){ res(null); return; }
    const r=sb.getBoundingClientRect(), t=sb.firstChild.getBoundingClientRect(), l=L.getBoundingClientRect();
    const frac=L.scrollTop/(L.scrollHeight-L.clientHeight), H=r.height, th=t.height;
    res({frac, want:(H-th)*frac, got:t.top-r.top, top:r.top, bot:r.bottom, lt:l.top, lb:l.bottom}); }))));
    if(good(q1)) break; await p.waitForTimeout(450); }
  ok(q0 && Math.abs(q0.tt-q0.top)<=3 && q1 && q1.frac>0.5 && Math.abs(q1.got-q1.want)<=4 && Math.abs(q1.top-(q1.lt+2))<=2 && Math.abs(q1.bot-(q1.lb-2))<=2,
    '⑰現場一覧：いちばん上ではつまみが上端、下へ送るとつまみも同じ割合だけ下がる（送った割合 '+(q1?Math.round(q1.frac*100):'-')+'％・つまみ '+(q1?Math.round(q1.got):'-')+'px／あるべき '+(q1?Math.round(q1.want):'-')+'px・上端のずれ '+(q0?Math.round(q0.tt-q0.top):'-')+'・枠とのずれ '+(q1?Math.round(q1.top-q1.lt-2)+'/'+Math.round(q1.lb-2-q1.bot):'-')+'）');
  /* §1800 現場一覧：カメラ側は幅ぶん全部よける・無い側は広く使う */
  for(const sd of ['l','r']){
    const k=await p.evaluate(sd=>{ const h=document.documentElement; h.style.setProperty('--nnsal','59px'); h.setAttribute('data-nnnotch',sd); const L=document.getElementById('list'); void L.offsetWidth;
      const ks=[...L.children].slice(0,4).map(e=>e.getBoundingClientRect()).filter(r=>r.width>0); const W=document.documentElement.clientWidth;
      return {l:Math.min(...ks.map(r=>r.left)), r:W-Math.max(...ks.map(r=>r.right)), sw:document.documentElement.scrollWidth, W}; },sd);
    const cam=sd==='l'?k.l:k.r, oth=sd==='l'?k.r:k.l;
    ok(cam>=59 && oth<=24 && k.sw<=k.W+1,'⑲現場一覧・カメラが'+(sd==='l'?'左':'右')+'：札がカメラの黒い所に入らず、反対側は広く使う（カメラ側 '+Math.round(cam)+'／反対側 '+Math.round(oth)+'）');
  }
  await p.evaluate(()=>{ const h=document.documentElement; h.style.removeProperty('--nnsal'); h.removeAttribute('data-nnnotch'); });
  if(SHOT) await p.screenshot({path:SHOT});
  await p.close();
  /* 縦向きは今までどおり */
  p=await open({width:393,height:852});
  m=await p.evaluate(()=>{ const n=document.querySelector('#dashboard .nn-dnav'); return {cols:getComputedStyle(n).gridTemplateColumns.split(' ').length, pos:getComputedStyle(n).position}; });
  ok(m.cols===3 && m.pos!=='sticky','⑥縦向き：入口は今までどおり3列（'+m.cols+'列）');
  const pv=await p.evaluate(()=>{ const sb=document.getElementById('nnListSb'); return !sb||getComputedStyle(sb).display==='none'; });
  ok(pv,'⑱縦向き：自前のスクロール棒は出さない（今までどおり）');
  t=await tr(p);
  ok(t.h>=38 && t.h<=56 && t.w<=230,'⑦縦向き：通信中の帯は今までどおり（'+Math.round(t.w)+'×'+Math.round(t.h)+'）');
  await p.close(); await b.close();
  console.log(ng?'★NG '+ng+' 件':'すべて○'); process.exit(ng?1:0); })();
