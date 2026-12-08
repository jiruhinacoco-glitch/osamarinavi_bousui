/* §1878 面の自動読み取り（計算の部分）：答えの分かっている場面を自分で作り、ai/men_yomi.js が床と立上りを正しく返すか。
   場面：カメラは床から1400mm・下向き。正面に 幅3000・高さ600 の立上り（少し斜め）。奥行きの地図は検査の側で視線ごとに計算する（当の部品は使わない）。
   使い方： node _check/menyomi1878.js [men_yomi.js の場所] */
const path=require('path'); const M=require(path.resolve(process.argv[2]||'ai/men_yomi.js'));
let ng=0; const ok=(c,m,d)=>{ console.log((c?'○ ':'★NG ')+m+'  '+JSON.stringify(d)); if(!c) ng++; };
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function make(W,H,pitch,yaw,dist,wl,wh,ov,oh){ const f=0.75*Math.max(W,H), cx=W/2, cy=H/2, th=pitch*Math.PI/180, up=[0,-Math.cos(th),-Math.sin(th)], fw=[0,-Math.sin(th),Math.cos(th)], rt=[1,0,0];
  const ya=yaw*Math.PI/180, nw=[ -Math.sin(ya)*rt[0]-Math.cos(ya)*fw[0], -Math.sin(ya)*rt[1]-Math.cos(ya)*fw[1], -Math.sin(ya)*rt[2]-Math.cos(ya)*fw[2] ], tw=cross(up,nw);
  const foot=[up[0]*-1400,up[1]*-1400,up[2]*-1400], Pw=[foot[0]+fw[0]*dist,foot[1]+fw[1]*dist,foot[2]+fw[2]*dist], d=new Float32Array(W*H);
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const r=[(u+0.5-cx)/f,(v+0.5-cy)/f,1]; let t=Infinity; const ru=dot(r,up); if(ru<-1e-6) t=-1400/ru;
    const dn=dot(r,nw); if(Math.abs(dn)>1e-9){ const tt=dot(Pw,nw)/dn; if(tt>0&&tt<t){ const e=[r[0]*tt-Pw[0],r[1]*tt-Pw[1],r[2]*tt-Pw[2]], s=dot(e,tw), h=dot(e,up); if(Math.abs(s)<=wl/2&&h>=0&&h<=wh) t=tt; }
      if(ov){ const P2=[Pw[0]+nw[0]*ov,Pw[1]+nw[1]*ov,Pw[2]+nw[2]*ov], t2=dot(P2,nw)/dn; if(t2>0&&t2<t){ const e=[r[0]*t2-P2[0],r[1]*t2-P2[1],r[2]*t2-P2[2]], s=dot(e,tw), h=dot(e,up); if(Math.abs(s)<=wl/2+ov&&h>=wh&&h<=wh+oh) t=t2; } } }   /* アゴ：高さ wh から上は ov だけ手前に張り出す */
    d[v*W+u]=isFinite(t)?1/t:0; }
  const pj=P=>[(f*P[0]/P[2]+cx)/W,(f*P[1]/P[2]+cy)/H], A=[Pw[0]-tw[0]*wl/2,Pw[1]-tw[1]*wl/2,Pw[2]-tw[2]*wl/2], B=[Pw[0]+tw[0]*wl/2,Pw[1]+tw[1]*wl/2,Pw[2]+tw[2]*wl/2];
  return {d,ends:[pj(A),pj(B)]}; }
function gauss(A,b){ const n=b.length; for(let i=0;i<n;i++){ let m=i; for(let j=i+1;j<n;j++) if(Math.abs(A[j][i])>Math.abs(A[m][i])) m=j; [A[i],A[m]]=[A[m],A[i]]; [b[i],b[m]]=[b[m],b[i]];
    for(let j=i+1;j<n;j++){ const k=A[j][i]/A[i][i]; for(let c=i;c<n;c++) A[j][c]-=k*A[i][c]; b[j]-=k*b[i]; } }
  const x=new Array(n).fill(0); for(let i=n-1;i>=0;i--){ let s=b[i]; for(let c=i+1;c<n;c++) s-=A[i][c]*x[c]; x[i]=s/A[i][i]; } return x; }
function homog(src,dst){ const A=[],b=[]; for(let i=0;i<4;i++){ const [X,Y]=src[i],[u,v]=dst[i]; A.push([X,Y,1,0,0,0,-u*X,-u*Y]); b.push(u); A.push([0,0,0,X,Y,1,-v*X,-v*Y]); b.push(v); } const h=gauss(A,b); return p=>{ const w=h[6]*p[0]+h[7]*p[1]+1; return [(h[0]*p[0]+h[1]*p[1]+h[2])/w,(h[3]*p[0]+h[4]*p[1]+h[5])/w]; }; }
[[518,392,35,0,3000,3000,600,'正面'],[518,392,40,25,2500,2400,400,'斜め25度'],[392,518,30,-15,3500,2000,900,'縦長・斜め-15度']].forEach(c=>{
  const [W,H,pi,ya,di,wl,wh,nm]=c, T=make(W,H,pi,ya,di,wl,wh), s=M.scene(T.d,W,H);
  ok(s.ok&&!!s.floor,nm+' ①床が見つかる',{ok:s.ok,why:s.why,RW:s.floor&&s.floor.RW,RD:s.floor&&s.floor.RD}); if(!s.ok) return;
  ok(s.walls.length===1,nm+' ②立上りは1つ',s.walls.length); const w=s.walls[0]; if(!w) return;
  const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]); ok(Math.abs(L-wl)<wl*0.08,nm+' ③立上りの長さ（'+wl+'mm・8%以内）',Math.round(L)); ok(Math.abs(w.h-wh)<wh*0.12,nm+' ④立上りの高さ（'+wh+'mm・12%以内）',w.h);
  const hm=homog([[0,0],[s.floor.RW,0],[s.floor.RW,s.floor.RD],[0,s.floor.RD]],s.floor.pts), e=[hm(w.a),hm(w.b)];
  const dd=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]), er=Math.min(Math.max(dd(e[0],T.ends[0]),dd(e[1],T.ends[1])),Math.max(dd(e[0],T.ends[1]),dd(e[1],T.ends[0])));
  ok(er<0.03,nm+' ⑤立上りの根元が写真の上で正しい場所（ずれ 写真の3%以内）',+er.toFixed(4));
  /* §1879 ⑦床の四角は、写真の手前（下から1割・まん中）の床まで届く ⑧立っている物の地図：壁のまん中は1・手前の床は0 */
  const inP=(q,ps)=>{ let c=false; for(let i=0,j=ps.length-1;i<ps.length;j=i++){ const a=ps[i],b=ps[j]; if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; };
  ok(inP([0.5,0.9],s.floor.pts),nm+' ⑦床の四角が、写真の手前の床（下から1割）まで届く',s.floor.pts.map(q=>q.map(v=>+v.toFixed(2))));
  const mid=[(T.ends[0][0]+T.ends[1][0])/2,(T.ends[0][1]+T.ends[1][1])/2], mAt=(x,y)=>s.mask?s.mask[Math.round(y*H)*W+Math.round(x*W)]:-1, up=mAt(mid[0],mid[1]-0.5*Math.abs(hm(w.a)[1]-mid[1])-0.03), dn=mAt(0.5,0.92);
  ok(up===1&&dn===0,nm+' ⑧立っている物の地図：壁の中は1・手前の床は0',{wall:up,floor:dn}); });
/* §1880 アゴ（張り出し）のある架台：高さ600の立上りの上に、120mm張り出した厚さ300の天板。立上りは天板の下で止まる */
{ const W=518,H=392, T=make(W,H,30,10,2500,1600,600,120,300), s=M.scene(T.d,W,H), cp=(s.walls||[]).filter(w=>w.cap)[0], w=s.walls&&s.walls.filter(w=>!w.cap).sort((a,b)=>Math.hypot(b.b[0]-b.a[0],b.b[1]-b.a[1])-Math.hypot(a.b[0]-a.a[0],a.b[1]-a.a[1]))[0];
  ok(!!w&&w.ago===true,'アゴあり ⑨張り出しを見つける',w&&{h:w.h,ago:w.ago,hAll:w.hAll}); ok(!!w&&Math.abs(w.h-600)<=75,'アゴあり ⑩立上りの高さは天板の下（600mm・±75）で止まる',w&&w.h);
  /* §1883 上の段（天板の側面）も面になる：床から約600浮いて、高さ約300 */
  ok(!!cp&&Math.abs(cp.z-600)<=90&&Math.abs(cp.h-300)<=75,'アゴあり ⑱上の段の側面が「床から浮いた面」になる（浮き600±90・高さ300±75）',cp?{z:cp.z,h:cp.h}:'上の段なし');
  const T0=make(W,H,30,10,2500,1600,600), s0=M.scene(T0.d,W,H), w0=s0.walls&&s0.walls[0]; ok(!!w0&&w0.ago===false&&Math.abs(w0.h-600)<72,'アゴなし ⑪張り出しが無ければ止めない（高さ600のまま）',w0&&{h:w0.h,ago:w0.ago}); }
/* §1881 箱（架台）：幅900×奥行700×高さ600 を斜め30度に置く。見える2面が立上りになり、角で1点に出合う。角の位置は写真の上で合う。面の地図は箱の面の中だけ */
{ const W=518,H=392,f=0.75*W,cx=W/2,cy=H/2,th=32*Math.PI/180,up=[0,-Math.cos(th),-Math.sin(th)],fw=[0,-Math.sin(th),Math.cos(th)],rt=[1,0,0],foot=up.map(v=>v*-1400);
  const ya=30*Math.PI/180, ax=[Math.cos(ya),Math.sin(ya)], ay=[-Math.sin(ya),Math.cos(ya)], C=[0,2600], bw=900,bd=700,bh=600, d=new Float32Array(W*H);
  const toC=(x,y,z)=>[foot[0]+rt[0]*x+fw[0]*y+up[0]*z,foot[1]+rt[1]*x+fw[1]*y+up[1]*z,foot[2]+rt[2]*x+fw[2]*y+up[2]*z];
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const r=[(u+0.5-cx)/f,(v+0.5-cy)/f,1], rw=[dot(r,rt),dot(r,fw),dot(r,up)], o=[0,0,1400]; let t=Infinity; if(rw[2]<-1e-9) t=-o[2]/rw[2];
    const lo=[(o[0]-C[0])*ax[0]+(o[1]-C[1])*ax[1],(o[0]-C[0])*ay[0]+(o[1]-C[1])*ay[1],o[2]], ld=[rw[0]*ax[0]+rw[1]*ax[1],rw[0]*ay[0]+rw[1]*ay[1],rw[2]], mn=[-bw/2,-bd/2,0], mx=[bw/2,bd/2,bh]; let t0=0,t1=Infinity;
    for(let k=0;k<3;k++){ if(Math.abs(ld[k])<1e-12){ if(lo[k]<mn[k]||lo[k]>mx[k]){ t0=1; t1=0; } continue; } let a=(mn[k]-lo[k])/ld[k], b=(mx[k]-lo[k])/ld[k]; if(a>b){ const q=a; a=b; b=q; } t0=Math.max(t0,a); t1=Math.min(t1,b); }
    if(t0<t1&&t0>0&&t0<t) t=t0; d[v*W+u]=isFinite(t)?1/t:0; }
  const s=M.scene(d,W,H), ws=s.walls||[]; ok(s.ok&&ws.length===2,'箱 ⑫見える2面が立上りになる',ws.map(w=>({L:Math.round(Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])),h:w.h,z:w.z})));
  if(s.ok&&ws.length===2){ const ends=[ws[0].a,ws[0].b], e2=[ws[1].a,ws[1].b]; let best=1e9,cp=null; ends.forEach(p=>e2.forEach(q=>{ const dd=Math.hypot(p[0]-q[0],p[1]-q[1]); if(dd<best){ best=dd; cp=p; } }));
    ok(best<2,'箱 ⑬2面は角で1点に出合う（すき間・重なりなし）',+best.toFixed(1));
    const Ls=ws.map(w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])).sort((a,b)=>a-b); ok(Math.abs(Ls[0]-700)<700*0.12&&Math.abs(Ls[1]-900)<900*0.12,'箱 ⑭面の長さ（700と900・12％以内）',Ls.map(Math.round));
    /* 手前の角（箱の4すみのうちカメラに一番近いもの）の、写真の上の位置 */
    const cs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(k=>[C[0]+ax[0]*k[0]*bw/2+ay[0]*k[1]*bd/2,C[1]+ax[1]*k[0]*bw/2+ay[1]*k[1]*bd/2]).sort((p,q)=>Math.hypot(p[0],p[1])-Math.hypot(q[0],q[1]))[0], P=toC(cs[0],cs[1],0), tr=[(f*P[0]/P[2]+cx)/W,(f*P[1]/P[2]+cy)/H];
    const hm=homog([[0,0],[s.floor.RW,0],[s.floor.RW,s.floor.RD],[0,s.floor.RD]],s.floor.pts), pc=hm(cp), er=Math.hypot(pc[0]-tr[0],pc[1]-tr[1]); ok(er<0.025,'箱 ⑮角の位置が写真の上で合う（ずれ 写真の2.5％以内）',+er.toFixed(4));
    let inb=0,out=0; for(let i=0;i<W*H;i++) if(s.fmask&&s.fmask[i]){ /* 面の地図の画素は、箱（床より近い所）の中 */ const u=i%W,v=(i-u)/W,r=[(u+0.5-cx)/f,(v+0.5-cy)/f,1],ru=dot(r,up),tf=ru<-1e-6?-1400/ru:Infinity; if(d[i]>1/tf*1.0005) inb++; else out++; }
    ok(inb>300&&out<=inb*0.02,'箱 ⑯面の地図（塗る範囲）は箱の面の中だけ（はみ出し2％以下）',{in:inb,out:out});
    /* §1882 面の4すみ（写真の上の位置 q）が、箱の本当の角に合う。根元は1％以内・上は1.5％以内。q は「写真の上で決めた面」だけが持つ */
    const all=[[-1,-1],[1,-1],[1,1],[-1,1]].map(k=>[C[0]+ax[0]*k[0]*bw/2+ay[0]*k[1]*bd/2,C[1]+ax[1]*k[0]*bw/2+ay[1]*k[1]*bd/2]), pj2=(c,z)=>{ const P=toC(c[0],c[1],z); return [(f*P[0]/P[2]+cx)/W,(f*P[1]/P[2]+cy)/H]; };
    const near=(q,z)=>Math.min.apply(null,all.map(c=>{ const t=pj2(c,z); return Math.hypot(q[0]-t[0],q[1]-t[1]); })); let eb=0, et=0, has=ws.every(w=>w.q&&w.q.length===4);
    if(has) ws.forEach(w=>{ eb=Math.max(eb,near(w.q[0],0),near(w.q[1],0)); et=Math.max(et,near(w.q[2],bh),near(w.q[3],bh)); });
    ok(has&&eb<0.01&&et<0.015,'箱 ⑰面の4すみが箱の本当の角に合う（根元1％・上1.5％以内）',has?{根元:+eb.toFixed(4),上:+et.toFixed(4)}:'q なし'); } }
{ const W=518,H=392,d=new Float32Array(W*H).fill(0.5), s=M.scene(d,W,H); ok(!s.ok,'⑥のっぺりした写真（面が無い）では「読めない」と返す＝でたらめな床を作らない',{ok:s.ok,why:s.why}); }
console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0);
