/* ★§1969 納まり資料作成（shisaku_haru.html）：奥行きをやめて「角を動かす・角を足す・折れ目を付ける」だけで複雑な形を貼る
   ①「奥行き」のボタンが無く「折れ目」がある ②横→縦をなぞると角4つの形になる ③角をつまむとその角だけ動く
   ④辺の真ん中の「＋」をつまむと角が1つ増えて、そこが動く ⑤「折れ目」を押して角から角へなぞると折れ目が1本つき、面が2つに分かれる
   ⑥出来上がり：材料を貼ると、足した角のぶん広がった所も材料の色・折れ目の両がわで色がちがう・折れ目の線が見える
   ⑦「戻る」で折れ目が消える・「進む」で戻る ⑧「折れ目を消す」／角を選んで「この角を消す」（その角の折れ目も消える）
   使い方: node _check/haru1969.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:1200,height:800}}), p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(String(e).slice(0,120)));
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); });
  await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
  const r=await p.evaluate(()=>{ const s=document.getElementById('cv').getBoundingClientRect(), v=nnHaru.view(); return {l:s.left,t:s.top,s:v.s,ox:v.ox,oy:v.oy}; });
  const X=q=>[r.l+q[0]*r.s+r.ox, r.t+q[1]*r.s+r.oy];
  const drag=async(a,z)=>{ a=X(a); z=X(z); await p.mouse.move(a[0],a[1]); await p.mouse.down(); for(let i=1;i<=8;i++) await p.mouse.move(a[0]+(z[0]-a[0])*i/8,a[1]+(z[1]-a[1])*i/8); await p.mouse.up(); await p.waitForTimeout(80); };
  const C=()=>p.evaluate(()=>{ const c=nnHaru.cur; return {P:c.P?c.P.map(q=>q.map(Math.round)):null,F:c.F||null,m:c.m,del:document.getElementById('bDel').textContent}; });
  const near=(a,b,e)=>a&&b&&Math.abs(a[0]-b[0])<=(e||4)&&Math.abs(a[1]-b[1])<=(e||4);
  const pix=q=>p.evaluate(q=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), d=cv.getContext('2d').getImageData(Math.round((q[0]*v.s+v.ox)*v.dpr),Math.round((q[1]*v.s+v.oy)*v.dpr),1,1).data; return [d[0],d[1],d[2]]; },q);
  const bt=await p.evaluate(()=>[...document.querySelectorAll('.ax')].map(b=>b.textContent.replace(/[\s✓]/g,'')));
  ok('①「形」のボタンは 横・縦・折れ目（奥行きは無い）', bt.join()==='横,縦,折れ目', bt);
  await drag([300,600],[700,600]); await drag([300,600],[300,300]); const a=await C();
  ok('②横→縦をなぞると角4つの形になる', a.P&&a.P.length===4&&near(a.P[0],[300,600])&&near(a.P[1],[700,600])&&near(a.P[2],[700,300])&&near(a.P[3],[300,300]), a.P);
  await drag([700,300],[800,250]); const b1=await C();
  ok('③角をつまむとその角だけ動く', b1.P&&b1.P.length===4&&near(b1.P[2],[800,250])&&[0,1,3].every(i=>near(a.P[i],b1.P[i],1)), b1.P);
  /* 下の辺（[300,600]→[700,600]）の真ん中 [500,600] の「＋」を [500,750] へ */
  await drag([500,600],[500,750]); const c1=await C();
  ok('④「＋」をつまむと角が1つ増えて、そこが動く', c1.P&&c1.P.length===5&&near(c1.P[1],[500,750])&&near(c1.P[0],[300,600],1)&&near(c1.P[2],[700,600],1), c1.P);
  /* 折れ目：角0 [300,600] から 角2 [700,600] へ */
  await p.click('.ax[data-a="f"]'); await drag([300,600],[700,600]); const d1=await C(), nf=await p.evaluate(()=>nnHaru.faces(nnHaru.cur).length);
  ok('⑤「折れ目」で角から角へなぞると折れ目が1本つき、面が2つに分かれる', d1.F&&d1.F.length===1&&d1.F[0].join()==='0,2'&&nf===2&&d1.P.length===5, {F:d1.F,nf});
  await p.click('.ax[data-a="f"]'); const w0=await pix([500,680]); await p.click('.mt[data-m="bou"]'); await p.waitForTimeout(100);
  const w1=await pix([500,680]), w2=await pix([500,450]), dk=x=>x[0]<170&&x[1]<170&&x[2]<170;
  /* 折れ目の線：[500,600] のあたりを縦にたどって、白い点線（明るい点）か濃い線があるか */
  const ln=await p.evaluate(()=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), g=cv.getContext('2d'); let mn=999,mx=0; for(let x=380;x<=620;x+=1){ const d=g.getImageData(Math.round((x*v.s+v.ox)*v.dpr),Math.round((600*v.s+v.oy)*v.dpr),1,1).data, l=(d[0]+d[1]+d[2])/3; mn=Math.min(mn,l); mx=Math.max(mx,l); } return [Math.round(mn),Math.round(mx)]; });
  ok('⑥出来上がり：足した角のぶん広がった所も材料の色・折れ目の両がわで色がちがう・折れ目の点線が見える', w0[0]>240&&dk(w1)&&dk(w2)&&w1.join()!==w2.join()&&ln[1]-ln[0]>30, {w0,w1,w2,ln});
  await p.click('#bUndo'); await p.click('#bUndo'); const e1=await C(); await p.click('#bRedo'); await p.click('#bRedo'); const e2=await C();
  ok('⑦「戻る」2回で折れ目が消える・「進む」2回で戻る', e1.F.length===0&&e1.m===''&&e2.F.length===1&&e2.m==='bou', {e1:e1.F,e2:e2.F});
  await p.click('.ax[data-a="f"]'); const f0=await C(); await p.click('#bDel'); const f1=await C(); await p.click('#bUndo');   /* 戻すと「折れ目」の番も終わっている */
  ok('⑧-1 折れ目の番で「折れ目を消す」＝折れ目だけ消える（角は5つのまま）', f0.del==='折れ目を消す'&&f1.F.length===0&&f1.P.length===5, {del:f0.del,F:f1.F});
  await drag([500,750],[500,752]); const g0=await C(); await p.click('#bDel'); const g1=await C();
  ok('⑧-2 角をつまんで選ぶと「この角を消す」＝角が4つに戻る（折れ目は辺と重なるので消える）', g0.del==='この角を消す'&&g1.P.length===4&&g1.F.length===0&&near(g1.P[1],[700,600],1), {del:g0.del,P:g1.P,F:g1.F});
  ok('エラーなし', er.length===0, er);
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,300)); }
 await b.close(); console.log(NG?('★NG '+NG+' 件'):'全部○');
})();
