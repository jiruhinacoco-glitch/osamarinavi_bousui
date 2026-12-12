/* ★§1966 納まり資料作成（shisaku_haru.html）：戻る／線ごとに消す／拡大・縮小／写真の外へ塗らない
   ①横・縦を引いて「戻る」＝縦が消える、「進む」＝戻る ②（§1969 で変更）折れ目を付ける→「折れ目を消す」＝折れ目だけ消える（横・縦は残る）
   ③2本指で広げる＝大きくなる・指の真ん中の写真の点は動かない ④2本指のあいだは線が増えない ⑤左の「縮小」で元の大きさへ戻る（1倍より小さくならない）
   ⑥写真の外（上下の暗い所）には、貼った形がはみ出さない
   使い方: node _check/haru1966.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(String(e).slice(0,120)));
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); });
  await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
  const G=()=>p.evaluate(()=>{ const s=document.getElementById('cv').getBoundingClientRect(), v=nnHaru.view(); return {l:s.left,t:s.top,v:{s:v.s,ox:v.ox,oy:v.oy,w:v.w,h:v.h,dpr:v.dpr}}; });
  let r=await G(); const X=q=>[r.l+q[0]*r.v.s+r.v.ox, r.t+q[1]*r.v.s+r.v.oy];
  const cdp=await c.newCDPSession(p), T=(t,pts)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i}))});
  const nazoru=async(a,z)=>{ a=X(a); z=X(z); await T('touchStart',[a]); for(let i=1;i<=6;i++) await T('touchMove',[[a[0]+(z[0]-a[0])*i/6,a[1]+(z[1]-a[1])*i/6]]); await T('touchMove',[z]); await p.waitForTimeout(60); await T('touchEnd',[]); await p.waitForTimeout(150); };
  const st=()=>p.evaluate(()=>{ const c=nnHaru.cur; return {u:!!(c.A||c.P),v:!!c.P,f:(c.F||[]).length,m:c.m,del:document.getElementById('bDel').textContent,un:document.getElementById('bUndo').disabled,re:document.getElementById('bRedo').disabled}; });
  await nazoru([300,600],[800,600]); await nazoru([305,595],[300,350]);
  const a0=await st(); await p.click('#bUndo'); const a1=await st(); await p.click('#bRedo'); const a2=await st();
  ok('①「戻る」で直前の線（縦）が消え、「進む」で戻る', a0.v&&!a0.un&&a1.u&&!a1.v&&!a1.re&&a2.v, {a0,a1,a2});
  /* §1969 奥行きをやめた。線ごとに消す＝折れ目だけ消す、に置きかえ：角0 [300,600] → 角2 [800,350] */
  await p.click('.mt[data-m="dan"]'); await p.click('.ax[data-a="f"]'); await nazoru([300,600],[800,350]); const b1=await st(); await p.click('#bDel'); const b2=await st();
  ok('②折れ目を付けると「折れ目を消す」になり、押すと折れ目だけ消える（形・材料は残る）', b1.f===1&&b1.del==='折れ目を消す'&&b2.u&&b2.v&&b2.f===0&&b2.m==='dan', {b1,b2}); await p.click('.ax[data-a="f"]');
  /* 2本指：写真の点 [600,450]（真ん中）をはさんで広げる */
  const m=X([600,450]), n0=await p.evaluate(()=>JSON.stringify(nnHaru.cur));
  await T('touchStart',[[m[0]-40,m[1]]]); await T('touchStart',[[m[0]-40,m[1]],[m[0]+40,m[1]]]);
  for(let i=1;i<=6;i++) await T('touchMove',[[m[0]-40-i*10,m[1]],[m[0]+40+i*10,m[1]]]); await p.waitForTimeout(80);
  await T('touchEnd',[]); await p.waitForTimeout(150);
  const r2=await G(), mid=[r2.l+600*r2.v.s+r2.v.ox, r2.t+450*r2.v.s+r2.v.oy], n1=await p.evaluate(()=>JSON.stringify(nnHaru.cur));
  ok('③2本指で広げると大きくなり（2倍以上）、指の真ん中の写真の点は動かない', r2.v.s>=r.v.s*2&&Math.hypot(mid[0]-m[0],mid[1]-m[1])<3, {s0:r.v.s,s1:r2.v.s,mid,m});
  ok('④2本指のあいだに線や形は変わらない', n0===n1);
  for(let i=0;i<8;i++){ await p.click('#bZout'); } const r3=await G();
  ok('⑤左の「縮小」で元の大きさへ戻る（1倍より小さくならない・真ん中に戻る）', Math.abs(r3.v.s-r.v.s)<1e-6&&Math.abs(r3.v.ox-r.v.ox)<0.5&&Math.abs(r3.v.oy-r.v.oy)<0.5, {s:r3.v.s,ox:r3.v.ox,oy:r3.v.oy});
  await p.click('#bZin'); const r4=await G(); ok('　左の「拡大」で大きくなる', r4.v.s>r.v.s*1.5, r4.v.s); for(let i=0;i<4;i++) await p.click('#bZout');
  /* 写真の外へ塗らない：形を写真の下はしより先まで伸ばす（丸を直接置く） */
  await p.evaluate(()=>{ const c=nnHaru.cur; c.A=c.u=null; c.P=[[300,700],[900,700],[900,1300],[300,1300]]; c.F=[]; c.m='bou'; window.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(150);
  const px=await p.evaluate(()=>{ const cv=document.getElementById('cv'), v=nnHaru.view(), g=cv.getContext('2d'), f=(x,y)=>{ const d=g.getImageData(Math.round(x*v.dpr),Math.round(y*v.dpr),1,1).data; return [d[0],d[1],d[2],d[3]]; };
    return {inn:f(600*v.s+v.ox,850*v.s+v.oy), out:f(600*v.s+v.ox,900*v.s+v.oy+30)}; });
  ok('⑥写真の中は材料の色・写真の下の暗い所にははみ出さない', Math.abs(px.inn[0]-0x5a)<12&&px.out[3]===0, px);
  ok('⑦ページのエラーなし', er.length===0, er);
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
