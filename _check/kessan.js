/* ★§2053 決算月と元請別「年ごと」の検査（2026-12-18）
   本人「決算月は防水工事業者によって変わる。契約のときに教えてもらうので、いろんな月に対応できるように」
   ・決算月を 3月／12月／9月 にしたとき、物件の年度・期間の初期値・元請別「年ごと」の数字が、
     記録帳の RAW から**この検査の中で別に計算した値**と一致するか（検算に nnFy を使わない）
   ・決算月は端末に保存され、開き直しても効いているか
   ・札（増えている／毎年安定／利益が減少…）が、しきい値（§2053）からこの検査の中で別に出した札と全社一致するか（§2060 見本を入れ替えたので決め打ちをやめた）
   ・「年ごと」に全部の元請が出るか（§2060 前は5社だけ）／推移の棒が会社ごとの目盛りか（いちばん多い年が満タン）
   ・「表」に戻すと元の表（moto-tbl）が出るか
   使い方：node _check/kessan.js [ページ]（既定 kirokucho_demo.html・http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs');
const FILE=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
/* 検算：RAW を直接読む */
const src=fs.readFileSync(FILE.replace(/^.*\//,'')===FILE?FILE:FILE,'utf8');
const k=src.indexOf('const RAW='); let RAW=null;
try{ let dep=0,i=k+10,st=i; for(;i<src.length;i++){ const ch=src[i]; if(ch==='"'){ i++; while(src[i]!=='"'){ if(src[i]==='\\')i++; i++; } continue; } if(ch==='[')dep++; else if(ch===']'){ dep--; if(!dep){ i++; break; } } } RAW=JSON.parse(src.slice(st,i)); }catch(e){ RAW=null; }
ok(Array.isArray(RAW)&&RAW.length>=124,'見本の物件が読めた（2024年度の見本を足して124件以上）：'+(RAW?RAW.length:'読めない'));
const J2=(RAW||[]).find(r=>r.id==='J002')||{}, J2KB=J2.kb||J2.cb||'2025-01-01';
/* 札の検算（しきい値＝増+10%以上／安定±10%かつ粗利率±2pt／利益減-3pt以上） */
const judge=(A,B)=>{ if(!A||!B||!(A.o>0)||!(B.o>0)) return 'none'; const dO=(B.o-A.o)/A.o*100, dR=B.g/B.o*100-A.g/A.o*100;
  if(dR<=-3) return 'down'; if(dO>=10) return 'up'; if(Math.abs(dO)<=10&&Math.abs(dR)<=2) return 'flat'; if(dO<=-10) return 'less'; return 'mid'; };
const fyOf=(s,km)=>{ const y=+s.slice(0,4), m=+s.slice(5,7); const startM=km%12+1; /* 年度が始まる月（1〜12） */ return startM===1?y:(m>=startM?y:y-1); };
const expect=(km)=>{ const TODAYfy=fyOf('2026-07-25',km), M={};
  (RAW||[]).forEach(r=>{ if(!['kan','kou','keiyaku'].includes(r.st)) return; const d=r.kb||r.cb; if(!d) return; const f=fyOf(d,km); if(f<TODAYfy-2||f>TODAYfy) return;
    const cost=(r.st==='kan'&&Array.isArray(r.a)?r.a:r.y).reduce((a,b)=>a+b,0); const o=M[r.e]=M[r.e]||{};
    const c=o[f]=o[f]||{o:0,g:0}; c.o+=r.amt; c.g+=r.amt-cost; });
  return {fy:TODAYfy,M}; };
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1600,height:1000}});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(1500);
await p.evaluate(()=>{ try{ localStorage.removeItem('nn_kessan_v1'); }catch(_){ } });
await p.reload({waitUntil:'load'}); await p.waitForTimeout(1500);
const has=await p.evaluate(()=>typeof nnMotoYrData==='function'&&typeof nnSetKessan==='function');
ok(has,'決算月と「年ごと」の仕組みがある');
if(!has){ console.log('★NG 合計 '+(ng)); await b.close(); process.exit(1); }
for(const km of [3,12,9]){
  await p.evaluate(m=>{ showView('dash'); nnSetKessan(m); },km); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{ const D=nnMotoYrData(); const out={}; D.rows.forEach(o=>{ out[o.h]={}; Object.keys(o.y).forEach(y=>{ out[o.h][y]={o:o.y[y].o,g:Math.round(o.y[y].g)}; }); });
    const j2=props.find(q=>q.code==='J002'); return {cur:D.cur,out,from:dashRange.from,nendo:j2&&j2.nendo,j:D.rows.map(o=>o.h+':'+o.j.k)}; });
  const E=expect(km);
  ok(r.cur===E.fy,`${km}月決算：いまの年度 ${r.cur}（検算 ${E.fy}）`);
  const startM=km%12+1, fromY=startM<=7?2026:2025;
  const wantFrom=`${fromY}-${String(startM).padStart(2,'0')}-01`;
  ok(r.from===wantFrom,`${km}月決算：期間の初期値 ${r.from}（検算 ${wantFrom}）`);
  const wantN=fyOf(J2KB,km)+'年度';
  ok(r.nendo===wantN,`${km}月決算：J002（契約 ${J2KB}）の年度 ${r.nendo}（検算 ${wantN}）`);
  let diff=[]; Object.keys(E.M).forEach(h=>Object.keys(E.M[h]).forEach(y=>{ const a=E.M[h][y], g=(r.out[h]||{})[y]; if(!g||g.o!==a.o||Math.abs(g.g-a.g)>1) diff.push(`${h} ${y}: 画面 ${g?g.o+'/'+g.g:'なし'} 検算 ${a.o}/${a.g}`); }));
  Object.keys(r.out).forEach(h=>Object.keys(r.out[h]).forEach(y=>{ if(!(E.M[h]&&E.M[h][y])) diff.push(`${h} ${y}: 画面だけにある`); }));
  ok(!diff.length,`${km}月決算：元請×年度の受注・粗利がすべて検算と一致`+(diff.length?'：'+diff.slice(0,3).join(' ／ '):''));
  { const want=Object.keys(E.M).map(h=>h+':'+judge(E.M[h][E.fy-2],E.M[h][E.fy-1])).sort(), got=r.j.slice().sort();
    const bad=want.filter(w=>!got.includes(w));
    ok(!bad.length&&want.length===got.length,`${km}月決算：札が全社（${want.length}社）検算と一致`+(bad.length?'：違う '+bad.slice(0,3).join(' '):'')); }
}
/* 開き直しても決算月が効いている（9月のまま） */
await p.reload({waitUntil:'load'}); await p.waitForTimeout(1500);
const rr=await p.evaluate(()=>({km:nnKessan(), n:(props.find(q=>q.code==='J002')||{}).nendo, from:dashRange.from}));
ok(rr.km===9&&rr.n===fyOf(J2KB,9)+'年度'&&rr.from==='2025-10-01',`開き直しても9月決算のまま（決算月 ${rr.km}・J002 ${rr.n}・期間 ${rr.from}）`);
/* 画面：年ごと → 表 */
await p.evaluate(()=>{ showView('dash'); nnMotoViewSet('yr'); }); await p.waitForTimeout(400);
const v1=await p.evaluate(()=>({rows:document.querySelectorAll('#dashboard .myr').length, all:nnMotoYrData().rows.length, sel:(document.querySelector('#dashboard .myr-ks select')||{}).value,
  /* 推移の棒：各行でいちばん高い受注の棒が満タン（高さ35）か */
  full:[...document.querySelectorAll('#dashboard .myr svg.myg')].map(g=>Math.max(0,...[...g.querySelectorAll('rect[fill="url(#nnMyU)"]')].map(r=>+r.getAttribute('height'))))}));
ok(v1.rows>=6&&v1.rows===v1.all&&v1.sel==='9',`「年ごと」に全部の元請が出て、決算月の欄が9月（行 ${v1.rows}／元請 ${v1.all}・欄 ${v1.sel}）`);
ok(v1.full.length===v1.rows&&v1.full.every(h=>h===35),'推移の棒は会社ごとの目盛り（どの行も、いちばん多い年の棒が満タン）：'+v1.full.join(','));
await p.evaluate(()=>nnMotoViewSet('tbl')); await p.waitForTimeout(400);
const v2=await p.evaluate(()=>({tbl:!!document.querySelector('#dashboard .moto-tbl'), rows:document.querySelectorAll('#dashboard .myr').length}));
ok(v2.tbl&&!v2.rows,'「表」に戻すと元の表が出る');
await p.evaluate(()=>{ try{ localStorage.removeItem('nn_kessan_v1'); localStorage.removeItem('nn_moto_view_v1'); }catch(_){ } });
ok(!errs.length,'JSエラーなし'+(errs.length?'：'+errs[0].slice(0,100):''));
console.log(ng?'★NG 合計 '+ng:'○ すべて合格');
await b.close(); process.exit(ng?1:0);
})();
