/* ★§1911 寸法写真の面積を、図面・積算と記録帳へ渡す
   ①カメラ：面積の合計の欄に「図面・積算へ送る」→ 押すと nn_men_send_v1 に 平場・立上りの㎡ が入る・ボタンが「送り済み」になる（スマホ幅で欄からはみ出さない）
   ②図面・積算：見積の行に「平場防水（写真の寸法）」「立上り防水（写真の寸法）」が足される（数量＝小数1位・単価＝いまの仕様の㎡単価）。見積の窓に「外す」→ 外すと行が消える
   ③中身がこわれていても落ちない・足さない
   ④記録帳：カメラの「保管・登録」で物件に残す → 記録帳のその物件の写真の名前に面積が出る
   検算は、この検査の中で掛け算した値と突き合わせる。使い方: node _check/mensend1911.js [camera.html] [zumen_sekisan.html] [kirokucho_demo.html] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const C=process.argv[2]||'camera.html', Z=process.argv[3]||'zumen_sekisan.html', K=process.argv[4]||'kirokucho_demo.html', B='http://localhost:8899/';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const ctx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const p=await ctx.newPage(); await p.goto(B+C); await p.waitForFunction(()=>typeof nnEntryPick==='function'&&typeof nnOsOpen==='function',null,{timeout:20000}); await p.waitForTimeout(800);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await p.waitForTimeout(400);
  // 線4本・名札2つ（平場 7200×700／立上り 7200×300）
  await p.evaluate(()=>{ const S=nnOsState(); S.dims.push({a:{x:300,y:150},b:{x:300,y:1050},v:'7200',id:'A',c:'#1a4fd0'},{a:{x:300,y:700},b:{x:1000,y:700},v:'700',id:'B',c:'#ff2d2d'},{a:{x:200,y:400},b:{x:300,y:400},v:'300',id:'C',c:'#1c9e3c'},
     {t:1,k:'m',a:{x:650,y:500},b:{x:650,y:500},s:'平場',ln:['A','B'],c:'#ff2d2d'},{t:1,k:'m',a:{x:650,y:900},b:{x:650,y:900},s:'立上り',ln:['A','C'],c:'#1c9e3c'}); });
  await p.click('#osMen'); await p.click('#osMen');   // かき直させる（合計の欄が出る）
  await p.waitForTimeout(400);
  const F=7200*700/1e6, U=7200*300/1e6;
  const bt=await p.evaluate(()=>{ const x=document.getElementById('osMenSend'), t=document.getElementById('osYkT'); if(!x) return null; const r=x.getBoundingClientRect(), q=t.getBoundingClientRect(); return {t:x.textContent, in:r.left>=q.left-0.5&&r.right<=q.right+0.5&&r.bottom<=q.bottom+0.5&&r.width>60, vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth}; });
  ok('①面積の合計の欄に「図面・積算へ送る」がある（欄の中・横にはみ出さない）', !!bt&&/送る/.test(bt.t)&&bt.in&&bt.sw<=bt.vw+1, bt);
  if(!bt) throw new Error('送るボタンが無い');
  await p.click('#osMenSend'); await p.waitForTimeout(300);
  const st=await p.evaluate(()=>({o:JSON.parse(localStorage.getItem('nn_men_send_v1')||'null'), t:document.getElementById('osMenSend').textContent}));
  ok('①押す＝平場 '+F+'・立上り '+U+' が置かれる・ボタンが「送り済み」', st.o&&Math.abs(st.o.f-F)<1e-9&&Math.abs(st.o.u-U)<1e-9&&st.o.rows.length===2&&/送り済み/.test(st.t), st);
  await p.screenshot({path:'/tmp/claude-0/s/589050915223/scratchpad/ms_cam.png'}).catch(()=>{});
  // ④ 保管・登録 → 記録帳
  await p.click('#osKeep'); await p.waitForFunction(()=>{ const o=document.getElementById('ov'), i=document.getElementById('ovI'); return o&&!o.hidden&&i.complete&&i.naturalWidth>0; },null,{timeout:8000});
  await p.waitForFunction(()=>document.getElementById('sBk').options.length>1,null,{timeout:8000});
  const code=await p.evaluate(()=>{ const s=document.getElementById('sBk'); s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true})); return s.value; });
  await p.click('#bKeep'); await p.waitForFunction(()=>/残しました|残せません/.test(document.getElementById('ovb').textContent),null,{timeout:10000}).catch(()=>{});
  const p2=await ctx.newPage(); await p2.goto(B+K); await p2.waitForFunction(()=>window.nnZuPhMap&&typeof nnZuPhotoList==='function',null,{timeout:20000}); await p2.waitForTimeout(600);
  const kl=await p2.evaluate(code=>nnZuPhotoList(code).map(x=>x.memo),code);
  ok('④記録帳：その物件の写真の名前に 平場'+F.toFixed(2)+'㎡・立上り'+U.toFixed(2)+'㎡ が出る', kl.some(m=>m.includes('寸法写真')&&m.includes('平場'+F.toFixed(2)+'㎡')&&m.includes('立上り'+U.toFixed(2)+'㎡')), {code,kl});
  await p2.close();
  // ② 図面・積算
  const z=await ctx.newPage(); await z.goto(B+Z); await z.waitForFunction(()=>window.nnEstimateData&&window.nnMitsuOpen&&document.querySelector('#tl_sample'),null,{timeout:30000});
  await z.evaluate(()=>{ try{nnZMenuClose()}catch(_){ } document.querySelector('#tl_sample').click(); }); await z.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:15000}); await z.waitForTimeout(500);
  const R=()=>z.evaluate(()=>{ const D=nnEstimateData(); return {rows:D.rows.filter(r=>/写真の寸法/.test(r.n)).map(r=>({n:r.n,q:r.q,u:r.u,p:r.p})), hp:+D.sp.prices.hira, tp:+D.sp.prices.tachi, all:D.rows.length}; });
  let e=await R(); const r1=v=>Math.round(v*10)/10;
  ok('②見積に2行足される（数量 '+r1(F)+'／'+r1(U)+'㎡・単価＝いまの仕様の㎡単価）', e.rows.length===2&&e.rows[0].q===r1(F)&&e.rows[1].q===r1(U)&&e.rows[0].p===e.hp&&e.rows[1].p===e.tp&&e.hp>0, e);
  await z.evaluate(()=>nnMitsuOpen()); const has=await z.waitForSelector('#nm_menx',{timeout:8000}).then(()=>true).catch(()=>false);
  const tx=has?await z.evaluate(()=>{ const m=document.getElementById('nm_men'), r=m.getBoundingClientRect(); return {t:m.textContent, in:r.left>=-0.5&&r.right<=document.documentElement.clientWidth+0.5}; }):null;
  ok('②見積の窓に「寸法写真から受け取った面積…外す」が出る', has&&tx.t.includes(F.toFixed(2))&&tx.t.includes(U.toFixed(2)), tx);
  await z.screenshot({path:'/tmp/claude-0/s/589050915223/scratchpad/ms_zu.png'}).catch(()=>{});
  if(has){ await z.click('#nm_menx'); await z.waitForTimeout(500); }
  e=await R(); const gone=await z.evaluate(()=>localStorage.getItem('nn_men_send_v1')===null&&!document.getElementById('nm_men'));
  ok('②「外す」で行が消える・窓は開いたまま', e.rows.length===0&&gone&&await z.evaluate(()=>!!document.getElementById('nnMitsuPick')), {rows:e.rows,gone});
  const n0=e.all; const bad=[];
  for(const v of ['{','[1,2]','{"f":"x","u":1}','{"f":-1,"u":2}','{"f":0,"u":0}','null','"a"']){ const r=await z.evaluate(v=>{ localStorage.setItem('nn_men_send_v1',v); try{ const D=nnEstimateData(); return D.rows.length; }catch(e){ return 'ERR '+e.message; } },v); if(r!==n0) bad.push([v,r]); }
  await z.evaluate(()=>localStorage.removeItem('nn_men_send_v1'));
  ok('③中身がこわれていても落ちない・足さない', bad.length===0, bad);
  await z.close();
 }catch(e){ console.log('★NG 途中で止まった '+e.message.slice(0,200)); NG++; }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部○'); process.exit(NG?1:0);
})();
