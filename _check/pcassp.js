/* ★2026-11-03 1500px以上は案B（§1024：枠の色・外を暗く）なので1列の1400pxで確かめる */
/* §1020 PCの現場一覧をスマホ版に寄せる：状態の札＝光沢のグラデーション／項目の見出し＝緑の地 #cfe8d5／利益予定額＝見出し｜金額の箱／ふだんのカード＝黒い枠・白い地。
   使い方: node _check/pcassp.js [kirokucho_demo.html]。直す前の版は★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'kirokucho_demo.html';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1400,height:1000},serviceWorkers:'block'});
await ctx.addInitScript(()=>{sessionStorage.setItem('nn_vm_view','list');});
const p=await ctx.newPage();await p.goto('http://localhost:8899/'+FILE);await p.waitForTimeout(3000);await p.evaluate(()=>showView('list'));await p.waitForTimeout(800);   /* 開いた直後はダッシュボード */
const r=await p.evaluate(()=>{const cs=[...document.querySelectorAll('#list .pcard')];const c=cs.find(x=>!x.classList.contains('sel'))||cs[1];const g=e=>getComputedStyle(e);
 const st=c.querySelector('.rhead .status'),lb=[...c.querySelectorAll('.prow.r1 > .ebox > i, .pcx > .ebox > i, .pcx i.f, .pcx > i')].find(e=>e.offsetParent)   /* §1022 1列のPCは表（.pcx）。見えている項目の見出し */,pf=c.querySelector('.rhead .pprofit');
 return {stGrad:/gradient/.test(g(st).backgroundImage),lbBg:lb?g(lb).backgroundColor:'none', lbImg:lb?g(lb).backgroundImage:'none', lbTx:lb?lb.textContent.trim():'',pfLabel:!!(pf&&pf.querySelector('i')&&pf.querySelector('b')),pfBorder:pf?g(pf).borderTopStyle:'',cardBorder:g(c).borderTopColor,cardBg:g(c).backgroundColor};});
const ok1=r.stGrad,ok2=r.lbBg==='rgb(207, 232, 213)'||/gradient/.test(r.lbImg||'')   /* ★11-03 PC の表の見出しは緑のグラデーション（memo1 と同じ） */,ok3=r.pfLabel&&r.pfBorder==='solid',ok4=r.cardBorder==='rgb(0, 0, 0)'&&r.cardBg==='rgb(255, 255, 255)';
console.log(ok1?'○':'★NG','状態の札が光沢のグラデーション');console.log(ok2?'○':'★NG','項目の見出しが緑の地（スマホと同じ）');console.log(ok3?'○':'★NG','利益予定額が「見出し｜金額」の箱');console.log(ok4?'○':'★NG','ふだんのカードは黒い枠・白い地',JSON.stringify(r));
await b.close();})();
