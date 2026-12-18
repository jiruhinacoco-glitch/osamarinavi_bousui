/* ★§2062 元請別「表」がダッシュボードの期間に合わせて数える（2026-12-18）
   本人「ユーザーが設定した期間に変更して」（前は期間に関係なく全期間の合計）
   ・期間を 2025/04/01〜2026/03/31 にしたとき、元請ごとの件数・受注額が、RAW からこの検査の中で別に数えた値（契約日がその期間）と一致
   ・全期間にすると、受注済み全部の件数になる
   ・表の上に期間が出る
   使い方：node _check/motokikan.js [ページ]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs');
const FILE=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
const L=fs.readFileSync(FILE,'utf8').split('\n').find(l=>l.startsWith('const RAW='));
const RAW=JSON.parse(L.slice(10,L.lastIndexOf(']')+1));
const want=(f,t)=>{ const M={}; RAW.forEach(r=>{ if(!['kan','kou','keiyaku'].includes(r.st)) return; const d=r.kb||r.cb; if(!d) return; if(f&&d<f) return; if(t&&d>t) return;
  const o=M[r.e]=M[r.e]||{n:0,o:0}; o.n++; o.o+=r.amt; }); return M; };
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1500,height:1000}});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(1500);
const read=()=>p.evaluate(()=>{ const t=document.querySelector('#dashboard .moto-tbl'); if(!t) return null;
  const out={}; [...t.querySelectorAll('tr')].slice(1).forEach(tr=>{ const td=[...tr.children].map(x=>x.innerText.replace(/\s+/g,''));
    const h=td.find(x=>x)||''; const name=tr.children[0].innerText.split('\n')[0].trim();
    const n=+(td.find(x=>/^\d+件$/.test(x))||'0').replace('件',''); const o=+((td.find(x=>/^¥[\d,]+-?$/.test(x))||'0').replace(/[¥,\-]/g,''));
    out[name]={n,o}; });
  const hd=document.querySelector('#dashboard .moto-tbl').closest('.dpanel').querySelector('.housort').innerText.replace(/\s+/g,' ');
  return {out,hd}; });
for(const [f,t] of [['2025-04-01','2026-03-31'],['','']]){
  await p.evaluate(([f,t])=>{ showView('dash'); nnMotoViewSet('tbl'); dashRange.from=f; dashRange.to=t; renderDash(); },[f,t]); await p.waitForTimeout(500);
  const r=await read(), W=want(f,t), diff=[];
  if(!r){ ok(false,'元請別の表が出ない'); continue; }
  Object.keys(W).forEach(h=>{ const g=r.out[h]; if(!g||g.n!==W[h].n||g.o!==W[h].o) diff.push(`${h} 画面${g?g.n+'件/'+g.o:'なし'} 検算${W[h].n}件/${W[h].o}`); });
  Object.keys(r.out).forEach(h=>{ if(!W[h]) diff.push(h+' 画面だけにある'); });
  const nm=f?`${f}〜${t}`:'全期間';
  ok(!diff.length,`${nm}：元請ごとの件数・受注額が検算（契約日がその期間）と一致（${Object.keys(W).length}社）`+(diff.length?'：'+diff.slice(0,3).join(' ／ '):''));
  ok(f?r.hd.includes(f.replace(/-/g,'/'))&&r.hd.includes(t.replace(/-/g,'/')):r.hd.includes('全期間'),`${nm}：表の上に期間が出る（${r.hd}）`);
}
ok(!errs.length,'JSエラーなし'+(errs.length?'：'+errs[0].slice(0,100):''));
console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close(); process.exit(ng?1:0);
})();
