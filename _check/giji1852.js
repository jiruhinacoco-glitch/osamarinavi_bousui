/* §1852 擬似施工の試作（shisaku_sekou.html）：写真の床に合わせた4点から、実寸の板（900×1200・厚50）が正しく写真の中に描けるか。
   検算は当のページの計算を使わず、写真で読み取った「蹴上げの縦の辺」（角 1107,773 → 上 1123,713・およそ170mm）と突き合わせる。
   使い方: node _check/giji1852.js   ※新しいページなので「直す前の版」は無い */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const c=await b.newContext({viewport:{width:1100,height:900}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+(process.argv[2]||'shisaku_sekou.html'));await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
const m=await p.evaluate(()=>{const G=nnGiji,c=G.cam;return {f:c&&c.f,guess:c&&c.guess,Cz:c&&c.C[2],pts:G.pts,c0:G.proj(0,0,0),c2:G.proj(500,500,0),c1:G.proj(500,0,0),n2:G.proj(0,-305,350),n3:G.proj(0,-610,525),n:G.boards.length};});
ok(m.f>800&&m.f<1800&&!m.guess,'①撮った位置が計算できる（画角の値 '+Math.round(m.f)+'・スマホの標準はおよそ1200）');
ok(m.Cz>500&&m.Cz<3000,'②カメラの高さが床から 0.5〜3m（'+Math.round(m.Cz)+'mm）');
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
ok(d(m.c0,m.pts[0])<0.5&&d(m.c1,m.pts[1])<0.5&&d(m.c2,m.pts[2])<0.5,'③長方形の角が4つの丸にぴったり重なる');
/* 写真で読んだ段鼻の角：2段目 (1003,506)・3段目 (892,328)。蹴上げ175・踏面305 なら、床から (0,-305,350)・(0,-610,525) の点がそこに来る */
const e2=Math.hypot(m.n2[0]-1003,m.n2[1]-506), e3=Math.hypot(m.n3[0]-892,m.n3[1]-328);
ok(e2<8&&e3<8,'④⑤床から計算した2段目・3段目の段鼻の角が、写真の角に重なる（ずれ '+e2.toFixed(1)+'px・'+e3.toFixed(1)+'px）');
ok(m.n===2,'⑥見本は角から2枚置いてある',m.n);
await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true)); await p.click('#bClr'); await p.click('#bAdd');
const q=await p.evaluate(()=>{const G=nnGiji,b=G.boards[0],v=G.view();const t=G.proj(b.x+300,b.y+200,50);return {b:{...b},sx:t[0]*v.s+v.ox,sy:t[1]*v.s+v.oy};});
ok(q.b.w===900&&q.b.d===1200&&q.b.x===0&&q.b.y===0,'⑦「＋1枚」で 900×1200 の板が角に置かれる',q.b);
const r=await p.locator('#cv').boundingBox();
await p.mouse.move(r.x+q.sx,r.y+q.sy);await p.mouse.down();await p.mouse.move(r.x+q.sx-60,r.y+q.sy+25,{steps:6});await p.mouse.up();
const q2=await p.evaluate(()=>({b:{...nnGiji.boards[0]},sel:nnGiji.sel}));
ok((q2.b.x!==0||q2.b.y!==0)&&q2.b.x%10===0&&q2.b.y%10===0&&q2.sel===0,'⑧板を指で動かせる（10mm刻み・選んだ板になる）',q2.b);
await p.click('#bRot'); const q3=await p.evaluate(()=>({...nnGiji.boards[0]}));
ok(q3.w===1200&&q3.d===900,'⑨「回す」で向きが変わる',[q3.w,q3.d]);
await p.click('#t1'); await p.fill('#iW','1800'); await p.fill('#iD','1200'); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true)); await p.click('#bFill');
const q4=await p.evaluate(()=>{const B=nnGiji.boards;let ov=0;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],o=B[j];if(a.x<o.x+o.w-1&&o.x<a.x+a.w-1&&a.y<o.y+o.d-1&&o.y<a.y+a.d-1)ov++;}return {n:B.length,ov,area:B.reduce((s,x)=>s+x.w*x.d,0),info:document.getElementById('info').textContent};});
ok(q4.n===2&&q4.ov===0&&q4.area===1800*1200&&/2枚/.test(q4.info)&&/2\.16㎡/.test(q4.info),'⑩「全面に並べる」：1800×1200 に2枚・重なりなし・表示 2.16㎡',q4);
/* §1853 透かす：板の上面のまん中の色が、透かす前は板の色、60%にすると下の写真の色に近づく（写真そのものの色は板を消して読む） */
const px=async()=>p.evaluate(()=>{const G=nnGiji,b=G.boards[0],v=G.view(),t=G.proj(b.x+150,b.y+120,50),c=document.getElementById('cv'),d=c.getContext('2d').getImageData(Math.round((t[0]*v.s+v.ox)*v.dpr),Math.round((t[1]*v.s+v.oy)*v.dpr),1,1).data;return [d[0],d[1],d[2]];});
const setA=async v=>p.evaluate(v=>{const e=document.getElementById('iA');e.value=v;e.dispatchEvent(new Event('input'));},v);
const c0=await px(); await setA(60); const c60=await px();
const sv=await p.evaluate(()=>nnGiji.boards.map(b=>({...b}))); const pt=await p.evaluate(()=>{const G=nnGiji,b=G.boards[0],v=G.view(),t=G.proj(b.x+150,b.y+120,50);return [Math.round((t[0]*v.s+v.ox)*v.dpr),Math.round((t[1]*v.s+v.oy)*v.dpr)];});
await p.click('#bClr'); const cp=await p.evaluate(q=>{const d=document.getElementById('cv').getContext('2d').getImageData(q[0],q[1],1,1).data;return [d[0],d[1],d[2]];},pt);
const mix=cp.map((v,i)=>Math.round(v*0.6+[63,63,66][i]*0.4)), near=(a,b,t)=>a.every((v,i)=>Math.abs(v-b[i])<=t);
ok(near(c0,[63,63,66],3),'⑫透かす0%：板の色そのまま',c0);
ok(near(c60,mix,6)&&!near(c60,[63,63,66],3),'⑬透かす60%：下の写真が6割見える（実測 '+c60+'／計算 '+mix+'）');
ok(await p.evaluate(()=>document.getElementById('vA').textContent)==='60%','⑭表示が 60%');
/* §1854 立上り：見本には右の壁の根元に「立上り1」（高さ300）がある。写真で読んだ蹴上げの上の角（1123,713・高さ170）と突き合わせる */
await p.click('#bClr'); await p.click('#t1'); await p.fill('#iW','500'); await p.fill('#iD','500'); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true));   /* ⑩で変えた枠の寸法を見本の値に戻す */
const w=await p.evaluate(()=>{const G=nnGiji,fr=G.frame(1);return {n:G.walls.length,N:fr.N,L:fr.L,H:fr.H,out:G.P3(1,0,0,50),fl:G.proj(50,0,0)};});
ok(w.n===3&&Math.round(w.L)===1200&&w.H===300,'⑮見本に立上り1（長さ1200・高さ300）・立上り2・踏面1がある',[w.n,w.L,w.H]);
/* §1855 踏面：踏面1を選んで「＋奥に蹴上げ」「＋上に踏面」→ 踏面2 の手前の角が写真の2段目の段鼻の角に来る */
await p.click('#faces .fc[data-f="3"]'); await p.click('#bNext'); await p.click('#bNext');
const st=await p.evaluate(()=>{const G=nnGiji,W=G.walls;return {n:W.length,t:W.map(x=>x.t||'w').join(''),o:G.P3(5,0,0,0),z:W[4].z,d:W[4].d,h:W[3].h,names:[...document.querySelectorAll('#faces .fc')].map(e=>e.textContent).join('|')};});
ok(st.n===5&&st.t==='wwsws'&&st.z===350&&st.d===305&&st.h===175&&/踏面2/.test(st.names),'⑯踏面→蹴上げ→踏面と交互に足せる（高さ350・奥行305を引き継ぐ）',st.names);
ok(Math.hypot(st.o[0]-1003,st.o[1]-506)<8,'⑯b 足した踏面2の手前の角が、写真の2段目の段鼻の角に重なる（ずれ '+Math.hypot(st.o[0]-1003,st.o[1]-506).toFixed(1)+'px）');
await p.click('#faces .fc[data-f="3"]'); await p.click('#bAdd');
const sb=await p.evaluate(()=>({...nnGiji.boards[0]}));
ok(sb.f===3&&sb.w===1200&&sb.d===305&&sb.x===0&&sb.y===0,'⑯c 踏面に「＋1枚」：横長1200で、奥行305に切って置かれる',sb);
await p.click('#bFill'); const sf=await p.evaluate(()=>nnGiji.boards.map(b=>[b.f,b.x,b.w,b.d].join())), si=await p.evaluate(()=>document.getElementById('info').textContent);
ok(sf.join('|')==='3,0,1200,305|3,1200,600,305'&&/踏面0\.55/.test(si)&&!/立上り/.test(si),'⑯d 踏面に「全面に並べる」：幅1800に 1200＋600・表示は「踏面0.55」',[sf,si]);
await p.click('#bClr');
ok(w.N[0]===1&&Math.hypot(w.out[0]-w.fl[0],w.out[1]-w.fl[1])<0.01,'⑰板の厚みは部屋の側（カメラのある側）へ出る',w.N);
await p.click('#faces .fc[data-f="1"]'); await p.click('#bAdd');
const w1=await p.evaluate(()=>({...nnGiji.boards[0]}));
ok(w1.f===1&&w1.w===1200&&w1.d===300&&w1.x===0&&w1.y===0,'⑱立上りに「＋1枚」：横長1200で、高さ300に切って置かれる',w1);
const wp=await p.evaluate(()=>{const G=nnGiji,v=G.view(),t=G.P3(1,400,150,50);return [t[0]*v.s+v.ox,t[1]*v.s+v.oy];});
await p.mouse.move(r.x+wp[0],r.y+wp[1]);await p.mouse.down();await p.mouse.move(r.x+wp[0]+30,r.y+wp[1]+70,{steps:6});await p.mouse.up();
const w2=await p.evaluate(()=>({...nnGiji.boards[0]}));
ok(w2.f===1&&w2.y===0&&w2.x!==0,'⑲立上りの板は壁に沿って動く（床より下へは行かない）',w2);
await p.fill('#iH','900'); await p.click('#bFill');
const w3=await p.evaluate(()=>({B:nnGiji.boards.map(b=>[b.f,b.x,b.y,b.w,b.d]),info:document.getElementById('info').textContent}));
ok(w3.B.length===1&&w3.B[0].join()==='1,0,0,1200,900'&&/立上り1\.08/.test(w3.info)&&/切り物0/.test(w3.info),'⑳高さ900にして「全面に並べる」：1200×900が1枚・切り物0・立上り1.08㎡',w3);
await p.click('#faces .fc[data-f="add"]');
const tp=await p.evaluate(()=>{const G=nnGiji,v=G.view();return [[100,20],[400,-30]].map(q=>{const t=G.proj(q[0],q[1],0);return [t[0]*v.s+v.ox,t[1]*v.s+v.oy];});});
await p.mouse.click(r.x+tp[0][0],r.y+tp[0][1]);   /* §1865 へりの近くは1回押すだけ（その辺いっぱいに立つ） */
const w4=await p.evaluate(()=>{const G=nnGiji,n=G.walls.length,W=G.walls[n-1];return W?{a:W.a,b:W.b,N:G.frame(n).N,cf:G.cf,n:n,chips:document.querySelectorAll('#faces .fc').length}:null;});
ok(w4&&w4.a.join()==='0,0'&&w4.b.join()==='500,0'&&w4.N[1]===1&&w4.n===6&&w4.cf===6&&w4.chips===8,'㉑「＋立上り」→枠のへりを1回押す：その辺いっぱいに立上りができ、その面が選ばれる（§1865）',w4);
/* §1856 重ね貼り：見本（床に断熱材2枚）で、材料を防水層にして「全面に並べる」→ 断熱材の上をちょうど覆い、断熱材の厚み50mmぶん上に載る */
await p.reload(); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true));
await p.click('#mats .fc[data-m="1"]'); await p.click('#bFill');
const L=await p.evaluate(()=>{const G=nnGiji,B=G.boards,v=G.view(),t=G.proj(300,300,53),c=document.getElementById('cv'),d=c.getContext('2d').getImageData(Math.round((t[0]*v.s+v.ox)*v.dpr),Math.round((t[1]*v.s+v.oy)*v.dpr),1,1).data;
  return {B:B.map(b=>[b.m||0,b.x,b.y,b.w,b.d].join()),base:[G.baseN(2),G.baseN(3),G.baseN(0)],px:[d[0],d[1],d[2]],info:document.getElementById('info').textContent,sx:t[0]*v.s+v.ox,sy:t[1]*v.s+v.oy};});
ok(L.B.join('|')==='0,0,0,900,1200|0,900,0,900,1200|1,0,0,1800,1000|1,0,1000,1800,200','㉒防水層を「全面に並べる」：断熱材（1800×1200）の上を幅1000の帯で覆う・断熱材は残る',L.B);
ok(L.base.join()==='50,50,0','㉓防水層は断熱材の厚み50mmぶん上に載る（断熱材は床の上）',L.base);
ok(Math.abs(L.px[0]-159)<4&&Math.abs(L.px[1]-182)<4&&Math.abs(L.px[2]-191)<4,'㉔重なった所は防水層の色が見える（上に描かれる）',L.px);
ok(/断熱材 2枚/.test(L.info)&&/防水層 2\.16㎡/.test(L.info),'㉕表示：断熱材2枚と防水層2.16㎡',L.info);
await p.mouse.move(r.x+L.sx,r.y+L.sy);await p.mouse.down();await p.mouse.move(r.x+L.sx-25,r.y+L.sy+8,{steps:5});await p.mouse.up();
const L2=await p.evaluate(()=>({sel:nnGiji.sel,b:{...nnGiji.boards[2]}}));
ok(L2.sel===2&&L2.b.x!==0,'㉖重なった所を押すと上の防水層がつかめて、断熱材の上を動かせる',L2);
const L3=await p.evaluate(()=>{nnGiji.boards.splice(0,2);return nnGiji.baseN(0);});
ok(L3===0,'㉗下の断熱材が無くなれば、防水層は面にじかに載る',L3);
await p.reload(); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true)); await p.click('#mats .fc[data-m="1"]'); await p.click('#bFill');
await p.evaluate(()=>{const e=document.getElementById('iA');e.value=80;e.dispatchEvent(new Event('input'));});
const L5=await p.evaluate(()=>{const G=nnGiji,v=G.view(),t=G.proj(300,300,53),d=document.getElementById('cv').getContext('2d').getImageData(Math.round((t[0]*v.s+v.ox)*v.dpr),Math.round((t[1]*v.s+v.oy)*v.dpr),1,1).data;return {px:[d[0],d[1],d[2]],AL:G.AL.join()};});
const mx5=[63,63,66].map((v,i)=>Math.round(v*0.8+[159,182,191][i]*0.2));
ok(L5.AL==='1,0.19999999999999996'||L5.AL==='1,0.2','㉙「透かす」は選んでいる材料だけに効く（防水層80%・断熱材は0%のまま）',L5.AL);
ok(L5.px.every((v,i)=>Math.abs(v-mx5[i])<=6),'㉚防水層を80%透かすと、下の断熱材の色が8割見える（実測 '+L5.px+'／計算 '+mx5+'）');
await p.click('#faces .fc[data-f="1"]'); await p.click('#bAdd');
const L4=await p.evaluate(()=>{const B=nnGiji.boards,b=B[B.length-1];return [b.f,b.m,b.w,b.d].join();});
ok(L4==='1,1,2000,300','㉘立上りにも防水層を貼れる（幅は立上りの高さ300に切る）',L4);
/* §1857 壁際で切る。見本の立上り1＝右の壁（床の x=0 の線・y 0〜1200。部屋は x>0 の側）。面積は手で計算した値と突き合わせる */
await p.reload(); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true));
const cutAt=async(x,y)=>p.evaluate(a=>{const G=nnGiji,B=G.boards;B.length=1;B[0].x=a[0];B[0].y=a[1];G.redraw();const P=G.pieces(0);let x0=1e9,x1=-1e9;P.forEach(q=>q.forEach(v=>{x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);}));
  return {area:Math.round(G.cutArea(0)),n:P.length,x0:Math.round(x0),x1:Math.round(x1),w:B[0].w,d:B[0].d,info:document.getElementById('info').textContent};},[x,y]);
const k1=await cutAt(-300,0);
ok(k1.area===600*1200&&k1.x0===0&&k1.x1===600&&k1.w===900&&/切り物1/.test(k1.info)&&/0\.72㎡/.test(k1.info),'㉛壁の向こうへ300mm出た板は壁の線で切れる（600×1200＝0.72㎡・切り物1。板の元の寸法900は変わらない）',k1);
const k2=await cutAt(-300,1500);
ok(k2.area===900*1200&&k2.x0===-300&&/切り物0/.test(k2.info),'㉜壁の端（1200）より先に置いた板は切れない（壁は線分。無限の線で切らない）',k2);
const k3=await cutAt(-300,600);
ok(k3.area===600*600+900*600&&k3.x0===-300,'㉝壁の端をまたぐ板：壁の幅の中だけ切れる（600×600＋900×600＝0.90㎡）',k3);
const k3b=await cutAt(-350,-150);
ok(k3b.area===550*1050,'㉝b 入隅の角（右の壁と蹴上げがつながる所）：両方の壁で切れ、角の裏に切れ端が残らない（550×1050＝0.58㎡）',k3b);
const k4=await cutAt(200,0);
ok(k4.area===900*1200&&k4.n===1&&/切り物0/.test(k4.info),'㉞壁から離せば元の大きさに戻る',k4);
const k5=await cutAt(-1000,0);
ok(k5.area===0&&/まだ0枚/.test(k5.info),'㉟全部が壁の向こうの板は描かれず、数えない',k5);
/* 出来上がり：指で壁のほうへ引きずる → 切れた形になり、壁の向こうだった所には板の色が無い */
await cutAt(0,0);
const dr=await p.evaluate(()=>{const G=nnGiji,v=G.view(),f=q=>{const t=G.proj(q[0],q[1],50);return [t[0]*v.s+v.ox,t[1]*v.s+v.oy];};return {a:f([300,300]),b:f([-100,300]),c:f([-200,300]),dpr:v.dpr};});
await p.mouse.move(r.x+dr.a[0],r.y+dr.a[1]);await p.mouse.down();await p.mouse.move(r.x+dr.b[0],r.y+dr.b[1],{steps:8});await p.mouse.up();
const k6=await p.evaluate(q=>{const G=nnGiji,b=G.boards[0],d=document.getElementById('cv').getContext('2d').getImageData(Math.round(q.c[0]*q.dpr),Math.round(q.c[1]*q.dpr),1,1).data;return {x:b.x,area:Math.round(G.cutArea(0)),px:[d[0],d[1],d[2]]};},dr);
ok(k6.x<-200&&k6.area===(900+k6.x)*1200&&!(Math.abs(k6.px[0]-63)<4&&Math.abs(k6.px[1]-63)<4&&Math.abs(k6.px[2]-66)<4),'㊱指で壁へ引きずると切れた形になる（壁の向こうだった所に板の色が無い）',k6);
/* 床以外：立上り1（長さ1200・高さ300）で、横へはみ出した分は面の端で切れる */
await p.click('#bClr'); await p.click('#faces .fc[data-f="1"]'); await p.click('#bAdd');
const k7=await p.evaluate(()=>{const G=nnGiji,b=G.boards[0];b.x=900;G.redraw();return {area:Math.round(G.cutArea(0)),info:document.getElementById('info').textContent};});
ok(k7.area===300*300&&/立上り0\.09/.test(k7.info),'㊲立上りの板は面の端で切れる（300×300＝0.09㎡）',k7);
/* §1858 手前の物を囲む：床の板の上で四角く囲む → 囲みの中は写真（板を消して読んだ色）、外は板の色のまま */
await p.reload(); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true)); await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));   /* 欄の高さが変わって写真の位置が決まり直すのを待つ */
const mq=await p.evaluate(()=>{const G=nnGiji,v=G.view(),f=q=>{const t=G.proj(q[0],q[1],50);return [t[0]*v.s+v.ox,t[1]*v.s+v.oy];};return {c:f([300,250]),o:f([700,250]),dpr:v.dpr};});
const pxAt=async q=>p.evaluate(a=>{const d=document.getElementById('cv').getContext('2d').getImageData(Math.round(a[0]*a[2]),Math.round(a[1]*a[2]),1,1).data;return [d[0],d[1],d[2]];},[q[0],q[1],mq.dpr]);
const isBoard=c=>Math.abs(c[0]-63)<4&&Math.abs(c[1]-63)<4&&Math.abs(c[2]-66)<4, same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=3);
const b0=await pxAt(mq.c);
await p.click('#bMask');
const sq=[[-30,-30],[30,-30],[30,30],[-30,30]];
for(const d of sq) await p.mouse.click(r.x+mq.c[0]+d[0],r.y+mq.c[1]+d[1]);
const m1=await p.evaluate(()=>({n:nnGiji.mk&&nnGiji.mk.length,t:document.getElementById('bMask').textContent,done:nnGiji.masks.length}));
ok(m1.n===4&&m1.t==='囲み終わり'&&m1.done===0,'㊳「手前の物を囲む」→ ふちを4か所押すと点が4つ打たれる',m1);
await p.mouse.click(r.x+mq.c[0]+sq[0][0]+3,r.y+mq.c[1]+sq[0][1]+3);
const m2=await p.evaluate(()=>({mk:nnGiji.mk,n:nnGiji.masks.length,pts:nnGiji.masks[0]&&nnGiji.masks[0].length,u:document.getElementById('bMaskU').hidden,nb:nnGiji.boards.length}));
ok(m2.mk===null&&m2.n===1&&m2.pts===4&&m2.u===false&&m2.nb===2,'㊴最初の点を押すと囲みが閉じる（板は増えない・「囲みを戻す」が出る）',m2);
await p.mouse.click(r.x+5,r.y+5);                                                         /* 点線の表示を消す */
const cIn=await pxAt(mq.c), cOut=await pxAt(mq.o);
await p.evaluate(()=>{window._sv=nnGiji.boards.splice(0);nnGiji.redraw();}); const photo=await pxAt(mq.c);
await p.evaluate(()=>{window._sv.forEach(b=>nnGiji.boards.push(b));nnGiji.redraw();});
ok(isBoard(b0)&&!isBoard(cIn)&&same(cIn,photo)&&isBoard(cOut),'㊵囲みの中は写真が板より手前に出る／囲みの外は板のまま（中 '+cIn+'・写真 '+photo+'・外 '+cOut+'）');
await p.click('#bMaskU'); const cBack=await pxAt(mq.c);
ok(isBoard(cBack)&&await p.evaluate(()=>nnGiji.masks.length===0&&document.getElementById('bMaskU').hidden),'㊶「囲みを戻す」で囲みが消え、板が見える',cBack);
/* §1859 材料登録・積算とつなぐ：登録材料を入れて開き直す → 選ぶと板の寸法がその材料になり、枚数・巻数・金額が手計算と合う。
   検算：断熱材は 2枚×1500円＝3000円。防水層は断熱材の載っている範囲（2枚の外わく）の面積÷8㎡を切り上げた巻数×12000円。 */
await p.evaluate(()=>localStorage.setItem('nn_materials_v1',JSON.stringify({v:1,items:[
  {id:'tA',n:'テスト断熱40',c2:'断熱材',sp:'910mm×910mm　厚さ40mm',ou:'枚',cv:0.828,cu:'㎡',price:1500},
  {id:'tB',n:'テストシート',c1:'アスファルト防水',sp:'1m×8m巻　厚さ2.5mm',ou:'巻',cv:8,cu:'㎡',price:12000},
  {id:'tC',n:'単価なし断熱',c2:'断熱材',sp:'910mm×910mm　厚さ25mm',ou:'枚',cv:0.828,cu:'㎡',price:null},
  {id:'tD',n:'テスト塗材',c1:'塗膜防水',sp:'18kg缶',ou:'缶',cv:18,cu:'kg',price:9000}]})));
await p.reload(); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}); await p.click('#bGo'); await p.evaluate(()=>nnGiji.adv(true));
if(!(await p.locator('#bMat').count())){ ok(false,'㊷〜㊽「材料・積算」のボタンが無い'); }
else{
await p.click('#bMat');
const z1=await p.evaluate(()=>({open:!document.getElementById('mp').hidden,o0:[].map.call(document.getElementById('sM0').options,o=>o.value),o1:[].map.call(document.getElementById('sM1').options,o=>o.value),r0:document.getElementById('mr0').textContent,mt:document.getElementById('mt').textContent,info:document.getElementById('info').textContent}));
ok(z1.open&&z1.o0.join()===',tA,tC'&&z1.o1.join()===',tB','㊷「材料・積算」で、断熱材の欄に断熱材だけ・防水層の欄に㎡売りのシートだけが並ぶ（塗材は出ない）',[z1.o0,z1.o1]);
ok(/登録した材料を選ぶ/.test(z1.r0)&&/¥0/.test(z1.mt)&&!/材料費/.test(z1.info),'㊸選ぶ前は金額を出さない（仮の材料に値段を付けない）',[z1.r0,z1.mt]);
await p.selectOption('#sM0','tA');
const z2=await p.evaluate(()=>{const G=nnGiji;return {sv:document.getElementById('sM0').value,mt:[G.MT[0].w,G.MT[0].d,G.MT[0].t],b:G.boards.map(b=>[b.w,b.d]),r0:document.getElementById('mr0').textContent,tot:G.cost().total,info:document.getElementById('info').textContent};});
ok(z2.sv==='tA'&&z2.mt.join()==='910,910,40'&&z2.b.length===2&&z2.b.every(x=>x.join()==='910,910'),'㊹登録材料を選ぶと、板が規格の寸法（910×910・厚40）になる（欄も選んだ材料のまま）',[z2.mt,z2.b]);
ok(z2.tot===3000&&/2枚/.test(z2.r0)&&/¥3,000/.test(z2.r0)&&/材料費 ¥3,000/.test(z2.info),'㊺断熱材 2枚×1,500円＝3,000円（下の集計にも出る）',[z2.r0,z2.info]);
const z2b=await p.evaluate(()=>({tabs:getComputedStyle(document.getElementById('tabs')).display,p2:document.getElementById('p2').hidden}));
ok(z2b.tabs==='none'&&z2b.p2===true,'㊺b 開いている間は下の操作の欄と入れ替わる（写真に重ねない）',z2b);
await p.selectOption('#sM1','tB'); await p.click('#bMpX'); await p.click('#mats .fc[data-m="1"]'); await p.click('#bFill'); await p.click('#bMat');
const z3=await p.evaluate(()=>{const G=nnGiji,I=G.boards.filter(b=>!b.m);const x0=Math.min(...I.map(b=>b.x)),x1=Math.max(...I.map(b=>b.x+b.w)),y0=Math.min(...I.map(b=>b.y)),y1=Math.max(...I.map(b=>b.y+b.d));
  return {exp:(x1-x0)*(y1-y0)/1e6,mt:[G.MT[1].d,G.MT[1].t],c:G.cost(),r1:document.getElementById('mr1').textContent,mtx:document.getElementById('mt').textContent};});
const rolls=Math.ceil(z3.exp/8), r1=z3.c.rows[1];
ok(z3.mt.join()==='1000,2.5'&&Math.abs(r1.need-z3.exp)<0.001&&r1.qty===rolls&&r1.cost===rolls*12000&&z3.c.total===3000+rolls*12000&&z3.mtx.indexOf('¥'+(3000+rolls*12000).toLocaleString('ja-JP'))>=0,'㊻防水層：'+z3.exp.toFixed(2)+'㎡÷8㎡巻＝'+rolls+'巻×12,000円。合計も合う',[z3.r1,z3.mtx]);
await p.selectOption('#sM0','tC');
const z4=await p.evaluate(()=>{const G=nnGiji,c=G.cost();return {t:G.MT[0].t,c0:c.rows[0].cost,why:c.rows[0].why,tot:c.total,mtx:document.getElementById('mt').textContent,cls:document.getElementById('mr0').className};});
ok(z4.t===25&&z4.c0===null&&/単価が未登録/.test(z4.why)&&z4.tot===rolls*12000&&/数えていない材料あり/.test(z4.mtx)&&/ng/.test(z4.cls),'㊼単価が無い材料は金額に入れず「単価が未登録」「数えていない材料あり」と出す',z4);
const z5=await p.evaluate(()=>{const f=nnGiji.parseSp;return [f('１ｍ×１６ｍ巻　厚さ1.5mm'),f('910mm×1820mm 厚30mm'),f('18kg缶')];});
ok(z5[0].a===1000&&z5[0].b===16000&&z5[0].t===1.5&&z5[1].a===910&&z5[1].b===1820&&z5[1].t===30&&z5[2].a===undefined,'㊽規格の文字から寸法を読む（1m×16m巻→幅1000・長16000／読めない物は寸法なし）',z5);
await p.selectOption('#sM0','');
const z6=await p.evaluate(()=>{const G=nnGiji;return {mt:[G.MT[0].w,G.MT[0].d,G.MT[0].t],b:G.boards.filter(b=>!b.m).map(b=>[b.w,b.d].join('x')),h:document.getElementById('h1m').textContent};});
ok(z6.mt.join()==='900,1200,50'&&z6.b.every(x=>x==='900x1200'),'㊾「仮の材料」に戻すと、板は元の 900×1200・厚50 に戻る',z6);
await p.click('#bMpX'); ok(await p.evaluate(()=>document.getElementById('mp').hidden&&!document.getElementById('p2').hidden&&getComputedStyle(document.getElementById('tabs')).display==='flex'),'㊿「とじる」で閉じ、操作の欄が戻る');
}
await p.evaluate(()=>localStorage.removeItem('nn_materials_v1'));
ok(errs.length===0,'⑪ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
