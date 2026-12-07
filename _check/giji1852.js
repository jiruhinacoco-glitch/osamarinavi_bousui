/* §1852 擬似施工の試作（shisaku_sekou.html）：写真の床に合わせた4点から、実寸の板（900×1200・厚50）が正しく写真の中に描けるか。
   検算は当のページの計算を使わず、写真で読み取った「蹴上げの縦の辺」（角 1107,773 → 上 1123,713・およそ170mm）と突き合わせる。
   使い方: node _check/giji1852.js   ※新しいページなので「直す前の版」は無い */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const c=await b.newContext({viewport:{width:1100,height:900}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/'+(process.argv[2]||'shisaku_sekou.html'));await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
const m=await p.evaluate(()=>{const G=nnGiji,c=G.cam;return {f:c&&c.f,guess:c&&c.guess,Cz:c&&c.C[2],pts:G.pts,c0:G.proj(0,0,0),c1:G.proj(900,0,0),c2:G.proj(900,400,0),up:G.proj(0,0,50),up170:G.proj(0,0,170),n:G.boards.length};});
ok(m.f>800&&m.f<1800&&!m.guess,'①撮った位置が計算できる（画角の値 '+Math.round(m.f)+'・スマホの標準はおよそ1200）');
ok(m.Cz>500&&m.Cz<3000,'②カメラの高さが床から 0.5〜3m（'+Math.round(m.Cz)+'mm）');
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
ok(d(m.c0,m.pts[0])<0.5&&d(m.c1,m.pts[1])<0.5&&d(m.c2,m.pts[2])<0.5,'③長方形の角が4つの丸にぴったり重なる');
const ang=Math.atan2(m.up[1]-m.c0[1],m.up[0]-m.c0[0])*180/Math.PI, ref=Math.atan2(713-773,1123-1107)*180/Math.PI, L=d(m.up,m.c0), Lref=Math.hypot(60,16)*50/170;
ok(Math.abs(ang-ref)<6,'④板の厚みの向きが、写真の蹴上げの縦の辺と同じ向き（'+ang.toFixed(1)+'°／写真 '+ref.toFixed(1)+'°）');
ok(L>Lref*0.7&&L<Lref*1.4,'⑤厚み50mmの見かけの長さが写真の縮尺に合う（'+L.toFixed(1)+'px／目安 '+Lref.toFixed(1)+'px）');
ok(m.n===2,'⑥見本は角から2枚置いてある',m.n);
await p.click('#bGo'); await p.click('#bClr'); await p.click('#bAdd');
const q=await p.evaluate(()=>{const G=nnGiji,b=G.boards[0],v=G.view();const t=G.proj(b.x+300,b.y+200,50);return {b:{...b},sx:t[0]*v.s+v.ox,sy:t[1]*v.s+v.oy};});
ok(q.b.w===900&&q.b.d===1200&&q.b.x===0&&q.b.y===0,'⑦「＋1枚」で 900×1200 の板が角に置かれる',q.b);
const r=await p.locator('#cv').boundingBox();
await p.mouse.move(r.x+q.sx,r.y+q.sy);await p.mouse.down();await p.mouse.move(r.x+q.sx-60,r.y+q.sy+25,{steps:6});await p.mouse.up();
const q2=await p.evaluate(()=>({b:{...nnGiji.boards[0]},sel:nnGiji.sel}));
ok((q2.b.x!==0||q2.b.y!==0)&&q2.b.x%10===0&&q2.b.y%10===0&&q2.sel===0,'⑧板を指で動かせる（10mm刻み・選んだ板になる）',q2.b);
await p.click('#bRot'); const q3=await p.evaluate(()=>({...nnGiji.boards[0]}));
ok(q3.w===1200&&q3.d===900,'⑨「回す」で向きが変わる',[q3.w,q3.d]);
await p.click('#t1'); await p.fill('#iW','1800'); await p.fill('#iD','1200'); await p.click('#bGo'); await p.click('#bFill');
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
await p.click('#bClr'); await p.click('#t1'); await p.fill('#iW','900'); await p.fill('#iD','400'); await p.click('#bGo');   /* ⑩で変えた枠の寸法を見本の値に戻す */
const w=await p.evaluate(()=>{const G=nnGiji,fr=G.frame(1);return {n:G.walls.length,N:fr.N,L:fr.L,H:fr.H,top:G.P3(1,0,170,0),out:G.P3(1,0,0,50),fl:G.proj(50,0,0)};});
ok(w.n===1&&Math.round(w.L)===1200&&w.H===300,'⑮見本に立上り1（長さ1200・高さ300）がある',[w.n,w.L,w.H]);
ok(Math.hypot(w.top[0]-1123,w.top[1]-713)<5,'⑯立上りの高さ170mmの点が、写真の蹴上げの上の角に重なる（ずれ '+Math.hypot(w.top[0]-1123,w.top[1]-713).toFixed(1)+'px）');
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
const tp=await p.evaluate(()=>{const G=nnGiji,v=G.view();return [[300,20],[800,-30]].map(q=>{const t=G.proj(q[0],q[1],0);return [t[0]*v.s+v.ox,t[1]*v.s+v.oy];});});
await p.mouse.click(r.x+tp[0][0],r.y+tp[0][1]); await p.mouse.click(r.x+tp[1][0],r.y+tp[1][1]);
const w4=await p.evaluate(()=>{const G=nnGiji,W=G.walls[1];return W?{a:W.a,b:W.b,N:G.frame(2).N,cf:G.cf,chips:document.querySelectorAll('#faces .fc').length}:null;});
ok(w4&&w4.a.join()==='300,0'&&w4.b.join()==='800,0'&&w4.N[1]===1&&w4.cf===2&&w4.chips===4,'㉑「＋立上り」→境目を2か所押す：枠の辺に寄って立上り2ができ、その面が選ばれる',w4);
ok(errs.length===0,'⑪ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
