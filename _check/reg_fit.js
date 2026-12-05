/* §1802 新規物件登録（スマホ）：縦は高さを詰める／横は窓を広げて左右2列
   使い方：node _check/reg_fit.js [kirokucho_demo.html]   （http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,t)=>{ console.log((c?'○ ':'★NG ')+t); if(!c) ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const open=async(vp,notch)=>{ const p=await b.newPage({viewport:vp,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+F); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelector('#dashboard .nn-dnav button')); await p.waitForTimeout(600);
    if(notch) await p.evaluate(()=>{ const h=document.documentElement; h.style.setProperty('--nnsal','59px'); h.setAttribute('data-nnnotch','l'); });
    await p.evaluate(()=>openModal()); await p.waitForFunction(()=>{ const m=document.querySelector('#modalbg .modal'); return m&&m.getBoundingClientRect().height>200; }); await p.waitForTimeout(500); return p; };
  const meas=p=>p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), R=e=>e.getBoundingClientRect(), r=R(m), h=R(m.querySelector('h3')), c=R(m.querySelector('.mclose')), bt=R(m.querySelector('.btns')), tp=R(m.querySelector('.nnSrTop')), bd=R(document.getElementById('nnSrBand'));
    const bs=[...m.querySelectorAll('.btns button')].map(R), kihon=R(document.getElementById('f_kaisu'));
    const vis=[...m.querySelectorAll('input,select,button')].filter(e=>R(e).width>0).length;
    return {W:document.documentElement.clientWidth,H:document.documentElement.clientHeight,l:r.left,rt:r.right,t:r.top,bm:r.bottom,sh:m.scrollHeight,ch:m.clientHeight,sw:m.scrollWidth,cw:m.clientWidth,hh:h.height,
      cin:c.top>=h.top-1&&c.bottom<=h.bottom+1&&c.right<=r.right, bth:bt.height, brow:Math.max(...bs.map(x=>(x.top+x.bottom)/2))-Math.min(...bs.map(x=>(x.top+x.bottom)/2)), bh:Math.max(...bs.map(x=>x.height)),
      tpR:tp.right, tpT:tp.top, bdL:bd.left, bdT:bd.top, kL:kihon.left, kR:kihon.right, vis, tanka:R(document.getElementById('f_tanka')||m).width}; });
  /* 縦 */
  let p=await open({width:393,height:852}); let k=await meas(p);
  ok(k.hh<=42 && k.cin,'①縦：題名の帯は1段（高さ '+Math.round(k.hh)+'≦42）で、✕は帯の中');
  ok(k.brow<3 && k.bth<=58 && k.bh>=34,'②縦：下のボタン3つは1段（帯の高さ '+Math.round(k.bth)+'≦58・ボタンの高さ '+Math.round(k.bh)+'≧34）');
  ok(k.bm-k.t>=k.H-12,'③縦：窓は画面の高さいっぱいまで使う（'+Math.round(k.bm-k.t)+'／'+k.H+'）');
  ok(k.sh<=k.ch*1.65 && k.sh<=1400,'④縦：中身は1.65画面ぶん以内（中身 '+k.sh+'／見える高さ '+k.ch+'＝'+(k.sh/k.ch).toFixed(2)+'画面）');
  ok(k.sw<=k.cw+1,'⑤縦：横にはみ出さない（'+k.sw+'／'+k.cw+'）');
  const v0=k.vis;
  await p.evaluate(()=>document.getElementById('f_advBtn').click()); await p.waitForTimeout(400); const v1=(await meas(p)).vis;
  ok(v1>v0,'⑥縦：「詳細入力」を押すまで細かい欄は畳んである（押す前 '+v0+'個→押した後 '+v1+'個）');
  await p.close();
  /* 横（カメラが左のつもり） */
  p=await open({width:852,height:393},true); k=await meas(p);
  ok(k.l>=59 && k.l<=70 && k.W-k.rt<=8,'⑦横：窓は画面いっぱい（カメラ側だけよける。左 '+Math.round(k.l)+'／右 '+Math.round(k.W-k.rt)+'）');
  ok(k.bdL>=k.tpR && Math.abs(k.bdT-k.tpT)<=12,'⑧横：左に工事名・住所・ステータス、右に商流が並ぶ（左の右端 '+Math.round(k.tpR)+'≦右の左端 '+Math.round(k.bdL)+'）');
  ok(k.kR<=k.bdL && k.kL>=k.l,'⑨横：基本情報は左の列に入る');
  ok(k.sh<=k.ch*2.4,'⑩横：中身は2.4画面ぶん以内（中身 '+k.sh+'／見える高さ '+k.ch+'＝'+(k.sh/k.ch).toFixed(2)+'画面）');
  ok(k.sw<=k.cw+1 && k.cin && k.hh<=42 && k.brow<3,'⑪横：横にはみ出さず、✕は帯の中、ボタンは1段');
  ok(k.vis===v0,'⑫横：見えている欄の数は縦と同じ（畳んだ欄が勝手に開かない。横 '+k.vis+'／縦 '+v0+'）');
  await p.evaluate(()=>document.getElementById('f_advBtn').click()); await p.waitForTimeout(400); const v2=(await meas(p)).vis;
  ok(v2===v1,'⑬横：「詳細入力」を押すと縦と同じ数だけ開く（'+v2+'／'+v1+'）');
  await p.close(); await b.close();
  console.log(ng?'★NG '+ng+' 件':'すべて○'); process.exit(ng?1:0); })();
