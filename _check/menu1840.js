/* §1840 入口メニュー：背景・枠の形・説明の帯・現場記録帳のメニュー（スマホたて）
   使い方：node _check/menu1840.js [接頭辞]   接頭辞を付けると <接頭辞><ページ>.html を見る（直す前の写しで★NGを確かめる用） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const PRE=process.argv[2]||''; const U=p=>'http://localhost:8899/'+PRE+p;
let ng=0; const ok=(c,t,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const meas=(sel,bgSel)=>{ const k=[...document.querySelectorAll(sel)]; const bf=k.map(e=>getComputedStyle(e,'::before'));
   const out={n:k.length, skew:bf.map(s=>s.transform), rad:bf.map(s=>parseFloat(s.borderTopLeftRadius)), inside:[], fit:[]};
   k.forEach((e,i)=>{ const r=e.getBoundingClientRect(), z=r.width/(e.offsetWidth||1), s=bf[i]; const top=r.top+(parseFloat(s.top)||0)*z, bot=r.bottom-(parseFloat(s.bottom)||0)*z, L=r.left+(parseFloat(s.left)||0)*z, R=r.right-(parseFloat(s.right)||0)*z;
     const sm=e.querySelector('small'), q=sm.getBoundingClientRect(); out.inside.push(q.top>=top-0.5&&q.bottom<=bot+0.5&&q.left>=L-0.5&&q.right<=R+0.5&&q.height>4); out.fit.push(sm.scrollWidth<=sm.clientWidth+1); });
   const g=document.querySelector(bgSel); let e=g, bg=''; while(e&&!bg){ const s=getComputedStyle(e); if(s.backgroundImage!=='none') bg=s.backgroundImage; e=e.parentElement; } out.bg=bg; return out; };
 for(const [nm,pg,sel,bgSel] of [['仕様・材料','shiyo_toroku.html','#nnPick .nnPk','#nnPick'],['カメラ','camera.html','#nnEntry .nnEnCard','#nnEntry'],['図面・積算','zumen_sekisan.html','#nnZMenu .zmPk','#nnZMenu'],['現場記録帳','kirokucho_demo.html?view=menu','#nnKMenu .nnKm','#nnKMenu']]){
  const p=await c.newPage(); await p.goto(U(pg)); await p.waitForFunction(s=>{ const e=document.querySelector(s); return !e||e.offsetWidth>0; },sel,{timeout:15000}).catch(()=>{}); await p.waitForTimeout(1200);
  const r=await p.evaluate(`(${meas})(${JSON.stringify(sel)},${JSON.stringify(bgSel)})`).catch(e=>({n:0,err:String(e).slice(0,80)}));
  ok(r.n>=2, nm+'：看板が出ている', r.n);
  ok(r.n>=2&&r.skew.every(t=>t==='none'), nm+'：枠が斜めでない（平行四辺形でない）', r.skew&&r.skew[0]);
  ok(r.n>=2&&r.rad.every(v=>v>=4), nm+'：枠の角が丸い', r.rad);
  ok(r.n>=2&&r.inside.every(Boolean), nm+'：説明の文字が枠の中にある', r.inside);
  /* §1924・§1926 説明は1行の帯にして、選んだ看板だけ流す（テロップ）ことにした → 「横に切れていない」は見ない（_check/entry1924.js・kmenu1926.js が見る） */
  ok(/repeating-linear-gradient\(-45deg, rgba\(46, 158, 88/.test(r.bg||''), nm+'：背景が仕様・材料と同じ斜めじま', (r.bg||'').slice(0,60));
  if(/kirokucho/.test(pg)){
    const st=()=>p.evaluate(()=>({m:document.body.classList.contains('nn-kmenu'), v:typeof view!=='undefined'?view:'', dash:getComputedStyle(document.getElementById('dashboard')).display, mv:getComputedStyle(document.getElementById('mainview')).display, ttl:(document.querySelector('#nnHdr h1 .nnTtl')||{}).textContent, t:[...document.querySelectorAll('#nnKMenu .kmT')].map(e=>e.textContent).join('|')}));
    let s=await st(); ok(s.m&&s.dash==='none'&&s.mv==='none'&&s.t==='現場ダッシュボード|現場記録帳'/* §1927 2枚目の題名を変えた */&&s.ttl==='現場記録帳','記録帳：メニューだけが出ている（2つの入口）',s);
    await p.locator('#nnKMenu .nnKm').nth(1).tap().catch(()=>{}); await p.waitForTimeout(400); /* §1926 スマホは1回目＝選ぶ・2回目＝進む */ await p.locator('#nnKMenu .nnKm').nth(1).tap().catch(()=>{}); await p.waitForTimeout(500); s=await st(); ok(!s.m&&s.v==='list'&&s.mv!=='none','記録帳：「現場記録一覧」で一覧が開く',s);
    await p.evaluate(()=>nnBack()).catch(()=>{}); await p.waitForTimeout(300); s=await st(); ok(s.m&&s.mv==='none','記録帳：↩でメニューへ戻る',s);
    await p.locator('#nnKMenu .nnKm').nth(0).tap().catch(()=>{}); await p.waitForTimeout(400); await p.locator('#nnKMenu .nnKm').nth(0).tap().catch(()=>{}); await p.waitForTimeout(500); s=await st(); ok(!s.m&&s.v==='dash'&&s.dash!=='none'&&s.ttl==='ダッシュボード','記録帳：「現場ダッシュボード」でダッシュボードが開く',s);
    await p.evaluate(()=>nnBack()).catch(()=>{}); await p.waitForTimeout(300); await p.evaluate(()=>nnBack()).catch(()=>{}); await p.waitForURL(/index\.html/,{timeout:8000}).catch(()=>{}); ok(/index\.html/.test(p.url()),'記録帳：メニューで↩を押すとホームへ',p.url());
    const p2=await c.newPage(); await p2.goto(U('kirokucho_demo.html')); await p2.waitForTimeout(1500); const m2=await p2.evaluate(()=>document.body.classList.contains('nn-kmenu')); ok(!m2,'記録帳：印なしで開くと今までどおり（メニューは出ない）'); await p2.close();
    const nav=await p.evaluate(()=>typeof NAV_LINKS!=='undefined'&&NAV_LINKS.kiroku).catch(()=>''); ok(/view=menu/.test(nav||''),'ホームの下のナビ「現場記録帳」の行き先がメニュー',nav);
  }
  await p.close(); }
 console.log(ng?('★NG '+ng+' 件'):'全部 ○'); await b.close(); process.exit(ng?1:0); })();
