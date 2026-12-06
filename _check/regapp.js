/* §1814 新規物件登録（スマホ縦）：つかんで移動のつまみ無し・入力欄以外をドラッグで動く・①②③は平行四辺形・枠は細い
   使い方：node _check/regapp.js [ファイル名.html] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(n,c,d)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+n+'  '+(d===undefined?'':JSON.stringify(d))); };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const F=process.argv[2]||'kirokucho_demo.html';
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof nnRegStep==='function',null,{timeout:15000}); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const n=[...document.querySelectorAll('button')].find(e=>/新規/.test(e.textContent)&&e.getBoundingClientRect().width>0); n.click(); if(window.nnWz) nnWz.exit();   /* §1822 スマホの新規は「1項目ずつ」の画面が先に出る。ここは今までの一覧式の検査なので切り替える */ });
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
  ok('④段階のボタン3つが平行四辺形（10度以上かたむく）・字は逆にかたむけてまっすぐ', st.length===3&&st.every(x=>Math.abs(x.b)>=10&&x.s===-x.b), st);
  /* ⑤ 枠は細く・入力欄は低く・字は16pxのまま（iPhoneが勝手に拡大しない） */
  const inp=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), C=e=>getComputedStyle(e); const L=[...m.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]), select')].filter(e=>e.getBoundingClientRect().width>0);
    return {n:L.length, maxH:Math.max(...L.map(e=>Math.round(e.getBoundingClientRect().height))), maxB:Math.max(...L.map(e=>parseFloat(C(e).borderTopWidth))), minF:Math.min(...L.map(e=>parseFloat(C(e).fontSize))), modalB:parseFloat(C(m).borderTopWidth)}; });
  ok('⑤入力欄：高さ26px以下・ふち1px・字16px以上', inp.n>=5&&inp.maxH<=26&&inp.maxB<=1&&inp.minF>=16, inp);
  /* ⑦⑧ §1819 本人の見本（測った色）：黒い太枠・地 #175330→#252927／上の帯 #54ba72＋赤い線／①は赤いふち＋黄色い字、ほかは #e2f0d9／
     面は #8bd794 の細枠・角なし／項目名は #e2f0d9 の平行四辺形の札に #2c6b38 の字／入力欄は角なし #f2f2f2、空の工事名は #fff2cc＋赤枠／②では空の面を出さない */
  const mk=await p.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'), C=e=>getComputedStyle(e), h=document.getElementById('modalTitle'), t=m.querySelector(':scope > .nnSrTop'), c=m.querySelector(':scope > .mwrap > .mcol'), l=t.querySelector('label'), on=document.querySelector('#nnStepBar button.on'), of=document.querySelector('#nnStepBar button[data-st]:not(.on)'), n=document.getElementById('f_name'), a=document.getElementById('f_addr');
    nnRegStep(2); const hid=C(c).display==='none'; nnRegStep(1);
    return {mB:C(m).borderTopWidth+' '+C(m).borderTopColor, mBg:C(m).backgroundImage, hBg:C(h).backgroundColor, hLine:C(h).borderBottomColor, onB:C(on).borderTopColor, onC:C(on).color, ofBg:C(of).backgroundColor, tB:C(t).borderTopColor, tR:C(t).borderTopLeftRadius, lBg:C(l).backgroundColor, lC:C(l).color, lClip:C(l).clipPath!=='none', nBg:C(n).backgroundColor, nB:C(n).borderTopColor, aBg:C(a).backgroundColor, aR:C(a).borderTopLeftRadius, hid}; });
  ok('⑦窓：黒い3pxの枠・地は #175330→#252927・上の帯 #54ba72 と白い線（§1827 で赤→白）・①は赤いふちに黄色い字・ほかの段は #e2f0d9', mk.mB==='3px rgb(0, 0, 0)'&&/rgb\(23, 83, 48\)/.test(mk.mBg)&&/rgb\(37, 41, 39\)/.test(mk.mBg)&&mk.hBg==='rgb(84, 186, 114)'&&mk.hLine==='rgb(255, 255, 255)'&&mk.onB==='rgb(255, 0, 0)'&&mk.onC==='rgb(255, 230, 0)'&&mk.ofBg==='rgb(226, 240, 217)', mk);
  ok('⑧面は #8bd794 の枠・角なし／項目名は #e2f0d9 の平行四辺形の札＋#2c6b38 の字／入力欄は角なし #f2f2f2・空の工事名は #fff2cc＋赤枠／②では空の面を出さない', mk.tB==='rgb(139, 215, 148)'&&mk.tR==='0px'&&mk.lBg==='rgb(226, 240, 217)'&&mk.lC==='rgb(44, 107, 56)'&&mk.lClip&&mk.aBg==='rgb(242, 242, 242)'&&mk.aR==='0px'&&mk.nBg==='rgb(255, 242, 204)'&&mk.nB==='rgb(255, 0, 0)'&&mk.hid, {tB:mk.tB,lBg:mk.lBg,aBg:mk.aBg,nBg:mk.nBg,hid:mk.hid});
  /* ⑨ §1819 題名まわり（見本を測った値）：絵は幅58px以上＋白いふち／題名の字は24px以上・白・太字／「必須・選択・任意」の札と段階の「必須」は出さない */
  const hd=await p.evaluate(()=>{ const h=document.querySelector('#modalbg .modal h3#modalTitle'), i=h.querySelector('.nbi'), c=getComputedStyle(h), L=h.querySelector('.nnLeg'), nb=document.querySelector('#nnStepBar button.need'), fb=document.querySelector('#modalbg label[for="f_name"] > b');
    return {iw:Math.round(i.getBoundingClientRect().width), fl:getComputedStyle(i).filter.slice(0,60), fs:parseFloat(c.fontSize), col:c.color, fw:c.fontWeight, leg:L?Math.round(L.getBoundingClientRect().width):0, need:nb?getComputedStyle(nb,'::after').content:'none', fb:fb?Math.round(fb.getBoundingClientRect().width):0, hh:Math.round(h.getBoundingClientRect().height)}; });
  ok('⑨題名：絵は幅58px以上＋白いふち・字は24px以上の白い太字・「必須/選択/任意」の札なし・段階と工事名の「必須」なし・帯の高さ48px以下', hd.iw>=58&&/drop-shadow\(rgb\(255, 255, 255\)/.test(hd.fl)&&hd.fs>=24&&hd.col==='rgb(255, 255, 255)'&&+hd.fw>=900&&hd.leg===0&&(hd.need==='none'||hd.need==='normal')&&hd.fb===0&&hd.hh<=48, hd);
  /* ⑩ §1820 項目名は見本どおり「工事名」「住所」（スマホでは「必須」の字は見えない） */
  const lb=await p.evaluate(()=>{ const t=id=>{ const i=document.getElementById(id), l=i.closest('div').querySelector('label'); return [...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(''); }; return {n:t('f_name'), a:t('f_addr')}; });
  ok('⑩項目名は「工事名」「住所」', lb.n==='工事名'&&lb.a==='住所', lb);
  /* ⑪ §1820 題名の板と字はページ題名「現場記録帳」と同じ作り：板は明るい緑（#a2e8ae→#1c7c3e）で字の下半分（高さ24px以下）・字は灰色 #606261 のふち */
  const pl=await p.evaluate(()=>{ const h=document.querySelector('#modalbg .modal h3#modalTitle'), b=getComputedStyle(h,'::before'); return {bg:b.backgroundImage.slice(0,70), h:parseFloat(b.height), ts:getComputedStyle(h).textShadow.slice(0,40)}; });
  ok('⑪題名の板＝明るい緑で字の下半分・字は灰色のふち（現場記録帳と同じ）', /rgb\(162, 232, 174\)/.test(pl.bg)&&pl.h<=24&&pl.h>=14&&/rgb\(96, 98, 97\)/.test(pl.ts), pl);
  /* ⑫ §1821 入力画面（スマホ）に Googleマップ／Google Earth のボタンを出さない */
  const gm=await p.evaluate(()=>[...document.querySelectorAll('#modalbg .modal button')].filter(e=>/Google/.test(e.textContent)&&e.getBoundingClientRect().width>0).length);
  ok('⑫Googleマップのボタンが出ていない', gm===0, gm);
  /* ⑥ §1816 下書きを復元しても「復元しました」の知らせは出ない（中身はちゃんと戻る） */
  await p.evaluate(()=>{ const e=document.getElementById('f_addr'); e.value='検査の住所1816'; e.dispatchEvent(new Event('input',{bubbles:true})); });
  await p.waitForTimeout(700);
  await p.evaluate(()=>document.getElementById('f_draftBtn').click()); await p.waitForFunction(()=>!document.getElementById('modalbg').classList.contains('open'),null,{timeout:5000}).catch(()=>{});
  await p.evaluate(()=>{ const t=document.getElementById('toast'); t.textContent=''; t.classList.remove('show'); openModal(); if(window.nnWz) nnWz.exit(); }); await p.waitForTimeout(500);
  const dr=await p.evaluate(()=>({addr:document.getElementById('f_addr').value, toast:document.getElementById('toast').textContent, info:(document.getElementById('f_draftInfo')||{}).textContent||''}));
  ok('⑥下書きの中身は戻る・「復元しました」の知らせは出ない', dr.addr==='検査の住所1816'&&!/復元/.test(dr.toast)&&!/復元/.test(dr.info), dr);
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
