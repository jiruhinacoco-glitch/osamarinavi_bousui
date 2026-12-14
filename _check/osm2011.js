// ★§2011 3Dで決めた納まりが「作り方」（st.mk）に入り、図面・積算の数量（nnMkQty）に出る
//   ①仕様・材料：3Dの窓で 継ぎ目120・張り掛け200・入隅300・出隅200・ドレン400角 を選んで決定 → 工程の mk に入る（sp.osm は残さない）
//   ②図面・積算：10m×8m・四周パラペット（高さ300・天端250）・ドレン2か所 の屋根で、手で計算した値と合う
//   ③「入れない」に戻すと、足した工程が消える
// 使い方: node _check/osm2011.js [shiyo_toroku.html] [zumen_sekisan.html]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F1=process.argv[2]||'shiyo_toroku.html', F2=process.argv[3]||'zumen_sekisan.html';
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
const near=(a,b,e)=>Math.abs(a-b)<=(e||0.011);
const SPECS={v:1,items:[{id:'t2011',presetId:null,code:'ASI-T1',name:'検査用',cat:'改質アスファルトシート防水',sub:'自社仕様',src:'自社',ap:'自社',note:'',memo:'',createdAt:1,updatedAt:1,
  steps:[{no:'1',w:'プライマー塗り',matId:null,matName:'',srcP:'',u:0.2,coef:null,mk:{bu:'hira',how:'nuru'}},
         {no:'2',w:'砂付ルーフィング張り',matId:null,matName:'',srcP:'',u:null,coef:null,mk:{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:100}}]}]};
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});
 await ctx.addInitScript(s=>{ if(!localStorage.getItem('nn_specs_v1')) localStorage.setItem('nn_specs_v1',s); },JSON.stringify(SPECS));
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+F1); await p.waitForTimeout(1500);
 const has=await p.evaluate(()=>{ document.body.classList.remove('nn-pick'); sel={type:'mine',id:'t2011'}; showViewKeepSel('mine'); selectAndShow(sel); return !!document.querySelector('#osmPanel button')&&typeof osmWrite==='function'; });
 ok('①仕様の画面に「3Dで納まりを決める」がある（作り方に入れる版）',has);
 if(has){
  await p.click('#osmPanel button'); await p.waitForFunction(()=>window.NN_OSM&&NN_OSM._three,null,{timeout:20000});
  const pick=async(tab,f,v)=>{ await p.click('#nnOsm [data-tab="'+tab+'"]'); await p.click('#nnOsm .ops [data-f="'+f+'"][data-v="'+v+'"]'); };   /* ★§2013 札（tab）の中に項目（f）が複数ある */
  await pick('hira','lap',120); await pick('hira','lapE',150); await pick('tachi','kake',200); await pick('tachi','lapST',50); await pick('tachi','lapLT',200); await pick('iri','iri',300); await pick('de','de',200); await pick('drain','drain',400);
  await p.click('#nnOsm [data-ok]'); await p.waitForTimeout(500);
  const S=await p.evaluate(()=>{ const sp=JSON.parse(localStorage.getItem('nn_specs_v1')).items.find(x=>x.id==='t2011'); const at=k=>sp.steps.find(s=>s.mk&&s.mk.at===k); const sh=sp.steps.find(s=>s.mk&&s.mk.how==='kasane');
    return {n:sp.steps.length, lapS:sh&&sh.mk.lapS, lapL:sh&&sh.mk.lapL, lapST:sh&&sh.mk.lapST, lapLT:sh&&sh.mk.lapLT, kake:sh&&sh.mk.kake, iri:at('iri')&&at('iri').mk.w, de:at('de')&&at('de').mk.w, dr:at('drain')&&at('drain').mk.w, osm:('osm' in sp), nos:sp.steps.map(s=>s.no).join(',')}; });
  ok('①平場のサイドラップ120・エンドラップ150が、重ね張りの工程に別々に入る（§2013）',S.lapS===120&&S.lapL===150,JSON.stringify(S));
  ok('①立上りのサイドラップ50・エンドラップ200が、平場とは別に入る（§2013）',S.lapST===50&&S.lapLT===200);
  ok('①張り掛け200が入る',S.kake===200);
  ok('①入隅300・出隅200・ドレン400角の工程ができる（2→5工程・番号は1から続き）',S.n===5&&S.iri===300&&S.de===200&&S.dr===400&&S.nos==='1,2,3,4,5',S.nos);
  ok('①別の入れ物（sp.osm）を残さない',S.osm===false);
  // ② 図面・積算
  const q=await ctx.newPage(); q.on('pageerror',e=>errs.push(e.message));
  await q.goto('http://localhost:8899/'+F2); await q.waitForTimeout(2500);
  const Q=await q.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
    const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
    state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; state.chidori=true; setSpec('ASI-T1');   /* ★§2017 仕様は画面と同じ入口（setSpec）で選ぶ＝仕様のラップが図面に入る */
    const D=(nnPartsLib()||[]).find(x=>x.kind==='drain'); state.parts=[{p:D.id,x:8,y:8},{p:D.id,x:20,y:16},{p:D.id,x:200,y:200}];   /* 3つ目は屋根の外 */
    const r=nnMkQty('ASI-T1'); if(!r) return null; const by=k=>r.Q.find(x=>x.st.bu===k), sh=r.Q.find(x=>x.st.how==='kasane');
    return {iri:by('iri')&&by('iri').len, iriA:by('iri')&&by('iri').marea, de:by('de')&&by('de').len, dn:by('drain')&&by('drain').n, dA:by('drain')&&by('drain').marea, lap:sh.st.lapS, lapE:sh.st.lapL, kake:sh.st.kake, areaT:sh.areaT, area:sh.area, nT:sh.nT, n:sh.n}; });
  ok('②図面・積算が作り方を読める',!!Q,JSON.stringify(Q));
  if(Q){
   ok('②入隅の増し張り＝四周36m・幅0.3＝10.8㎡',near(Q.iri,36)&&near(Q.iriA,10.8),Q.iri+'m '+Q.iriA+'㎡');
   ok('②出隅の増し張り＝天端のあるパラペット36m',near(Q.de,36),Q.de+'m');
   ok('②ドレンの増し張り＝屋根の中の2か所・0.4角×2＝0.32㎡',Q.dn===2&&near(Q.dA,0.32,0.001),Q.dn+'か所 '+Q.dA+'㎡');
   ok('②サイド0.12・エンド0.15・張り掛け0.2で数える',near(Q.lap,0.12,1e-6)&&near(Q.lapE,0.15,1e-6)&&near(Q.kake,0.2,1e-6));
   /* 手計算：立上りは1m幅をサイド50重ね＝0.95mごと。10m→11枚・8m→9枚 ×2面ずつ＝40枚（平場の120で数えると 0.88mごと＝12・10で44枚になる） */
   ok('②立上りの枚数は、立上りのサイドラップ50で数える＝40枚（§2013）',Q.nT===40,Q.nT+'枚');
   /* 手計算：平場 10m×8m。列は 0.88mごと（8÷0.88＝9.09→10列）。巻10m・切れ目を1列おきに半分ずらす（千鳥・§2017）＝2・4・6・8・10列目が 5m＋5m の2枚 → 10＋5＝15枚 */
   ok('②平場の枚数は、平場のサイドラップ120で数える＝15枚（10列・1列おきに2枚）',Q.n===15,Q.n+'枚');
   ok('②立上りのシート＝36m×（高さ0.3＋天端0.25＋張り掛け0.2）＝27㎡',near(Q.areaT,27,0.02),Q.areaT+'㎡');
  }
  // ④ §2012 記号が国交省に無い自社仕様（U-9）も、図面・積算の一覧に出て、作り方で数えられる
  await p.evaluate(()=>{ const o=JSON.parse(localStorage.getItem('nn_specs_v1')); const c=JSON.parse(JSON.stringify(o.items.find(x=>x.id==='t2011'))); c.id='t2012'; c.code='U-9'; c.name='自社の記号の仕様'; c.updatedAt=Date.now(); o.items.push(c); localStorage.setItem('nn_specs_v1',JSON.stringify(o)); });
  const q2=await ctx.newPage(); q2.on('pageerror',e=>errs.push(e.message)); await q2.goto('http://localhost:8899/'+F2); await q2.waitForTimeout(2500);
  const U=await q2.evaluate(()=>{ const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
    const inList=SPECS.some(x=>x.code==='U-9'); state.specCode='U-9'; state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; state.parts=[];
    const r=inList?nnMkQty('U-9'):null, by=k=>r&&r.Q.find(x=>x.st.bu===k); return {inList, code:spec().code, iri:by('iri')&&by('iri').len, n:r?r.Q.length:0}; });
  ok('④自社の記号（U-9）の仕様が図面・積算の一覧にあり、選べる',U.inList&&U.code==='U-9',JSON.stringify(U));
  ok('④その仕様の作り方で数えられる（入隅36m・5工程）',near(U.iri||0,36)&&U.n===5);
  /* ⑤ §2013 平面図の割付のラップ（サイド state.lapMm／エンド state.endLapMm）に、仕様で決めた値が入る（U-9 を選び直したとき） */
  const W=await q2.evaluate(()=>{ state.lapMm=100; state.endLapMm=100; setSpec('U-9'); return [state.lapMm,state.endLapMm,document.getElementById('lapmm').value,document.getElementById('endlapmm').value]; });
  ok('⑤平面図の割付のラップが、仕様の サイド120・エンド150 になる',W[0]===120&&W[1]===150&&String(W[2])==='120'&&String(W[3])==='150',JSON.stringify(W));
  /* ⑥ §2014 複雑な形：五角形の屋根（斜めの辺あり）＋1辺は自由断面（上がり400・出300＝展開0.7m）。手計算と合う
       頂点(m)：(0,0)(10,0)(12,4)(6,9)(0,6)。面積＝靴ひもの式で80㎡。辺＝10／√20＝4.4721／√61＝7.8102／√45＝6.7082／6 → 周長34.9905m
       入隅＝全周34.9905m（自由断面の辺も床との角はある）／出隅＝天端のあるパラペットだけ＝24.9905m
       立上りのシート＝24.9905×（0.3＋0.25＋張り掛け0.2）＋10×（0.7＋0.2）＝18.7429＋9＝27.7429㎡ */
  const G=await q2.evaluate(()=>{ const E=()=>({h:300,w:250,k:'para'}); state.scaleM=1; state.specCode='U-9';
    state.polys=[{name:'五角形',lv:0,pts:[{x:0,y:0},{x:10,y:0},{x:12,y:4},{x:6,y:9},{x:0,y:6}],holes:[],edges:[{k:'profile',h:0,w:0,profile:{steps:[{up:400,out:300}]}},E(),E(),E(),E()]}]; state.parts=[];
    const r=nnMkQty('U-9'), by=k=>r.Q.find(x=>x.st.bu===k), sh=r.Q.find(x=>x.st.how==='kasane'); return {area:sh.area, iri:by('iri').len, de:by('de').len, areaT:sh.areaT, n:sh.n, prof:!!ek(state.polys[0].edges[0]).profile}; });
  ok('⑥自由断面の辺として読めている（検査の前提）',G.prof,JSON.stringify(G));
  ok('⑥五角形の平場＝80㎡・シートが割り付く',near(G.area,80,0.01)&&G.n>0,G.area+'㎡ '+G.n+'枚');
  ok('⑥入隅＝全周34.99m／出隅＝パラペットだけ24.99m',near(G.iri,34.9905,0.01)&&near(G.de,24.9905,0.01),G.iri+' / '+G.de);
  ok('⑥立上りのシート＝27.74㎡（自由断面は展開した長さ0.7mで数える）',near(G.areaT,27.7429,0.02),G.areaT+'㎡');
  /* ⑦ §2016 実際の屋根の3Dの「見せ方」：①平らな面でラップの黄色が出る／ふつうに戻すと消える／②帯の面で立上りのシート（青）が出る */
  const VW=await q2.evaluate(async()=>{ const E=()=>({h:400,w:250,k:'para'}); state.scaleM=1; state.specCode='U-9'; delete state.d3mkView;
    state.polys=[{name:'六角形',lv:0,pts:[{x:0,y:0},{x:11,y:0},{x:14,y:4},{x:14,y:9},{x:5,y:9},{x:0,y:6}],holes:[],edges:[E(),E(),E(),E(),E(),E()]}]; state.parts=[]; state.active=0; try{recalc();}catch(_){ } setTab('d3');
    const wait=ms=>new Promise(r=>setTimeout(r,ms)); await wait(1500); nnMkSet(4); await wait(1200);
    const count=()=>{ let yel=0, blue=0, n=0; T.scene.traverse(o=>{ if(o.name!=='nnMkLayer'&&o.name!=='nnMkLayerSkel') return; const c=o.geometry.attributes.color; if(o.name==='nnMkLayer') n+=c.count;
        for(let i=0;i<c.count;i++){ const r=c.getX(i),g=c.getY(i),b=c.getZ(i); if(o.name==='nnMkLayer'&&r>0.95&&Math.abs(g-0.8)<0.02&&b<0.02) yel++; if(o.name==='nnMkLayer'&&b>r+0.2&&b>0.5) blue++; } }); return {yel,blue,n}; };
    const out={btn:document.querySelectorAll('#nnMkQty [data-vw]').length, normal:count()};
    /* スマホは1つのボタンを押すたびに ふつう→色分け→①→②→③→ふつう と切り替わる */
    const seq=[]; for(let i=0;i<5;i++){ document.querySelector('#nnMkQty [data-vw]').click(); await wait(1200); const k=state.d3mkView||''; seq.push(k); out[k||'back']=count(); } out.seq=seq.join('>'); out.view=state.d3mkView||''; return out; });
  ok('⑦見せ方のボタンがあり、押すたびに 色分け→①→②→③→ふつう と切り替わる（スマホ）',VW.btn===1&&VW.seq==='all>flat>band>point>',JSON.stringify(VW));
  ok('⑦ふつうの絵には黄色も青も無い',VW.normal.yel===0&&VW.normal.blue===0);
  ok('⑦「①平らな面」でラップの黄色が出る',VW.flat.yel>0,VW.flat.yel+'頂点');
  ok('⑦「②帯の面」で立上りのシート（青）とサイドラップの黄色が出る',VW.band.blue>0&&VW.band.yel>0,VW.band.blue+' / '+VW.band.yel);
  ok('⑦「ふつう」に戻すと、もとの絵と同じ頂点の数に戻る',VW.back.n===VW.normal.n&&VW.back.yel===0&&VW.view==='',VW.normal.n+'→'+VW.back.n);
  await q2.close();
  /* ⑧ §2019 拡大・縮小のボタンと、透け具合のつまみ（納まりの窓・見本・図面積算の見せ方） */
  await p.bringToFront(); await p.click('#osmPanel button'); await p.waitForFunction(()=>window.NN_OSM&&NN_OSM._three,null,{timeout:20000}); await p.waitForTimeout(600);
  const Z8=await p.evaluate(async()=>{ const w=ms=>new Promise(r=>setTimeout(r,ms)), st=()=>NN_OSM._three.state, d0=st().dist;
    document.querySelector('#nnOsm [data-zm="in"]').click(); await w(150); const d1=st().dist; document.querySelector('#nnOsm [data-zm="out"]').click(); document.querySelector('#nnOsm [data-zm="out"]').click(); await w(150); const d2=st().dist;
    const sl=document.querySelector('#nnOsm input[data-al]'), see0=st().see; sl.value='80'; sl.dispatchEvent(new Event('input',{bubbles:true})); await w(150);
    let op=1; NN_OSM._three.model.traverse(o=>{ if(o.isMesh&&o.material.transparent&&o.material.opacity<0.5&&o.material.opacity>0.1) op=o.material.opacity; });
    const r={d0,d1,d2,see0,see1:st().see,alpha:st().alpha,op}; document.querySelector('#nnOsm [data-x]').click(); return r; });
  ok('⑧納まりの窓：＋拡大で近づき、－縮小で離れる',Z8.d1<Z8.d0&&Z8.d2>Z8.d1,JSON.stringify(Z8));
  ok('⑧納まりの窓：透け具合を80にすると、透かしが入り、シートの見え具合が0.2になる',!Z8.see0&&Z8.see1&&Math.abs(Z8.alpha-0.2)<0.001&&Math.abs(Z8.op-0.2)<0.001);
  { const q3=await ctx.newPage(); q3.on('pageerror',e=>errs.push(e.message)); await q3.goto('http://localhost:8899/'+F2); await q3.waitForTimeout(2500);
    const A8=await q3.evaluate(async()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu'); const w=ms=>new Promise(r=>setTimeout(r,ms)), E=()=>({h:400,w:250,k:'para'});
      state.scaleM=1; state.parts=[]; delete state.d3mkAlpha; state.polys=[{name:'A',lv:0,pts:[{x:0,y:0},{x:10,y:0},{x:10,y:8},{x:0,y:8}],holes:[],edges:[E(),E(),E(),E()]}]; state.active=0; setSpec('U-9'); try{recalc();}catch(_){ } setTab('d3'); await w(1500);
      state.d3mkView='band'; nnMkSet(4); await w(1200);
      const op=()=>{ let v=null; T.scene.traverse(o=>{ if(o.name==='nnMkLayerSkel') v=o.material.opacity; }); return v; }, o0=op(), sl=document.querySelector('#nnMkQty input.al'); if(!sl) return {sl:false,o0};
      sl.value='90'; sl.dispatchEvent(new Event('input',{bubbles:true})); await w(100); const o1=op(); sl.dispatchEvent(new Event('change',{bubbles:true})); await w(1200); const o2=op();
      const r={sl:true,o0,o1,o2,saved:state.d3mkAlpha}; delete state.d3mkView; delete state.d3mkAlpha; nnMkSet(4); return r; });
    ok('⑧図面・積算の見せ方：透け具合のつまみがあり、90にすると見え具合が0.4→0.1になる（作り直しても残る）',A8.sl&&Math.abs(A8.o0-0.4)<0.001&&Math.abs(A8.o1-0.1)<0.001&&Math.abs(A8.o2-0.1)<0.001,JSON.stringify(A8));
    await q3.close(); }
  // ③ 入れないに戻す
  await p.bringToFront(); await p.click('#osmPanel button'); await p.waitForFunction(()=>window.NN_OSM&&NN_OSM._three,null,{timeout:20000});
  await pick('de','de',0); await pick('drain','drain',0); await pick('hira','lapE',0); await p.click('#nnOsm [data-ok]'); await p.waitForTimeout(500);
  const S2=await p.evaluate(()=>{ const sp=JSON.parse(localStorage.getItem('nn_specs_v1')).items.find(x=>x.id==='t2011'); const sh=sp.steps.find(s=>/砂付/.test(s.w));
    return {n:sp.steps.length, de:sp.steps.some(s=>s.mk&&s.mk.at==='de'), dr:sp.steps.some(s=>s.mk&&s.mk.at==='drain'), how:sh.mk.how, dir:sh.mk.dir, lapS:sh.mk.lapS}; });
  ok('③出隅・ドレンを「入れない」にすると足した工程が消える（5→3工程）',S2.n===3&&!S2.de&&!S2.dr,JSON.stringify(S2));
  ok('③エンドだけ「突きつけ」にすると、突きつけ（長手だけ）・サイド120は残る（§2013）',S2.how==='tsuki'&&S2.dir==='L'&&S2.lapS===120);
  await p.click('#osmPanel button'); await p.waitForFunction(()=>window.NN_OSM&&NN_OSM._three,null,{timeout:20000}); await pick('hira','lap',0); await p.click('#nnOsm [data-ok]'); await p.waitForTimeout(500);
  const S3=await p.evaluate(()=>{ const sp=JSON.parse(localStorage.getItem('nn_specs_v1')).items.find(x=>x.id==='t2011'); const sh=sp.steps.find(s=>/砂付/.test(s.w)); return {how:sh.mk.how,dir:sh.mk.dir}; });
  ok('③サイドも「突きつけ」にすると、突きつけ（長手も幅方向も）になる',S3.how==='tsuki'&&S3.dir==='both');
 }
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
