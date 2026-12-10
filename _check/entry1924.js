/* §1924 カメラの入口（スマホ縦）：用途が絵にかからない／説明の帯が黒・1行で流れる／4枚とも件数の札／件数が保存の中身と合う
   使い方：node _check/entry1924.js [ファイル名]   （http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'camera.html'; let ng=0;
const ok=(c,t,x)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+t+(c?'':'  '+JSON.stringify(x))); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const cx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}); const p=await cx.newPage();
  await p.goto('http://localhost:8899/'+F+'?x='+Date.now()); await p.waitForTimeout(800);
  const nm=await p.evaluate(()=>new Promise(r=>{ const s=document.createElement('script'); s.src='./bukken_list.js'; s.onload=()=>r(NN_BUKKEN[0].name); s.onerror=()=>r(''); document.head.appendChild(s); }));
  await p.evaluate(nm=>{ localStorage.setItem('nn_zumen_saves_v1',JSON.stringify([{id:'a',name:'A',code:'K-1',data:'{}'},{id:'b',name:'B',data:'{}'},{id:'c',name:'C',code:'',data:'{}'},null]));
    localStorage.setItem('nn_daicho_pref_v1',JSON.stringify({books:{'検査用の現場名（記録帳に無い）':{t:1},[nm]:{t:2},'もう1つ無い名前':{t:3}}})); },nm);
  await p.reload(); await p.waitForFunction(()=>{ const e=document.querySelector('.nnHkC[data-hk2="daicho"]'); return e&&e.textContent; },null,{timeout:15000}).catch(()=>{});
  await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{ const R=e=>{ const q=e.getBoundingClientRect(); return {l:q.left,r:q.right,t:q.top,b:q.bottom,w:q.width,h:q.height}; };
    return [].map.call(document.querySelectorAll('#nnEntry .nnEnCard'),c=>{ const sm=c.querySelector('small'), tl=sm.querySelector('.nnTlp'), hk=c.querySelector('.nnHkC'), cs=getComputedStyle(sm);
      return {card:R(c), img:R(c.querySelector('.ic img')), yoto:R(c.querySelector('.nnYoto')), small:R(sm), bg:cs.backgroundColor, ws:cs.whiteSpace, hk:hk?hk.textContent:'', hkR:hk?R(hk):null,
        an:tl?getComputedStyle(tl).animationName:'', du:tl?parseFloat(getComputedStyle(tl).animationDuration):0, tw:tl?tl.getBoundingClientRect().width:0, tx:sm.textContent}; }); });
  ok(r.length===4,'看板が4枚',r.length);
  ok(r.every(x=>x.yoto.l>=x.img.r-0.5),'「用途」が絵にかからない（用途の左はし ≧ 絵の右はし）',r.map(x=>[Math.round(x.img.r),Math.round(x.yoto.l)]));
  ok(r.every(x=>x.yoto.l-x.img.r<=16),'「用途」は少し右へ寄せただけ（絵から16px以内）',r.map(x=>Math.round(x.yoto.l-x.img.r)));
  ok(r.every(x=>x.bg==='rgb(17, 17, 17)'),'説明の帯の地が黒（4枚とも）',r.map(x=>x.bg));
  ok(r.every(x=>x.ws==='nowrap'&&x.small.h<=24),'説明の帯は1行',r.map(x=>[x.ws,x.small.h]));
  ok(r.every(x=>x.an!=='nnTlp'),'§1925 はじめは、どの説明も流れていない',r.map(x=>x.an));
  ok(/増し貼り/.test(r[0].tx)&&/数量拾い/.test(r[1].tx)&&/施工管理/.test(r[2].tx),'説明の文が本人の文',r.map(x=>x.tx.slice(0,14)));
  ok(r.every(x=>/^保管済み \d+件・現場登録済み \d+件$/.test(x.hk)),'4枚とも件数の札が出る',r.map(x=>x.hk));
  ok(r[3].hk==='保管済み 2件・現場登録済み 1件','図面：保存3件（物件つき1）＝保管済み2・現場登録済み1',r[3].hk);
  ok(r[2].hk==='保管済み 2件・現場登録済み 1件','写真台帳：台帳3冊（記録帳の物件名と同じ1）＝保管済み2・現場登録済み1',r[2].hk);
  ok(r.every(x=>x.hkR&&x.hkR.r<=393&&x.hkR.l>=0),'札が画面からはみ出さない',r.map(x=>x.hkR&&[x.hkR.l,x.hkR.r]));
  const hs=r.map(x=>Math.round(x.card.h)); ok(Math.max(...hs)-Math.min(...hs)<=1,'看板の高さが4枚そろう',hs);
  ok(r.every(x=>x.img.b<=x.small.t+0.5&&x.img.t>=x.card.t-0.5),'絵が説明の帯にも枠の外にもかからない',r.map(x=>[x.img.t-x.card.t,x.small.t-x.img.b]));
  /* §1925 選んだ看板だけ流れる：1回目＝選ぶ（進まない）／もう一度＝進む／右の▶＝すぐ進む */
  const hook=()=>p.evaluate(()=>{ window.__go=0; const f=window.nnEntryPick; window.nnEntryPick=function(){ window.__go++; }; }); await hook();
  const st=()=>p.evaluate(()=>({entry:window.__go===0, an:[].map.call(document.querySelectorAll('#nnEntry .nnEnCard'),c=>{ const t=c.querySelector('.nnTlp'), cs=getComputedStyle(t); const sm=c.querySelector('small'); return {sel:c.classList.contains('sel'),an:cs.animationName,du:parseFloat(cs.animationDuration)||0,w:t.getBoundingClientRect().width,x:t.getBoundingClientRect().left,head:t.getBoundingClientRect().left+sm.clientWidth-sm.getBoundingClientRect().left}; }), go:window.__go||0}));
  const tap=async(i,right)=>{ const q=await p.evaluate(i=>{ const r=document.querySelectorAll('#nnEntry .nnEnCard')[i].getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,h:r.height}; },i); await p.touchscreen.tap(right?q.r-28:(q.l+q.r)/2+40,q.t+18); await p.waitForTimeout(350); };
  const sp=[];
  for(const i of [0,1,2,3]){ await tap(i); const s=await st(); const on=s.an.map(x=>x.an==='nnTlp');
    ok(s.entry&&on[i]&&on.filter(Boolean).length===1&&s.an[i].sel,'§1925 '+(i+1)+'枚目を1回押す＝その看板だけ流れる・まだ進まない',{entry:s.entry,on});
    sp.push(s.an[i].w/s.an[i].du);
    if(i===0){ const x0=s.an[0].x; await p.waitForTimeout(700); const s2=await st(); ok(s2.an[0].x<x0-10,'§1925 0.7秒で文字が実際に動いている',[x0,s2.an[0].x]); ok(Math.abs(s.an[0].head)<60,'§1925 流れ始めは文の頭が左はし近く（帯が空で始まらない）',s.an[0].head); } }
  ok(Math.max(...sp)/Math.min(...sp)<1.25,'流れる速さが4枚でほぼ同じ',sp.map(Math.round));
  await tap(1); await tap(1); let s9=await st(); ok(!s9.entry,'§1925 選んだ看板（寸法写真）をもう一度押す＝進む',s9.entry);
  await p.reload(); await p.waitForTimeout(1200); await hook(); await tap(1,true); s9=await st(); ok(s9.entry&&s9.an[1].sel,'§1926 右はしを押しても同じ（選ぶだけ。▶は無い）',s9.entry);
  ok(await p.evaluate(()=>[].every.call(document.querySelectorAll('#nnEntry .nnEnCard'),c=>getComputedStyle(c,'::after').display==='none')),'§1926 右の▶が出ていない（4枚とも）');
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'画面が横にめくれない');
  if(process.env.SHOT) await p.screenshot({path:process.env.SHOT});
 }catch(e){ ng++; console.log('★NG 途中で止まった '+String(e.message).slice(0,200)); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
