/* §2083 日新工業の材料（nn_catalog.js・maker:'日新工業'）がメーカー別に出るか／仕様の材料照合がメーカーで分かれるか
   使い方：node _check/nsmat.js [zairyo_toroku.html] [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fz=process.argv[2]||'zairyo_toroku.html', fs_=process.argv[3]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+fz,{waitUntil:'load'}); await p.waitForTimeout(800);
 const z=await p.evaluate(()=>{
   const nn=CATALOG.filter(c=>c.maker==='日新工業'), tj=CATALOG.filter(c=>!c.maker);
   const r={nn:nn.length,tj:tj.length,ids:nn.every(c=>/^N\d{3}$/.test(c.i)),uniq:new Set(CATALOG.map(c=>c.i)).size===CATALOG.length,
     src:nn.every(c=>/ p\.\S+$/.test(c.pg)&&/AI読取/.test(c.bk)),
     pb:(nn.find(c=>c.n==='プレストコート')||{}).pk, cs:(nn.find(c=>c.n==='CAシート15')||{}).cv};
   if(typeof view!=='undefined'&&view!=='cat'&&typeof setView==='function') setView('cat');
   setMaker('日新工業'); r.cntN=document.getElementById('cntCat').textContent; r.rowsN=document.querySelectorAll('#list .ghead').length;
   r.listHasPrest=/プレストコート/.test(document.getElementById('list').textContent); r.listHasTj=/アスファルトプライマーSS/.test(document.getElementById('list').textContent);
   setMaker('田島ルーフィング'); r.cntT=document.getElementById('cntCat').textContent; r.tjHasPrest=/プレストコート/.test(document.getElementById('list').textContent);
   const c=nn.find(c=>c.n==='USボンドA'); r.newMk=newItemFromCatalog(c).maker;
   return r; });
 ok(z.tj===574&&z.nn>=500,'田島574品はそのまま、日新工業の材料が入っている（日新 '+z.nn+'品）');
 ok(z.ids&&z.uniq,'日新の番号は N◯◯◯ で、全体で番号の重複なし');
 ok(z.src,'日新の材料はすべて出典（カタログ名 p.◯）と「AI読取」の札つき');
 ok(z.pb==='20kg/缶'&&z.cs===16,'プレストコート 20kg/缶・CAシート15 1巻16㎡（カタログどおり）');
 ok(z.cntN===String(z.nn)&&z.listHasPrest&&!z.listHasTj,'材料登録で日新工業を選ぶと日新の材料だけ出る（'+z.cntN+'品）');
 ok(z.cntT==='574'&&!z.tjHasPrest,'田島を選ぶと田島の574品だけ（日新の品は混ざらない）');
 ok(z.newMk==='日新工業','日新の材料を自社登録するとメーカー名が日新工業になる');
 await p.goto('http://localhost:8899/'+fs_,{waitUntil:'load'}); await p.waitForTimeout(800);
 const s=await p.evaluate(()=>{
   const f=(t,mk)=>matchMats(t,mk).filter(h=>h.type==='item').map(h=>h.id);
   const sp=SPECS.find(o=>o.code==='PN-14'&&o.mk==='日新工業');
   return {nPrest:f('プレストコート','日新工業'),tPrest:f('プレストコート'),nAp:f('アスファルトプライマー','日新工業'),tAp:f('アスファルトプライマー','田島ルーフィング'),
     pn14:sp?sp.steps.filter(st=>matchMats(st.p,sp.mk).some(h=>/^N/.test(h.id))).length:-1,
     sig:matchMats('シグマート','日新工業').filter(h=>h.type==='series').length,
     np:['NP-101S','NP-102S','NP-401S'].map(c=>{ const o=SPECS.find(x=>x.code===c&&x.mk==='日新工業'); if(!o) return 'なし';
       const st=o.steps.find(x=>/NPシート2号S/.test(x.p)); if(!st) return '工程なし';
       return matchMats(st.p,o.mk).map(h=>h.id+':'+((h.ids||[h.id]).every(i=>/^N/.test(i))?'日新':'他社')).join(',')||'未紐付け'; })};
 });
 ok(s.nPrest.length===1&&/^N/.test(s.nPrest[0])&&s.tPrest.length===0,'日新の仕様の「プレストコート」は日新の材料に当たり、田島の仕様では当たらない');
 ok(s.nAp.every(i=>/^N/.test(i))&&s.nAp.length>0&&s.tAp.every(i=>/^M/.test(i))&&s.tAp.length>0,'同じ名前「アスファルトプライマー」でも、メーカーごとに自分の材料に当たる');
 ok(s.pn14===8,'PN-14 の9工程のうち材料のある8工程が日新の材料に当たる（'+s.pn14+'）');
 ok(s.sig===1,'「シグマート」は E・EL・S の3品からサイズを選ぶ形で当たる');
 ok(s.np.every(x=>!/他社|^M/.test(x)&&!/:M/.test(x)),'NP-101S・102S・401S の「NPシート2号S」が田島の「Pシート」に当たらない（'+s.np.join(' / ')+'）');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
