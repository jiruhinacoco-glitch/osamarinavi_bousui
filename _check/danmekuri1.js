/* 段めくり図（§1629・本人「田島のこういう図面（ガムクールの立体図）つくれる？」「作って」）。node _check/danmekuri1.js [zumen_sekisan.html の代わり]
   断面図モードで見本（平場900・立上り300・天端250・AS-T1）→「🧱 段めくり図」で：
   ①層の数＝工法の層構成から下地・端末を除いた数（AS-T1＝3：プライマー・下層・上層）だけ、めくった切り口がある
   ②めくりは段々：切り口の位置（紙の上で、奥ほど左上）が、下の層から上の層へ順に奥へ（左上へ）ずれる
   ③層の名前（①②③…）が図に入り、入隅のキャント材・躯体の名前がある
   ④引出線は短い（25mm以下）
   ⑤見出し（施工手順図（段めくり）・工法名） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
/* §1638 段めくり図のボタンは「線画／色付き／素地」の窓を出す（無い版ではそのまま開く） */
const isoClick=async(p,m)=>{ await p.click('#sec_iso'); await p.waitForTimeout(250); if(await p.locator('#nnIsoModeDlg').count()) await p.click('#nnIsoModeDlg [data-m="'+m+'"]'); };
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ window.print=function(){}; try{localStorage.setItem('nn_view_mode','pc')}catch(_){} });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2200);
 await p.evaluate(()=>{ const L=[...document.querySelectorAll('button,[onclick],a')]; const e=L.find(x=>(x.innerText||'').replace(/\s+/g,' ').trim().startsWith('矩計図作成')); e&&e.click(); }); await p.waitForTimeout(800);
 await p.locator('.zmGoB:visible').filter({hasText:'はじめる'}).first().click(); await p.waitForTimeout(2000);
 await p.locator('button:visible').filter({hasText:'見本'}).first().click(); await p.waitForTimeout(300); if(await p.locator('#nnSdSampleDlg').count()) await p.click('#nnSdSampleDlg [data-ago="0"]'); await p.waitForTimeout(1200);
 const btn=await p.locator('#sec_iso').count();
 ok('断面図モードに「段めくり図」のボタンがある', btn===1, btn);
 if(!btn){ await b.close(); console.log('★NG '+ng+'件'); return; }
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), isoClick(p,'line')]);
 if(!np){ ok('段めくり図の画面が開く',false); await b.close(); return; }
 await np.waitForLoadState('load'); await np.waitForTimeout(1500);
 const r=await np.evaluate(()=>{ const svg=document.querySelector('svg'); const paths=[...svg.querySelectorAll('path')];
   const num=d=>(d.match(/-?\d+(\.\d+)?/g)||[]).map(Number);
   /* 切り口＝白塗り・閉じた多角形で、層の模様（#ly）の面のすぐあとに描かれるもの。重心で順番を見る */
   const cuts=[]; paths.forEach((e,i)=>{ if(/url\(#ly\d\)/.test(e.getAttribute('fill')||'')){ const nx=paths.slice(i+1).find(x=>!/url\(#ly\d\)/.test(x.getAttribute('fill')||'')); if(nx&&nx.getAttribute('fill')==='#fff'&&!cuts.includes(nx)) cuts.push(nx); } });
   const cen=cuts.map(e=>{ const a=num(e.getAttribute('d')); let sx=0,sy=0,n=0; for(let k=0;k+1<a.length;k+=2){ sx+=a[k]; sy+=a[k+1]; n++; } return [sx/n,sy/n]; });
   const txt=[...svg.querySelectorAll('text')].map(t=>t.textContent);
   const lines=[...svg.querySelectorAll('line')].map(l=>['x1','y1','x2','y2'].map(k=>+l.getAttribute(k)));
   const dots=[...svg.querySelectorAll('circle')].filter(c=>+c.getAttribute('r')===0.5).map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')]);
   const lead=dots.map(([x,y])=>{ const l=lines.find(L=>Math.hypot(L[0]-x,L[1]-y)<0.05); if(!l) return 0; const h=lines.find(L=>Math.hypot(L[0]-l[2],L[1]-l[3])<0.05&&Math.abs(L[1]-L[3])<0.05); return Math.hypot(l[2]-l[0],l[3]-l[1])+(h?Math.abs(h[2]-h[0]):0); });
   return {n:cuts.length, cen:cen.map(c=>c.map(v=>Math.round(v))), txt, lead:lead.map(v=>Math.round(v*10)/10)}; });
 ok('①めくった切り口が3つ（AS-T1：プライマー・下層・上層）', r.n===3, r.n);
 ok('②段々：上の層ほど奥（右上＝パラペットを左に置くので §1633）で止まる', r.cen.length===3&&r.cen[0][0]<r.cen[1][0]&&r.cen[1][0]<r.cen[2][0]&&r.cen[0][1]>r.cen[1][1]&&r.cen[1][1]>r.cen[2][1], r.cen);
 ok('③層の名前①②③・キャント材・躯体の名前', ['① アスファルトプライマー','② 改質アスシート（下層）','③ 改質アスシート（上層・砂付）'].every(t=>r.txt.includes(t))&&r.txt.some(t=>/キャント材/.test(t))&&r.txt.some(t=>/（躯体）/.test(t)), r.txt.slice(0,14));
 ok('④引出線は25mm以下', r.lead.length>=1&&r.lead.every(v=>v>0&&v<=25), r.lead);
 ok('⑤見出し', r.txt.some(t=>/^施工手順図（段めくり）.*改質アスファルトシート防水/.test(t)), r.txt.slice(0,3));
 /* ⑥アゴあり（§1632）：手前に出たアゴのコンクリートは、層の上から描き直す（あとに描く＝手前）。直す前は層が アゴの前に重なって見えた */
 await p.bringToFront();
 await p.evaluate(()=>{ const s=state.sect; s.closed=true; s.pts=[{x:0,y:0},{x:0.9,y:0},{x:0.9,y:0.3},{x:0.75,y:0.3},{x:0.75,y:0.48},{x:1.15,y:0.5},{x:1.15,y:-0.15},{x:0,y:-0.15}]; s.wp=[0,1]; });
 const [np2]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), isoClick(p,'line')]);
 if(np2){ await np2.waitForLoadState('load'); await np2.waitForTimeout(1200);
   const r2=await np2.evaluate(()=>{ const ps=[...document.querySelectorAll('svg path')]; const fl=e=>e.getAttribute('fill')||'';
     const lastLy=ps.map(fl).map((f,i)=>/url\(#ly\d\)/.test(f)?i:-1).reduce((a,b)=>Math.max(a,b),-1);
     const lastKz=ps.map(fl).map((f,i)=>/url\(#kzc\)/.test(f)?i:-1).reduce((a,b)=>Math.max(a,b),-1);
     /* アゴの前の面（x=0.75 の縦の面）：白い面で、層のあとに描かれているか */
     return {lastLy,lastKz}; });
   ok('⑥アゴあり：アゴ（コンクリートの正面）は層のあとに描く＝手前に見える', r2.lastKz>r2.lastLy&&r2.lastLy>=0, r2); }
 else ok('⑥アゴありの段めくり図が開く', false);
 /* ⑦奥行き（§1635・§1636）：形は めくりの部分より奥へ続き、紙の上の端まで届く */
 { const [np3]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), isoClick(p,'line')]);
   if(np3){ await np3.waitForLoadState('load'); await np3.waitForTimeout(1200);
     const r3=await np3.evaluate(()=>{ const svg=document.querySelector('svg'); const fr=[...svg.querySelectorAll('rect')].sort((a,b)=>(+b.getAttribute('width'))*(+b.getAttribute('height'))-(+a.getAttribute('width'))*(+a.getAttribute('height')))[0];
       const X0=+fr.getAttribute('x'), Y0=+fr.getAttribute('y'), X1=X0+(+fr.getAttribute('width')), Y1=Y0+(+fr.getAttribute('height'));
       const ps=[...svg.querySelectorAll('path')].filter(e=>/url\(#ly\d\)/.test(e.getAttribute('fill')||''));
       const num=d=>(d.match(/-?\d+(\.\d+)?/g)||[]).map(Number); let xs=[],ys=[];
       ps.forEach(e=>{ const a=num(e.getAttribute('d')); for(let k=0;k+1<a.length;k+=2){ xs.push(a[k]); ys.push(a[k+1]); } });
       /* 層の帯の奥行き（紙の上の斜めの長さ）：いちばん上の層の帯の、手前の切り口から奥の端まで */
       const cuts=[]; const all=[...svg.querySelectorAll('path')]; all.forEach((e,i)=>{ if(/url\(#ly\d\)/.test(e.getAttribute('fill')||'')){ const nx=all[i+1]; if(nx&&nx.getAttribute('fill')==='#fff') cuts.push(nx); } });
       return {inside: Math.min(...xs)>=X0&&Math.max(...xs)<=X1&&Math.min(...ys)>=Y0&&Math.max(...ys)<=Y1, ymin:Math.round(Math.min(...ys)), cutY:cuts.length?Math.round(Math.min(...num(cuts[cuts.length-1].getAttribute('d')).filter((v,k)=>k%2))):0}; });
     const top=await np3.evaluate(()=>{ const c=document.querySelector('clipPath#isoClip rect'); return c?+c.getAttribute('y'):null; });
     /* §1636 本人「紙の一番上まで届かせて」：奥へ続く形が、見出しの下の線（図の範囲の上の端）まで届く（そこで切る） */
     const right=await np3.evaluate(()=>{ const c=document.querySelector('clipPath#isoClip rect'); if(!c) return null; const X1=+c.getAttribute('x')+(+c.getAttribute('width'));
       const num=d=>(d.match(/-?\d+(\.\d+)?/g)||[]).map(Number); const all=[...document.querySelectorAll('svg path')]; let li=-1; all.forEach((e,k)=>{ if(/url\(#ly0\)/.test(e.getAttribute('fill')||'')) li=k; }); const cut=all.slice(li+1).find(e=>e.getAttribute('fill')==='#fff'); let mx=-1e9; if(cut){ const a=num(cut.getAttribute('d')); for(let k=0;k<a.length;k+=2) mx=Math.max(mx,a[k]); } return {X1,mx}; });   /* いちばん下の層の手前の切り口（めくった端）の右の端 */
     /* §1637 本人「平場面を右側の紙いっぱいまで伸ばして」：いちばん下の層（平場）が紙の右の端まで届く */
     ok('⑧平場（いちばん下の層の手前の切り口）が紙の右の端まで届く', right&&right.mx>=right.X1-0.5, right);
     ok('⑦奥へ続き、紙の上の端（見出しの下の線）まで届く', top!=null&&r3.ymin<=top+0.5&&(r3.cutY-r3.ymin)>=30, {top,ymin:r3.ymin,cutY:r3.cutY}); } else ok('⑦段めくり図が開く',false); }
 /* ⑨見せ方（§1638）：「線画／色付き／素地」を選べる。色付き＝層の面がその層の色、素地＝シートに質感の絵（プライマーは絵なし）で、絵のファイルが読める */
 await p.evaluate(()=>{ const s=state.sect; s.closed=true; s.pts=[{x:0,y:0},{x:0.9,y:0},{x:0.9,y:0.3},{x:1.15,y:0.3},{x:1.15,y:-0.15},{x:0,y:-0.15}]; s.wp=[0,1,2]; });
 for(const m of ['color','tex']){
   await p.bringToFront();
   const [pg]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), isoClick(p,m)]);
   if(!pg){ ok('⑨'+m+'の段めくり図が開く', false); continue; }
   await pg.waitForLoadState('load'); await pg.waitForTimeout(1200);
   const r=await pg.evaluate(async()=>{ const P=[...document.querySelectorAll('pattern[id^="lyM"]')]; const used=[...document.querySelectorAll('svg path')].filter(e=>/url\(#lyM\d\)/.test(e.getAttribute('fill')||'')).length;
     const info=P.map(pt=>{ const im=pt.querySelector('image'), rc=pt.querySelector('rect'); return {id:pt.id, img:im?im.getAttribute('href'):'', fill:rc?rc.getAttribute('fill'):''}; });
     const ok2=[]; for(const x of info) if(x.img){ try{ const rs=await fetch(x.img); ok2.push(rs.ok); }catch(_){ ok2.push(false); } }
     return {used, info, fetched:ok2}; });
   if(m==='color') ok('⑨色付き：層の面3つがそれぞれ色の模様（白でない・絵なし）', r.used>=3&&r.info.length===3&&r.info.every(x=>!x.img&&x.fill&&x.fill!=='#fff'&&x.fill!=='#ffffff')&&new Set(r.info.map(x=>x.fill)).size===3, r);
   else ok('⑨素地：シート2層に質感の絵（読める）・プライマーは絵なし', r.used>=3&&!r.info[0].img&&r.info[1].img&&r.info[2].img&&r.fetched.length===2&&r.fetched.every(Boolean), r);
 }
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
