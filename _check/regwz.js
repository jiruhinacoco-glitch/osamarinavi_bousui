/* §1822 新規物件登録（スマホ）：1項目ずつ進む画面。実際の操作を端から端まで通して「登録された中身」まで見る（出来上がりの検査）。
   ① スマホの新規＝1項目ずつの画面が出て、今までの一覧式は隠れる／「質問」「完成」の字が無い
   ② 工事名が空のまま「次へ」＝進まない
   ③ 7画面（現場情報＝工事名＋住所／ステータス／工事区分／商流／建物／屋根1／請負額）を順に入れる → 確認の画面に入れた値が並ぶ／どの画面も1画面に収まる（下の帯が画面の外へ出ない）
   ④ 「登録する」＝物件が1件増え、入れた工事名・住所・ステータス・請負額・面積で保存されている
   ⑤ 確認の画面の「細かく入れる」＝今までの一覧式へ切り替わり、入れた値はそのまま
   ⑥ スマホの「編集」は今までの一覧式（1項目ずつの画面は出ない）
   ⑦ PC の新規は今までどおり（1項目ずつの画面は出ない）
   使い方：node _check/regwz.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{ let ng=0; const ok=(n,c,v)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+n+'  '+(v===undefined?'':JSON.stringify(v))); };
  const F=process.argv[2]||'kirokucho_demo.html';
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); p.on('dialog',d=>d.accept());
  await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.documentElement.getAttribute('data-nnphone')==='1'); await p.waitForTimeout(1200);
  await p.evaluate(()=>{ try{ Object.keys(localStorage).filter(k=>/draft/i.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} });
  const NAME='検査1822ビル屋上防水';
  const vis=sel=>p.evaluate(s=>{ const e=document.querySelector(s); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0; },sel);
  const pad=async()=>{ for(let i=0;i<3;i++){ const o=p.locator('#nnNumpad.open [data-k="ok"]'); if(await o.count()){ await o.tap(); await p.waitForTimeout(550); } else break; } };
  const tap=async sel=>{ await pad(); await p.locator(sel).first().tap({timeout:4000}); await p.waitForTimeout(120); };
  const pg=()=>p.evaluate(()=>{ const w=document.getElementById('nnWz'); return w?w.getAttribute('data-pg'):null; });
  const fit=async()=>p.evaluate(()=>{ const f=document.querySelector('#nnWz .wzFt'), c=document.querySelector('#nnWz .wzCard'), w=document.querySelector('#nnWz .wzWin'); if(!f) return null; const r=f.getBoundingClientRect(), cr=c.getBoundingClientRect(), wr=w.getBoundingClientRect(); return {ft:Math.round(r.bottom), vh:document.documentElement.clientHeight, gap:Math.round(cr.top-wr.bottom), over:w.scrollHeight-w.clientHeight}; });
  const n0=await p.evaluate(()=>props.length);
  await p.evaluate(()=>openModal()); await p.waitForTimeout(600);
  let fits=[]; const keep=async()=>{ const f=await fit(); if(f) fits.push(f); };
  try{
    const t1=await p.evaluate(()=>{ const w=document.getElementById('nnWz'); return w?w.textContent:''; });
    ok('①スマホの新規＝1項目ずつの画面が出て一覧式は隠れる・「質問」「完成」の字が無い', (await vis('#nnWz'))&&!(await vis('#nnStepBar'))&&!(await vis('#f_name'))&&(await pg())==='gen'&&!/質問|しつもん|完成！/.test(t1), {pg:await pg()});
    { const g=await p.evaluate(()=>{ const h=document.querySelector('#nnWz .wzHd'), d=document.querySelector('#nnWz .wzBd'); if(!h||!d) return null; const a=getComputedStyle(h), c=getComputedStyle(d), hr=h.getBoundingClientRect(), dr=d.getBoundingClientRect(), tr=h.querySelector('.wzH').getBoundingClientRect(), ir=d.querySelector('input').getBoundingClientRect();
        return {line:a.borderBottomWidth+' '+a.borderBottomColor, hbg:a.backgroundImage.slice(-60), dbg:c.backgroundImage.slice(-60), order:tr.bottom<=hr.bottom&&ir.top>=dr.top&&dr.top-hr.bottom>=-1&&dr.top-hr.bottom<=22, full:Math.round(hr.width)===Math.round(dr.width)}; });
      ok('⑮窓は上下2段：見出しの下に白い細い線（2px以下）・上の段と下の段で地の色が違う・入力欄は下の段', !!g&&/ rgb\(255, 255, 255\)$/.test(g.line)&&parseFloat(g.line)>0&&parseFloat(g.line)<=2&&g.hbg!==g.dbg&&g.order&&g.full, g); }
    ok('⑬最初の画面は「現場情報入力」＝工事名と住所が1画面・住所は空欄でも進めると書いてある', (await p.evaluate(()=>document.querySelector('#nnWz .wzH').textContent))==='現場情報入力'&&(await p.evaluate(()=>!!document.querySelector('#nnWz [data-b="name"]')&&!!document.querySelector('#nnWz [data-b="addr"]')&&/空欄のままでも進めます/.test(document.querySelector('#nnWz .wzNote').textContent))), await p.evaluate(()=>document.querySelector('#nnWz .wzH').textContent));
    await tap('#nnWz [data-a="nx"]');
    ok('②工事名が空のまま「次へ」＝進まない', (await pg())==='gen', await p.evaluate(()=>document.querySelector('#nnWz .wzErr').textContent));
    await keep(); await p.fill('#nnWz [data-b="name"]',NAME); await p.fill('#nnWz [data-b="addr"]','札幌市西区検査1条2丁目');
    { /* §1846 入れた内容は、その場で下の表に出る（「次へ」を待たない・飛ぶ札は選ぶボタンのときだけ） */
      const live=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent==='工事名'); return {t:r.querySelector('span').textContent.trim(), ok:r.classList.contains('ok')}; });
      await p.locator('#nnWz [data-a="nx"]').first().tap(); await p.waitForTimeout(500);
      const aft=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent==='工事名'); return {t:r.querySelector('span').textContent.trim(), ok:r.classList.contains('ok'), fly:document.querySelectorAll('.nnWzFly').length, vis:[...document.querySelectorAll('#nnWz .wzRow span')].every(e=>e.style.visibility!=='hidden')}; });
      ok('⑯入れた工事名は、その場で下の表に出る（「済」は「次へ」を押してから付く）・「次へ」のあとも字は出たまま', live.t===NAME&&!live.ok&&aft.t===NAME&&aft.ok&&aft.fly===0&&aft.vis, {live,aft}); }
    { const g=await p.evaluate(()=>{ const w=document.getElementById('nnWz'), r=w.querySelector('.wzRow.now'); return {dec:w.getAttribute('data-dec'), shine:getComputedStyle(w,'::after').animationName, stamp:r?getComputedStyle(r,'::after').content:''}; });
      ok('⑩決定した瞬間：光が横切る印が付き、入った行にチェックの印が出る', g.dec==='1'&&g.shine==='nnWzShine'&&/済/.test(g.stamp), g);
      await p.locator('#nnWz [data-a="pv"]').tap(); await p.waitForTimeout(120);
      const d2=await p.evaluate(()=>document.getElementById('nnWz').getAttribute('data-dec'));
      await p.locator('#nnWz [data-a="nx"]').tap(); await p.waitForTimeout(120);
      ok('⑪「戻る」では決定の演出を出さない', d2===null, d2); }
    { const g=await p.evaluate(()=>{ const w=document.querySelector('#nnWz .wzWin'), c=getComputedStyle(w), h=getComputedStyle(document.querySelector('#nnWz .wzH')); return {bw:c.borderTopWidth, bc:c.borderTopColor, anim:document.getElementById('nnWz').getAttribute('data-anim'), ts:h.textShadow.length>20}; });
      ok('⑧窓は細いふち（2px以下。§1845 入力するところは黄色）・見出しはふち取り・項目が変わると「すべり込み」の印が付く', parseFloat(g.bw)>0&&parseFloat(g.bw)<=2&&g.bc==='rgb(255, 208, 0)'&&g.anim==='1'&&g.ts, g); }
    await tap('#nnWz [data-c="st"][data-v="契約済"]'); await p.evaluate(()=>{ const e=document.querySelector('#f_kb'); e.value='2026-12-06'; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); });   /* §1841 日付は年・月・日の選ぶ欄になった（本体の欄に直接入れる） */ await keep(); { const g=await p.evaluate(()=>{ const o=document.querySelector('#nnWz .wzCh button.on'), u=document.querySelector('#nnWz .wzCh button:not(.on)'), c=getComputedStyle(u), n=getComputedStyle(document.querySelector('#nnWz .wzPg .bar s.n')), d=getComputedStyle(document.querySelector('#nnWz .wzPg .bar s:not(.n)')), h=getComputedStyle(document.querySelector('#modalbg .modal h3#modalTitle')); return {on:getComputedStyle(o).backgroundImage, un:c.color, unB:c.borderTopColor, nh:parseFloat(n.height), dh:parseFloat(d.height), nw:parseFloat(n.width), dw:parseFloat(d.width), line:h.borderBottomColor}; });
      ok('⑱ステータスのボタンは記録帳のタブと同じつやの色（契約済＝選んでも色は消えない・引合い＝こい紫の字とふち）・上のバーは今の項目だけ大きい（長すぎない）・題名の下の線は白', /rgb\(233, 197, 153\)/.test(g.on)&&g.un==='rgb(69, 50, 101)'&&g.unB==='rgb(97, 69, 141)'&&g.nh>g.dh&&g.dh>=10/* §1841 本人「選択中でない平行四辺形の高さが無駄に圧縮されている」→ 低くしすぎない */&&g.nw>=g.dw*1.3&&g.nw<=g.dw*2.2&&g.line==='rgb(255, 255, 255)', g); } ok('⑭えらぶ項目の見出しは「ステータス選択」', (await p.evaluate(()=>document.querySelector('#nnWz .wzH').textContent))==='ステータス選択'); { const g=await p.evaluate(()=>{ const o=document.querySelector('#nnWz .wzCh button.on'); return {cur:getComputedStyle(o,'::before').backgroundImage, sh:getComputedStyle(o).boxShadow.includes('2px'), anim:document.getElementById('nnWz').getAttribute('data-anim')}; });
      ok('⑨選んだボタンに赤いカーソル（三角の絵）と厚み・同じ項目の描き直しではすべり込まない', /svg/.test(g.cur)&&/e60012/.test(g.cur)&&g.sh&&g.anim==='0', g); } await tap('#nnWz [data-a="nx"]');
    await keep(); await tap('#nnWz [data-k="1"]'); await tap('#nnWz [data-a="nx"]');
    await tap('#nnWz [data-c="sr0"][data-v]:nth-child(2)'); await tap('#nnWz [data-c="sr1"]'); await keep(); await tap('#nnWz [data-a="nx"]');
    await tap('#nnWz [data-c="rfz"]'); await keep(); await tap('#nnWz [data-a="nx"]');
    { const g=await p.evaluate(()=>({kz:!!document.querySelector('#nnWz [data-b="rfe"]'), tk:document.querySelectorAll('#nnWz [data-tk]').length})); await p.selectOption('#nnWz [data-b="rfe"]',{index:1}); await p.locator('#nnWz [data-tk]').nth(2).tap(); await p.waitForTimeout(150);
      const r=await p.evaluate(()=>({rfe:document.querySelector('#f_kouji select.rfe').value, tk:[...document.querySelectorAll('#f_kouji .rf .tkseg button')].findIndex(b=>b.classList.contains('on'))}));
      ok('⑰屋根の画面に既存防水と「扱い」があり、選ぶと本物の欄に入る', g.kz&&g.tk===3&&r.rfe!=='不明'&&r.tk===2, {g,r}); }
    /* §1829 屋根の部位：外周（元の「屋根内周」）・足した部位が、元のフォーム（PCと同じ欄）と行き来する */
    { const lab=()=>p.evaluate(()=>[...document.querySelectorAll('#nnWz .wz3 > div')].map(d=>d.querySelector('label').textContent.replace('✕','').trim()+'|'+d.querySelector('.wzNum b').textContent+'|'+d.querySelector('input').value).join(','));
      const real=()=>p.evaluate(()=>[...document.querySelectorAll('#f_kouji .rf .arrows .arr')].map(a=>a.dataset.k+'='+a.querySelector('input').value).join(','));
      const l0=await lab();
      await p.fill('#nnWz [data-ar="0"]','600'); await p.fill('#nnWz [data-ar="1"]','80'); await p.fill('#nnWz [data-ar="2"]','120'); await pad();
      const r1=await real();
      ok('⑲平場・立上りに加えて「外周」(m)の欄があり、入れると元の屋根内周の欄に入る', /^平場\|㎡\|,立上り\|㎡\|,外周\|m\|$/.test(l0)&&r1==='平場=600,立上り=80,屋根内周=120', {l0,r1});
      await p.selectOption('#nnWz select.wzAdd','天端'); await p.waitForTimeout(200); await p.fill('#nnWz [data-ar="3"]','15'); await pad();
      const r2=await real();
      /* 元のフォーム側（PCと同じ操作）で役物周りを足す → 1項目ずつの画面を描き直すと出ている */
      await p.evaluate(()=>{ const so=window.nnSelOpen; window.nnSelOpen=null; try{ document.querySelector('#f_kouji .rf .aradd').click(); }finally{ window.nnSelOpen=so; } const pk=document.querySelector('#f_kouji > select'); pk.value='役物周り'; pk.dispatchEvent(new Event('change',{bubbles:true})); const i=[...document.querySelectorAll('#f_kouji .rf .arrows .arr')].filter(a=>a.dataset.k==='役物周り')[0].querySelector('input'); i.value='4'; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true})); if(document.activeElement) document.activeElement.blur(); nnWz.go(nnWz.cur()); });
      await p.waitForTimeout(250); await pad(); const l3=await lab();
      const left=await p.evaluate(()=>[...document.querySelectorAll('#nnWz select.wzAdd option')].map(o=>o.value).filter(Boolean).join(','));
      ok('⑳「＋部位を追加」で天端を足せて元の欄に入る・元のフォームで足した役物周りもこの画面に出る・足した物は一覧から消える', r2==='平場=600,立上り=80,屋根内周=120,天端=15'&&/天端\|㎡\|15,役物周り\|か所\|4$/.test(l3)&&!/天端|役物周り/.test(left)&&/タテドレン/.test(left), {r2,l3,left});
      await p.selectOption('#nnWz select.wzAdd','笠木'); await p.waitForTimeout(200); const nx=await p.locator('#nnWz .wzX').count(); await p.locator('#nnWz .wzX').last().tap(); await p.waitForTimeout(200);
      const r4=await real(), fx=await p.evaluate(()=>{ const w=document.querySelector('#nnWz .wz3'), r=w.getBoundingClientRect(); return [...w.querySelectorAll('input')].every(i=>{ const q=i.getBoundingClientRect(); return q.width>=40&&q.left>=r.left-1&&q.right<=r.right+1; }); });
      ok('㉑足した部位だけ ✕ で消せる（平場・立上り・外周には ✕ が無い）・欄が枠からはみ出さない', nx===3&&r4==='平場=600,立上り=80,屋根内周=120,天端=15,役物周り=4'&&fx, {nx,r4,fx}); }
    await pad(); await keep(); await tap('#nnWz [data-a="nx"]');
    await pad(); await p.fill('#nnWz [data-b="amt"]','5000000'); await pad(); await keep(); await tap('#nnWz [data-a="nx"]');
    const rows=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzWin.fin .wzRow')].map(r=>r.textContent).join(' / '));
    const bad=fits.filter(f=>f.ft>f.vh+1||f.gap<0||f.over>1);
    ok('③8項目を順に入れると確認の画面に値が並ぶ・どの画面も1画面に収まる', (await pg())==='fin'&&rows.includes(NAME)&&/契約済/.test(rows)&&/600/.test(rows)&&/5,000,000/.test(rows)&&fits.length>=7&&bad.length===0, {rows:rows.slice(0,150), n:fits.length, bad});
    /* ⑤ 細かく入れる → 一覧式（値はそのまま）→ もう一度ひらき直さず、そのまま保存はしない。ここでは見るだけにして1項目ずつへ戻す手段が無いので、別に開いて確かめる */
    await tap('#nnWz [data-a="save"]'); await p.waitForFunction(()=>!document.getElementById('modalbg').classList.contains('open'),null,{timeout:4000}).catch(()=>{});
    const band=await p.waitForFunction(()=>{ const o=document.getElementById('nnWzDone'); if(!o) return false; const r=o.firstChild.getBoundingClientRect(); return (r.left<40&&r.right>350)?o.textContent:false; },null,{timeout:2500}).then(h=>h.jsonValue()).catch(()=>'');   /* 帯が実際に画面の幅いっぱいに見えていること */
    ok('⑫登録できたら黄色い帯「登録しました」が流れ、1.5秒後には消えている', band==='登録しました'&&(await p.waitForFunction(()=>!document.getElementById('nnWzDone'),null,{timeout:2500}).then(()=>true).catch(()=>false)), band);
    const sv=await p.evaluate(nm=>{ const q=props.filter(x=>x.name===nm)[0]; return {n:props.length, open:document.getElementById('modalbg').classList.contains('open'), p:q?{addr:q.addr, st:q.status||q.st, amt:q.amt||q.amount||q.ukeoi, js:JSON.stringify(q).slice(0,0)}:null, all:q?JSON.stringify(q):''}; },NAME);
    ok('④「登録する」＝1件増え、入れた工事名・住所・請負額・面積・契約日で保存されている', sv.n===n0+1&&!sv.open&&!!sv.p&&/札幌市西区検査1条2丁目/.test(sv.all)&&/5000000/.test(sv.all)&&/600/.test(sv.all)&&/2026-12-06|2026\/12\/06/.test(sv.all), {n0, n:sv.n, open:sv.open, p:sv.p});
    ok('㉞登録できたとき＝上がる4音＋和音の音を鳴らす', await p.evaluate(()=>!!(window.nnWz&&nnWz.sfxLog)&&nnWz.sfxLog[nnWz.sfxLog.length-1]==='fan'));
    { const it=await p.evaluate(nm=>{ const q=props.filter(x=>x.name===nm)[0]; const m=JSON.stringify(q).match(/\{"k":"(屋根内周|天端|役物周り)","q":\d+/g); return m?m.join(' '):''; },NAME);
      ok('㉒保存した物件に、外周(屋根内周)120・天端15・役物周り4 が入っている', /屋根内周","q":120/.test(it)&&/天端","q":15/.test(it)&&/役物周り","q":4/.test(it), it); }
    await p.evaluate(()=>openModal()); await p.waitForTimeout(500); await p.fill('#nnWz [data-b="name"]','検査1822B'); await p.evaluate(()=>nnWz.go(99)); await tap('#nnWz [data-a="more"]');
    ok('⑤「細かく入れる」＝一覧式へ切り替わり、入れた工事名はそのまま', !(await vis('#nnWz'))&&(await vis('#f_name'))&&(await p.evaluate(()=>f_name.value))==='検査1822B', await p.evaluate(()=>f_name.value));
    await p.evaluate(()=>{ f_name.value=''; closeModal(); });
    await p.evaluate(nm=>{ const q=props.filter(x=>x.name===nm)[0]; openModal(q.id); },NAME); await p.waitForTimeout(500);
    ok('⑥スマホの「編集」は今までの一覧式', !(await vis('#nnWz'))&&(await vis('#f_name'))&&(await p.evaluate(()=>f_name.value))===NAME);
  }catch(e){ ok('途中で止まった（1項目ずつの画面が無い・押せない）', false, String(e.message).slice(0,160)); }
  await p.close();
  const q=await b.newPage({viewport:{width:1400,height:900}}); await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'); await q.waitForTimeout(1000);
  await q.evaluate(()=>openModal()); await q.waitForTimeout(500);
  const pc=await q.evaluate(()=>{ const w=document.getElementById('nnWz'), f=document.getElementById('f_name'); return {wz:!!(w&&w.getBoundingClientRect().width>0), form:f.getBoundingClientRect().width>0}; });
  ok('⑦PC の新規は今までどおり（1項目ずつの画面は出ない）', !pc.wz&&pc.form, pc);
  /* §1830 前の現場から引き継ぐ：最初の画面のボタン → 一覧 → 選ぶと、商流・工法・構造が入り、工事名は残り、面積は空 */
  try{ const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); q.on('dialog',d=>d.accept());
    await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'&&document.documentElement.getAttribute('data-nnphone')==='1'); await q.waitForTimeout(1200);
    await q.evaluate(()=>{ try{ Object.keys(localStorage).filter(k=>/draft/i.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} openModal(); }); await q.waitForTimeout(500);
    const wz=await q.evaluate(()=>document.querySelector('#modalbg .modal').classList.contains('nnwz'));
    if(!wz){ ok('㉓〜㉕（1項目ずつの画面が出ない）',false); } else {
    await q.fill('#nnWz [data-b="name"]','検査1830引き継ぎ');
    const hasBtn=await q.locator('#nnWz [data-a="copy"]').count(); if(hasBtn) await q.locator('#nnWz [data-a="copy"]').tap(); await q.waitForTimeout(400);
    const pk=await q.evaluate(()=>{ const w=document.getElementById('nnSrPick'); return {on:!!w&&w.classList.contains('on'), n:w?w.querySelectorAll('[data-id]').length:0}; });
    ok('㉓最初の画面に「前の現場から引き継ぐ」があり、押すと現場の一覧が出る', hasBtn===1&&pk.on&&pk.n>5, {hasBtn,pk});
    /* §1832 窓は左右の真ん中・窓の高さは中身に合わせる・ボタンは角丸・入力欄の外を指で引いても動かない */
    { const g=await q.evaluate(()=>{ const M=document.querySelector('#modalbg .modal'), m=M.getBoundingClientRect(), bw=parseFloat(getComputedStyle(M).borderLeftWidth), w=document.querySelector('#nnWz .wzWin').getBoundingClientRect(), c=document.querySelector('#nnWz .wzCard').getBoundingClientRect(), f=document.querySelector('#nnWz .wzFt').getBoundingClientRect();
        const rad=s=>parseFloat(getComputedStyle(document.querySelector(s)).borderTopLeftRadius);
        const tm=t=>{ const e=new Event('touchmove',{bubbles:true,cancelable:true}); t.dispatchEvent(e); return e.defaultPrevented; };
        return {L:+(w.left-m.left-bw).toFixed(1), R:+(m.right-bw-w.right).toFixed(1), gap:Math.round(c.top-w.bottom), tail:Math.round(m.bottom-f.bottom), vh:document.documentElement.clientHeight, mh:Math.round(m.height),
          r:[rad('#nnWz .wzCp'),rad('#nnWz .wzFt .nx'),rad('#nnWz .wzF')], fs:[parseFloat(getComputedStyle(document.querySelector('#nnWz .wzH')).fontSize), parseFloat(getComputedStyle(document.querySelector('#nnWz input.wzI')).fontSize)],
          tm:[tm(document.querySelector('#nnWz .wzHd')), tm(document.querySelector('#nnWz .wzCard')), tm(document.querySelector('#nnWz input.wzI'))]}; });
      ok('㉘窓は左右の真ん中（左右のすき間が同じ）・窓の高さは中身に合わせる（窓と下のカードの間が20px以下・画面いっぱいではない）', Math.abs(g.L-g.R)<=1&&g.gap>=0&&g.gap<=20&&g.tail<=8&&g.mh<g.vh-60, g);
      ok('㉙ボタンは角丸（6px以上）・見出し16px以下・入力欄の字は16px（iPhoneが拡大しない大きさ）', g.r[0]>=6&&g.r[1]>=6&&g.r[2]>=4&&g.fs[0]<=16&&g.fs[1]===16, g);
      ok('㉚入力欄の外（見出し・下のカード・欄の上）を指で引いても画面を動かさない', g.tm[0]&&g.tm[1]&&g.tm[2], g.tm); }
    { const g=await q.evaluate(()=>{ const w=document.getElementById('nnSrPick'), bx=w.querySelector('.bx'), hd=w.querySelector('.hd'), r=w.querySelector('.ls button'), c=getComputedStyle(bx), rc=getComputedStyle(r), rs=[...w.querySelectorAll('.ls button')].slice(0,6).map(x=>x.getBoundingClientRect());
        return {bw:c.borderTopWidth, bc:c.borderTopColor, rad:c.borderTopLeftRadius, line:getComputedStyle(hd).borderBottomWidth+' '+getComputedStyle(hd).borderBottomColor, rb:rc.borderTopColor, sh:rc.boxShadow, blur:/\dpx \dpx [1-9]/.test(rc.boxShadow), arrow:getComputedStyle(r,'::after').content,
          lap:rs.some((x,i)=>i&&x.top<rs[i-1].bottom+3), inW:rs.every(x=>x.left>=bx.getBoundingClientRect().left&&x.right<=bx.getBoundingClientRect().right)}; });
      ok('㉗現場の一覧もゲーム調：白い太ふち3px・角は立てる・見出しの下に白い線・行は黒ふち＋厚み（ぼかし無し）＋▶・行は重ならず枠の中', g.bw==='3px'&&g.bc==='rgb(255, 255, 255)'&&g.rad==='0px'&&g.line==='3px rgb(255, 255, 255)'&&g.rb==='rgb(7, 26, 14)'&&/0px 4px 0px/.test(g.sh)&&/▶/.test(g.arrow)&&!g.lap&&g.inW, g); }
    const src=await q.evaluate(()=>{ const it=[...document.querySelectorAll('#nnSrPick [data-id]')].filter(x=>/S-M1/.test(x.textContent))[0]; const p=props.find(x=>x.id===+it.dataset.id); it.setAttribute('data-pick1830','1'); return {name:p.name, moto:p.moto, kouhou:p.kouhou}; });
    await q.locator('#nnSrPick [data-pick1830]').tap(); await q.waitForTimeout(600);
    const a=await q.evaluate(()=>({wz:document.querySelector('#modalbg .modal').classList.contains('nnwz'), cur:nnWz.cur(), name:(document.querySelector('#nnWz [data-b="name"]')||{}).value, ok:(document.querySelector('#nnWz .wzCpOk')||{}).textContent||'',
      ko:(()=>{ const e=document.querySelector('#f_kouji select.rfk'); return e.options[e.selectedIndex].textContent; })(), moto:document.querySelector('#nnSrBand .nms .nmr.opt input').value, q:[...document.querySelectorAll('#f_kouji .rf .arrows .arr input')].map(i=>+i.value||0).reduce((x,y)=>x+y,0)}));
    ok('㉔選ぶと：1項目ずつの画面のまま最初の項目・工事名は残る・どの現場から引き継いだかが出る', a.wz&&a.cur===0&&a.name==='検査1830引き継ぎ'&&a.ok.includes(src.name), a);
    ok('㉕選んだ現場の工法・元請が元の欄に入り、面積は空（＝数字は写さない）', a.ko.includes('S-M1')&&!!a.moto&&src.moto.replace(/（株）|\(株\)|株式会社/g,'').includes(a.moto.replace(/（株）|\(株\)|株式会社/g,'').trim().slice(0,4))&&a.q===0, {ko:a.ko, moto:a.moto, src});
    await q.evaluate(()=>nnWz.go(99)); await q.waitForTimeout(300);
    const fin=await q.evaluate(()=>[...document.querySelectorAll('#nnWz .wzWin.fin .wzRow')].map(r=>r.textContent).join(' / '));
    ok('㉖確認の画面の「防水仕様」の行に、引き継いだ工法の記号が出る（§1841 で屋根の行から分けた）', /防水仕様[^/]*S-M1/.test(fin), fin.slice(0,200)); }
    await q.close(); }catch(e){ ok('㉓〜㉖ 途中で止まった', false, String(e.message||e).slice(0,160)); }
  /* §1833 音：選択・決定・戻る・入力もれ・登録できた。共通の「ピッ」とは二重に鳴らさない。音は耳で聞けないので「どの種類を・いくつの音で鳴らしたか」を数える */
  try{ const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); q.on('dialog',d=>d.accept());
    await q.addInitScript(()=>{ window.__osc=[]; const C=window.AudioContext||window.webkitAudioContext; if(C){ const o0=C.prototype.createOscillator; C.prototype.createOscillator=function(){ const o=o0.call(this); const s0=o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime=function(f,t){ window.__osc.push(Math.round(f)); return s0(f,t); }; return o; }; } });
    await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'&&document.documentElement.getAttribute('data-nnphone')==='1'); await q.waitForTimeout(1200);
    await q.evaluate(()=>{ try{ Object.keys(localStorage).filter(k=>/draft/i.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} openModal(); }); await q.waitForTimeout(600);
    const has=await q.evaluate(()=>!!(window.nnWz&&nnWz.sfxLog));
    if(!has){ ok('㉛〜㉝ この画面の音が無い', false); } else {
    const act=async(sel)=>{ await q.evaluate(()=>{ window.__osc.length=0; nnWz.sfxLog.length=0; }); await q.locator(sel).first().tap(); await q.waitForTimeout(260); return q.evaluate(()=>({k:nnWz.sfxLog.join(','), f:window.__osc.slice()})); };
    const e1=await act('#nnWz [data-a="nx"]');                       /* 工事名が空のまま次へ＝入力もれ */
    const s1=await act('#nnWz [data-add]');                          /* 候補の札＝選択 */
    const d1=await act('#nnWz [data-a="nx"]');                       /* 次へ＝決定 */
    const d2=await act('#nnWz [data-c="st"][data-v="見積済"]');      /* 押すと進む＝決定 */
    const b1=await act('#nnWz [data-a="pv"]');                       /* 戻る */
    ok('㉛選択＝上へすべる1音・決定（次へ）＝上がる3音（選択とは別の音）・えらぶボタンは選択の音（押しただけでは決定にならない）', s1.k==='sel'&&s1.f.length===1&&s1.f[0]===988&&d1.k==='dec'&&d1.f.slice(0,3).join()==='1047,1568,2093'&&d2.k==='sel', {s1,d1,d2});
    ok('㉜戻る＝下がる2音・入力もれ＝低い2音（進まない）', b1.k==='back'&&b1.f.join()==='784,523'&&e1.k==='err'&&e1.f.join()==='196,185'&&(await q.evaluate(()=>nnWz.cur()))===0, {b1,e1});
    ok('㉝この画面のボタンでは、共通の「ピッ」(1047Hzの1音だけ)を重ねて鳴らさない', ![e1,s1,b1].some(x=>x.f.includes(1047))&&d1.f.filter(x=>x===1047).length===1, {s1:s1.f,d1:d1.f}); }
    await q.close(); }catch(e){ ok('㉛〜㉝ 途中で止まった', false, String(e.message||e).slice(0,160)); }
  /* §1834 選んでから「次へ」・決めていない項目は表に出さない・表は白地で「済」・窓は動かさない・矢印は揺らさず切れない */
  try{ const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); q.on('dialog',d=>d.accept());
    await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'&&document.documentElement.getAttribute('data-nnphone')==='1'); await q.waitForTimeout(1200);
    await q.evaluate(()=>{ try{ Object.keys(localStorage).filter(k=>/draft/i.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} openModal(); }); await q.waitForTimeout(600);
    const T=async s=>{ await q.locator(s).first().tap(); await q.waitForTimeout(200); };
    const rows=()=>q.evaluate(()=>[...document.querySelectorAll('#nnWz .wzCard .wzRow')].map(r=>r.querySelector('i').textContent+'='+r.querySelector('span').textContent+(getComputedStyle(r,'::after').content.includes('済')?'[済]':'')).join(' '));
    const r0=await rows();
    const g0=await q.evaluate(()=>{ const c=document.querySelector('#nnWz .wzCard'), r=c.querySelector('.wzRow'), l=document.querySelector('#nnWz .wzF label'), M=document.querySelector('#modalbg .modal');
      return {ttl:c.querySelector('h4').textContent, bg:getComputedStyle(c).backgroundColor, rbg:getComputedStyle(r).backgroundColor, line:getComputedStyle(r).borderBottomStyle, cell:getComputedStyle(r.querySelector('i')).borderRightWidth, small:!!document.querySelector('#nnWz .wzPg small'), bar:getComputedStyle(l).borderLeftWidth, nodrag:M.getAttribute('data-nodrag')!=null, txt:document.getElementById('nnWz').textContent}; });
    ok('㉟始めは下の表がどの行も空（引合い・改修・1次請・RC を勝手に入れない）・表の題は「現場情報」（§1845 添え書き「これまでに入れた内容（見るだけ）」つき）・「あと◯項目」は無い', r0==='工事名= 住所= ステータス= 工事区分= 商流= 建物= 屋根1= 請負額='&&g0.ttl==='現場情報これまでに入れた内容（見るだけ）'&&!g0.small&&!/あと\d項目/.test(g0.txt), {r0,ttl:g0.ttl});
    ok('㊱下の表は灰色の帳面（§1845 入力するところと見分ける：白ではない・行は点線・見出しの列に縦線）・入力欄の見出しに左の色帯が無い・窓は指で引いても動かさない印', g0.bg==='rgb(223, 226, 228)'&&g0.rbg==='rgb(236, 238, 240)'&&g0.line==='dashed'&&parseFloat(g0.cell)>=1&&g0.bar==='0px'&&g0.nodrag, g0);
    await q.fill('#nnWz [data-b="name"]','検査1834'); await T('#nnWz [data-a="nx"]');
    const on0=await q.evaluate(()=>document.querySelectorAll('#nnWz .wzCh button.on').length);
    await T('#nnWz [data-a="nx"]'); const stop=await q.evaluate(()=>({cur:nnWz.cur(), err:document.querySelector('#nnWz .wzErr').textContent}));
    await T('#nnWz [data-c="st"][data-v="引合い"]');
    const a1=await q.evaluate(()=>{ const o=document.querySelector('#nnWz .wzCh button.on'), w=document.querySelector('#nnWz .wzBd').getBoundingClientRect(), r=o.getBoundingClientRect(), b=getComputedStyle(o,'::before'), bl=parseFloat(b.left), sh=3+2;
      return {cur:nnWz.cur(), on:o.childNodes[0].textContent, anim:b.animationName, left:bl, in:r.left+bl>=w.left&&r.bottom+sh<=w.bottom+0.5&&r.left-2>=w.left-0.5, fe:/svg/.test(b.backgroundImage)&&!/[^"\s]/.test(b.content.replace(/none|normal/,''))&&b.textShadow==='none'}; });
    const r1=await rows();
    await T('#nnWz [data-c="st"][data-v="見積済"]'); const on2=await q.evaluate(()=>[...document.querySelectorAll('#nnWz .wzCh button.on')].map(x=>x.childNodes[0].textContent).join(','));
    await T('#nnWz [data-a="nx"]'); await q.waitForTimeout(700); const r2=await rows(), c2=await q.evaluate(()=>nnWz.cur());
    ok('㊲ステータスは押しただけでは進まない：始めは何も選ばれていない→選ばずに「次へ」は止まる→押すと矢印がそこへ移る→別のを押すと移る→「次へ」で決まる', on0===0&&stop.cur===1&&/選んでください/.test(stop.err)&&a1.cur===1&&a1.on==='引合い'&&on2==='見積済'&&c2===2, {on0,stop,a1,on2,c2});
    ok('㊳選んだボタンの矢印は揺れない・ボタンの中にあり、下の厚みと白ふちも窓の中に収まる（見切れない）・矢印は字ではなく絵（フチ取りの字を使わない＝絵文字にも化けない）', a1.anim==='none'&&a1.left>=0&&a1.in&&a1.fe, a1);
    ok('㊴下の表（§1846）：選んだらその場で入る（「済」はまだ付かない）→「次へ」で「済」が付く・行の字は消えない', r1==='工事名=検査1834[済] 住所= ステータス=引合い 工事区分= 商流= 建物= 屋根1= 請負額='&&/ステータス=見積済\[済\] 工事区分= 商流= 建物=/.test(r2)&&(await q.evaluate(()=>[...document.querySelectorAll('#nnWz .wzRow span')].every(e=>e.style.visibility!=='hidden'))), {r1,r2});

    /* §1835 本人の実機スクショ3枚（いまは 3/7。ステータス＝見積済 を選んで決めたところ） */
    { await q.evaluate(()=>nnWz.go(1)); await q.waitForTimeout(350);
      const g=await q.evaluate(()=>{ const B=[...document.querySelectorAll('#nnWz .wzCh button')], k=B.find(x=>x.getAttribute('data-v')==='完成済'), o=document.querySelector('#nnWz .wzCh button.on'), ck=getComputedStyle(k), co=getComputedStyle(o), sh=co.boxShadow;
        return {small:document.querySelectorAll('#nnWz .wzCh small').length, kbg:ck.backgroundImage, kc:ck.color, obg:co.backgroundImage, ring:sh.indexOf('rgb(255, 230, 0) 0px 0px 0px 2px'), dark:sh.search(/0px 2px 0px 2px/), h:k.getBoundingClientRect().height}; });
      ok('㊵ステータスのボタン：説明の小さい字が無い・完成済は記録帳のタブと同じつやのある桃色（4段の色）と字の色・低い（32px以下）', g.small===0&&/rgb\(252, 231, 24[12]\) 0%, rgb\(248, 204, 226\) 50%, rgb\(244, 173, 209\) 51%, rgb\(247, 194, 220\) 100%/.test(g.kbg)&&g.kc==='rgb(116, 43, 80)'&&g.h<=32, g);
      ok('㊶選んだステータスもタブの色のまま（べた塗りにしない）・黄色い枠は全周が見える（黒い影より上に重ねる）', /rgb\(162, 201, 233\) 51%/.test(g.obg)&&g.ring>=0&&g.dark>g.ring, g);
      const w=await q.evaluate(()=>{ const bg=document.getElementById('modalbg'), M=bg.querySelector('.modal').getBoundingClientRect(), br=bg.getBoundingClientRect(), pt=parseFloat(getComputedStyle(bg).paddingTop), R=s=>document.querySelector(s).getBoundingClientRect(), C=s=>getComputedStyle(document.querySelector(s)), ft=R('#nnWz .wzFt'), nx=R('#nnWz .wzFt .nx'), pv=R('#nnWz .wzFt .pv'), n=C('#nnWz .wzPg .bar s.n'), x=C('#nnWz .wzFt .nx');
        return {down:Math.round(M.top-br.top-pt), fit:M.bottom<=br.bottom+0.5, win:parseFloat(C('#nnWz .wzWin').borderTopWidth), card:parseFloat(C('#nnWz .wzCard').borderTopWidth), ftl:parseFloat(C('#nnWz .wzFt').borderTopWidth), nh:nx.height, ph:pv.height, top:Math.round(nx.top-ft.top), ptop:Math.round(pv.top-ft.top), bot:Math.round(ft.bottom-nx.bottom), bar:parseFloat(n.animationDuration), nxa:parseFloat(x.animationDuration), steps:n.animationTimingFunction+x.animationTimingFunction}; });
      ok('㊷窓の全体を下げる（上のすき間が20px以上＝iOSの上のくもりを避ける）・それでも画面の中に収まる', w.down>=20&&w.fit, w);
      ok('㊸白い枠は細い（窓・下の表・下の段の線が2px以下）・下のボタンは低く（30px以下）上の線から離す（6px以上）', w.win<=2&&w.card<=2&&w.ftl<=2&&w.nh<=30&&w.ph<=30&&w.top>=6&&w.ptop>=6&&w.bot>=4, w);
      ok('㊹明るさの行き来はゆっくり（上のバー・「次へ」とも1.5秒以上・カクカク切り替えない）', w.bar>=1.5&&w.nxa>=1.5&&!/steps/.test(w.steps), w);
      await q.evaluate(()=>nnWz.go(4)); await q.waitForTimeout(350); await T('#nnWz [data-c="rfz"]');
      const z=await q.evaluate(()=>{ const o=document.querySelector('#nnWz .wzCh button.on'), c=getComputedStyle(o), t=getComputedStyle(document.querySelector('#nnWz .wzTag')), sh=c.boxShadow; return {same:c.backgroundImage===t.backgroundImage, col:c.color===t.color, bg:c.backgroundImage.slice(0,60), ring:sh.indexOf('rgb(255, 230, 0) 0px 0px 0px 2px'), dark:sh.search(/0px 2px 0px 2px/), h:o.getBoundingClientRect().height, fs:parseFloat(c.fontSize)}; });
      ok('㊺構造の選んだボタン＝上の黄色い平行四辺形と同じ色・黄色い枠が全周見える・字は小さく（13px以下）低い（42px以下）', z.same&&z.col&&z.ring>=0&&z.dark>z.ring&&z.h<=42&&z.fs<=13, z);
      { const k=await q.evaluate(async()=>{ const B=[...document.querySelectorAll('#nnWz .wzCh.kz button')]; await Promise.all(B.map(b=>{ const i=b.querySelector('img'); return i&&!i.complete?new Promise(r=>{ i.onload=i.onerror=r; }):0; })); const bd=document.querySelector('#nnWz .wzBd');
          return {n:B.length, img:B.filter(b=>{ const i=b.querySelector('img'); return i&&i.naturalWidth>0; }).length, edge:B.every(b=>{ const i=b.querySelector('img'); return i&&(getComputedStyle(i).filter.match(/drop-shadow\(rgb\(255, 255, 255\)/g)||[]).length===4; }), left:B.every(b=>{ const i=b.querySelector('img').getBoundingClientRect(), r=b.getBoundingClientRect(); const t=document.createRange(); t.selectNodeContents(b.childNodes[0]); return i.left>=r.left+12&&i.right<=t.getBoundingClientRect().left+1&&i.height>=28&&i.bottom<=r.bottom; }), fit:B.every(b=>b.scrollWidth<=b.clientWidth+1), over:bd.scrollHeight-bd.clientHeight}; });
        ok('㊾構造のボタン6つに絵が入る（読み込める）・絵のフチは白（上下左右）・絵は矢印の右・字の左・ボタンからはみ出さない', k.n===6&&k.img===6&&k.edge&&k.left&&k.fit&&k.over<=0, k); }
      await T('#nnWz [data-a="nx"]'); await q.waitForTimeout(600);
      const f=await q.evaluate(()=>{ const I=[...document.querySelectorAll('#nnWz .wzBd input.wzI, #nnWz .wzBd select.wzI')], P=[...document.querySelectorAll('#nnWz .wz3 .wzF')], bd=document.querySelector('#nnWz .wzBd').getBoundingClientRect();
        return {n:I.length, hmax:Math.max.apply(0,I.map(i=>i.getBoundingClientRect().height)), fs:I.every(i=>parseFloat(getComputedStyle(i).fontSize)>=16), wide:I.every(i=>{ const r=i.getBoundingClientRect(); return r.right<=bd.right+0.5&&r.width>=34; }), box:P.length>=3&&P.every(d=>{ const c=getComputedStyle(d), l=d.querySelector('label').getBoundingClientRect(), i=d.querySelector('input').getBoundingClientRect(); return parseFloat(c.borderTopWidth)>=1&&c.borderTopStyle==='solid'&&l.right<=i.left+1&&d.getBoundingClientRect().height<=32; }), over:document.querySelector('#nnWz .wzBd').scrollWidth-document.querySelector('#nnWz .wzBd').clientWidth,
          tab:[...document.querySelectorAll('#nnWz .wzCard .wzRow')].map(r=>{ const t=r.querySelector('.wzTab'); return t?(r.querySelector('i').textContent+':'+t.textContent+':'+/gradient/.test(getComputedStyle(t).backgroundImage)):''; }).filter(Boolean).join(',')}; });
      ok('㊻入力欄は低い（見た目28px以下）・字は中身16pxのまま小さく見せる（iPhoneの自動拡大を起こさない）・はみ出さない', f.n>=5&&f.hmax<=28&&f.fs&&f.wide&&f.over<=0, f);
      ok('㊼平場・立上り・外周にも四角い枠（見出しは左・欄は右・高さ32px以下）', f.box, f);
      ok('㊽下の表のステータスは記録帳のタブで出る', /^ステータス:見積済:true/.test(f.tab), f); }
    await q.close(); }catch(e){ ok('㉟〜㊽ 途中で止まった', false, String(e.message||e).slice(0,200)); }

  /* §1837 本人の実機スクショ4枚：契約日は任意でいつも出る／説明の帯／上のバー短く・字のフチ／矢印大きく／元請は登録済みから選ぶ／選択肢を指でなぞって選ぶ／一覧の絞り込みタブを小さく */
  try{ const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); q.on('dialog',d=>d.accept());
    await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'); await q.waitForTimeout(1200);
    const T=async s=>{ await q.locator(s).first().tap(); await q.waitForTimeout(250); };
    await q.evaluate(()=>{ const e=[...document.querySelectorAll('button,span,div,label')].filter(x=>/^絞り込み/.test(x.textContent.trim())&&x.getBoundingClientRect().width>0).pop(); if(e) e.click(); }); await q.waitForTimeout(400);
    const ch=await q.evaluate(()=>{ const E=[...document.querySelectorAll('#chips .stchip')].filter(x=>x.getBoundingClientRect().width>0), R=E.map(x=>x.getBoundingClientRect()), W=document.documentElement.clientWidth; return {n:E.length, rows:new Set(R.map(r=>Math.round(r.top))).size, total:Math.round(Math.max.apply(0,R.map(r=>r.bottom))-Math.min.apply(0,R.map(r=>r.top))), fs:parseFloat(getComputedStyle(E[0]).fontSize), in:R.every(r=>r.left>=0&&r.right<=W+0.5)}; });
    ok('㊿スマホの一覧：絞り込みのタブ14個が2段以内・高さ46px以下・字は10px以下・画面からはみ出さない', ch.n>=14&&ch.rows<=2&&ch.total<=46&&ch.fs<=10&&ch.in, ch);
    const n0=await q.evaluate(()=>props.length);
    await q.evaluate(()=>openModal()); await q.waitForTimeout(600); await q.fill('#nnWz [data-b="name"]','検査1837');
    const bandOf=()=>q.evaluate(()=>{ const d=document.querySelector('#nnWz .wzD'), h=document.querySelector('#nnWz .wzHd'), bd=document.querySelector('#nnWz .wzBd'); if(!d) return ''; const c=getComputedStyle(d), r=d.getBoundingClientRect(); return (c.backgroundColor==='rgb(0, 0, 0)'&&c.color==='rgb(255, 255, 255)'&&r.top>=h.getBoundingClientRect().bottom-1&&r.bottom<=bd.getBoundingClientRect().top+1&&r.height<=20&&d.scrollWidth<=d.clientWidth+1)?d.textContent:'×'+d.textContent; });
    const bands=[await bandOf()];
    const pg=await q.evaluate(()=>{ const P=document.querySelector('#nnWz .wzPg'), c=getComputedStyle(P), S=[...P.querySelectorAll('.bar s')], n=P.querySelector('.bar s.n'), x=getComputedStyle(document.querySelector('#nnWz .wzFt .nx')), W=document.querySelector('#nnWz .wzWin').getBoundingClientRect(); const sh=t=>(t.match(/rgb/g)||[]).length;
      return {sw:Math.max.apply(0,S.filter(e=>e!==n).map(e=>e.getBoundingClientRect().width)), nw:n.getBoundingClientRect().width, barR:Math.round(S[S.length-1].getBoundingClientRect().right), winR:Math.round(W.right), st:c.webkitTextStrokeWidth, po:c.paintOrder, sh:sh(c.textShadow), xst:x.webkitTextStrokeWidth, xsh:sh(x.textShadow)}; });
    ok('51 上のバーは全体に短い（1つ24px以下・いまの段38px以下・右に空きが残る）・「2 / 7」「次へ」の字のフチは輪郭線（影を何方向にも重ねない）', pg.sw<=24&&pg.nw<=38&&pg.nw>pg.sw&&pg.barR<pg.winR-60&&pg.st==='3px'&&/stroke/.test(pg.po)&&pg.sh<=1&&pg.xst==='3px'&&pg.xsh<=1, pg);
    await T('#nnWz [data-a="nx"]');
    const d0=await q.evaluate(()=>{ const i=document.querySelector('#nnWz .wzDt select'); return i?i.closest('.wzF').querySelector('label').textContent:''; });
    await T('#nnWz [data-c="st"][data-v="引合い"]'); const d1=await q.evaluate(()=>{ const i=document.querySelector('#nnWz .wzDt select'); return i?i.closest('.wzF').querySelector('label').textContent:''; });
    await T('#nnWz [data-c="st"][data-v="契約済"]'); const d2=await q.evaluate(()=>{ const i=document.querySelector('#nnWz .wzDt select'), o=document.querySelector('#nnWz .wzCh button.on'), a=getComputedStyle(o,'::before'); return {lab:i?i.closest('.wzF').querySelector('label').textContent:'', aw:parseFloat(a.width), ah:parseFloat(a.height)}; });
    bands.push(await bandOf()); await T('#nnWz [data-a="nx"]'); const c3=await q.evaluate(()=>({cur:nnWz.cur(), err:(document.querySelector('#nnWz .wzErr')||{}).textContent}));
    ok('52 契約日の欄はステータスを選ぶ前から出る（引合い＝「契約予定日」・契約済＝「契約日」）・「必須」の字が無い・契約済で日付なしでも「次へ」で進める', d0==='契約予定日'&&d1==='契約予定日'&&d2.lab==='契約日'&&c3.cur===2&&!c3.err, {d0,d1,d2,c3});
    ok('53 選んだボタンの矢印は大きい（幅14px以上・高さ17px以上）', d2.aw>=14&&d2.ah>=17, d2);
    bands.push(await bandOf()); await T('#nnWz [data-k="1"]'); await T('#nnWz [data-a="nx"]'); bands.push(await bandOf());
    await T('#nnWz [data-c="sr0"][data-v]:nth-child(2)'); await T('#nnWz [data-c="sr1"]');
    const ms=await q.evaluate(()=>{ const s=document.querySelector('#nnWz .wzMs select'); if(!s) return null; const o=[...s.options].filter(x=>x.value).map(x=>x.value), r=s.getBoundingClientRect(), f=s.closest('.wzF').getBoundingClientRect(); s.value=o[o.length>1?1:0]; s.dispatchEvent(new Event('change',{bubbles:true})); return {n:o.length, pick:s.value, in:r.right<=f.right+0.5&&r.width>=50, fs:parseFloat(getComputedStyle(s).fontSize)}; });
    await q.waitForTimeout(350); const mv=await q.evaluate(()=>({wz:(document.querySelector('#nnWz [data-b="moto"]')||{}).value, real:(document.querySelector('#nnSrBand .nms .nmr.opt input')||{}).value}));
    ok('54 元請の会社：登録済みの会社の一覧から選べる（選ぶと欄と本体の欄の両方に入る）・欄からはみ出さない', !!ms&&ms.n>=1&&ms.in&&ms.fs>=16&&mv.wz===ms.pick&&mv.real===ms.pick, {ms,mv});
    await T('#nnWz [data-a="nx"]'); bands.push(await bandOf()); await T('#nnWz [data-c="rfz"]'); await T('#nnWz [data-a="nx"]'); bands.push(await bandOf());
    const sh=await q.evaluate(()=>Math.max.apply(0,[...document.querySelectorAll('#nnWz .wzBd select.wzI')].filter(x=>!x.closest('.wzSw')).map(x=>x.getBoundingClientRect().height)));
    ok('55 選択欄はさらに低い（見た目25px以下）', sh>0&&sh<=25, sh);
    /* 選択肢の一覧を指でなぞって選ぶ：1行目を押す → 3行目までなぞる（印が移る）→ 離す＝3行目に決まる */
    await T('#nnWz select.wzAdd'); await q.waitForSelector('#nnSelPop.open .o');
    const sl=await q.evaluate(async()=>{ const P=document.getElementById('nnSelPop'), O=[...P.querySelectorAll('.o')], c=o=>{ const r=o.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; }, a=c(O[0]), m=c(O[1]), z=c(O[2]);
      const ev=(ty,pt,end)=>{ const t=new Touch({identifier:7,target:O[0],clientX:pt.x,clientY:pt.y}); return O[0].dispatchEvent(new TouchEvent(ty,{touches:end?[]:[t],targetTouches:end?[]:[t],changedTouches:[t],bubbles:true,cancelable:true})); };
      const want=O[2].textContent; ev('touchstart',a); ev('touchmove',m); const mid=(P.querySelector('.o.sl')||{}).textContent; ev('touchmove',z); const end=(P.querySelector('.o.sl')||{}).textContent, bg=getComputedStyle(O[2]).backgroundColor; const notCanceled=ev('touchend',z,true);
      await new Promise(r=>setTimeout(r,400)); return {want, mid, mid1:O[1].textContent, end, bg, stopClick:!notCanceled, open:P.classList.contains('open'), parts:[...document.querySelectorAll('#nnWz .wz3.more label')].map(l=>l.textContent.replace('✕','')).join(',')   /* §1841 名前の前に絵が入った */}; });
    ok('56 選択肢の一覧は指でなぞって選べる：なぞると指の下の行へ印が移る（2行目→3行目）・離した行に決まって一覧が閉じる・二重に選ばない', sl.mid===sl.mid1&&sl.end===sl.want&&sl.bg==='rgb(255, 228, 107)'&&sl.stopClick&&!sl.open&&sl.want.indexOf(sl.parts)===0&&sl.parts.length>0&&sl.parts.indexOf(',')<0, sl);
    await T('#nnWz [data-a="nx"]'); bands.push(await bandOf()); await q.fill('#nnWz [data-b="amt"]','1234000'); await T('#nnWz [data-a="nx"]'); bands.push(await bandOf());
    ok('57 どの画面にも見出しの下に説明の帯（黒地・白い字・1行・高さ20px以下）：7項目＋確認', bands.length===8&&bands.every(t=>t&&t[0]!=='×'&&t.length>=8)&&/請け負うタイプ/.test(bands[3]), bands);
    await T('#nnWz [data-a="save"]'); await q.waitForFunction(()=>!document.getElementById('modalbg').classList.contains('open'),null,{timeout:4000}).catch(()=>{});
    const sv=await q.evaluate(()=>{ const x=props.filter(p=>p.name==='検査1837')[0]; return {n:props.length, open:document.getElementById('modalbg').classList.contains('open'), all:x?JSON.stringify(x).slice(0,400):''}; });
    ok('58 契約済・契約日なしでも登録できる（1件増える）', sv.n===n0+1&&!sv.open&&/契約済|keiyaku/.test(sv.all), sv);
    await q.close(); }catch(e){ ok('㊿〜58 途中で止まった', false, String(e.message||e).slice(0,200)); }

  /* §1838 本人の実機スクショ3枚：長い一覧でもなぞって選べる・種類の見出し（絵つき）・一覧の字を小さく／選んだ枠は黄色＋光／項目の見出しは緑の帯／欄に白い境界線／バーは真ん中／いまの画面の行は出さない／「次へ」は赤 */
  try{ const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); q.on('dialog',d=>d.accept());
    await q.goto('http://localhost:8899/'+F+'?view=list'); await q.waitForFunction(()=>typeof openModal==='function'); await q.waitForTimeout(1200);
    const T=async s=>{ await q.locator(s).first().tap(); await q.waitForTimeout(250); };
    const row=k=>q.evaluate(k=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent===k); return r?(r.querySelector('span').textContent+(getComputedStyle(r,'::after').content.includes('済')?'[済]':'')):'?'; },k);
    await q.evaluate(()=>openModal()); await q.waitForTimeout(600); await q.fill('#nnWz [data-b="name"]','検査1838'); await T('#nnWz [data-a="nx"]');
    const pc=await q.evaluate(()=>{ const P=document.querySelector('#nnWz .wzPg').getBoundingClientRect(), S=[...document.querySelectorAll('#nnWz .wzPg .bar s')], l=S[0].getBoundingClientRect().left, r=S[S.length-1].getBoundingClientRect().right, x=getComputedStyle(document.querySelector('#nnWz .wzFt .nx')); return {d:Math.round((l+r)/2-(P.left+P.right)/2), nx:x.backgroundImage}; });
    ok('59 上のバーは左右の真ん中（ずれ3px以内）・「次へ」は赤（オレンジではない）', Math.abs(pc.d)<=3&&/rgb\(238, 59, 43\)/.test(pc.nx)&&!/rgb\(255, 138, 26\)/.test(pc.nx), pc);
    await T('#nnWz [data-c="st"][data-v="見積済"]'); const a0=await row('ステータス'); await T('#nnWz [data-a="nx"]'); const a1=await row('ステータス');
    await T('#nnWz [data-a="pv"]'); const a2=await row('ステータス'); await T('#nnWz [data-a="nx"]'); const a3=await row('ステータス');
    ok('60 下の表（§1846）：いま入れている画面の行もその場で出る（選んだだけ＝字だけ→「次へ」で「済」→戻っても消えない）', a0==='見積済'&&a1==='見積済[済]'&&a2==='見積済[済]'&&a3==='見積済[済]', {a0,a1,a2,a3});
    await T('#nnWz [data-k="1"]'); await T('#nnWz [data-a="nx"]'); await T('#nnWz [data-c="sr0"][data-v]:nth-child(2)');
    const lb=await q.evaluate(()=>{ const L=[...document.querySelectorAll('#nnWz .wzBd .wzL')], bd=document.querySelector('#nnWz .wzBd').getBoundingClientRect(), o=document.querySelector('#nnWz .wzCh button.on'), sh=getComputedStyle(o).boxShadow, f=getComputedStyle(document.querySelector('#nnWz .wzF')).boxShadow;
      return {t:L.map(l=>l.textContent).join('/'), band:L.every(l=>{ const c=getComputedStyle(l), r=l.getBoundingClientRect(); return /linear-gradient/.test(c.backgroundImage)&&r.width>=bd.width-2&&r.height<=24; }), ring:sh.indexOf('rgb(255, 230, 0) 0px 0px 0px 2px')>=0, white:sh.indexOf('rgb(255, 255, 255) 0px 0px 0px 2px')>=0, glow:/rgba\(255, 236, 80, 0\.8\) 0px 0px 7px/.test(sh), f}; });
    ok('61 項目の見出しは緑の帯（窓の幅いっぱい・「自社のポジション」「請け方」）・選んだボタンの枠は黄色＋光（白い枠ではない）・入力の欄の外に白いフチは付けない（§1841 本人「無駄にフチが白いので不要」）', lb.t==='自社のポジション/請け方'&&lb.band&&lb.ring&&!lb.white&&lb.glow&&lb.f==='none', lb);
    await T('#nnWz [data-c="sr1"]'); await T('#nnWz [data-a="nx"]'); await T('#nnWz [data-c="rfz"]'); await T('#nnWz [data-a="nx"]');
    await T('#nnWz select[data-b="rfk"]'); await q.waitForSelector('#nnSelPop.open .o');
    const sl=await q.evaluate(async()=>{ const P=document.getElementById('nnSelPop'), G=[...P.querySelectorAll('.g')], pr=P.getBoundingClientRect(); const vis=()=>[...P.querySelectorAll('.o')].filter(o=>{ const r=o.getBoundingClientRect(); return r.top>=pr.top+30&&r.bottom<=pr.bottom-50; });
      const V=vis(), A=V[0], B=V[2], c=o=>{ const r=o.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; };
      const ev=(ty,pt,end)=>{ const t=new Touch({identifier:9,target:A,clientX:pt.x,clientY:pt.y}); return A.dispatchEvent(new TouchEvent(ty,{touches:end?[]:[t],targetTouches:end?[]:[t],changedTouches:[t],bubbles:true,cancelable:true})); };
      const info={groups:G.map(g=>g.textContent).join('/'), gimg:G.filter(g=>{ const i=g.querySelector('img'); return i&&String(i.getAttribute('src')).indexOf('icons/k')>=0; }).length, fs:parseFloat(getComputedStyle(A).fontSize), oh:A.getBoundingClientRect().height, ta:getComputedStyle(P).touchAction, long:P.scrollHeight>P.clientHeight+200};
      /* §1844 長い一覧は「回す一覧」：指を動かしたぶんだけ一覧が動き、まん中の行に印。下の「決定」でその行に決まる */
      info.wh=P.classList.contains('wh'); const s0=P.scrollTop, a0=c(A); ev('touchstart',a0); ev('touchmove',{x:a0.x,y:a0.y-40}); ev('touchmove',{x:a0.x,y:a0.y-90}); info.moved=Math.round(P.scrollTop-s0);
      await new Promise(r=>setTimeout(r,200)); ev('touchend',{x:a0.x,y:a0.y-90},true); await new Promise(r=>setTimeout(r,700));
      const want=(P.querySelector('.o.sl')||{}).textContent; P.querySelector('.wb').click(); await new Promise(r=>setTimeout(r,300));
      info.want=want; info.got=(document.querySelector('#f_kouji select.rfk')||{}).value; info.open=P.classList.contains('open'); return info; });
    ok('62 新規防水の一覧：種類ごとの見出し（絵つき・4種類以上）・字は13px以下で1行34px以下', /ウレタン塗膜防水\/改質アスファルトシート防水\/アスファルト防水/.test(sl.groups)&&sl.gimg>=4&&sl.fs<=13&&sl.oh<=34, sl);
    ok('63 長い一覧は回す一覧（§1844）：指を動かしたぶん一覧が動く（90px）・まん中の行に印・「決定」でその行に決まって閉じる', sl.long&&sl.ta==='none'&&sl.wh&&Math.abs(sl.moved-90)<=2&&!!sl.want&&sl.got===sl.want&&!sl.open, sl);
    /* §1839 種類の名前のボタンを押すと、その種類の先頭へ飛ぶ */
    { await T('#nnWz select[data-b="rfk"]'); await q.waitForSelector('#nnSelPop.open .o');
      const names=await q.evaluate(()=>[...document.querySelectorAll('#nnSelPop .gx .gb')].map(b=>b.firstChild.textContent));
      const top=()=>q.evaluate(()=>{ const P=document.getElementById('nnSelPop'), pr=P.getBoundingClientRect(), gx=P.querySelector('.gx').getBoundingClientRect(); const G=[...P.querySelectorAll('.g')].filter(g=>Math.abs(g.getBoundingClientRect().top-gx.bottom)<2).pop(); const o=P.querySelector('.o.sl'), pv=o&&o.previousElementSibling; return {head:(pv&&pv.classList.contains('g'))?pv.textContent:'', first:o?o.textContent:'', gap:(pv&&pv.classList.contains('g')&&pv.getBoundingClientRect().bottom<=o.getBoundingClientRect().top+1&&pv.getBoundingClientRect().top>=gx.bottom-1)?0:9, stuck:Math.abs(gx.top-pr.top)<3, on:((P.querySelector('.gb.on')||{}).firstChild||{}).textContent, open:P.classList.contains('open'), gxh:Math.round(gx.height), w:Math.round(pr.width)}; });
      await q.locator('#nnSelPop .gb',{hasText:/^アスファルト防水\d+$/}).tap(); await q.waitForTimeout(450); const j1=await top();
      await q.locator('#nnSelPop .gb',{hasText:/^塩ビシート防水\d+$/}).tap(); await q.waitForTimeout(450); const j2=await top();
      await q.locator('#nnSelPop .gb',{hasText:/^ウレタン塗膜防水\d+$/}).tap(); await q.waitForTimeout(450); const j3=await top();
      ok('64 一覧の上に種類のボタン（5種類・張り付いたまま）：押すとその種類の先頭へ飛ぶ（見出し＝その種類・その種類の最初の工法がまん中の印の行）・押しても一覧は閉じない・押した種類に色', names.filter(n=>n!=='最近使った工法').join('/')==='ウレタン塗膜防水/改質アスファルトシート防水/アスファルト防水/塩ビシート防水/シート防水'&&j1.head==='アスファルト防水'&&/^アスファルト防水/.test(j1.first)&&j1.gap<=1&&j1.stuck&&j1.open&&j1.on==='アスファルト防水'&&j2.head==='塩ビシート防水'&&/^塩ビ/.test(j2.first)&&j2.on==='塩ビシート防水'&&j3.head==='ウレタン塗膜防水'&&/^ウレタン塗膜 通気緩衝工法\(X-1\)/.test(j3.first)&&j1.gxh<=70&&j1.w<=390, {names,j1,j2,j3}); }
    await q.close(); }catch(e){ ok('59〜64 途中で止まった', false, String(e.message||e).slice(0,200)); }
  await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
