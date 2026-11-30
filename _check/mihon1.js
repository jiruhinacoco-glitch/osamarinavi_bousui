/* 見本の物件ボタンの確かめ：①まっさらな端末 ②巡回のテスト4件（J110〜J113）を先に入れた端末（番号がぶつかる） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const pre of [false,true]){
  const ctx=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
  await ctx.addInitScript(()=>{try{localStorage.setItem('nn_view_mode','pc')}catch(_){}});
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('http://localhost:8899/index.html'); await p.waitForTimeout(1200);
  const tag=pre?'②先にテスト4件あり':'①まっさら';
  if(pre){ await p.evaluate(()=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById('nnBkTest').click(); }); await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:20000}); }
  await p.evaluate(()=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById('nnBkTest3').click(); });
  await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:30000});
  await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(3000);
  const r=await p.evaluate(()=>{ const q=props.find(x=>/【見本】西区/.test(x.name)); if(!q) return null;
    const codes=props.map(x=>x.code); return {code:q.code, dup:codes.filter((c,i)=>codes.indexOf(c)!==i), jinku:q.jinku.length, extras:q.extras.length, gantt:(q.gantt||[]).length, mt:!!(q.mt&&q.mt.ng),
      files:q.files.length, ph:q.files.filter(f=>f.cat==='photo').length, zu:q.files.filter(f=>f.cat==='zumen').length, doc:q.files.filter(f=>f.cat==='doc').length,
      main:!!(window.nnPhoto2Of&&nnPhoto2Of(q)), def:(nnDefStore[q.code]||[]).length, m:q.m, order:q.order, hosho:q.hosho, sr:!!q.sr, areas:(q.areas||[]).length,
      zs:(JSON.parse(localStorage.getItem('nn_zumen_saves_v1')||'[]').filter(z=>z.code===q.code)).length }; });
  ok(tag+'：見本の物件が入る', !!r, r);
  if(!r){ await ctx.close(); continue; }
  ok(tag+'：番号がほかとぶつからない', !r.dup.length && (!pre || r.code!=='J110'), r);
  ok(tag+'：人工13・追加工事1・まとめ（工程表は画面から外してあるので入れない §543）', r.jinku===13&&r.extras===1&&r.gantt===0&&r.mt, r);
  ok(tag+'：写真6・作成図面4・保管資料8・全体の絵', r.ph===6&&r.zu===4&&r.doc===8&&r.main, r);
  ok(tag+'：タグ5・屋根2・商流・図面・積算の保存1', r.def===5&&r.areas===2&&r.sr&&r.zs===1, r);
  /* 図面・積算で開く（役物も出る） */
  const sid=await p.evaluate(code=>JSON.parse(localStorage.getItem('nn_zumen_saves_v1')).find(z=>z.code===code).id, r.code);
  await p.goto('http://localhost:8899/zumen_sekisan.html?open='+encodeURIComponent(sid)); await p.waitForTimeout(3000);
  const z=await p.evaluate(()=>({polys:state.polys.length, parts:(state.parts||[]).length, lib:(state.parts||[]).filter(it=>nnPartsLib().some(x=>x.id===it.p)).length}));
  ok(tag+'：図面・積算で開ける（屋根2・役物13がすべて登録にある）', z.polys===2&&z.parts===13&&z.lib===13, z);
  /* もう一度押しても増えない */
  if(!pre){ await p.goto('http://localhost:8899/index.html'); await p.waitForTimeout(1000);
    await p.evaluate(()=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById('nnBkTest3').click(); }); await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:30000});
    await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(3000);
    const n=await p.evaluate(()=>({n:props.filter(x=>/【見本】西区/.test(x.name)).length, f:props.find(x=>/【見本】西区/.test(x.name)).files.length}));
    ok(tag+'：2回押しても1件のまま（ファイルも18）', n.n===1&&n.f===18, n); }
  await ctx.close();
 }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
