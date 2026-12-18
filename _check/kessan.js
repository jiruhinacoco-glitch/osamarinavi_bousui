/* ★§2053 決算月と元請別「年ごと」の検査（2026-12-18）
   本人「決算月は防水工事業者によって変わる。契約のときに教えてもらうので、いろんな月に対応できるように」
   ・決算月を 3月／12月／9月 にしたとき、物件の年度・期間の初期値・元請別「年ごと」の数字が、
     記録帳の RAW から**この検査の中で別に計算した値**と一致するか（検算に nnFy を使わない）
   ・決算月は端末に保存され、開き直しても効いているか
   ・3月決算のときの札（2024年度の見本で決めた形：丸彦＝毎年安定／日本ハウズイング＝利益が減少／大和・道北＝増えている）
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
  const wantN=fyOf('2025-03-09',km)+'年度';
  ok(r.nendo===wantN,`${km}月決算：J002（契約 2025-03-09）の年度 ${r.nendo}（検算 ${wantN}）`);
  let diff=[]; Object.keys(E.M).forEach(h=>Object.keys(E.M[h]).forEach(y=>{ const a=E.M[h][y], g=(r.out[h]||{})[y]; if(!g||g.o!==a.o||Math.abs(g.g-a.g)>1) diff.push(`${h} ${y}: 画面 ${g?g.o+'/'+g.g:'なし'} 検算 ${a.o}/${a.g}`); }));
  Object.keys(r.out).forEach(h=>Object.keys(r.out[h]).forEach(y=>{ if(!(E.M[h]&&E.M[h][y])) diff.push(`${h} ${y}: 画面だけにある`); }));
  ok(!diff.length,`${km}月決算：元請×年度の受注・粗利がすべて検算と一致`+(diff.length?'：'+diff.slice(0,3).join(' ／ '):''));
  if(km===3){ const want=['丸彦渡辺建設:flat','日本ハウズイング:down','大和ライフネクスト:up','道北防水工業（株）:up'];
    ok(want.every(w=>r.j.includes(w)),'3月決算の札（丸彦＝毎年安定・日本ハウズイング＝利益が減少・大和/道北＝増えている）：'+r.j.slice(0,5).join(' ')); }
}
/* 開き直しても決算月が効いている（9月のまま） */
await p.reload({waitUntil:'load'}); await p.waitForTimeout(1500);
const rr=await p.evaluate(()=>({km:nnKessan(), n:(props.find(q=>q.code==='J002')||{}).nendo, from:dashRange.from}));
ok(rr.km===9&&rr.n==='2024年度'&&rr.from==='2025-10-01',`開き直しても9月決算のまま（決算月 ${rr.km}・J002 ${rr.n}・期間 ${rr.from}）`);
/* 画面：年ごと → 表 */
await p.evaluate(()=>{ showView('dash'); nnMotoViewSet('yr'); }); await p.waitForTimeout(400);
const v1=await p.evaluate(()=>({rows:document.querySelectorAll('#dashboard .myr').length, sel:(document.querySelector('#dashboard .myr-ks select')||{}).value}));
ok(v1.rows>=1&&v1.sel==='9',`「年ごと」に元請の行が出て、決算月の欄が9月（行 ${v1.rows}・欄 ${v1.sel}）`);
await p.evaluate(()=>nnMotoViewSet('tbl')); await p.waitForTimeout(400);
const v2=await p.evaluate(()=>({tbl:!!document.querySelector('#dashboard .moto-tbl'), rows:document.querySelectorAll('#dashboard .myr').length}));
ok(v2.tbl&&!v2.rows,'「表」に戻すと元の表が出る');
await p.evaluate(()=>{ try{ localStorage.removeItem('nn_kessan_v1'); localStorage.removeItem('nn_moto_view_v1'); }catch(_){ } });
ok(!errs.length,'JSエラーなし'+(errs.length?'：'+errs[0].slice(0,100):''));
console.log(ng?'★NG 合計 '+ng:'○ すべて合格');
await b.close(); process.exit(ng?1:0);
})();
