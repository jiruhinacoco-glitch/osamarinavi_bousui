/* 道具：短い見出し・ボタンの文字が2行に折り返している所を全ページで探す（§1626）。
   node _check/_tools/orikaeshi.js [ページ名…]  → 画面サイズごとに「ページ｜要素｜文字｜行数」を出す。
   ・文字が12文字以下の要素だけを見る（長い文は折り返して当然）
   ・見えているもの（幅・高さあり）だけ。<br> で意図して改行しているものは除く */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const PAGES=process.argv.slice(2).length?process.argv.slice(2):['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
const scan=()=>{ const out=[]; const seen=new Set();
  /* 1つの文字のかたまり（テキスト）そのものが2行以上に折れているものだけ（わざと2段に並べた物は別のかたまりなので拾わない） */
  const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
  while((n=W.nextNode())){
    const t=n.nodeValue.replace(/\s+/g,''); if(t.length<2||t.length>14) continue;
    const el=n.parentElement; if(!el||el.closest('svg,script,style,textarea,select,option')) continue;
    const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.display==='none') continue;
    const rg=document.createRange(); rg.selectNodeContents(n); const rs=[...rg.getClientRects()].filter(q=>q.width>0.5&&q.height>0.5);
    if(!rs.length) continue; const vh=document.documentElement.clientHeight;
    if(rs[0].bottom<0||rs[0].top>vh*4) continue;
    const tops=[]; rs.forEach(q=>{ if(!tops.some(y=>Math.abs(y-q.top)<q.height*0.5)) tops.push(q.top); });
    if(tops.length<2) continue;
    const id=el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).slice(0,2).join('.'):'');
    const pr=el.parentElement, pid=pr?(pr.tagName.toLowerCase()+(pr.id?'#'+pr.id:'')+(pr.className&&typeof pr.className==='string'?'.'+pr.className.trim().split(/\s+/)[0]:'')):'';
    const k=id+'|'+t; if(seen.has(k)) continue; seen.add(k);
    out.push(pid+'>'+id+' 「'+t+'」 '+tops.length+'行 幅'+Math.round(el.getBoundingClientRect().width)+' 字'+cs.fontSize); }
  return out; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [tag,w,h,ph] of [['PC',1440,900,0],['スマホ',390,844,1]]){
  for(const pg of PAGES){
   const ctx=await b.newContext(Object.assign({viewport:{width:w,height:h},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
   await ctx.addInitScript(m=>{ try{localStorage.setItem('nn_view_mode',m)}catch(_){} },ph?'sp':'pc');
   const p=await ctx.newPage(); p.on('dialog',d=>d.accept());
   try{ await p.goto('http://localhost:8899/'+pg+'.html'); await p.waitForTimeout(2500);
     const r=await p.evaluate(scan); r.forEach(x=>console.log(tag+'｜'+pg+'｜'+x)); }catch(e){ console.log(tag+'｜'+pg+'｜ERR '+e.message.slice(0,80)); }
   await ctx.close(); } }
 await b.close(); })();
