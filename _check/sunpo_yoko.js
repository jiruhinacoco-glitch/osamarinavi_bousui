/* ★§1807 寸法写真作成（スマホ横）：数字の窓を小さく（本人「下のウィンドウがデカすぎる。画面が見えにくい」）
   本人の画面と同じ幅（写真の枠が約600px＝画面幅740）で：①窓のボタンが2段 ②高さ80px以下（マイクの知らせが出ても100px以下。前は107／135）
   ③幅460px以下（前は584＝写真の幅いっぱい） ④確定は右はし・32px以上・「線を消す」とは別の段で横にも14px以上はなれる ⑤太さの段と数字の段が重ならない・窓からはみ出さない
   ★§1808 本人「もっとコンパクトにできるはず」で、しきい値をさらに厳しく（高さ62・幅400・知らせあり80）。確定は 32→26px（スマホ横だけ）
   ★§1809 本人「やっぱもう少し大きく／背景は暗い方が／右の列をもう少し右に・写真を広げて」：大きさのしきい値を直し、⑥地の色 ⑦⑧カメラのある側だけ空ける を足した
   使い方: node _check/sunpo_yoko.js [camera.html の代わり]   直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
const geo=()=>{ const R=e=>e.getBoundingClientRect(), sh=document.getElementById('osDimSh'), s=R(sh), o=R(document.getElementById('osDimOk')), d=R(document.getElementById('osDimDel')), op=[...sh.querySelectorAll('.tsz.opt')].map(R);
  const bs=[...sh.querySelectorAll('button')].map(R).filter(r=>r.width>0);
  return {bh:Math.round(R(sh.querySelector('[data-un]')).height), bg:getComputedStyle(sh).backgroundColor, lc:getComputedStyle(sh.querySelector('.tsz b')).color, w:Math.round(s.width), h:Math.round(s.height), rows:[...new Set(bs.map(r=>Math.round(r.top+r.height/2)))].length, okR:Math.round(s.right-o.right), okH:Math.round(o.height), delok:Math.round(o.left-d.right), dy:Math.round(Math.abs((o.top+o.bottom)/2-(d.top+d.bottom)/2)),
    optGap:Math.round(op[1].left-op[0].right), out:Math.round(Math.max(...bs.map(r=>Math.max(r.right-s.right, s.left-r.left, r.bottom-s.bottom))))}; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:740,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#46586e'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.95); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   const r=await p.evaluate(()=>{const r=document.getElementById('osCv').getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height};});
   await p.mouse.move(r.x+r.w*0.3,r.y+r.h*0.3); await p.mouse.down(); await p.mouse.move(r.x+r.w*0.7,r.y+r.h*0.3,{steps:5}); await p.mouse.up();
   await p.waitForFunction(()=>document.getElementById('osDimSh').classList.contains('on'),null,{timeout:5000}).catch(()=>{}); await p.waitForTimeout(300);
   const g=await p.evaluate(geo);
   ok('①窓のボタンが2段', g.rows===2, g.rows);
   ok('②高さ74px以下（はじめは107）・小さすぎない（ボタン25px以上＝§1809「やっぱもう少し大きく」）', g.h<=74&&g.bh>=25, {h:g.h,bh:g.bh});
   ok('③幅480px以下（はじめは584。§1815 で数字の欄を窓に戻した分 448→474）', g.w<=480, g.w);
   ok('④確定は右はし・ほかのボタンより大きい（26px以上）・「線を消す」とは別の段で横にも8px以上はなれる', g.okR<=12&&g.okH>=g.bh+3&&g.delok>=8&&g.dy>=14, {okR:g.okR,okH:g.okH,delok:g.delok,dy:g.dy});
   ok('⑤太さと数字の段が重ならない（6px以上あく）・ボタンが窓からはみ出さない', g.optGap>=6&&g.out<=0, {optGap:g.optGap,out:g.out});
   await p.evaluate(()=>{const e=document.getElementById('osMicSt'); e.textContent='マイクが見つかりません'; e.className='micst fail';});
   const g2=await p.evaluate(geo);
   ok('②マイクの知らせが出ても高さ94px以下（はじめは135）・幅は変わらない', g2.h<=94&&g2.w===g.w, {h:g2.h,w:g2.w});
   /* ★§1809 窓の地は暗い色（明るさ 0.25 以下）・見出しは明るい色（0.6 以上） */
   const isG=c=>{ const m=/(\d+),\s*(\d+),\s*(\d+)/.exec(c); return !!m&&+m[1]===0x1c&&+m[2]===0x6b&&+m[3]===0x3c; };   // §1811 納まりナビの深い緑そのもの
   const lum=c=>{ const m=/(\d+),\s*(\d+),\s*(\d+)/.exec(c); return m?(0.299*m[1]+0.587*m[2]+0.114*m[3])/255:1; };
   ok('⑥窓の地が暗い・見出しの字は明るい', lum(g.bg)<=0.25&&lum(g.lc)>=0.6, {bg:g.bg,lc:g.lc});
   /* ★§1809 カメラ（ノッチ）のある側だけ空ける：--nnsal（検査用の差しかえ口）を 59px にして、左／右／分からない を測る */
   const lay=n=>p.evaluate(n=>{ const h=document.documentElement; h.style.setProperty('--nnsal','59px'); if(n) h.setAttribute('data-nnnotch',n); else h.removeAttribute('data-nnnotch');
     const R=e=>e.getBoundingClientRect(), ph=R(document.getElementById('osPh')), pn=R(document.querySelector('#osv .pn')), W=h.clientWidth; return {phL:Math.round(ph.left), phW:Math.round(ph.width), pnGap:Math.round(W-pn.right)}; },n);
   /* ★§1810 左右（画面の地・右の列）も暗い・右の列の見出し（色・線・端）は明るい・ボタンの字が地に沈まない */
   const side=await p.evaluate(()=>{ const C=e=>getComputedStyle(e), o=document.getElementById('osv'), pn=o.querySelector('.pn'); return {osv:C(o).backgroundColor, pn:C(pn).backgroundColor, bi:C(o).backgroundImage, pbi:C(pn).backgroundImage, lb:[...pn.querySelectorAll('.dcol b, .dsty b')].filter(e=>e.getBoundingClientRect().width>0).map(e=>C(e).color), sb:[...pn.querySelectorAll('.sh button')].filter(e=>e.getBoundingClientRect().width>0).map(e=>C(e).borderTopColor)}; });
   ok('⑨左右の地が「斜めの線＋緑の濃淡」（上の帯と同じ柄。§1812）で1枚つづき（右の列は透かす）・見出しは明るい', /repeating-linear-gradient\(-55deg/.test(side.bi)&&/rgb\(28, 107, 60\)/.test(side.bi)&&/rgb\(72, 194, 116\)/.test(side.bi)&&side.pbi==='none'&&/rgba\(0, 0, 0, 0\)|transparent/.test(side.pn)&&side.lb.length>=3&&side.lb.every(c=>lum(c)>=0.6), side);
   ok('⑩「送信」「LINE」のふちが明るい（緑の地に沈まない）', side.sb.length>=2&&side.sb.every(c=>lum(c)>=0.7), side.sb);
   /* ★§1813 右の列（メニューへ〜LINE）は高さのまん中：上下の空きが同じ（差2px以内）で、393pxの高さなら18px以上空く（スマホの丸い角に当たらない） */
   const vm=await p.evaluate(()=>{ const pn=document.querySelector('#osv .pn'), bs=[...pn.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().height>0).map(e=>e.getBoundingClientRect()), H=document.documentElement.clientHeight; return {top:Math.round(Math.min(...bs.map(r=>r.top))), bot:Math.round(H-Math.max(...bs.map(r=>r.bottom))), n:bs.length}; });
   ok('⑪右の列が高さのまん中（上下の空きが同じ・18px以上）', vm.n>=10&&Math.abs(vm.top-vm.bot)<=2&&vm.top>=18&&vm.bot>=18, vm);
   /* ★§1815 数字の欄は下の窓の中（線の上には重ねない）：1段目の右はし＝確定の真上・字は16px以上・見えている */
   const fr=await p.evaluate(()=>{ const v=document.getElementById('osDimV'), sh=document.getElementById('osDimSh'), r=v.getBoundingClientRect(), o=sh.querySelector('.ok').getBoundingClientRect(), w=sh.getBoundingClientRect(); return {inWin:sh.contains(v), w:Math.round(r.width), h:Math.round(r.height), fs:parseFloat(getComputedStyle(v).fontSize), aboveOk:Math.round(o.top-r.bottom), dR:Math.round(Math.abs(o.right-r.right)), inside:r.left>=w.left&&r.right<=w.right&&r.top>=w.top}; });
   ok('⑫数字の欄が下の窓の中にある（確定の真上・幅70px以上・字16px以上）', fr.inWin&&fr.inside&&fr.w>=70&&fr.h>=24&&fr.fs>=16&&fr.aboveOk>=2&&fr.dR<=3, fr);
   /* ★§1815 写真は「全体がそのまま見える大きさ」で始まる（枠からはみ出さない＝切れない） */
   const ft=await p.evaluate(()=>{ const f=nnOsFit(), st=nnOsState(), r=document.getElementById('osPh').getBoundingClientRect(); return {w:Math.round(st.W*f.s), h:Math.round(st.H*f.s), fw:Math.round(r.width), fh:Math.round(r.height)}; });
   ok('⑬写真は全体が見える大きさ（枠より大きくない・縦か横のどちらかは枠ぴったり）', ft.w<=ft.fw+1&&ft.h<=ft.fh+1&&(Math.abs(ft.w-ft.fw)<=1||Math.abs(ft.h-ft.fh)<=1), ft);
   const L=await lay('l'), Rr=await lay('r');
   ok('⑦カメラが左：写真は左を59px空け、右の列は画面の右はしまで寄る', L.phL===59&&L.pnGap===0, L);
   ok('⑧カメラが右：写真は画面の左はしから、右の列は右を59px空ける・写真の幅は左のときと同じ', Rr.phL===0&&Rr.pnGap===59&&Rr.phW===L.phW, Rr);
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
