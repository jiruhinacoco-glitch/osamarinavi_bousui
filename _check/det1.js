/* 物件詳細ヘッダー刷新（2026-08-18b）→ §1580 で今の画面に合わせて書き直し（物件名・横はみ出し・JSエラー） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs');
let h=fs.readFileSync('/home/user/osamarinavi_bousui/kirokucho_demo.html','utf8')
  .replace(/env\(safe-area-inset-(left|right)\)/g,'59px').replace(/env\(safe-area-inset-(top|bottom)\)/g,'0px');
fs.writeFileSync('/home/user/osamarinavi_bousui/__L_kirokucho.html',h);
const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+JSON.stringify(ex):''));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  for(const [w,hh,name,file] of [[852,393,'よこ','__L_kirokucho.html'],[393,852,'たて','kirokucho_demo.html']]){
    const p=await b.newPage({viewport:{width:w,height:hh},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    await p.addInitScript(()=>{Object.defineProperty(screen,'width',{get:()=>393});Object.defineProperty(screen,'height',{get:()=>852});});
    const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
    await p.goto('http://localhost:8899/'+file,{waitUntil:'load'}); await p.waitForTimeout(2500);
    /* タグ付きの物件（J002=八軒アパート・膨れ/下地起因）を開く */
    await p.evaluate(()=>{ showView('list'); const t=props.find(x=>x.code==='J002'); selectedId=t.id; openDetailFull(); });
    await p.waitForTimeout(600);
    /* ★2026-11-29（§1580）8月の上の段（緑の枠・5つの囲み・タブ）は 11月に作り直して無い（§1350台）。前の部品を探して止まっていた（検査が古い）。
       今も意味のある3つだけ見る：物件名が切れずに全部見える／横はみ出し0／JSエラーなし */
    const r=await p.evaluate(()=>{
      const t=props.find(x=>x.id===selectedId)||{}, nmTxt=String(t.name||'');
      const cand=[...document.querySelectorAll('#detail *')].filter(e=>e.offsetParent&&e.children.length===0&&e.textContent.trim()===nmTxt);
      const nm=cand[0]||null;
      return {found:!!nm, nameFull:!!nm&&(nm.scrollWidth<=nm.clientWidth+1),
        ov:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    });
    ok(name+'：物件名が画面に出ている', r.found, r);
    ok(name+'：物件名が切れずに全部見える', r.nameFull, r);
    ok(name+'：横はみ出し0', r.ov<=0, r.ov);
    ok(name+'：JSエラーなし', errs.length===0, errs);
    await p.screenshot({path:'out/chk_det_'+(name==='よこ'?'land':'port')+'.png'});
    await p.close();
  }
  fs.unlinkSync('/home/user/osamarinavi_bousui/__L_kirokucho.html');
  console.log(R.join('\n'));
  await b.close();
})();
