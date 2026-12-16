/* ============================================================
   声で入れる（🎤ボタン）  2026-12-15a（§2029）
   本人「音声機能、納まりナビでも使えそう」「この機能軽く足してみて」
   ・まずは「失敗したときの害が小さい」文字のメモ欄だけ（寸法・数量の欄には付けない）。
     現場記録帳：人工（日報）のメモ／写真のメモ／うまくいかなかったこと・次回の課題／手戻り・特記メモ
   ・欄の右はしに🎤。押すと聞き取り開始（赤くなる）、もう一度押すと止める。話した文は欄の今の字の後ろに足す（消さない）。
   ・聞き違いの直し：「収まり」→「納まり」など（NN_VOICE_FIX に足せば増やせる）。
   ・iPhone で聞き取りがすぐ終わるときは、押している間は自動でつなぎ直す（止めるのは本人が押したときだけ）。
   ・声の聞き取りに対応していない端末では🎤を押すと「キーボードのマイクを使って」と出す。
   ・欄を包む入れ物（.nnVoW）は、元の欄の幅の決まり（flex・min-width）を写して並びを崩さない。
   ★2026-12-16c（§2032）本人「メモ欄の🎤にも同じ仕組みを入れて」＝「きく」と同じく、ナスタPRサイトの設計（§2031）を入れた：
   ・iPhone のホーム画面アプリ・聞き取りの無い端末＝録音して端末の中で文字にする（nn_whisper.js）。もう一度押すと録音をやめて文字にする。
   ・iPhone の Safari＝聞く前に「どうぞ」／毎回新しい聞き取り／途中で止めない（止めると Safari を閉じるまで文字にならない・WebKit 321436）。
     文字が来ないまますぐ終わった・8秒何も来ない＝聞こえなくなった → 録音方式へ切り替え、次に押すと録音。
   ・パソコン・Android は今までどおり（続けて聞き、押すと止める）。
   ============================================================ */
(function(){
'use strict';
if(window.__nnVoice) return; window.__nnVoice=1;
var SEL=window.NN_VOICE_SEL||'#j_m, #nnPhM .mm, #nnMtNg, #nnMtNx, #f_tb';
var FIX=window.NN_VOICE_FIX||[
  [/収まり/g,'納まり'],[/収める/g,'納める'],[/治まり/g,'納まり'],
  [/立ち上がり/g,'立上り'],[/増し貼り/g,'増し張り'],[/増貼り/g,'増張り'],
  [/ウレタン ?(\d) ?層目/g,'ウレタン$1層目'],[/。。+/g,'。']
];
function SR(){ return window.SpeechRecognition||window.webkitSpeechRecognition||null; }
function fix(s){ s=String(s||''); FIX.forEach(function(f){ s=s.replace(f[0],f[1]); }); return s.trim(); }
function say(m){ if(typeof window.toast==='function') window.toast(m); else alert(m); }
function isIOS(){ try{ var p=navigator.platform||'', u=navigator.userAgent||'';
  return /iPad|iPhone|iPod/.test(p) || /iPhone|iPad|iPod/.test(u) || (/Mac/.test(p) && (navigator.maxTouchPoints||0) > 1); }catch(_){ return false; } }
function isStandalone(){ try{ return navigator.standalone===true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }catch(_){ return false; } }
/* 録音して文字にする部品（小さい。文字にする本体は初めて使うときだけ読み込む）。押した瞬間に録音を始めるため、先に読んでおく */
function wOk(){ return !!(window.NNWhisper && NNWhisper.ok); }
(function(){ if(window.NNWhisper||document.getElementById('nnAskWh')) return;
  var sc=document.createElement('script'); sc.id='nnAskWh'; sc.src='./nn_whisper.js?v=2026-12-16b'; document.head.appendChild(sc); })();
var useW=false;   /* 一度「聞こえなくなった」iPhone は、そのあと録音方式 */
function cue(go){
  var ss=window.speechSynthesis, U=window.SpeechSynthesisUtterance, done=false;
  function g(){ if(done) return; done=true; setTimeout(go,400); }
  if(!ss||!U){ g(); return; }
  try{ ss.cancel(); var u=new U('どうぞ'); u.lang='ja-JP'; u.rate=1.1; u.onend=g; u.onerror=g; ss.speak(u); }catch(_){ g(); }
  setTimeout(g,3000);
}

var css=''
 +'.nnVoW{position:relative;display:flex;align-items:stretch;min-width:0;box-sizing:border-box;}'
 +'.nnVoW>input,.nnVoW>textarea{flex:1 1 auto !important;width:100% !important;min-width:0 !important;padding-right:38px !important;box-sizing:border-box;}'
 +'.nnVoW>.nnVoB{position:absolute !important;right:4px;top:50%;transform:translateY(-50%);width:30px !important;height:30px !important;padding:0 !important;margin:0 !important;border:2px solid #1c6b3c !important;'
 +'border-radius:6px !important;background:#fff !important;color:#1c6b3c;display:flex;align-items:center;justify-content:center;cursor:pointer;'
 +'box-shadow:0 2px 0 #1c6b3c !important;flex:none !important;min-width:0 !important;filter:none !important;z-index:2;-webkit-tap-highlight-color:transparent;}'
 +'.nnVoW>textarea+.nnVoB{top:4px;transform:none;}'
 +'.nnVoW>.nnVoB svg{width:16px;height:16px;display:block;}'
 +'.nnVoW>.nnVoB.on{background:#d33 !important;border-color:#8a1b1b !important;color:#fff;box-shadow:0 2px 0 #8a1b1b !important;}'
 +'.nnVoW>.nnVoB.wait{background:#f5c400 !important;border-color:#8a6d00 !important;color:#3a2e00;box-shadow:0 2px 0 #8a6d00 !important;}';   /* 文字にしている間（黄） */
var st=document.createElement('style'); st.id='nnVoiceCss'; st.textContent=css; document.head.appendChild(st);

var MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
 +'<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>';

function wrap(el){
  if(el.__nnVo||el.disabled||el.readOnly) return; el.__nnVo=1;
  var cs=getComputedStyle(el), w=document.createElement('span');
  w.className='nnVoW';
  w.style.flex=cs.flex; w.style.minWidth=cs.minWidth;
  if(cs.display==='block'||el.tagName==='TEXTAREA'||cs.width==='100%') w.style.width='100%';
  el.parentNode.insertBefore(w,el); w.appendChild(el);
  var b=document.createElement('button'); b.type='button'; b.className='nnVoB'; b.title='声で入れる'; b.setAttribute('aria-label','声で入れる'); b.innerHTML=MIC;
  b.addEventListener('pointerdown',function(e){ e.preventDefault(); });   /* 欄のフォーカスを奪わない（キーボードを閉じない） */
  b.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); toggle(el,b); });
  w.appendChild(b);
}

var cur=null;   /* {el,b,rec,want,base,mode} mode: sr（聞き取り）／w（録音） */
function put(c,tmp){
  var add=fix(c.fin+tmp), sep=(c.base&&add&&!/[\s、。]$/.test(c.base))?'　':'';
  var v=c.base+(add?sep+add:''), mx=+c.el.getAttribute('maxlength')||0;
  if(mx>0&&v.length>mx) v=v.slice(0,mx);
  c.el.value=v; try{ c.el.dispatchEvent(new Event('input',{bubbles:true})); }catch(_){}
}
function stop(){ if(!cur) return; var c=cur; cur=null; c.want=false; c.b.classList.remove('on');
  if(c.nr) clearTimeout(c.nr);
  if(c.mode==='w'){ try{ NNWhisper.stop(); }catch(_){} }           /* 録音：やめて文字にする（届いた文字は onText で入る） */
  else{ try{ if(c.rec){ c.rec.onresult=null; c.rec.onerror=null; c.rec.onend=null; } }catch(_){}
    if(!c.ios){ try{ c.rec.stop(); }catch(_){} } }                 /* iPhone は止めない（受け取りだけやめる） */
  try{ c.el.dispatchEvent(new Event('change',{bubbles:true})); }catch(_){} }
/* 録音して端末の中で文字にする */
function startW(el,b){
  var c={el:el,b:b,want:true,base:el.value,fin:'',mode:'w'}, err='', told=false;
  cur=c; b.classList.add('on');
  NNWhisper.record({
    onStart:function(){},
    onStatus:function(m){ if(!m) return;
      if(/準備中/.test(m)&&!told){ told=true; say('音声の準備中です（初めの1回だけ）。少しお待ちください'); }
      if(/文字にしています|準備中/.test(m)){ b.classList.remove('on'); b.classList.add('wait'); } },   /* 黄＝文字にしている */
    onText:function(t){ c.fin=String(t||''); put(c,''); try{ el.dispatchEvent(new Event('change',{bubbles:true})); }catch(_){} },
    onError:function(code){ err=(code==='not-allowed')?'マイクの使用が許可されていません（設定で許可してください）':code==='no-speech'?'声が聞こえませんでした。もう一度押して話してください'
      :code==='no-audio'?'マイクの音が届きませんでした。もう一度押してください':code==='whisper-failed'?'文字にできませんでした。電波の良いところで、もう一度押してください':'聞き取れませんでした。もう一度押してください'; },
    onEnd:function(){ b.classList.remove('on'); b.classList.remove('wait'); if(cur===c) cur=null; if(err) say(err); }
  });
}
function toggle(el,b){
  if(cur&&cur.el===el){ stop(); return; }
  if(b.classList.contains('wait')) return;                          /* 文字にしている最中 */
  stop();
  var R=SR(), ios=isIOS();
  if(!R || (ios&&isStandalone()) || (useW&&wOk())){
    if(wOk()){ useW=useW||!R||(ios&&isStandalone()); startW(el,b); return; }
    say('この端末は声の聞き取りに対応していません。キーボードのマイクを使ってください'); return; }
  var c={el:el,b:b,want:true,base:el.value,fin:'',mode:'sr',ios:ios}, rec=new R(), heard=false, t0=0;
  rec.lang='ja-JP'; rec.interimResults=true; rec.continuous=!ios; rec.maxAlternatives=1;
  var deaf=function(){ if(cur!==c) return; stop();
    if(wOk()){ useW=true; try{ NNWhisper.prepare().catch(function(){}); }catch(_){} say('聞き取れませんでした。録音して文字にする方式に切り替えました。もう一度🎤を押して話してください'); }
    else say('聞き取れませんでした。キーボードのマイクを使ってください'); };
  rec.onresult=function(ev){ heard=true; if(c.nr){ clearTimeout(c.nr); c.nr=0; }
    var tmp=''; for(var i=ev.resultIndex;i<ev.results.length;i++){ var r=ev.results[i]; if(r.isFinal) c.fin+=r[0].transcript; else tmp+=r[0].transcript; } put(c,tmp); };
  rec.onerror=function(ev){ var e=ev&&ev.error;
    if(ios&&!heard&&wOk()&&e!=='aborted'){ deaf(); return; }
    if(e==='not-allowed'||e==='service-not-allowed'){ c.want=false; say('マイクの使用が許可されていません（設定で許可してください）'); }
    else if(e==='audio-capture'){ c.want=false; say('マイクが見つかりません'); } };
  rec.onend=function(){
    if(cur!==c) return;
    if(ios){ if(!heard&&t0&&Date.now()-t0<3000&&wOk()){ deaf(); return; }
      put(c,''); stop(); return; }                                    /* iPhone：1回聞いたら終わり（つなぎ直さない） */
    if(c.want){ /* パソコン・Android：区切りで止まったら、今までの分を土台にしてつなぎ直す */
      put(c,''); c.base=el.value; c.fin='';
      try{ rec.start(); return; }catch(_){}
    }
    stop();
  };
  c.rec=rec; cur=c; b.classList.add('on');
  var go=function(){ if(cur!==c) return; t0=Date.now();
    try{ rec.start(); }catch(_){ stop(); say('声の聞き取りを始められませんでした'); return; }
    if(ios) c.nr=setTimeout(function(){ if(!heard) deaf(); }, 8000); };   /* iPhone：8秒何も来ない＝聞こえなくなった */
  /* iPhone：聞く前に短い声（「どうぞ」）を流し、言い終わってから始める（2回目以降も文字になる） */
  if(ios) cue(go); else go();
}
window.nnVoiceStop=stop;

function scan(root){ try{ (root.querySelectorAll?root:document).querySelectorAll(SEL).forEach(wrap); if(root.matches&&root.matches(SEL)) wrap(root); }catch(_){} }
var pend=false;
new MutationObserver(function(){ if(pend) return; pend=true; requestAnimationFrame(function(){ pend=false; scan(document);
  if(cur&&!document.contains(cur.el)) stop(); }); }).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ scan(document); }); else scan(document);
})();
