/* §1841 スマホの新規物件登録：日付の入れ方・なぞって選ぶ・バーの高さ・防水の絵・呼び名・白いフチ・部位の絵・確認の画面の行・写真と資料
   使い方：node _check/wz1841.js [ファイル名]   （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 const n0=await p.evaluate(()=>props.length);
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 const T=async s=>{ await p.locator(s).first().tap(); await p.waitForTimeout(250); };
 const setIn=(s,v)=>p.evaluate(([s,v])=>{ const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); },[s,v]);
 await setIn('#nnWz [data-b="name"]','検査1841'); const hasT=await p.evaluate(()=>!!document.querySelector('#nnWz [data-b="gtan"]')); if(hasT) await setIn('#nnWz [data-b="gtan"]','山田');
 ok('①現場情報に「現場担当者」の欄があり、入れると本体の欄に入る', hasT&&await p.evaluate(()=>document.querySelector('#f_gtan').value==='山田'));
 await T('#nnWz [data-a="nx"]');
 /* 日付 */
 const d0=await p.evaluate(()=>({date:!!document.querySelector('#nnWz input[type=date]'), sel:document.querySelectorAll('#nnWz .wzDt select[data-d]').length}));
 ok('②日付はカレンダー（type=date）ではなく、年・月・日の3つの選ぶ欄', !d0.date&&d0.sel===3, d0);
 await T('#nnWz [data-c="st"]');
 if(d0.sel===3){ await T('#nnWz select[data-d="d"]'); await p.waitForSelector('#nnSelPop.open .o'); await p.locator('#nnSelPop .o',{hasText:/^15日$/}).tap(); await p.waitForTimeout(300); }
 const now=new Date(), want=now.getFullYear()+'-'+('0'+(now.getMonth()+1)).slice(-2)+'-15';
 const kb1=await p.evaluate(()=>document.querySelector('#f_kb').value);
 ok('③「日」だけ選ぶと、年・月は今月で入る（本体の契約日の欄に入る）', kb1===want, {kb1,want});
 if(d0.sel===3){ await T('#nnWz [data-a="dtx"]'); } const kb2=await p.evaluate(()=>document.querySelector('#f_kb').value);
 if(d0.sel===3){ await T('#nnWz [data-a="dt0"]'); } const kb3=await p.evaluate(()=>document.querySelector('#f_kb').value), td=now.getFullYear()+'-'+('0'+(now.getMonth()+1)).slice(-2)+'-'+('0'+now.getDate()).slice(-2);
 ok('④「✕」で日付が消え、「今日」で今日の日付が入る', d0.sel===3&&kb2===''&&kb3===td, {kb2,kb3,td});
 /* バー */
 const bar=await p.evaluate(()=>{ const n=document.querySelector('#nnWz .wzPg .bar s.n'), d=document.querySelector('#nnWz .wzPg .bar s:not(.n)'); return {nh:parseFloat(getComputedStyle(n).height), dh:parseFloat(getComputedStyle(d).height)}; });
 ok('⑤進み具合のバー：選択中でない物もつぶれていない（高さ10px以上・選択中の6割以上）', bar.dh>=10&&bar.dh>=bar.nh*0.6&&bar.nh>bar.dh, bar);
 /* なぞって選ぶ：引合い（左上）を押す → 右下の完成済まで指をすべらせる */
 const sl=await p.evaluate(async()=>{ const B=()=>[...document.querySelectorAll('#nnWz .wzCh button[data-c="st"]')], c=e=>{ const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; };
   const s0=B()[0], a=c(s0), m=c(B()[3]), z=c(B()[5]); const ev=(ty,pt,end)=>{ const t=new Touch({identifier:9,target:s0,clientX:pt.x,clientY:pt.y}); return s0.dispatchEvent(new TouchEvent(ty,{touches:end?[]:[t],targetTouches:end?[]:[t],changedTouches:[t],bubbles:true,cancelable:true})); };
   ev('touchstart',a); ev('touchmove',m); const mid=document.querySelector('#f_st').value, midOn=(document.querySelector('#nnWz .wzCh button.on')||{}).getAttribute&&document.querySelector('#nnWz .wzCh button.on').getAttribute('data-v'); ev('touchmove',z); const end=document.querySelector('#f_st').value; ev('touchend',z,true);
   await new Promise(r=>setTimeout(r,200)); return {mid,midOn,end,on:[...document.querySelectorAll('#nnWz .wzCh button.on')].map(x=>x.getAttribute('data-v')).join(','), w3:B()[3].getAttribute('data-v'), w5:B()[5].getAttribute('data-v'), cur:nnWz.cur()}; });
 ok('⑥ボタンの上で指をすべらせると、指の下のボタンが選ばれる（ななめ下→さらに下。離しても次へは進まない）', sl.mid===sl.w3&&sl.midOn===sl.w3&&sl.end===sl.w5&&sl.on===sl.w5&&sl.cur===1, sl);
 await T('#nnWz [data-c="st"][data-v="引合い"]');
 await T('#nnWz [data-a="nx"]'); await T('#nnWz .wzCh button >> nth=1'); await T('#nnWz [data-a="nx"]');
 await T('#nnWz [data-c="sr0"]'); await T('#nnWz [data-c="sr1"]'); await T('#nnWz [data-a="nx"]'); await T('#nnWz [data-c="rfz"]'); await T('#nnWz [data-a="nx"]');
 /* 屋根 */
 await T('#nnWz select[data-b="rfe"]'); await p.waitForSelector('#nnSelPop.open .o'); await p.locator('#nnSelPop .o').nth(1).tap(); await p.waitForTimeout(350);
 const rf=await p.evaluate(()=>{ const im=s=>{ const f=document.querySelector(s), i=f&&f.closest('.wzF').querySelector('img.wzSi'); if(!i) return null; const r=i.getBoundingClientRect(), w=f.closest('.wzF').getBoundingClientRect(); return {src:i.getAttribute('src'), ok:i.naturalWidth>0, in:r.left>=w.left&&r.right<=w.right-12&&r.top>=w.top&&r.bottom<=w.bottom}; };
   const real=document.querySelector('#f_kouji select.rfe'), ri=real.options[real.selectedIndex].getAttribute('data-img');
   return {e:im('#nnWz select[data-b="rfe"]'), k:im('#nnWz select[data-b="rfk"]'), ri, tk:[...document.querySelectorAll('#nnWz [data-tk]')].map(x=>x.textContent).join('/'), tkFit:[...document.querySelectorAll('#nnWz [data-tk]')].every(x=>x.scrollWidth<=x.clientWidth+1),
     ring:[...document.querySelectorAll('#nnWz .wzF, #nnWz .wzAddW')].map(x=>getComputedStyle(x).boxShadow).filter(v=>/255, 255, 255/.test(v)).length,
     svg:[...document.querySelectorAll('#nnWz .wz3 .wzP label')].map(l=>{ const s=l.querySelector('svg'); return s&&s.getBoundingClientRect().width>8?1:0; }).join(''),
     real:[...document.querySelectorAll('#f_kouji .rf .arrows .arr b svg')].slice(0,3).map(x=>x.innerHTML).join('|')===[...document.querySelectorAll('#nnWz .wz3 .wzP label svg')].slice(0,3).map(x=>x.innerHTML).join('|'),
     addImg:[...document.querySelectorAll('#nnWz select.wzAdd option')].filter(o=>o.value).every(o=>/^data:image\/svg/.test(o.getAttribute('data-img')||'')), mk:!!document.querySelector('#nnWz select[data-rm]')}; });
 ok('⑦既存防水の欄の右に、選んだ防水の絵（記録帳の既存防水と同じ絵）が欄の中に出る', !!rf.e&&rf.e.ok&&rf.e.in&&rf.e.src===rf.ri, rf.e);
 ok('⑧新規防水の欄の右にも工法の絵が出る', !!rf.k&&rf.k.ok&&rf.k.in, rf.k);
 ok('⑨既存防水の扱いは「かぶせ(非撤去)／かぶせ(部分撤去)／全面撤去」（字がボタンからはみ出さない）', rf.tk==='かぶせ(非撤去)/かぶせ(部分撤去)/全面撤去'&&rf.tkFit, {tk:rf.tk,fit:rf.tkFit});
 ok('⑩入力・選択の欄の外に白いフチが無い', rf.ring===0, rf.ring);
 ok('⑪平場・立上り・外周に、記録帳の表と同じ部位の絵が付く・「部位を追加」の選択肢にも絵が付く', rf.svg==='111'&&rf.real&&rf.addImg, {svg:rf.svg,real:rf.real,add:rf.addImg});
 await T('#nnWz [data-tk] >> nth=1');
 await setIn('#nnWz input[data-ar="0"]','2000'); await setIn('#nnWz input[data-ar="1"]','40'); await setIn('#nnWz input[data-ar="2"]','20');
 const fitN=await p.evaluate(()=>[...document.querySelectorAll('#nnWz .wz3 input[data-ar]')].map(i=>i.scrollWidth<=i.clientWidth+1).join(','));
 ok('⑫絵を付けても数字（2000）が欄で切れない', fitN==='true,true,true', fitN);
 if(rf.mk){ await p.evaluate(()=>{ const s=document.querySelector('#nnWz select[data-rm]'); s.value='ダイフレックス'; s.dispatchEvent(new Event('change',{bubbles:true})); }); await p.waitForTimeout(300); }
 ok('⑬メーカーを選ぶ欄があり、選ぶと本体のメーカーの欄に入る', rf.mk&&await p.evaluate(()=>document.querySelector('#f_kouji .rf .rfm').value==='ダイフレックス'));
 await T('#nnWz [data-a="nx"]'); await setIn('#nnWz [data-b="amt"]','500000'); await T('#nnWz [data-a="nx"]');
 /* 確認 */
 const fin=await p.evaluate(()=>{ const R=[...document.querySelectorAll('#nnWz .wzWin.fin .wzRow')]; const g=t=>R.filter(r=>r.querySelector('i').textContent===t)[0];
   const tx=t=>{ const r=g(t); return r?r.querySelector('span').textContent:null; }, im=t=>{ const r=g(t), i=r&&r.querySelector('img.wzRi'); return !!i&&i.naturalWidth>0; };
   return {names:R.map(r=>r.querySelector('i').textContent).join(','), kz:tx('既存防水'), ks:tx('防水仕様'), mk:tx('メーカー'), tn:tx('現場担当者'), rf:tx('屋根1'), kzI:im('既存防水'), ksI:im('防水仕様'),
     cut:R.filter(r=>{ const s=r.querySelector('span'); return s.scrollWidth>s.clientWidth+1||getComputedStyle(s).textOverflow==='ellipsis'; }).length, file:!!document.querySelector('#nnWz [data-a="file"]'),
     fit:(()=>{ const w=document.querySelector('#nnWz').getBoundingClientRect(), f=document.querySelector('#nnWz .wzFt').getBoundingClientRect(), c=document.querySelector('#nnWz .wzWin.fin .wzCard'); return f.bottom<=document.documentElement.clientHeight+0.5&&c.scrollHeight<=c.clientHeight+1; })()}; });
 ok('⑭確認の画面に「現場担当者・既存防水・防水仕様・メーカー・写真・資料」の行がある', /現場担当者/.test(fin.names)&&/既存防水,防水仕様,メーカー,屋根1/.test(fin.names)&&/写真・資料$/.test(fin.names), fin.names);
 ok('⑮中身：担当者＝山田／既存防水＝名前＋かぶせ(部分撤去)／メーカー＝ダイフレックス／屋根1＝平2000㎡ 立40㎡ 周20m（§1846 四角で囲った頭文字＋数字）', fin.tn==='山田'&&/／かぶせ\(部分撤去\)$/.test(fin.kz||'')&&fin.mk==='ダイフレックス'&&String(fin.rf).replace(/\s/g,'')==='平2000㎡立40㎡周20m'&&!!fin.ks, fin);
 ok('⑯既存防水・防水仕様の行の右に絵が出る', fin.kzI&&fin.ksI, {kz:fin.kzI,ks:fin.ksI});
 ok('⑰確認の画面の字は「…」で切れない・全部の行と「登録する」が1画面に入る（中で送らない）', fin.cut===0&&fin.fit, {cut:fin.cut,fit:fin.fit});
 /* 写真・資料 */
 if(fin.file){ await p.evaluate(async()=>{ const cv=document.createElement('canvas'); cv.width=80; cv.height=60; const x=cv.getContext('2d'); x.fillStyle='#39c'; x.fillRect(0,0,80,60); const bl=await new Promise(r=>cv.toBlob(r,'image/png'));
     nnWz.attAdd([new File([bl],'genba.png',{type:'image/png'}), new File(['%PDF-1.4 test'],'mitsumori.pdf',{type:'application/pdf'})]); }); await p.waitForTimeout(200); }
 const ft=await p.evaluate(()=>{ const r=document.querySelector('#nnWz .wzRow.wzFile span'); return r?r.textContent:''; });
 ok('⑱写真・資料を選ぶと、行に「写真 1枚・資料 1件」と出る', ft==='写真 1枚・資料 1件', ft);
 await T('#nnWz [data-a="save"]'); await p.waitForFunction(n=>props.length===n+1,n0,{timeout:8000}).catch(()=>{});
 await p.waitForFunction(()=>{ const q=props.find(x=>x.name==='検査1841'); return q&&q.files&&q.files.length>=2; },null,{timeout:8000}).catch(()=>{});
 const sv=await p.evaluate(()=>{ const q=props.find(x=>x.name==='検査1841'); if(!q) return null; return {files:(q.files||[]).map(f=>f.name+':'+f.cat).sort().join(','), main:!!(window.nnPhotoOf&&nnPhotoOf(q)), kb:q.keiyaku||q.kb||'', all:JSON.stringify(q).slice(0,0)}; });
 ok('⑲登録すると、その現場に写真と資料が入る（写真＝写真・PDF＝保管資料）・最初の写真がメイン写真になる', !!sv&&/genba\.png:photo/.test(sv.files)&&/mitsumori\.pdf:doc/.test(sv.files)&&sv.main, sv);
 }catch(e){ ok('途中で止まった', false, String(e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部 ○'); await b.close(); process.exit(ng?1:0); })();
