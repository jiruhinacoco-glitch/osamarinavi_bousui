/* 記録帳の <style> の決まり（@media の中も）を全部取り出し、たくさんの画面・端末で「当てはまる部品が1つでもあるか」を調べる（2026-11-30・§1607）。
   当てはまる部品が一度も無い決まり＝消してよい候補。:hover など動きの印は外して調べる（指を乗せたときだけ効く決まりも、部品があれば「使っている」）。
   ★候補は必ず allcss_diff.js（前後の見た目の突き合わせ）と検査で確かめてから消す（§1050 の教訓）。
   使い方: node _check/_tools/deadcss_dyn2.js <ページ.html> <出力.json> [端末,…]（端末ごとに <出力>.live.json へ足していく。分けて並べて流せる） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
const [FILE,OUT]=process.argv.slice(2);
const src=fs.readFileSync(FILE,'utf8');
/* 決まりの選び方を集める（JS の中の文字の <style> は除く） */
const scr=[];{const re=/<script\b[^>]*>[\s\S]*?<\/script>/g;let m;while((m=re.exec(src)))scr.push([m.index,m.index+m[0].length]);}
const inscr=i=>scr.some(([a,b])=>a<=i&&i<b);
const SEL=new Set();{const re=/<style[^>]*>([\s\S]*?)<\/style>/g;let m;while((m=re.exec(src))){ if(inscr(m.index)) continue; let css=m[1].replace(/\/\*[\s\S]*?\*\//g,'');
  /* @media・@supports・@container の中身もほどく（{ } の深さで1段ずつ） */
  const walk=t=>{ let i=0; while(i<t.length){ const o=t.indexOf('{',i); if(o<0) break; const head=t.slice(i,o).trim(); let d=1,j=o+1; while(j<t.length&&d){ if(t[j]==='{')d++; else if(t[j]==='}')d--; j++; }
      const body=t.slice(o+1,j-1); if(/^@(media|supports|container|layer)/.test(head)) walk(body); else if(!head.startsWith('@')) SEL.add(head.replace(/\s+/g,' ')); i=j; } };
  walk(css); }}
const C=[...SEL];
const clean=s=>s.split(',').map(x=>x.trim().replace(/::?(before|after|placeholder|selection|-webkit-[\w-]+|-moz-[\w-]+|marker|first-line|first-letter|backdrop|file-selector-button)\b/g,'')
  .replace(/:(hover|active|focus|focus-visible|focus-within|visited|link|checked|disabled|enabled|invalid|valid|placeholder-shown|target|empty|indeterminate|read-only)\b/g,'').trim()||'*');
const CC=C.map(clean);
const UAP='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UAI='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DEV=[['ph_m',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},1],['ph_l',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},0],
 ['ph_y',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,userAgent:UAP},1],['se',{viewport:{width:375,height:667},isMobile:true,hasTouch:true,userAgent:UAP},1],
 ['ipad',{viewport:{width:820,height:1180},isMobile:true,hasTouch:true,userAgent:UAI},0],['ipadY',{viewport:{width:1180,height:820},isMobile:true,hasTouch:true,userAgent:UAI},0],
 ['pc1024',{viewport:{width:1024,height:768}},0],['pc1366',{viewport:{width:1366,height:768}},0],['pc1500',{viewport:{width:1500,height:900}},0],['pc2000',{viewport:{width:2000,height:1000}},0],['pc2560',{viewport:{width:2560,height:1300}},0]];
const live=new Set(); let nState=0;
const ONLY=process.argv[4]?process.argv[4].split(','):null;   /* 端末の名前（,区切り）。無ければ全部 */
const LIVEF=OUT+'.live.json';   /* 当たった決まり（選び方の文字）を端末ごとに足していく。前の分も読む＝止まっても続きから */
try{ const prev=JSON.parse(fs.readFileSync(LIVEF,'utf8')); const pos=new Map(C.map((c,i)=>[c,i])); prev.forEach(c=>{ if(pos.has(c)) live.add(pos.get(c)); }); }catch(_){}
const saveLive=()=>{ let prev=[]; try{ prev=JSON.parse(fs.readFileSync(LIVEF,'utf8')); }catch(_){} const set=new Set(prev); live.forEach(i=>set.add(C[i])); fs.writeFileSync(LIVEF,JSON.stringify([...set])); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [nm,dev,mob] of DEV.filter(d=>!ONLY||ONLY.includes(d[0]))){
  const ctx=await b.newContext({...dev,serviceWorkers:'block'}); await ctx.route('**/*',r=>/localhost:8899/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(m=>{ if(m) localStorage.setItem('nn_view_mode','mobile');
    /* 図面・積算で保存した図面・図面の写真も1件ずつ入れて、作成図面・写真の部品も出す */
    localStorage.setItem('nn_zumen_saves_v1',JSON.stringify([{id:'s1',name:'屋上 平面図',code:'J002',date:'2026-11-29',st:{polys:[]}}])); },mob);
  let p=null; ctx.on('page',pg=>{ if(p&&pg!==p) pg.close().catch(()=>{}); });
  p=await ctx.newPage(); p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(3000);
  const check=async()=>{ nState++; const idx=[]; for(let i=0;i<CC.length;i++) if(!live.has(i)) idx.push(i);
    const r=await p.evaluate(([CC,idx])=>idx.filter(i=>CC[i].some(x=>{ try{ return !!document.querySelector(x); }catch(e){ return true; } })),[CC,idx]).catch(()=>null); if(r) r.forEach(i=>live.add(i)); };
  const ev=async(fn,arg,w)=>{ await p.evaluate(fn,arg).catch(()=>{}); await p.waitForTimeout(w||500); await check(); };
  await check();
  /* 一覧：全部の札を組み立てる・絞り込みの札を1つずつ開く・並べ替え */
  await ev(()=>showView('list'),null,800);
  const n=await p.evaluate(()=>document.querySelectorAll('#list .pcard').length);
  for(let i=0;i<n;i+=4){ await p.evaluate(i=>{ const c=document.querySelectorAll('#list .pcard')[i]; c&&c.scrollIntoView({block:'start'}); },i); await p.waitForTimeout(40); }
  await check();
  const fk=await p.evaluate(()=>[...document.querySelectorAll('#chips .dfil')].map(e=>e.dataset.k));
  for(const k of fk){ await ev(k=>{ const b=document.querySelector('#chips .dfil[data-k="'+k+'"] button'); b&&b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); },k,350);
    await ev(()=>{ const r=document.querySelector('#nnPortal label.dfrow input, #nnPortal .dfrow'); r&&r.click(); },null,350); await p.keyboard.press('Escape'); }
  await ev(()=>{ try{ lfResetAll(); }catch(_){} },null,400);
  await ev(()=>{ const b=document.getElementById('spFilBtn'); b&&b.click(); },null,400); await p.keyboard.press('Escape');
  await ev(()=>{ const q=document.getElementById('q'); if(q){ q.value='八軒'; q.dispatchEvent(new Event('input',{bubbles:true})); } },null,500);
  await ev(()=>{ const q=document.getElementById('q'); if(q){ q.value='該当なしの言葉'; q.dispatchEvent(new Event('input',{bubbles:true})); } },null,500);
  await ev(()=>{ const q=document.getElementById('q'); if(q){ q.value=''; q.dispatchEvent(new Event('input',{bubbles:true})); } },null,500);
  /* 札の中の動き：状態の箱・その場の書き換え・写真を大きく */
  await ev(()=>{ const e=[...document.querySelectorAll('#list .pcard .status, #list .pcard [data-f="status"]')].find(x=>x.offsetParent); e&&e.click(); },null,400); await p.keyboard.press('Escape');
  await ev(()=>{ const e=[...document.querySelectorAll('#list .pcard .horder, #list .pcard .ebox[data-f]')].find(x=>x.offsetParent); e&&e.click(); },null,400); await p.keyboard.press('Escape');
  await ev(()=>{ const e=[...document.querySelectorAll('#list .pcard .pmemo')].find(x=>x.offsetParent); e&&e.click(); },null,400); await p.keyboard.press('Escape');
  await ev(()=>{ try{ nnPhotoZoom(props[0].id,1); }catch(_){} },null,500); await p.keyboard.press('Escape');
  await ev(()=>{ const e=document.querySelector('#list .pcard .sp-more'); e&&e.click(); },null,400);
  /* 表形式（並べ替え・表示項目） */
  await ev(()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/表形式|表一覧/.test(x.textContent)); b&&b.click(); },null,1000);
  await ev(()=>{ const b=document.getElementById('recordFieldsToggle'); b&&b.click(); },null,400);
  await ev(()=>{ const t=document.querySelector('#recordTable [data-sort]'); t&&t.click(); },null,400);
  await ev(()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/カード形式/.test(x.textContent)); b&&b.click(); },null,600);
  /* ダッシュボード：全パネル・詳細設定・大きく */
  await ev(()=>showView('dash'),null,900);
  const ks=await p.evaluate(()=>[...document.querySelectorAll('#dashboard .nn-dnav button[data-k]')].map(b=>b.dataset.k));
  for(const k of ks){ await ev(k=>{ const b=document.querySelector('#dashboard .nn-dnav button[data-k="'+k+'"]'); b&&b.click(); },k,500);
    await ev(()=>{ const b=[...document.querySelectorAll('#dashboard button')].find(x=>x.offsetParent&&/詳細設定/.test(x.textContent)); b&&b.click(); },null,300); await p.keyboard.press('Escape'); }
  await ev(()=>{ const e=document.querySelector('#dashboard .dfil button'); e&&e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); },null,300); await p.keyboard.press('Escape');
  await ev(()=>{ try{ showView('sched'); }catch(_){} },null,900);
  await ev(()=>{ try{ showView('record'); }catch(_){} },null,900);
  /* 詳細：いくつかの物件 × 全項目（工程・その他も）＋中の小窓 */
  for(const pi of [0,1,7,40,90]){
    for(const t of ['概要','写真','保管資料','作成図面','人工','追加工事','工程','エクスポート']) await ev(([pi,t])=>{ selectedId=props[pi].id; showView('list'); openDetailFull(); setTab(t); },[pi,t],450);
    await ev(()=>{ setTab('概要'); const b=[...document.querySelectorAll('#detail .defedit')].find(e=>e.offsetParent); b&&b.click(); },null,400); await ev(()=>{ try{ nnDefClose(); }catch(_){} },null,200);
    await ev(()=>{ const b=[...document.querySelectorAll('#detail button')].find(e=>e.offsetParent&&/ルート編集|商流を設定/.test(e.textContent)); b&&b.click(); },null,500); await p.keyboard.press('Escape');
    await ev(()=>{ const b=[...document.querySelectorAll('#detail .srfold')].find(e=>e.offsetParent); b&&b.click(); },null,300);
    await ev(()=>{ setTab('写真'); const t=[...document.querySelectorAll('#detail .dtile')].find(e=>e.offsetParent); t&&t.click(); },null,400); await p.keyboard.press('Escape');
    await ev(()=>{ setTab('保管資料'); const t=[...document.querySelectorAll('#detail .dgrid .fold, #detail .dfold, #detail [data-folder]')].find(e=>e.offsetParent); t&&t.click(); },null,400);
  }
  /* 新規・編集の窓（中の選ぶ窓・部位の追加・役物の明細） */
  for(const id of [null,3]){ await ev(id=>{ try{ closeModal(); }catch(_){} showView('list'); id==null?openModal():openModal(props[id].id); },id,900);
    await ev(()=>{ const b=document.querySelector('#modalbg .mp-dd'); b&&b.click(); },null,300); await ev(()=>{ try{ nnSelClose(); }catch(_){} },null,150);
    await ev(()=>{ const b=document.querySelector('#f_kouji .aradd'); b&&b.click(); },null,300); await p.keyboard.press('Escape');
    await ev(()=>{ const b=document.querySelector('#f_kouji .yldt'); b&&b.click(); },null,300);
    await ev(()=>{ const b=document.querySelector('#f_kouji .rfadd'); b&&b.click(); },null,300);
    await ev(()=>{ const b=[...document.querySelectorAll('#f_kouji .kseg button')].find(x=>x.textContent==='新築'); b&&b.click(); },null,300); }
  await ev(()=>{ try{ closeModal(); }catch(_){} },null,300);
  await ctx.close(); saveLive(); process.stdout.write(nm+' 済（使っている '+live.size+'/'+C.length+'）\n'); }
 saveLive(); let all=[]; try{ all=JSON.parse(fs.readFileSync(LIVEF,'utf8')); }catch(_){} const L=new Set(all); const dead=C.filter(c=>!L.has(c)); fs.writeFileSync(OUT,JSON.stringify(dead));
 console.log('決まり（選び方）',C.length,'種・画面',nState,'通りで当てはまったもの',live.size,'・一度も当てはまらない',dead.length);
 await b.close(); })();
