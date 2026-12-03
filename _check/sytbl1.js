/* 仕様登録（スマホ表示）：仕様の詳細「工程の表」で、材料・工法の名前が右へめくらずに読めるか（§1701）
   ①「工程」と「材料・工法」の列が、めくる前の画面に収まる ②材料・工法の文字が切れない ③表の幅 700px 以下
   使い方: node _check/sytbl1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'shiyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const pk=await p.$('button.nnPk.c-blue'); if(pk){await pk.click(); await p.waitForTimeout(1000);}
 await p.click('.mrow >> nth=6'); await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{const t=document.querySelector('#detail .step-tbl'), w=t.parentElement, wr=w.getBoundingClientRect();
  const c2=[...t.querySelectorAll('tr')].slice(1).map(tr=>tr.children[1]).filter(Boolean);
  return {tw:t.offsetWidth, over:Math.max(...c2.map(td=>Math.round(td.getBoundingClientRect().right-wr.right))), cut:c2.filter(td=>[...td.querySelectorAll('.sg')].some(s=>s.scrollWidth>s.clientWidth+1||s.getBoundingClientRect().right>td.getBoundingClientRect().right+1)).length};});
 ok(r.over<=0, dev+' ①材料・工法の列の右端（めくる前の画面からのはみ出し '+r.over+'px）');
 ok(r.cut===0, dev+' ②材料・工法の文字の切れ '+r.cut+'行');
 ok(r.tw<=700, dev+' ③表の幅 '+r.tw+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
