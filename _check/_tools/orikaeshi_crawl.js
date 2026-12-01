/* 道具：各ページのボタンを1つずつ押して、開いた画面で「言葉の途中の折れ」「…で隠れた文字」を探す（§1627）。
   node _check/_tools/orikaeshi_crawl.js pc|sp ページ名… > 結果.txt
   ・見本の物件（見本1・見本2）を入れてから回す。押すたびにページを開き直す（前の操作の影響を残さない）
   ・消す・初期化・書き出しなどのボタンは押さない。確認の窓（confirm）は「いいえ」で閉じる
   ・最初の画面に元からあるもの（orikaeshi1 が見る分）は数えない */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const scan=require('./orikaeshi_scan.js');
const [mode,...pages]=process.argv.slice(2); const ph=mode==='sp';
const SKIP=/削除|消す|消去|初期化|リセット|書き出|読み込|ログアウト|全部消|取り消し|閉じる|✕|×|戻る|ホーム|印刷|PDF|ダウンロード|保存して閉じ/;
const PICK=()=>{ const vis=e=>{ const r=e.getBoundingClientRect(); if(r.width<4||r.height<4) return false; const cs=getComputedStyle(e); return cs.visibility!=='hidden'&&cs.display!=='none'&&r.bottom>0&&r.top<document.documentElement.clientHeight*2.5; };
  const L=[...document.querySelectorAll('button,[onclick],summary,[role=button],.tab,a[href^="#"],a[href^="javascript"]')].filter(vis);
  return L.map((e,i)=>({i, t:((e.innerText||e.title||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()).slice(0,30)})); };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext(Object.assign({viewport:ph?{width:390,height:844}:{width:1440,height:900},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
 await ctx.addInitScript(()=>{ window.print=function(){}; window.open=function(){ return null; }; });
 const p=await ctx.newPage(); p.on('dialog',d=>{ if(d.type()==='confirm') d.dismiss(); else d.accept(); });
 await p.goto('http://localhost:8899/index.html'); await p.waitForTimeout(1200);
 for(const id of ['nnBkTest3','nnBkTest4']){ await p.evaluate(id=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById(id).click(); },id); await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:40000}).catch(()=>{}); }
 const SNAP=await p.evaluate(()=>JSON.stringify(Object.assign({},localStorage)));
 const restore=async()=>{ await p.evaluate(s=>{ const o=JSON.parse(s); localStorage.clear(); Object.keys(o).forEach(k=>localStorage.setItem(k,o[k])); },SNAP); };
 for(const pg of pages){
  const url='http://localhost:8899/'+pg+'.html';
  await restore(); await p.goto(url); await p.waitForTimeout(1800);
  const base=new Set(await p.evaluate(scan)); const list=await p.evaluate(PICK);
  const seen=new Set(); let n=0;
  for(const it of list){
   if(!it.t||SKIP.test(it.t)||seen.has(it.t)) continue; seen.add(it.t); if(++n>70) break;
   try{
    await restore(); await p.goto(url); await p.waitForTimeout(1200);
    const ok=await p.evaluate(([i,t])=>{ const vis=e=>{ const r=e.getBoundingClientRect(); if(r.width<4||r.height<4) return false; const cs=getComputedStyle(e); return cs.visibility!=='hidden'&&cs.display!=='none'&&r.bottom>0&&r.top<document.documentElement.clientHeight*2.5; };
      const L=[...document.querySelectorAll('button,[onclick],summary,[role=button],.tab,a[href^="#"],a[href^="javascript"]')].filter(vis);
      const e=L.find(x=>((x.innerText||x.title||x.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()).slice(0,30)===t)||L[i]; if(!e) return false; e.click(); return true; },[it.i,it.t]);
    if(!ok) continue; await p.waitForTimeout(700);
    if(!p.url().startsWith(url)){ continue; }
    const f=(await p.evaluate(scan)).filter(x=>!base.has(x));
    if(f.length) console.log(pg+'｜'+it.t+'｜'+f.slice(0,15).join(' ／ '));
   }catch(e){ console.log(pg+'｜'+it.t+'｜ERR '+e.message.slice(0,60)); await p.goto('about:blank').catch(()=>{}); }
  }
  console.log('#'+pg+' 押したボタン '+n);
 }
 await b.close(); })();
