// §1737・§1738 図面・積算のメニュー（スマホ縦）：上のボタンと1枚目の枠／説明の帯と次の段の絵が離れているか、スクロールが出ないか
// §1738 開いた直後（入れ物が広がり終わってから）看板が0.85倍以上か・利用用途の札が帯へ移って説明文が消えていないか（SEは元から帯へ移る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'zumen_sekisan.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max','iPhone 13','iPhone SE','Galaxy S8']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>document.querySelectorAll('#nnZMenu .zmPick .zmPk').length>=5);// 入れ物の高さが0.8秒変わらなくなるまで待つ（開いた直後は約2.4秒かけて広がる）
 await p.evaluate(()=>new Promise(res=>{let h=-1,t=Date.now();const iv=setInterval(()=>{const c=document.getElementById('nnZMenu').clientHeight;if(c!==h){h=c;t=Date.now();}else if(Date.now()-t>800){clearInterval(iv);res();}},100);}));await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const m=document.getElementById('nnZMenu');const ks=[...m.querySelectorAll('.zmPick .zmPk')].filter(k=>k.offsetParent);
  const topB=m.querySelector('.zmTop').getBoundingClientRect().bottom;
  const rows=ks.map(k=>{const K=k.getBoundingClientRect();const ic=k.querySelector('.pkIc');const bar=k.querySelector('small');
   return {frame:K.top,ic:ic?ic.getBoundingClientRect().top:K.top,barB:bar?bar.getBoundingClientRect().bottom:K.bottom};});
  let minGap=1e9;for(let i=1;i<rows.length;i++)minGap=Math.min(minGap,rows[i].ic-rows[i-1].barB);
  const k=parseFloat(m.style.getPropertyValue('--zmK'))||1;return {k,below:m.classList.contains('zmUseBelow'),top:Math.round(rows[0].frame-topB),minGap:Math.round(minGap),scroll:m.scrollHeight-m.clientHeight,lastB:Math.round(document.documentElement.clientHeight-rows[rows.length-1].barB)};});
 ok(r.top>=8,dn+' 上のボタンと1枚目の枠のすき間 '+r.top+'px（8px以上）');
 ok(r.minGap>=4,dn+' 説明の帯と次の段の絵のすき間 '+r.minGap+'px（4px以上。直す前は重なり＝マイナス）');
 ok(r.k>=0.85||dn==='iPhone SE'&&r.k>=0.78,dn+' 看板の大きさ '+r.k.toFixed(2)+'倍（直す前は開いた直後0.61倍まで縮んでいた）');
 if(dn!=='iPhone SE')ok(!r.below,dn+' 説明文が消えていない（利用用途の札が帯へ移っていない）');
 ok(r.lastB>=8,dn+' いちばん下の説明の帯が画面の下から '+r.lastB+'px 内側（8px以上。§1738 前はちょうど画面の端で切れた）');
 ok(r.scroll<=0,dn+' メニューにスクロールが出ない（はみ出し '+r.scroll+'px）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
