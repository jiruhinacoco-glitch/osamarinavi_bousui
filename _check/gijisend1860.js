/* §1860 擬似施工（shisaku_sekou.html）→ 図面・積算（zumen_sekisan.html）へ数量を送る。
   端から端まで：材料を選んで貼る →「積算へ送る」→ 図面・積算の見積の小窓「材料費の目安」に、手計算どおりの数と金額が足される →「外す」で元に戻る。
   検算：断熱材 2枚×1,500円＝3,000円。防水層＝断熱材2枚の外わくの面積÷8㎡巻を切り上げ×12,000円。単価なしの材料は金額に入らず「数えていない」に出る。
   使い方: node _check/gijisend1860.js [試作ページ] [図面ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const G=process.argv[2]||'shisaku_sekou.html', Z=process.argv[3]||'zumen_sekisan.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:1300,height:900}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8899/'+G);await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
await p.evaluate(()=>{localStorage.removeItem('nn_giji_send_v1');localStorage.setItem('nn_materials_v1',JSON.stringify({v:1,items:[
  {id:'tA',n:'テスト断熱40',c2:'断熱材',sp:'910mm×910mm　厚さ40mm',ou:'枚',cv:0.828,cu:'㎡',price:1500},
  {id:'tB',n:'テストシート',c1:'アスファルト防水',sp:'1m×8m巻　厚さ2.5mm',ou:'巻',cv:8,cu:'㎡',price:12000},
  {id:'tC',n:'単価なし断熱',c2:'断熱材',sp:'910mm×910mm　厚さ25mm',ou:'枚',cv:0.828,cu:'㎡',price:null}]}));});
await p.reload();await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true));
if(!(await p.locator('#bSend').count())){ ok(false,'①〜「積算へ送る」のボタンが無い'); await b.close(); console.log('★NG '+ng+'件'); process.exit(1); }
await p.click('#bMat');await p.selectOption('#sM0','tA');await p.selectOption('#sM1','tB');await p.click('#bMpX');await p.click('#mats .fc[data-m="1"]');await p.click('#bFill');await p.click('#bMat');
const exp=await p.evaluate(()=>{const I=nnGiji.boards.filter(b=>!b.m);return {n:I.length,a:(Math.max(...I.map(b=>b.x+b.w))-Math.min(...I.map(b=>b.x)))*(Math.max(...I.map(b=>b.y+b.d))-Math.min(...I.map(b=>b.y)))/1e6};});
const rolls=Math.ceil(exp.a/8), add=exp.n*1500+rolls*12000;
await p.click('#bSend');
const s1=await p.evaluate(()=>({k:JSON.parse(localStorage.getItem('nn_giji_send_v1')||'null'),bt:document.getElementById('bSend').textContent,nt:document.getElementById('mnt').textContent}));
const r0=s1.k&&s1.k.rows[0], r1=s1.k&&s1.k.rows[1];
ok(s1.k&&s1.k.rows.length===2&&r0.matId==='tA'&&r0.byOu===true&&r0.need===exp.n&&r1.matId==='tB'&&!r1.byOu&&r1.un==='㎡'&&Math.abs(r1.need-exp.a)<0.001,'①「積算へ送る」で、断熱材は枚数（'+exp.n+'枚）・防水層は㎡（'+exp.a.toFixed(2)+'）が置かれる',s1.k&&s1.k.rows);
ok(/送りました/.test(s1.nt)&&s1.bt==='図面・積算を開く','②送ったことが画面に出て、ボタンが「図面・積算を開く」に変わる',[s1.bt,s1.nt]);
await p.click('#bMpX');await p.click('#mats .fc[data-m="0"]');await p.click('#bAdd');await p.click('#bMat');
ok(await p.evaluate(()=>document.getElementById('bSend').textContent)==='積算へ送る','③送ったあとで板を足すと、ボタンは「積算へ送る」に戻る（古い数量のまま開かせない）');
await p.click('#bMpX');await p.click('#bDel');await p.click('#bMat');
ok(await p.evaluate(()=>document.getElementById('bSend').textContent)==='図面・積算を開く','④足した板を消すと、送った数量と同じなので「図面・積算を開く」');
await Promise.all([p.waitForURL(/zumen_sekisan/,{timeout:20000}),p.click('#bSend')]);
ok(true,'⑤「図面・積算を開く」で図面・積算の画面へ移る');
if(Z!=='zumen_sekisan.html') await p.goto('http://localhost:8899/'+Z);
await p.waitForFunction(()=>window.nnMkCost&&window.nnMitsuOpen&&document.querySelector('#tl_sample'),null,{timeout:30000});
await p.evaluate(()=>{try{nnZMenuClose()}catch(_){ } document.querySelector('#tl_sample').click();}); await p.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:15000});
const z=await p.evaluate(()=>{const C1=nnMkCost(), k=localStorage.getItem('nn_giji_send_v1'); localStorage.removeItem('nn_giji_send_v1'); const C0=nnMkCost(); localStorage.setItem('nn_giji_send_v1',k);
  const f=(C,n)=>{const r=C.items.find(x=>x.n===n);return r?{qty:r.qty,cost:r.cost,ext:!!r.ext}:null;};
  return {t0:C0.total,t1:C1.total,a:f(C1,'テスト断熱40'),s:f(C1,'テストシート'),ext:C1.ext||null,ext0:C0.ext||null,m0:C0.miss.length,m1:C1.miss.length};});
ok(z.a&&z.a.qty===exp.n&&z.a.cost===exp.n*1500&&z.s&&z.s.qty===rolls&&z.s.cost===rolls*12000,'⑥図面・積算の材料費に、断熱材 '+exp.n+'枚・防水層 '+rolls+'巻が手計算どおりの金額で入る',[z.a,z.s]);
ok(z.t1-z.t0===add&&z.ext&&z.ext.n===2&&!z.ext0&&z.m1===z.m0,'⑦材料費の合計は、送った分（'+add+'円）だけ増える（図面の分はそのまま）',[z.t0,z.t1]);
await p.evaluate(()=>nnMitsuOpen()); await p.waitForSelector('#nm_cost .cx',{timeout:10000});
const d1=await p.evaluate(()=>({cx:document.querySelector('#nm_cost .cx').textContent,tx:document.querySelector('#nm_cost').textContent}));
ok(/擬似施工（写真）から受け取った数量 2件/.test(d1.cx)&&/テスト断熱40/.test(d1.tx)&&/テストシート/.test(d1.tx),'⑧見積の小窓「材料費の目安」に、受け取った材料と「擬似施工から2件」が出る',d1.cx);
await p.click('#nm_extx'); await p.waitForFunction(()=>document.querySelector('#nnMitsuPick')&&!document.querySelector('#nm_extx'),null,{timeout:10000});
const d2=await p.evaluate(()=>({k:localStorage.getItem('nn_giji_send_v1'),t:nnMkCost().total,tx:(document.querySelector('#nm_cost')||{}).textContent||''}));
ok(d2.k===null&&d2.t===z.t0&&!/テスト断熱40/.test(d2.tx),'⑨「外す」で受け取った数量が消え、材料費は元の金額に戻る',[d2.t,z.t0]);
/* 単価なし・材料なし：金額に入れず「数えていない」に出す */
const z2=await p.evaluate(()=>{const C0=nnMkCost(); localStorage.setItem('nn_giji_send_v1',JSON.stringify({v:1,at:1,rows:[{w:'断熱材',matId:'tC',need:3,un:'枚',byOu:true},{w:'防水層',matId:'',need:2.5,un:'㎡',byOu:false},{w:'防水層',matId:'tA',need:2,un:'m',byOu:false}]}));
  const C=nnMkCost(); localStorage.setItem('nn_giji_send_v1','{こわれた'); const C3=nnMkCost(); localStorage.removeItem('nn_giji_send_v1'); return {d:C.total-C0.total,why:C.miss.slice(C0.miss.length).map(x=>x.why),bad:C3.total-C0.total};});
ok(z2.d===0&&z2.why.length===3&&/単価/.test(z2.why[0])&&/選ばれていない/.test(z2.why[1])&&/合わない/.test(z2.why[2])&&z2.bad===0,'⑩単価なし・材料なし・単位ちがいは金額に入れず理由を出す／こわれた中身でも落ちない',z2);
await p.evaluate(()=>localStorage.removeItem('nn_materials_v1'));
ok(errs.length===0,'⑪ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
