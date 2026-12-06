/* §1814 新規物件登録（スマホ縦）：つかんで移動のつまみ無し・入力欄以外をドラッグで動く・①②③は平行四辺形・枠は細い
   使い方：node _check/regapp.js [ファイル名.html] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(n,c,d)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+n+'  '+(d===undefined?'':JSON.stringify(d))); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const F=process.argv[2]||'kirokucho_demo.html';
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof nnRegStep==='function',null,{timeout:15000}); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const n=[...document.querySelectorAll('button')].find(e=>/新規/.test(e.textContent)&&e.getBoundingClientRect().width>0); n.click(); });
  await p.waitForFunction(()=>document.getElementById('modalbg').classList.contains('open')&&document.getElementById('nnStepBar'),null,{timeout:8000}); await p.waitForTimeout(400);
  const cdp=await ctx.newCDPSession(p);
  const drag=async(x,y,dx,dy)=>{ await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=6;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await p.waitForTimeout(250); };
  const top=()=>p.evaluate(()=>Math.round(document.querySelector('#modalbg .modal').getBoundingClientRect().top));
  const pt=sel=>p.evaluate(s=>{ const r=document.querySelector(s).getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; },sel);
  /* ① 入力欄の上から引いても動かない（字を選ぶ・カーソルを置くため） */
  const t0=await top(); let q=await pt('#modalbg .modal #f_addr'); await drag(q.x,q.y,0,120); const t1=await top();
  ok('①入力欄の上からドラッグ＝窓は動かない', Math.abs(t1-t0)<=1, {t0,t1});
  /* ② 入力欄でない所（見出しの字）から引くと、指と同じだけ動く */
  q=await p.evaluate(()=>{ const l=[...document.querySelectorAll('#modalbg .modal label')].find(e=>e.getBoundingClientRect().width>0); const r=l.getBoundingClientRect(); return {x:r.left+20,y:r.top+r.height/2}; });
  await drag(q.x,q.y,0,120); const t2=await top();
  ok('②入力欄以外（見出し）からドラッグ＝窓が指と同じだけ動く（120px±3）', Math.abs((t2-t1)-120)<=3, {t1,t2});
  const grip=await p.evaluate(()=>[...document.querySelectorAll('[data-nngrip="1"]')].filter(e=>e.getBoundingClientRect().width>0).length);
  ok('③「つかんで移動」のつまみが出ていない', grip===0, grip);
  /* ④ ①②③は平行四辺形（ボタンがかたむき、中の字はまっすぐ） */
  const st=await p.evaluate(()=>{ const sk=e=>{ const m=/matrix\(([^)]+)\)/.exec(getComputedStyle(e).transform); return m?Math.round(Math.atan(parseFloat(m[1].split(',')[2]))*180/Math.PI):0; };
    return [...document.querySelectorAll('#nnStepBar button[data-st]')].map(x=>({b:sk(x), s:x.firstElementChild?sk(x.firstElementChild):null, t:x.textContent, bw:parseFloat(getComputedStyle(x).borderTopWidth)})); });
  ok('④段階のボタン3つが平行四辺形（10度以上かたむく）・字は逆にかたむけてまっすぐ・ふち1px', st.length===3&&st.every(x=>Math.abs(x.b)>=10&&x.s===-x.b&&x.bw<=1), st);
  /* ⑤ 枠は細く・入力欄は低く・字は16pxのまま（iPhoneが勝手に拡大しない） */
  const inp=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), C=e=>getComputedStyle(e); const L=[...m.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]), select')].filter(e=>e.getBoundingClientRect().width>0);
    return {n:L.length, maxH:Math.max(...L.map(e=>Math.round(e.getBoundingClientRect().height))), maxB:Math.max(...L.map(e=>parseFloat(C(e).borderTopWidth))), minF:Math.min(...L.map(e=>parseFloat(C(e).fontSize))), modalB:parseFloat(C(m).borderTopWidth)}; });
  ok('⑤入力欄：高さ26px以下・ふち1px・字16px以上／窓のふち1px', inp.n>=5&&inp.maxH<=26&&inp.maxB<=1&&inp.minF>=16&&inp.modalB<=1, inp);
  /* ⑦ §1817 窓の地は見本の緑の濃淡（上 #009e41 → 下 #12492a）・地に乗る項目名は明るい */
  const bgc=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), c=getComputedStyle(m), l=document.querySelector('#modalbg .modal label[for="f_addr"]')||[...m.querySelectorAll('label')].find(e=>e.getBoundingClientRect().width>0); const q=/(\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(l).color); return {bi:c.backgroundImage, lum:q?(0.299*q[1]+0.587*q[2]+0.114*q[3])/255:0}; });
  ok('⑦窓の地が緑の濃淡（#009e41→#12492a）・項目名の字は明るい（0.8以上）', /linear-gradient/.test(bgc.bi)&&/rgb\(0, 158, 65\)/.test(bgc.bi)&&/rgb\(18, 73, 42\)/.test(bgc.bi)&&bgc.lum>=0.8, {lum:bgc.lum, bi:bgc.bi.slice(0,60)});
  /* ⑧ §1818 項目をくくる「面」（角丸・うすく暗い地）がある・見出しは黄色い札・②商流では空の面を出さない */
  const cool=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), C=e=>getComputedStyle(e), t=m.querySelector(':scope > .nnSrTop'), c=m.querySelector(':scope > .mwrap > .mcol'), h=c.querySelector(':scope > .msec'); nnRegStep(2); const hid=C(c).display==='none'; nnRegStep(1);
    return {tR:parseFloat(C(t).borderTopLeftRadius), tBg:C(t).backgroundColor, cR:parseFloat(C(c).borderTopLeftRadius), hBg:C(h).backgroundColor, hClip:C(h).clipPath!=='none', hid, inside:[...t.querySelectorAll('input,select')].filter(e=>e.getBoundingClientRect().width>0).every(e=>{ const a=e.getBoundingClientRect(), b=t.getBoundingClientRect(); return a.left>=b.left+4&&a.right<=b.right-4; })}; });
  ok('⑧項目をくくる面（角丸8px以上・半透明の暗い地）・見出しは黄色い平行四辺形・入力欄は面の中・②では空の面を出さない', cool.tR>=8&&cool.cR>=8&&/rgba\(0, 0, 0, 0\.2/.test(cool.tBg)&&/rgb\(255, 210, 63\)/.test(cool.hBg)&&cool.hClip&&cool.hid&&cool.inside, cool);
  /* ⑥ §1816 下書きを復元しても「復元しました」の知らせは出ない（中身はちゃんと戻る） */
  await p.evaluate(()=>{ const e=document.getElementById('f_addr'); e.value='検査の住所1816'; e.dispatchEvent(new Event('input',{bubbles:true})); });
  await p.waitForTimeout(700);
  await p.evaluate(()=>document.getElementById('f_draftBtn').click()); await p.waitForFunction(()=>!document.getElementById('modalbg').classList.contains('open'),null,{timeout:5000}).catch(()=>{});
  await p.evaluate(()=>{ const t=document.getElementById('toast'); t.textContent=''; t.classList.remove('show'); openModal(); }); await p.waitForTimeout(500);
  const dr=await p.evaluate(()=>({addr:document.getElementById('f_addr').value, toast:document.getElementById('toast').textContent, info:(document.getElementById('f_draftInfo')||{}).textContent||''}));
  ok('⑥下書きの中身は戻る・「復元しました」の知らせは出ない', dr.addr==='検査の住所1816'&&!/復元/.test(dr.toast)&&!/復元/.test(dr.info), dr);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
