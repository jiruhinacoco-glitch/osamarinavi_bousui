/* §1577 平面図PDF：パラペットの辺の外側に天端の帯（幅 W）をかく（本人「図面に天端の表示がないのが気になる」）。
   帯の面積を紙の上で測り、屋根の面積（80㎡）との比で現場の㎡に直して、手計算の天端と突き合わせる（製品の数量の関数は使わない）。
   10×8m・1辺だけ立上りなし・W250：26m×0.25＋出隅2つ×0.25²＝6.625㎡（立上りなしの辺の両はしは角を足さない・§1509）。
   §1578 本人「天端に色はつけない・角の斜め線もいらない」→ 塗りなし・斜めの線なし も見る。
   使い方: node _check/plantenba.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  const r=await p.evaluate(async()=>{ state.scaleM=1; state.parts=[]; state.d3sol=[];
    const pts=[{x:0,y:0},{x:10,y:0},{x:10,y:8},{x:0,y:8}], eds=pts.map(()=>({h:300,w:250,k:'para'})); eds[0]={h:0,w:0,k:'free'};
    state.polys=[{name:'屋根①',lv:0,pts,holes:[],edges:eds}]; state.active=0; saveState(); recalc(); draw();
    let H=''; const ow=window.open; window.open=function(){ return {document:{open(){},write(h){H+=h;},close(){}},focus(){},print(){},location:{}}; };
    try{ nnPlanPDF(); }catch(e){ return {err:String(e)}; } finally{ window.open=ow; } await new Promise(r=>setTimeout(r,300));
    const area=d=>{ const P=[...d.matchAll(/([-0-9.]+) ([-0-9.]+)/g)].map(m=>[+m[1],+m[2]]); let a=0; for(let i=0;i<P.length;i++){ const u=P[i], v=P[(i+1)%P.length]; a+=u[0]*v[1]-v[0]*u[1]; } return Math.abs(a)/2; };
    const roof=H.match(/<path d="(M[^"]+)" fill="url\(#hh\)"/), bands=[...H.matchAll(/<path data-tenba="1" d="(M[^"]+)"/g)];
    if(!roof) return {noroof:1, n:bands.length};
    const k=80/area(roof[1]);   /* 紙の上の1単位²が現場の何㎡か（屋根 10×8＝80㎡ から） */
    /* §1578 天端は塗らない／角の斜め線をかかない（四角い屋根なので、線はぜんぶ縦か横のはず） */
    const filled=/fill="#e4e6e0"/.test(H);
    let diag=[...H.matchAll(/<line x1="([-0-9.]+)" y1="([-0-9.]+)" x2="([-0-9.]+)" y2="([-0-9.]+)"/g)].filter(m=>Math.abs(+m[3]-m[1])>0.3&&Math.abs(+m[4]-m[2])>0.3).length;
    /* 線のついた図形（stroke が none でない path）の辺も見る（前は帯の四角形の縁として斜め線がかかれていた）。方位の矢印（円の中）は除く */
    [...H.matchAll(/<path d="(M[^"]+)"([^>]*)>/g)].forEach(m=>{ const at=m[2]; if(!/stroke="(?!none)/.test(at)) return;
      const P=[...m[1].matchAll(/([-0-9.]+) ([-0-9.]+)/g)].map(x=>[+x[1],+x[2]]);
      for(let i=0;i+1<P.length;i++){ if(Math.abs(P[i+1][0]-P[i][0])>0.3&&Math.abs(P[i+1][1]-P[i][1])>0.3) diag++; } });
    return {n:bands.length, tenba:+(bands.reduce((a,m)=>a+area(m[1]),0)*k).toFixed(3), filled, diag}; });
  ok('平面図PDFに天端の帯が3本ある（立上りなしの辺には無い）', r.n===3, JSON.stringify(r));
  ok('帯の面積が手計算の天端 6.625㎡（±1%）', Math.abs((r.tenba||0)-6.625)<=0.066, JSON.stringify(r));
  ok('天端に色を塗らない（§1578）', r.filled===false, JSON.stringify(r));
  ok('角の斜めの線をかかない（四角い屋根で斜めの線 0本・§1578）', r.diag===0, JSON.stringify(r));
  ok('ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
