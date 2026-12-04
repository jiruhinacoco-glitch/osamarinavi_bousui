// §1742 現場記録帳の詳細（スマホ）：下の欄は最初は見出しだけ／見出しを押すと開く・もう一度で閉じる／
// 描き直しても開いたまま／見出しの中の「書く」を押しても開閉しない／全体が1300px以下／PCはたたまない
// 使い方：node _check/dacc1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max','Galaxy S8','PC']){
 const c=await b.newContext(dn==='PC'?{viewport:{width:1366,height:900}}:{...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);
 await p.evaluate(()=>goProperty(props[0].id));await p.waitForFunction(()=>[...document.querySelectorAll('#detail .tabbody .panel > h4')].length>=8);await p.waitForTimeout(600);
 // 見た目で判定：見出し以外が見えているか（自分で高さを測る）
 const st=()=>p.evaluate(()=>{const ps=[...document.querySelectorAll('#detail .tabbody .panel')].filter(x=>x.offsetParent&&x.querySelector(':scope > h4'));
  return {sh:document.getElementById('detail').scrollHeight,open:ps.map(x=>{const h=x.querySelector(':scope > h4');return [...x.children].some(k=>k!==h&&k.getBoundingClientRect().height>0);}),names:ps.map(x=>x.querySelector(':scope > h4').textContent.replace(/[▼▲]\s*(開く|閉じる)/,'').trim().slice(0,6))};});
 let s=await st();
 if(dn==='PC'){ok(s.open.every(x=>x),dn+' PCはたたまない（全部見えている）');await c.close();continue;}
 ok(s.open.every(x=>!x),dn+' 最初は全部 見出しだけ '+JSON.stringify(s.open.map(x=>x?1:0)));
 ok(s.sh<=1300,dn+' 詳細の全体の長さ '+s.sh+'px（§1739前 2555px）');
 const ci=s.names.findIndex(n=>/コスト/.test(n));
 await p.evaluate(i=>{const h=[...document.querySelectorAll('#detail .tabbody .panel')].filter(x=>x.offsetParent&&x.querySelector(':scope > h4'))[i].querySelector(':scope > h4');h.click();},ci);await p.waitForTimeout(400);
 s=await st();ok(s.open[ci]&&s.open.filter(x=>x).length===1,dn+' コスト構成の見出しを押すとそこだけ開く');
 await p.evaluate(()=>{renderDetail();});await p.waitForTimeout(600);s=await st();ok(s.open[ci],dn+' 描き直しても開いたまま');
 // 工事のまとめの「書く」：開閉しない（書く画面が開いたら閉じる）
 const before=s.open[0];
 await p.evaluate(()=>{const b=document.querySelector('#detail .tabbody .panel.nnmt > h4 button');if(b)b.click();});await p.waitForTimeout(500);
 await p.keyboard.press('Escape');await p.evaluate(()=>{document.querySelectorAll('.nn-modal-close,.mclose,[data-close]').forEach(x=>{if(x.offsetParent)x.click();});});await p.waitForTimeout(400);
 s=await st();ok(s.open[0]===before,dn+' 「書く」を押しても工事のまとめは開閉しない');
 await p.evaluate(i=>{const h=[...document.querySelectorAll('#detail .tabbody .panel')].filter(x=>x.offsetParent&&x.querySelector(':scope > h4'))[i].querySelector(':scope > h4');h.click();},ci);await p.waitForTimeout(400);
 s=await st();ok(!s.open[ci],dn+' もう一度押すと閉じる');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
