/* ★§2059 見本の入れ替え（2026-12-18）
   本人「大和ライフネクストとかおかしいことになってます／不具合や矛盾が大量に」
   見本（記録帳の RAW）を入れ替えたとき、端末に残っていた「見本への書き換え（edit）・見本の削除（del）」は捨て、
   自分で足した物件（add）は残す。見本の版（NN_SAMPLE_VER）が保存に書かれ、2回目以降は捨てない。
   ・古い保存（版なし）に、見本1番の受注額を 5兆円に書き換えたもの＋見本の削除＋自分で足した物件 を入れて開く
     → 見本1番は RAW の受注額に戻る／削除した見本が戻る／足した物件は残る／保存に版が付く
   ・開いただけでは見本が保存に入らない（§2061）
   ・そのあと見本を書き換えて開き直すと、書き換えは残る（毎回捨ててはいない）
   ・見本の中に矛盾が無い：施工中なのに着工が先／入金予定が締め日より前／完成なのに完成日が先 など（RAW を直接読む）
   使い方：node _check/sampver.js [ページ]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs');
const FILE=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
const src=fs.readFileSync(FILE,'utf8'); const L=src.split('\n').find(l=>l.startsWith('const RAW='));
const RAW=JSON.parse(L.slice(10,L.lastIndexOf(']')+1));
const TODAY='2026-07-25', bad=[];
RAW.forEach(r=>{ const id=r.id;
  if(r.st==='kan'&&!(r.fb&&r.fb<=TODAY)) bad.push(id+' 完成なのに完成日が先');
  if(r.st==='kou'&&!(r.cb&&r.cb<=TODAY&&(!r.fb||r.fb>TODAY))) bad.push(id+' 施工中なのに着工が先／完成済み');
  if(r.st==='keiyaku'&&!(r.kb&&r.kb<=TODAY&&r.cb>TODAY)) bad.push(id+' 契約済の日付が合わない');
  if(r.kb&&r.cb&&r.kb>r.cb) bad.push(id+' 契約より着工が前');
  if(r.cb&&r.fb&&r.cb>r.fb) bad.push(id+' 着工より完成が前');
  if(r.sb&&r.nb&&r.nb<r.sb) bad.push(id+' 入金予定が締め日より前');
  if(r.fb&&r.sb&&r.sb<r.fb) bad.push(id+' 締め日が完成より前');
  if(r.amt>1e9) bad.push(id+' 受注額が10億円超');
});
ok(!bad.length,'見本'+RAW.length+'件に日付・金額の矛盾なし'+(bad.length?'：'+bad.slice(0,4).join(' ／ '):''));
const cnt={}; RAW.forEach(r=>{ if(r.kb) cnt[r.kb.slice(0,7)]=(cnt[r.kb.slice(0,7)]||0)+1; });
const mx=Math.max(...Object.values(cnt)); ok(mx<=6,'契約が1か月に集中していない（いちばん多い月 '+mx+'件）');
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1400,height:900}});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(3200);
/* §2061 開いただけ（何も直していない）なら、見本は「書き換えた」として保存されない（前は124件全部が保存され、見本を直しても届かなかった） */
const e0=await p.evaluate(()=>{ const d=JSON.parse(localStorage.getItem('nn_kirokucho_props_v1')||'null'); return d?Object.keys(d.edit||{}).length:0; });
ok(e0===0,'開いただけでは見本が「書き換えた」扱いで保存されない（'+e0+'件）');
const base=await p.evaluate(()=>{ const q=props.find(x=>x.id===1), r=props.find(x=>x.id===2);
  const e=JSON.parse(nnPropsJson(q)); e.order=5766088421888;
  const a=JSON.parse(nnPropsJson(r)); a.id=101; a.code='J901'; a.name='自分で足した物件テスト';
  localStorage.setItem('nn_kirokucho_props_v1',JSON.stringify({v:1,seq:101,add:[JSON.stringify(a)],edit:{1:JSON.stringify(e)},del:[3]}));
  return {o1:q.order, st:localStorage.getItem('nn_kirokucho_props_v1')}; });
/* 古い版のページが書いた保存のつもり：記録帳を閉じてから（閉じるときの保存で上書きされないように）別のページで入れる */
await p.goto('http://localhost:8899/ver.txt'); await p.evaluate(t=>localStorage.setItem('nn_kirokucho_props_v1',t),base.st);
await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(2600);
const r1=await p.evaluate(()=>{ const d=JSON.parse(localStorage.getItem('nn_kirokucho_props_v1')||'{}');
  return {o1:(props.find(x=>x.id===1)||{}).order, has3:!!props.find(x=>x.id===3), add:!!props.find(x=>x.name==='自分で足した物件テスト'), sv:d.sv, ver:window.NN_SAMPLE_VER}; });
ok(r1.o1===base.o1,`古い見本の書き換え（受注 5兆円）は捨てて見本に戻る（${r1.o1}）`);
ok(r1.has3,'古い保存で消していた見本も戻る');
ok(r1.add,'自分で足した物件は残る');
ok(!!r1.ver&&r1.sv===r1.ver,`保存に見本の版が付く（${r1.sv}）`);
await p.evaluate(()=>{ const q=props.find(x=>x.id===1); q.order=1234567; nnPropsSave(); });
await p.reload({waitUntil:'load'}); await p.waitForTimeout(1500);
const r2=await p.evaluate(()=>(props.find(x=>x.id===1)||{}).order);
ok(r2===1234567,`版が同じなら書き換えは残る（${r2}）`);
await p.evaluate(()=>localStorage.removeItem('nn_kirokucho_props_v1'));
ok(!errs.length,'JSエラーなし'+(errs.length?'：'+errs[0].slice(0,100):''));
console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close(); process.exit(ng?1:0);
})();
