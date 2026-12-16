/* §2030 「きく」を声の聞き違いに強くした（読みで当てる）。
   声の聞き取りが返しそうな言い方（ひらがな・数字・字の聞き違い）で聞いて、正しい現場・元請に当たるかを数える。
   引数 before ＝ 直す前の nn_ask.js（git の HEAD）で同じ質問を流す（比べる用）
   使い方: node _check/ask2030.js [before] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const {execSync}=require('child_process');
const BEFORE=process.argv[2]==='before';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):''));};
/* [質問, 当たるべきもの（J番号＝現場／文字＝その元請の答え／null＝どの現場・元請にも当てない）] */
const CASES=[
 ['屋上防水の着工日は','null-bk'],['さんたいへいの入金日は','J051'],['3太平レジデンスの入金日は','J051'],['サンタイヘイの着工日','J051'],
 ['ていねまえだビルの請負金額','J052'],['はっさむアパートの完成予定','J053'],['発寒中央ビルの進捗','J054'],
 ['ぱーくふしこマンションの工法','J055'],['旭川の科学館の住所','J079'],['とまこまい市民会館の請負金額','J086'],
 ['とかちプラザの入金日','J090'],['えにわ市民会館の着工日','J096'],['三井アウトレットの請負金額','J100'],
 ['さんことにレジデンスの入金日','J074'],['大通りオフィスビルの着工日','J075'],['旭川市民文化会館の工法','J082'],
 ['とんでんテナントビルの見積金額','J058'],['あさぶビルの状況','J059'],['しのろ工場の見積金額','J060'],
 ['めぞん新川ハイツの状況','J061'],['大雪アリーナの見積金額','J080'],['函館アリーナの住所','J093'],
 ['北24条マンションの状況','J065'],['北二十四条マンションの状況','J065'],['太平の戸建の状況','J056'],
 ['手稲富丘の戸建の見積金額','J063'],['苫小牧のフェリーターミナルの着工日','J089'],
 ['ほくおうリビングサービスの現場','北王リビングサービス'],['北翁リビングの現場','北王リビングサービス'],
 ['まるひこ渡辺建設の現場は','丸彦渡辺建設'],['だいわライフネクストの現場','大和ライフネクスト'],
 ['日本ハウジングの現場','日本ハウズイング'],['どうほく防水の現場','道北防水工業（株）'],
 ['防水工事の現場は','null-moto']
];
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:800},serviceWorkers:'block'});
if(BEFORE){ const old=execSync('git show HEAD:nn_ask.js').toString(); await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:old})); }
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/index.html');await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
if(!BEFORE){ await p.evaluate(()=>new Promise(r=>NN_ASK._ensureYomi(r))); }
await p.evaluate(()=>{ try{ localStorage.removeItem('nn_ask_genba_v1'); }catch(_){} });
let hit=0;
for(const [q,want] of CASES){
  const a=await p.evaluate(q=>{ const a=NN_ASK.answer(q); return {bk:a.bk||'',head:a.head||'',sub:a.sub||'',c:(a.cands||[]).map(o=>o.name||o.n).slice(0,3)}; },q);
  let good;
  if(want==='null-moto') good=!/リビング|建設|防水工事（株）|ライフ|ハウズ|防水工業|防水（株）|防水センター/.test(a.head);
  else if(want==='null-bk') good=!a.bk;
  else if(/^J\d+$/.test(want)) good=a.bk===want;
  else good=(a.head+a.sub).indexOf(want)>=0;
  if(good) hit++;
  ok(good,'「'+q+'」→ '+want, a);
}
console.log('当たり '+hit+'／'+CASES.length);
ok(!errs.length,'JSエラーなし',errs.slice(0,2));
if(!BEFORE){
  /* 聞き取りの候補が複数あるとき、登録に当たるほうを採る */
  const alt=await p.evaluate(()=>NN_ASK._bestAlt(['産大兵の入金日は','サン太平の入金日は','さんたいへいの入金日は']));
  ok(/サン太平|さんたいへい/.test(alt),'聞き取りの候補から、登録に当たる言い方を採る',alt);
  const pr=await p.evaluate(()=>NN_ASK._sttPrompt());
  ok(pr.indexOf('サン太平レジデンス')>=0&&pr.indexOf('丸彦渡辺建設')>=0&&pr.length<260,'文字にするAIへ、登録の現場名・元請名を渡す',pr.slice(0,80));
  /* 画面で：聞き違いで決めきれない→近い名前を出す→押すとその現場で答え、その言い方を覚える→次からは迷わない */
  await p.evaluate(()=>NN_ASK.open());await p.waitForSelector('#nnAsk.on');
  await p.fill('#nnAskIn','てねまえだの入金日');await p.evaluate(()=>{ document.querySelector('#nnAskGo').click(); });
  await p.waitForFunction(()=>[...document.querySelectorAll('#nnAsk .nnAns .nnCand button')].some(b=>/手稲前田ビル/.test(b.textContent)));
  const c1=await p.evaluate(()=>({hd:document.querySelector('#nnAsk .nnAns .hd').textContent,c:[...document.querySelectorAll('#nnAsk .nnAns .nnCand button')].map(b=>b.textContent.slice(0,10))}));
  ok(/はっきり分かりませんでした/.test(c1.hd)&&c1.c.length>=1,'聞き違いで決めきれないときは、前の現場で答えず近い名前を出す',c1);
  await p.screenshot({path:process.env.SHOT||'/tmp/claude-0/s/697276946516/scratchpad/ask_weak.png'});
  await p.evaluate(()=>[...document.querySelectorAll('#nnAsk .nnAns .nnCand button')].find(b=>/^手稲前田ビル/.test(b.textContent)).click());
  await p.waitForTimeout(300);
  const c2=await p.evaluate(()=>document.querySelector('#nnAsk .nnAns .sub').textContent);
  ok(/手稲前田ビル/.test(c2),'候補を押すと、その現場で答える',c2);
  const c3=await p.evaluate(()=>{ const a=NN_ASK.answer('てねまえだの着工日'); return {bk:a.bk||'',l:localStorage.getItem('nn_ask_genba_v1')}; });
  ok(c3.bk==='J052','選んだ言い方を覚えて、次からはすぐ答える',c3);
  await p.evaluate(()=>localStorage.removeItem('nn_ask_genba_v1'));
}
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
