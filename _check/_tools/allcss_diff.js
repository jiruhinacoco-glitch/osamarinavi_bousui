/* 整理（ダイエット）の物差し：2つの版で、記録帳の画面のほぼ全部（一覧100枚・ダッシュボード全パネル・詳細の全項目・新規／編集の窓・表形式）の
   「見えている部品の見た目の値」を突き合わせる。違いが0なら、消した決まりはどこにも効いていなかった。
   fullcss_diff.js（一覧の札だけ）の広げた版（2026-11-30・§1607）。
   使い方: node _check/_tools/allcss_diff.js <前の版.html> <後の版.html> [端末の名前,…]   （どちらもリポジトリ直下に置いて http で開く）
   ★部品の数え方は「その画面での並び順＋名前」。決まりを消しても部品は増減しないので、同じ並びで比べられる。 */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const [A,B,ONLY]=process.argv.slice(2);
const UAP='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UAI='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ST=[['ph_m',{viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},1],
 ['ph_l',{viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},0],
 ['ph_y',{viewport:{width:844,height:390},screen:{width:844,height:390},isMobile:true,hasTouch:true,userAgent:UAP},1],
 ['ipad',{viewport:{width:820,height:1180},screen:{width:820,height:1180},isMobile:true,hasTouch:true,userAgent:UAI},0],
 ['pc1366',{viewport:{width:1366,height:768}},0],['pc1500',{viewport:{width:1500,height:900}},0],['pc2000',{viewport:{width:2000,height:1000}},0]]
 .filter(x=>!ONLY||ONLY.split(',').includes(x[0]));
const P=['display','position','top','left','width','height','margin-top','margin-left','margin-right','margin-bottom','padding-top','padding-left','padding-right','padding-bottom',
 'font-size','font-weight','line-height','letter-spacing','color','background-color','background-image','border-top-width','border-top-color','border-left-width','border-radius',
 'box-shadow','text-shadow','opacity','visibility','transform','grid-template-columns','flex-direction','white-space','text-align','z-index','overflow-x','overflow-y','-webkit-text-stroke-width','clip-path','outline-style'];
async function snap(p){ return p.evaluate(P=>{ const out={}; let i=0; const vw=document.documentElement.clientWidth;
  document.querySelectorAll('body *').forEach(e=>{ i++; if(e.tagName==='SCRIPT'||e.tagName==='STYLE') return; const cs=getComputedStyle(e); if(cs.display==='none') return;
    const r=e.getBoundingClientRect(); if(!r.width&&!r.height&&cs.position!=='fixed') return;
    let s=Math.round(r.left)+','+Math.round(r.top)+','+Math.round(r.width)+','+Math.round(r.height)+'|'; for(const k of P) s+=cs.getPropertyValue(k)+'|';
    for(const ps of ['::before','::after']){ const b=getComputedStyle(e,ps); if(b.content!=='none'&&b.content!=='normal') s+=ps+b.content+b.width+b.height+b.backgroundColor+b.backgroundImage+b.left+b.top+b.borderTopColor+'|'; }
    out[i+':'+e.tagName+'.'+(typeof e.className==='string'?e.className.split(' ').slice(0,3).join('.'):'')]=s; }); return out; },P); }
async function states(b,file,dev,mob){ const ctx=await b.newContext({...dev,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>/localhost:8899/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(m=>{ if(m) localStorage.setItem('nn_view_mode','mobile'); Math.random=(()=>{let s=7; return ()=>{ s=(s*16807)%2147483647; return s/2147483647; };})(); },mob);
  let p=null; ctx.on('page',pg=>{ if(p&&pg!==p) pg.close().catch(()=>{}); });
  p=await ctx.newPage(); p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto('http://localhost:8899/'+file); await p.waitForTimeout(3000);
  const S={}; const go=async(nm,fn,arg,w)=>{ await p.evaluate(fn,arg).catch(()=>{}); await p.waitForTimeout(w||700); S[nm]=await snap(p); };
  /* 一覧（後回しのカードも組み立てる） */
  await p.evaluate(()=>showView('list')); await p.waitForTimeout(800);
  const n=await p.evaluate(()=>document.querySelectorAll('#list .pcard').length);
  for(let i=0;i<n;i+=3){ await p.evaluate(i=>{ const c=document.querySelectorAll('#list .pcard')[i]; c&&c.scrollIntoView({block:'start'}); },i); await p.waitForTimeout(60); }
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(900); S.list=await snap(p);
  /* 表形式 */
  await go('table',()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/表形式|表一覧/.test(x.textContent)); b&&b.click(); },null,1200);
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/カード形式/.test(x.textContent)); b&&b.click(); }).catch(()=>{});
  /* ダッシュボード：目次の全パネル */
  await p.evaluate(()=>showView('dash')); await p.waitForTimeout(900);
  const ks=await p.evaluate(()=>[...document.querySelectorAll('#dashboard .nn-dnav button[data-k]')].map(b=>b.dataset.k));
  for(const k of ks) await go('dash_'+k,k=>{ const b=document.querySelector('#dashboard .nn-dnav button[data-k="'+k+'"]'); b&&b.click(); },k,600);
  /* 詳細：3つの物件 × 全項目 */
  for(const pi of [0,7,40]){ for(const t of ['概要','写真','保管資料','作成図面','人工','追加工事','エクスポート'])
    await go('det'+pi+'_'+t,([pi,t])=>{ selectedId=props[pi].id; showView('list'); openDetailFull(); setTab(t); },[pi,t],600); }
  /* 新規・編集の窓 */
  await go('new',()=>{ try{ closeModal(); }catch(_){} showView('list'); openModal(); },null,900);
  await go('edit',()=>{ try{ closeModal(); }catch(_){} openModal(props[3].id); },null,900);
  await ctx.close(); return S; }
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let NG=0, tot=0;
 for(const [nm,dev,mob] of ST){ const a=await states(b,A,dev,mob), c=await states(b,B,dev,mob);
   for(const st of Object.keys(a)){ const x=a[st], y=c[st]||{}; const keys=new Set([...Object.keys(x),...Object.keys(y)]); const diff=[]; for(const k of keys) if(x[k]!==y[k]) diff.push(k); tot+=Object.keys(x).length;
     if(diff.length){ NG++; console.log('★NG '+nm+' '+st+' 部品'+Object.keys(x).length+' 違い'+diff.length+' 例 '+diff.slice(0,3).join(' / '));
       if(process.env.DETAIL){ const k=diff[0]; console.log('   前 '+(x[k]||'').slice(0,400)); console.log('   後 '+(y[k]||'').slice(0,400)); } } }
   console.log('  '+nm+'：画面 '+Object.keys(a).length+' 通り'); }
 console.log(NG?'★NG '+NG+'画面で違い':'全部○（違い0・見た部品のべ '+tot+'）'); await b.close(); })();
