/* 下地処理のウィンドウは1画面で完結（スクロールさせない）（§1625）。node _check/shitaji6.js [図面のファイル名] [画面写しの置き場]
   PC（1440×900・1280×720）とスマホ（390×844・375×667）で、次の画面の中身が枠からはみ出さない（scrollHeight ≦ clientHeight）こと：
   ①種類の一覧（記録なし） ②記録の画面：押えコン撤去（厚さ・産廃）／埋め戻し（厚さ・使用量・材料の目安）／バリボード（接着剤・注意書き）／ひび割れ（線）
   ③屋根えらび ④種類の一覧（記録3件＋材料・産廃の目安つき）は PC 1440×900 とスマホ 390×844 で収まる
   ⑤詰めても押しにくくしない：ボタンの高さ 26px 以上・入力欄の文字 16px（iPhoneが勝手に拡大しない大きさ） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html', SHOT=process.argv[3]||'';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
const setup=()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
  const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}]; const E=()=>({h:300,w:250,k:'para'});
  state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}]; state.repairs=[];
  saveState(); renderPolyList(); draw(); recalc(); nnFitView(); };
const fit=()=>{ const b=document.querySelector('#nnRepairDialog .rp-body'), s=document.querySelector('#nnRepairDialog section'); if(!b) return null; const r=s.getBoundingClientRect();
  return {over:b.scrollHeight-b.clientHeight, top:Math.round(r.top), bottom:Math.round(r.bottom), vh:document.documentElement.clientHeight}; };
const good=v=>v&&v.over<=1&&v.top>=0&&v.bottom<=v.vh;
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [tag,w,h,ph] of [['PC1440',1440,900,0],['PC1280',1280,720,0],['スマホ390',390,844,1],['スマホ375',375,667,1]]){
  const ctx=await b.newContext(Object.assign({viewport:{width:w,height:h},serviceWorkers:'block'},ph?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await ctx.addInitScript(m=>{ try{localStorage.setItem('nn_view_mode',m)}catch(_){} },ph?'sp':'pc');
  const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500); await p.evaluate(setup); await p.waitForTimeout(300);
  const shot=async n=>{ if(SHOT) await p.screenshot({path:SHOT+'/'+tag+'_'+n+'.png'}); };
  await p.evaluate(()=>nnRepairOpen()); await p.waitForTimeout(300);
  let v=await p.evaluate(fit); ok(tag+' ①種類の一覧（記録なし）が1画面に収まる', good(v), v); await shot('1list');
  const btn=await p.evaluate(()=>{ const B=[...document.querySelectorAll('#nnRepairDialog button')].map(e=>e.offsetHeight); return Math.min.apply(null,B); });
  ok(tag+' ⑤ボタンの高さは26px以上（全体の決まりで短い文字のボタンは26px）', btn>=26, btn);
  await p.evaluate(()=>{ const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}];
    state.repairs=nnRepairNormalize([{id:'a',kind:'area',type:'osae',pts:R(3,3,7,6),name:'押えコンクリート 撤去',price:6500,t:80,photos:[]},{id:'b',kind:'area',type:'ume',pts:R(3,3,7,6),name:'撤去部 埋め戻し（ポリマーセメントモルタル）',price:4500,t:30,photos:[]},
      {id:'c',kind:'area',type:'bari',pts:R(14,2,20,6),name:'バリボード張り（アスファルトパネル 4mm）',price:5200,t:4,roofAll:1,photos:[]},{id:'d',kind:'line',type:'hibi',pts:[{x:6,y:16},{x:14,y:16}],name:'ひび割れ補修（Uカット・シール）',price:2500,photos:[]}]); saveState(); });
  for(const [id,nm] of [['a','押えコン撤去'],['b','埋め戻し'],['c','バリボード'],['d','ひび割れ（線）']]){
    await p.evaluate(()=>nnRepairOpen()); await p.click('#nnRepairDialog [data-id="'+id+'"]'); await p.waitForTimeout(300);
    v=await p.evaluate(fit); ok(tag+' ②記録の画面：'+nm+' が1画面に収まる', good(v), v); await shot('2edit_'+id);
    if(id==='a'){ const fs=await p.evaluate(()=>[...document.querySelectorAll('#nnRepairDialog input,#nnRepairDialog select,#nnRepairDialog textarea')].map(e=>parseFloat(getComputedStyle(e).fontSize)));
      ok(tag+' ⑤入力欄の文字は16px以上', fs.length>=5&&fs.every(x=>x>=16), fs); }
  }
  await p.evaluate(()=>nnRepairPickRoof('chosei')); await p.waitForTimeout(300);
  v=await p.evaluate(fit); ok(tag+' ③屋根えらびが1画面に収まる', good(v), v);
  if(h>=844){ await p.evaluate(()=>{ state.repairs=state.repairs.slice(0,3); saveState(); nnRepairOpen(); }); await p.waitForTimeout(300);
    v=await p.evaluate(fit); ok(tag+' ④種類の一覧（記録3件＋材料・産廃の目安）が1画面に収まる', good(v), v); await shot('4list3'); }
  ok(tag+' JSエラーなし', !errs.length, errs.slice(0,3));
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
