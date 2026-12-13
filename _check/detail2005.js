/* §2005 現場記録帳（スマホ）：物件の詳しい画面は、いちばん上で下へ引いても弾まない（絵のボタンの上に白い空きが出ない）
   ①詳しい画面が開く ②動く箱は #detail だけ（＝弾みを止める相手が合っている） ③#detail の弾み（overscroll-behavior）は縦横とも none
   ④写真のタブでも同じ ⑤いちばん上で、絵のボタン（概要…）は緑の帯のすぐ下にある（すき間 12px 以下） ⑥エラーなし
   ※弾みそのものは iPhone の実機でしか起きないので、指定が効いているかを見る。直す前の版では③④が★NG
   使い方: node _check/detail2005.js [ページ] */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'kirokucho_demo.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({...devices['iPhone 13']}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>typeof window.nnKMenuGo==='function'); await p.waitForTimeout(800);
 await p.evaluate(()=>nnKMenuGo('list')); await p.waitForSelector('#list .pcard'); await p.waitForTimeout(500);
 await p.getByText('詳細',{exact:true}).first().tap(); await p.waitForFunction(()=>{ const d=document.getElementById('detail'); return d&&d.getBoundingClientRect().height>200&&/概要/.test(d.textContent); });
 const m=()=>p.evaluate(()=>{ const d=document.getElementById('detail'), s=getComputedStyle(d);
   const sc=[...document.querySelectorAll('*')].filter(e=>{ const q=getComputedStyle(e); return /(auto|scroll)/.test(q.overflowY)&&e.scrollHeight>e.clientHeight+2&&e.getBoundingClientRect().height>200; }).map(e=>e.id||e.className);
   const tab=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='概要'), hd=document.querySelector('header');
   return {y:s.overscrollBehaviorY,x:s.overscrollBehaviorX,sc,gap:tab&&hd?Math.round(tab.getBoundingClientRect().top-hd.getBoundingClientRect().bottom):null,st:d.scrollTop}; });
 const a=await m(); ok(true,'①詳しい画面が開く');
 ok(a.sc.length===1&&a.sc[0]==='detail','②動く箱は #detail だけ',a.sc);
 ok(a.y==='none'&&a.x==='none','③#detail は端で弾まない（概要のタブ）',[a.y,a.x]);
 await p.evaluate(()=>setTab('写真')); await p.waitForTimeout(500); const q=await m();
 ok(q.y==='none'&&q.x==='none'&&q.sc.indexOf('detail')>=0,'④写真のタブでも同じ',[q.y,q.x,q.sc]);
 ok(q.st===0&&q.gap!==null&&q.gap<=12&&q.gap>=-2,'⑤いちばん上で、絵のボタンは緑の帯のすぐ下',{すき間:q.gap,st:q.st});
 ok(errs.length===0,'⑥ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
