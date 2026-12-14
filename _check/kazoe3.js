// ★§2017 数える仕組みを1つにそろえる：同じ屋根なら「平面図の割付（wariAgg）」と「作り方の数量（nnMkQty）のいちばん上の平場のシート」の枚数が同じ
//   形：長方形／六角形（斜めの辺）／L字＋中抜き。仕様：1層（重ね張り）と 2層（突きつけの下張り＋重ね張り）。
//   図面でラップを手直ししたとき・巻の切れ目をずらす（千鳥）を切ったときも、両方が同じになる。
//   ★2つの関数どうしの突き合わせに加えて、長方形は手計算とも合わせる：10m×8m・幅1m・サイド100＝0.9mごと→9列。
//     巻10m：ずらさない＝1列1枚で9枚／ずらす（千鳥）＝2・4・6・8列目が 5m＋5m の2枚になるので 9＋4＝13枚。
// 使い方: node _check/kazoe3.js [zumen_sekisan.html]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
const near=(a,b,e)=>Math.abs(a-b)<=(e||0.011);
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
const S=(id,code,steps,t)=>({id,presetId:null,code,name:'検査 '+code,cat:'改質アスファルトシート防水',sub:'自社仕様',src:'自社',ap:'自社',note:'',memo:'',createdAt:1,updatedAt:t,steps});
const st=(no,w,mk)=>({no:String(no),w,matId:null,matName:'',srcP:'',u:null,coef:null,mk});
const SPECS={v:1,items:[
 S('k1','K-1',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'砂付',{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:100})],5),
 S('k2','K-2',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'下張り',{bu:'hira',how:'tsuki',dir:'L',sw:1,sl:10,lapS:100}),st(3,'砂付',{bu:'hira',how:'kasane',sw:1,sl:8,lapS:120,lapL:150})],6),
 /* 国交省と同じ記号の自社仕様（幅・巻が国交省の表と違う） */
 S('k3','AS-T1',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'砂付',{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:100})],7)]};
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({...devices['Desktop Chrome'],serviceWorkers:'block'});
 await ctx.addInitScript(s=>{ if(!localStorage.getItem('nn_specs_v1')) localStorage.setItem('nn_specs_v1',s); },JSON.stringify(SPECS));
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const R=await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
   const E=()=>({h:300,w:250,k:'para'}), poly=(pts,holes)=>({name:'A',lv:0,pts:pts.map(q=>({x:q[0],y:q[1]})),holes:(holes||[]).map(h=>({pts:h.map(q=>({x:q[0],y:q[1]})),edges:h.map(()=>({k:'none',h:0,w:0}))})),edges:pts.map(E)});
   const SH={rect:[[[0,0],[10,0],[10,8],[0,8]]], hex:[[[0,0],[11,0],[14,4],[14,9],[5,9],[0,6]]], L:[[[0,0],[23,0],[23,7],[9,7],[9,15],[0,15]],[[[3,3],[5,3],[5,5],[3,5]]]]};
   const run=(code,shape,opt)=>{ state.scaleM=1; state.parts=[]; state.polys=[poly(SH[shape][0],SH[shape][1])]; state.active=0; state.chidori=true; delete state.lapFrom;
     setSpec(code); if(opt&&opt.lap!=null){ setLap(opt.lap); setEndLap(opt.end); } if(opt&&opt.chidori===false) state.chidori=false;
     const w=wariAgg(), q=nnMkQty(code); let top=null; if(q) q.Q.forEach(x=>{ if(x.st.bu==='hira'&&(x.st.how==='kasane'||x.st.how==='tsuki')) top=x; });
     const wl=w?[].concat(...w.by.map(x=>x.lens)).sort((a,b)=>a-b).map(v=>v.toFixed(3)).join(','):'', ql=top?top.lens.slice(0,top.n).sort((a,b)=>a-b).map(v=>v.toFixed(3)).join(','):'';
     return {w:w?w.nPieces:null, q:top?top.n:null, same:wl===ql, sw:spec().sheetW, rl:spec().rollLen, lap:[state.lapMm,state.endLapMm]}; };
   const out=[]; for(const code of ['K-1','K-2','AS-T1']) for(const shape of ['rect','hex','L']) out.push([code+' '+shape, run(code,shape)]);
   out.push(['K-2 L 図面でラップを 150/200 に手直し', run('K-2','L',{lap:150,end:200})]);
   out.push(['K-2 L 巻の切れ目をずらさない', run('K-2','L',{chidori:false})]);
   out.push(['K-1 rect ずらさない', run('K-1','rect',{chidori:false})]);
   return out; });
 R.forEach(([name,r])=>ok(name+'：割付と作り方の枚数・1枚ずつの長さが同じ', r.w!=null&&r.w===r.q&&r.same, '割付'+r.w+'枚／作り方'+r.q+'枚（幅'+r.sw+'・巻'+r.rl+'・ラップ'+r.lap.join('/')+'）'));
 const k1=R.find(x=>x[0]==='K-1 rect')[1]; ok('K-1 長方形 10m×8m・ずらす＝13枚（手計算）', k1.w===13&&k1.q===13, k1.w+' / '+k1.q);
 const k0=R.find(x=>x[0]==='K-1 rect ずらさない')[1]; ok('K-1 長方形 10m×8m・ずらさない＝9枚（手計算）', k0.w===9&&k0.q===9, k0.w+' / '+k0.q);
 const a1=R.find(x=>x[0]==='AS-T1 rect')[1]; ok('国交省と同じ記号の自社仕様は、割付も自社の幅1m・巻10mで数える', a1.sw===1&&a1.rl===10, '幅'+a1.sw+'・巻'+a1.rl);
 /* ---- §2018 ① 屋根ごとに仕様が違う図面：ラップはその屋根の仕様の値。割付も作り方も同じ枚数 ----
      屋根1＝図面全体の仕様 K-1（サイド100・エンド100・巻10m）10m×8m → 9列・千鳥で13枚
      屋根2＝K-2 に変えた屋根（サイド120・エンド150・巻8m）10m×8m → 0.88mごと10列。どの列も2枚（8m＋残り／4m＋残り）＝20枚（図面の100で数えると9列＝18枚になる） */
 const M2=await p.evaluate(()=>{ const E=()=>({h:300,w:250,k:'para'}), R=(x0,y0)=>[[x0,y0],[x0+10,y0],[x0+10,y0+8],[x0,y0+8]].map(q=>({x:q[0],y:q[1]}));
   state.scaleM=1; state.parts=[]; state.chidori=true; delete state.lapFrom; state.polys=[{name:'A',lv:0,pts:R(0,0),holes:[],edges:[E(),E(),E(),E()]},{name:'B',lv:0,spec:'K-2',pts:R(20,0),holes:[],edges:[E(),E(),E(),E()]}]; state.active=0; setSpec('K-1');
   const w=wariAgg(), top=c=>{ let t=null; const q=nnMkQty(c); if(q) q.Q.forEach(x=>{ if(x.st.bu==='hira'&&(x.st.how==='kasane'||x.st.how==='tsuki')) t=x; }); return t; }, by=c=>(w.by.find(x=>x.code===c)||{});
   return {w1:by('K-1').nPieces, w2:by('K-2').nPieces, q1:top('K-1').n, q2:top('K-2').n, r1:by('K-1').rolls, r2:by('K-2').rolls, h1:top('K-1').rollsH, h2:top('K-2').rollsH, a1:top('K-1').rolls, lap2:[nnLapOf('K-2').s,nnLapOf('K-2').e]}; });
 ok('屋根ごとの仕様：K-1 の屋根＝13枚（割付も作り方も・手計算）', M2.w1===13&&M2.q1===13, JSON.stringify(M2));
 ok('屋根ごとの仕様：K-2 の屋根は K-2 のラップ（120/150）で数えて20枚（割付も作り方も・手計算）', M2.w2===20&&M2.q2===20&&M2.lap2.join('/')==='120/150', M2.w2+' / '+M2.q2);
 ok('巻数：作り方の「平場だけの巻数」が、割付の巻数と同じ', M2.r1===M2.h1&&M2.r2===M2.h2&&M2.h1>0, 'K-1 '+M2.r1+'/'+M2.h1+'巻・K-2 '+M2.r2+'/'+M2.h2+'巻（K-1 立上り込み '+M2.a1+'巻）');
 /* ---- §2018 ② 仕様・材料の「複雑な形の見本」（osamari3d.js）の数が、同じ形を図面・積算で数えた数と同じ ----
      見本の形：六角形 (0,0)(11,0)(14,4)(14,9)(5,9)(0,6)／ハト小屋 6〜8 × 3.5〜5（中抜き・壁の高さ0.3）／立上り 高さ0.4・天端0.15／(14,9)-(5,9) は段つき（上がり0.25・出0.2・上がり0.25）
      手計算：面積＝靴ひもの式 112.5 − ハト小屋 3 ＝ 109.5㎡ */
 const VAL={lap:100,lapE:150,kake:150,lapST:100,lapLT:100,iri:200,de:0,drain:500};
 const p2=await ctx.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto('http://localhost:8899/shiyo_toroku.html'); await p2.waitForTimeout(1500);
 const D=await p2.evaluate(async(V)=>{ NN_OSM.openDemo(V,{sw:1,sl:10}); for(let i=0;i<100&&!(NN_OSM._three&&NN_OSM._three.state&&NN_OSM._three.state.info);i++) await new Promise(r=>setTimeout(r,200)); const I=NN_OSM._three.state.info; return {area:I.area,pieces:I.pieces,bandA:I.bandA,bandN:I.bandN}; },VAL);
 await p2.close();
 const Z=await p.evaluate(()=>{ const sp={id:'k9',presetId:null,code:'K-9',name:'見本と同じ',cat:'改質アスファルトシート防水',sub:'自社仕様',src:'自社',ap:'自社',note:'',memo:'',createdAt:1,updatedAt:9,
     steps:[{no:'1',w:'砂付',matId:null,matName:'',srcP:'',u:null,coef:null,mk:{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:150,lapST:100,kake:150}}]};
   const o=JSON.parse(localStorage.getItem('nn_specs_v1')); o.items.push(sp); localStorage.setItem('nn_specs_v1',JSON.stringify(o)); return true; });
 await p.reload(); await p.waitForTimeout(2500);
 const Z2=await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
   const E=()=>({h:400,w:150,k:'para'}), pts=[[0,0],[11,0],[14,4],[14,9],[5,9],[0,6]].map(q=>({x:q[0],y:q[1]})), hp=[[6,3.5],[8,3.5],[8,5],[6,5]].map(q=>({x:q[0],y:q[1]}));
   const edges=pts.map((_,i)=>i===3?{k:'profile',h:0,w:0,profile:{steps:[{up:250,out:200},{up:250,out:0}]}}:E());
   state.scaleM=1; state.parts=[]; state.chidori=true; delete state.lapFrom; state.polys=[{name:'見本',lv:0,pts,holes:[{pts:hp,edges:hp.map(()=>({k:'kabe',h:300,w:0}))}],edges}]; state.active=0; setSpec('K-9');
   const w=wariAgg(), q=nnMkQty('K-9').Q[0]; return {pieces:w.nPieces, n:q.n, area:q.area, areaT:q.areaT, nT:q.nT, prof:!!ek(state.polys[0].edges[3]).profile, hole:(state.polys[0].holes||[]).length}; });
 ok('見本の前提（段つきの辺・中抜きが図面・積算で読めている）', Z2.prof&&Z2.hole===1, JSON.stringify(Z2)+' / 見本 '+JSON.stringify(D));
 ok('見本：平場の面積＝109.5㎡（手計算）で、図面・積算と同じ', near(D.area,109.5,0.01)&&near(Z2.area,109.5,0.01), D.area+' / '+Z2.area);
 ok('見本：平場の枚数が、図面・積算（割付・作り方）と同じ', D.pieces===Z2.pieces&&D.pieces===Z2.n, '見本'+D.pieces+'／割付'+Z2.pieces+'／作り方'+Z2.n);
 ok('見本：立上りの面積・枚数が、図面・積算（作り方）と同じ', near(D.bandA,Z2.areaT,0.02)&&D.bandN===Z2.nT, '見本'+D.bandA.toFixed(2)+'㎡・'+D.bandN+'枚／作り方'+(Z2.areaT||0).toFixed(2)+'㎡・'+Z2.nT+'枚');
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
