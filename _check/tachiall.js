/* §1588 防水層の1枚選択：全部の屋根の全部の辺で、立上りのシートの断面が壁の寸法どおりか（§1587 の仲間探し）。
   自分で計算した値＝ 平場へ0.12 ＋ 立上りの高さ h ＋ 天端の幅 tw（面取りで斜めに削れるぶん 0.06m まで短くてよい・壁当りは天端なし）。
   断面の点がすべて 壁の線から 立上りの外側までの帯（線から内へ 0.6m・外へ tw＋0.1m）に入っていること＝役物や隣の建物を壁と取り違えていない。
   見本の学校（隣に塔屋・高い棟・低い棟がある辺あり）＋ 全部の辺のまん中の壁から1m内側に脱気筒を置いた場合。使い方: node _check/tachiall.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'zumen_sekisan.html';
const RES=[]; const ok=(n,c,ex)=>RES.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+ex:''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8899/'+FILE); await p.waitForTimeout(1500); await p.evaluate(()=>{try{nnZMenuClose();}catch(_){}});
  for(const withVents of [false,true]){
    await p.evaluate(()=>(window.loadSampleSchool||loadSample)());
    await p.waitForFunction(()=>state.polys&&state.polys.length>5);
    if(withVents) await p.evaluate(()=>{ const add=[]; state.polys.forEach(poly=>{ const P=poly.pts, N=P.length, s=state.scaleM||0.5;
        for(let i=0;i<N;i++){ const e=(poly.edges||[])[i]||{}; if(!(e.h>0)) continue; const A=P[i], B=P[(i+1)%N], L=Math.hypot(B.x-A.x,B.y-A.y); if(L*s<3) continue;
          let nx=-(B.y-A.y)/L, ny=(B.x-A.x)/L; const mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
          const inside=(x,y)=>{ let c=false; for(let a=0,j=N-1;a<N;j=a++){ const u=P[a], v=P[j]; if(((u.y>y)!==(v.y>y))&&x<(v.x-u.x)*(y-u.y)/(v.y-u.y)+u.x) c=!c; } return c; };
          if(!inside(mx+nx*0.5,my+ny*0.5)){ nx=-nx; ny=-ny; }
          add.push({p:'p3', x:+(mx+nx*(1.0/s)).toFixed(2), y:+(my+ny*(1.0/s)).toFixed(2), r:0}); } });
      state.parts=(state.parts||[]).concat(add); saveState(); });
    await p.evaluate(()=>{ setTab('d3'); });
    await p.waitForFunction(()=>{try{return T&&T.group&&T.group.children.length>3;}catch(_){return false;}},{timeout:30000});
    await p.waitForTimeout(2500);
    const r=await p.evaluate(()=>{ const out=[];
      state.polys.forEach((poly,pi)=>{ const L=window.nnTachiOfTest?nnTachiOfTest(pi):null; if(!L||L.err) return;
        const seen={}; L.forEach(q=>{ if(seen[q.ei]) return; seen[q.ei]=1;
          const want=0.12+q.h+(q.k==='para'?q.tw:0);
          const offs=(q.prof||[]).map(v=>v[0]), oMin=Math.min(...offs), oMax=Math.max(...offs);
          const badL=!(q.L<=want+0.03&&q.L>=want-0.08), badPos=!(oMax<=0.6&&oMin>=-(q.tw+0.1)-0.3);
          if(badL||badPos) out.push(poly.name+' 辺'+(q.ei+1)+'('+q.k+' H'+Math.round(q.h*1000)+'/W'+Math.round(q.tw*1000)+') 長さ'+q.L.toFixed(2)+'（手計算'+want.toFixed(2)+'） 断面の幅'+oMin.toFixed(2)+'〜'+oMax.toFixed(2)); }); });
      return out; });
    ok((withVents?'辺のまん中に脱気筒あり':'見本のまま')+'：全部の辺で立上りの断面が壁の寸法どおり', r.length===0, r.slice(0,8).join(' ／ ')+(r.length>8?' …ほか'+(r.length-8):''));
  }
  ok('ページのエラーなし', errs.length===0, errs.slice(0,2).join(' / '));
  await b.close(); console.log(RES.join('\n')); process.exit(RES.some(x=>x.startsWith('★NG'))?1:0);
})();
