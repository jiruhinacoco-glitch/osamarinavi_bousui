/* ★§1968 納まり資料作成（shisaku_haru.html）：反対の角（線の先どうしの向かいの角）もつまんで動かせる
   ①横・縦を引いて材料を貼る→反対の角をつまんで動かす＝その角だけ動く（ほかの3つの角は動かない）
   ②出来上がり：広げた所（前は形の外だった所）が材料の色で塗られている ③「戻る」で元の形に戻る
   ④奥行きも引いたシート（折って貼る）＝反対の角が2つあり、床の面の角を動かしても壁の面の角は動かない
   ⑤断熱材で線3本（箱）は反対の角を出さない ⑥「縦」を消すと、縦を使う面のずらしも消える
   使い方: node _check/haru1968.js [shisaku_haru.html の代わり] */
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
  const F=()=>p.evaluate(()=>nnHaru.faces(nnHaru.cur).map(f=>({t:f.t,p:f.p.map(q=>q.map(Math.round))})));
  const near=(a,b,e)=>Math.abs(a[0]-b[0])<=(e||3)&&Math.abs(a[1]-b[1])<=(e||3);
  const pix=q=>p.evaluate(q=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), d=cv.getContext('2d').getImageData(Math.round((q[0]*v.s+v.ox)*v.dpr),Math.round((q[1]*v.s+v.oy)*v.dpr),1,1).data; return [d[0],d[1],d[2]]; },q);
  /* 横 [300,600]→[700,600]、縦 →[300,300]。反対の角は [700,300] */
  await drag([300,600],[700,600]); await drag([303,597],[300,300]); await p.click('.mt[data-m="bou"]'); await p.waitForTimeout(100);
  const f0=await F(), p0=await pix([820,330]);
  await drag([700,300],[900,250]); const f1=await F(), p1=await pix([820,330]);
  ok('①反対の角をつまむと、その角だけ動く（ほかの3つの角は動かない）', f0.length===1&&near(f0[0].p[2],[700,300])&&near(f1[0].p[2],[900,250],5)&&[0,1,3].every(i=>near(f0[0].p[i],f1[0].p[i],1)), {f0:f0[0].p,f1:f1[0]&&f1[0].p});
  ok('②出来上がり：広げた所が材料の色で塗られている（前は白い写真のまま）', p0[0]>240&&p0[1]>240&&p1[0]<150&&p1[1]<150&&p1[2]<150, {p0,p1});
  await p.click('#bUndo'); const f2=await F(); await p.click('#bRedo'); const f3=await F();
  ok('③「戻る」で元の形・「進む」でまた動かした形', near(f2[0].p[2],[700,300])&&near(f3[0].p[2],[900,250],5), {f2:f2[0].p[2],f3:f3[0].p[2]});
  /* 奥行き →[200,750]。床の面（横×奥行き）の反対の角は [600,750] */
  await p.click('.ax[data-a="w"]'); await drag([303,603],[200,750]); await p.waitForTimeout(100);
  const n=await p.evaluate(()=>nnHaru.corners?nnHaru.corners(nnHaru.cur).map(x=>x.t):[]), g0=await F();
  await drag([600,750],[650,820]); const g1=await F(), uw0=g0.find(f=>f.t==='uw'), uw1=g1.find(f=>f.t==='uw'), uv0=g0.find(f=>f.t==='uv'), uv1=g1.find(f=>f.t==='uv');
  ok('④折って貼るシート：反対の角が2つ。床の面の角を動かしても壁の面の角は動かない', n.length===2&&uw1&&near(uw1.p[2],[650,820],5)&&near(uv0.p[2],uv1.p[2],1)&&near(uv1.p[2],[900,250],5), {n,uw:uw1&&uw1.p[2],uv:uv1&&uv1.p[2]});
  await p.click('.mt[data-m="dan"]'); const nb=await p.evaluate(()=>nnHaru.corners(nnHaru.cur).length);
  ok('⑤断熱材で線3本（箱）は反対の角を出さない', nb===0, nb);
  await p.click('.mt[data-m="bou"]'); await p.click('.ax[data-a="v"]'); await p.click('#bDel'); await p.waitForTimeout(100);
  const cc=await p.evaluate(()=>JSON.stringify(nnHaru.cur.c)), h=await F();
  ok('⑥「縦」を消すと、縦を使う面のずらしは消え、床の面のずらしは残る', !/uv/.test(cc)&&/uw/.test(cc)&&h.length===1&&near(h[0].p[2],[650,820],5), {cc,h:h[0]&&h[0].p[2]});
  ok('エラーなし', er.length===0, er);
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,300)); }
 await b.close(); console.log(NG?('★NG '+NG+' 件'):'全部○');
})();
