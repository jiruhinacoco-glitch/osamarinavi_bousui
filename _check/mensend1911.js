/* ★§1911・§1912 寸法写真の面積を、現場記録帳へ追加する（見積へ足すのは本人の指示でやめた）
   ①カメラ：「図面・積算へ送る」は無い（面積の合計は出る）
   ②カメラの「保管・登録」で物件に残す → 記録帳のその物件の写真の名前に面積が出る
   ③記録帳：その物件の屋根の一覧に「寸法写真 月/日」の行が1つ増える（平場・立上りの内訳つき）・総数量がその分だけ増える・ほかの物件は変わらない
   ④図面・積算の見積には足さない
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
  const bt=await p.evaluate(()=>({send:!!document.getElementById('osMenSend'), t:(document.getElementById('osYkT')||{}).textContent||''}));
  ok('①面積の合計は出る・「図面・積算へ送る」は無い', !bt.send&&bt.t.includes('平場'+F.toFixed(2))&&bt.t.includes('立上り'+U.toFixed(2)), bt);
  const p0=await ctx.newPage(); await p0.goto(B+K); await p0.waitForFunction(()=>typeof props!=='undefined'&&props.length>0&&typeof nnRoofsOf==='function',null,{timeout:20000});
  const before=await p0.evaluate(()=>{ const o={}; props.forEach(q=>{ const R=nnRoofsOf(q,true); o[q.code]=[R.n,R.tot]; }); return o; }); await p0.close();
  // 保管・登録 → 記録帳
  await p.click('#osKeep'); await p.waitForFunction(()=>{ const o=document.getElementById('ov'), i=document.getElementById('ovI'); return o&&!o.hidden&&i.complete&&i.naturalWidth>0; },null,{timeout:8000});
  await p.waitForFunction(()=>document.getElementById('sBk').options.length>1,null,{timeout:8000});
  const code=await p.evaluate(()=>{ const s=document.getElementById('sBk'); s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true})); return s.value; });
  await p.click('#bKeep'); await p.waitForFunction(()=>/残しました|残せません/.test(document.getElementById('ovb').textContent),null,{timeout:10000}).catch(()=>{});
  const p2=await ctx.newPage(); await p2.goto(B+K); await p2.waitForFunction(()=>window.nnZuPhMap&&typeof nnZuPhotoList==='function',null,{timeout:20000}); await p2.waitForTimeout(600);
  const kl=await p2.evaluate(code=>nnZuPhotoList(code).map(x=>x.memo),code);
  ok('②記録帳：その物件の写真の名前に 平場'+F.toFixed(2)+'㎡・立上り'+U.toFixed(2)+'㎡ が出る', kl.some(m=>m.includes('寸法写真')&&m.includes('平場'+F.toFixed(2)+'㎡')&&m.includes('立上り'+U.toFixed(2)+'㎡')), {code,kl});
  const after=await p2.evaluate(code=>{ const o={}; props.forEach(q=>{ const R=nnRoofsOf(q,true); o[q.code]=[R.n,R.tot]; }); const q=props.find(x=>x.code===code), L=nnRoofsOf(q,true).list; return {o, row:L[L.length-1]}; },code);
  const d=new Date(), nm='寸法写真 '+(d.getMonth()+1)+'/'+d.getDate(), r2=v=>Math.round(v*100)/100;
  ok('③屋根の一覧に「'+nm+'」の行が1つ増える（面積 '+r2(F+U)+'・平場と立上りの内訳）', after.o[code][0]===before[code][0]+1&&after.row.nm===nm&&after.row.area===r2(F+U)&&after.row.parts.length===2&&after.row.parts[0].q===r2(F)&&after.row.parts[1].q===r2(U), after.row);
  ok('③総数量がその分だけ増える（'+before[code][1]+' → '+r2(before[code][1]+F+U)+'）', Math.abs(after.o[code][1]-(before[code][1]+F+U))<0.011, [before[code],after.o[code]]);
  const oth=Object.keys(before).filter(k=>k!==code&&(before[k][0]!==after.o[k][0]||before[k][1]!==after.o[k][1]));
  ok('③ほかの物件は変わらない', oth.length===0, oth.slice(0,5));
  await p2.evaluate(code=>{ const q=props.find(x=>x.code===code); (window.openDetail||window.nnOpenDetail||function(){})(q.id); },code); await p2.waitForTimeout(900);
  await p2.screenshot({path:'/tmp/claude-0/s/589050915223/scratchpad/ms_kr.png'}).catch(()=>{});
  await p2.close();
  const z=await ctx.newPage(); await z.goto(B+Z); await z.waitForFunction(()=>window.nnEstimateData&&document.querySelector('#tl_sample'),null,{timeout:30000});
  await z.evaluate(()=>{ try{nnZMenuClose()}catch(_){ } document.querySelector('#tl_sample').click(); }); await z.waitForFunction(()=>state.polys&&state.polys.length>0,null,{timeout:15000}); await z.waitForTimeout(400);
  const zr=await z.evaluate(()=>nnEstimateData().rows.filter(r=>/写真/.test(r.n)).length);
  ok('④図面・積算の見積には足さない', zr===0&&await z.evaluate(()=>localStorage.getItem('nn_men_send_v1')===null), zr); await z.close();
 }catch(e){ console.log('★NG 途中で止まった '+e.message.slice(0,200)); NG++; }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部○'); process.exit(NG?1:0);
})();
