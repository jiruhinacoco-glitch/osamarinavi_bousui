/* §1849 スマホの新規物件登録：新規防水の一覧のいちばん上に「最近使った工法」／指をすべらせてボタンをなぞる間は札を飛ばさず、離したときに1回だけ
   使い方：node _check/wz1849.js [ファイル名] （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,500))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 await p.evaluate(()=>{ const e=document.querySelector('#nnWz [data-b="name"]'); e.value='検査1849'; e.dispatchEvent(new Event('input',{bubbles:true})); });
 /* ---- 札が飛ぶのは離したとき ---- */
 await p.locator('#nnWz [data-a="nx"]').tap(); await p.waitForTimeout(700);
 await p.evaluate(()=>{ window.__fn=0; new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{ if(n.classList&&n.classList.contains('nnWzFly')) window.__fn++; }))).observe(document.body,{childList:true}); });
 const B=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzCh button[data-c="st"]')].map(b=>{ const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,v:b.getAttribute('data-v')}; }));
 const cdp=await c.newCDPSession(p); const tp=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:pt.x,y:pt.y}]});
 await tp('touchStart',B[0]); for(const i of [1,3,2,4]){ await tp('touchMove',B[i]); await p.waitForTimeout(120); }
 const mid=await p.evaluate(()=>({n:window.__fn, on:(document.querySelector('#nnWz .wzCh button.on')||{getAttribute(){}}).getAttribute('data-v'), row:[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent==='ステータス').querySelector('span').textContent.trim()}));
 await tp('touchEnd'); await p.waitForFunction(()=>window.__fn>0,null,{timeout:2000}).catch(()=>{}); await p.waitForFunction(()=>!document.querySelector('.nnWzFly'),null,{timeout:3000}).catch(()=>{});
 const aft=await p.evaluate(()=>({n:window.__fn, vis:[...document.querySelectorAll('#nnWz .wzRow > span')].every(s=>getComputedStyle(s).visibility!=='hidden')}));
 ok('①ボタンを4つなぞっている間、札は1回も飛ばない（選ばれた物と下の表はその場で変わる）', B.length>=5&&mid.n===0&&mid.on===B[4].v&&mid.row.indexOf(B[4].v)===0, {mid,want:B[4]&&B[4].v});
 ok('②指を離したときに1回だけ飛び、着いたら行の字が見えている', aft.n===1&&aft.vis, aft);
 await p.evaluate(()=>{ window.__fn=0; }); await p.locator('#nnWz .wzCh button[data-c="st"]').first().tap(); await p.waitForFunction(()=>window.__fn>0,null,{timeout:2000}).catch(()=>{});
 ok('③押して選んだとき（なぞらない）は今までどおり1回飛ぶ', await p.evaluate(()=>window.__fn)===1);
 /* ---- 最近使った工法 ---- */
 await p.evaluate(()=>nnWz.go(5)); await p.waitForTimeout(400);
 const want=await p.evaluate(()=>{ const k=document.querySelector('#f_kouji select.rfk'), have=new Set([...k.options].filter(o=>!o.hidden).map(o=>o.value)); const P=props.slice().sort((a,b)=>b.id-a.id), out=[]; for(const q of P){ for(const v of [q.kouhou].concat((q.roofs||[]).map(r=>r&&r.kouhou))){ if(v&&have.has(v)&&!out.includes(v)) out.push(v); if(out.length>=5) break; } if(out.length>=5) break; } return {out, n:have.size}; });
 await p.locator('#nnWz select[data-b="rfk"]').tap(); await p.waitForSelector('#nnSelPop.open .o'); await p.waitForTimeout(200);
 const g=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), gb=[...P.querySelectorAll('.gx .gb')], g0=P.querySelector('.g'); const rows=[]; let e=g0.nextElementSibling; while(e&&e.classList.contains('o')){ rows.push(e.textContent.trim()); e=e.nextElementSibling; }
   return {chip0:gb[0].firstChild.textContent, cnt0:+gb[0].querySelector('i').textContent, head:g0.textContent.trim(), rows, tot:+(P.querySelector('.gn').textContent.match(/\d+/)||[0])[0], on:P.querySelectorAll('.o.on').length}; });
 ok('④一覧のいちばん上に「最近使った工法」：新しい現場から順に、ちがう工法が5つ（検査の側で現場のデータから出した並びと同じ）', g.chip0==='最近使った工法'&&g.head==='最近使った工法'&&g.rows.length===want.out.length&&g.rows.join('|')===want.out.join('|')&&g.cnt0===g.rows.length, {g,want:want.out});
 ok('⑤「全◯件」は元の件数のまま（最近使った工法の分を二重に数えない）・選択中の印は1つだけ', g.tot===want.n&&g.on===1, {tot:g.tot,n:want.n,on:g.on});
 const pickT=g.rows[g.rows.length-1]; await p.locator('#nnSelPop .gb').first().tap(); await p.waitForTimeout(500);
 await p.evaluate(t=>{ const P=document.getElementById('nnSelPop'), g0=P.querySelector('.g'); let e=g0.nextElementSibling, o=null; while(e&&e.classList.contains('o')){ if(e.textContent.trim()===t) o=e; e=e.nextElementSibling; } o.click(); },pickT); await p.waitForTimeout(400);
 const v=await p.evaluate(()=>({real:document.querySelector('#f_kouji select.rfk').value, open:document.getElementById('nnSelPop').classList.contains('open'), sv:[...document.querySelectorAll('#nnWz .wzSw .wzSv')].pop().textContent.replace(/\s+/g,' ').trim()}));
 ok('⑥「最近使った工法」から選ぶと、本体の欄にその工法が入り、欄の表示も変わる', v.real===pickT&&!v.open&&v.sv.replace(/\s/g,'')===pickT.replace(/\s/g,''), {v,pickT});
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
