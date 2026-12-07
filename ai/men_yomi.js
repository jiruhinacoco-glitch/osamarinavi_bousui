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
/* d：奥行きの地図（W×H・近いほど大きい）。返すのは 写真の幅・高さに対する割合の4点、床の実寸(mm)、立上り、床より手前に立っている物の地図（mask）。
   §1879 立上りの見つけ方を変えた：小さな面を「坂」で拾うのは当てにならない（架台の側面が床に接していても拾えなかった）。
   いまは ①床の坂と比べて「床より手前にある物」を集め ②その物と床の境目（根元）を床に落として ③まっすぐな区間ごとに立上りにする。 */
function scene(d,W,H,opt){ opt=opt||{}; var k=opt.k||Math.max(1,Math.round(Math.max(W,H)/130)), G=shrink(d,W,H,k), D=G.d, gw=G.w, gh=G.h, N=gw*gh, S=planes(D,gw,gh,opt);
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
    return {a:pa,b:pb,L:L,h:h,on:hs.length,inS:inS,fit:inS?hs.length/inS:0,k:k,sco:sco,prof:prof,qa:qa,T:T,Nw:Nw,t2:[tx,ty],ia:[sg.a.u,sg.a.v+k],ib:[sg.b.u,sg.b.v+k]}; };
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
  walls.forEach(function(w,wi){ var ss=[], hh=[], idx=[], x, y, m=w.L*0.2;
    for(y=0;y<H;y++) for(x=0;x<W;x++){ var z=d[y*W+x]/mxd0, gu=(x+0.5)/k-0.5, gv=(y+0.5)/k-0.5; if(kind(z,fp[0]*gu+fp[1]*gv+fp[2])===1) continue;   /* 床は除く。「どちらとも言えない」画素（根元の数cm）は、奥行きが面に合えば面の物 */
      var r=ray(gu,gv), dn=dot(r,w.Nw); if(Math.abs(dn)<1e-6) continue; var t=dot(w.qa,w.Nw)/dn; if(!(t>0)) continue; var pd=sc/t; if(Math.abs(z-pd)>Math.max(0.012,0.06*pd)) continue;
      var e=[r[0]*t-w.qa[0],r[1]*t-w.qa[1],r[2]*t-w.qa[2]], s1=dot(e,w.T), h1=dot(e,up); if(s1<-m||s1>w.L+m||h1<-80||h1>w.h) continue; ss.push(s1); hh.push(h1); idx.push(y*W+x); }
    if(ss.length<30) return; var s0=pct(ss,0.005), s9=pct(ss,0.995); if(!(s9-s0>120)) return;
    for(i=0;i<idx.length;i++) if(ss[i]>=s0&&ss[i]<=s9&&!fm[idx[i]]) fm[idx[i]]=wi+1;
    w.b=[w.a[0]+w.t2[0]*s9,w.a[1]+w.t2[1]*s9]; w.a=[w.a[0]+w.t2[0]*s0,w.a[1]+w.t2[1]*s0]; w.L=s9-s0;
    var z0=pct(hh,0.01); w.z=(z0>15&&z0<w.h*0.4)?z0:0; });                         /* 面の画素のいちばん下が床より上なら、枠の根元もそこから（枠が物の下へはみ出さない） */
  /* 角：2つの立上りの根元の線が、たがいのはしの近く（長さの35％以内）で交わるなら、両方のはしをその交点にそろえる（枠が角で重ならない・すき間もあかない） */
  var isect=function(a,b,c,e){ var r=[b[0]-a[0],b[1]-a[1]], q=[e[0]-c[0],e[1]-c[1]], dn=r[0]*q[1]-r[1]*q[0]; if(Math.abs(dn)<1e-6) return null; var t=((c[0]-a[0])*q[1]-(c[1]-a[1])*q[0])/dn; return [a[0]+r[0]*t,a[1]+r[1]*t]; };
  for(i=0;i<walls.length;i++) for(var j2=i+1;j2<walls.length;j2++){ var w1=walls[i], w2=walls[j2], P=isect(w1.a,w1.b,w2.a,w2.b); if(!P) continue;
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
  walls.forEach(function(w){ var a=rot(w.a,c0,s0), b=rot(w.b,c0,s0); out.walls.push({a:[Math.round(a[0]-R[0]),Math.round(a[1]-R[2])],b:[Math.round(b[0]-R[0]),Math.round(b[1]-R[2])],h:Math.round(w.h-(w.z||0)),z:Math.round(w.z||0),fit:+w.fit.toFixed(2),ago:!!w.ago,hAll:Math.round(w.hAll||w.h)}); });
  /* 床より手前に立っている物の地図（元の細かさ W×H）。床に貼った物を、その物の上に描かないために使う */
  var mk=new Uint8Array(W*H), mxd=0; for(i=0;i<W*H;i++) if(d[i]>mxd) mxd=d[i];
  if(mxd>0) for(v=0;v<H;v++) for(u=0;u<W;u++){ var gu=(u+0.5)/k-0.5, gv=(v+0.5)/k-0.5; mk[v*W+u]=kind(d[v*W+u]/mxd,fp[0]*gu+fp[1]*gv+fp[2])===2?1:0; }
  out.mask=mk; out.floorId=fl.id; out.ok=true; return out; }
var api={scene:scene,planes:planes,shrink:shrink,CAMH:CAMH};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.NNMEN=api;
})(typeof self!=='undefined'?self:this);
