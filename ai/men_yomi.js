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
/* d：奥行きの地図（W×H・近いほど大きい）。返すのは 写真の幅・高さに対する割合の4点、床の実寸(mm)、立上り。 */
function scene(d,W,H,opt){ opt=opt||{}; var k=opt.k||Math.max(1,Math.round(Math.max(W,H)/130)), G=shrink(d,W,H,k), D=G.d, gw=G.w, gh=G.h, S=planes(D,gw,gh,opt);
  var f=FK*Math.max(gw,gh), cx=gw/2, cy=gh/2, out={ok:false,why:'',gw:gw,gh:gh,lab:S.lab,planes:S.list,floor:null,walls:[]};
  S.list.forEach(function(P){ var p=P.p; P.nv=[p[0]*f,p[1]*f,p[2]+p[0]*cx+p[1]*cy]; P.nh=nrm(P.nv); });
  var fl=null; S.list.forEach(function(P){ if(P.nh[1]>0.5&&(!fl||P.n>fl.n)) fl=P; });
  if(!fl){ out.why='床が見つかりません'; return out; }
  var nl=Math.sqrt(dot(fl.nv,fl.nv)), sc=CAMH*nl, up=[-fl.nh[0],-fl.nh[1],-fl.nh[2]];
  var ray=function(u,v){ return [(u+0.5-cx)/f,(v+0.5-cy)/f,1]; };
  var onF=function(u,v){ var r=ray(u,v), t=dot(fl.nv,r); if(!(t>1e-9)) return null; return [r[0]/t*sc,r[1]/t*sc,r[2]/t*sc]; };   /* 視線と床の交点（mm・カメラが原点） */
  var cells=function(id){ var a=[]; for(var i=0;i<gw*gh;i++) if(S.lab[i]===id) a.push(i); return a; };
  var FC=cells(fl.id), O=onF(cx,gh*0.8)||[0,CAMH,CAMH];
  /* 立上りの候補：床にほぼ直角。床との境目のマスを床に落として、まっすぐな線にする */
  var walls=[]; S.list.forEach(function(P){ if(P===fl||Math.abs(dot(P.nh,up))>0.45) return; var WC=cells(P.id), bd=[];
    WC.forEach(function(i){ var u=i%gw, v=(i-u)/gw, y; for(y=1;y<=3;y++){ if(v+y<gh&&S.lab[(v+y)*gw+u]===fl.id){ var q=onF(u,v+y-0.5); if(q) bd.push(q); break; } } });
    if(bd.length<5) return; walls.push({P:P,WC:WC,bd:bd}); });
  walls.sort(function(a,b){ return b.bd.length-a.bd.length; });
  /* 床の横の向き：いちばん長い境目に合わせる。無ければカメラの右 */
  var X=nrm(cross(up,cross([1,0,0],up)).map(function(v){ return -v; })); X=nrm([1-up[0]*up[0],-up[0]*up[1],-up[0]*up[2]]);
  var line2=function(pts,X0,Y0){ var mx=0,my=0,n=pts.length,i; pts.forEach(function(q){ var e=[q[0]-O[0],q[1]-O[1],q[2]-O[2]]; q.x=dot(e,X0); q.y=dot(e,Y0); mx+=q.x/n; my+=q.y/n; });
    var sxx=0,sxy=0,syy=0; pts.forEach(function(q){ sxx+=(q.x-mx)*(q.x-mx); sxy+=(q.x-mx)*(q.y-my); syy+=(q.y-my)*(q.y-my); }); var th=0.5*Math.atan2(2*sxy,sxx-syy); return {m:[mx,my],t:[Math.cos(th),Math.sin(th)]}; };
  var Y=cross(up,X);
  if(walls.length){ var L0=line2(walls[0].bd,X,Y), X2=nrm([X[0]*L0.t[0]+Y[0]*L0.t[1],X[1]*L0.t[0]+Y[1]*L0.t[1],X[2]*L0.t[0]+Y[2]*L0.t[1]]); X=X2; Y=cross(up,X); }
  var f2=function(q){ var e=[q[0]-O[0],q[1]-O[1],q[2]-O[2]]; return [dot(e,X),dot(e,Y)]; };
  var xs=[],ys=[]; FC.forEach(function(i){ var u=i%gw, v=(i-u)/gw, q=onF(u,v); if(!q) return; var p=f2(q); xs.push(p[0]); ys.push(p[1]); });
  if(xs.length<20){ out.why='床が小さすぎます'; return out; }
  var x0=pct(xs,0.02), x1=pct(xs,0.98), y0=pct(ys,0.02), y1=pct(ys,0.98);
  var to3=function(x,y,z){ return [O[0]+X[0]*x+Y[0]*y+up[0]*z, O[1]+X[1]*x+Y[1]*y+up[1]*z, O[2]+X[2]*x+Y[2]*y+up[2]*z]; };
  var pj=function(P){ if(!(P[2]>CAMH*0.05)) return null; return [(f*P[0]/P[2]+cx)/gw,(f*P[1]/P[2]+cy)/gh]; };
  var cor, tries=0; do{ cor=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(function(c){ return pj(to3(c[0],c[1],0)); });
    if(cor.every(function(c){ return c&&c[0]>-1.5&&c[0]<2.5&&c[1]>-1.5&&c[1]<2.5; })) break;
    var mx=(x0+x1)/2,my=(y0+y1)/2; x0=mx+(x0-mx)*0.9; x1=mx+(x1-mx)*0.9; y0=my+(y0-my)*0.9; y1=my+(y1-my)*0.9; cor=null; }while(++tries<40);
  if(!cor){ out.why='床の形を決められません'; return out; }
  out.floor={pts:cor,RW:Math.round(x1-x0),RD:Math.round(y1-y0)};
  walls.forEach(function(w){ var L=line2(w.bd,X,Y), tx=L.t[0], ty=L.t[1], nx=-ty, ny=tx, m=L.m, T=[X[0]*tx+Y[0]*ty,X[1]*tx+Y[1]*ty,X[2]*tx+Y[2]*ty], Nw=[X[0]*nx+Y[0]*ny,X[1]*nx+Y[1]*ny,X[2]*nx+Y[2]*ny], M3=to3(m[0],m[1],0), ss=[], hs=[];
    w.WC.forEach(function(i){ var u=i%gw, v=(i-u)/gw, r=ray(u,v), dn=dot(r,Nw); if(Math.abs(dn)<1e-6) return; var t=dot(M3,Nw)/dn; if(!(t>0)) return;
      var e=[r[0]*t-M3[0],r[1]*t-M3[1],r[2]*t-M3[2]]; ss.push(dot(e,T)); hs.push(dot(e,up)); });
    if(ss.length<8) return; var s0=pct(ss,0.01), s1=pct(ss,0.99), h=pct(hs,0.99); if(!(s1-s0>80)||!(h>40)) return;
    out.walls.push({a:[Math.round(m[0]+tx*s0-x0),Math.round(m[1]+ty*s0-y0)],b:[Math.round(m[0]+tx*s1-x0),Math.round(m[1]+ty*s1-y0)],h:Math.round(Math.min(h,6000)),id:w.P.id}); });
  out.floorId=fl.id; out.ok=true; return out; }
var api={scene:scene,planes:planes,shrink:shrink,CAMH:CAMH};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.NNMEN=api;
})(typeof self!=='undefined'?self:this);
