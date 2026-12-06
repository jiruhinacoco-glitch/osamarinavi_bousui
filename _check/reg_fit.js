/* §1802・§1803 新規物件登録（スマホ）：3段切り替え（①基本 ②商流 ③屋根）。縦・横とも各段がスクロールなしで収まる
   使い方：node _check/reg_fit.js [kirokucho_demo.html]   （http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,t)=>{ console.log((c?'○ ':'★NG ')+t); if(!c) ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const open=async(vp,notch,pc)=>{ const p=await b.newPage(pc?{viewport:vp}:{viewport:vp,isMobile:true,hasTouch:true}); p.on('dialog',d=>d.accept().catch(()=>{})); await p.goto('http://localhost:8899/'+F); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelector('#dashboard .nn-dnav button')); await p.waitForTimeout(600);
    if(notch) await p.evaluate(()=>{ const h=document.documentElement; h.style.setProperty('--nnsal','59px'); h.setAttribute('data-nnnotch','l'); });
    await p.evaluate(()=>{ openModal(); if(window.nnWz) nnWz.exit();   /* §1822 スマホの新規は「1項目ずつ」の画面が先に出る。ここは一覧式の検査なので切り替える */ }); await p.waitForFunction(()=>{ const m=document.querySelector('#modalbg .modal'); return m&&m.getBoundingClientRect().height>200; }); await p.waitForTimeout(500); return p; };
  const meas=p=>p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), R=e=>e.getBoundingClientRect(), V=e=>!!e&&R(e).width>0, r=R(m), h=R(m.querySelector('h3')), c=R(m.querySelector('.mclose')), bt=R(m.querySelector('.btns')), bar=document.getElementById('nnStepBar');
    const bs=[...m.querySelectorAll('.btns button')].map(R);
    return {W:document.documentElement.clientWidth,H:document.documentElement.clientHeight,l:r.left,rt:r.right,t:r.top,bm:r.bottom,sh:m.scrollHeight,ch:m.clientHeight,sw:m.scrollWidth,cw:m.clientWidth,hh:h.height,
      cin:c.top>=h.top-1&&c.bottom<=h.bottom+1&&c.right<=r.right, btT:bt.top, btB:bt.bottom, brow:Math.max(...bs.map(x=>(x.top+x.bottom)/2))-Math.min(...bs.map(x=>(x.top+x.bottom)/2)), bvis:bs.filter(x=>x.width>0).length,
      barT:bar&&V(bar)?R(bar).top:-1, st:m.getAttribute('data-nnstep'), on:bar?[...bar.querySelectorAll('.on')].map(x=>x.dataset.st).join(','):'',
      name:V(document.getElementById('f_name')), kaisu:V(document.getElementById('f_kaisu')), adv:V(document.getElementById('f_advBtn')), band:V(document.getElementById('nnSrBand')), roof:V(m.querySelector('.rfk')), kseg:V(m.querySelector('.kseg')),
      nameR:R(document.getElementById('f_name')).right, kaisuL:R(document.getElementById('f_kaisu')).left,
      n:[...m.querySelectorAll('input,select')].filter(e=>R(e).width>0).length}; });
  const tap=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); if(e) e.click(); },sel);
  for(const [nm,vp,notch] of [['縦',{width:393,height:852},false],['横',{width:852,height:393},true]]){
    const p=await open(vp,notch); const k=[null];
    k[1]=await meas(p);
    ok(k[1].st==='1' && k[1].barT>0 && k[1].on==='1','①'+nm+'：開いたら①基本の段。上に段の帯がある');
    await tap(p,'#nnStepBar .nx'); await p.waitForTimeout(350); k[2]=await meas(p);
    await tap(p,'#nnStepBar .nx'); await p.waitForTimeout(350); k[3]=await meas(p);
    ok(k[2].st==='2' && k[3].st==='3' && k[3].on==='3','②'+nm+'：「次へ」で①→②→③と進む');
    ok(k[1].name&&k[1].kaisu&&k[1].adv&&!k[1].band&&!k[1].roof,'③'+nm+'：①には工事名・基本情報・詳細入力だけ（商流と屋根は出ない）');
    ok(k[2].band&&!k[2].name&&!k[2].kaisu&&!k[2].roof&&!k[2].adv,'④'+nm+'：②には商流だけ');
    ok(k[3].roof&&k[3].kseg&&!k[3].name&&!k[3].band&&!k[3].adv,'⑤'+nm+'：③には工事区分と屋根の仕様だけ');
    for(const i of [1,2,3]) ok(k[i].sh<=k[i].ch && k[i].sw<=k[i].cw+1,'⑥'+nm+'：'+['','①基本','②商流','③屋根'][i]+'はスクロールなしで収まる（中身 '+k[i].sh+'／見える高さ '+k[i].ch+'）');
    ok(Math.abs(k[1].barT-k[2].barT)<1 && Math.abs(k[2].barT-k[3].barT)<1 && Math.abs(k[1].btT-k[2].btT)<1 && Math.abs(k[2].btT-k[3].btT)<1,'⑦'+nm+'：段を替えても、上の帯と下のボタンの位置が動かない（帯 '+k.slice(1).map(x=>Math.round(x.barT)).join('/')+'・ボタン '+k.slice(1).map(x=>Math.round(x.btT)).join('/')+'）');
    ok(k.slice(1).every(x=>x.bvis===3 && x.brow<3 && x.btB<=x.H+1),'⑧'+nm+'：どの段にも「キャンセル・下書き保存・保存する」が1段で出ている（①だけ入れて保存できる）');
    ok(k[1].hh<=42 && k[1].cin,'⑨'+nm+'：題名の帯は1段（高さ '+Math.round(k[1].hh)+'）で、✕は帯の中');
    if(nm==='縦') ok(k[1].bm-k[1].t>=k[1].H-12,'⑩縦：窓は画面の高さいっぱい（'+Math.round(k[1].bm-k[1].t)+'／'+k[1].H+'）');
    else { ok(k[1].l>=59 && k[1].l<=70 && k[1].W-k[1].rt<=8,'⑩横：窓は画面いっぱい（カメラ側だけよける。左 '+Math.round(k[1].l)+'／右 '+Math.round(k[1].W-k[1].rt)+'）');
           ok(k[1].kaisuL>=k[1].nameR,'⑪横：①は左に工事名・住所・ステータス、右に基本情報（左の右端 '+Math.round(k[1].nameR)+'≦右の左端 '+Math.round(k[1].kaisuL)+'）'); }
    /* 欄は消していない：段の印を外して数えた数＝3段の合計 */
    const all=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), s=m.getAttribute('data-nnstep'); m.removeAttribute('data-nnstep'); void m.offsetHeight; const n=[...m.querySelectorAll('input,select')].filter(e=>e.getBoundingClientRect().width>0).length; if(s) m.setAttribute('data-nnstep',s); return n; });
    ok(k[1].n+k[2].n+k[3].n===all && all>15,'⑫'+nm+'：欄は1つも減っていない（3段の合計 '+(k[1].n+k[2].n+k[3].n)+'＝全部 '+all+'）');
    /* ③で工事名が空のまま保存 → ①へ戻って工事名が見える */
    await tap(p,'#modalbg .btns .ok'); await p.waitForTimeout(500); let q=await meas(p);
    ok(q.st==='1' && q.name,'⑬'+nm+'：工事名が空のまま③で「保存する」→ ①へ戻って工事名が見える');
    /* 通し：①で工事名だけ入れる → 帯で③へ飛ぶ → 保存 → 窓が閉じて一覧に入る */
    const NAME='検査物件'+nm+Date.now();
    await p.fill('#f_name',NAME); await tap(p,'#nnStepBar [data-st="3"]'); await p.waitForTimeout(300); q=await meas(p);
    const jumped=q.st==='3'&&q.roof;
    await tap(p,'#modalbg .btns .ok'); await p.waitForTimeout(900);
    const saved=await p.evaluate(nm=>({closed:!document.getElementById('modalbg').classList.contains('open'), inData:JSON.stringify(Object.keys(localStorage).map(k=>localStorage.getItem(k))).includes(nm)||document.body.textContent.includes(nm)}),NAME);
    ok(jumped && saved.closed && saved.inData,'⑭'+nm+'：通し（①で工事名 → 帯で③へ → 保存）で登録できる（窓が閉じる '+saved.closed+'・データに入る '+saved.inData+'）');
    await p.evaluate(()=>{ openModal(); if(window.nnWz) nnWz.exit();   /* §1822 スマホの新規は「1項目ずつ」の画面が先に出る。ここは一覧式の検査なので切り替える */ }); await p.waitForTimeout(500); q=await meas(p);
    ok(q.st==='1','⑮'+nm+'：開き直すと①から始まる');
    await p.close();
  }
  /* パソコンは今までどおり1画面 */
  const p=await open({width:1400,height:900},false,true); const k=await meas(p);
  ok(k.barT<0 && k.name && k.band && k.roof,'⑯パソコン：段の帯は出ず、今までどおり全部が1画面に出る');
  await p.close(); await b.close();
  console.log(ng?'★NG '+ng+' 件':'すべて○'); process.exit(ng?1:0); })();
