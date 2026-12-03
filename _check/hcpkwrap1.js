/* 発注の入口：「新規発注」「継続発注」の説明文が言葉の途中（「仕／様」「メ／ール」「可能で／す」）で折れないか（§1706）
   折れる所が「、」「。」「）」「で」「を」「は」「た」「し」「す」「（」の前後だけ（＝<wbr> と句読点）／下のメニューに重ならない
   使い方: node _check/hcpkwrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'hacchu.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone SE landscape','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>{ const nav=[...document.querySelectorAll('body *')].filter(e=>getComputedStyle(e).position==='fixed'&&e.getBoundingClientRect().top>document.documentElement.clientHeight*0.6&&e.offsetHeight>30).map(e=>e.getBoundingClientRect().top);
  const navTop=nav.length?Math.min(...nav):1e9;
  return [...document.querySelectorAll('#nnPick .nnPk small')].filter(e=>e.offsetWidth).map(e=>{const out=[];let cur=null,txt='';
  const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(!q||!q.width)continue;const t=Math.round(q.top);if(cur!==null&&Math.abs(t-cur)>3){out.push(txt);txt='';}if(cur===null||Math.abs(t-cur)>3)cur=t;txt+=n.data[i];}}if(txt)out.push(txt);
  return {ls:out, over:e.getBoundingClientRect().bottom>navTop};});});
 r.forEach(x=>{ const bad=x.ls.slice(0,-1).filter((a,i)=>!/[、。）]$|または$|で$|を$|し$|ます$|も$/.test(a) && !/^（/.test(x.ls[i+1]));
  ok(bad.length===0, dev+' 切れ目 '+x.ls.join('／'));
  ok(!x.over, dev+' 下のメニューに重ならない'); });
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
