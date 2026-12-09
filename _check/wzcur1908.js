/* §1908 新規登録（スマホ）：下の現場情報の左の見出し。いま入れている画面の行＝黄色（▶）／これから入れる行＝順番の番号。直す前の版は★NG
   使い方: node _check/wzcur1908.js [ファイル] */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html', SHOT=process.argv[3]||'';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const c=await b.newContext({...devices['iPhone 13']});await c.addInitScript(()=>{localStorage.setItem('nn_view_mode','mobile');localStorage.setItem('nn_vm_def_sp','1');});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8899/'+F);await p.waitForTimeout(2000);
await p.evaluate(()=>openModal());await p.waitForSelector('#nnWz .wzWin');
let ng=0; const ok=(c,m,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)ng++;};
const meas=()=>p.evaluate(()=>{const hd=document.querySelector('#nnWz .wzWin .wzTag').textContent;return {hd,rows:[...document.querySelectorAll('#nnWz .wzWin ~ .wzCard .wzRow')].map(r=>{const i=r.querySelector('i');const cs=getComputedStyle(i);const bf=getComputedStyle(i,'::before');
  const yel=/255, 2(1|3|4)\d, (3|1|2|0)\d?\d?/.test(cs.backgroundImage+cs.backgroundColor)||/rgb\(255, 2[0-4]\d, [0-9]{1,2}\)/.test(cs.backgroundImage);
  return {t:i.textContent,yel,mark:bf.content.replace(/"/g,''),hasN:bf.content!=='none'&&/\d/.test(bf.content)};})};});
// 1画面目（現場情報）
let m=await meas();
const r1=m.rows.filter(r=>r.t==='工事名'||r.t==='住所'), rest=m.rows.filter(r=>!(r.t==='工事名'||r.t==='住所'));
ok(r1.length===2&&r1.every(r=>r.yel),'①1画面目：工事名・住所の見出しが黄色',r1);
ok(rest.length>0&&rest.every(r=>!r.yel&&r.hasN),'①1画面目：これから入れる行は黄色にせず、順番の番号が付く',rest.map(r=>r.t+':'+r.mark));
if(SHOT) await p.screenshot({path:SHOT+'_1.png'});
{ const c1=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzWin ~ .wzCard .wzRow > i')].filter(i=>i.scrollWidth>i.clientWidth+0.5).map(i=>i.textContent)); ok(c1.length===0,'①1画面目：番号の付いた見出しも欄からはみ出さない',c1); }
// 2画面目（ステータス）へ
await p.fill('#nnWz [data-b="name"]','新築工事'); await p.click('#nnWz [data-a="nx"]'); await p.waitForTimeout(600);
m=await meas(); const st=m.rows.find(r=>r.t==='ステータス'), nm=m.rows.find(r=>r.t==='工事名'), kb=m.rows.find(r=>r.t==='工事区分');
ok(st&&st.yel,'②次の画面：ステータスの見出しが黄色に移る',st);
ok(nm&&!nm.yel&&!nm.hasN,'②入れ終わった工事名は黄色でも番号でもない',nm);
ok(kb&&kb.hasN&&kb.mark==='3','②工事区分には順番の番号「3」',kb);
if(SHOT) await p.screenshot({path:SHOT+'_2.png'});
const cut=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wzWin ~ .wzCard .wzRow > i')].filter(i=>i.scrollWidth>i.clientWidth+0.5).map(i=>i.textContent));
ok(cut.length===0,'見出しの字が欄からはみ出さない（番号・黄色の行も）',cut);
ok(errs.length===0,'JSエラーなし',errs.slice(0,2));
console.log(ng?'★NG '+ng+'件':'全部○');await b.close();})();
