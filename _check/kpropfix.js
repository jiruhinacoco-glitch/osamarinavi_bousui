/* §1599 記録帳：保存してある物件の中身の形が違っても（並びの中に null・型ちがい・最小の物件・字に記号）、
   一覧・ダッシュボード・工程表・表・詳細の全項目が出て、エラーが出ない（罠13）。直す前の版は nulls・badtypes で★NG。
   使い方: node _check/kpropfix.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; let NG=0;
const CASES={
 minimal:{id:999,name:'最小の物件'},
 badtypes:{id:998,name:'型ちがい',areas:'bad',defects:'x',gantt:{},y:'x',order:'abc',status:5,date:'bad',genba:12,finish:null,tantou:{},moto:[],kouhou:7,maker:null,code:'J998',photo:5,tb:{},addr:3},
 nulls:{id:997,name:'空ばかり',areas:[null,{}],defects:[null],jinku:[null,{}],extras:[null,{}],roofs:[null],gantt:[null,{}],files:[null]},
 strings:{id:996,name:'<b>太字</b>"引用"\'',code:'"><img src=x onerror=alert(1)>',moto:'<script>x</script>',tantou:'&amp;'},
};
const VIEWS=['list','dash','sched','record'];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [nm,obj] of Object.entries(CASES)) for(const [w,h,ph] of [[1400,900,0],[390,844,1]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ph?2:1,isMobile:!!ph,hasTouch:!!ph,serviceWorkers:'block'});
  await ctx.addInitScript(o=>{ try{ if(!sessionStorage.getItem('__f')){ localStorage.setItem('nn_kirokucho_props_v1',JSON.stringify({add:[JSON.stringify(o)],seq:1000})); sessionStorage.setItem('__f','1'); } }catch(_){} },obj);
  const p=await ctx.newPage(); const errs=[]; let dlg=0; p.on('pageerror',e=>errs.push(e.message.slice(0,100))); p.on('dialog',d=>{dlg++; d.dismiss();});
  await p.goto('http://127.0.0.1:8899/'+F); await p.waitForTimeout(2200);
  const r=await p.evaluate(async(id)=>{ const out={}; const has=props.some(x=>x.id===id); out.has=has;
    for(const v of ['list','dash','sched','record']){ try{ showView(v); await new Promise(r=>setTimeout(r,200)); if(/NaN/.test(document.body.innerText)) out[v+'_NaN']='「NaN」が出ている'; }catch(e){ out[v]=String(e).slice(0,80); } }   /* §1899 計算できない値は「NaN」と出さない */
    try{ showView('list'); out.card=!!document.querySelector('#list .pcard[data-pid="'+id+'"]'); selectedId=id; openDetailFull(); for(const t of ['概要','写真','保管資料','作成図面','人工','追加工事','エクスポート']){ try{ setTab(t); }catch(e){ out['t'+t]=String(e).slice(0,80); } } }catch(e){ out.det=String(e).slice(0,80); }
    return out; },obj.id);
  const bad=errs.length||dlg||Object.keys(r).some(k=>!['has','card'].includes(k))||!r.has||!r.card; if(bad) NG++;
  console.log((bad?'★NG ':'○ ')+nm+' '+(ph?'スマホ':'PC')+'：一覧・ダッシュボード・工程表・表・詳細が出る '+JSON.stringify(r)+(errs.length?' ERR '+errs.slice(0,3).join(' / '):'')+(dlg?' DIALOG '+dlg:''));
  await ctx.close(); }
 await b.close(); console.log(NG?'★NG '+NG+'件':'全部○'); process.exit(NG?1:0); })();
