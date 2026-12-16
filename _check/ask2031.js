/* §2031 ナスタPRサイトの設計を「きく」に移した。
   ①聞き違いの直し（ひらがなの項目の言葉・番号の読み）で正しく答える
   ②iPhoneのホーム画面アプリ：🎤で録音して端末の中で文字にする（Whisper）→ 答える（キーボードへ逃げない）
   ③iPhoneのSafari：聞き取りの前に「どうぞ」／答えが出ても聞き取りを止めない（WebKit 321436）
   ④iPhoneのSafari：文字が来ないまますぐ終わった → 録音方式へ切り替え、次に押すと録音
   ⑤パソコン：今までどおり標準の聞き取りで答える
   聞き取り・録音は作り物に差し替える。使い方: node _check/ask2031.js */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';   /* before＝直す前の nn_ask.js（git の HEAD）で流す */
const OLD=BEFORE?require('child_process').execSync('git show HEAD:nn_ask.js').toString():'';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):''));};
const IPH='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
/* 作り物：聞き取り（SR）と録音（Whisper）。mode=deaf なら文字を返さずすぐ終わる */
const MOCK=(o)=>{ window.__log=[]; const L=x=>window.__log.push(x);
  if(o.sr){ window.SpeechRecognition=window.webkitSpeechRecognition=function(){ const r=this; window.__sr=r;
    r.start=()=>{ L('sr.start'); setTimeout(()=>{ r.onstart&&r.onstart();
      if(o.sr==='deaf') setTimeout(()=>r.onend&&r.onend(),100);
      else setTimeout(()=>{ const alt={transcript:o.text}; const res=[Object.assign([alt],{isFinal:true,length:1,0:alt})]; r.onresult&&r.onresult({resultIndex:0,results:res}); },150); },30); };
    r.stop=()=>L('sr.stop'); r.abort=()=>L('sr.abort'); }; }
  else { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; }
  window.NNWhisper={ ok:true, prepare:()=>{ L('w.prepare'); return Promise.resolve(); }, stop:()=>L('w.stop'),
    record:(c)=>{ L('w.record'); setTimeout(()=>{ c.onStart&&c.onStart(); setTimeout(()=>{ c.onText&&c.onText(o.wtext,true); c.onEnd&&c.onEnd(); },150); },30); } };
  if(o.standalone) Object.defineProperty(navigator,'standalone',{get:()=>true});
  try{ const sp=speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak=u=>{ L('say:'+u.text); setTimeout(()=>u.onend&&u.onend(),50); }; }catch(_){}
  localStorage.setItem('nn_ask_spk_v1','0'); };
async function page(b,o){ const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},o.iphone?{userAgent:IPH,viewport:{width:390,height:800},isMobile:true,hasTouch:true}:{viewport:{width:1200,height:800}}));
  if(BEFORE) await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:OLD}));
  await ctx.addInitScript(MOCK,o); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/index.html'); await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
  await p.evaluate(()=>NN_ASK.open()); await p.waitForSelector('#nnAsk.on'); await p.waitForFunction(()=>!!window.NN_YOMI_RAW);
  return {p,ctx,errs}; }
const lastAns=p=>p.evaluate(()=>{ const a=document.querySelector('#nnAsk .nnAns:not(.tip)'); return a?{q:(a.querySelector('.q')||{}).textContent||'',hd:a.querySelector('.hd').textContent,sub:(a.querySelector('.sub')||{}).textContent||''}:null; });
(async()=>{const b=await chromium.launch();
/* ① 聞き違いの直し */
{ const {p,ctx}=await page(b,{sr:'ok',text:''});
  const C=[['さんたいへいのにゅうきんびは','J051',/入金予定/],['はっさむあぱーとのちゃっこうは','J053',/着工/],['ジェイゼロゴイチのうけおいきんがく','J051',/¥/],
           ['じぇいぜろごにのじゅうしょ','J052',/札幌市/],['北王リビングのでんわ',null,/北王リビングサービス/],['まるひこ渡辺のげんば',null,/丸彦渡辺建設の現場/]];
  for(const [q,bk,re] of C){ const a=await p.evaluate(q=>{const a=NN_ASK.answer(q);return {bk:a.bk||'',hd:a.head,sub:a.sub||''};},q);
    ok((bk?a.bk===bk:true)&&re.test(a.hd+' '+a.sub),'①「'+q+'」',a); }
  ok(await p.evaluate(()=>NN_ASK._fixHeard('ジェイナナシチハチ'))==='J778','①番号の読み「ナナシチハチ」→778（シチを4にしない）');
  await ctx.close(); }
/* ② iPhone のホーム画面アプリ */
{ const {p,ctx,errs}=await page(b,{iphone:1,standalone:1,sr:'ok',text:'ignored',wtext:'はっさむアパートの完成予定'});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const a=await lastAns(p), log=await p.evaluate(()=>__log);
  ok(log.includes('w.record')&&!log.includes('sr.start'),'②ホーム画面アプリ：🎤で録音（Whisper）。標準の聞き取りは使わない',log);
  ok(a&&/発寒アパート/.test(a.sub),'②録音した文字で、そのまま答える',a);
  ok(log.includes('w.prepare'),'②開いたときに、文字にする部品の準備を始める');
  ok(!errs.length,'②JSエラーなし',errs.slice(0,2)); await ctx.close(); }
/* ③ iPhone の Safari（標準の聞き取りが使える） */
{ const {p,ctx}=await page(b,{iphone:1,sr:'ok',text:'さんたいへいのにゅうきんびは'});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const a=await lastAns(p), log=await p.evaluate(()=>__log);
  const iSay=log.indexOf('say:どうぞ'), iStart=log.indexOf('sr.start');
  ok(iSay>=0&&iStart>iSay,'③聞き取りの前に「どうぞ」と言う',log);
  ok(a&&/サン太平/.test(a.sub)&&/入金予定/.test(a.hd),'③聞き取った文字で答える',a);
  ok(!log.includes('sr.abort')&&!log.includes('sr.stop'),'③iPhoneは聞き取りを途中で止めない（止めると次から文字にならない）',log);
  await ctx.close(); }
/* ④ iPhone の Safari：聞こえなくなった */
{ const {p,ctx}=await page(b,{iphone:1,sr:'deaf',text:'',wtext:'とんでんテナントビルの見積金額'});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>/切り替えました/.test(document.querySelector('#nnAskStage').textContent),null,{timeout:8000}).catch(()=>{});
  const st=await p.evaluate(()=>document.querySelector('#nnAskStage').textContent.replace(/\s+/g,' ').slice(0,80));
  ok(/録音して文字にする方式に切り替えました/.test(st),'④文字が来ないまますぐ終わった→録音方式へ切り替えを知らせる',st);
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const a=await lastAns(p), log=await p.evaluate(()=>__log);
  ok(log.filter(x=>x==='sr.start').length===1&&log.includes('w.record'),'④次に押すと録音で聞く',log);
  ok(a&&/屯田テナントビル/.test(a.sub),'④録音した文字で答える',a);
  await ctx.close(); }
/* ⑤ パソコン */
{ const {p,ctx}=await page(b,{sr:'ok',text:'北翁リビングの現場'});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const a=await lastAns(p), log=await p.evaluate(()=>__log);
  ok(a&&/北王リビングサービスの現場/.test(a.hd)&&!log.includes('say:どうぞ')&&!log.includes('w.record'),'⑤パソコンは今までどおり（どうぞ・録音なし）で答える',{a,log});
  await ctx.close(); }
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
