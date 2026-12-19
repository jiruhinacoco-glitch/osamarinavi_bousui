/* §2070 日新工業（§2071 メルタン21を足したので、件数はアスファルトのカタログ分だけを数える）（日アス「アスファルト防水の仕様」）のメーカー仕様が入っているか・メーカーごとに分かれて出るか
   使い方：node _check/nsspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const nsAll=SPECS.filter(o=>o.mk==='日新工業'), ns=nsAll.filter(o=>/アスファルト防水の仕様/.test(o.src)), tj=SPECS.filter(o=>o.mk==='田島ルーフィング');
   const g=c=>{ const s=ns.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   setMaker('日新工業'); showView('mk'); const c1=document.getElementById('cntMk').textContent;
   const rows1=(typeof inTab==='function')&&SPECS.filter(inTab).every(o=>o.mk==='日新工業');
   setMaker('田島ルーフィング'); showView('mk'); const c2=document.getElementById('cntMk').textContent;
   const ids=ns.map(o=>o.id);
   return {nAll:nsAll.length,n:ns.length,t:tj.length,c1,c2,rows1,first:ids[0],last:ids[ids.length-1],t577:(tj[tj.length-1]||{}).id,
     sc1:g('SC-1'),fpi11:g('FPI-11'),ca10:g('CA-10'),uniq:new Set(ns.map(o=>o.code)).size,
     cats:ns.every(o=>['アスファルト防水','改質アスファルトシート防水'].includes(o.cat)),
     src:ns.every(o=>/p\.\d+$/.test(o.src)), tail:ns.every(o=>/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===101,'日新工業（アスファルト防水の仕様カタログ）の仕様が101件（'+r.n+'）');
 ok(r.t===577&&r.t577==='MKT577','田島の577件・番号はそのまま');
 ok(r.first==='MKT578'&&r.last==='MKT678','日新工業の番号はMKT578〜678（'+r.first+'〜'+r.last+'）');
 ok(r.c1===String(r.nAll)&&r.c2==='577','メーカーを替えると件数が替わる（'+r.c1+'／'+r.c2+'）');
 ok(r.rows1,'日新工業を選んだとき、ほかのメーカーの仕様が混ざらない');
 ok(r.uniq===101,'仕様番号の重複なし');
 ok(r.sc1==='1:カスタムプライマーE:0.2,2:CAシートS:—,3:CAキャップ:—,3:クリンアス:1.2,4:プレノカラー遮熱:0.5','SC-1の工程がカタログp.26と同じ');
 ok(r.fpi11==='1:プライマーAQ:0.2,2:ピロウエルドE:—,3:シェーン20:—,3:シグマート:1.2,4:シェーン20:—,4:シグマート:1.2,5:シェーン20:—,5:シグマート:1.2,6:シグマート:1.5,7:BKボードE:—,8:PTクロス:—,8:USボンドA:0.2,9:保護コンクリート:—','FPI-11の工程がカタログp.41と同じ');
 ok(r.ca10==='1:プライマーAQ:0.2,2:SPホール:—,3:ニューメルタン:—,3:CSコンパウンド:1.5,4:アスファルト舗装:—','CA-10の工程がカタログp.46と同じ');
 ok(r.cats&&r.src&&r.tail,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
