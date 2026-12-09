/* §1903 スマホの詳細：長い工事名が言葉の途中で折れない（本人の決まり「言葉の途中で改行しない」）
   各行の先頭の字が「単語の切れ目」か、を字の位置（Range）で測る。切れ目は Intl.Segmenter で別に求める（製品の nnWbr は使わない）。
   使い方: node _check/dname1903.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let ng=0; const ok=(c,m,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x):'')); if(!c)ng++;};
const NAMES=['札幌市西区八軒アパート屋上防水改修工事（第2期）','北海道立総合体育センター屋根防水改修工事','手稲区前田マンション外壁及び屋上防水工事'];
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','iPhone 13']){
  const c=await b.newContext({...devices[dn]}); await c.addInitScript(()=>{localStorage.setItem('nn_view_mode','mobile');localStorage.setItem('nn_vm_def_sp','1');});
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.goto('http://localhost:8899/'+F);
  await p.waitForFunction(()=>typeof nnGoDetail==='function'&&typeof props!=='undefined'&&props.length>0);
  await p.evaluate(()=>showView('list'));
  for(const nm of NAMES){
    await p.evaluate(nm=>{props[0].name=nm; nnGoDetail(props[0].id);},nm);
    await p.waitForFunction(nm=>{const h=document.querySelector('#detail .drh > h2'); return h&&h.textContent===nm;},nm);
    const r=await p.evaluate(()=>{const h=document.querySelector('#detail .drh > h2'); const txt=h.textContent;
      const nodes=[]; const w=document.createTreeWalker(h,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) nodes.push(n);
      let idx=0, lastTop=null; const starts=[]; const rg=document.createRange();
      for(const t of nodes){ for(let i=0;i<t.length;i++,idx++){ rg.setStart(t,i); rg.setEnd(t,i+1); const R=rg.getClientRects()[0]; if(!R) continue;
        if(lastTop!==null&&R.top>lastTop+4) starts.push(idx); lastTop=R.top; } }
      const bd=new Set([0,txt.length]); let k=0; for(const sg of new Intl.Segmenter('ja',{granularity:'word'}).segment(txt)){ bd.add(sg.index); }
      const bad=starts.filter(i=>!bd.has(i)).map(i=>txt.slice(Math.max(0,i-2),i)+'／'+txt.slice(i,i+2));
      const H=h.getBoundingClientRect(), D=h.parentElement.getBoundingClientRect();
      return {lines:starts.length+1, bad, over:h.scrollWidth>h.clientWidth+1||H.right>D.right+1};});
    ok(r.bad.length===0, dn+'「'+nm.slice(0,8)+'…」言葉の途中で折れない（'+r.lines+'行）', r.bad);
    ok(!r.over, dn+'「'+nm.slice(0,8)+'…」欄からはみ出さない');
  }
  ok(errs.length===0, dn+' JSエラーなし', errs.slice(0,2)); await c.close(); }
console.log(ng?'★NG '+ng+'件':'全部○'); await b.close();})();
