/* ============================================================
   §1886 できた絵の「送る・保管・現場登録」（納まり資料作成 shisaku_sekou.html と 寸法写真作成 camera.html が共通で使う）
   ------------------------------------------------------------
   本人：「いきなり現地で納まりの話をして、保存するときにまだ現場登録していない、となる。未登録の物件としての保存フォルダが要る」
        「保管済み何件・現場登録済み何件、が分かるように。寸法写真作成も同じに」
   ・置き場は図面・積算の現場写真と同じ nn_zumen_photos_v1（nn_photos.js＝IndexedDB）。1枚＝{d,t,code,bukken,w,h,memo}
       memo＝'納まり資料'／'寸法写真'（どちらの道具で作ったか）
       code＝''        … 保管済み（物件はまだ決めていない）
       code＝物件コード … 現場登録済み（現場記録帳のその物件の「写真」タブに出る。記録帳は code が合う物だけ読む）
   ・送る：共有画面へ**ファイルだけ**渡す（文字も渡すと LINE が全部失敗する＝§673）。
     共有画面は「押した直後」でないと開かないので、ファイルは先に作っておく。
   ・一覧は1つの枠だけをスクロールさせる（1行ごとに overflow を作らない＝§123）
   使い方：nnHokan.open({kind:'giji'|'dim', make:function(){ return {d:dataURL,w:幅,h:高さ}; }})  … make なしは一覧から開く
           nnHokan.counts(kind) → Promise<{hokan,toroku}>／nnHokan.badge(要素,kind)
   ============================================================ */
(function(){ 'use strict';
if(window.nnHokan) return;
var NS='nn_zumen_photos_v1', LB={giji:'納まり資料', dim:'寸法写真'};
var ST={kind:'giji', cur:null, file:null, savedId:'', list:[], tab:0, pick:'', pfile:null, bk:null, onchg:[]};
function $(id){ return document.getElementById(id); }
function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function z2(n){ return ('0'+n).slice(-2); }
function stamp(t){ var d=new Date(t||Date.now()); return ''+d.getFullYear()+z2(d.getMonth()+1)+z2(d.getDate())+z2(d.getHours())+z2(d.getMinutes()); }
function day(t){ var d=new Date(t); return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' '+d.getHours()+':'+z2(d.getMinutes()); }
function addJs(src,ok){ return new Promise(function(res){ if(ok()){ res(true); return; } var sc=document.createElement('script'); sc.src=src; sc.onload=function(){ res(!!ok()); }; sc.onerror=function(){ res(false); }; document.head.appendChild(sc); }); }
function photos(){ return addJs('./nn_photos.js',function(){ return !!window.nnPhotos; }); }
/* ---------- 置き場の読み書き ---------- */
function isRec(k,v){ return !!v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.d==='string'&&/^data:image\//.test(v.d)&&/^[A-Za-z0-9]+$/.test(k); }
function all(kind){ return photos().then(function(ok){ if(!ok) return []; return window.nnPhotos.load(NS).then(function(m){ var a=[]; Object.keys(m||{}).forEach(function(k){ var v=m[k]; if(isRec(k,v)&&v.memo===LB[kind]) a.push({id:k,d:v.d,t:+v.t||0,code:String(v.code||''),bukken:String(v.bukken||''),w:+v.w||0,h:+v.h||0,men:menOf(v.men)}); });
    a.sort(function(x,y){ return y.t-x.t||(x.id<y.id?-1:1); }); return a; }); }).catch(function(){ return []; }); }
function counts(kind){ return all(kind).then(function(a){ var n=0; a.forEach(function(x){ if(x.code) n++; }); return {hokan:a.length-n, toroku:n}; }); }
/* ★nnPhotos.load は1回読んだ結果を覚えて使い回す（同じ入れ物を返す）。書いた・消したあとは、その入れ物も自分で合わせる（合わせないと件数が古いまま） */
function menOf(m){ if(!m||typeof m!=='object') return null; var f=+m.f, u=+m.u, n=Math.round(+m.n); if(!(n>0)||!isFinite(f)||!isFinite(u)||f<0||u<0) return null; return {f:f,u:u,n:n}; }
function put(kind,id,img,code,name,t){ return photos().then(function(ok){ if(!ok) return false; var v={d:img.d,t:t||Date.now(),code:code||'',bukken:name||'',w:img.w||0,h:img.h||0,memo:LB[kind]}; var mn=menOf(img.men); if(mn) v.men=mn;   /* ★§1911 寸法写真の面積（平場・立上り）も一緒に残す */
    return window.nnPhotos.put(NS,id,v).then(function(r){ if(!r) return false; return window.nnPhotos.load(NS).then(function(m){ if(m) m[id]=v; return true; }); }); }).catch(function(){ return false; }); }
function del(id){ return photos().then(function(ok){ if(!ok) return false; return window.nnPhotos.del(NS,[id]).then(function(r){ if(!r) return false; return window.nnPhotos.load(NS).then(function(m){ if(m) delete m[id]; return true; }); }); }).catch(function(){ return false; }); }
function newId(){ return 'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function fileOf(d,t,kind){ return fetch(d).then(function(r){ return r.blob(); }).then(function(b){ return new File([b],LB[kind]+'_'+stamp(t)+'.jpg',{type:'image/jpeg'}); }).catch(function(){ return null; }); }
/* 記録帳の物件：もとの一覧（bukken_list.js）＋この端末で足した・直した・消した分（nn_kirokucho_props_v1）。コードの無い物件は記録帳の写真に出せないので外す */
function bukken(){ var ver=''; try{ ver=(typeof NN_VER!=='undefined')?NN_VER:''; }catch(_){ }
  return addJs('./bukken_list.js?v='+encodeURIComponent(ver),function(){ return Array.isArray(window.NN_BUKKEN); }).then(function(){
    var B=(Array.isArray(window.NN_BUKKEN)?window.NN_BUKKEN:[]).map(function(b){ return {code:String(b.code||''),pid:+b.pid,name:String(b.name||'')}; });
    try{ var d=JSON.parse(localStorage.getItem('nn_kirokucho_props_v1')||'null'); if(d&&typeof d==='object'&&!Array.isArray(d)){
      var rd=function(t){ try{ var q=typeof t==='string'?JSON.parse(t):t; return (q&&typeof q==='object'&&!Array.isArray(q))?q:null; }catch(e){ return null; } }, dl={};
      (Array.isArray(d.del)?d.del:[]).forEach(function(x){ dl[+x]=1; }); B=B.filter(function(b){ return !dl[b.pid]; });
      if(d.edit&&typeof d.edit==='object') Object.keys(d.edit).forEach(function(k){ var q=rd(d.edit[k]); B.forEach(function(b){ if(q&&q.name&&b.pid===+k) b.name=String(q.name); }); });
      (Array.isArray(d.add)?d.add:[]).forEach(function(t){ var q=rd(t); if(!q||!q.id||!q.name||dl[+q.id]) return; var code=String(q.code||''); if(B.some(function(b){ return b.code===code; })) return; B.unshift({code:code,pid:+q.id,name:String(q.name)}); }); } }catch(_){ }
    ST.bk=B.filter(function(b){ return b.code&&b.name; }); return ST.bk; }); }
/* ---------- 画面 ---------- */
var CSS='#ov{position:fixed;inset:0;z-index:100060;background:rgba(11,31,20,.72);display:flex;align-items:center;justify-content:center;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);font-family:"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif;}'
+'#ov[hidden]{display:none;}'
+'#ovb{box-sizing:border-box;background:#f3efdd;border:2px solid #124a28;border-radius:4px;padding:8px 10px;width:min(94%,460px);max-height:96%;display:flex;flex-direction:column;gap:5px;color:#222826;text-align:left;}'
+'#ovb *{box-sizing:border-box;}#ovb [hidden]{display:none !important;}'
+'#ovb .hr{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:30px;flex:none;}'
+'#ovT{font-size:14px;font-weight:900;color:#124a28;flex:1;min-width:0;}'
+'#ovb .hb{font:inherit;font-weight:800;font-size:13px;height:30px;padding:0 9px;border:1.5px solid #124a28;border-radius:4px;color:#1c6b3c;background:linear-gradient(#fff,#e3f3e8);box-shadow:0 2px 0 #124a28;white-space:nowrap;cursor:pointer;}'
+'#ovb .hb.y{color:#3a2400;border-color:#7a5200;background:linear-gradient(#ffe36a,#ffc800);box-shadow:0 2px 0 #7a5200;}'
+'#ovb .hb.r{color:#a01010;border-color:#a01010;background:linear-gradient(#fff,#fbe6e2);box-shadow:0 2px 0 #7a1010;}'
+'#ovb .hb:disabled{opacity:.45;}'
+'#ovb .hb:active{transform:translateY(2px);box-shadow:none;}'
+'#ovI{display:block;max-width:100%;max-height:34vh;margin:0 auto;border:1.5px solid #124a28;background:#fff;flex:0 1 auto;min-height:0;object-fit:contain;}'
+'#sBk{flex:1;min-width:0;height:30px;font:inherit;font-size:13px;font-weight:700;border:1.5px solid #124a28;border-radius:4px;background:#fff;color:#222826;}'
+'#ovM{min-height:18px;font-size:12px;font-weight:700;color:#124a28;line-height:1.4;flex:none;}#ovM.ng{color:#a01010;}'
+'#ovC{font:inherit;font-size:12.5px;font-weight:900;color:#124a28;background:#fff;border:1.5px solid #124a28;border-radius:4px;height:30px;padding:0 8px;flex:1;min-width:0;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
+'#ovTab{display:flex;gap:4px;flex:none;}#ovTab button{flex:1;min-width:0;font:inherit;font-size:12.5px;font-weight:900;height:32px;border:1.5px solid #124a28;border-radius:4px;background:#fff;color:#124a28;cursor:pointer;white-space:nowrap;}'
+'#ovTab button.on{background:#ff8a00;color:#fff;border-color:#7a3c00;}'
+'#ovL{flex:1 1 auto;min-height:90px;overflow-y:auto;-webkit-overflow-scrolling:touch;border:1.5px solid #124a28;border-radius:4px;background:#fff;}'
+'#ovL .it{display:flex;align-items:center;gap:8px;padding:5px 6px;border-bottom:1px solid #d5ddd2;cursor:pointer;}'
+'#ovL .it.on{background:#ffe9a8;outline:2px solid #ff8a00;outline-offset:-2px;}'
+'#ovL .it img{width:64px;height:48px;object-fit:cover;border:1px solid #124a28;flex:none;background:#eee;}'
+'#ovL .it b{display:block;font-size:12.5px;line-height:1.35;color:#222826;word-break:break-all;}#ovL .it small{display:block;font-size:11px;color:#5b6b5e;font-weight:700;}'
+'#ovL .no{padding:14px 8px;font-size:12.5px;font-weight:700;color:#5b6b5e;text-align:center;line-height:1.6;}';
function build(){ if($('ov')) return; var st=document.createElement('style'); st.id='nn-hokan-css'; st.textContent=CSS; document.head.appendChild(st);
  var o=document.createElement('div'); o.id='ov'; o.hidden=true;
  o.innerHTML='<div id="ovb"><div class="hr"><b id="ovT"></b><button type="button" class="hb" id="bOvX">とじる</button></div>'
   +'<div id="ovA"><img id="ovI" alt=""></div>'
   +'<div id="ovTab" hidden><button type="button" data-t="0"></button><button type="button" data-t="1"></button></div><div id="ovL" hidden></div>'
   +'<div class="hr" id="ovR1"><button type="button" class="hb y" id="bShare">LINE・メールで送る</button><button type="button" class="hb y" id="bHold">保管する（物件はあとで）</button><button type="button" class="hb r" id="bHkDel" hidden>消す</button></div>'
   +'<div class="hr"><select id="sBk"><option value="">記録帳の物件を選ぶ</option></select><button type="button" class="hb y" id="bKeep">記録帳に残す</button></div>'
   +'<div id="ovM"></div>'
   +'<div class="hr"><button type="button" id="ovC"></button><button type="button" class="hb" id="bHkBack" hidden>◀ 絵にもどる</button></div></div>';
  document.body.appendChild(o);
  $('bOvX').onclick=close; $('bShare').onclick=share; $('bHold').onclick=function(){ keep(''); }; $('bKeep').onclick=function(){ keep($('sBk').value||null); };
  $('ovC').onclick=function(){ view(true); }; $('bHkBack').onclick=function(){ view(false); }; $('bHkDel').onclick=remove;
  $('ovTab').addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; ST.tab=+b.dataset.t; ST.pick=''; ST.pfile=null; paint(); });
  $('ovL').addEventListener('click',function(e){ var it=e.target.closest('.it'); if(!it) return; pickRow(it.dataset.id); }); }
function msg(t,ng){ var e=$('ovM'); e.textContent=t||''; e.className=ng?'ng':''; }
function close(){ var o=$('ov'); if(o) o.hidden=true; }
var LIST=false;
function view(list){ LIST=!!list; ST.pick=''; ST.pfile=null; msg(''); paint(); }
function rows(){ return ST.list.filter(function(x){ return ST.tab?!!x.code:!x.code; }); }
function paint(){ var L=LIST, n1=0; ST.list.forEach(function(x){ if(x.code) n1++; }); var n0=ST.list.length-n1, lb=LB[ST.kind];
  $('ovT').textContent=L?(lb+'の保管'):('できた絵を送る・残す');
  $('ovA').hidden=L; $('ovTab').hidden=!L; $('ovL').hidden=!L; $('bHold').hidden=L; $('bHkDel').hidden=!L; $('ovC').hidden=L; $('bHkBack').hidden=!L||!ST.cur;
  $('ovC').textContent='保管済み '+n0+'件／現場登録済み '+n1+'件　▶ 一覧';
  var tb=$('ovTab').querySelectorAll('button'); tb[0].textContent='保管済み '+n0+'件'; tb[1].textContent='現場登録済み '+n1+'件'; tb[0].className=ST.tab?'':'on'; tb[1].className=ST.tab?'on':'';
  $('bKeep').textContent=L?(ST.tab?'物件を変える':'この物件に登録'):'記録帳に残す';
  if(L){ var R=rows(), on=!!ST.pick; $('bShare').disabled=!on; $('bHkDel').disabled=!on; $('bKeep').disabled=!on;
    $('ovL').innerHTML=R.length?R.map(function(x){ return '<div class="it'+(x.id===ST.pick?' on':'')+'" data-id="'+x.id+'"><img alt="" src="'+x.d+'"><div><b>'+(x.code?esc(x.bukken||x.code):'物件はまだ決めていません')+'</b><small>'+day(x.t)+'</small></div></div>'; }).join('')
      :'<div class="no">'+(ST.tab?'現場登録済みの'+lb+'は、まだありません。':'保管済みの'+lb+'は、まだありません。<br>物件が決まっていなくても、ここに取っておけます。')+'</div>'; }
  else { $('bShare').disabled=false; $('bKeep').disabled=false; }
  ST.onchg.forEach(function(f){ try{ f({hokan:n0,toroku:n1}); }catch(_){ } }); }
function pickRow(id){ ST.pick=id; ST.pfile=null; var x=null; ST.list.forEach(function(v){ if(v.id===id) x=v; }); if(x){ $('sBk').value=x.code||''; if($('sBk').value!==(x.code||'')) $('sBk').value=''; fileOf(x.d,x.t,ST.kind).then(function(f){ if(ST.pick===id) ST.pfile=f; }); } msg(''); paint(); }
function reload(){ return all(ST.kind).then(function(a){ ST.list=a; paint(); return a; }); }
function fillBk(){ var s=$('sBk'), keepv=s.value; return bukken().then(function(B){ s.innerHTML='<option value="">記録帳の物件を選ぶ</option>'; B.forEach(function(b){ var o=document.createElement('option'); o.value=b.code; o.textContent=b.name; s.appendChild(o); }); if(keepv) s.value=keepv; }); }
function target(){ if(LIST){ var x=null; ST.list.forEach(function(v){ if(v.id===ST.pick) x=v; }); return x?{id:x.id,img:x,file:ST.pfile,t:x.t}:null; } return ST.cur?{id:ST.savedId,img:ST.cur,file:ST.file,t:ST.curT}:null; }
function share(){ var T=target(); if(!T) return; var d=T.file?{files:[T.file]}:null, can=false; try{ can=!!(d&&navigator.share&&navigator.canShare&&navigator.canShare(d)); }catch(_){ can=false; }
  if(can){ navigator.share(d).then(function(){ msg('送る画面を開きました。'); }).catch(function(e){ if(e&&e.name==='AbortError') return; msg('送る画面を開けませんでした。もう一度押してください。',true); }); return; }
  var a=document.createElement('a'); a.href=T.img.d; a.download=LB[ST.kind]+'_'+stamp(T.t)+'.jpg'; document.body.appendChild(a); a.click(); a.remove(); msg('この端末は送る画面が無いので、画像を保存しました。LINE・メールに付けて送れます。'); }
/* code＝''：保管（物件なし）／物件コード：現場登録／null：物件が選ばれていない */
function keep(code){ var T=target(); if(!T) return Promise.resolve(false);
  if(code===null){ msg('先に、残す先の物件を選んでください。',true); return Promise.resolve(false); }
  var b=null; (ST.bk||[]).forEach(function(x){ if(x.code===code) b=x; }); if(code&&!b){ msg('その物件が見つかりません。選び直してください。',true); return Promise.resolve(false); }
  var id=T.id||newId(); msg('残しています…');
  return put(ST.kind,id,T.img,code,b?b.name:'',T.t).then(function(ok){
    if(!ok){ msg((window.nnPhotos&&window.nnPhotos.FULL_MSG&&window.nnPhotos.isFull&&window.nnPhotos.isFull())?window.nnPhotos.FULL_MSG:'残せませんでした（この端末では写真の保存が使えないか、場所がいっぱいです）。',true); return false; }
    if(!LIST) ST.savedId=id; else { ST.pick=''; ST.pfile=null; }
    return reload().then(function(){ msg(code?('「'+b.name+'」に残しました。現場記録帳 → その物件 →「写真」に出ます。'):'保管しました（物件はあとで決められます）。下の「保管済み」から見られます。'); return true; }); }); }
function remove(){ var T=target(); if(!LIST||!T) return; if(!window.confirm('この'+LB[ST.kind]+'を消します。よろしいですか？')) return; var id=T.id;
  del(id).then(function(ok){ ST.pick=''; ST.pfile=null; if(ST.savedId===id) ST.savedId=''; reload().then(function(){ msg(ok?'消しました。':'消せませんでした。',!ok); }); }); }
function open(o){ o=o||{}; build(); ST.kind=LB[o.kind]?o.kind:'giji'; ST.cur=null; ST.file=null; ST.savedId=''; ST.pick=''; ST.pfile=null; ST.tab=0; ST.list=[]; ST.curT=Date.now();
  var img=null; try{ img=o.make?o.make():null; }catch(_){ img=null; }
  if(img&&img.d){ ST.cur=img; $('ovI').src=img.d; var t=ST.curT, k=ST.kind; fileOf(img.d,t,k).then(function(f){ if(ST.cur===img) ST.file=f; }); }
  LIST=!ST.cur; msg(''); paint(); $('ov').hidden=false; fillBk(); return reload(); }
function badge(el,kind){ if(!el) return Promise.resolve(null); return counts(kind).then(function(c){ el.textContent='保管済み '+c.hokan+'件・現場登録済み '+c.toroku+'件'; return c; }); }
window.nnHokan={open:open, close:close, counts:counts, badge:badge, all:all, LB:LB, onChange:function(f){ ST.onchg.push(f); }, _keep:keep, _st:ST};
})();
