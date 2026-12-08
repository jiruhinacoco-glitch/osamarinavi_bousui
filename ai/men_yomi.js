/* 面読み（§1878）：奥行きの地図（AIが出す「近いほど大きい数」）から、床と立上りを割り出す。
   ・平らな面は、この数が写真の上で「まっすぐな坂」（a*u+b*v+c）になる。坂ごとに分ければ面になる（レンズの数値が要らない）。
   ・床＝下向きに広がる いちばん広い面。立上り＝床にほぼ直角な面。
   ・大きさは「カメラは床から CAMH mm の高さ」と見て決める（目安。あとで実寸を入れれば直る）。
   ブラウザと node の両方で使う（検査は node で同じ物を呼ぶ）。 */
(function(root){
'use strict';
var CAMH=1400, FK=0.75;
function shrink(d,W,H,k){ var gw=Math.floor(W/k), gh=Math.floor(H/k), o=new Float32Array(gw*gh), mx=0, x,y,i,j;
  for(y=0;y<gh;y++) for(x=0;x<gw;x++){ var s=0; for(j=0;j<k;j++) for(i=0;i<k;i++) s+=d[(y*k+j)*W+x*k+i]; s/=k*k; o[y*gw+x]=s; if(s>mx) mx=s; }
  if(mx>0) for(i=0;i<o.length;i++) o[i]/=mx; return {d:o,w:gw,h:gh}; }
function rnd(seed){ var s=seed>>>0; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
/* 3元の最小二乗（d=a*u+b*v+c） */
function fitP(D,gw,idx){ var n=idx.length, su=0,sv=0,sd=0,suu=0,suv=0,svv=0,sud=0,svd=0,k;
  for(k=0;k<n;k++){ var i=idx[k], u=i%gw, v=(i-u)/gw, z=D[i]; su+=u; sv+=v; sd+=z; suu+=u*u; suv+=u*v; svv+=v*v; sud+=u*z; svd+=v*z; }
  var A=[[suu,suv,su],[suv,svv,sv],[su,sv,n]], B=[sud,svd,sd], det=function(m){ return m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]); };
  var d0=det(A); if(Math.abs(d0)<1e-9) return null; var r=[],c;
  for(c=0;c<3;c++){ var M=A.map(function(row){ return row.slice(); }); for(k=0;k<3;k++) M[k][c]=B[k]; r.push(det(M)/d0); } return r; }
/* つながった かたまり（start を含むもの）。ok[i]＝入ってよいマス */
function comp(ok,gw,gh,start){ var out=[], st=[start], seen=new Uint8Array(gw*gh); if(!ok[start]) return out; seen[start]=1;
  while(st.length){ var i=st.pop(); out.push(i); var u=i%gw, v=(i-u)/gw;
    if(u>0&&ok[i-1]&&!seen[i-1]){ seen[i-1]=1; st.push(i-1); } if(u<gw-1&&ok[i+1]&&!seen[i+1]){ seen[i+1]=1; st.push(i+1); }
    if(v>0&&ok[i-gw]&&!seen[i-gw]){ seen[i-gw]=1; st.push(i-gw); } if(v<gh-1&&ok[i+gw]&&!seen[i+gw]){ seen[i+gw]=1; st.push(i+gw); } }
  return out; }
function planes(D,gw,gh,opt){ opt=opt||{}; var N=gw*gh, maxn=opt.maxn||8, minc=Math.max(30,Math.round(N*(opt.minfrac||0.012))), R=rnd(7);
  var free=new Uint8Array(N), lab=new Int16Array(N), list=[], i, nfree=0; for(i=0;i<N;i++){ free[i]=D[i]>0.03?1:0; nfree+=free[i]; }
  var thr=function(z){ return Math.max(0.008,0.02*z); }, ok=new Uint8Array(N);
  var inl=function(p){ var c=0; for(var i=0;i<N;i++){ if(!free[i]){ ok[i]=0; continue; } var u=i%gw, v=(i-u)/gw, z=D[i], e=Math.abs(p[0]*u+p[1]*v+p[2]-z); ok[i]=e<thr(z)?1:0; c+=ok[i]; } return c; };
  for(var n=1;n<=maxn&&nfree>=minc;n++){ var best=null, it;
    for(it=0;it<220;it++){ var c, tries=0; do{ c=Math.floor(R()*N); }while(!free[c]&&++tries<50); if(!free[c]) continue;
      var cu=c%gw, cv=(c-cu)/gw, r=5, loc=[], x,y; for(y=Math.max(0,cv-r);y<=Math.min(gh-1,cv+r);y++) for(x=Math.max(0,cu-r);x<=Math.min(gw-1,cu+r);x++) if(free[y*gw+x]) loc.push(y*gw+x);
      if(loc.length<40) continue; var p=fitP(D,gw,loc); if(!p) continue; if(inl(p)<minc||!ok[c]) continue;
      var cc=comp(ok,gw,gh,c); if(!best||cc.length>best.cc.length) best={cc:cc,p:p,c:c}; }
    if(!best||best.cc.length<minc) break;
    for(it=0;it<3;it++){ var p2=fitP(D,gw,best.cc); if(!p2) break; inl(p2); var s=best.c; if(!ok[s]){ s=-1; for(i=0;i<best.cc.length;i++) if(ok[best.cc[i]]){ s=best.cc[i]; break; } } if(s<0) break;
      var c2=comp(ok,gw,gh,s); if(c2.length<minc) break; best={cc:c2,p:p2,c:s}; }
    best.cc.forEach(function(i){ lab[i]=n; free[i]=0; }); nfree-=best.cc.length; list.push({p:best.p,n:best.cc.length,id:n}); }
  return {lab:lab,list:list}; }
function pct(a,q){ if(!a.length) return 0; var s=a.slice().sort(function(x,y){ return x-y; }); return s[Math.min(s.length-1,Math.max(0,Math.round(q*(s.length-1))))]; }
function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; } function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function nrm(a){ var l=Math.sqrt(dot(a,a))||1; return [a[0]/l,a[1]/l,a[2]/l]; }
/* 折れ線を、まっすぐな区間に分ける（いちばん外れた点で割る）。pts は並び順どおり・.x .y を持つ */
function splitLine(pts,tol,out,depth){ var n=pts.length; if(n<2) return; var a=pts[0], b=pts[n-1], dx=b.u-a.u, dy=b.v-a.v, L=Math.sqrt(dx*dx+dy*dy)||1, mi=-1, md=0, i;
  for(i=1;i<n-1;i++){ var e=Math.abs((pts[i].u-a.u)*dy-(pts[i].v-a.v)*dx)/L; if(e>md){ md=e; mi=i; } }
  if(md>tol&&depth<5&&mi>=2&&mi<=n-3){ splitLine(pts.slice(0,mi+1),tol,out,depth+1); splitLine(pts.slice(mi),tol,out,depth+1); } else out.push(pts); }
/* ---- §1882 写真の上の線の道具。線は [a,b,c]（a*x+b*y+c=0・a,b は長さ1） */
function line2(a,b){ var l=[a[1]-b[1],b[0]-a[0],a[0]*b[1]-a[1]*b[0]], n=Math.hypot(l[0],l[1])||1; return [l[0]/n,l[1]/n,l[2]/n]; }
function lineX(l1,l2){ var x=l1[1]*l2[2]-l1[2]*l2[1], y=l1[2]*l2[0]-l1[0]*l2[2], z=l1[0]*l2[1]-l1[1]*l2[0]; if(Math.abs(z)<1e-12) return null; return [x/z,y/z]; }
/* 点の列に、外れに強い直線を当てる（2点を選んで数える→乗った点で引き直す） */
function ransacLine(px,py,R){ var n=px.length, best=null, it, i, j, k; if(n<6) return null;
  for(it=0;it<200;it++){ i=Math.floor(R()*n); j=Math.floor(R()*n); if(i===j||Math.hypot(px[i]-px[j],py[i]-py[j])<3) continue; var l=line2([px[i],py[i]],[px[j],py[j]]), c=0; for(k=0;k<n;k++) if(Math.abs(l[0]*px[k]+l[1]*py[k]+l[2])<1) c++; if(!best||c>best.c) best={c:c,l:l}; }
  if(!best||best.c<5) return null; var mx=0,my=0,m=0,sxx=0,sxy=0,syy=0, l0=best.l; for(k=0;k<n;k++) if(Math.abs(l0[0]*px[k]+l0[1]*py[k]+l0[2])<1.5){ mx+=px[k]; my+=py[k]; m++; } mx/=m; my/=m;
  for(k=0;k<n;k++) if(Math.abs(l0[0]*px[k]+l0[1]*py[k]+l0[2])<1.5){ sxx+=(px[k]-mx)*(px[k]-mx); sxy+=(px[k]-mx)*(py[k]-my); syy+=(py[k]-my)*(py[k]-my); }
  var th=0.5*Math.atan2(2*sxy,sxx-syy), nx=-Math.sin(th), ny=Math.cos(th); return {l:[nx,ny,-(nx*mx+ny*my)],n:m}; }
/* 物の画素（pix）を「まっすぐな坂」ごとに分ける。z は細かい奥行き（W×H） */
function planesIn(z,W,H,pix,tol,R){ var free=new Uint8Array(W*H), ok=new Uint8Array(W*H), nfree=pix.length, r=Math.max(3,Math.round(Math.max(W,H)/100)), res=[], n, it, i, k;
  pix.forEach(function(i){ free[i]=1; }); var count=function(p){ var c=0; for(var k=0;k<pix.length;k++){ var i=pix[k]; if(!free[i]){ ok[i]=0; continue; } var u=i%W, v=(i-u)/W; ok[i]=Math.abs(p[0]*u+p[1]*v+p[2]-z[i])<tol*z[i]?1:0; c+=ok[i]; } return c; };
  for(n=0;n<8&&nfree>=60;n++){ var best=null;
    for(it=0;it<150;it++){ var c=pix[Math.floor(R()*pix.length)]; if(!free[c]) continue; var cu=c%W, cv=(c-cu)/W, loc=[], x, y;
      for(y=Math.max(0,cv-r);y<=Math.min(H-1,cv+r);y++) for(x=Math.max(0,cu-r);x<=Math.min(W-1,cu+r);x++) if(free[y*W+x]) loc.push(y*W+x);
      if(loc.length<(2*r+1)*(2*r+1)*0.6) continue; var p=fitP(z,W,loc); if(!p) continue; var cnt=count(p); if(!ok[c]||cnt<60||(best&&cnt<best.cc.length*0.8)) continue;
      var cc=comp(ok,W,H,c); if(!best||cc.length>best.cc.length) best={cc:cc,p:p,c:c}; }
    if(!best||best.cc.length<60) break;
    for(it=0;it<3;it++){ var p2=fitP(z,W,best.cc); if(!p2) break; count(p2); var s=best.c; if(!ok[s]){ s=-1; for(i=0;i<best.cc.length;i++) if(ok[best.cc[i]]){ s=best.cc[i]; break; } } if(s<0) break; var c2=comp(ok,W,H,s); if(c2.length<60) break; best={cc:c2,p:p2,c:s}; }
    best.cc.forEach(function(i){ free[i]=0; }); nfree-=best.cc.length; res.push({p:best.p,idx:best.cc}); }
  return res; }
/* 写真（明るさ g・pw×ph）の上で、線分 A–B を近くの「色の境目」へ寄せる。両はしを線に直角に −r〜r 動かして、境目のはっきりさが最大の所。
   piv＝true なら A は動かさない（A を軸に回すだけ）。pen＝動かした1pxあたりの減点 */
function snapSeg(G,A,B,r,piv,pen){ var best=null, oa, ob, k, t=[B[0]-A[0],B[1]-A[1]], Ln=Math.hypot(t[0],t[1]); if(Ln<4) return null; var n=[-t[1]/Ln,t[0]/Ln];
  for(oa=piv?0:-r;oa<=(piv?0:r);oa++) for(ob=-r;ob<=r;ob++){ var a=[A[0]+n[0]*oa,A[1]+n[1]*oa], b=[B[0]+n[0]*ob,B[1]+n[1]*ob], dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy), nx=-dy/L, ny=dx/L, sum=0;
    for(k=0;k<36;k++){ var q=0.12+0.76*k/35, x=Math.round(a[0]+dx*q), y=Math.round(a[1]+dy*q); if(x<1||y<1||x>G.w-2||y>G.h-2) continue; var i=y*G.w+x; sum+=(G.b[i+1]-G.b[i-1])*0.5*nx+(G.b[i+G.w]-G.b[i-G.w])*0.5*ny; }
    var sc=Math.abs(sum/36)-pen*(Math.abs(oa)+Math.abs(ob)); if(!best||sc>best.sc) best={sc:sc,a:a,b:b,raw:Math.abs(sum/36)}; }
  return best; }
/* d：奥行きの地図（W×H・近いほど大きい）。返すのは 写真の幅・高さに対する割合の4点、床の実寸(mm)、立上り、床より手前に立っている物の地図（mask）。
   §1879 立上りの見つけ方を変えた：小さな面を「坂」で拾うのは当てにならない（架台の側面が床に接していても拾えなかった）。
   いまは ①床の坂と比べて「床より手前にある物」を集め ②その物と床の境目（根元）を床に落として ③まっすぐな区間ごとに立上りにする。 */
function scene1(d,W,H,opt){ opt=opt||{}; var k=opt.k||Math.max(1,Math.round(Math.max(W,H)/130)), G=shrink(d,W,H,k), D=G.d, gw=G.w, gh=G.h, N=gw*gh, S=planes(D,gw,gh,opt);
  var f=FK*Math.max(gw,gh), cx=gw/2, cy=gh/2, out={ok:false,why:'',gw:gw,gh:gh,lab:S.lab,planes:S.list,floor:null,walls:[],mask:null,mw:W,mh:H};
  S.list.forEach(function(P){ var p=P.p; P.nv=[p[0]*f,p[1]*f,p[2]+p[0]*cx+p[1]*cy]; P.nh=nrm(P.nv); });
  var fl=null; S.list.forEach(function(P){ if(P.nh[1]>0.5&&(!fl||P.n>fl.n)) fl=P; });
  if(!fl){ out.why='床が見つかりません'; return out; }
  var fp=fl.p, nl=Math.sqrt(dot(fl.nv,fl.nv)), sc=CAMH*nl, up=[-fl.nh[0],-fl.nh[1],-fl.nh[2]];
  var ray=function(u,v){ return [(u+0.5-cx)/f,(v+0.5-cy)/f,1]; };
  var onF=function(u,v){ var r=ray(u,v), t=dot(fl.nv,r); if(!(t>1e-9)) return null; return [r[0]/t*sc,r[1]/t*sc,r[2]/t*sc]; };   /* 視線と床の交点（mm・カメラが原点） */
  /* マスの種類：1＝床／2＝床より手前に立っている物／0＝それ以外（遠く・空・床より下） */
  var cls=new Uint8Array(N), i, u, v; var kind=function(z,pf){ if(pf<=0.03) return z>0.03?2:0; var e=z-pf; if(Math.abs(e)<Math.max(0.01,0.03*pf)) return 1; return e>Math.max(0.012,0.06*pf)?2:0; };
  for(i=0;i<N;i++){ u=i%gw; v=(i-u)/gw; cls[i]=kind(D[i],fp[0]*u+fp[1]*v+fp[2]); }
  out.cls=cls; var fmx=0; for(i=0;i<N;i++) if(cls[i]===1&&D[i]>fmx) fmx=D[i];
  var O=onF(cx,gh*0.8)||[0,CAMH,CAMH];
  var X=nrm([1-up[0]*up[0],-up[0]*up[1],-up[0]*up[2]]), Y=cross(up,X);
  var f2=function(q,X0,Y0){ var e=[q[0]-O[0],q[1]-O[1],q[2]-O[2]]; return [dot(e,X0),dot(e,Y0)]; };
  /* 立っている物ごとに、根元（真下が床のマス）を左から右へ並べ、まっすぐな区間に分ける */
  var seen=new Uint8Array(N), segs=[], ok2=new Uint8Array(N); for(i=0;i<N;i++) ok2[i]=cls[i]===2?1:0;
  for(i=0;i<N;i++){ if(!ok2[i]||seen[i]) continue; var cc=comp(ok2,gw,gh,i); cc.forEach(function(c){ seen[c]=1; }); if(cc.length<12) continue;
    var base={}, gap={}, cu; cc.forEach(function(c){ var u=c%gw, v=(c-u)/gw, w=v, n=0; if(v+1>=gh||cls[c+gw]===2) return;
      while(w+1<gh&&cls[(w+1)*gw+u]===0&&n<10){ w++; n++; }                      /* 物と床の間には「どちらとも言えない」段がはさまる（低い所・AIのにじみ・影）。その先が床なら根元 */
      if(w+1<gh&&cls[(w+1)*gw+u]===1&&(base[u]===undefined||v>base[u])){ base[u]=v; gap[u]=n; } });
    var pts=[]; for(cu=0;cu<gw;cu++) if(base[cu]!==undefined&&D[base[cu]*gw+cu]>=fmx*0.15){ var q=onF(cu,base[cu]+0.5); if(q){   /* 遠すぎる物は立上りにしない（床の四角と同じ線引き） */ var p2=f2(q,X,Y); pts.push({x:p2[0],y:p2[1],u:cu,v:base[cu],g:gap[cu]}); } }
    if(pts.length<4) continue; var parts=[], run=[pts[0]], j;                     /* となりの列と段が大きく違う所＝別の物の根元。そこで切ってから、まっすぐな区間に分ける */
    for(j=1;j<=pts.length;j++){ var pj0=pts[j-1], pj1=pts[j]; if(pj1&&pj1.u-pj0.u===1&&Math.abs(pj1.v-pj0.v)<=2){ run.push(pj1); continue; } if(run.length>=4) splitLine(run,3.5,parts,0); run=pj1?[pj1]:[]; }
    parts.forEach(function(ps){ if(ps.length<6) return; var a=ps[0], b=ps[ps.length-1], L=Math.hypot(b.x-a.x,b.y-a.y); if(L<150) return;
      if(Math.abs(b.u-a.u)<Math.abs(b.v-a.v)*0.6) return;                          /* 写真の中でほぼ縦に走るのは、物の「横のふち」。根元ではない */ var gs=ps.map(function(q){ return q.g; }), n=ps.length, su=0,sv=0,suu=0,suv=0; ps.forEach(function(q){ su+=q.u; sv+=q.v; suu+=q.u*q.u; suv+=q.u*q.v; });
      var m=(n*suv-su*sv)/(n*suu-su*su), c0=(sv-m*su)/n;                           /* 両はしの1点ずつで線を決めない（はしの列は物の横のふちに引かれる）。区間の全部の点から直線を出す */
      segs.push({a:{u:a.u,v:m*a.u+c0},b:{u:b.u,v:m*b.u+c0},L:L,cc:cc,n:n,g:pct(gs,0.5)}); }); }
  /* 区間ごとに、垂直な面を立てて、物のマスがその面に乗っているか（奥行きが合うか）を確かめる。高さは乗っているマスの上の端 */
  /* 根元は「物のいちばん下のマス」から「どちらとも言えない段」の下の端までのどこか。奥行きといちばん合う段を採る */
  var tryW=function(sg,k){ var qa=onF(sg.a.u,sg.a.v+k+0.5), qb=onF(sg.b.u,sg.b.v+k+0.5); if(!qa||!qb) return null; var pa=f2(qa,X,Y), pb=f2(qb,X,Y), L=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]); if(L<150) return null;
    var tx=(pb[0]-pa[0])/L, ty=(pb[1]-pa[1])/L, T=[X[0]*tx+Y[0]*ty,X[1]*tx+Y[1]*ty,X[2]*tx+Y[2]*ty], Nw=cross(up,T), hs=[], all=[], inS=0, sco=0, prof=[];
    sg.cc.forEach(function(c){ var u=c%gw, v=(c-u)/gw, r=ray(u,v), dn=dot(r,Nw); if(Math.abs(dn)<1e-6) return; var t=dot(qa,Nw)/dn; if(!(t>0)) return;
      var e=[r[0]*t-qa[0],r[1]*t-qa[1],r[2]*t-qa[2]], s=dot(e,T), h=dot(e,up); if(s<-L*0.02||s>L*1.02||h<0||h>6000) return; all.push(h);
      var pd=sc/t, tl=Math.max(0.012,0.05*pd), er=Math.abs(D[c]-pd); if(er<tl){ hs.push(h); sco+=1-er/tl; } if(er<Math.max(0.03,0.15*pd)) prof.push([h,(D[c]-pd)/pd]); });   /* 段を探すための記録は広め（15％）に取る。5％で切ると、張り出しの大きいアゴは記録に残らず見逃す */
    var h=hs.length?pct(hs,0.99):0; all.forEach(function(x){ if(x<=h) inS++; });   /* 比べる相手は「その高さまでの帯」にあるマスだけ（うしろの足場やパラペットまで数えると、本物の壁も落ちる） */
    return {a:pa,b:pb,L:L,h:h,on:hs.length,inS:inS,fit:inS?hs.length/inS:0,k:k,sco:sco,prof:prof,qa:qa,T:T,Nw:Nw,t2:[tx,ty],ia:[sg.a.u,sg.a.v+k],ib:[sg.b.u,sg.b.v+k],cc:sg.cc}; };
  var walls=[], cand=[]; out.dbg=[]; segs.forEach(function(sg){ var best=null, k; for(k=0;k<=sg.g;k++){ var w=tryW(sg,k); if(w&&(!best||w.sco>best.sco)) best=w; }                 /* 「乗っている数」だけだと同点になる。ずれの小ささで選ぶ */
    if(best) out.dbg.push({a:[sg.a.u,sg.a.v],b:[sg.b.u,sg.b.v],L:Math.round(best.L),n:sg.n,g:sg.g,k:best.k,inS:best.inS,on:best.on,h:Math.round(best.h)});
    if(!best||best.on<6||best.fit<0.7||!(best.h>40)) return;                        /* 面に乗っているマスが7割に満たない＝まっすぐな壁ではない（人・丸い物・横のふち） */
    /* §1880 アゴ（上の張り出し）：面に乗っているマスを高さ50mmごとに分け、奥行きが「面より手前」へ はっきり出はじめる高さで立上りを止める。
       架台の写真で実測：600mmまで ずれ0〜1％、700mmから上は +4〜5％（張り出しのぶん手前）。下の半分のずれを基準にし、そこから +2.5％ を2段続けて超えた所。 */
    var bins={}, ks, lo=[], cut=0; best.prof.forEach(function(q){ var i=Math.floor(q[0]/50); (bins[i]=bins[i]||[]).push(q[1]); });
    ks=Object.keys(bins).map(Number).sort(function(a,b){ return a-b; }); var mean=function(a){ var m=0; a.forEach(function(v){ m+=v/a.length; }); return m; };
    ks.forEach(function(i){ if(i*50<best.h*0.4) lo=lo.concat(bins[i]); }); var b0=lo.length?pct(lo,0.5):0;
    for(var bi=0;bi<ks.length-1;bi++){ var i0=ks[bi], i1=ks[bi+1]; if(i0*50<best.h*0.25||bins[i0].length<3||bins[i1].length<3) continue; if(mean(bins[i0])>b0+0.025&&mean(bins[i1])>b0+0.025){ cut=i0*50; break; } }
    if(cut>40){ best.hAll=best.h; best.h=cut; best.ago=true; }
    cand.push(best); });
  /* 長い順に採る。すでに採った立上りの「縦のふち」（根元のはし→上のはし）に両はしが乗っている区間は、その壁の横のふちを根元と見まちがえた物なので採らない */
  var pjg=function(x,y,z){ var P=[O[0]+X[0]*x+Y[0]*y+up[0]*z,O[1]+X[1]*x+Y[1]*y+up[1]*z,O[2]+X[2]*x+Y[2]*y+up[2]*z]; return P[2]>1e-6?[f*P[0]/P[2]+cx-0.5,f*P[1]/P[2]+cy-0.5]:null; };
  var dseg=function(p,a,b){ var dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2)); return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy); };
  cand.sort(function(a,b){ return b.L-a.L; }); var edges=[];
  cand.forEach(function(w){ var hit=edges.some(function(e){ return dseg(w.ia,e[0],e[1])<5&&dseg(w.ib,e[0],e[1])<5; });   /* 5マス＝遠いはしでは1マスの段が大きく、ふちが4マスほどずれて見える（合成の場面で実測 4.2） */ if(hit) return; walls.push(w);
    [w.a,w.b].forEach(function(q){ var p0=pjg(q[0],q[1],0), p1=pjg(q[0],q[1],w.h); if(p0&&p1) edges.push([p0,p1]); }); });
  walls.sort(function(a,b){ return b.L-a.L; });
  /* §1881 面のはしを、根元の線（粗いマス・写真の約0.8％刻み）ではなく、**その面に乗っている画素（元の細かさ）**から決め直す。
     画素が面のものか＝「床より手前の物」で、視線が面に当たる所の奥行きが合い（6％）、高さが 0〜h。左右は その画素の広がりの 0.5〜99.5％。
     同じ画素を「面の地図」fmask（面の番号＋1）に書く。塗るのはこの地図の中だけ（四角ではなく、物そのものの形で塗る）。 */
  var fm=new Uint8Array(W*H), mxd0=0; for(i=0;i<W*H;i++) if(d[i]>mxd0) mxd0=d[i];
  /* §1882 役物（架台など、まとまった物）は、面を写真の上で決め直す。本人のお手本（架台の2面）と比べて、根元が裾のふちへ・上がアゴごと・右はしが外へ、と3〜11％ずれていた。
     ①物の画素を細かい奥行きのまま「まっすぐな坂」ごとに分ける（アゴと胴は奥行きが段になるので別の坂になる）
     ②床に立っている坂だけを面にする（真下が床・床との交わりが下の境目の近く）
     ③面の4辺＝坂の境目に当てた直線。となりの面との角＝2つの坂が交わる線
     ④写真があれば、線を近くの色の境目（折れ目）へ寄せる。角を共有する2面は、根元のはっきりした方に合わせ、もう一方の根元は「上の線と平行（地平線で交わる）」から出す */
  (function(){ if(!segs.length||!(mxd0>0)) return;   /* かたまりは「根元の区間が取れた物」全部（これまでの読み方で壁に選ばれなかった物も、写真の上で読み直す） */ var zf=new Float32Array(W*H), x, y, R=rnd(11); for(i=0;i<W*H;i++) zf[i]=d[i]/mxd0;
    var cell=function(x,y){ return Math.min(gh-1,Math.floor(y/k))*gw+Math.min(gw-1,Math.floor(x/k)); }, fi=[]; for(y=0;y<gh*k;y+=2) for(x=0;x<gw*k;x+=2) if(cls[cell(x,y)]===1) fi.push(y*W+x);
    if(fi.length<50) return; var fF=fitP(zf,W,fi), it; for(it=0;it<3&&fF;it++){ var f2i=fi.filter(function(i){ var u=i%W, v=(i-u)/W, pf=fF[0]*u+fF[1]*v+fF[2]; return pf>0.03&&Math.abs(zf[i]-pf)<0.012*pf; }); if(f2i.length<50) break; fF=fitP(zf,W,f2i); } if(!fF) return;
    var pfF=function(x,y){ return fF[0]*x+fF[1]*y+fF[2]; }, fx=f*k, cxF=gw*k/2-0.5, cyF=gh*k/2-0.5, LG=Math.max(W,H);
    var rayF=function(x,y){ return [(x-cxF)/fx,(y-cyF)/fx,1]; }, onFF=function(x,y){ return onF((x+0.5)/k-0.5,(y+0.5)/k-0.5); };
    /* 写真の明るさ（あれば）。少しぼかしてから使う */
    var G=null; if(opt.g&&opt.pw&&opt.ph){ var pw=opt.pw, ph=opt.ph, t1=new Float32Array(pw*ph), t2=new Float32Array(pw*ph), K=[1,4,6,4,1], q, j;
      for(y=0;y<ph;y++) for(x=0;x<pw;x++){ var s=0; for(j=-2;j<=2;j++) s+=K[j+2]*opt.g[y*pw+Math.min(pw-1,Math.max(0,x+j))]; t1[y*pw+x]=s/16; }
      for(y=0;y<ph;y++) for(x=0;x<pw;x++){ var s2=0; for(j=-2;j<=2;j++) s2+=K[j+2]*t1[Math.min(ph-1,Math.max(0,y+j))*pw+x]; t2[y*pw+x]=s2/16; } G={b:t2,w:pw,h:ph,sx:pw/W,sy:ph/H}; }
    var done=[], add=[]; segs.forEach(function(w0){ var cc=w0.cc; if(!cc||done.indexOf(cc)>=0) return; done.push(cc); if(cc.length>N*0.4) return;   /* 画面の大半を占める物（長いパラペットと背景がつながった物）は、これまでの読み方のまま */
      var flag=new Uint8Array(N); cc.forEach(function(c){ var u=c%gw, v=(c-u)/gw, a, b; for(b=-1;b<=1;b++) for(a=-1;a<=1;a++) if(u+a>=0&&u+a<gw&&v+b>=0&&v+b<gh) flag[(v+b)*gw+u+a]=1; });
      var pix=[]; for(y=0;y<gh*k;y++) for(x=0;x<gw*k;x++){ if(!flag[cell(x,y)]) continue; var pf=pfF(x,y); if(pf>0.03&&(zf[y*W+x]-pf)/pf>0.02) pix.push(y*W+x); }
      if(pix.length<80) return; var regs=planesIn(zf,W,H,pix,0.015,R), faces=[], own=new Int8Array(W*H);
      regs.forEach(function(rg,ri){ rg.idx.forEach(function(i){ own[i]=ri+1; }); });
      regs.forEach(function(rg,ri){ if(rg.idx.length<Math.max(80,W*H*0.0015)) return; var p=rg.p, nh=nrm([p[0]*fx,p[1]*fx,p[2]+p[0]*cxF+p[1]*cyF]); if(Math.abs(dot(nh,up))>0.45) return;   /* 立っている面だけ（天端・床と平行な面は面にしない） */
        var top={}, bot={}, lef={}, rig={}; rg.idx.forEach(function(i){ var u=i%W, v=(i-u)/W; if(top[u]===undefined||v<top[u]) top[u]=v; if(bot[u]===undefined||v>bot[u]) bot[u]=v; if(lef[v]===undefined||u<lef[v]) lef[v]=u; if(rig[v]===undefined||u>rig[v]) rig[v]=u; });
        var cols=Object.keys(top).map(Number), rows=Object.keys(lef).map(Number); if(cols.length<8||rows.length<8) return;
        /* 床に立っているか：下の境目のすぐ下が床で、坂と床の交わる線が 下の境目から遠くない（アゴの面は、交わる線がずっと下になる） */
        var gdn=Math.max(3,Math.round(LG*0.03)), nf=0, nc=0, gaps=[], hs=[], li=[p[0]-fF[0],p[1]-fF[1],p[2]-fF[2]];
        cols.forEach(function(u){ var v=bot[u]+gdn; if(v<H){ nc++; var pf=pfF(u,v), e=(zf[v*W+u]-pf)/pf; if(pf>0.03&&e<0.08&&e>-0.06) nf++; } hs.push(bot[u]-top[u]+1); if(Math.abs(li[1])>1e-9) gaps.push(-(li[0]*u+li[2])/li[1]-bot[u]); });
        var hm=pct(hs,0.5), gp=gaps.length?pct(gaps,0.5):0, stand=!(!nc||nf/nc<0.5||gp>hm*0.6+2||gp<-hm*0.4-2);   /* §1883 立っていない面（アゴの側面）も、上の段の面として残す */
        var L={top:ransacLine(cols,cols.map(function(u){ return top[u]-0.5; }),R),bot:ransacLine(cols,cols.map(function(u){ return bot[u]+0.5; }),R),
               lef:null,rig:null};
        if(!L.top||!L.bot) return;
        /* 左右の辺の点は、上の辺・下の辺の線に乗っている点を除いてから集める（行ごとの右はしをそのまま集めると、上の辺が斜めのとき 上の辺の点が多数派になり、右の辺の線が上の辺と同じ線になった） */
        var offTB=function(x,y){ return Math.abs(L.top.l[0]*x+L.top.l[1]*y+L.top.l[2])>2&&Math.abs(L.bot.l[0]*x+L.bot.l[1]*y+L.bot.l[2])>2; }, side=function(vals,o){ var px=[], py=[]; rows.forEach(function(v){ var x=vals[v]+o; if(offTB(x,v)){ px.push(x); py.push(v); } }); return px.length>=6?ransacLine(px,py,R):null; };
        L.lef=side(lef,-0.5); L.rig=side(rig,0.5);
        /* 左右の境目は「縦に近い線」のはず。斜めの線が出たら（上の境目の点を拾った）、境目の点の外寄りの位置に縦線を立てる */
        var vfix=function(l,vals,q){ if(l&&Math.abs(l.l[0])>0.8) return l; var xs2=rows.map(function(v){ return vals[v]; }); return {l:[1,0,-(pct(xs2,q)+(q>0.5?0.5:-0.5))],n:0}; };
        L.lef=vfix(L.lef,lef,0.1); L.rig=vfix(L.rig,rig,0.9);
        var mx=0; rg.idx.forEach(function(i){ mx+=i%W; });
        /* アゴ：上の境目のすぐ上が「この面より手前にある物」なら、上に張り出しがある */
        var na=0, ma=0, gup=Math.max(2,Math.round(LG*0.02)); cols.forEach(function(u){ var v=top[u]-gup; if(v<0) return; ma++; if(zf[v*W+u]>(p[0]*u+p[1]*v+p[2])*1.02) na++; });
        var ln=Math.hypot(li[0],li[1]); if(stand&&!G&&ln>1e-12) L.bot.l=[li[0]/ln,li[1]/ln,li[2]/ln];   /* 写真が無いときの根元は、坂と床が交わる線（境目は「床と見分けのつく所」までしか無く、少し上へ寄る） */
        faces.push({stand:stand,c0:Math.min.apply(null,cols),c1:Math.max.apply(null,cols),ago:ma>0&&na/ma>=0.5,ri:ri+1,p:p,top:L.top.l,bot:L.bot.l,lef:L.lef.l,rig:L.rig.l,rigv:rig,lefv:lef,cx:mx/rg.idx.length,n:rg.idx.length,nb:{}}); });
      var caps=faces.filter(function(F){ return !F.stand; }); faces=faces.filter(function(F){ return F.stand; }); if(!faces.length) return;
      var quad=function(F){ var q=[lineX(F.bot,F.lef),lineX(F.bot,F.rig),lineX(F.top,F.rig),lineX(F.top,F.lef)]; return q.every(function(p){ return p&&isFinite(p[0])&&isFinite(p[1])&&p[0]>-W*0.3&&p[0]<W*1.3&&p[1]>-H*0.3&&p[1]<H*1.3; })?q:null; };
      var proc=function(faces,rule){ var i; faces.sort(function(a,b){ return a.cx-b.cx; });
      /* となりあう面：右の境目のすぐ右が、となりの面の画素。角は2つの坂が交わる線（その線が境目から遠いときは、境目の線のまま） */
      for(i=0;i+1<faces.length;i++){ var A=faces[i], B=faces[i+1], cn=0, tot=0, v; for(v in A.rigv){ tot++; var u0=A.rigv[v], g2; for(g2=1;g2<=5;g2++) if(u0+g2<W&&own[v*W+u0+g2]===B.ri){ cn++; break; } }
        if(cn<8||cn<tot*0.3) continue; var cl=[A.p[0]-B.p[0],A.p[1]-B.p[1],A.p[2]-B.p[2]], nn=Math.hypot(cl[0],cl[1]); if(nn<1e-12) continue; cl=[cl[0]/nn,cl[1]/nn,cl[2]/nn];
        var m1=lineX(A.top,A.rig), m2=lineX(A.bot,A.rig); if(!m1||!m2) continue; if(Math.abs(cl[0]*m1[0]+cl[1]*m1[1]+cl[2])>LG*0.04||Math.abs(cl[0]*m2[0]+cl[1]*m2[1]+cl[2])>LG*0.04) cl=A.rig;
        A.rig=cl; B.lef=cl; A.nb.r=B; B.nb.l=A; }
      faces=faces.filter(function(F){ return quad(F); }); if(!faces.length) return faces;
      if(G){ var toG=function(p){ return [(p[0]+0.5)*G.sx-0.5,(p[1]+0.5)*G.sy-0.5]; }, toD=function(l){ /* 写真の細かさの線→奥行きの細かさの線 */ var a=l[0]*G.sx, b=l[1]*G.sy, c=l[2]+l[0]*(0.5*G.sx-0.5)+l[1]*(0.5*G.sy-0.5), n=Math.hypot(a,b)||1; return [a/n,b/n,c/n]; };
        var rr=Math.max(2,Math.round(Math.max(G.w,G.h)*0.02)), sn=function(F,key,i0,i1){ var q=quad(F); if(!q) return 0; var s=snapSeg(G,toG(q[i0]),toG(q[i1]),rr,false,0.02); if(!s||s.raw<1) return 0; F[key]=toD(line2(s.a,s.b)); return s.raw; };
        faces.forEach(function(F){ if(F.nb.l) F.lef=F.nb.l.rig; else sn(F,'lef',0,3); sn(F,'rig',1,2); if(F.nb.r) F.nb.r.lef=F.rig; });
        faces.forEach(function(F){ F.st=sn(F,'top',3,2); F.sb=sn(F,'bot',0,1); });
        /* 角を共有する2面：根元の境目がはっきりした方（主）は そのまま。もう一方（従）の根元は、弱い境目（同じ色どうし）なので、裾のふちなど別の線へ寄りやすい。
           従の根元は「主の根元の角の点を通り、従の上の線と平行（＝地平線の上の同じ点で交わる）」で出し、その近く（1.2％）だけで境目を探す。
           地平線の高さは、主の面の上の線と根元の線が交わる点の高さ（奥行きから出した地平線は、撮るたびに 0.16〜0.28 と動いて当てにならなかった） */
        var hz=(function(){ var n=Math.hypot(fF[0],fF[1])||1; return [fF[0]/n,fF[1]/n,fF[2]/n]; })();
        if(rule) for(i=0;i+1<faces.length;i++){ var A2=faces[i], B2=faces[i+1]; if(A2.nb.r!==B2) continue; var ms=A2.sb>=B2.sb?A2:B2, sl=ms===A2?B2:A2, cor=A2.rig, far=sl===B2?'rig':'lef';
          var Cb=lineX(ms.bot,cor), fb=lineX(sl.bot,sl[far]); if(!Cb||!fb) continue;
          var vm=lineX(ms.top,ms.bot), hl=(vm&&Math.abs(vm[0])<LG*30&&Math.abs(vm[1])<LG*30)?[0,1,-vm[1]]:hz; if(hl!==hz&&ms.st>=3&&ms.sb>=3) out.hz={y:vm[1],T:fF[0]*(W/2)+fF[1]*vm[1]+fF[2],mx:mxd0}; var vp=lineX(sl.top,hl), f0=fb; if(vp){ var rl=line2(Cb,vp), fr=lineX(rl,sl[far]); if(fr&&Math.hypot(fr[0]-fb[0],fr[1]-fb[1])<LG*0.08) f0=fr; }
          var s2=snapSeg(G,toG(Cb),toG(f0),Math.max(2,Math.round(Math.max(G.w,G.h)*0.012)),true,0.08); sl.bot=toD(line2(toG(Cb),s2&&s2.raw>=1?s2.b:toG(f0))); } }
      /* 角を共有する2面の、上の線・根元の線は、角の線の上の同じ1点を通す（写真が無いときも。別々の点だと枠が角で食い違う） */
      for(i=0;i+1<faces.length;i++){ var A3=faces[i], B3=faces[i+1]; if(A3.nb.r!==B3) continue; ['top','bot'].forEach(function(key){ var c1=lineX(A3[key],A3.rig), c2=lineX(B3[key],A3.rig), e1=lineX(A3[key],A3.lef), e2=lineX(B3[key],B3.rig); if(!c1||!c2||!e1||!e2) return;
          var C=[(c1[0]+c2[0])/2,(c1[1]+c2[1])/2]; A3[key]=line2(e1,C); B3[key]=line2(C,e2); }); }
        return faces; };
      faces=proc(faces,true); if(!faces.length) return; caps=proc(caps,false);
      var first=add.length;
      faces.forEach(function(F){ var q=quad(F); if(!q) return; var Qa=onFF(q[0][0],q[0][1]), Qb=onFF(q[1][0],q[1][1]); if(!Qa||!Qb) return; var pa=f2(Qa,X,Y), pb=f2(Qb,X,Y), Lw=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]); if(!(Lw>80)) return;
        var hOf=function(Q,pt){ var r=rayF(pt[0],pt[1]), ru=dot(r,up), rr2=dot(r,r), den=rr2-ru*ru; if(den<1e-9) return 0; var t=(dot(Q,r)-dot(Q,up)*ru)/den; return t*ru-dot(Q,up); };
        var ha=hOf(Qa,q[3]), hb=hOf(Qb,q[2]), h=(ha+hb)/2; if(!(h>40)) return; F.Qa=Qa; F.Qb=Qb; F.q=q;
        add.push({a:pa,b:pb,L:Lw,h:h,z:0,fit:1,ago:F.ago,adj:!!(F.nb.l||F.nb.r),hAll:h,nw:true,poly:q,ia:[0,0],ib:[0,0],hd:Math.abs(ha-hb)}); });
      var hOf2=function(Q,pt){ var r=rayF(pt[0],pt[1]), ru=dot(r,up), rr2=dot(r,r), den=rr2-ru*ru; if(den<1e-9) return 0; var t=(dot(Q,r)-dot(Q,up)*ru)/den; return t*ru-dot(Q,up); };
      var nstand=add.length;
      /* §1883 上の段（アゴ）の側面：下の面（胴）の真上にあり、胴より手前へ張り出した面。「床から浮いた立上り」として入れる。
         奥行きは「同じ視線の上で、胴の坂とアゴの坂の数の比」から出す（近さの数は 1/距離 なので、比＝距離の比）。
         下の2すみは、その視線の上の点をそのまま使うので、写真の上の位置はずれない */
      caps.forEach(function(Cf){ var q=quad(Cf); if(!q) return; var B=null, bo=0; faces.forEach(function(F){ if(!F.Qa) return; var ov=Math.min(F.c1,Cf.c1)-Math.max(F.c0,Cf.c0); if(ov>bo&&ov>=(F.c1-F.c0)*0.3){ bo=ov; B=F; } }); if(!B) return;
        if(!((q[0][1]+q[1][1])/2<(B.q[0][1]+B.q[1][1])/2)) return;                                    /* 下の面より上にあること */
        var Tb=nrm([B.Qb[0]-B.Qa[0],B.Qb[1]-B.Qa[1],B.Qb[2]-B.Qa[2]]), Nw=cross(up,Tb), at=function(pt){ var r=rayF(pt[0],pt[1]), dn=dot(r,Nw); if(Math.abs(dn)<1e-9) return null; var tB=dot(B.Qa,Nw)/dn; if(!(tB>0)) return null;
            var dB=B.p[0]*pt[0]+B.p[1]*pt[1]+B.p[2], dC=Cf.p[0]*pt[0]+Cf.p[1]*pt[1]+Cf.p[2]; if(!(dB>0&&dC>0)) return null; var k2=Math.min(1,Math.max(0.5,dB/dC)), t=tB*k2; return [r[0]*t,r[1]*t,r[2]*t]; };
        var Pa=at(q[0]), Pb=at(q[1]); if(!Pa||!Pb) return; var za=dot([Pa[0]-B.Qa[0],Pa[1]-B.Qa[1],Pa[2]-B.Qa[2]],up), zb=dot([Pb[0]-B.Qa[0],Pb[1]-B.Qa[1],Pb[2]-B.Qa[2]],up), z=(za+zb)/2; if(!(z>30&&z<4000)) return;
        var Fa=[Pa[0]-up[0]*z,Pa[1]-up[1]*z,Pa[2]-up[2]*z], Fb=[Pb[0]-up[0]*z,Pb[1]-up[1]*z,Pb[2]-up[2]*z], pa=f2(Fa,X,Y), pb=f2(Fb,X,Y), Lw=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]); if(!(Lw>80)) return;
        var ht=(hOf2(Fa,q[3])+hOf2(Fb,q[2]))/2; if(!(ht-z>30)) return;
        add.push({a:pa,b:pb,L:Lw,h:ht,z:z,fit:1,ago:false,hAll:ht,nw:true,cap:true,adj:false,poly:q,ia:[0,0],ib:[0,0],hd:0}); });
      var hsum=0, hn=0; for(i=first;i<nstand;i++) if(add[i].adj){ hsum+=add[i].h; hn++; } if(hn>1) for(i=first;i<nstand;i++) if(add[i].adj){ add[i].h=hsum/hn; add[i].hAll=add[i].h; }   /* 角でつながる面は高さをそろえる */
      if(add.length>first) walls=walls.filter(function(w){ return w.cc!==cc; }); });
    add.forEach(function(w){ walls.push(w); }); walls.sort(function(a,b){ return b.L-a.L; });
    walls.forEach(function(w,wi){ if(!w.nw) return; var q=w.poly, x0=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0],q[3][0]))), x1=Math.min(W-1,Math.ceil(Math.max(q[0][0],q[1][0],q[2][0],q[3][0]))), y0=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1],q[3][1]))), y1=Math.min(H-1,Math.ceil(Math.max(q[0][1],q[1][1],q[2][1],q[3][1]))), x, y, e;
      for(y=y0;y<=y1;y++) for(x=x0;x<=x1;x++){ var ins=false; for(e=0;e<4;e++){ var a=q[e], b=q[(e+3)%4]; if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) ins=!ins; } if(ins&&!fm[y*W+x]) fm[y*W+x]=wi+1; } });
  })();
  walls.forEach(function(w,wi){ if(w.nw) return; var ss=[], hh=[], idx=[], x, y, m=w.L*0.2;
    for(y=0;y<H;y++) for(x=0;x<W;x++){ var z=d[y*W+x]/mxd0, gu=(x+0.5)/k-0.5, gv=(y+0.5)/k-0.5; if(kind(z,fp[0]*gu+fp[1]*gv+fp[2])===1) continue;   /* 床は除く。「どちらとも言えない」画素（根元の数cm）は、奥行きが面に合えば面の物 */
      var r=ray(gu,gv), dn=dot(r,w.Nw); if(Math.abs(dn)<1e-6) continue; var t=dot(w.qa,w.Nw)/dn; if(!(t>0)) continue; var pd=sc/t; if(Math.abs(z-pd)>Math.max(0.012,0.06*pd)) continue;
      var e=[r[0]*t-w.qa[0],r[1]*t-w.qa[1],r[2]*t-w.qa[2]], s1=dot(e,w.T), h1=dot(e,up); if(s1<-m||s1>w.L+m||h1<-80||h1>w.h) continue; ss.push(s1); hh.push(h1); idx.push(y*W+x); }
    if(ss.length<30) return; var s0=pct(ss,0.005), s9=pct(ss,0.995); if(!(s9-s0>120)) return;
    for(i=0;i<idx.length;i++) if(ss[i]>=s0&&ss[i]<=s9&&!fm[idx[i]]) fm[idx[i]]=wi+1;
    w.b=[w.a[0]+w.t2[0]*s9,w.a[1]+w.t2[1]*s9]; w.a=[w.a[0]+w.t2[0]*s0,w.a[1]+w.t2[1]*s0]; w.L=s9-s0;
    var z0=pct(hh,0.01); w.z=(z0>15&&z0<w.h*0.4)?z0:0; });                         /* 面の画素のいちばん下が床より上なら、枠の根元もそこから（枠が物の下へはみ出さない） */
  /* 角：2つの立上りの根元の線が、たがいのはしの近く（長さの35％以内）で交わるなら、両方のはしをその交点にそろえる（枠が角で重ならない・すき間もあかない） */
  var isect=function(a,b,c,e){ var r=[b[0]-a[0],b[1]-a[1]], q=[e[0]-c[0],e[1]-c[1]], dn=r[0]*q[1]-r[1]*q[0]; if(Math.abs(dn)<1e-6) return null; var t=((c[0]-a[0])*q[1]-(c[1]-a[1])*q[0])/dn; return [a[0]+r[0]*t,a[1]+r[1]*t]; };
  for(i=0;i<walls.length;i++) for(var j2=i+1;j2<walls.length;j2++){ var w1=walls[i], w2=walls[j2]; if(w1.nw||w2.nw) continue; var P=isect(w1.a,w1.b,w2.a,w2.b); if(!P) continue;
    var e1=Math.hypot(P[0]-w1.a[0],P[1]-w1.a[1])<Math.hypot(P[0]-w1.b[0],P[1]-w1.b[1])?'a':'b', e2=Math.hypot(P[0]-w2.a[0],P[1]-w2.a[1])<Math.hypot(P[0]-w2.b[0],P[1]-w2.b[1])?'a':'b';
    if(Math.hypot(P[0]-w1[e1][0],P[1]-w1[e1][1])<w1.L*0.35&&Math.hypot(P[0]-w2[e2][0],P[1]-w2[e2][1])<w2.L*0.35){ w1[e1]=P.slice(); w2[e2]=P.slice(); var hz=Math.max(w1.h,w2.h); w1.h=w2.h=hz; var zz=Math.min(w1.z||0,w2.z||0); w1.z=w2.z=zz; } }
  walls.forEach(function(w){ w.L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]); });
  out.fmask=fm;
  /* 床の横の向きを、いちばん長い立上りの根元に合わせる */
  var rot=function(p,c,s){ return [p[0]*c+p[1]*s,-p[0]*s+p[1]*c]; }, c0=1, s0=0;
  if(walls.length){ var w0=walls[0], th=Math.atan2(w0.b[1]-w0.a[1],w0.b[0]-w0.a[0]); c0=Math.cos(th); s0=Math.sin(th); }
  var X1=[X[0]*c0+Y[0]*s0,X[1]*c0+Y[1]*s0,X[2]*c0+Y[2]*s0], Y1=cross(up,X1);
  var xs=[],ys=[]; for(i=0;i<N;i++){ if(cls[i]!==1||D[i]<fmx*0.15) continue; u=i%gw; v=(i-u)/gw; var q=onF(u,v);   /* いちばん近い床の 約7倍より遠い床は四角に入れない（写真では数pxしか無く、四角だけが何十mにもなる） */ if(!q) continue; var p=f2(q,X1,Y1); xs.push(p[0]); ys.push(p[1]); }
  if(xs.length<20){ out.why='床が小さすぎます'; return out; }
  var R=[pct(xs,0.005),pct(xs,0.995),pct(ys,0.005),pct(ys,0.995)];
  var to3=function(x,y){ return [O[0]+X1[0]*x+Y1[0]*y, O[1]+X1[1]*x+Y1[1]*y, O[2]+X1[2]*x+Y1[2]*y]; };
  var pj=function(P){ if(!(P[2]>CAMH*0.12)) return null; var q=[(f*P[0]/P[2]+cx)/gw,(f*P[1]/P[2]+cy)/gh]; return (q[0]>-4&&q[0]<5&&q[1]>-4&&q[1]<5)?q:null; };
  /* 四すみのうち、写せない角（カメラの後ろ・遠すぎ）に接する辺だけを、少しずつ内へ寄せる（全体を縮めると手前の床が貼れなくなる） */
  var cor=null, tries=0, mx=(R[0]+R[1])/2, my=(R[2]+R[3])/2;
  do{ var cs=[[0,2],[1,2],[1,3],[0,3]], pr=cs.map(function(c){ return pj(to3(R[c[0]],R[c[1]])); }), bad=false;
    pr.forEach(function(q,n){ if(q) return; bad=true; var c=cs[n]; R[c[0]]=mx+(R[c[0]]-mx)*0.94; R[c[1]]=my+(R[c[1]]-my)*0.94; });
    if(!bad){ cor=pr; break; } }while(++tries<80);
  if(!cor||!(R[1]-R[0]>100)||!(R[3]-R[2]>100)){ out.why='床の形を決められません'; return out; }
  out.floor={pts:cor,RW:Math.round(R[1]-R[0]),RD:Math.round(R[3]-R[2])};
  walls.forEach(function(w){ var a=rot(w.a,c0,s0), b=rot(w.b,c0,s0); out.walls.push({a:[Math.round(a[0]-R[0]),Math.round(a[1]-R[2])],b:[Math.round(b[0]-R[0]),Math.round(b[1]-R[2])],h:Math.round(w.h-(w.z||0)),z:Math.round(w.z||0),fit:+w.fit.toFixed(2),ago:!!w.ago,hAll:Math.round(w.hAll||w.h),adj:w.adj,cap:!!w.cap,q:w.poly?w.poly.map(function(p){ return [(p[0]+0.5)/W,(p[1]+0.5)/H]; }):null,hd:w.hd?Math.round(w.hd):0}); });
  /* 床より手前に立っている物の地図（元の細かさ W×H）。床に貼った物を、その物の上に描かないために使う */
  var mk=new Uint8Array(W*H), mxd=0; for(i=0;i<W*H;i++) if(d[i]>mxd) mxd=d[i];
  if(mxd>0) for(v=0;v<H;v++) for(u=0;u<W;u++){ var gu=(u+0.5)/k-0.5, gv=(v+0.5)/k-0.5; mk[v*W+u]=kind(d[v*W+u]/mxd,fp[0]*gu+fp[1]*gv+fp[2])===2?1:0; }
  out.mask=mk; out.floorId=fl.id; out.ok=true; return out; }
/* §1882 地平線の合わせ直し：奥行きのAIの数は「近さ＋ずれ（一定の数）」で出てくるので、床の坂から出したカメラの傾きが少し狂う（面の上の線が1〜1.5％ずれた）。
   角でつながる2面が見つかったら、その面の「上の線と根元の線が交わる高さ」＝写真に写っている本当の地平線。床の坂がそこで0になるように、一定の数を引いてから読み直す */
function scene(d,W,H,opt){ opt=opt||{}; var s=scene1(d,W,H,opt); if(!s.ok||!s.hz||opt.noHz) return s; var T=s.hz.T; if(!(Math.abs(T)>0.004&&Math.abs(T)<0.25)) return s;
  var d2=new Float32Array(W*H), i, m=s.hz.mx; for(i=0;i<W*H;i++){ var v=d[i]/m-T; d2[i]=v>0?v:0; } var o2={}; for(i in opt) o2[i]=opt[i]; o2.noHz=true; var s2=scene1(d2,W,H,o2); s2.hz2=s.hz; return (s2.ok&&s2.walls.length>=s.walls.length)?s2:s; }
var api={scene:scene,planes:planes,shrink:shrink,CAMH:CAMH};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.NNMEN=api;
})(typeof self!=='undefined'?self:this);
