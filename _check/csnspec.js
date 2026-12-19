/* §2082 日新工業 クリンアスNEO・クリンアスNEOスプレー・プレストシステムのメーカー仕様が入っているか
   使い方：node _check/csnspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/クリンアスNEO（環境|クリンアスNEOスプレー工法 p|プレストシステム（湿気/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const neo=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>x.p==='クリンアスNEO').reduce((t,x)=>t+(+x.pu),0)*10)/10:0; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id), allC=SPECS.filter(o=>o.mk==='日新工業').map(o=>o.code);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,uniqC:new Set(allC).size===allC.length,
     fcni:g('FCNI-1'),vk:g('FCN-1VK'),vm:g('FCS-VM'),pn12v:g('PN-12V'),pn14:g('PN-14'),pr12:g('PR-12'),pv:g('PN-11 立上り'),
     neo:['FCN-1','FCNI-1'].map(neo),
     ap:['PN-11','PN-14','PR-13','PN-55','FCN-1'].map(c=>(mt.find(o=>o.code===c)||{}).ap),
     all:mt.every(o=>o.cat==='アスファルト防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===27,'3冊の仕様が27件（'+r.n+'）');
 ok(r.first==='MKT950'&&r.last==='MKT976'&&r.uniqId&&r.uniqC,'番号はMKT950〜976で、番号も記号も重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.fcni==='クリンアスNEO:1.2,CAシート15:—,クリンアスNEO:1.2,BKボードE:—,USボンドA:0.2,PTクロス:—,仕上材（記号の末尾で選ぶ・p.4）:—','FCNI-1（断熱）がクリンアスNEOカタログp.4と同じ');
 ok(r.vk==='クリンアスNEO:1.2,CAシート15:—,クリンアスNEO:1.2,USプライマーC2:0.2,クールキャップ（マルチシール併用）:—,仕上塗料（記号の末尾で選ぶ・p.5）:0.5','FCN-1VK（立上り砂付）がp.5と同じ');
 ok(r.neo.join('/')==='2.4/2.4','クリンアスNEOの量の合計がカタログの使用量2.4kg/㎡と同じ（'+r.neo.join('／')+'）');
 ok(r.vm==='クリンアスNEOスプレー:1.5,フレタフマット:—,クリンアスNEOスプレー:0.8,クリンアスNEOスプレー:0.8,クリンアスNEOスプレー:0.8','FCS-VM（スプレー立上り塗膜）がスプレーカタログp.5と同じ');
 const T='仕上塗料（記号の末尾で選ぶ・p.5）:0.5';
 ok(r.pn12v==='カスタムプライマーE:0.2,カスタムM:—,USボンドA:0.8,シェーンボード:—,プレストS:—,プレストコート:1.2,プレストキャップK:—,'+T,'PN-12V（防湿層あり断熱）がプレストp.4と同じ');
 ok(r.pn14==='カスタムプライマーE:0.2,プレストS:—,プレストコート:1.2,プレスト15:—,プレストコート:1.2,BKボードE:—,USボンドA:0.2,PTクロス:—,仕上材（記号の末尾で選ぶ・p.7）:—','PN-14（保護断熱・9工程）がp.6と同じ');
 ok(r.pr12==='AQシーラー:1.5,プレストF:—,プレストコート:1.2,プレストキャップK:—,'+T,'PR-12（改修）がp.8と同じ');
 ok(r.pv==='カスタムプライマーE:0.2,プレストF:—,プレストコートV:1.5,プレストキャップK:—,'+T,'露出の立上り（共通）がp.4と同じ');
 ok(r.ap.join('/')==='新築のみ/新築のみ/改修のみ//','新築・改修の区別（'+r.ap.join('／')+'）');
 ok(r.all,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
