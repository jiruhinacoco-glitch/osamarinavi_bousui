/* 絵ごとに「画面でいちばん大きく出る大きさ（CSS px）」を測る（2026-11-30・§1608）。<img> と background-image の両方。
   全11ページ × スマホ（たて・よこ）・iPad・PC 1366／2560 で、開いた直後・主な画面を回る。
   使い方: node _check/_tools/imgsize.js <出力.json> */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
const OUT=process.argv[2];
const PAGES=['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
const UAP='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DEV=[['ph',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},1],['phy',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,userAgent:UAP},1],
 ['ipad',{viewport:{width:1180,height:820},isMobile:true,hasTouch:true,userAgent:UAP},0],['pc1366',{viewport:{width:1366,height:768}},0],['pc2560',{viewport:{width:2560,height:1300}},0]];
const MAX={}; const seen=new Set();
const take=async p=>{ const r=await p.evaluate(()=>{ const o=[]; const add=(u,w,h)=>{ if(!u||!/icons\//.test(u)) return; const f=decodeURIComponent(u.replace(/^.*?(icons\/)/,'$1').split('?')[0].split('#')[0]); o.push([f,w,h]); };
    document.querySelectorAll('img').forEach(i=>{ const r=i.getBoundingClientRect(); add(i.currentSrc||i.src,r.width,r.height); });
    document.querySelectorAll('body *').forEach(e=>{ for(const ps of [null,'::before','::after']){ const cs=getComputedStyle(e,ps); const bi=cs.backgroundImage; if(!bi||bi==='none'||!/icons\//.test(bi)) continue; const r=e.getBoundingClientRect();
        const W=ps?parseFloat(cs.width)||r.width:r.width, H=ps?parseFloat(cs.height)||r.height:r.height; (bi.match(/url\(["']?([^"')]+)/g)||[]).forEach(m=>add(m.replace(/^url\(["']?/,''),W,H)); } });
    return o; }).catch(()=>[]);
  r.forEach(([f,w,h])=>{ seen.add(f); const m=MAX[f]||(MAX[f]={w:0,h:0}); m.w=Math.max(m.w,w); m.h=Math.max(m.h,h); }); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const pg of PAGES) for(const [nm,dev,mob] of DEV){
  const ctx=await b.newContext({...dev,serviceWorkers:'block'}); await ctx.route('**/*',r=>/localhost:8899/.test(r.request().url())?r.continue():r.abort());
  if(mob) await ctx.addInitScript(()=>{ try{ localStorage.setItem('nn_view_mode','mobile'); }catch(_){} });
  let p=null; ctx.on('page',x=>{ if(p&&x!==p) x.close().catch(()=>{}); }); p=await ctx.newPage(); p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto('http://localhost:8899/'+pg+'.html').catch(()=>{}); await p.waitForTimeout(2500); await take(p);
  /* ページごとの主な画面 */
  const steps={
   kirokucho_demo:[()=>showView('list'),()=>showView('dash'),()=>{ selectedId=props[0].id; showView('list'); openDetailFull(); },()=>setTab('写真'),()=>setTab('保管資料'),()=>setTab('作成図面'),()=>setTab('人工'),()=>{ try{closeModal();}catch(_){} openModal(); }],
   zumen_sekisan:[()=>{ try{nnZMenuClose();}catch(_){} },()=>{ (window.loadSampleSchool||loadSample)(); },()=>setTab('d3'),()=>setTab('wf'),()=>setTab('sec'),()=>{ try{ nnZMenuOpen(); }catch(_){} }],
   hacchu:[()=>{ const b=document.querySelector('button, .zmPk'); b&&b.click(); }],
  }[pg]||[];
  for(const f of steps){ await p.evaluate(f).catch(()=>{}); await p.waitForTimeout(1500); await take(p); }
  /* ツールバーの大項目を全部開く（図面・積算） */
  if(pg==='zumen_sekisan'){ const cats=await p.evaluate(()=>[...document.querySelectorAll('#nnTbTabs .tbtab')].map(b=>b.dataset.c)).catch(()=>[]); for(const c of cats){ await p.evaluate(c=>{ try{ nnTbCat(c); }catch(_){} },c); await p.waitForTimeout(300); await take(p); } }
  await ctx.close(); process.stdout.write(pg+' '+nm+' ');
 }
 fs.writeFileSync(OUT,JSON.stringify(MAX)); console.log('\n絵',Object.keys(MAX).length,'種を測った'); await b.close(); })();
