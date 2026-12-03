// §1721 発注：現場を探す欄の文字の左に、絵の無いむだな空き（26〜28px）が無いか
// 使い方: node _check/hcgqpad1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'hacchu.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 13','Desktop Chrome']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 await p.evaluate(()=>{const bt=[...document.querySelectorAll('button')].find(b=>/新規発注/.test(b.textContent)&&b.getBoundingClientRect().width>0);bt&&bt.click();});await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const i=document.querySelector('.gq');const cs=getComputedStyle(i);const ir=i.getBoundingClientRect();
  // 欄の左の空きに重なる絵（別の要素や背景）があるか
  const icon=cs.backgroundImage!=='none'||[...document.querySelectorAll('.gselbar *, .gselbar')].some(e=>{if(e===i)return false;for(const ps of ['::before','::after']){const c=getComputedStyle(e,ps);if(c.content&&c.content!=='none'&&c.content!=='normal')return true;}const r=e.getBoundingClientRect();return e!==i.parentElement&&r.width>0&&r.left>=ir.left-1&&r.right<=ir.left+30&&r.top>=ir.top-1&&r.bottom<=ir.bottom+1;});
  return {pl:parseFloat(cs.paddingLeft),icon};});
 const ok=r.icon||r.pl<=12;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'文字の左の空き'+r.pl+'px',r.icon?'（絵あり）':'（絵なし）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
