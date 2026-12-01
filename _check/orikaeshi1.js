/* 言葉の途中で2行に折れない（§1626・本人「埋め戻しがなぜか2行。そういうの全部直して。このウィンドウに限らず」）。
   node _check/orikaeshi1.js [ディレクトリ（直す前の版を置いた所。省略＝いまの版）]
   ①全11ページの最初の画面（PC 1440×900／スマホ 390×844）で、短い言葉（2〜14文字の1つのかたまり）が途中で折れていない
   ②図面・積算の「下地処理」ウィンドウ（一覧・記録・屋根えらび）と右側の下地処理の表で、折れも「…で隠れた文字」も無い（スマホ 375×667 も）
   ③ボタンを押して開く画面（§1627）：新規物件登録・施工中の現場の表・現場一覧（記録帳 PC）／積算の表（図面 サンプル PC）／仕様登録・発注・国交省仕様のスマホ表示・矩計図作成（スマホ）
   ※文の途中で自然に折れる説明文（「（あとで続けられます）」）は対象外 */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const scan=require('./_tools/orikaeshi_scan.js');
const BASE='http://localhost:8899/'+(process.argv[2]?process.argv[2].replace(/\/?$/,'/'):'');
const SKIP=['（あとで続けられます）'];
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
const PAGES=['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
const clean=a=>a.filter(x=>!SKIP.some(s=>x.includes(s)));
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [tag,w,h,ph] of [['PC',1440,900,0],['スマホ',390,844,1]]){
  const bad=[];
  for(const pg of PAGES){
   const ctx=await b.newContext(Object.assign({viewport:{width:w,height:h},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
   const p=await ctx.newPage(); p.on('dialog',d=>d.accept());
   await p.goto(BASE+pg+'.html'); await p.waitForTimeout(2500);
   clean((await p.evaluate(scan)).filter(x=>x.startsWith('折れ'))).forEach(x=>bad.push(pg+':'+x));
   await ctx.close(); }
  ok('①'+tag+'：全11ページの最初の画面で言葉が途中で折れていない', !bad.length, bad.slice(0,12)); }
 for(const [tag,w,h,ph] of [['PC',1440,900,0],['スマホ390',390,844,1],['スマホ375',375,667,1]]){
  const ctx=await b.newContext(Object.assign({viewport:{width:w,height:h},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); await p.goto(BASE+'zumen_sekisan.html'); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}]; const E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}];
   state.repairs=nnRepairNormalize([{id:'a',kind:'area',type:'osae',pts:R(3,3,7,6),name:'押えコンクリート 撤去',price:6500,t:80,photos:[]},{id:'b',kind:'area',type:'ume',pts:R(3,3,7,6),name:'撤去部 埋め戻し（ポリマーセメントモルタル）',price:4500,t:30,photos:[]},{id:'c',kind:'area',type:'bari',pts:R(14,2,20,6),name:'バリボード張り（アスファルトパネル 4mm）',price:5200,t:4,roofAll:1,photos:[]}]);
   saveState(); renderPolyList(); draw(); recalc(); nnFitView(); const s=document.getElementById('nnSideBtn'); if(s) s.click(); });
  await p.waitForTimeout(800);
  const bad=[];
  for(const [nm,fn] of [['一覧',()=>nnRepairOpen()],['記録（撤去）',()=>{nnRepairOpen();document.querySelector('#nnRepairDialog [data-id="a"]').click();}],['記録（埋め戻し）',()=>{nnRepairOpen();document.querySelector('#nnRepairDialog [data-id="b"]').click();}],['記録（バリボード）',()=>{nnRepairOpen();document.querySelector('#nnRepairDialog [data-id="c"]').click();}],['屋根えらび',()=>nnRepairPickRoof('chosei')]]){
   await p.evaluate(fn); await p.waitForTimeout(250); clean(await p.evaluate(scan)).forEach(x=>bad.push(nm+':'+x)); }
  ok('②'+tag+'：下地処理のウィンドウと右側の表で、言葉の途中の折れ・隠れた文字が無い', !bad.length, [...new Set(bad)].slice(0,12));
  await ctx.close(); }

 /* ③ ボタンを押して開く画面 */
 const OPEN=[['PC','kirokucho_demo',['＋ 新規作成']],['PC','kirokucho_demo',['施工中の現場 14件']],['PC','kirokucho_demo',['現場一覧']],
   ['PC','zumen_sekisan',['サンプル'],"(()=>{const m=document.getElementById('nnZMenu'); if(m) m.remove(); const s=document.getElementById('nnSideBtn'); if(s) s.click();})()"],
   ['スマホ','shiyo_toroku',['仕様登録']],['PC','shiyo_toroku',['仕様登録']],['スマホ','hacchu',['新規発注']],['スマホ','kokkosho',['スマホ']],['スマホ','zumen_sekisan',['矩計図作成']]];
 for(const [tag,pg,btns,pre] of OPEN){
  const ph=tag!=='PC';
  const ctx=await b.newContext(Object.assign({viewport:ph?{width:390,height:844}:{width:1440,height:900},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  const p=await ctx.newPage(); p.on('dialog',d=>{ if(d.type()==='confirm') d.dismiss(); else d.accept(); });
  await p.goto(BASE+pg+'.html'); await p.waitForTimeout(2200);
  for(const t of btns){ await p.evaluate(t=>{ const L=[...document.querySelectorAll('button,[onclick],summary,[role=button],.tab,a')].filter(e=>e.getBoundingClientRect().width>3); const e=L.find(x=>((x.innerText||x.title||'').replace(/\s+/g,' ').trim()).slice(0,30)===t)||L.find(x=>((x.innerText||'').replace(/\s+/g,' ').trim()).startsWith(t)); if(e) e.click(); },t); await p.waitForTimeout(1000); }
  if(pre){ await p.evaluate(pre); await p.waitForTimeout(1200); }
  const bad=clean(await p.evaluate(scan));
  ok('③'+tag+'：'+pg+(btns.length?'「'+btns.join('→')+'」':'')+'で言葉の途中の折れ・隠れた文字が無い', !bad.length, bad.slice(0,10));
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
