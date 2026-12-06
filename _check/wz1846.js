/* §1846 スマホの新規物件登録：入れた・選んだ内容が、その場で下の「現場情報」の表に出る（「次へ」を待たない）・出た文字は青
   使い方：node _check/wz1846.js [ファイル名] （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 const row=k=>p.evaluate(k=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent===k); return r?r.querySelector('span').textContent.trim():'?'; },k);
 const all=()=>p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzCard .wzRow')].map(r=>r.querySelector('span').textContent.trim()).join('|'));
 const T=async s=>{ await p.locator(s).first().tap(); await p.waitForTimeout(250); };
 const nx=async()=>{ await T('#nnWz [data-a="nx"]'); await p.waitForTimeout(500); };
 const e0=await all();
 ok('①始めは下の表がどの行も空', /^\|*$/.test(e0), e0);
 await p.locator('#nnWz [data-add]',{hasText:'新築工事'}).tap(); await p.waitForTimeout(200); const a1=await row('工事名');
 ok('②工事名の候補ボタン「新築工事」を押すと、その場で下の表の工事名に出る（「次へ」を押す前）', a1==='新築工事', a1);
 await p.locator('#nnWz [data-b="name"]').evaluate(e=>{ e.focus(); e.setSelectionRange(e.value.length,e.value.length); }); await p.keyboard.type('A棟'); const a2=await row('工事名'); const foc=await p.evaluate(()=>document.activeElement&&document.activeElement.getAttribute('data-b'));
 ok('③工事名を打つと1文字ごとに下の表へ出る・打っている欄から焦点が外れない', a2==='新築工事A棟'&&foc==='name', {a2,foc});
 await p.locator('#nnWz [data-b="addr"]').fill('札幌市西区1条'); const a3=await row('住所');
 const col=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent==='工事名'); return getComputedStyle(r.querySelector('span')).color.match(/\d+/g).map(Number); });
 ok('④住所も打つとその場で出る・下の表に出た文字は青', a3==='札幌市西区1条'&&col[2]>=150&&col[2]-col[0]>=100, {a3,col});
 await nx(); const s0=await row('ステータス'); await T('#nnWz [data-c="st"][data-v="見積済"]'); await p.waitForTimeout(800); const s1=await row('ステータス');
 await T('#nnWz [data-c="st"][data-v="契約済"]'); await p.waitForTimeout(800); const s2=await row('ステータス');
 ok('⑤ステータス：選ぶ前は空（勝手に入れない）→ 選ぶとその場で出る → 選び直すとその場で変わる', s0===''&&s1==='見積済'&&/^契約済/.test(s2), {s0,s1,s2});
 const vis=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzRow > span')].every(s=>getComputedStyle(s).visibility!=='hidden')&&!document.querySelector('.nnWzFly'));
 ok('⑥飛ぶ札が着いたあと、行の中身は見えていて、飛ぶ札は残っていない', vis);
 await T('#nnWz [data-a="dt0"]'); const s3=await row('ステータス'); ok('⑦契約日「今日」を押すと、その場でステータスの行に日付が付く', /\d{4}\/\d{2}\/\d{2}/.test(s3), s3);
 await nx(); const k0=await row('工事区分'); await T('#nnWz [data-k="1"]'); await p.waitForTimeout(700); const k1=await row('工事区分');
 ok('⑧工事区分：選ぶとその場で出る', k0===''&&k1.length>=2, {k0,k1});
 await nx(); const r0=await row('商流'); await T('#nnWz [data-c="sr0"][data-v]:nth-child(1)'); await p.waitForTimeout(700); const r1=await row('商流'); await T('#nnWz [data-c="sr1"]'); await p.waitForTimeout(700); const r2=await row('商流');
 ok('⑨商流：自社のポジションだけ選んだ時点でその分が出る → 請け方も選ぶと両方出る', r0===''&&r1.length>=2&&r2.length>r1.length&&r2.indexOf(r1)===0, {r0,r1,r2});
 await nx(); const z0=await row('建物'); await T('#nnWz [data-c="rfz"]'); await p.waitForTimeout(700); const z1=await row('建物');
 ok('⑩建物：選ぶとその場で出る', z0===''&&z1.length>=1, {z0,z1});
 await nx(); await p.locator('#nnWz input[data-ar]').first().evaluate(e=>{ e.value='200'; e.dispatchEvent(new Event('input',{bubbles:true})); }); await p.waitForTimeout(200); const y1=await row('屋根1');
 ok('⑪屋根：面積を入れるとその場で屋根1の行に出る', /200/.test(y1), y1);
 await nx(); await p.locator('#nnWz [data-b="amt"]').evaluate(e=>{ e.value='5000'; e.dispatchEvent(new Event('input',{bubbles:true})); }); await p.waitForTimeout(200); const m1=await row('請負額');
 ok('⑫請負額：入れるとその場で出る', /5,000/.test(m1), m1);
 /* 屋根1の行：四角で囲った頭文字＋数字。部位を増やしても見切れない（塊の間で折り返す） */
 await T('#nnWz [data-a="pv"]'); await p.waitForTimeout(400);
 await p.evaluate(()=>{ const I=[...document.querySelectorAll('#nnWz input[data-ar]')]; [['200'],['20'],['20']].forEach((v,i)=>{ if(I[i]){ I[i].value=v[0]; I[i].dispatchEvent(new Event('input',{bubbles:true})); } }); });
 for(const nm of ['タテドレン','脱気筒']){ await p.evaluate(nm=>{ const s=document.querySelector('#nnWz select[data-ad]'); const o=[...s.options].find(o=>o.textContent.indexOf(nm)>=0||o.value===nm); if(o){ s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); } },nm); await p.waitForTimeout(300); }
 await p.evaluate(()=>{ [...document.querySelectorAll('#nnWz input[data-ar]')].slice(3).forEach(e=>{ e.value='4'; e.dispatchEvent(new Event('input',{bubbles:true})); }); }); await p.waitForTimeout(300);
 const pq=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnWz .wzCard .wzRow')].find(r=>r.querySelector('i').textContent==='屋根1'), sp=r.querySelector(':scope > span'), Q=[...sp.querySelectorAll('.wzPq:not(.x)')], cr=r.closest('.wzCard').getBoundingClientRect(), rr=r.getBoundingClientRect();
   const i0=Q[0]&&Q[0].querySelector('i'), cs=i0?getComputedStyle(i0):null;
   return {t:Q.map(q=>q.textContent), n:Q.length, box:!!cs&&parseFloat(cs.borderTopWidth)>=1&&cs.borderTopStyle==='solid'&&cs.backgroundImage!=='none', in:[...sp.querySelectorAll('.wzPq')].every(q=>{ const b=q.getBoundingClientRect(); return b.left>=rr.left-0.5&&b.right<=rr.right+0.5&&b.top>=rr.top-0.5&&b.bottom<=rr.bottom+0.5; }), clip:sp.scrollWidth>sp.clientWidth+1||/…/.test(sp.textContent), rowIn:rr.bottom<=cr.bottom+0.5, nx:document.querySelector('#nnWz .wzFt .nx').getBoundingClientRect().bottom<=document.documentElement.clientHeight}; });
 ok('⑭屋根1の行：四角で囲った「平」＋数字㎡（平200㎡・立20㎡・周20m…）', pq.n>=3&&pq.t[0]==='平200㎡'&&pq.t[1]==='立20㎡'&&/^周20m$/.test(pq.t[2])&&pq.box, pq);
 ok('⑮部位を5つ入れても見切れない（「…」にならない・どの塊も行の中・「次へ」は画面内）', pq.n>=5&&pq.in&&!pq.clip&&pq.rowIn&&pq.nx, pq);
 await nx(); await T('#nnWz [data-a="pv"]'); await p.waitForTimeout(400); const b1=await row('屋根1'), b2=await row('建物');
 ok('⑬進んで戻っても、入れた行は消えない（いまの画面の行も出たまま）', /200/.test(b1)&&b2===z1, {b1,b2});
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
