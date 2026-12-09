/* §1907 新規登録（スマホ）：材工の札・構造（絵つき）・既存防水（絵つき）が、選んだら下の現場情報へ飛んで貼られる。直す前の版は★NG
   使い方: node _check/wzfly1907.js [ファイル] */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html', TAG=process.argv[3]||'a', S=require('os').tmpdir()+'/';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const c=await b.newContext({...devices['iPhone 13']});await c.addInitScript(()=>{localStorage.setItem('nn_view_mode','mobile');localStorage.setItem('nn_vm_def_sp','1');});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8899/'+F);await p.waitForTimeout(2000);
await p.evaluate(()=>openModal());await p.waitForSelector('#nnWz .wzWin');
const nx=async()=>{await p.click('#nnWz [data-a="nx"]');await p.waitForTimeout(500);};
const hd=()=>p.evaluate(()=>document.querySelector('#nnWz .wzH').textContent);
await p.fill('#nnWz [data-b="name"]','新築工事'); await nx();
let ng=0; const ok=(c,m,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)ng++;};
for(let g=0;g<8;g++){ const h=await hd();
  if(/ステータス/.test(h)){ await p.click('#nnWz .wzCh button[data-c="st"]'); await nx(); continue; }
  if(/工事区分/.test(h)){ await p.click('#nnWz .wzCh button[data-k]:has-text("部分補修")'); await nx(); continue; }
  if(/商流/.test(h)){ await p.click('#nnWz .wzCh button[data-c="sr0"]'); await p.waitForTimeout(600);
     const bt=await p.$$('#nnWz .wzCh button[data-c="sr1"]'); await bt[0].click(); await p.waitForTimeout(150);
     const m=await p.evaluate(()=>{const f=document.querySelector('.nnWzFly.tag');const t=document.querySelector('#nnWz .wzCard [data-fk="sr1"]');return {fly:!!f,flyTxt:f&&f.textContent,hidden:t&&getComputedStyle(t).visibility};});
     await p.screenshot({path:S+'wz_sr_mid_'+TAG+'.png'});
     await p.waitForFunction(()=>!document.querySelector('.nnWzFly'),null,{timeout:3000}).catch(()=>{}); await p.waitForTimeout(300);
     const e=await p.evaluate(()=>{const t=document.querySelector('#nnWz .wzCard [data-fk="sr1"]');return t&&{txt:t.textContent,vis:getComputedStyle(t).visibility,tag:t.classList.contains('wzTab')};});
     ok(m.fly&&/材工/.test(m.flyTxt)&&m.hidden==='hidden','商流：材工の札だけが飛ぶ（着くまで貼る所は隠す）',m);
     ok(e&&e.vis==='visible'&&e.tag&&e.txt==='材工','商流：着いたら「材工」の札が貼られている',e);
     await p.screenshot({path:S+'wz_sr_end_'+TAG+'.png'}); await nx(); continue; }
  if(/構造/.test(h)){ const bt=await p.$$('#nnWz .wzCh button[data-c="rfz"]'); await bt[0].click(); await p.waitForTimeout(150);
     const m=await p.evaluate(()=>{const f=document.querySelector('.nnWzFly.tag');return {fly:!!f,img:!!(f&&f.querySelector('img')),txt:f&&f.textContent};});
     await p.screenshot({path:S+'wz_kz_mid_'+TAG+'.png'});
     await p.waitForFunction(()=>!document.querySelector('.nnWzFly'),null,{timeout:3000}).catch(()=>{}); await p.waitForTimeout(300);
     const e=await p.evaluate(()=>{const t=document.querySelector('#nnWz .wzCard [data-fk="rfz"]');const im=t&&t.querySelector('img');return t&&{txt:t.textContent,img:!!im&&im.naturalWidth>0,vis:getComputedStyle(t).visibility};});
     ok(m.fly&&m.img&&/RC/.test(m.txt),'構造：RCの札が絵ごと飛ぶ',m); ok(e&&e.img&&e.vis==='visible'&&e.txt==='RC','構造：着いたら絵つきの「RC」が貼られている',e);
     await p.screenshot({path:S+'wz_kz_end_'+TAG+'.png'}); await nx(); continue; }
  if(/防水/.test(h)){ const has=await p.$('#nnWz select[data-b="rfe"]'); if(!has){ok(false,'既存防水の欄がある');break;}
     await p.selectOption('#nnWz select[data-b="rfe"]',{index:1}); await p.waitForTimeout(150);
     const m=await p.evaluate(()=>{const f=document.querySelector('.nnWzFly.tag');return {fly:!!f,img:!!(f&&f.querySelector('img')),txt:f&&f.textContent};});
     await p.screenshot({path:S+'wz_rf_mid_'+TAG+'.png'});
     await p.waitForFunction(()=>!document.querySelector('.nnWzFly'),null,{timeout:3000}).catch(()=>{}); await p.waitForTimeout(300);
     const e=await p.evaluate(()=>{const t=document.querySelector('#nnWz .wzCard [data-fk="rfe"]');const im=t&&t.querySelector('img');return t&&{txt:t.textContent,img:!!im&&im.naturalWidth>0,vis:getComputedStyle(t).visibility};});
     ok(m.fly&&m.img&&/既存/.test(m.txt),'既存防水：選んだら絵ごと飛ぶ',m); ok(e&&e.img&&e.vis==='visible'&&/既存 露出アスファルト防水/.test(e.txt),'既存防水：着いたら絵つきで貼られている',e);
     await p.screenshot({path:S+'wz_rf_end_'+TAG+'.png'}); break; }
  await nx(); }
ok(errs.length===0,'JSエラーなし',errs.slice(0,2));
console.log(ng?'★NG '+ng+'件':'全部○');await b.close();})();
