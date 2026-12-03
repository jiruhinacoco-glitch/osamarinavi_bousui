/* 材料登録（スマホ表示）：上の帯にむだな高さ・いらない2行が無いか（§1693・本人「高さの余白を詰める・2行にしなくてよいのに2行にしない」）
   たてSE：①題名の段 90px 以下（題名＋ボタンで2段まで） ②「表示◯品」が検索欄と同じ行 ③絞り込みの札が1行 ④文字の切れなし ⑤材料の一覧 230px 以上
   使い方: node _check/zrtight1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zairyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>{ const T=e=>Math.round(e.getBoundingClientRect().top), M=e=>Math.round(e.getBoundingClientRect().top+e.getBoundingClientRect().height/2);
  const hb=[...document.querySelectorAll('body>header>button.new-btn')].filter(e=>e.textContent.trim());
  return {hdr:document.querySelector('body>header').offsetHeight, hrows:new Set(hb.map(T)).size,
   cnt:Math.abs(M(document.getElementById('nnCountSlot'))-M(document.querySelector('.toolbar .search'))),
   chips:new Set([...document.querySelectorAll('#chips button')].map(T)).size,
   cut:[...document.querySelectorAll('#chips button, body>header button, #nnCountSlot')].filter(e=>e.textContent.trim()&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim()),
   list:document.getElementById('list').clientHeight}; });
 ok(r.hdr<=90, dev+' ①題名の段 '+r.hdr+'px（ボタンは'+r.hrows+'行に分かれても段は2段まで）');
 ok(r.cnt<=6, dev+' ②「表示◯品」が検索欄と同じ行（中心の差 '+r.cnt+'px）');
 ok(r.chips===1, dev+' ③絞り込みの札 '+r.chips+'行');
 ok(r.cut.length===0, dev+' ④文字の切れ '+(r.cut.join('/')||'なし'));
 ok(r.list>=230, dev+' ⑤材料の一覧 '+r.list+'px');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
