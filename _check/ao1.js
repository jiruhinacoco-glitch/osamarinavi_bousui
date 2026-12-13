/* §1990 すき間の影（パソコンだけ）：入にすると暗くなる所だけがあり明るくなる所は無い／切と同じ色（平場の真ん中は変わらない）／スマホでは働かない／GLエラーなし
   使い方：node _check/ao1.js [ファイル名]   ★直す前の版では①が★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html'; let ng=0; const J=(ok,t)=>{ console.log((ok?'○ ':'★NG ')+t); if(!ok) ng++; };
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const open=async(phone)=>{ const c=await b.newContext({viewport:{width:1500,height:940},deviceScaleFactor:1}); const p=await c.newPage();
    const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://127.0.0.1:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(1800); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
    if(phone) await p.evaluate(()=>document.documentElement.setAttribute('data-nnphone','1'));
    await p.evaluate(()=>{ try{localStorage.clear();}catch(_){} state.scaleM=1;
      const pts=[{x:0,y:0},{x:16,y:0},{x:16,y:7},{x:9,y:7},{x:9,y:12},{x:0,y:12}];
      state.polys=[{name:'屋根①',lv:0,pts,holes:[],edges:pts.map(()=>({h:600,w:250,k:'para'}))}];
      state.parts=[];state.d3sol=[];state.d3sheet=[];state.active=0; saveState(); setTab('d3'); });
    await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:30000});
    await p.waitForTimeout(2500);
    const grab=async(on)=>{ await p.evaluate(on=>{ window.NN_AO=on; Object.assign(T,{r:6,tx:5,tz:8,phi:1.15,theta:-2.2}); T.rev=(T.rev|0)+1; },on);
      await p.waitForFunction(()=>!(T.draw>0),{timeout:9000}); await p.waitForTimeout(300);
      return p.evaluate(()=>{ const el=T.renderer.domElement, c=document.createElement('canvas'); c.width=el.width; c.height=el.height; const g=c.getContext('2d');
        /* 描いたその場で読む（あとで読むと画面の中身は消えている） */ if(!(window.nnAO&&window.nnAO(T.renderer,T.scene,T.camera))) T.renderer.render(T.scene,T.camera); g.drawImage(el,0,0); const d=g.getImageData(0,0,c.width,c.height).data; return {w:c.width,h:c.height,d:Array.from(d)}; }); };
    const off=await grab(false), on=await grab(true);
    let dark=0,bright=0; for(let i=0;i<off.d.length;i+=4){ const m=Math.max(off.d[i]-on.d[i],off.d[i+1]-on.d[i+1],off.d[i+2]-on.d[i+2]), n=Math.min(off.d[i]-on.d[i],off.d[i+1]-on.d[i+1],off.d[i+2]-on.d[i+2]); if(m>6) dark++; if(n<-6) bright++; }
    const mid=(I)=>{ const x=(I.w*0.5)|0,y=(I.h*0.62)|0,k=(y*I.w+x)*4; return [I.d[k],I.d[k+1],I.d[k+2]]; };
    const gl=await p.evaluate(()=>T.renderer.getContext().getError());
    await c.close(); return {dark,bright,tot:off.d.length/4,m0:mid(off),m1:mid(on),gl,errs}; };
  const P=await open(false);
  J(P.dark>P.tot*0.004, '① パソコン：入にすると暗くなる所がある（'+P.dark+' 画素・全体の '+(P.dark/P.tot*100).toFixed(2)+'%）');
  J(P.bright===0, '② パソコン：明るくなる所は無い（'+P.bright+' 画素）');
  J(Math.max(...P.m0.map((v,i)=>Math.abs(v-P.m1[i])))<=3, '③ 平場の真ん中の色は変わらない（切 '+P.m0+' ／入 '+P.m1+'）');
  J(P.gl===0&&!P.errs.length, '④ GLエラー・JSエラーなし（'+P.gl+'・'+P.errs.length+'件）');
  const M=await open(true);
  J(M.dark===0&&M.bright===0, '⑤ スマホ：働かない（切と入で同じ絵・差 '+(M.dark+M.bright)+' 画素）');
  console.log(ng?'★NG '+ng+'件':'\n全部○'); await b.close(); process.exit(ng?1:0); })();
