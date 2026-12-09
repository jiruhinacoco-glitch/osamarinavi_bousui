// §1734 現場記録帳の一覧：資料の欄に絵が無く、保管した数が数字で出るか（スマホ・PC1366・PC1920）
// §1735・§1736 スマホ縦（見出し「種別」「状態」）：工事名・住所の欄が240px以上（iPhone 13）か、右の「工事種別・ステータス」「詳細」の字が切れていないか
// 使い方：node _check/kdocnum1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 13','PC1366','PC1920']){
 const ctx=dn.startsWith('PC')?{viewport:{width:+dn.slice(2),height:1000}}:{...devices[dn],deviceScaleFactor:1};
 const c=await b.newContext(ctx);await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);await p.waitForTimeout(1500);
 // 見本：1件目に 見積3・写真台帳1・その他12 を保管した状態にする
 await p.evaluate(()=>{const P=props[0];P.files=(P.files||[]).concat([1,2,3].map(()=>({saved:true,docKind:'mitsumori'})),[{saved:true,docKind:'daicho'}],Array.from({length:12},()=>({saved:true,docKind:'other'})));
  const t=[...document.querySelectorAll('button,.tab,div')].find(x=>x.textContent.trim()==='現場一覧'&&x.offsetParent);if(t)t.click(); else showView('list');});   /* §1899 「現場一覧」のボタンはもう無い */
 await p.waitForTimeout(800);await p.evaluate(()=>{try{render()}catch(e){}});await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>{const card=document.querySelector('#list .pcard[data-pid="'+props[0].id+'"]');
  const box=[...card.querySelectorAll('.pdocn,.doc-matrix,.ydc')].find(x=>x.offsetParent&&x.getBoundingClientRect().width>0);if(!box)return null;
  const g=box.classList.contains('ydc')?box.parentElement:box;
  const nums=[...g.querySelectorAll('.st,td button,.ydc > s')].map(x=>x.textContent.trim());
  const imgs=[...g.querySelectorAll('img')].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0).length;
  const cut=[...g.querySelectorAll('.st,td button,.ydc > s')].filter(x=>x.scrollHeight>x.clientHeight+1).length;
  const spt=card.querySelector('.spt');let nm=null,cutT=[];
  if(spt&&spt.offsetParent){nm=Math.round(spt.querySelector('.spnm').getBoundingClientRect().width);cutT=[...spt.querySelectorAll('.spst > i,.spst > .c,.spgo')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim());}
  const lbl=spt?[...spt.querySelectorAll('.spst > i')].map(e=>e.textContent.trim()).join(','):'';
  return {nums,imgs,cut,nm,cutT,lbl};});
 if(!r){ok(false,dn+' 資料の欄が見つからない');await c.close();continue;}
 ok(r.imgs===0,dn+' 資料の欄に絵が無い（'+r.imgs+'）');
 ok(r.nums.includes('3')&&r.nums.includes('1')&&r.nums.includes('12')&&!r.nums.includes('○'),dn+' 保管数が数字で出る '+JSON.stringify(r.nums));
 ok(r.cut===0,dn+' 数字が欄の高さで切れていない');
 if(dn==='iPhone 13'){ok(r.nm>=246,dn+' 工事名・住所の欄 '+r.nm+'px（§1735前212px・§1736前240px）');
  ok(r.lbl==='種別,状態',dn+' 見出しが「種別」「状態」 '+r.lbl);ok(!r.cutT.length,dn+' 工事種別・ステータス・詳細の字が切れていない '+JSON.stringify(r.cutT));}
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
