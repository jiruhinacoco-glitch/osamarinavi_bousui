/* §1878 面の自動読み取り（ページの側）：写真が入ったらAIが動き、床と立上りが入って「② 材料を貼る」になる。だめなときは角を4つ押す流れへ戻る。
   写真は検査の側で描く（床の格子＋正面の壁。カメラ高さ1400・下向き22度の見え方）。http://localhost:8899 が要る。
   使い方： node _check/menauto1878.js [ページ名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_sekou.html', U='http://localhost:8899/'+FILE;
let ng=0; const ok=(c,m,d)=>{ console.log((c?'○ ':'★NG ')+m+'  '+JSON.stringify(d===undefined?'':d)); if(!c) ng++; };
const DRAW=()=>new Promise(res=>{ const W=1036,H=784,c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), f=0.75*W, th=22*Math.PI/180;
  const up=[0,-Math.cos(th),-Math.sin(th)], fw=[0,-Math.sin(th),Math.cos(th)], foot=up.map(v=>v*-1400), P=(X,Y,Z)=>{ const q=[foot[0]+X+fw[0]*Y+up[0]*Z,foot[1]+fw[1]*Y+up[1]*Z,foot[2]+fw[2]*Y+up[2]*Z]; return [f*q[0]/q[2]+W/2,f*q[1]/q[2]+H/2]; };
  const quad=(a,col)=>{ x.beginPath(); a.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.closePath(); x.fillStyle=col; x.fill(); };
  x.fillStyle='#9fc4e8'; x.fillRect(0,0,W,H); quad([P(-9000,600,0),P(9000,600,0),P(9000,30000,0),P(-9000,30000,0)],'#8a8d88');
  for(let i=-18;i<=18;i++){ x.strokeStyle='#5d605c'; x.lineWidth=2; x.beginPath(); let a=P(i*500,600,0),b=P(i*500,14000,0);   /* 壁の向こうの床にも目地を描く（のっぺりだと、AIは壁の向こうを「立った面」と読む） */ x.moveTo(a[0],a[1]); x.lineTo(b[0],b[1]); x.stroke(); }
  for(let j=2;j<=28;j++){ x.beginPath(); let a=P(-9000,j*500,0),b=P(9000,j*500,0); x.moveTo(a[0],a[1]); x.lineTo(b[0],b[1]); x.stroke(); }
  quad([P(-1500,3300,0),P(1500,3300,0),P(1500,2900,0),P(-1500,2900,0)],'#6f726d');                                   /* 根元の影 */
  { const A=P(-1500,3000,0),B=P(1500,3000,0),C=P(1500,3000,700),D=P(-1500,3000,700), gr=x.createLinearGradient(0,D[1],0,A[1]); gr.addColorStop(0,'#d8d5cc'); gr.addColorStop(1,'#aeaba3'); quad([A,B,C,D],gr);
    quad([D,C,P(1500,3200,700),P(-1500,3200,700)],'#ecebe6');                                                               /* 天端（厚み200） */
    for(let i=-3;i<=3;i++){ x.strokeStyle='#8e8b83'; x.beginPath(); let a=P(i*500,3000,0),b2=P(i*500,3000,700); x.moveTo(a[0],a[1]); x.lineTo(b2[0],b2[1]); x.stroke(); } }
  c.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const e=document.getElementById('fPick'); e.files=dt.files; e.dispatchEvent(new Event('change')); res([P(-1500,3000,0),P(1500,3000,0),P(1500,3000,700),P(-1500,3000,700)].map(q=>[q[0]/W,q[1]/H])); }); });
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
  const open=async(q,block)=>{ const c=await b.newContext({viewport:{width:390,height:760},isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
    const hits=[]; await p.route('**/ai/**',r=>{ hits.push(r.request().url().split('/').pop().split('?')[0]); if(block&&/onnx/.test(r.request().url())) return r.abort(); r.continue(); });
    await p.goto(U+q); await p.waitForFunction(()=>window.nnGiji&&typeof nnGiji.men==='function',null,{timeout:8000}).catch(()=>{}); return {c,p,hits}; };
  /* A：ふつうに読める */
  { const {c,p,hits}=await open('?men=1'); const has=await p.evaluate(()=>!!(window.nnGiji&&nnGiji.men)); ok(has,'①自動読み取りの入口がある',has);
    if(has){ await p.evaluate(()=>{ window.nnGijiReady=false; }); const TR=await p.evaluate(DRAW); await p.waitForFunction(()=>window.nnGijiReady&&nnGiji.men().st==='busy',null,{timeout:8000}).catch(()=>{});
      const g1=await p.evaluate(()=>document.getElementById('gd').textContent); ok(/読み取って/.test(g1),'②読んでいる間は「面を読み取っています」と出す（だまって待たせない）',g1);
      await p.waitForFunction(()=>['ok','ng'].includes(nnGiji.men().st),null,{timeout:120000}).catch(()=>{});
      const r=await p.evaluate(()=>({st:nnGiji.men().st,rej:nnGiji.men().rej,fp:(nnGiji.men().last&&nnGiji.men().last.floor?nnGiji.men().last.floor.pts.map(q=>q.map(v=>+v.toFixed(2))):null),err:nnGiji.men().err,ms:nnGiji.men().ms,pts:nnGiji.pts.length,cam:!!nnGiji.cam,walls:nnGiji.walls.map(w=>({h:w.h,L:Math.round(Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]))})),p2:!document.getElementById('p2').hidden,t2:document.getElementById('t2').className}));
      ok(r.st==='ok'&&r.pts===4&&r.cam,'③人が角を押さなくても、床が決まる',r); ok(r.p2&&r.t2==='on','④そのまま「② 材料を貼る」になる',{p2:r.p2,t2:r.t2});
      ok(r.walls.length>=1,'⑤立上りが入る',r.walls);
      /* ⑥ 約束しているのは「写真の上で合っていること」。実寸はカメラの高さを仮に置いた目安なので、ここでは測らない */
      const cs=await p.evaluate(()=>{ var best=null; nnGiji.walls.forEach(function(w,i){ var fr=nnGiji.frame(i+1), q=[[0,0],[fr.L,0],[fr.L,fr.H],[0,fr.H]].map(function(c){ var s=nnGiji.P3(i+1,c[0],c[1],0), v=nnGiji.view(); return s?[s[0]/(v.s?1:1),s[1]]:null; }); if(!best||fr.L>best.L) best={L:fr.L,q:q}; }); var c=nnGiji.cam; return best&&best.q.every(Boolean)?best.q.map(function(s){ return [s[0]/(c.cx*2),s[1]/(c.cy*2)]; }):null; });
      let er=9; if(cs){ er=0; TR.forEach(t=>{ let m=9; cs.forEach(q=>{ m=Math.min(m,Math.hypot(q[0]-t[0],q[1]-t[1])); }); er=Math.max(er,m); }); }
      ok(er<0.05,'⑥立上りの四すみが、描いた壁の四すみに合う（ずれ 写真の5%以内）',{er:+er.toFixed(3),cs:cs&&cs.map(q=>q.map(v=>+v.toFixed(2))),TR:TR.map(q=>q.map(v=>+v.toFixed(2)))});
      const n=await p.evaluate(()=>{ document.querySelector('#mats [data-m="1"]').click(); return nnGiji.boards.length; }); ok(n>=1,'⑦「防水層」を押すだけで床に貼られる',n);
      /* §1879 ⑬床に貼った物が、立っている壁の上にかぶらない：壁のまん中の画素は、貼る前と同じ色のまま。手前の床の画素は変わる */
      const px=await p.evaluate(TR=>{ const cv=document.getElementById('cv'), v=nnGiji.view(), c=nnGiji.cam, at=(fx,fy)=>{ const x=Math.round((fx*c.cx*2*v.s+v.ox)*v.dpr), y=Math.round((fy*c.cy*2*v.s+v.oy)*v.dpr); return Array.from(cv.getContext('2d').getImageData(x,y,1,1).data).slice(0,3); };
        const wm=[(TR[0][0]+TR[2][0])/2,(TR[0][1]+TR[2][1])/2]; nnGiji.AL[1]=1; nnGiji.cf=0; nnGiji.redraw(); return {wall:at(wm[0],wm[1]),floor:at(0.5,0.93)}; },TR);
      const near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]); ok(near(px.wall,[195,192,184])<12&&near(px.floor,[138,141,136])>15&&px.floor[2]>px.floor[0]+8,'⑬床の材料は壁にかぶらない（壁は写真の色のまま・手前の床は塗膜の色＝青みのグレーへ変わる。§1880 板を乗せず画素を塗り替える）',px);
      ok(hits.includes('men_depth.onnx')&&hits.includes('men_yomi.js'),'⑧部品は ai/ から取っている',hits); }
    await c.close(); }
  /* B：AIの本体が取れないとき */
  { const {c,p}=await open('?men=1',true); const has=await p.evaluate(()=>!!(window.nnGiji&&nnGiji.men));
    if(has){ await p.evaluate(DRAW); await p.waitForFunction(()=>['ok','ng'].includes(nnGiji.men().st),null,{timeout:60000}).catch(()=>{});
      const r=await p.evaluate(()=>({st:nnGiji.men().st,g:document.getElementById('gd').textContent,p1:!document.getElementById('p1').hidden,pts:nnGiji.pts.length}));
      ok(r.st==='ng'&&/角を 4つ/.test(r.g)&&r.p1&&r.pts===0,'⑨AIが取れないときは、わけを出して「角を4つ押す」へ戻る',r);
      await p.evaluate(()=>nnGiji.setPts([[300,500],[700,500],[800,700],[200,700]])); const cam=await p.evaluate(()=>!!nnGiji.cam); ok(cam,'⑩そのあと手で角を置けば今までどおり進める',cam); } else ok(false,'⑨⑩入口が無い','');
    await c.close(); }
  /* C：止める指定 */
  { const {c,p,hits}=await open('?men=0'); const has=await p.evaluate(()=>!!(window.nnGiji&&nnGiji.men)); if(has){ await p.evaluate(DRAW); await p.waitForTimeout(1500); const st=await p.evaluate(()=>nnGiji.men().st); ok(st==='idle'&&!hits.length,'⑪ ?men=0 では動かない（部品も取りに行かない）',{st,hits}); } else ok(false,'⑪入口が無い','');
    await c.close(); }
  ok(!errs.length,'⑫ページのエラーなし',errs.slice(0,3)); await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
