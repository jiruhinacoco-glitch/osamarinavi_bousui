/* §1842 パソコンの登録フォーム：既存防水の扱いの呼び名（かぶせ(非撤去)／かぶせ(部分撤去)／全面撤去）。保存する値は今までどおり
   使い方：node _check/tk1842.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+JSON.stringify(x)); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&typeof props!=='undefined'&&props.length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#f_kouji .rf .tkseg button');
 const r=await p.evaluate(()=>{ const B=[...document.querySelectorAll('#f_kouji .rf .tkseg button')]; B[1].click(); const g=B[0].parentElement.getBoundingClientRect();
   return {t:B.map(x=>x.textContent).join('/'), v:B.map(x=>x.dataset.t).join('/'), fit:B.every(x=>x.scrollWidth<=x.clientWidth+1), in:B.every(x=>{ const q=x.getBoundingClientRect(); return q.width>20&&q.left>=g.left-0.5&&q.right<=g.right+0.5; }), on:B.filter(x=>x.classList.contains('on')).map(x=>x.dataset.t).join()}; });
 ok('①ボタンの字は「かぶせ(非撤去)／かぶせ(部分撤去)／全面撤去」', r.t==='かぶせ(非撤去)/かぶせ(部分撤去)/全面撤去', r.t);
 ok('②字がボタンで切れない・3つとも欄の中に収まる', r.fit&&r.in, r);
 ok('③保存する値は今までどおり（かぶせ／部分撤去／全面撤去）・押した物が選ばれる', r.v==='かぶせ/部分撤去/全面撤去'&&r.on==='部分撤去', r);
 await p.evaluate(()=>{ const n=document.querySelector('#f_name'); n.value='検査1842'; n.dispatchEvent(new Event('input',{bubbles:true})); saveProperty(); }); await p.waitForTimeout(600);
 const sv=await p.evaluate(()=>{ const q=props.find(x=>x.name==='検査1842'); return q?{tk:(q.areas||[]).map(a=>a.tk).join(), tekkyo:q.tekkyo}:null; });
 ok('④登録した現場の中身も「部分撤去」のまま', !!sv&&sv.tk==='部分撤去'&&sv.tekkyo==='部分撤去', sv);
 console.log(ng?('★NG '+ng+' 件'):'全部 ○'); await b.close(); process.exit(ng?1:0); })();
