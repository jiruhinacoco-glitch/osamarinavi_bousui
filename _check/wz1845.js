/* §1845 スマホの新規物件登録：上の「入力するところ」と下の「現場情報（これまでに入れた内容）」が、色から別物と分かる
   使い方：node _check/wz1845.js [ファイル名] （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
const rgb=s=>(String(s).match(/\d+(\.\d+)?/g)||[]).slice(0,3).map(Number);
const sat=c=>Math.max(...c)-Math.min(...c);   /* 色みの強さ（灰色ほど0に近い） */
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 await p.evaluate(()=>{ const e=document.querySelector('#nnWz [data-b="name"]'); e.value='検査1845'; e.dispatchEvent(new Event('input',{bubbles:true})); });
 await p.locator('#nnWz [data-a="nx"]').tap(); await p.waitForTimeout(900);
 const m=await p.evaluate(()=>{ const W=document.querySelector('#nnWz .wzWin'), C=document.querySelector('#nnWz .wzCard'), h=C.querySelector('h4'), r=C.querySelector('.wzRow'), i=r.querySelector('i'), wh=W.querySelector('.wzHd'), ws=getComputedStyle(W), ft=document.querySelector('#nnWz .wzFt .nx').getBoundingClientRect();
   return {wb:ws.borderTopColor, wbw:parseFloat(ws.borderTopWidth), hbg:getComputedStyle(h).backgroundImage+getComputedStyle(h).backgroundColor, whbg:getComputedStyle(wh).backgroundImage+getComputedStyle(wh.parentNode).backgroundColor, rbg:getComputedStyle(r).backgroundColor, ibg:getComputedStyle(i).backgroundColor, cbd:getComputedStyle(C).borderTopColor, ht:h.textContent, hfit:h.scrollWidth<=h.clientWidth+1, gap:Math.round(C.getBoundingClientRect().top-W.getBoundingClientRect().bottom), nx:ft.bottom<=document.documentElement.clientHeight&&ft.height>0}; });
 const wb=rgb(m.wb), hb=rgb(m.hbg), rb=rgb(m.rbg), ib=rgb(m.ibg), cb=rgb(m.cbd);
 ok('①入力するところは黄色の太い枠（2px以上）', m.wbw>=2&&wb[0]>=230&&wb[1]>=180&&wb[2]<=80, {wb:m.wb,w:m.wbw});
 ok('②現場情報の表は灰色（見出し・行・項目名の色みが弱い＝緑や白ではない）・枠は白ではない', sat(hb)<=40&&sat(rb)<=12&&rb[0]<250&&sat(ib)<=20&&!(cb[0]>=250&&cb[1]>=250&&cb[2]>=250), {h:hb,r:rb,i:ib,cb});
 ok('③現場情報の見出しに「これまでに入れた内容（見るだけ）」と添え書き・見出しからはみ出さない', /現場情報/.test(m.ht)&&/これまでに入れた内容（見るだけ）/.test(m.ht)&&m.hfit, m.ht);
 ok('④入力するところと現場情報の間は16px以上・「次へ」は画面内', m.gap>=16&&m.nx, {gap:m.gap,nx:m.nx});
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
