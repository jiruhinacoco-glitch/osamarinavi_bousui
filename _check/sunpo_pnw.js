/* ★§1775 寸法写真作成（PC）：左の欄をつまみで狭めても、ボタンが隠れない・字が切れない
   ①欄の幅 220／250／280／300／400px で、どのボタンも欄の中（はみ出さない）・字が切れない・重ならない
   ②つまみ（#osRz）で一番狭く（220px）したときも同じ
   使い方: node _check/sunpo_pnw.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:830}});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForTimeout(900);
  const chk=()=>p.evaluate(()=>{ const pn=document.getElementById('osPn'), P=pn.getBoundingClientRect();
    const bt=[...pn.querySelectorAll('button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0);
    const R=bt.map(x=>{ const q=x.getBoundingClientRect(); return {t:(x.textContent.trim()||x.title||x.getAttribute('aria-label')||'').slice(0,8),l:q.left,r:q.right,t0:q.top,b:q.bottom,cut:x.scrollWidth>x.clientWidth+1}; });
    const out=R.filter(q=>q.l<P.left-0.5||q.r>P.right+0.5).map(q=>q.t), cut=R.filter(q=>q.cut).map(q=>q.t);
    const ov=[]; for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++){ const a=R[i],c=R[j]; if(a.l<c.r-1&&c.l<a.r-1&&a.t0<c.b-1&&c.t0<a.b-1) ov.push(a.t+'/'+c.t); }
    return {w:Math.round(P.width),n:R.length,out,cut,ov}; });
  for(const w of [220,250,280,290,295,300,400]){
    await p.evaluate(w=>{ document.getElementById('osv').style.setProperty('--osPnW',w+'px'); },w); await p.waitForTimeout(200);
    const r=await chk(); ok('①欄の幅 '+w+'px：はみ出し・字切れ・重なりなし', r.n>=16&&!r.out.length&&!r.cut.length&&!r.ov.length, r);
  }
  await p.evaluate(()=>{ document.getElementById('osv').style.setProperty('--osPnW','300px'); }); await p.waitForTimeout(150);
  const z=await p.evaluate(()=>{ const q=document.getElementById('osRz').getBoundingClientRect(); return {x:q.left+q.width/2,y:q.top+q.height/2}; });
  await p.mouse.move(z.x,z.y); await p.mouse.down(); await p.mouse.move(z.x-300,z.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(200);
  const r2=await chk(); ok('②つまみで一番狭くしても同じ', r2.w<=240&&!r2.out.length&&!r2.cut.length&&!r2.ov.length, r2);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
