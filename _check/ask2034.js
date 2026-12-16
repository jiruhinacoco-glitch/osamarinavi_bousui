/* §2034 iPhoneのホーム画面アプリで「きく」が声を聞き取らない・すぐ戻る（本人のスクショ）
   ①聞き取りが聞こえない → 録音方式へ切り替えるとき、聞き取りを止めてマイクを手放させる（abort）
   ②この端末は覚えておき、次に開いたときは最初から録音方式（聞き取り・「どうぞ」を使わない）
   ③録音方式でも、話している途中の文字が入力欄に出てから、答えが出る
   ④nn_whisper.js（本物）：録りながら途中の文字（onText(t,false)）を出し、最後に確定の文字を出す
     （文字にする部品と録音は作り物：部品は cdn を差し替え、マイクは Chromium の作り物の音）
   使い方: node _check/ask2034.js [before] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';
const sh=f=>require('child_process').execSync('git show HEAD:'+f).toString();
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):''));};
const IPH='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MOCK=()=>{ window.__log=[]; window.__seen=[]; const L=x=>window.__log.push(x);
  window.SpeechRecognition=window.webkitSpeechRecognition=function(){ const r=this;
    r.start=()=>{ L('sr.start'); setTimeout(()=>{ r.onstart&&r.onstart(); setTimeout(()=>r.onend&&r.onend(),100); },30); };
    r.stop=()=>L('sr.stop'); r.abort=()=>L('sr.abort'); };
  window.NNWhisper={ ok:true, prepare:()=>{ L('w.prepare'); return Promise.resolve(); }, stop:()=>L('w.stop'),
    record:(c)=>{ L('w.record'+(c.partial?':partial':'')); setTimeout(()=>{ c.onStart&&c.onStart();
      setTimeout(()=>{ c.onText&&c.onText('さんたいへいの',false); window.__seen.push(document.querySelector('#nnAskIn').value); },100);
      setTimeout(()=>{ c.onText&&c.onText('さんたいへいのにゅうきんびは',true); c.onEnd&&c.onEnd(); },300); },30); } };
  Object.defineProperty(navigator,'standalone',{get:()=>true});
  try{ speechSynthesis.speak=u=>{ L('say:'+u.text); setTimeout(()=>u.onend&&u.onend(),50); }; }catch(_){}
  localStorage.setItem('nn_ask_spk_v1','0'); };
const lastAns=p=>p.evaluate(()=>{ const a=document.querySelector('#nnAsk .nnAns:not(.tip)'); return a?{hd:a.querySelector('.hd').textContent,sub:(a.querySelector('.sub')||{}).textContent||''}:null; });
(async()=>{
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
{ const ctx=await b.newContext({serviceWorkers:'block',userAgent:IPH,viewport:{width:390,height:800},isMobile:true,hasTouch:true});
  if(BEFORE) await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:sh('nn_ask.js')}));
  await ctx.addInitScript(MOCK); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const open=async()=>{ await p.goto('http://localhost:8899/index.html'); await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
    await p.evaluate(()=>NN_ASK.open()); await p.waitForSelector('#nnAsk.on'); await p.waitForFunction(()=>!!window.NN_YOMI_RAW); };
  await open();
  await p.click('#nnAskMic'); await p.waitForFunction(()=>/切り替えました/.test(document.querySelector('#nnAskStage').textContent),null,{timeout:8000}).catch(()=>{});
  const log1=await p.evaluate(()=>__log);
  ok(log1.includes('sr.abort'),'①聞こえない→録音方式へ切り替えるとき、聞き取りを止めてマイクを手放させる',log1);
  await open();
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:8000}).catch(()=>{});
  const log2=await p.evaluate(()=>__log), seen=await p.evaluate(()=>__seen), a=await lastAns(p);
  ok(log2[0]&&/^w\.record/.test(log2.filter(x=>x!=='w.prepare')[0]||'')&&!log2.includes('sr.start')&&!log2.includes('say:どうぞ'),'②次に開いたときは、最初から録音方式（待たない・押し直さない）',log2);
  ok(log2.includes('w.record:partial')&&seen[0]==='さんたいへいの','③録音方式でも、話している途中の文字が欄に出る',{log2,seen});
  ok(a&&/サン太平/.test(a.sub)&&/入金予定/.test(a.hd),'③言い終わると答える',a);
  ok(!errs.length,'JSエラーなし',errs.slice(0,2)); await ctx.close(); }
/* ④ nn_whisper.js 本物 */
{ const ctx=await b.newContext({serviceWorkers:'block'});
  if(BEFORE) await ctx.route('**/nn_whisper.js*',r=>r.fulfill({contentType:'application/javascript',body:sh('nn_whisper.js')}));
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:
    'export const env={}; export async function pipeline(){ return async function(pcm){ await new Promise(r=>setTimeout(r,120)); return {text:"声"+Math.round(pcm.length/1600)}; }; }'}));
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/index.html');
  await p.addScriptTag({url:'http://localhost:8899/nn_whisper.js?t='+Date.now()});
  await p.evaluate(()=>NNWhisper.prepare());
  const r=await p.evaluate(()=>new Promise(res=>{ const out=[]; NNWhisper.record({partial:true, onText:(t,f)=>out.push([t,f]), onError:e=>out.push(['err:'+e]), onEnd:()=>res(out)}); setTimeout(()=>NNWhisper.stop(),4200); }));
  const parts=r.filter(x=>x[1]===false), fin=r.filter(x=>x[1]===true);
  ok(parts.length>=2,'④録りながら途中の文字を何度か出す',r);
  ok(fin.length===1&&r[r.length-1][1]===true,'④最後に確定の文字を1回出す（途中の文字はそのあとに来ない）',r);
  const r2=await p.evaluate(()=>new Promise(res=>{ const out=[]; NNWhisper.record({onText:(t,f)=>out.push([t,f]), onEnd:()=>res(out)}); setTimeout(()=>NNWhisper.stop(),2500); }));
  ok(r2.every(x=>x[1]===true),'④partial を頼まない使い方（メモ欄の🎤）には、途中の文字を出さない',r2);
  ok(!errs.length,'④JSエラーなし',errs.slice(0,2)); await ctx.close(); }
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
