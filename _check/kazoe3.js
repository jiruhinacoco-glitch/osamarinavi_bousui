// ★§2017 数える仕組みを1つにそろえる：同じ屋根なら「平面図の割付（wariAgg）」と「作り方の数量（nnMkQty）のいちばん上の平場のシート」の枚数が同じ
//   形：長方形／六角形（斜めの辺）／L字＋中抜き。仕様：1層（重ね張り）と 2層（突きつけの下張り＋重ね張り）。
//   図面でラップを手直ししたとき・巻の切れ目をずらす（千鳥）を切ったときも、両方が同じになる。
//   ★2つの関数どうしの突き合わせに加えて、長方形は手計算とも合わせる：10m×8m・幅1m・サイド100＝0.9mごと→9列。
//     巻10m：ずらさない＝1列1枚で9枚／ずらす（千鳥）＝2・4・6・8列目が 5m＋5m の2枚になるので 9＋4＝13枚。
// 使い方: node _check/kazoe3.js [zumen_sekisan.html]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
const S=(id,code,steps,t)=>({id,presetId:null,code,name:'検査 '+code,cat:'改質アスファルトシート防水',sub:'自社仕様',src:'自社',ap:'自社',note:'',memo:'',createdAt:1,updatedAt:t,steps});
const st=(no,w,mk)=>({no:String(no),w,matId:null,matName:'',srcP:'',u:null,coef:null,mk});
const SPECS={v:1,items:[
 S('k1','K-1',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'砂付',{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:100})],5),
 S('k2','K-2',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'下張り',{bu:'hira',how:'tsuki',dir:'L',sw:1,sl:10,lapS:100}),st(3,'砂付',{bu:'hira',how:'kasane',sw:1,sl:8,lapS:120,lapL:150})],6),
 /* 国交省と同じ記号の自社仕様（幅・巻が国交省の表と違う） */
 S('k3','AS-T1',[st(1,'プライマー',{bu:'hira',how:'nuru'}),st(2,'砂付',{bu:'hira',how:'kasane',sw:1,sl:10,lapS:100,lapL:100})],7)]};
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['Desktop Chrome'],serviceWorkers:'block'});
 await ctx.addInitScript(s=>{ localStorage.setItem('nn_specs_v1',s); },JSON.stringify(SPECS));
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
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
