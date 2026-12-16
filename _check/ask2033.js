/* §2033 「きく」の🎤：話している途中から、その場で文字が出る（ナスタPRサイトと同じ）
   ①iPhoneのホーム画面アプリでも、まず標準の聞き取りを使う（録音方式にしない）
   ②話している途中の文字が、言い終わる前に画面（舞台・入力欄）に出る
   ③言い終わったら、その文字で答える
   ④ホーム画面アプリで聞こえない端末は、録音方式へ切り替える（次に押すと録音）
   聞き取り・録音は作り物。使い方: node _check/ask2033.js [before] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';
const OLD=BEFORE?require('child_process').execSync('git show HEAD:nn_ask.js').toString():'';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):''));};
const IPH='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MOCK=(o)=>{ window.__log=[]; window.__seen=[]; const L=x=>window.__log.push(x);
  window.SpeechRecognition=window.webkitSpeechRecognition=function(){ const r=this;
    r.start=()=>{ L('sr.start'); setTimeout(()=>{ r.onstart&&r.onstart();
      if(o.deaf){ setTimeout(()=>r.onend&&r.onend(),100); return; }
      const steps=['さん','さんたいへい','さんたいへいのにゅうきん'];
      steps.forEach((t,i)=>setTimeout(()=>{ const alt={transcript:t}; r.onresult&&r.onresult({resultIndex:0,results:[Object.assign([alt],{isFinal:false,length:1})]});
        const inp=document.querySelector('#nnAskIn'), st=document.querySelector('#nnAskLive'); window.__seen.push({inp:inp&&inp.value, st:!!st&&/聞いています/.test(st.textContent)&&inp.classList.contains('live')}); },120*(i+1)));
      setTimeout(()=>{ const alt={transcript:'さんたいへいのにゅうきんびは'}; r.onresult&&r.onresult({resultIndex:0,results:[Object.assign([alt],{isFinal:true,length:1})]}); },120*4+100); },30); };
    r.stop=()=>L('sr.stop'); r.abort=()=>L('sr.abort'); };
  window.NNWhisper={ ok:true, prepare:()=>{ L('w.prepare'); return Promise.resolve(); }, stop:()=>L('w.stop'),
    record:(c)=>{ L('w.record'); setTimeout(()=>{ c.onStart&&c.onStart(); setTimeout(()=>{ c.onText&&c.onText('はっさむアパートの完成予定',true); c.onEnd&&c.onEnd(); },150); },30); } };
  Object.defineProperty(navigator,'standalone',{get:()=>true});
  try{ speechSynthesis.speak=u=>{ L('say:'+u.text); setTimeout(()=>u.onend&&u.onend(),50); }; }catch(_){}
  localStorage.setItem('nn_ask_spk_v1','0'); };
async function page(b,o){ const ctx=await b.newContext({serviceWorkers:'block',userAgent:IPH,viewport:{width:390,height:800},isMobile:true,hasTouch:true});
  if(BEFORE) await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:OLD}));
  await ctx.addInitScript(MOCK,o); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/index.html'); await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
  await p.evaluate(()=>NN_ASK.open()); await p.waitForSelector('#nnAsk.on'); await p.waitForFunction(()=>!!window.NN_YOMI_RAW);
  return {p,ctx,errs}; }
const lastAns=p=>p.evaluate(()=>{ const a=document.querySelector('#nnAsk .nnAns:not(.tip)'); return a?{hd:a.querySelector('.hd').textContent,sub:(a.querySelector('.sub')||{}).textContent||''}:null; });
(async()=>{const b=await chromium.launch();
{ const {p,ctx,errs}=await page(b,{});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const log=await p.evaluate(()=>__log), seen=await p.evaluate(()=>__seen), a=await lastAns(p);
  ok(log.includes('sr.start')&&!log.includes('w.record'),'①ホーム画面アプリでも標準の聞き取りを使う（録音方式にしない）',log);
  ok(seen.length===3&&seen.every((x,i)=>x.st),'②話している途中は「聞いています」と出て、入力欄が聞き取り中の色になる',seen);
  ok(seen.length===3&&seen[1].inp==='さんたいへい'&&seen[2].inp==='さんたいへいの入金','②話している途中の文字が、その場で入力欄に出る（聞き違いの直しもその場で：にゅうきん→入金）',seen);
  ok(a&&/サン太平/.test(a.sub)&&/入金予定/.test(a.hd),'③言い終わったら、その文字で答える',a);
  ok(!errs.length,'JSエラーなし',errs.slice(0,2)); await ctx.close(); }
{ const {p,ctx}=await page(b,{deaf:1});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>/切り替えました/.test(document.querySelector('#nnAskStage').textContent),null,{timeout:8000}).catch(()=>{});
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const a=await lastAns(p), log=await p.evaluate(()=>__log);
  ok(log.includes('w.record')&&a&&/発寒アパート/.test(a.sub),'④聞こえない端末は録音方式へ切り替え、次に押すと録音で答える',{log,a});
  await ctx.close(); }
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
