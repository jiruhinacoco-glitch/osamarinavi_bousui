/* ============================================================
   納まりナビ「きく」 v3  2026-09-04j
   佐野さん発案：元請の前で「あの現場の単価いくらだっけ」に3秒で答える。
   ★2026-09-04j 本人の指示で全面改修：
     ・音声で来た人には音声で返す（既定オン）。答えの文字は声と同時に流れる（リアルタイム）
     ・防水材の単価だけでなく、納まりナビに登録してあること全部（入金日・着工日・完成予定・請負金額・
       利益・進捗・工法・メーカー・住所・元請・ステータス・連絡先・支払条件・発注履歴・保存図面・不具合タグ）
     ・声は端末で使える中でいちばん自然なもの（Siri／拡張／Natural／Google）を自動で選ぶ。
       さらに「高品質音声（クラウドTTS・APIキー）」を使えば最新AIと同じ声になる（任意・利用者の鍵）

   ★設計の芯：数字は絶対に推測しない。
     見つからなければ「登録がありません」と言う。あいまいなら候補を出して選ばせる。
     答えを作る側にAI（通信）は使わない ＝ 圏外でも動く・0円・毎回まったく同じ答え。

   ★どこから答えるか（すべて端末の中の実データ）
     ・物件一覧  window.NN_BUKKEN（bukken_list.js＝現場記録帳RAWの写し）… 日程・お金・工法・元請・住所
     ・発注履歴  nn_hacchu_hist … その現場でその材料をいくらで買ったか（lines[].p）
     ・材料登録  nn_materials_v1 … 通常単価（price）と価格改定の履歴（hist）
     ・客先登録  nn_tokui_v1 … 元請・仕入業者の連絡先・入金条件
     ・保存図面  nn_zumen_saves_v1 … 図面の有無・平場面積
     ・不具合タグ nn_kirokucho_def_v1 … 現場の不具合・現場条件

   使い方：<script src="./nn_ask.js"></script> を置いて window.nnAskOpen() を呼ぶだけ。
   検査用：window.NN_ASK.answer('質問') が答えのオブジェクトを返す（画面なしで検算できる）。
   ============================================================ */
(function(){
if(window.NN_ASK) return;

/* ---------- 保存の読み出し（壊れていても落ちない・§199/§210） ---------- */
function ls(k){ try{ return localStorage.getItem(k); }catch(_){ return null; } }
function okObj(o){ return o && typeof o==='object' && !Array.isArray(o); }
function jarr(k){ try{ var v=JSON.parse(ls(k)||'[]'); return Array.isArray(v)?v.filter(okObj):[]; }catch(_){ return []; } }
function hist(){ return jarr('nn_hacchu_hist'); }
function mats(){ return jarr('nn_materials_v1'); }
/* ★2026-10-31 デバッグ巡回：bukken_list.js（見本100件）だけで、記録帳で新しく作った・直した物件のことを聞いても答えられなかった
   → 記録帳の保存（nn_kirokucho_props_v1＝{add,edit,del}）を重ねる。項目名は bukken_list.js の形にそろえる（_check/bukken_sync.py と同じ対応）。 */
function kiroku2buk(q,base){ var o=okObj(base)?JSON.parse(JSON.stringify(base)):{};
  var d=function(x){ return x&&typeof x==='object'&&typeof x.__d==='string'?x.__d.slice(0,10):(typeof x==='string'?x.slice(0,10):''); };
  o.code=String(q.code||o.code||''); o.pid=+q.id||o.pid; o.name=String(q.name||o.name||''); o.st=String(q.status||o.st||''); o.stk=String(q.stRaw||o.stk||'');
  o.addr=String(q.addr!=null?q.addr:(o.addr||'')); o.moto=String(q.moto!=null?q.moto:(o.moto||''));
  [['kb','kbD'],['cb','cbD'],['fb','fbD'],['sb','sbD'],['nb','nbD']].forEach(function(r){ if(r[1] in q) o[r[0]]=d(q[r[1]]); });
  if(q.yotei!=null) o.fy=String(q.yotei).replace(/\//g,'-'); if(q.sh!=null) o.sh=String(q.sh);
  if(q.prog!=null) o.p=+q.prog||0; if(q.nin!=null) o.nin=+q.nin||0; if(q.order!=null) o.amt=+q.order||0; if(q.tan!=null) o.tan=+q.tan||0;
  if(q.m!=null) o.m=+q.m||0; if(q.un) o.un=String(q.un); if(q.kouhou) o.ko=String(q.kouhou); if(q.makerFull) o.mk=String(q.makerFull); if(q.sozai) o.sz=String(q.sozai);
  if(Array.isArray(q.y)) o.y=q.y; if(Array.isArray(q.a)) o.a=q.a; return o; }
var _bukCache=null, _bukKey='';
function buks(){ var v=window.NN_BUKKEN; var B=Array.isArray(v)?v.filter(okObj):[];
  var raw=ls('nn_kirokucho_props_v1')||''; var key=raw.length+':'+B.length; if(_bukCache&&_bukKey===key) return _bukCache;
  try{ var dd=JSON.parse(raw||'null'); if(okObj(dd)){
    var rd=function(t){ try{ var q=typeof t==='string'?JSON.parse(t):t; return okObj(q)?q:null; }catch(_){ return null; } };
    var del={}; (Array.isArray(dd.del)?dd.del:[]).forEach(function(x){ del[+x]=1; });
    B=B.filter(function(b){ return !del[+b.pid]; });
    if(okObj(dd.edit)) B=B.map(function(b){ var q=rd(dd.edit[b.pid]); return q?kiroku2buk(q,b):b; });
    (Array.isArray(dd.add)?dd.add:[]).forEach(function(t){ var q=rd(t); if(!q||!q.id||!q.name||del[+q.id]) return;
      if(B.some(function(b){ return b.code===String(q.code||'')&&q.code; })) return; B.unshift(kiroku2buk(q,null)); });
  } }catch(_){}
  _bukCache=B; _bukKey=key; return B; }
function tokui(){
  try{ var v=JSON.parse(ls('nn_tokui_v1')||'null'); if(!okObj(v)) return {moto:[],shi:[]};
       return {moto:Array.isArray(v.moto)?v.moto.filter(okObj):[],
               shi :Array.isArray(v.shi )?v.shi .filter(okObj):(Array.isArray(v.shiire)?v.shiire.filter(okObj):[])}; }catch(_){ return {moto:[],shi:[]}; }
}
function saves(){ return jarr('nn_zumen_saves_v1'); }
function defs(){ try{ var v=JSON.parse(ls('nn_kirokucho_def_v1')||'{}'); return okObj(v)?v:{}; }catch(_){ return {}; } }
/* 物件一覧がまだ読まれていないページでは、開いたときに読む（55KB・開いたときだけ） */
function ensureBukken(cb){
  if(Array.isArray(window.NN_BUKKEN) || document.getElementById('nnAskBk')){ cb&&cb(); return; }
  var s=document.createElement('script'); s.id='nnAskBk'; s.src='./bukken_list.js';
  s.onload=function(){ cb&&cb(); }; s.onerror=function(){ cb&&cb(); };
  document.head.appendChild(s);
}

/* ---------- 文字の正規化（全角/半角・大小・カナのゆれを吸収） ---------- */
function norm(s){
  s=String(s==null?'':s);
  s=s.replace(/[Ａ-Ｚａ-ｚ０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);});
  s=s.toLowerCase();
  s=s.replace(/[\s　・･,，、。．.\-ー―‐−（）()「」『』【】\[\]／\/？?！!]/g,'');
  return s;
}
function grams(s){ var a=[],i; for(i=0;i<s.length-1;i++) a.push(s.substr(i,2)); return a; }
function score(qN, cand){
  var c=norm(cand); if(c.length<2) return 0;
  var g=grams(c), n=0, i;
  for(i=0;i<g.length;i++) if(qN.indexOf(g[i])>=0) n++;
  return n;
}
function pick(qN, list, key, min){
  min=min||2;
  var scored=list.map(function(o){ return {o:o, s:score(qN, typeof key==='function'?key(o):o[key])}; })
                 .filter(function(x){ return x.s>=min; })
                 .sort(function(a,b){ return b.s-a.s; });
  if(!scored.length) return {best:null, cands:[]};
  var top=scored[0].s;
  var tie=scored.filter(function(x){ return x.s>=top-1; });
  return {best:scored[0].o, cands:tie.slice(0,5).map(function(x){return x.o;}), sure:tie.length===1, top:top};
}

/* ============================================================
   ★§2030 読みで当てる（声の聞き違いに強くする）
   本人「きくの精度がものすごく低い。声で話すと、納まりナビに入っている情報が実際に抽出されて出てくるように」
   ・声の聞き取りは「はっさむ（発寒）」「3太平（サン太平）」「北翁（北王）」のように、登録と違う字で返ってくる。
     → 字ではなく「読み」で突き合わせる。漢字の読みは nn_yomi.js（開いたときだけ読み込む）。
   ・濁点・小さい字・「っ」「ー」はそろえる（はっさむ＝はさむ、でん＝てん）。数字は漢数字にそろえる（24→二十四）。
   ・どの名前にも入っている字（屋上・防水・改修・ビル…）は軽く、その名前にしかない字は重く数える（よく出る字ほど決め手にならない）。
   ・とびとびに当たってもよい（「太平の戸建」→「太平 戸建 ベランダ…」）。ただし1字だけの当たりは数えない（つながりの始まりに差し引き P）。
   ・読みで当たった字（ほく＝北）は、字そのものが同じときより少し軽く数える（RK。同じ読みの字は多いので）。
   ============================================================ */
var GLEARN='nn_ask_genba_v1';   /* 「この言い方＝この現場」と覚えたもの（候補から選んだとき） */
function learnedG(){ try{ var v=JSON.parse(ls(GLEARN)||'{}'); return okObj(v)?v:{}; }catch(_){ return {}; } }
function learnG(word,name){ if(!word||!name) return; try{ var m=learnedG(); m[norm(word)]=name; localStorage.setItem(GLEARN, JSON.stringify(m)); }catch(_){} }
var YF=null;
function yomiReady(){ if(YF) return YF; var raw=window.NN_YOMI_RAW; if(typeof raw!=='string'||!raw) return null;
  YF={}; raw.split(';').forEach(function(e){ var i=e.indexOf(':'); if(i<1) return; var c=e.slice(0,i);
    var rs=e.slice(i+1).split(',').map(kfold).filter(function(r){ return r.length>0; });
    YF[c]=rs.filter(function(r,k){ return rs.indexOf(r)===k; }); });
  return YF; }
function ensureYomi(cb){
  if(window.NN_YOMI_RAW || document.getElementById('nnAskYm')){ cb&&cb(); return; }
  var s=document.createElement('script'); s.id='nnAskYm'; s.src='./nn_yomi.js?v=2026-12-16a';
  s.onload=function(){ cb&&cb(); }; s.onerror=function(){ cb&&cb(); }; document.head.appendChild(s);
}
var DAK='がかぎきぐくげけごこざさじしずすぜせぞそだたぢちづつでてどとばはびひぶふべへぼほぱはぴひぷふぺへぽほゔう';
var SMALL='ぁあぃいぅうぇえぉおゃやゅゆょよゎわゕかゖけ';
/* ひらがなの「ゆれ」をそろえる（濁点を外す・小さい字を大きく・っとーを消す・ぢ→じ づ→ず・を→お） */
function kfold(s){ var o='', i, c, k;
  s=String(s||'');
  for(i=0;i<s.length;i++){ c=s[i];
    if(c==='っ'||c==='ー'||c==='ッ') continue;
    if(c==='ぢ') c='じ'; else if(c==='づ') c='ず'; else if(c==='を') c='お';
    k=DAK.indexOf(c); if(k>=0&&k%2===0) c=DAK[k+1];
    k=SMALL.indexOf(c); if(k>=0&&k%2===0) c=SMALL[k+1];
    o+=c; }
  return o; }
var KD='〇一二三四五六七八九';
function num2kan(n){ n=+n; if(!(n>=0&&n<100000000)) return String(n); if(n===0) return '〇';
  var out='', man=Math.floor(n/10000), r=n%10000;
  function u4(x){ var s='', U=[[1000,'千'],[100,'百'],[10,'十']]; U.forEach(function(p){ var d=Math.floor(x/p[0]); x%=p[0]; if(d) s+=(d>1?KD[d]:'')+p[1]; }); if(x) s+=KD[x]; return s; }
  if(man) out+=u4(man)+'万'; if(r) out+=u4(r); return out; }
/* 文字の並び → 突き合わせの粒（{c:字, kj:漢字か}） */
function ytok(s){
  s=String(s==null?'':s);
  try{ s=s.normalize('NFKC'); }catch(_){}
  s=s.replace(/\d+/g,function(d){ return (d.length>1&&d[0]==='0')?d.split('').map(function(x){ return KD[+x]; }).join(''):num2kan(d); });
  s=s.replace(/[ァ-ヶ]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0x60); }).toLowerCase();
  var T=[], i, c, prev='';
  for(i=0;i<s.length;i++){ c=s[i];
    if(c==='々'||c==='〃'){ if(prev) c=prev; else continue; }
    if(/[ぁ-ゖー]/.test(c)){ var f=kfold(c); if(f) T.push({c:f,kj:false}); prev=''; continue; }
    if(/[一-龠〇]/.test(c)){ T.push({c:c,kj:true}); prev=c; continue; }
    if(/[a-z0-9]/.test(c)){ T.push({c:c,kj:false}); prev=''; continue; }
    prev='';
  }
  return T; }
function kanaAt(T,i,r){ if(i+r.length>T.length) return false; for(var k=0;k<r.length;k++){ var t=T[i+k]; if(t.kj||t.c!==r[k]) return false; } return true; }
function shareYomi(a,b){ var Y=yomiReady(); if(!Y) return false; var A=Y[a]||[], B=Y[b]||[];
  for(var i=0;i<A.length;i++) if(A[i].length>=2&&B.indexOf(A[i])>=0) return true; return false; }
/* 質問 Q と名前 N の当たりの重さ。idf＝その字の決め手の強さ（0〜1）。P＝つながりを始めるたびの差し引き */
function ymatch(Q,N,idf){
  var Y=yomiReady()||{}, nq=Q.length, nn=N.length, W=nn+1, P=0.8, RK=0.85, NEG=-1e9, i, j;
  var F=new Float64Array((nq+1)*W), G=new Float64Array((nq+1)*W); G.fill(NEG);
  function wi(t){ var v=idf&&idf[t.c]; return v==null?1:v; }
  function up(a,b,v){ var x=a*W+b; if(v>G[x]) G[x]=v; }
  for(i=0;i<=nq;i++) for(j=0;j<=nn;j++){
    var x=i*W+j, f=F[x];
    if(G[x]>f) f=F[x]=G[x];
    if(i<nq&&F[x+W]<f) F[x+W]=f;
    if(j<nn&&F[x+1]<f) F[x+1]=f;
    if(i>=nq||j>=nn) continue;
    var base=Math.max(G[x], f-P), q=Q[i], n=N[j], k, r;
    if(q.c===n.c){ up(i+1,j+1, base+(n.kj?2:1)*wi(n)); continue; }
    if(n.kj&&!q.kj){ r=Y[n.c]||[]; for(k=0;k<r.length;k++) if(kanaAt(Q,i,r[k])) up(i+r[k].length,j+1, base+RK*r[k].length*wi(n)); }
    else if(q.kj&&!n.kj){ r=Y[q.c]||[]; for(k=0;k<r.length;k++) if(kanaAt(N,j,r[k])){ var s=0; for(var m=0;m<r[k].length;m++) s+=wi(N[j+m]); up(i+1,j+r[k].length, base+RK*s); } }
    else if(q.kj&&n.kj&&shareYomi(q.c,n.c)) up(i+1,j+1, base+1.2*RK*wi(n));   /* 同じ読みの別の字（北翁＝北王）。1字だけでは決め手にしない */
  }
  return F[nq*W+nn]; }
/* 名前の一覧から当てる。返す形は pick と同じ {best, cands, sure, top}。min＝これより軽い当たりは捨てる */
/* 質問から「聞きたい項目」の言葉を外す（「状況」が「商業」と同じ読みに化けて当たる、などを防ぐ）。名前の部分だけで当てる */
var QSTRIP=/入金日|入金予定|入金|振込|締め日|着工日|着工予定|着工|完成予定|完成日|完成|引き渡し|契約日|契約|請負金額|請負単価|請負|受注金額|見積金額|見積もり|見積り|見積|金額|単価|工法|仕様|メーカー|住所|場所|進捗|状況|状態|ステータス|元請|連絡先|電話番号|電話|担当者|担当|利益|粗利|人工|数量|面積|図面|不具合|発注|現場|物件|工事|いくら|いつ|どこ|どうなって|なって|教えて|ください|でしたっけ|だっけ|ですか|ますか|ありますか|何件|一覧|全部|について|通常|普段|いつも|最近|前回|今回|今月|来月|先月|今週|今年|去年|質問|さん(?=の|は|に|って|$)/g;
function qcore(q){ return String(q||'').replace(QSTRIP,' '); }
function ypick(q, list, key, min){
  min=min||2.0;
  var Q=ytok(qcore(q)), toks=list.map(function(o){ return ytok(typeof key==='function'?key(o):o[key]); });
  var N=list.length, df={}; toks.forEach(function(T){ var seen={}; T.forEach(function(t){ if(!seen[t.c]){ seen[t.c]=1; df[t.c]=(df[t.c]||0)+1; } }); });
  var idf={}, L=Math.log(N+1); for(var c in df) idf[c]=Math.max(0.08, Math.min(1, Math.log((N+1)/(df[c]+0.5))/L));
  var lm=learnedG(), qN=norm(q), lbonus={};
  for(var w in lm){ if(w && w.length>=2 && qN.indexOf(w)>=0) lbonus[norm(lm[w])]=5; }
  var sc=list.map(function(o,ix){ var nm=typeof key==='function'?key(o):o[key];
    var s=ymatch(Q,toks[ix],idf)+(lbonus[norm(nm)]||0); return {o:o,s:s}; })
    .filter(function(x){ return x.s>=min; }).sort(function(a,b){ return b.s-a.s; });
  if(!sc.length) return {best:null,cands:[],top:0};
  var top=sc[0].s, tie=sc.filter(function(x){ return x.s>=top-0.6; });
  return {best:sc[0].o, cands:tie.slice(0,5).map(function(x){ return x.o; }), sure:tie.length===1, top:top}; }
/* 候補から選んだときに覚える「言い方」＝質問から項目の言葉を外した、はじめの言葉（「てねまえだの入金日」→「てねまえだ」） */
function genbaWord(q){ var w=String(qcore(q)).split(/[のはをがにで、。,？?！!\s　]+/).filter(function(x){ return norm(x).length>=2; })[0]||''; return w; }
function motoCore(n){ var s=String(n||'').replace(/株式会社|有限会社|[（(](株|有|直)[)）]/g,'');
  /* どこにでも付く言葉（防水・工業・建設…）は外して、その会社らしい部分だけで当てる。外すと何も残らない名前はそのまま */
  var t=s.replace(/防水|工業|工事|建設|建工|工務店|センター|サービス|興業|産業/g,''); return t.length>=2?t:s; }
/* 聞き取りの候補（いくつか返ってくる）のうち、登録に一番よく当たるものを選ぶ */
function bestAlt(alts){
  if(!alts||alts.length<2) return alts&&alts[0]||'';
  var B=buks(), motos=uniq(B.map(function(b){ return b.moto||''; }).filter(Boolean));
  var best=alts[0], bs=-1;
  alts.forEach(function(a,i){ var p1=ypick(a,B,'name'), p2=ypick(a,motos.map(function(n){ return {n:n}; }),function(o){ return motoCore(o.n); });
    var s=Math.max(p1.top||0,p2.top||0)-i*0.05; if(s>bs){ bs=s; best=a; } });
  return best; }

/* ---------- お金・日付の見た目と読み方 ---------- */
function yen(n){ return '¥'+Math.round(n).toLocaleString('ja-JP'); }
function man(n){ n=Math.round(n); if(Math.abs(n)>=10000) return (Math.round(n/10000)).toLocaleString('ja-JP')+'万円'; return n.toLocaleString('ja-JP')+'円'; }
/* 読み上げ用の金額：カンマを入れない（読み上げ部品が「10」「500」に切ることがある） */
function manS(n){ n=Math.round(n); if(Math.abs(n)>=10000) return Math.round(n/10000)+'万円'; return n+'円'; }
function now(){ try{ if(window.NN_ASK_NOW) return new Date(window.NN_ASK_NOW); }catch(_){} return new Date(); }
function dparse(s){ var m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/); return m?new Date(+m[1],+m[2]-1,+m[3]):null; }
function isDate(s){ return !!dparse(s); }
function jdate(s){ var m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (m[1]+'年'+(+m[2])+'月'+(+m[3])+'日') : String(s||''); }
/* 読み上げの日付：今年なら年を省く（人が言うときと同じ） */
function sdate(s){ var d=dparse(s); if(!d) return String(s||''); var y=now().getFullYear();
  return (d.getFullYear()===y?'':(d.getFullYear()+'年'))+(d.getMonth()+1)+'月'+d.getDate()+'日'; }
function daysFrom(s){ var d=dparse(s); if(!d) return null; var t=now(); t=new Date(t.getFullYear(),t.getMonth(),t.getDate());
  return Math.round((d-t)/86400000); }
function rel(s){ var n=daysFrom(s); if(n==null) return ''; if(n===0) return '今日'; if(n>0) return 'あと'+n+'日'; return Math.abs(n)+'日前'; }
function relS(s){ var n=daysFrom(s); if(n==null) return ''; if(n===0) return '今日です'; if(n>0) return 'あと'+n+'日です'; return Math.abs(n)+'日前です'; }
function vendorName(vid){
  var t=tokui().shi, i;
  for(i=0;i<t.length;i++) if(t[i].id===vid || t[i].name===vid) return t[i].name||String(vid);
  return '';
}

/* ---------- 言葉のゆれ（2026-09-02e）AIは使わない。言い換えの表と、利用者が覚えさせた言い方だけ ---------- */
var SYN=[
  ['プライマー','下塗り','下塗','下地材','プライマ'],
  ['笠木','コーピング','かさぎ','コービング'],
  ['脱気筒','脱気装置','脱気','だっき'],
  ['ドレン','排水口','ルーフドレン','どれん'],
  ['シート','ルーフィング','ルーフイング'],
  ['ウレタン','塗膜','ウレタン塗膜'],
  ['シール','シーリング','コーキング','シーラント'],
  ['絶縁','通気緩衝','緩衝','脱気シート'],
  ['アスファルト','アス','溶融アス'],
  ['改質アス','改質アスファルト','改質'],
  ['粘着','常温粘着','自着'],
  ['トーチ','炙り','あぶり'],
  ['塩ビ','塩化ビニル','塩ビシート'],
  ['機械固定','機械的固定','ディスク'],
  ['面木','入隅面木','キャント'],
  ['押え金物','端末金物','アングル','押えアングル']
];
var LEARN='nn_ask_yomi_v1';
function learned(){ try{ var v=JSON.parse(ls(LEARN)||'{}'); return okObj(v)?v:{}; }catch(_){ return {}; } }
function learn(word, name){ if(!word||!name) return; try{ var m=learned(); m[norm(word)]=name; localStorage.setItem(LEARN, JSON.stringify(m)); }catch(_){} }
function expand(qN){
  var out=qN, i, j, g;
  for(i=0;i<SYN.length;i++){ g=SYN[i];
    for(j=0;j<g.length;j++){ if(qN.indexOf(norm(g[j]))>=0){ out += g.map(norm).join(''); break; } } }
  var m=learned(); for(var k in m){ if(k && qN.indexOf(k)>=0) out += norm(m[k]); }
  return out;
}
var STOP=/(いくら|単価|金額|価格|値段|現場|物件|材料|教え|なに|何|です|ます|でし|ました|入って|回答|来て|とき|くらい|って|だっけ|だった|予定)/g;
function aliasWord(q, bkName){
  var t=String(q||'').replace(STOP,' ');
  if(bkName){ var bn=String(bkName); for(var i=0;i<bn.length-1;i++){ t=t.split(bn.substr(i,2)).join(' '); } }
  var best='';
  (t.match(/[ァ-ヶー一-龠A-Za-z0-9]{2,}/g)||[]).forEach(function(w){ if(w.length>best.length) best=w; });
  return best;
}
window.nnAskLearn=learn;

/* 不具合・現場条件タグの呼び名（現場記録帳 DEFS と同じ） */
var DEFL={fukure:'膨れ',kuchiaki:'口開き',tsuppari:'突っ張り',rosui:'漏水',choking:'チョーキング',genmo:'減耗',
  sunaochi_geki:'砂落ち激しい',sunaochi:'砂落ち',gamahada:'ガマ肌',pool:'プール',drain:'ドレン詰まり',osamari:'納まり不良',
  toriai_furyo:'取り合い不良',tanmatsu:'端末不具合',shokubutsu:'植物繁茂',shitaji:'下地起因',togai:'凍害',fukuzatsu:'複雑形状',
  kyosho:'狭小部位',toriai:'取り合い発生',settyaku:'要接着試験',hikinuki:'要引き抜き試験',maker:'メーカー相談',
  maker_chu:'メーカー相談中',maker_zumi:'メーカー相談済',tebodori:'手戻り',tenaoshi:'手直し',claim:'クレーム',zougaku:'増額あり'};

/* ============================================================
   質問の意図（何を聞かれたか）
   ============================================================ */
var FIELDS=[
  ['nyukin',  /入金|振込|振り込|回収|お金.*(いつ|入)|支払.*(いつ|日)/],
  ['shime',   /締め|締日|しめ日/],
  ['chakko',  /着工|工事.*始|始ま|開始|いつから|着手|入り(日|は)/],
  ['kansei',  /完成|完了|終わ|引き渡|引渡|竣工|いつまで|上がり/],
  ['keiyaku', /契約日|契約は|契約いつ|契約.*いつ/],
  ['shiharai',/支払条件|支払い条件|サイト|支払は|支払いは/],
  ['rieki',   /利益|粗利|儲|もうけ|残る/],
  ['shinchoku',/進捗|進み|どこまで|何％|何%|進行|進んで/],
  ['nin',     /人工|人数|工数|何人/],
  ['tanka',   /請負単価|平米単価|㎡単価|単価は|単価いくら|単価/],
  ['kingaku', /請負|受注金額|受注額|工事金額|見積金額|売上|金額|総額|いくら/],
  ['kouhou',  /工法|仕様|どんな防水|防水は|防水の種類|何防水|何の防水|どういう防水/],
  ['maker',   /メーカー|材料は|材料.*どこ|どこの材料|製品/],
  ['suryo',   /数量|何㎡|何平米|面積|平米/],
  ['addr',    /住所|場所|どこにある|所在|どこ$|どこ？|どこ\?/],
  ['moto',    /元請|ゼネコン|発注者|お客|施主|誰の|どこの現場/],
  ['status',  /状況|ステータス|どうなって|どんな状態|進んでる|状態/],
  ['biko',    /備考|メモ|注意点|留意/],
  ['defect',  /不具合|タグ|膨れ|漏水|口開き|ふくれ|問題|症状|劣化/],
  ['zumen',   /図面|平面図|矩計|3d|３d|かいた|描いた/i],
  ['hacchu',  /発注(は|した|履歴|内容|何)|何を(買|発注|頼)|仕入/]
];
function fieldIntent(q){
  for(var i=0;i<FIELDS.length;i++) if(FIELDS[i][1].test(q)) return FIELDS[i][0];
  return null;
}
/* 材料（単価）の質問か＝発注履歴・材料登録に当たる名前があるとき */
function matIntent(q){
  if(/いくら|単価|金額|価格|円|値段/.test(q)) return 'price';
  if(/何缶|何本|何袋|何セット|数量|いくつ/.test(q))  return 'qty';
  if(/いつ|何日|日付|発注日/.test(q))                return 'date';
  return 'price';
}
var LISTW=/一覧|何件|どれ|全部|リスト|ある\?|ある？|ありますか|教えて$|どの現場|どこの現場|現場は|現場を|物件は|物件を|まとめ/;
var STW={kou:/施工中|工事中|やってる|進行中/, keiyaku:/契約済|受注済|受注した/, mit:/見積済|見積中|見積り中|見積もり中|見積(?:もり|り)?(?:の|段階の|だけの|中の)?(?:現場|物件|案件)/, chosa:/調査済/, hikiai:/引合|引き合い|引合い/, kan:/完成済|完成した|終わった|完了した/};
/* ★§2035 金額で絞る（本人「3000万円の請負金額の現場は何件？」に答えられなかった）
   「3000万円以上」「30,000,000円以上」「三千万円くらい」「3000万円台」「1億円以下」「500万未満」→ 範囲 [lo, hi] */
var KN={'〇':0,'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
function numGroup(t){ t=String(t||'').replace(/[,，]/g,''); if(!t) return 0;
  if(/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
  var tot=0, cur=null, U={'十':10,'百':100,'千':1000}, i, c;
  for(i=0;i<t.length;i++){ c=t[i];
    if(/\d/.test(c)){ var m=t.slice(i).match(/^\d+(\.\d+)?/); cur=parseFloat(m[0]); i+=m[0].length-1; }
    else if(KN[c]!=null) cur=(cur&&cur>=1&&cur<10&&!/\./.test(String(cur))?cur*10:0)+KN[c];
    else if(U[c]){ tot+=(cur==null?1:cur)*U[c]; cur=null; } }
  return tot+(cur||0); }
function yenVal(t){ var v=0, r=String(t);
  var oku=r.split('億'); if(oku.length>1){ v+=numGroup(oku[0])*1e8; r=oku[1]; }
  var man=r.split('万'); if(man.length>1){ v+=numGroup(man[0])*1e4; r=man[1]; }
  return v+numGroup(r); }
function okuMan(v){ v=Math.round(v); if(v<1e8) return man(v); var o=Math.floor(v/1e8), r=Math.round((v-o*1e8)/1e4); return o+'億'+(r?r.toLocaleString('ja-JP')+'万':'')+'円'; }
function amountFilter(q){
  var m=String(q).match(/([0-9０-９,，.〇零一二三四五六七八九十百千万億]+?)(円|万円|億円|万|億)(?![a-zA-Zぁ-ん]*単価)/); if(!m) return null;
  var raw=(m[1]+m[2]).replace(/[０-９]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); }).replace(/円$/,'');
  if(!/[0-9〇零一二三四五六七八九]/.test(raw)) return null;
  var v=yenVal(raw); if(!(v>=10000)) return null;            /* 1万円より小さい額は現場の金額ではない（単価など） */
  var after=String(q).slice(m.index+m[0].length, m.index+m[0].length+6), before=String(q).slice(Math.max(0,m.index-3), m.index);
  var lab=okuMan(v), lo=0, hi=Infinity, how;
  if(/^\s*(以上)/.test(after)){ lo=v; how='以上'; }
  else if(/^\s*(超|を超|より(上|大き|高|多))/.test(after)){ lo=v+1; how='を超える'; }
  else if(/^\s*(以下)/.test(after)){ hi=v; how='以下'; }
  else if(/^\s*(未満|より(下|小さ|安|少))/.test(after)){ hi=v-1; how='未満'; }
  else if(/^\s*台/.test(after)){ var st=Math.pow(10,Math.floor(Math.log10(v))); lo=v; hi=v+st-1; how='台'; }
  else { lo=Math.round(v*0.8); hi=Math.round(v*1.2); how='前後'; }   /* 「3000万円の現場」「くらい」「約」＝前後（±2割） */
  return {lo:lo, hi:hi, v:v, label:'請負金額 '+lab+how, sayLabel:'請負金額'+lab+how, how:how}; }
function stName(k){ return {kan:'完成済',kou:'施工中',keiyaku:'契約済',mit:'見積済',chosa:'見積済(調査済)',hikiai:'引合い'}[k]||k; }

/* 質問の中の地名（〇〇市／〇〇区／〇〇町）。いちばん長いものを採る */
function areaOf(q){
  var m=String(q||'').match(/[一-龠ぁ-んァ-ヶA-Za-z]{1,8}?(?:市[一-龠ぁ-ん]{1,6}区|市|区|町|村)/g)||[];
  m=m.filter(function(t){ return !/^(現|物|都|全|各|同)/.test(t) && t.length>=2; });
  m.sort(function(a,b){ return b.length-a.length; });
  return m[0]||'';
}

/* ============================================================
   本体：質問 → 答え
   返すもの {ok, head（大きく出す一言）, sub, lines[]（根拠）, cands[]（あいまいなときの候補）, speak（読み上げ文）}
   ============================================================ */
var ctx={bk:null};
/* 材料の言葉（〇〇材・プライマー・缶…）。これが入っていれば材料の話として扱う */
var MATW=/材|プライマー|シート|ウレタン|塗料|アス|塩ビ|シール|笠木|ドレン|脱気|缶|袋|セット|kg/i;
/* ★§2031 聞き違いの直し（ナスタPRサイトの fixHeard と同じ考え方）。答えを探す前に、よくある聞き違い・ひらがなの言い方をそろえる。
   項目の言葉（入金日・着工・請負…）がひらがなで返ると、何を聞かれたか分からなくなっていた */
var HEARD=[
  [/収まり|治まり|おさまり/g,'納まり'],[/元受け?|もとうけ|元請け/g,'元請'],[/請け負い|うけおい/g,'請負'],
  [/にゅうきん(び|日)?|入近|乳均/g,function(m,d){ return '入金'+(d?'日':''); }],[/ちゃっこう|着港|着光|着弘/g,'着工'],
  [/かんせいよてい|完成余定/g,'完成予定'],[/けいやく/g,'契約'],[/しんちょく|進ちょく/g,'進捗'],[/りえき/g,'利益'],[/あらり/g,'粗利'],
  [/こうほう(?=は|って|の|$|？|\?)/g,'工法'],[/じゅうしょ/g,'住所'],[/れんらくさき/g,'連絡先'],[/でんわ/g,'電話'],[/たんとう/g,'担当'],
  [/みつもり|見積もり/g,'見積'],[/しはらい/g,'支払'],[/にんく|人区/g,'人工'],[/ふぐあい/g,'不具合'],[/はっちゅう/g,'発注'],[/ずめん/g,'図面'],
  [/せこうちゅう|施行中/g,'施工中'],[/げんば/g,'現場'],[/ぶっけん/g,'物件'],
  [/ドレイン/g,'ドレン'],[/カサギ|かさぎ/g,'笠木'],[/だっきとう/g,'脱気筒'],[/プライマ(?!ー)/g,'プライマー']
];
/* 番号の読み（「ジェイゼロゴイチ」「じぇい051」→ J051） */
var DIGW=[['キュウ','9'],['キュー','9'],['ゼロ','0'],['レイ','0'],['マル','0'],['イチ','1'],['サン','3'],['ヨン','4'],['ロク','6'],['ナナ','7'],['シチ','7'],['ハチ','8'],['ニ','2'],['シ','4'],['ゴ','5'],['ク','9']];   /* 長い読みから先に置き換える（シチ→7 を シ→4 より先に） */
function fixHeard(q){
  q=String(q||'');
  HEARD.forEach(function(h){ q=q.replace(h[0],h[1]); });
  q=q.replace(/(?:じぇい|じぇー|ジェイ|ジェー|[jJＪｊ])[\s　\-ー]*((?:[0-9０-９〇一二三四五六七八九]|ぜろ|れい|まる|いち|に|さん|よん|し|ご|ろく|なな|しち|はち|きゅう|く|ゼロ|レイ|マル|イチ|ニ|サン|ヨン|シ|ゴ|ロク|ナナ|シチ|ハチ|キュウ|キュー|ク){3})/g,function(m,d){
    var t=d.replace(/[ぁ-ゖ]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)+0x60); }).replace(/[０-９]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); });
    t=t.replace(/[〇一二三四五六七八九]/g,function(c){ return String('〇一二三四五六七八九'.indexOf(c)); });
    DIGW.forEach(function(p){ t=t.split(p[0]).join(p[1]); });
    return /^\d{3}$/.test(t)?('J'+t):m; });
  return q; }
function answer(q){
  q=fixHeard(String(q||'').trim());
  if(!q) return {ok:false, head:'聞きたいことを入れてください', lines:[], speak:'聞きたいことを言ってください'};
  var qN0=norm(q), qN=expand(qN0), H=hist(), M=mats(), B=buks();
  var fi=fieldIntent(q);

  /* --- 物件をさがす（番号 J051 が最優先） --- */
  var codeM=q.match(/[Jj]\s?(\d{3})/), bk=null, bkCands=[], bkSure=true;
  if(codeM) bk=B.filter(function(b){ return String(b.code).toUpperCase()==='J'+codeM[1]; })[0]||null;
  if(!bk){
    /* ★名前で当てる。住所だけで当てると「札幌市西区の現場」が1件の物件に化けるので、住所は一覧（area）に任せる */
    /* ★§2030 字ではなく読みで当てる（声の聞き違いに強い）。字がそのまま合うときは今までの当て方も使い、重いほうを採る */
    /* 質問に入っている材料名・地名は、現場名の当たりから外す（材料名・「札幌市西区」で別の現場に化けない） */
    var qb=q, area0=areaOf(q);
    matNames(H,M).forEach(function(n){ if(n.length>=3 && qb.indexOf(n)>=0) qb=qb.split(n).join(' '); });
    var pb=ypick(qb, B, 'name', 1.2); var pbTop=pb.top||0;
    if(area0 && pb.best){ var pbA=ypick(qb.split(area0).join(' '), B, 'name', 1.2); if(!pbA.best){ pb={best:null,cands:[]}; pbTop=0; } }
    bk=pb.best; bkCands=pb.cands; bkSure=!!pb.sure;
  }
  /* --- 元請をさがす（物件名に当たらないときの受け皿） --- */
  var motos=uniq(B.map(function(b){ return b.moto||''; }).filter(Boolean));
  /* ★§2030 元請も読みで当てる。（株）などは外して突き合わせる。
     どの元請にも入っている字（防水・工事・工業）は軽く数えるので、「防水工事」だけで「〇〇防水工事（株）」に化けない */
  var pmoto=ypick(q, motos.map(function(n){return {n:n};}), function(o){ return motoCore(o.n); }, 1.2);
  if(pmoto.best && !pmoto.sure && bk && bkSure) pmoto={best:null,cands:[]};
  /* ★§2030 元請のほうがずっとよく当たるなら、元請の話（「北王リビングの現場」がどこかの現場名に弱く当たって化けない） */
  if(pmoto.best && pmoto.sure && !codeM && pmoto.top>=(typeof pbTop==='number'?pbTop:0)+1.5){ bk=null; bkCands=[]; bkSure=true; }
  var motoN=pmoto.best?pmoto.best.n:'';
  /* --- 状態・地名（一覧の質問） --- */
  var stK=null; for(var k in STW){ if(STW[k].test(q)){ stK=k; break; } }
  var area=areaOf(q);
  /* ★§2035 金額で絞る一覧（「3000万円以上の物件は？」）：現場名に化けさせず、先に一覧で答える */
  var amtF=amountFilter(q);
  if(amtF && !codeM){ var lam=listAnswer(q, B, {stK:stK, area:area, moto:motoN, fi:null, amt:amtF}); if(lam) return lam; }

  /* ① 連絡先 */
  if(/電話|連絡先|連絡|担当者|担当|メール|tel/i.test(q) && !/入金|着工|完成/.test(q)) return contactAnswer(q, qN0, bk, motoN);

  /* ② 一覧・集計（「施工中の現場は？」「札幌市西区の現場」「今月の入金」「〇〇の現場は何件」） */
  var wantList = LISTW.test(q) || (!bk && (stK || area || (motoN && !fi) || /今月|来月|今週|今年度|年度/.test(q)));
  if(wantList && !(bk && bkSure && fi && !stK && !area)) {
    var la=listAnswer(q, B, {stK:stK, area:area, moto:motoN, fi:fi});
    if(la) return la;
  }

  /* ③ 材料の名前が入っているなら、材料の話（単価・数量・発注日）を先に（「〇〇のプライマー いくら？」） */
  /* ★2026-10-31 デバッグ巡回：物件が確かに当たっていて、物件の項目（着工日・請負金額・元請・工法…）を聞いているときは材料の話にしない。
     「テスト熱アスの着工日は？」が物件名の「アス」でアスファルトプライマーに当たり、単価で答えていた（単価・発注を聞いたときは今までどおり材料） */
  var matIn=(bk && bkSure && fi && fi!=='hacchu' && fi!=='tanka') ? false : hasMat(qN, H, M);
  /* 材料の言葉（〇〇材・プライマー・缶…）が入っていれば、名前が当たらなくても材料の話＝候補を出して覚える。
     「請負」「受注」「売上」など現場のお金の言葉があるときは現場の話 */
  if(matIn || (MATW.test(q) && !/請負|受注|工事金額|売上|利益|粗利/.test(q) && !fi)) { var ma0=matAnswer(q, qN, bk, H, M); if(ma0){ if(bk) ctx.bk=bk; return ma0; } }
  if(!matIn && MATW.test(q) && /いくら|単価|価格|値段|何缶|何本|何袋|何セット/.test(q) && !/請負|受注|工事金額|売上|利益|粗利/.test(q)){ var ma1=matAnswer(q, qN, bk, H, M); if(ma1){ if(bk) ctx.bk=bk; return ma1; } }

  /* ④ 物件の項目（日程・お金・工法…）。物件が無くても、直前の現場が分かるならそれで答える */
  if(fi && fi!=='hacchu' && fi!=='tanka'){
    /* ★§2030 直前の現場で答えるのは「入金日は？」のように名前を言っていないときだけ。
       名前らしい言葉があるのに当たらない（聞き違い）なら、前の現場で答えず、近い名前を出して選んでもらう */
    var rest=norm(qcore(q)).replace(/[のはをがにでとへもや]/g,'');
    if(!bk && !motoN && rest.length>=3){ var pw=ypick(qb, B, 'name', 0.4);
      if(pw.best) return {ok:false, weak:true, head:'どの現場か、はっきり分かりませんでした', lines:['近い名前の現場を下に出しました。押すと、その現場で答えます'],
        cands:pw.cands.slice(0,4), speak:'どの現場か、はっきり分かりませんでした。近い名前の現場を出しましたので、選んでください'}; }
    if(!bk && !motoN && ctx.bk && !/現場|物件/.test(q) && rest.length<3) bk=ctx.bk;
    if(bk){
      ctx.bk=bk;
      var fa=fieldAnswer(bk, fi, q);
      if(!bkSure && bkCands.length>1) fa.cands=bkCands;
      return fa;
    }
    if(motoN) return motoAnswer(motoN, fi, B);
  }
  /* 単価＝現場が分かって材料が無ければ請負単価、材料があれば材料の単価 */
  if(fi==='tanka' && bk && !matIn){ ctx.bk=bk; return fieldAnswer(bk,'tanka',q); }

  /* ⑤ 材料の単価・数量・発注日（名前が特定できなかったときの受け皿＝候補を出して覚える） */
  var ma=matAnswer(q, qN, bk, H, M);
  if(ma) { if(bk) ctx.bk=bk; return ma; }

  /* ⑥ 物件名だけ言われた＝その現場の概要 */
  if(bk){ ctx.bk=bk; var fs=fieldAnswer(bk,'summary',q); if(!bkSure && bkCands.length>1) fs.cands=bkCands; return fs; }
  if(motoN) return motoAnswer(motoN, 'summary', B);

  /* ⑦ どれにも当たらない */
  return {ok:false, head:'うまく聞き取れませんでした',
    lines:['現場名・元請名・材料名のどれかを入れて聞いてください',
           '例：「サン太平の入金日は？」「丸彦渡辺建設の現場は？」「札幌市西区の現場」「施工中の現場は？」「サン太平のプライマー いくら？」'],
    speak:'うまく聞き取れませんでした。現場名か元請名を入れて、もう一度聞いてください'};
}
function uniq(a){ var s={},r=[]; a.forEach(function(x){ if(!s[x]){s[x]=1;r.push(x);} }); return r; }
function miss(head, lines, sp){ return {ok:false, head:head, lines:lines||[], speak:sp||head}; }
function matNames(H, M){ var names={}; H.forEach(function(h){ (Array.isArray(h.lines)?h.lines:[]).forEach(function(l){ if(okObj(l)&&l.n) names[String(l.n)]=1; }); });
  M.forEach(function(m){ if(m.n) names[String(m.n)]=1; }); return Object.keys(names).sort(function(a,b){ return b.length-a.length; }); }
function hasMat(qN, H, M){
  var names={}; H.forEach(function(h){ (Array.isArray(h.lines)?h.lines:[]).forEach(function(l){ if(okObj(l)&&l.n) names[l.n]=1; }); });
  M.forEach(function(m){ if(m.n) names[m.n]=1; });
  var pm=pick(qN, Object.keys(names).map(function(n){return {n:n};}), 'n', 3);
  return !!pm.best;
}

/* ---------- 物件の項目 ---------- */
function cost(b){ var a=(Array.isArray(b.a)&&b.a.length)?b.a:(Array.isArray(b.y)?b.y:[]); var s=0; a.forEach(function(x){ s+=(+x||0); }); return {sum:s, real:(Array.isArray(b.a)&&b.a.length>0)}; }
function fieldAnswer(b, fi, q){
  var L=[], head='', sub=b.name, sp='', ok=true, nm=b.name, st=b.st||'';
  var kan=(b.stk==='kan'), kou=(b.stk==='kou'), pre=(b.stk==='mit'||b.stk==='chosa'||b.stk==='hikiai');
  function stLine(){ L.push('状態：'+st+(b.p!==''&&b.p!=null&&(kou)?('（進捗 '+b.p+'%）'):'')); }
  function motoLine(){ if(b.moto) L.push('元請：'+b.moto); }
  switch(fi){
  case 'nyukin':
    if(isDate(b.nb)){
      head='入金予定 '+jdate(b.nb)+(rel(b.nb)?('（'+rel(b.nb)+'）'):'');
      sp=nm+'の入金予定は、'+sdate(b.nb)+'です。'+(daysFrom(b.nb)>=0?relS(b.nb)+'。':'');
    }else{ head='入金予定は未登録'; sp=nm+'の入金予定は、まだ登録されていません。'; ok=false; }
    if(b.sh) { L.push('支払条件：'+b.sh); sp+='支払条件は'+b.sh+'です。'; }
    if(isDate(b.sb)) L.push('締め処理：'+jdate(b.sb));
    if(b.amt) { L.push('請負金額：'+yen(b.amt)); sp+='請負金額は'+manS(b.amt)+'です。'; }
    motoLine(); stLine();
    break;
  case 'shime':
    if(isDate(b.sb)){ head='締め処理 '+jdate(b.sb); sp=nm+'の締め処理日は、'+sdate(b.sb)+'です。'; }
    else { head='締め処理日は未登録'; sp=nm+'の締め処理日は、登録されていません。'; ok=false; }
    if(isDate(b.nb)) { L.push('入金予定：'+jdate(b.nb)); sp+='入金予定は'+sdate(b.nb)+'です。'; }
    if(b.sh) L.push('支払条件：'+b.sh); motoLine();
    break;
  case 'chakko':
    if(isDate(b.cb)){
      var past=daysFrom(b.cb)<0;
      head=(past?'着工 ':'着工予定 ')+jdate(b.cb)+(rel(b.cb)?('（'+rel(b.cb)+'）'):'');
      sp=nm+'は、納まりナビの登録では'+sdate(b.cb)+(past?'に着工しています。':'より着工の予定です。');
      if(!past&&daysFrom(b.cb)>0) sp+=relS(b.cb)+'。';
    }else{
      head=pre?'着工はまだ決まっていません':'着工日は未登録'; ok=false;
      sp=nm+'は、'+(pre?('まだ'+st+'の段階で、着工日は決まっていません。'):'着工日が登録されていません。');
    }
    if(isDate(b.kb)) L.push('契約：'+jdate(b.kb));
    if(kan&&isDate(b.fb)) L.push('完成：'+jdate(b.fb)); else if(b.fy) L.push('完成予定：'+(isDate(b.fy)?jdate(b.fy):b.fy));
    if(b.ko) L.push('工法：'+b.ko); motoLine(); stLine();
    break;
  case 'kansei':
    if(kan&&isDate(b.fb)){ head='完成 '+jdate(b.fb); sp=nm+'は、'+sdate(b.fb)+'に完成しています。'; }
    else if(b.fy){ head='完成予定 '+(isDate(b.fy)?jdate(b.fy):b.fy)+(rel(b.fy)?('（'+rel(b.fy)+'）'):'');
      sp=nm+'の完成予定は、'+(isDate(b.fy)?sdate(b.fy):b.fy)+'です。'+(daysFrom(b.fy)>0?relS(b.fy)+'。':''); }
    else if(isDate(b.fb)){ head='完成予定 '+jdate(b.fb); sp=nm+'の完成予定は、'+sdate(b.fb)+'です。'; }
    else { head='完成予定は未登録'; ok=false; sp=nm+'の完成予定は、登録されていません。'; }
    if(isDate(b.cb)) L.push('着工：'+jdate(b.cb)); stLine(); motoLine();
    if(kou&&b.p!=='') sp+='進捗は'+b.p+'パーセントです。';
    break;
  case 'keiyaku':
    if(isDate(b.kb)){ head='契約 '+jdate(b.kb); sp=nm+'の契約日は、'+sdate(b.kb)+'です。'; }
    else { head='契約日は未登録'; ok=false; sp=nm+'の契約日は登録されていません。'+(pre?'まだ'+st+'の段階です。':''); }
    if(b.amt) L.push('請負金額：'+yen(b.amt)); if(b.sh) L.push('支払条件：'+b.sh); motoLine(); stLine();
    break;
  case 'shiharai':
    if(b.sh){ head=b.sh; sp=nm+'の支払条件は、'+b.sh+'です。'; } else { head='支払条件は未登録'; ok=false; sp=nm+'の支払条件は登録されていません。'; }
    if(isDate(b.nb)) { L.push('入金予定：'+jdate(b.nb)); sp+='入金予定は'+sdate(b.nb)+'です。'; }
    motoLine();
    var tk=tokui().moto.filter(function(m){ return norm(m.name)===norm(b.moto); })[0];
    if(tk&&tk.nyukin) L.push('客先登録：'+tk.nyukin+(tk.site?('／サイト '+tk.site):''));
    break;
  case 'rieki':
    var c=cost(b);
    if(b.amt&&c.sum){ var g=b.amt-c.sum, r=g/b.amt*100;
      head=(c.real&&kan?'利益 ':'利益見込 ')+yen(g)+'（'+r.toFixed(1)+'%）';
      sp=nm+'の'+(c.real&&kan?'利益は':'利益見込みは')+manS(g)+'、利益率'+r.toFixed(1)+'パーセントです。';
      L.push('請負金額：'+yen(b.amt)); L.push((c.real?'実績原価：':'予算原価：')+yen(c.sum)
        +'（材料 '+yen(b.a&&b.a.length?b.a[0]:(b.y[0]||0))+'／労務 '+yen(b.a&&b.a.length?b.a[1]:(b.y[1]||0))+'）');
    } else { head='利益は計算できません'; ok=false; sp=nm+'の利益は、金額の登録が足りず計算できません。'; }
    stLine(); motoLine();
    break;
  case 'shinchoku':
    if(kou&&b.p!==''){ head='進捗 '+b.p+'%'; sp=nm+'の進捗は'+b.p+'パーセントです。'; }
    else if(kan){ head='完成済（100%）'; sp=nm+'は完成しています。'; }
    else { head=st; sp=nm+'は、いま'+st+'の段階です。'; }
    if(isDate(b.cb)) L.push('着工：'+jdate(b.cb)); if(b.fy||b.fb) L.push((kan?'完成：':(isDate(b.fy)||!b.fy)?'完成予定：':'予定：')+(kan?jdate(b.fb):(isDate(b.fy)?jdate(b.fy):(b.fy||jdate(b.fb)))));
    motoLine();
    break;
  case 'nin':
    if(b.nin){ head=b.nin+'人工'; sp=nm+'は'+b.nin+'人工'+(kan?'かかりました。':'の予定です。');
      if(b.m&&b.un==='㎡') L.push('歩掛：'+(b.nin/b.m).toFixed(3)+' 人工/㎡（'+b.m+'㎡）'); }
    else { head='人工は未登録'; ok=false; sp=nm+'の人工は登録されていません。'; }
    break;
  case 'tanka':
    if(b.tan){ head=yen(b.tan)+'/'+(b.un||'㎡'); sp=nm+'の請負単価は、1'+(b.un||'平米')+'あたり'+b.tan+'円です。';
      if(b.m) L.push('数量：'+b.m+(b.un||'')+'　請負金額：'+yen(b.amt)); if(b.ko) L.push('工法：'+b.ko); }
    else { head='請負単価は未登録'; ok=false; sp=nm+'の請負単価は登録されていません。'; }
    break;
  case 'kingaku':
    if(b.amt){ head=yen(b.amt); sub=nm+'　請負金額'; sp=nm+'の請負金額は、'+manS(b.amt)+'です。';
      if(b.tan&&b.m) { L.push('内訳：'+b.m+(b.un||'')+' × '+yen(b.tan)); sp+='単価'+b.tan+'円、数量'+b.m+(b.un==='㎡'?'平米':(b.un||''))+'です。'; }
      var c2=cost(b); if(c2.sum) L.push((c2.real&&kan?'利益：':'利益見込：')+yen(b.amt-c2.sum)+'（'+((b.amt-c2.sum)/b.amt*100).toFixed(1)+'%）'); }
    else { head='請負金額は未登録'; ok=false; sp=nm+'の請負金額は登録されていません。'; }
    stLine(); motoLine();
    break;
  case 'kouhou':
    if(b.ko){ head=b.ko; sp=nm+'の工法は、'+b.ko.replace(/\([^)]*\)/,'')+'です。'; if(b.mk) { L.push('メーカー：'+b.mk+(b.sz?('　'+b.sz):'')); sp+='メーカーは'+b.mk+(b.sz?('、材料は'+b.sz):'')+'です。'; } if(b.m) L.push('数量：'+b.m+(b.un||'')); }
    else { head='工法は未登録'; ok=false; sp=nm+'の工法は登録されていません。'; }
    break;
  case 'maker':
    if(b.mk){ head=b.mk; sub=nm+(b.sz?('　'+b.sz):''); sp=nm+'のメーカーは'+b.mk+(b.sz?('、材料は'+b.sz):'')+'です。'; if(b.ko) L.push('工法：'+b.ko); }
    else { head='メーカーは未登録'; ok=false; sp=nm+'のメーカーは登録されていません。'; }
    break;
  case 'suryo':
    if(b.m){ head=b.m+(b.un||''); sp=nm+'の数量は、'+b.m+(b.un==='㎡'?'平米':(b.un||''))+'です。'; if(b.ko) L.push('工法：'+b.ko); if(b.tan) L.push('単価：'+yen(b.tan)+'　請負金額：'+yen(b.amt)); }
    else { head='数量は未登録'; ok=false; sp=nm+'の数量は登録されていません。'; }
    break;
  case 'addr':
    if(b.addr){ head=b.addr; sp=nm+'は、'+b.addr+'です。'; } else { head='住所は未登録'; ok=false; sp=nm+'の住所は登録されていません。'; }
    motoLine(); stLine();
    break;
  case 'moto':
    if(b.moto){ head=b.moto; sp=nm+'の元請は、'+b.moto+'です。'; if(b.sh) L.push('支払条件：'+b.sh); } else { head='元請は未登録'; ok=false; sp=nm+'の元請は登録されていません。'; }
    break;
  case 'status':
    head=st+(kou&&b.p!==''?('　進捗 '+b.p+'%'):''); sp=nm+'は、いま'+st+(kou&&b.p!==''?('、進捗'+b.p+'パーセント'):'')+'です。';
    if(isDate(b.cb)) L.push((daysFrom(b.cb)<0?'着工：':'着工予定：')+jdate(b.cb));
    if(kan&&isDate(b.fb)) L.push('完成：'+jdate(b.fb)); else if(b.fy) L.push((isDate(b.fy)?'完成予定：':'予定：')+(isDate(b.fy)?jdate(b.fy):b.fy));
    if(isDate(b.nb)) L.push('入金予定：'+jdate(b.nb)); motoLine();
    if(!kan&&!kou&&b.fy&&!isDate(b.fy)) sp+='予定は、'+b.fy+'です。';
    if(b.tb) { L.push('備考：'+b.tb); sp+='備考、'+b.tb+'。'; }
    break;
  case 'biko':
    if(b.tb){ head=b.tb; sp=nm+'の備考は、'+b.tb+'です。'; } else { head='備考はありません'; sp=nm+'に備考はありません。'; }
    break;
  case 'defect':
    var tg=(defs()[b.code]||[]).map(function(k){ return DEFL[k]||k; });
    if(tg.length){ head=tg.join('・'); sp=nm+'の不具合・現場条件は、'+tg.join('、')+'です。'; }
    else { head='不具合タグはありません'; sp=nm+'に不具合タグは付いていません。'; }
    break;
  case 'zumen':
    var sv=saves().filter(function(s){ return s.code===b.code || (s.bukken&&norm(s.bukken)===norm(nm)); });
    if(sv.length){ head='図面 '+sv.length+'件'; sp=nm+'の図面は'+sv.length+'件保存されています。';
      sv.slice(0,5).forEach(function(s){ var ar=areaOfSave(s); L.push((s.name||'（無題）')+'　'+(s.date?String(s.date).slice(0,10):'')+(ar!=null?('　平場 '+ar.toFixed(1)+'㎡'):'')); });
      var a0=areaOfSave(sv[0]); if(a0!=null) sp+='最新の図面の平場は'+a0.toFixed(1)+'平米です。'; }
    else { head='図面はまだありません'; ok=false; sp=nm+'の図面は、まだ保存されていません。'; L.push('図面・積算でかいて「💾 保存」すると、ここから引けます'); }
    break;
  default: /* summary */
    head=nm; sub=st+(b.moto?('　'+b.moto):'');
    if(b.ko) L.push('工法：'+b.ko+(b.mk?('　'+b.mk):''));
    if(b.amt) L.push('請負金額：'+yen(b.amt)+(b.m?('（'+b.m+(b.un||'')+(b.tan?('×'+yen(b.tan)):'')+'）'):''));
    var dts=[]; if(isDate(b.kb)) dts.push('契約 '+jdate(b.kb)); if(isDate(b.cb)) dts.push('着工 '+jdate(b.cb));
    if(kan&&isDate(b.fb)) dts.push('完成 '+jdate(b.fb)); else if(b.fy) dts.push('完成予定 '+(isDate(b.fy)?jdate(b.fy):b.fy));
    if(dts.length) L.push(dts.join('　→　'));
    if(isDate(b.nb)) L.push('入金予定：'+jdate(b.nb)+(b.sh?('（'+b.sh+'）'):''));
    if(b.addr) L.push('住所：'+b.addr);
    if(b.tb) L.push('備考：'+b.tb);
    sp=nm+'は、'+st+(b.moto?('、元請は'+b.moto):'')+(b.ko?('、工法は'+b.ko.replace(/\([^)]*\)/,'')):'')+(b.amt?('、請負金額は'+manS(b.amt)):'')+'です。'
      +(kou&&isDate(b.fy||b.fb)?('完成予定は'+sdate(b.fy||b.fb)+'です。'):'')
      +(isDate(b.nb)&&(kou||kan||b.stk==='keiyaku')?('入金予定は'+sdate(b.nb)+'です。'):'');
  }
  return {ok:ok, head:head, sub:sub, lines:L, speak:sp, bk:b.code};
}
/* 保存図面の平場面積（保存の中身から自分で計算＝図面ページの関数は使わない） */
function areaOfSave(s){
  try{ var st=JSON.parse(s.data||'null'); if(!okObj(st)||!Array.isArray(st.polys)) return null;
    var sc=+st.scaleM||0.5, tot=0;
    st.polys.forEach(function(p){ if(!p||!Array.isArray(p.pts)||p.pts.length<3) return; var a=0, n=p.pts.length;
      for(var i=0;i<n;i++){ var u=p.pts[i], v=p.pts[(i+1)%n]; a+=(u.x*v.y-v.x*u.y); } tot+=Math.abs(a)/2*sc*sc; });
    return tot; }catch(_){ return null; }
}

/* ---------- 元請の答え（物件名に当たらないとき） ---------- */
function motoAnswer(mn, fi, B){
  var arr=B.filter(function(b){ return b.moto===mn; }), L=[], head='', sp='';
  var tk=tokui().moto.filter(function(m){ return norm(m.name)===norm(mn); })[0];
  if(fi==='nyukin'||fi==='shime'){
    var up=arr.filter(function(b){ return isDate(b.nb) && daysFrom(b.nb)>=0 && b.stk!=='mit'&&b.stk!=='chosa'&&b.stk!=='hikiai'; })
             .sort(function(a,b){ return a.nb<b.nb?-1:1; });
    if(up.length){ var f=up[0]; head='次の入金 '+jdate(f.nb)+'（'+rel(f.nb)+'）'; L.push(f.name+'　'+yen(f.amt||0));
      sp=mn+'の次の入金予定は、'+sdate(f.nb)+'、'+f.name+'の'+manS(f.amt||0)+'です。';
      up.slice(1,4).forEach(function(b){ L.push('つづいて '+jdate(b.nb)+'　'+b.name+'　'+yen(b.amt||0)); });
      if(up.length>1) sp+='そのあと'+(up.length-1)+'件の入金予定があります。'; }
    else { var last=arr.filter(function(b){ return isDate(b.nb); }).sort(function(a,b){ return a.nb<b.nb?1:-1; })[0];
      head='これからの入金予定はありません'; sp=mn+'で、これからの入金予定は登録されていません。';
      if(last) { L.push('直近：'+jdate(last.nb)+'　'+last.name); sp+='直近は'+sdate(last.nb)+'、'+last.name+'でした。'; } }
    var sh=(tk&&(tk.nyukin||tk.joken))||uniq(arr.map(function(b){return b.sh||'';}).filter(Boolean))[0];
    if(sh){ L.push('支払条件：'+sh); sp+='支払条件は'+sh+'です。'; }
    return {ok:!!up.length, head:head, sub:mn, lines:L, speak:sp};
  }
  if(fi==='shiharai'){
    var sh2=(tk&&(tk.nyukin||tk.joken))||uniq(arr.map(function(b){return b.sh||'';}).filter(Boolean)).join('／');
    if(sh2){ return {ok:true, head:sh2, sub:mn, lines:tk&&tk.site?['支払サイト：'+tk.site]:[], speak:mn+'の支払条件は、'+sh2+'です。'}; }
    return miss(mn+'の支払条件は登録がありません', [], mn+'の支払条件は登録されていません。');
  }
  /* 一覧（概要） */
  var cnt={}; arr.forEach(function(b){ cnt[b.st]=(cnt[b.st]||0)+1; });
  var tot=0; arr.forEach(function(b){ if(b.stk==='kou'||b.stk==='kan'||b.stk==='keiyaku') tot+=(+b.amt||0); });
  head=mn+'　'+arr.length+'件'; 
  L.push(Object.keys(cnt).map(function(k){ return k+' '+cnt[k]+'件'; }).join('／'));
  L.push('受注済（契約済＋施工中＋完成済）の合計：'+yen(tot));
  arr.filter(function(b){return b.stk==='kou'||b.stk==='keiyaku';}).slice(0,5).forEach(function(b){ L.push(b.st+'　'+b.name+(isDate(b.fy||b.fb)?('　完成予定 '+jdate(b.fy||b.fb)):'')); });
  var act=arr.filter(function(b){return b.stk==='kou';}).length;
  sp=mn+'の現場は全部で'+arr.length+'件、'+(act?('施工中が'+act+'件、'):'')+'受注済の合計は'+manS(tot)+'です。';
  return {ok:true, head:head, lines:L, speak:sp};
}

/* ---------- 一覧・集計 ---------- */
function listAnswer(q, B, o){
  var arr=B.slice(), desc=[], sp='', L=[], head='';
  if(o.moto){ arr=arr.filter(function(b){ return b.moto===o.moto; }); desc.push(o.moto); }
  if(o.area){ arr=arr.filter(function(b){ return String(b.addr||'').indexOf(o.area)>=0; }); desc.push(o.area); }
  if(o.stK){ arr=arr.filter(function(b){ return b.stk===o.stK; }); desc.push(stName(o.stK)); }
  var t=now(), y=t.getFullYear(), m=t.getMonth();
  var monthF=null;
  if(/今月/.test(q)) monthF=[y,m]; else if(/来月/.test(q)) monthF=[m===11?y+1:y,(m+1)%12]; else if(/先月/.test(q)) monthF=[m===0?y-1:y,(m+11)%12];
  var fi=o.fi;
  if(fi==='nyukin'){
    arr=arr.filter(function(b){ return isDate(b.nb) && (b.stk==='kou'||b.stk==='kan'||b.stk==='keiyaku'); });
    if(monthF) arr=arr.filter(function(b){ var d=dparse(b.nb); return d.getFullYear()===monthF[0]&&d.getMonth()===monthF[1]; });
    else arr=arr.filter(function(b){ return daysFrom(b.nb)>=0; });
    arr.sort(function(a,b){ return a.nb<b.nb?-1:1; });
    var sum=0; arr.forEach(function(b){ sum+=(+b.amt||0); });
    head=(monthF?((monthF[1]+1)+'月の入金予定 '):'これからの入金予定 ')+arr.length+'件　'+yen(sum);
    arr.slice(0,8).forEach(function(b){ L.push(jdate(b.nb)+'　'+b.name+'　'+yen(b.amt||0)+(b.moto?('　'+b.moto):'')); });
    sp=(desc.length?desc.join('、')+'で、':'')+(monthF?((monthF[1]+1)+'月の入金予定は'):'これからの入金予定は')+arr.length+'件、合計'+manS(sum)+'です。'
      +(arr[0]?('いちばん近いのは'+sdate(arr[0].nb)+'、'+arr[0].name+'です。'):'');
    return {ok:arr.length>0, head:head, sub:desc.join('・'), lines:L.length?L:['該当する入金予定はありません'], speak:sp};
  }
  if(fi==='chakko'||fi==='kansei'){
    var key=(fi==='chakko')?'cb':'fy', lab=(fi==='chakko')?'着工':'完成';
    arr=arr.filter(function(b){ var v=b[key]||(fi==='kansei'?b.fb:''); return isDate(v)&&(b.stk!=='kan'||fi==='kansei'); });
    if(monthF) arr=arr.filter(function(b){ var d=dparse(b[key]||b.fb); return d.getFullYear()===monthF[0]&&d.getMonth()===monthF[1]; });
    else arr=arr.filter(function(b){ return daysFrom(b[key]||b.fb)>=0; });
    arr.sort(function(a,b){ return (a[key]||a.fb)<(b[key]||b.fb)?-1:1; });
    head=(monthF?((monthF[1]+1)+'月'):'これから')+lab+'の現場 '+arr.length+'件';
    arr.slice(0,8).forEach(function(b){ L.push(jdate(b[key]||b.fb)+'　'+b.name+(b.moto?('　'+b.moto):'')); });
    sp=(desc.length?desc.join('、')+'で、':'')+(monthF?((monthF[1]+1)+'月に'):'これから')+lab+'の現場は'+arr.length+'件です。'+(arr[0]?('いちばん近いのは'+sdate(arr[0][key]||arr[0].fb)+'、'+arr[0].name+'です。'):'');
    return {ok:arr.length>0, head:head, sub:desc.join('・'), lines:L.length?L:['該当する現場はありません'], speak:sp};
  }
  if(o.amt){ arr=arr.filter(function(b){ var a=+b.amt||0; return a>0 && a>=o.amt.lo && a<=o.amt.hi; }); desc.push(o.amt.label); }
  /* ★§2035 「全部で何件？」「物件は何件ありますか」＝絞り込みなしの件数も答える */
  if(!desc.length && /何件|全部|全体|すべて|総数|合計/.test(q) && /現場|物件|案件/.test(q)) desc.push('登録している全部');
  if(!desc.length && !/現場|物件/.test(q)) return null;      /* 絞り込みが無い「一覧」は答えない */
  if(!desc.length) return null;
  if(!arr.length){ var L0=[];
    if(o.amt){ var all=B.filter(function(b){ return +b.amt>0; }).sort(function(a,b){ return b.amt-a.amt; });
      if(all[0]) L0.push('登録でいちばん大きいのは '+all[0].name+'　'+yen(all[0].amt)); }
    return {ok:false, head:desc.join('・')+'の現場はありません', lines:L0, speak:desc.join('、')+'の現場は登録にありません。'}; }
  var cnt={}; arr.forEach(function(b){ cnt[b.st]=(cnt[b.st]||0)+1; });
  var tot=0; arr.forEach(function(b){ if(b.stk==='kou'||b.stk==='kan'||b.stk==='keiyaku') tot+=(+b.amt||0); });
  head=desc.join('・')+'の現場 '+arr.length+'件';
  if(!o.stK) L.push(Object.keys(cnt).map(function(k){ return k+' '+cnt[k]+'件'; }).join('／'));
  var ord={kou:0,keiyaku:1,mit:2,chosa:3,hikiai:4,kan:5};
  if(o.amt){   /* 金額で絞ったときは、金額の大きい順・金額つき */
    arr.sort(function(a,b){ return (+b.amt||0)-(+a.amt||0); });
    var asum=0; arr.forEach(function(b){ asum+=(+b.amt||0); });
    arr.slice(0,10).forEach(function(b){ L.push(yen(b.amt)+'　'+b.name+'　'+b.st+(b.moto?('　'+b.moto):'')); });
    if(arr.length>10) L.push('ほか '+(arr.length-10)+'件');
    L.push('合計 '+yen(asum));
    sp=desc.join('、')+'の現場は'+arr.length+'件です。'
      +arr.slice(0,3).map(function(b){ return b.name.split(/[ 　]/)[0]+'が'+manS(b.amt); }).join('、')+(arr.length>3?'、ほか'+(arr.length-3)+'件です。':'です。');
    return {ok:true, head:head, sub:o.amt.how==='前後'?'「前後」は ±2割（'+okuMan(o.amt.lo)+'〜'+okuMan(o.amt.hi)+'）で数えています':'', lines:L, speak:sp, list:arr.slice(0,10).map(function(b){ return b.code; })};
  }
  arr.sort(function(a,b){ return (ord[a.stk]!=null?ord[a.stk]:9)-(ord[b.stk]!=null?ord[b.stk]:9); });   /* ★§2035 施工中（0）が後ろに回っていた */
  arr.slice(0,10).forEach(function(b){ L.push(b.st+'　'+b.name+(b.stk==='kou'&&b.p!==''?('　進捗'+b.p+'%'):'')+(isDate(b.cb)&&b.stk==='keiyaku'?('　着工 '+jdate(b.cb)):'')); });
  if(arr.length>10) L.push('ほか '+(arr.length-10)+'件');
  if(desc[0]==='登録している全部') return {ok:true, head:head, lines:L, speak:'登録している現場は、全部で'+arr.length+'件です。'+Object.keys(cnt).map(function(k){ return k.replace(/^見積済\((.*?)\)$/,'$1')+'が'+cnt[k]+'件'; }).join('、')+'です。'};
  sp=desc.join('、')+'の現場は'+arr.length+'件です。'+(o.stK?'':(cnt['施工中']?('施工中が'+cnt['施工中']+'件、'):''))
    +arr.slice(0,3).map(function(b){ return b.name; }).join('、')+(arr.length>3?'、ほか'+(arr.length-3)+'件です。':'です。');
  return {ok:true, head:head, lines:L, speak:sp};
}

/* ---------- 連絡先 ---------- */
function contactAnswer(q, qN, bk, motoN){
  var T=tokui(), all=T.moto.concat(T.shi);
  var pc=pick(qN, all, function(o){ return (o.name||'')+' '+(o.tanto||''); }, 2);
  var c=pc.best;
  if(!c && bk && bk.moto) c=all.filter(function(o){ return norm(o.name)===norm(bk.moto); })[0]||null;
  if(!c && motoN) c=all.filter(function(o){ return norm(o.name)===norm(motoN); })[0]||null;
  if(!c){
    var nm=motoN||(bk&&bk.moto)||'';
    /* 客先登録に無くても、物件一覧が知っていること（支払条件・件数）は答える。電話は推測しない */
    var arr=nm?buks().filter(function(b){ return b.moto===nm; }):[];
    var sh=uniq(arr.map(function(b){ return b.sh||''; }).filter(Boolean)).join('／');
    var L0=['電話・担当者は未登録です（ホーム →「客先登録」に登録すると、ここから引けます）'];
    if(sh) L0.unshift('支払条件：'+sh);
    if(arr.length) L0.push('現場：'+arr.length+'件（'+arr.slice(0,3).map(function(b){return b.name;}).join('／')+(arr.length>3?'…':'')+'）');
    return {ok:false, head:nm?(nm+'　電話・担当は未登録'):'その相手は客先登録にありません', sub:nm||'', lines:L0,
      speak:(nm?nm+'の':'その相手の')+'電話番号と担当者は、まだ登録されていません。'+(sh?('支払条件は'+sh+'です。'):'')};
  }
  var L=[];
  if(c.tel&&c.tel!=='—')   L.push('電話：'+c.tel);
  if(c.tanto) L.push('担当：'+c.tanto);
  if(c.mail&&c.mail!=='—')  L.push('メール：'+c.mail);
  if(c.nyukin) L.push('入金：'+c.nyukin+(c.site?('（サイト '+c.site+'）'):''));
  if(c.shiharai||c.joken) L.push('支払条件：'+(c.shiharai||c.joken));
  if(c.memo) L.push('メモ：'+c.memo);
  return {ok:true, head:(c.name||''), sub:c.tanto||'', lines:L.length?L:['登録は名前だけです'],
          speak:(c.name||'')+'です。'+(c.tanto?('担当は'+c.tanto+'。'):'')+((c.tel&&c.tel!=='—')?('電話は、'+String(c.tel).replace(/-/g,'、')+'です。'):'電話の登録はありません。')
                +(c.nyukin?('入金は'+c.nyukin+'です。'):'')};
}

/* ---------- 材料の単価・数量・発注日（もとの得意技） ---------- */
function matAnswer(q, qN, bk, H, M){
  var it=matIntent(q);
  var lineNames={};
  H.forEach(function(h){ (Array.isArray(h.lines)?h.lines:[]).forEach(function(l){ if(okObj(l)&&l.n) lineNames[l.n]=1; }); });
  var matPool = Object.keys(lineNames).map(function(n){ return {n:n, _fromHist:1}; })
    .concat(M.map(function(m){ return {n:m.n, s:m.s, c2:m.c2, maker:m.maker, price:m.price, hist:m.hist, ou:m.ou, _m:m}; }));
  var pm=pick(qN, matPool, function(o){ return (o.n||'')+' '+(o.s||'')+' '+(o.c2||'')+' '+(o.maker||''); }, 3);
  var wantsMat=MATW.test(q) || /いくら|単価|価格|値段/.test(q);

  if(!pm.best){
    if(bk && /発注|一覧|なに|何を|買|仕入/.test(q)) return propSummary(bk, H);
    if(!wantsMat) return null;
    if(bk && !MATW.test(q)) return null;  /* 「〇〇いくら？」だけなら請負金額へ */
    var names=matPool.map(function(o){ return o.n; }).filter(function(x,i,a){ return x&&a.indexOf(x)===i; }).slice(0,6);
    return {ok:false, head:'その材料は見つかりませんでした',
      lines:[names.length?'下から選ぶと、その言い方を覚えます（次からは通ります）':'材料の名前を変えて、もう一度きいてください','例：「サン太平のプライマー、いくらで入ってた？」'],
      teach:{word:aliasWord(q, bk&&bk.name), names:names}, speak:'その材料は見つかりませんでした'};
  }
  var matName=pm.best.n;
  var found=null, others=[];
  H.forEach(function(h){
    (Array.isArray(h.lines)?h.lines:[]).forEach(function(l){
      if(!okObj(l)||!l.n) return; if(norm(l.n)!==norm(matName)) return;
      var rec={h:h, l:l};
      if(bk && String(h.gid)===String(bk.code)) { if(!found||h.date>found.h.date) found=rec; } else others.push(rec);
    });
  });
  var reg = pm.best._m || M.filter(function(m){ return norm(m.n)===norm(matName); })[0] || null;
  var regPrice = reg && reg.price>0 ? Math.round(reg.price) : null;
  var otherPrices = others.map(function(r){ return Math.round(r.l.p); }).filter(function(p){ return p>0; });

  if(bk && !found){
    var L1=['この現場（'+bk.name+'）の発注履歴に「'+matName+'」がありません'];
    if(otherPrices.length) L1.push('他の現場では '+uniq(otherPrices).map(yen).join('／')+' で入っています');
    if(regPrice) L1.push('材料登録の単価：'+yen(regPrice));
    return {ok:false, head:'この現場の登録がありません', lines:L1, speak:bk.name+'では、'+matName+'の発注履歴がありません'};
  }
  if(!bk && !found){
    if(!otherPrices.length && !regPrice)
      return miss('「'+matName+'」の単価が登録されていません', ['材料登録で単価を入れるか、発注すると記録されます']);
    var L2=['※現場が特定できませんでした。下は通常の単価です'];
    if(regPrice) L2.push('材料登録の単価：'+yen(regPrice)+(reg&&reg.ou?('／'+reg.ou):''));
    if(otherPrices.length) L2.push('直近の発注実績：'+uniq(otherPrices).map(yen).join('／'));
    if(reg && Array.isArray(reg.hist) && reg.hist.length){
      var p0=reg.hist[reg.hist.length-1];
      if(okObj(p0)&&p0.p>0) L2.push('価格改定：'+jdate(p0.d)+' に '+yen(p0.p)+' → 現在 '+yen(regPrice||p0.p));
    }
    L2.push('※現場名も一緒に言うと、その現場の単価が出ます');
    return {ok:true, head:'通常単価 '+yen(regPrice||otherPrices[0]), sub:matName, lines:L2,
            speak:'現場が特定できませんでした。'+matName+'の通常単価は、'+(regPrice||otherPrices[0])+'円です'};
  }
  var p=Math.round(found.l.p), base=regPrice, L=[], sp;
  if(base==null && otherPrices.length){ base=uniq(otherPrices).sort(function(a,b){return b-a;})[0]; }
  L.push('現場：'+bk.name+'（'+bk.code+'）');
  L.push('発注：'+jdate(found.h.date)+(vendorName(found.h.vid)?('　'+vendorName(found.h.vid)):'')+(found.h.no?('　'+found.h.no):''));
  if(found.l.q>0) L.push('数量：'+found.l.q+(found.l.u||'')+'　金額：'+yen(p*found.l.q));
  sp=bk.name+'の'+matName+'は、'+p+'円です。';
  if(base!=null && base!==p){
    var d=p-base;
    L.push(d<0 ? ('通常より '+yen(-d)+' 安く入っています（通常 '+yen(base)+'）') : ('通常より '+yen(d)+' 高く入っています（通常 '+yen(base)+'）'));
    sp += '通常より'+Math.abs(d)+'円'+(d<0?'安く':'高く')+'入っています。通常単価は'+base+'円です。';
  }else if(base!=null){ L.push('通常単価と同じです（'+yen(base)+'）'); sp += '通常単価と同じです。'; }
  else{ L.push('※通常単価は材料登録に入っていません（入れると差が出ます）'); }
  if(it==='qty' && found.l.q>0) return {ok:true, head:found.l.q+(found.l.u||''), lines:L, speak:bk.name+'の'+matName+'は、'+found.l.q+(found.l.u||'')+'です'};
  if(it==='date') return {ok:true, head:jdate(found.h.date), lines:L, speak:bk.name+'の'+matName+'は、'+sdate(found.h.date)+'に発注しています'};
  return {ok:true, head:yen(p), sub:matName, lines:L, speak:sp};
}
function propSummary(bk, H){
  var rows=[], tot=0;
  H.forEach(function(h){ if(String(h.gid)!==String(bk.code)) return;
    (Array.isArray(h.lines)?h.lines:[]).forEach(function(l){ if(okObj(l)&&l.n){ rows.push(l.n+'　'+yen(l.p)+(l.q>0?('　×'+l.q+(l.u||'')):'')); tot+=(+l.p||0)*(+l.q||0); } }); });
  if(!rows.length) return {ok:false, head:bk.name, lines:['この現場の発注履歴はまだありません'], speak:bk.name+'の発注履歴はまだありません'};
  return {ok:true, head:bk.name+'　発注 '+rows.length+'件', sub:tot?('合計 '+yen(tot)):'', lines:['発注した材料：'].concat(rows),
    speak:bk.name+'の発注は'+rows.length+'件'+(tot?('、合計'+manS(tot)):'')+'です'};
}

/* ============================================================
   読み上げ（声）
   ★2026-09-04j 「機械音声で聞いてて不快。最新AIと同じレベルで流暢に」
   ①端末の声の中からいちばん自然なものを自動で選ぶ（Siri／拡張／Natural／Google を優先）。設定で選び直せる
   ②文を句点で切って1文ずつ渡す＝間（ま）が入って聞きやすい。文字は声と同時に流れる
   ③「高品質音声」＝クラウドTTS（OpenAI の gpt-4o-mini-tts）。利用者が自分のAPIキーを入れたときだけ使う。
     通信できない・失敗したときは①に戻る。★答えを作る側にAIは使っていない（数字は検索のまま）
   ============================================================ */
var SPK_KEY='nn_ask_spk_v1', VKEY='nn_ask_voice_v1', RKEY='nn_ask_rate_v1', TKEY='nn_ask_tts_v1';
var speakOn=(ls(SPK_KEY)!=='0');
var voices=[], jaVoice=null;
function rankVoice(v){
  var n=((v.name||'')+' '+(v.voiceURI||'')).toLowerCase(), s=0;
  if(/siri/.test(n)) s+=60;
  if(/premium|拡張|enhanced|プレミアム/.test(n)) s+=50;
  if(/natural|neural|multilingual/.test(n)) s+=45;
  if(/google/.test(n)) s+=30;
  if(/nanami|keita|ayumi|ichiro|haruka/.test(n)) s+=20;
  if(/o-?ren|otoya|hattori|kyoko|eddy|flo|reed|sandy|shelley|grandma|grandpa/.test(n)) s+=12;
  if(/compact|コンパクト/.test(n)) s-=30;
  if(v.default) s+=2;
  return s;
}
function pickVoice(){
  try{
    voices=(speechSynthesis.getVoices()||[]).filter(function(v){ return /^ja/i.test(v.lang||''); });
    var want=ls(VKEY);
    jaVoice=null;
    if(want) jaVoice=voices.filter(function(v){ return v.voiceURI===want||v.name===want; })[0]||null;
    if(!jaVoice) jaVoice=voices.slice().sort(function(a,b){ return rankVoice(b)-rankVoice(a); })[0]||null;
  }catch(_){}
}
try{ if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged=function(){ pickVoice(); try{ renderVoiceSel(); }catch(_){} }; } }catch(_){}
function rate(){ var r=parseFloat(ls(RKEY)); return (r>=0.6&&r<=1.6)?r:1.0; }
function ttsCfg(){ try{ var v=JSON.parse(ls(TKEY)||'null'); return okObj(v)?v:{}; }catch(_){ return {}; } }
function useCloud(){ return hasKey(); }   /* ★§2036 鍵がある＝AIで聞く（声の読み上げは useCloudTTS で別に選ぶ） */

/* 文を1文ずつに切る（長い文は「、」でも切る） */
function chunks(t){
  /* ★lookbehind の正規表現は古いiPhoneで読み込み自体が止まるので使わない（手で切る） */
  var parts=[], buf='', src=String(t||'').replace(/\s+/g,' ');
  for(var i=0;i<src.length;i++){ buf+=src[i]; if(/[。！？!?]/.test(src[i])){ parts.push(buf.trim()); buf=''; } }
  if(buf.trim()) parts.push(buf.trim());
  parts=parts.filter(Boolean);
  var out=[]; parts.forEach(function(p){
    if(p.length<=46){ out.push(p); return; }
    var i=p.indexOf('、', Math.floor(p.length*0.4));
    if(i>0 && i<p.length-4){ out.push(p.slice(0,i+1)); out.push(p.slice(i+1)); } else out.push(p);
  });
  return out;
}
var curSpeak=null;                 /* いま話している答え（{stop, ...}） */
function stopSpeak(){
  try{ if(curSpeak&&curSpeak.stop) curSpeak.stop(); }catch(_){}
  curSpeak=null;
  try{ speechSynthesis.cancel(); }catch(_){}
  try{ if(audioEl){ audioEl.pause(); } }catch(_){}
}
/* 端末の声で話す。onProgress(文字数) で文字が追いつく。onEnd() で終わり */
function speakLocal(text, onProgress, onEnd){
  var cs=chunks(text), idx=0, off=0, done=false, timer=0, gotBoundary=false, stopped=false;
  function finish(){ if(done) return; done=true; if(timer){ clearInterval(timer); timer=0; } try{ onProgress&&onProgress(text.length); }catch(_){} try{ onEnd&&onEnd(); }catch(_){} }
  function next(){
    if(stopped) return;
    if(idx>=cs.length){ finish(); return; }
    var t=cs[idx], u=new SpeechSynthesisUtterance(t), start=off, t0=Date.now(), r=rate();
    u.lang='ja-JP'; u.rate=r; u.pitch=1.0;
    if(!jaVoice) pickVoice(); if(jaVoice) u.voice=jaVoice;
    gotBoundary=false;
    u.onboundary=function(e){ gotBoundary=true; try{ onProgress&&onProgress(start+(e.charIndex||0)); }catch(_){} };
    u.onend=function(){ off=start+t.length; idx++; try{ onProgress&&onProgress(off); }catch(_){} if(timer){ clearInterval(timer); timer=0; } setTimeout(next, 90); };
    u.onerror=function(){ off=start+t.length; idx++; if(timer){ clearInterval(timer); timer=0; } setTimeout(next, 30); };
    /* 境目の合図（onboundary）が来ない端末＝時間で文字を進める（1秒に約7文字×速さ） */
    if(timer) clearInterval(timer);
    timer=setInterval(function(){ if(gotBoundary) return; var n=Math.floor((Date.now()-t0)/1000*7*r); try{ onProgress&&onProgress(Math.min(start+n, start+t.length)); }catch(_){} }, 80);
    try{ speechSynthesis.speak(u); }catch(_){ u.onerror(); }
  }
  try{ speechSynthesis.cancel(); speechSynthesis.resume(); }catch(_){}
  next();
  return {stop:function(){ stopped=true; if(timer){ clearInterval(timer); timer=0; } done=true; }};
}
/* ★クラウドTTS（利用者のAPIキー）。iPhoneでは「操作の中」で一度 Audio を鳴らしておかないと後から鳴らせない（unlock） */
var audioEl=null, audioUnlocked=false;
function unlockAudio(){
  try{
    if(!audioEl){ audioEl=new Audio(); audioEl.preload='auto'; }
    if(audioUnlocked) return;
    audioEl.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    var pr=audioEl.play(); if(pr&&pr.then) pr.then(function(){ audioUnlocked=true; },function(){});
  }catch(_){}
}
function speakCloud(text, onProgress, onEnd, onFail){
  var c=ttsCfg(), stopped=false, url=null, tm=0;
  function fail(){ if(stopped) return; stopped=true; if(tm){ clearInterval(tm); } try{ onFail&&onFail(); }catch(_){} }
  try{
    fetch('https://api.openai.com/v1/audio/speech',{method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.key},
      body:JSON.stringify({model:c.model||'gpt-4o-mini-tts', voice:c.voice||'nova', input:String(text), response_format:'mp3', speed:rate(),
        instructions:'日本の建設会社のアシスタント。落ち着いた自然な日本語で、数字と固有名詞をはっきり。早口にしない。'})})
    .then(function(r){ if(!r.ok) throw new Error('tts '+r.status); return r.blob(); })
    .then(function(b){
      if(stopped) return;
      url=URL.createObjectURL(b);
      if(!audioEl) audioEl=new Audio();
      audioEl.src=url; audioEl.playbackRate=1.0;
      audioEl.onended=function(){ if(stopped) return; stopped=true; if(tm) clearInterval(tm); try{ onProgress&&onProgress(text.length); }catch(_){} try{ onEnd&&onEnd(); }catch(_){} try{ URL.revokeObjectURL(url); }catch(_){} };
      audioEl.onerror=fail;
      tm=setInterval(function(){ try{ if(audioEl.duration>0) onProgress&&onProgress(Math.floor(text.length*audioEl.currentTime/audioEl.duration)); }catch(_){} }, 60);
      var pr=audioEl.play(); if(pr&&pr.then) pr.then(null, fail);
    }).catch(fail);
  }catch(_){ fail(); }
  return {stop:function(){ stopped=true; if(tm) clearInterval(tm); try{ audioEl&&audioEl.pause(); }catch(_){} }};
}
function speak(text, onProgress, onEnd){
  stopSpeak();
  if(!text) { try{ onEnd&&onEnd(); }catch(_){} return; }
  if(!('speechSynthesis' in window) && !useCloudTTS()){ try{ onProgress&&onProgress(text.length); onEnd&&onEnd(); }catch(_){} return; }
  if(useCloudTTS()){
    curSpeak=speakCloud(text, onProgress, onEnd, function(){ curSpeak=speakLocal(text, onProgress, onEnd); });
  }else curSpeak=speakLocal(text, onProgress, onEnd);
}
try{
  window.addEventListener('pagehide', stopSpeak);
  document.addEventListener('visibilitychange', function(){ if(document.hidden) stopSpeak(); });
}catch(_){}

/* ============================================================
   ★§2033 画面を作り直した（本人「きくは客がお金を払う部分。全力で」）
   ナスタPRサイトの音声画面の作り：暗い画面・大きな緑の「押して話す」・話したそばから文字が出る・青い候補。
   ・話している途中から、文字は入力欄に大きく出る（聞き違いの直しも、その場でかける）
   ・話している途中から、答えの下書き（どの現場か・答え）を出す＝言い終わる前に分かる
   ・言い終わったら答えを確定し、声で読む。答えは金額・日付を大きく、続けて聞く項目はボタンで
   ============================================================ */
var CSS = ''
+'#nnAsk{position:fixed; inset:0; z-index:100000; background:rgba(6,8,11,.62); display:none; align-items:flex-start; justify-content:center;}'
+'#nnAsk.on{display:flex;}'
+'#nnAskBox{--bg:#14181e; --pn:#1d2229; --cd:#262c35; --ln:#3a424d; --tx:#eef1f5; --mu:#9aa3ae; --bl:#3d6fb8; --bl2:#9cc0f5; --gr:#2f8a4c; --gr2:#3fae63; --rd:#c9473a; --am:#e0a630;'
+'  background:var(--bg); width:100%; max-width:600px; height:100%; display:flex; flex-direction:column; color:var(--tx);'
+'  font-family:"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif;'
+'  padding-top:env(safe-area-inset-top,0px); padding-bottom:env(safe-area-inset-bottom,0px);}'
+'#nnAskBox button{font-family:inherit; -webkit-tap-highlight-color:transparent;}'
/* 上の帯 */
+'#nnAskHd{flex:none; display:flex; align-items:center; gap:8px; padding:7px 8px 7px 14px; background:var(--pn); border-bottom:1px solid var(--ln);}'
+'#nnAskHd .ttl{display:flex; align-items:baseline; gap:8px; min-width:0;}'
+'#nnAskHd .ttl b{font-size:19px; font-weight:900; letter-spacing:.08em;}'
+'#nnAskHd .ttl small{font-size:11px; color:var(--mu); font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
+'#nnAskHd .sp{margin-left:auto; display:flex; gap:6px; flex:none;}'
+'#nnAskHd .sp button{height:34px; min-width:34px; padding:0 9px; border:1px solid var(--ln); background:transparent; color:var(--tx); border-radius:6px; font-size:12px; font-weight:800; cursor:pointer; white-space:nowrap;}'
+'#nnAskHd #nnAskSpk.on{background:var(--bl); border-color:var(--bl); color:#fff;}'
+'#nnAskHd .x{font-size:18px; line-height:1;}'
/* 話す場所（舞台）：押して話す → 話した文字 → 状態 */
+'#nnAskStage{flex:none; padding:10px 12px 8px; background:var(--pn); border-bottom:1px solid var(--ln);}'
+'#nnAskMic{position:relative; width:100%; height:54px; border:0; border-radius:8px; cursor:pointer; color:#fff; font-size:17px; font-weight:900; letter-spacing:.06em;'
+'  display:flex; align-items:center; justify-content:center; gap:10px; background:var(--gr); box-shadow:0 3px 0 #1b5a31;}'
+'#nnAskMic:active{transform:translateY(2px); box-shadow:0 1px 0 #1b5a31;}'
+'#nnAskMic svg{width:22px; height:22px; fill:none; stroke:#fff; stroke-width:2.2; stroke-linecap:round;}'
+'#nnAskMic svg rect{fill:#fff; stroke:none;}'
+'#nnAskMic .l1,#nnAskMic .l2,#nnAskMic .l3{display:none;}'
+'#nnAskMic.rec{background:var(--rd); box-shadow:0 3px 0 #7d241b;} #nnAskMic.rec .l0{display:none;} #nnAskMic.rec .l1{display:inline;}'
+'#nnAskMic.wait{background:var(--am); color:#241a05; box-shadow:0 3px 0 #8a6312;} #nnAskMic.wait .l0,#nnAskMic.wait .l1{display:none;} #nnAskMic.wait .l2{display:inline;}'
+'#nnAskMic.wait svg{stroke:#241a05;} #nnAskMic.wait svg rect{fill:#241a05;}'
+'#nnAskMic.arm{background:var(--am); color:#241a05; box-shadow:0 3px 0 #8a6312;} #nnAskMic.arm .l0{display:none;} #nnAskMic.arm .l3{display:inline;}'
+'#nnAskMic .eq{display:none; gap:3px; align-items:center; height:20px;}'
+'#nnAskMic.rec .eq{display:inline-flex;} #nnAskMic.rec svg{display:none;}'
+'#nnAskMic .eq i{display:block; width:4px; height:6px; background:#fff; border-radius:2px; animation:nnAskEq .9s ease-in-out infinite;}'
+'#nnAskMic .eq i:nth-child(2){animation-delay:.12s} #nnAskMic .eq i:nth-child(3){animation-delay:.24s} #nnAskMic .eq i:nth-child(4){animation-delay:.36s} #nnAskMic .eq i:nth-child(5){animation-delay:.48s}'
+'@keyframes nnAskEq{0%,100%{height:5px} 50%{height:19px}}'
+'#nnAskRow{display:flex; gap:6px; align-items:stretch; margin-top:8px;}'
+'#nnAskIn{flex:1; min-width:0; resize:none; height:62px; font-family:inherit; font-size:19px; font-weight:900; line-height:1.4; padding:7px 10px;'
+'  border:1px solid var(--ln); border-radius:6px; background:#0e1216; color:var(--tx); -webkit-appearance:none;}'
+'#nnAskIn::placeholder{color:#5f6874; font-weight:700; font-size:15px;}'
+'#nnAskIn:focus{outline:none; border-color:var(--bl2);}'
+'#nnAskIn.live{border-color:var(--rd); background:#1a1012;}'
+'#nnAskGo{flex:none; width:64px; border:0; border-radius:6px; background:var(--bl); color:#fff; font-size:15px; font-weight:900; cursor:pointer; box-shadow:0 3px 0 #23467d;}'
+'#nnAskGo:active{transform:translateY(2px); box-shadow:0 1px 0 #23467d;}'
+'#nnAskLive{margin-top:6px; min-height:18px; display:flex; gap:6px; align-items:baseline; flex-wrap:wrap;}'
+'#nnAskLive.e{display:none;}'
+'#nnAskLive .st{font-size:12.5px; font-weight:900; color:var(--bl2);}'
+'#nnAskLive .tx{font-size:12px; color:var(--mu); font-weight:700;}'
+'#nnAskLive .arrow{display:inline-block; margin-left:4px; animation:nnAskArrow 1s ease-in-out infinite; color:var(--am);}'
+'@keyframes nnAskArrow{0%,100%{transform:translate(0,0)} 50%{transform:translate(3px,3px)}}'
/* 話している途中の下書き */
+'#nnAskPv{display:none; margin-top:8px; padding:8px 10px; border:1px dashed var(--bl2); border-radius:6px; background:#18202b;}'
+'#nnAskPv.on{display:block;}'
+'#nnAskPv .k{font-size:10.5px; font-weight:900; color:var(--bl2); letter-spacing:.06em;}'
+'#nnAskPv .s{font-size:12.5px; font-weight:800; color:var(--mu); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
+'#nnAskPv .h{font-size:20px; font-weight:900; color:var(--tx); line-height:1.3; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
+'#nnAskPv .c{display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-top:5px;}'
/* 候補（ナスタの品番候補と同じ形：太字の名前＋小さく補足） */
+'.nnCand{display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-top:8px;}'
+'.nnCand .lab{grid-column:1/-1; font-size:11px; font-weight:900; color:var(--mu);}'
+'.nnCand button,#nnAskPv .c button{display:flex; flex-direction:column; align-items:flex-start; min-width:0; text-align:left; padding:5px 8px; border:1px solid var(--bl); background:#1f2b3d; color:var(--bl2); border-radius:6px; cursor:pointer; font-size:13.5px; font-weight:900;}'
+'.nnCand button b,#nnAskPv .c button b{max-width:100%; font-weight:900; line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; word-break:break-all;}'
+'.nnCand button small,#nnAskPv .c button small{max-width:100%; font-size:10px; color:var(--mu); font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
/* 答え */
+'#nnAskBody{flex:1; min-height:0; overflow-y:auto; padding:10px 12px 12px; -webkit-overflow-scrolling:touch;}'
+'.nnAns{background:var(--cd); border:1px solid var(--ln); border-left:5px solid var(--bl); border-radius:6px; padding:10px 12px; margin-bottom:10px;}'
+'.nnAns.ng{border-left-color:var(--am);}'
+'.nnAns .q{font-size:12.5px; color:var(--mu); font-weight:700; margin-bottom:6px;}'
+'.nnAns .q::before{content:"聞いたこと　"; font-size:10px; font-weight:900; color:#6f7884;}'
+'.nnAns .who{display:flex; align-items:center; gap:6px; font-size:10.5px; font-weight:900; color:var(--bl2);}'
+'.nnAns .who .bars{display:inline-flex; gap:2px; align-items:flex-end; height:11px; visibility:hidden;}'
+'.nnAns.speaking .who .bars{visibility:visible;}'
+'.nnAns .who .bars i{display:block; width:3px; height:4px; background:var(--bl2); animation:nnAskBar .9s ease-in-out infinite;}'
+'.nnAns .who .bars i:nth-child(2){animation-delay:.15s} .nnAns .who .bars i:nth-child(3){animation-delay:.3s} .nnAns .who .bars i:nth-child(4){animation-delay:.45s}'
+'@keyframes nnAskBar{0%,100%{height:4px} 50%{height:11px}}'
+'.nnAns .sub{font-size:13px; font-weight:900; color:var(--bl2); margin-top:4px;}'
+'.nnAns .hd{font-size:27px; font-weight:900; color:var(--tx); line-height:1.25; word-break:break-all; margin-top:1px;}'
+'.nnAns.ng .hd{font-size:17px; color:#ffcf7a;}'
+'.nnAns .say{font-size:13.5px; line-height:1.65; color:#cfd6de; font-weight:700; margin-top:5px; white-space:pre-wrap;}'
+'.nnAns .say .cur{display:inline-block; width:2px; height:1em; background:var(--bl2); vertical-align:-2px; margin-left:1px; animation:nnAskCur .8s steps(2) infinite;}'
+'@keyframes nnAskCur{0%{opacity:1} 100%{opacity:0}}'
+'.nnAns .note{margin-top:5px; font-size:11.5px; font-weight:800; color:#ffcf7a;}'
+'.nnAns .who .ai{margin-left:4px; padding:0 5px; border:1px solid var(--bl2); border-radius:3px; font-size:9.5px;}'
+'.nnAns ul{margin:7px 0 0; padding:7px 0 0 1.1em; border-top:1px solid var(--ln);}'
+'.nnAns li{font-size:13px; line-height:1.7; color:#d6dce3;}'
+'.nnAns .more{display:flex; flex-wrap:wrap; gap:5px; margin-top:8px;}'
+'.nnAns .more::before{content:"続けて聞く"; width:100%; font-size:10.5px; font-weight:900; color:var(--mu);}'
+'.nnAns .more button{padding:5px 10px; border:1px solid var(--ln); background:var(--pn); color:var(--tx); border-radius:6px; font-size:12px; font-weight:800; cursor:pointer;}'
+'.nnAns.old{opacity:.62; border-left-color:var(--ln);} .nnAns.old .hd{font-size:18px;} .nnAns.old ul,.nnAns.old .more,.nnAns.old .say{display:none;}'
/* はじめの画面：聞けること・例 */
+'.nnAns.tip{border-left-color:var(--am); background:#22252b;}'
+'.nnAns.tip .hd{font-size:15px; color:#ffd88a;}'
+'.nnAns.tip li{font-size:12px; line-height:1.6; color:var(--mu);}'
+'#nnAskEx{margin-top:2px;}'
+'.nnAns.tip.mini{background:transparent; border:0; padding:4px 0 0;} .nnAns.tip.mini .hd,.nnAns.tip.mini ul{display:none;}'
+'.nnAns.tip.mini #nnAskEx::before{content:"ほかの聞き方"; display:block; font-size:10.5px; font-weight:900; color:var(--mu); margin-bottom:3px;}'
+'#nnAskCats{display:flex; gap:5px; overflow-x:auto; padding:2px 0 6px; scrollbar-width:none;}'
+'#nnAskCats::-webkit-scrollbar{display:none}'
+'#nnAskCats button{flex:none; padding:5px 12px; border:1px solid var(--ln); background:transparent; color:var(--mu); border-radius:6px; font-size:12px; font-weight:900; cursor:pointer;}'
+'#nnAskCats button.on{background:var(--tx); border-color:var(--tx); color:var(--bg);}'
+'#nnAskExs{display:grid; grid-template-columns:1fr 1fr; gap:5px;}'
+'#nnAskExs button{min-width:0; text-align:left; padding:7px 9px; border:1px solid var(--ln); background:var(--cd); color:var(--tx); border-radius:6px; font-size:12.5px; font-weight:800; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
+'#nnAskExs button::before{content:"▶ "; color:var(--bl2); font-size:10px;}'
/* 設定（下からの小窓） */
+'#nnAskSet{display:none; position:fixed; inset:0; z-index:100001; background:rgba(6,8,11,.66); align-items:flex-end; justify-content:center;}'
+'#nnAskSet.on{display:flex;}'
+'#nnAskSet .pnl{background:var(--pn,#1d2229); color:#eef1f5; width:100%; max-width:600px; max-height:86%; overflow-y:auto; border-radius:10px 10px 0 0; border-top:1px solid #3a424d;'
+'  padding:10px 14px calc(16px + env(safe-area-inset-bottom,0px)); font-size:12.5px; font-family:"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN",sans-serif;}'
+'#nnAskSet .ph{display:flex; align-items:center; gap:8px; margin-bottom:4px;}'
+'#nnAskSet .ph b{font-size:15px; font-weight:900;}'
+'#nnAskSet .ph .x{margin-left:auto; width:36px; height:36px; font-size:18px; border:1px solid #3a424d; background:transparent; color:#eef1f5; border-radius:6px; cursor:pointer;}'
+'#nnAskSet h4{font-size:12.5px; font-weight:900; color:#9cc0f5; margin:12px 0 4px; padding-top:9px; border-top:1px solid #3a424d;}'
+'#nnAskSet h4:first-of-type{border-top:0; padding-top:0; margin-top:4px;}'
+'#nnAskSet .row{display:flex; align-items:center; gap:8px; margin:6px 0; flex-wrap:wrap;}'
+'#nnAskSet .row>b{flex:none; width:84px; font-size:12px; color:#9aa3ae;}'
+'#nnAskSet select,#nnAskSet input[type=text],#nnAskSet input[type=password]{font:inherit; font-size:13px; padding:6px 8px; border:1px solid #3a424d; border-radius:6px; background:#0e1216; color:#eef1f5; flex:1; min-width:0;}'
+'#nnAskSet input[type=range]{flex:1;}'
+'#nnAskSet small{display:block; color:#9aa3ae; font-size:11px; line-height:1.5; margin-top:2px;}'
+'#nnAskSet button{font:inherit; font-size:12px; font-weight:800; padding:6px 12px; border:1px solid #3d6fb8; background:#1f2b3d; color:#9cc0f5; border-radius:6px; cursor:pointer;}'
+'html[data-nnphone="1"] #nnAskHd .ttl small{display:none;}';

/* 例の質問（分野ごと）。★どれも端末の中の実データで答えられるものだけ */
var EXS={
  'お金':['サン太平の入金日は？','今月の入金予定は？','丸彦渡辺建設の次の入金は？','サン太平の請負金額は？','サン太平の利益は？'],
  '日程':['サン太平の着工日は？','発寒南倉庫の完成予定は？','これから着工の現場は？','今月完成の現場は？','篠路工場はいまどうなってる？'],
  '現場':['施工中の現場は？','札幌市西区の現場は？','丸彦渡辺建設の現場は？','サン太平の工法は？','サン太平の不具合は？'],
  '材料':['サン太平のプライマー いくら？','プライマーの通常単価は？','サン太平の発注は？','サン太平の図面ある？'],
  '連絡先':['丸彦渡辺建設の連絡先','北王リビングサービスの支払条件は？','大和ライフネクストの担当者は？']
};
var box=null, bodyEl=null, inEl=null, liveEl=null, pvEl=null, rec=null, curCat='お金';
var MICSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>';

function build(){
  if(box) return;
  var st=document.createElement('style'); st.id='nn-ask-css'; st.textContent=CSS;
  document.head.appendChild(st);
  box=document.createElement('div'); box.id='nnAsk';
  box.innerHTML=''
   +'<div id="nnAskBox">'
   +'  <div id="nnAskHd"><span class="ttl"><b>きく</b><small>登録したことを、声で調べる</small></span>'
   +'    <span class="sp"><button id="nnAskSpk" type="button">🔊</button>'
   +'    <button id="nnAskSetBtn" type="button" title="声の設定" aria-label="設定">⚙</button>'
   +'    <button class="x" id="nnAskX" type="button" aria-label="閉じる">✕</button></span></div>'
   +'  <div id="nnAskSet"><div class="pnl"></div></div>'
   +'  <div id="nnAskStage">'
   +'    <button id="nnAskMic" type="button" aria-label="押して話す">'+MICSVG+'<span class="eq"><i></i><i></i><i></i><i></i><i></i></span>'
   +'      <span class="l0">押して話す</span><span class="l1">聞いています</span><span class="l2">文字にしています…</span><span class="l3">キーボードの🎤で話す</span></button>'
   +'    <div id="nnAskRow">'
   +'      <textarea id="nnAskIn" rows="2" autocomplete="off" placeholder="話すと、ここにすぐ文字が出ます（文字で打ってもOK）"></textarea>'
   +'      <button id="nnAskGo" type="button">きく</button>'
   +'    </div>'
   +'    <div id="nnAskLive"><span class="st"></span><span class="tx"></span></div>'
   +'    <div id="nnAskPv"></div>'
   +'  </div>'
   +'  <div id="nnAskBody"></div>'
   +'</div>';
  document.body.appendChild(box);
  bodyEl=box.querySelector('#nnAskBody'); inEl=box.querySelector('#nnAskIn'); liveEl=box.querySelector('#nnAskLive'); pvEl=box.querySelector('#nnAskPv');
  box.querySelector('#nnAskX').onclick=close;
  box.addEventListener('pointerdown',function(e){ unlockAudio(); if(e.target===box) close(); });
  box.querySelector('#nnAskGo').onclick=function(){ ask(inEl.value); };
  inEl.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); ask(inEl.value); } });
  inEl.addEventListener('input', function(){ onInputForVoice(); if(!voiceArmed) preview(inEl.value); });
  spkBtn();
  box.querySelector('#nnAskSpk').onclick=function(){
    speakOn=!speakOn; spkBtn();
    try{ localStorage.setItem(SPK_KEY, speakOn?'1':'0'); }catch(_){}
    if(!speakOn) stopSpeak();
    else speak('読み上げをオンにしました');   /* 押した瞬間に声を出す＝iPhoneの許可もここで取れる */
  };
  box.querySelector('#nnAskSetBtn').onclick=function(){ var s=box.querySelector('#nnAskSet'); s.classList.toggle('on'); if(s.classList.contains('on')) renderSet(); };
  box.querySelector('#nnAskSet').addEventListener('pointerdown',function(e){ if(e.target===this) this.classList.remove('on'); });
  box.querySelector('#nnAskMic').onclick=mic;
  setLive('',''); 
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box.classList.contains('on')) close(); });
}
function spkBtn(){ var b=box.querySelector('#nnAskSpk'); b.classList.toggle('on',speakOn); b.textContent = speakOn?'🔊 声で答える':'🔈 声なし'; b.title=speakOn?'答えを声で読み上げています（押すと止める）':'読み上げは止めています（押すと声で答える）'; }
/* はじめの画面：聞けることと例（押すとそのまま聞ける） */
function renderTip(){
  var d=document.createElement('div'); d.className='nnAns tip';
  d.innerHTML='<div class="dtl"><div class="hd">緑のボタンを押して、そのまま話してください</div>'
   +'<ul><li>話したそばから文字が出て、言い終わる前に答えを探し始めます</li>'
   +'<li>日程・お金・工法・元請・住所・材料の単価・発注・図面・不具合——登録したことなら答えます</li>'
   +'<li>答えは端末の中の記録だけから。推測はしません。無いときは「登録がありません」と出ます</li></ul>'
   +'<div id="nnAskEx"><div id="nnAskCats"></div><div id="nnAskExs"></div></div></div>';
  bodyEl.appendChild(d); renderCats();
}
function renderCats(){
  var c=box.querySelector('#nnAskCats'), ex=box.querySelector('#nnAskExs'); if(!c||!ex) return; c.innerHTML=''; ex.innerHTML='';
  Object.keys(EXS).forEach(function(k){ var b=document.createElement('button'); b.type='button'; b.textContent=k; b.className=(k===curCat?'on':'');
    b.onclick=function(){ curCat=k; renderCats(); }; c.appendChild(b); });
  (EXS[curCat]||[]).forEach(function(t){ var b=document.createElement('button'); b.type='button'; b.textContent=t; b.onclick=function(){ unlockAudio(); ask(t); }; ex.appendChild(b); });
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
/* 状態の1行。live＝話している途中の文字（入力欄に大きく出し、答えの下書きも作る） */
function setLive(st, tx, live){
  try{
    if(live){ var v=fixHeard(String(tx||'')); inEl.value=v; inEl.classList.add('live'); preview(v); }
    else inEl.classList.remove('live');
    liveEl.querySelector('.st').textContent=st||'';
    liveEl.querySelector('.tx').textContent=live?'':(tx||'');
    liveEl.classList.toggle('e', !st && (live||!tx));
    var m=box.querySelector('#nnAskMic'); m.classList.toggle('wait', /文字にしています|音声の準備中/.test(st||''));
  }catch(_){}
}
/* 説明の文は最初の1回だけ。例のボタンは答えの下に残す（続けて聞きやすい） */
function hideHint(){ try{ bodyEl.querySelectorAll('.nnAns.tip').forEach(function(e){ e.classList.add('mini'); }); }catch(_){} }
/* 話している途中の下書き：いまの言葉で答えを引いてみて、どの現場か・答えを先に見せる（声は出さない） */
var pvT=0, pvLast='';
function preview(t){
  t=String(t||'').trim();
  if(pvT){ clearTimeout(pvT); pvT=0; }
  if(t.length<2){ pvLast=''; pvEl.classList.remove('on'); pvEl.innerHTML=''; return; }
  pvT=setTimeout(function(){ pvT=0; if(t===pvLast) return; pvLast=t;
    var a=null; try{ a=answer(t); }catch(_){}
    if(!a||(!a.ok&&!(a.cands&&a.cands.length))){ pvEl.classList.add('on'); pvEl.innerHTML='<div class="k">探しています…</div><div class="s">'+esc(t)+'</div>'; return; }
    var h='<div class="k">いまの言葉で見つかったもの</div>';
    if(a.sub) h+='<div class="s">'+esc(a.sub)+'</div>';
    if(a.ok&&!a.weak) h+='<div class="h">'+esc(a.head)+'</div>';
    pvEl.innerHTML=h; pvEl.classList.add('on'); hideHint();
    if(a.cands&&a.cands.length>1||a.weak){ var c=document.createElement('div'); c.className='c';
      (a.cands||[]).slice(0,4).forEach(function(o){ c.appendChild(candBtn(o,t)); }); pvEl.appendChild(c); }
  }, 90);
}
function clearPreview(){ if(pvT){ clearTimeout(pvT); pvT=0; } pvLast=''; if(pvEl){ pvEl.classList.remove('on'); pvEl.innerHTML=''; } }
/* 候補のボタン（太字の現場名＋小さく元請・状態） */
function candBtn(o,q){
  var b=document.createElement('button'); b.type='button';
  var nm=o.name||o.n||'', sm=[o.moto, o.stk?stName(o.stk):''].filter(Boolean).join('・');
  b.innerHTML='<b>'+esc(nm)+'</b>'+(sm?'<small>'+esc(sm)+'</small>':'');
  b.onclick=function(){ var w=genbaWord(q); if(w&&o.name) learnG(w,o.name);   /* ★§2030 選んだ現場を、その言い方で覚える（次からは迷わない） */
    ask(nm+' '+String(q||'').replace(/^.*?の/,'')); };
  return b;
}

/* ---------- 設定（声の種類・速さ・高品質音声） ---------- */
function renderVoiceSel(){
  var s=box&&box.querySelector('#nnAskVoice'); if(!s) return;
  s.innerHTML='<option value="">自動（いちばん自然な声）</option>'+voices.slice().sort(function(a,b){return rankVoice(b)-rankVoice(a);}).map(function(v){
    return '<option value="'+esc(v.voiceURI)+'"'+(ls(VKEY)===v.voiceURI?' selected':'')+'>'+esc(v.name)+(rankVoice(v)>=45?'（自然）':'')+'</option>'; }).join('');
  var n=box.querySelector('#nnAskVoiceNow'); if(n) n.textContent='いま：'+(jaVoice?jaVoice.name:'（日本語の声がありません）')+(useCloudTTS()?'／AIの声を使用':'');
}
function renderSet(){
  var w=box.querySelector('#nnAskSet'), s=w.querySelector('.pnl'), c=ttsCfg();
  s.innerHTML=''
   +'<div class="ph"><b>⚙ 声の設定</b><button class="x" id="nnAskSetX" type="button" aria-label="閉じる">✕</button></div>'
   +'<h4>読み上げの声（端末の声）</h4>'
   +'<div class="row"><b>声</b><select id="nnAskVoice"></select></div><small id="nnAskVoiceNow"></small>'
   +'<small>★iPhoneで声が機械っぽいとき：設定 → アクセシビリティ → 読み上げコンテンツ → 声 → 日本語 で「Kyoko（拡張）」や「Siri」の声を追加すると、ここに出て自然になります。</small>'
   +'<div class="row"><b>速さ</b><input id="nnAskRate" type="range" min="0.7" max="1.4" step="0.05" value="'+rate()+'"><span id="nnAskRateV">'+rate().toFixed(2)+'</span></div>'
   +'<h4>AIで聞く（OpenAIの鍵）＝ 声を正確に文字にして、質問の意味をAIが読み取る</h4>'
   +'<div class="row"><b>APIキー</b><input id="nnAskKey" type="password" placeholder="sk-… を貼り付け" value="'+esc(c.key||'')+'"></div>'
   +'<div class="row"><b>AIの種類</b><select id="nnAskAI">'+Object.keys(AI_MODELS).map(function(m){ return '<option value="'+m+'">'+esc(AI_MODELS[m])+'</option>'; }).join('')+'</select></div>'
   +'<div class="row"><b>答えの声</b><label style="display:flex;gap:6px;align-items:center;"><input id="nnAskTTS" type="checkbox"'+(c.tts===true?' checked':'')+'>AIの声にする（別料金）</label>'
   +'<select id="nnAskCV"><option value="nova">nova（女性・落ち着き）</option><option value="shimmer">shimmer（女性・明るい）</option><option value="alloy">alloy（中性）</option><option value="onyx">onyx（男性・低い）</option><option value="echo">echo（男性）</option></select></div>'
   +'<div class="row"><button id="nnAskKeySave" type="button">保存</button><button id="nnAskKeyTest" type="button">試す</button><span id="nnAskKeyMsg" style="font-weight:800;"></span></div>'
   +'<small>★鍵は、この端末の中にだけ保存されます。AIに送るのは「話した声」「質問の文」「現場の番号・名前・元請・状態」だけ。金額などの記録は送りません。</small>'
   +'<small>★数字はAIに作らせません。AIは「何を探すか」を決めるだけで、件数・金額・日付は端末の記録から数えます。AIにつながらないときは、いつもの方法で答えます。</small>'
   +'<small>★料金はOpenAIの利用者の支払いで、1回約0.3〜0.7円（安い種類は約0.1〜0.2円）。OpenAIの管理画面で「月の上限額」を決めておくと安心です。</small>';
  s.querySelector('#nnAskSetX').onclick=function(){ w.classList.remove('on'); };
  renderVoiceSel();
  var cv=s.querySelector('#nnAskCV'); cv.value=c.voice||'nova';
  s.querySelector('#nnAskVoice').onchange=function(){ try{ if(this.value) localStorage.setItem(VKEY,this.value); else localStorage.removeItem(VKEY); }catch(_){} pickVoice(); renderVoiceSel(); speak('この声で読み上げます'); };
  var rg=s.querySelector('#nnAskRate'); rg.oninput=function(){ s.querySelector('#nnAskRateV').textContent=(+this.value).toFixed(2); try{ localStorage.setItem(RKEY,this.value); }catch(_){} };
  rg.onchange=function(){ speak('この速さで読み上げます'); };
  var aiSel=s.querySelector('#nnAskAI'); aiSel.value=AI_MODELS[c.ai]?c.ai:'gpt-5.4-mini';
  var msg=s.querySelector('#nnAskKeyMsg');
  function save(){ var k=s.querySelector('#nnAskKey').value.trim(); cfgSet({key:k, ai:aiSel.value, tts:s.querySelector('#nnAskTTS').checked, voice:cv.value, model:'gpt-4o-mini-tts'}); renderVoiceSel(); return k; }
  s.querySelector('#nnAskKeySave').onclick=function(){ var k=save(); msg.textContent=k?(/^sk-/.test(k)?'保存しました。AIで聞きます':'鍵は「sk-」で始まります'):'鍵を消しました（いつもの方法で聞きます）'; };
  /* 試す：小さな質問を1回AIに送って、鍵と種類が使えるか確かめる */
  s.querySelector('#nnAskKeyTest').onclick=function(){ var k=save(); unlockAudio(); if(!hasKey()){ msg.textContent='鍵を貼ってから押してください'; return; }
    msg.textContent='確かめています…';
    aiCall('施工中の現場は何件？').then(function(j){ msg.textContent='○ 使えます（'+(ttsCfg().aiOk||'')+'）'; if(useCloudTTS()) speak('こんにちは。納まりナビです。この声で答えます。'); },
      function(e){ msg.textContent=(e&&e.message==='key')?'× 鍵が正しくありません':'× つながりません（'+String(e&&e.message||'').slice(0,40)+'）'; }); };
  aiSel.onchange=cv.onchange=s.querySelector('#nnAskTTS').onchange=function(){ save(); };
}
function toastLive(t){ setLive(t,''); setTimeout(function(){ if(!rec&&!voiceArmed) setLive('',''); },1800); }

/* ---------- 答えのカード（いちばん上に新しい答え。前の答えは小さく残す） ---------- */
function render(q,a){
  var d=document.createElement('div');
  d.className='nnAns'+(a.ok?'':' ng');
  var h='';
  if(q) h+='<div class="q">'+esc(fixHeard(q))+'</div>';
  h+='<div class="who">納まりナビの答え'+(a.ai?'<span class="ai">AI</span>':'')+' <span class="bars"><i></i><i></i><i></i><i></i></span></div>';
  h+='<div class="dtl">';
  if(a.sub) h+='<div class="sub">'+esc(a.sub)+'</div>';
  h+='<div class="hd">'+esc(a.head)+'</div>';
  h+='<div class="say"></div>';
  if(a.note) h+='<div class="note">'+esc(a.note)+'</div>';
  if(a.lines&&a.lines.length) h+='<ul>'+a.lines.map(function(l){ return '<li>'+esc(l)+'</li>'; }).join('')+'</ul>';
  h+='</div>';
  d.innerHTML=h;
  var dtl=d.querySelector('.dtl');
  if(a.teach && a.teach.names && a.teach.names.length){
    var t=document.createElement('div'); t.className='nnCand';
    a.teach.names.forEach(function(nm){ var b=document.createElement('button'); b.type='button'; b.innerHTML='<b>'+esc(nm)+'</b>';
      b.onclick=function(){ if(a.teach.word) nnAskLearn(a.teach.word, nm); ask(q); }; t.appendChild(b); });
    dtl.appendChild(t);
  }
  if(a.cands&&(a.cands.length>1||(a.weak&&a.cands.length))){
    var c=document.createElement('div'); c.className='nnCand';
    var lab=document.createElement('div'); lab.className='lab'; lab.textContent='もしかして（押すと、その現場で答えます）'; c.appendChild(lab);
    a.cands.forEach(function(o){ c.appendChild(candBtn(o,q)); });
    dtl.appendChild(c);
  }
  /* 続けて聞きやすいように、同じ現場の別の項目をワンタップで */
  if(a.bk){
    var m=document.createElement('div'); m.className='more';
    [['入金日','の入金日は？'],['着工日','の着工日は？'],['完成予定','の完成予定は？'],['請負金額','の請負金額は？'],['利益','の利益は？'],['工法','の工法は？'],['発注','の発注は？'],['連絡先','の元請の連絡先']].forEach(function(x){
      var b=document.createElement('button'); b.type='button'; b.textContent=x[0];
      b.onclick=function(){ var bk=buks().filter(function(z){return z.code===a.bk;})[0]; ask((bk?bk.code:'')+' '+x[1].replace(/^の/,'')); }; m.appendChild(b); });
    dtl.appendChild(m);
  }
  bodyEl.querySelectorAll('.nnAns:not(.tip)').forEach(function(e){ e.classList.add('old'); });
  bodyEl.insertBefore(d, bodyEl.firstChild);
  bodyEl.scrollTop=0;
  return d;
}
/* 答えの文を声に合わせて流す。声が無い（オフ・使えない）ときは速めに流す */
function stream(card, text, withVoice){
  var say=card.querySelector('.say'); if(!say){ card.classList.add('done'); return; }
  var n=0, full=String(text||''), fin=false;
  if(full===card.querySelector('.hd').textContent) full='';
  function show(k){ k=Math.max(n, Math.min(full.length, k|0)); n=k; say.innerHTML=esc(full.slice(0,k))+(k<full.length?'<span class="cur"></span>':''); }
  function done(){ if(fin) return; fin=true; show(full.length); card.classList.remove('speaking'); card.classList.add('done'); }
  show(0);
  if(withVoice){ card.classList.add('speaking'); speak(String(text||''), function(k){ show(full?k:0); }, done);
    setTimeout(done, Math.min(25000, String(text||'').length*160+3000));
  }else{
    var per=Math.max(10, Math.min(24, 1200/Math.max(1,full.length)));
    var tm=setInterval(function(){ if(n>=full.length){ clearInterval(tm); done(); return; } show(n+1); }, per);
  }
}

var aiSeq=0;
function ask(q, noAI){
  q=String(q||'').trim(); if(!q) return;
  if(hasKey() && !noAI) return askAI(q);   /* ★§2036 鍵があれば、AIで意味を読み取ってから端末で数える */
  armOff(); micReset(); if(recState.on) stopRec(false); clearPreview();
  var a;
  try{ a=answer(q); }
  catch(err){ a={ok:false, head:'うまく調べられませんでした', lines:['もう一度、現場名や材料名を入れて聞いてください'], speak:'うまく調べられませんでした'}; }
  hideHint();
  var card=render(q,a);
  inEl.value=''; inEl.classList.remove('live'); try{ inEl.blur(); }catch(_){}
  setLive('','');
  var voice=!!(speakOn && a.speak && (('speechSynthesis' in window)||useCloudTTS()));
  stream(card, a.speak||a.head||'', voice);
}

function askAI(q){
  armOff(); micReset(); if(recState.on) stopRec(false); clearPreview(); hideHint();
  var my=++aiSeq;
  inEl.value=q; inEl.classList.remove('live'); try{ inEl.blur(); }catch(_){}
  setLive('AIが質問の意味を読み取っています…',''); box.querySelector('#nnAskMic').classList.add('wait');
  var a=null, note='';
  aiCall(q).then(function(j){ a=aiAnswer(q,j); }, function(e){
      note=(e&&e.message==='key')?'AIの鍵が正しくないので、いつもの方法で答えました（⚙で確かめてください）':'AIにつながらないので、いつもの方法で答えました';
    }).then(function(){
      if(my!==aiSeq) return;
      if(!a){ try{ a=answer(q); }catch(_){ a={ok:false, head:'うまく調べられませんでした', lines:[], speak:'うまく調べられませんでした'}; } a.note=note; }
      box.querySelector('#nnAskMic').classList.remove('wait');
      var card=render(q,a);
      inEl.value=''; setLive('','');
      var voice=!!(speakOn && a.speak && (('speechSynthesis' in window)||useCloudTTS()));
      stream(card, a.speak||a.head||'', voice);
    });
}

/* ---------- 話して入れる ----------
   ★2026-09-02f/h の知見をそのまま：
   ・iPhoneのホーム画面から起動したアプリ（PWA）では Apple の制限で音声認識が動かない → キーボードの🎤へ案内し、
     話し終わって1.4秒で答える（「きく」を押さなくてよい）
   ・Safariのタブなら本物の音声認識。始まった合図が来なければ切り替える
   ・聞き取っている途中の文字（interim）を舞台にそのまま出す＝「聞こえている」が見える */
function isIOS(){ try{ var p=navigator.platform||'', u=navigator.userAgent||'';
  return /iPad|iPhone|iPod/.test(p) || /iPhone|iPad|iPod/.test(u) || (/Mac/.test(p) && (navigator.maxTouchPoints||0) > 1); }catch(_){ return false; } }
function isStandalone(){ try{ return navigator.standalone===true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }catch(_){ return false; } }
var micT=0, micGot=false, armT=0, voiceArmed=false, micNr=0, useW=false, wOn=false, wMy=0;
function micReset(){
  if(micT){ clearTimeout(micT); micT=0; }
  micGot=false;
  if(micNr){ clearTimeout(micNr); micNr=0; }
  /* ★§2031 iPhone は聞き取りを途中で止めると、Safari を閉じるまで二度と文字にならない（WebKit 321436・ナスタPRサイトで分かった）
     → iPhone は止めずに、受け取りだけやめる（自然に終わるのを待つ） */
  if(rec){ try{ rec.onstart=rec.onaudiostart=rec.onresult=rec.onerror=rec.onend=null; }catch(_){} if(!isIOS()){ try{ rec.abort?rec.abort():rec.stop(); }catch(_){} } rec=null; }
  if(wOn){ wOn=false; try{ window.NNWhisper&&NNWhisper.stop(); }catch(_){} }
  try{ box.querySelector('#nnAskMic').classList.remove('rec','wait'); }catch(_){}
}
function armOff(){ voiceArmed=false; if(armT){ clearTimeout(armT); armT=0; } try{ box.querySelector('#nnAskMic').classList.remove('arm'); }catch(_){} }
/* ★2026-09-05 案内のカードは出さない（質問の場に説明が積み上がって分かりにくい）。舞台の文字と矢印で示す */
function micGuide(msg){
  hideHint();
  voiceArmed=true;
  try{ box.querySelector('#nnAskMic').classList.add('arm'); }catch(_){}
  setLive((msg||'このアプリの🎤は使えない端末です。')+'キーボード右下の 🎤 で話してください', '話し終わって少し待つと、そのまま声で答えます（「きく」は押さなくてよい）');
  try{ var st=liveEl.querySelector('.st'); if(st && !st.querySelector('.arrow')){ var a=document.createElement('span'); a.className='arrow'; a.textContent='↘'; st.appendChild(a); } }catch(_){}
  try{ inEl.focus(); }catch(_){}
}
function onInputForVoice(){
  if(!voiceArmed) return;
  if(armT){ clearTimeout(armT); armT=0; }
  var v=String(inEl.value||'').trim(); if(!v) return;
  setLive('聞いています…', v, true);
  armT=setTimeout(function(){ armT=0; if(!voiceArmed) return; var t=String(inEl.value||'').trim(); if(t){ armOff(); ask(t); } }, 1400);
}
/* アプリの音声認識が使えないときの次の道：鍵があれば録音して文字に／無ければキーボードの🎤 */
function micFallback(later){
  /* later＝押した瞬間ではない（見張り・エラーのあと）。録音は「押した瞬間」にしか始められない端末があるので、切り替えだけして押し直してもらう */
  if(later && (whisperOk()||useCloud())){ useW=true; if(whisperOk()) try{ NNWhisper.prepare().catch(function(){}); }catch(_){}
    setLive('この🎤は録音して文字にする方式に切り替えました','もう一度🎤を押して話してください'); return; }
  if(useCloud()){ startRec(); return; }
  if(whisperOk()){ useW=true; whisperRec(); return; }
  micGuide((isIOS()&&isStandalone())?'ホーム画面から起動したアプリでは、この🎤は直接は聞き取れません（iPhoneの決まり）。':'');
}
function mic(){
  if(!box) return;
  unlockAudio();
  if(recState.on){ stopRec(true); return; }              /* 録音中にもう一度＝話し終わり */
  if(wOn){ try{ NNWhisper.stop(); }catch(_){} return; }   /* ★§2031 録音中にもう一度＝録音をやめて文字にする */
  if(rec){ micReset(); setLive('',''); return; }
  stopSpeak();
  if(hasKey()){ startRec(); return; }   /* ★§2036 鍵があれば、いつも録音してAIで文字に（端末の聞き取りより正確） */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var pwa=(isIOS() && isStandalone());
  if(srDeaf()) useW=true;   /* ★§2034 前に「聞き取りが動かない」と分かった端末（iPhoneのホーム画面アプリ）は、最初から録音方式 */
  if(useW && !useCloud() && whisperOk()){ whisperRec(); return; }   /* 一度切り替えたら、そのあとも録音方式 */
  /* ★§2033 iPhoneのホーム画面アプリでも、まず聞き取りを使う（ナスタPRサイトと同じ）＝話している途中から文字が出る。
     聞こえない端末だけ、下の deaf で「録音して文字にする方式」へ切り替える */
  if(!SR){ micFallback(); return; }
  var btn=box.querySelector('#nnAskMic');
  try{
    rec=new SR(); rec.lang='ja-JP'; rec.interimResults=true; rec.maxAlternatives=5;   /* ★§2030 聞き取りの候補を5つもらう */
    rec.onstart=rec.onaudiostart=function(){ micGot=true; setLive('聞いています…','どうぞ話してください'); };
    rec.onresult=function(e){
      var fin='', tmp='', i0=(e.resultIndex|0), n=(e.results&&e.results.length)|0;
      var alts=null;
      for(var i=i0;i<n;i++){ var r=e.results[i]; if(!r||!r[0]) continue;
        if(r.isFinal!==false){ fin+=r[0].transcript||'';
          /* ★§2030 候補の中から、登録の現場名・元請名にいちばんよく当たる言い方を採る */
          if(r.length>1){ var al=[]; for(var k2=0;k2<r.length;k2++) if(r[k2]&&r[k2].transcript) al.push(r[k2].transcript); alts=al; } }
        else tmp+=r[0].transcript||''; }
      if(fin&&alts&&alts.length>1&&n-i0===1){ try{ fin=bestAlt(alts)||fin; }catch(_){} }
      if(fin){ micReset(); armOff(); inEl.value=fin; ask(fin); } else if(tmp) setLive('聞いています…　言い終わると、すぐ答えます', tmp, true);   /* ★§2033 話している途中の文字を、その場で欄に大きく出す（下書きの答えも） */
    };
    var me=rec, heard=false, t0=0;
    var oldRes=rec.onresult; rec.onresult=function(e){ heard=true; if(micNr){ clearTimeout(micNr); micNr=0; } oldRes(e); };
    /* ★§2031 iPhone：文字が1つも来ないまま、すぐ終わった／断られた＝Safari が聞こえなくなった → 録音して文字にする方式へ */
    var deaf=function(){ if(rec!==me) return; micReset();
        /* ★§2034 もう使わない聞き取りは止めてマイクを手放させる（つかんだままだと録音に音が来ない＝すぐ「聞こえない」で戻っていた） */
        try{ me.abort(); }catch(_){}
        if(isIOS()&&isStandalone()) try{ localStorage.setItem(SRDEAF, String(Date.now())); }catch(_){}   /* この端末は次から最初から録音方式 */
        if(whisperOk()||useCloud()){ useW=true; if(whisperOk()) NNWhisper.prepare().catch(function(){});
        setLive('聞き取れませんでした。録音して文字にする方式に切り替えました','もう一度🎤を押して話してください'); } else micFallback(); };
    rec.onerror=function(e){ if(rec!==me) return; if(isIOS()&&!heard&&(whisperOk()||useCloud())){ deaf(); return; }
      var ec=e&&e.error; micReset();
      if(ec==='no-speech'||ec==='aborted'){ setLive('声が聞こえませんでした','もう一度🎤を押して話してください'); return; }
      micFallback(true); };
    rec.onend=function(){ if(rec!==me) return; if(isIOS()&&!heard&&t0&&Date.now()-t0<3000&&(whisperOk()||useCloud())){ deaf(); return; }
      var left=heard?String(inEl.value||'').trim():''; micReset(); setLive('','');
      if(left) ask(left); };   /* ★§2033 確定の知らせが来ないまま終わった端末でも、途中まで出ていた文字で答える */
    var go=function(){ if(rec!==me) return; t0=Date.now();
      try{ rec.start(); }catch(_){ micReset(); micFallback(true); return; }
      setLive('マイクを準備しています…','');
      /* 見張り：始まった合図（onstart）が来なければ「動かない端末」とみなして次の道へ。PWAは短め */
      var wait=(window.NN_ASK_MICWAIT>0)?window.NN_ASK_MICWAIT:6000;
      micT=setTimeout(function(){ if(!micGot){ if(isIOS()&&(whisperOk()||useCloud())){ deaf(); return; } micReset(); micFallback(true); } else { micT=0; } }, wait);
      /* iPhone：始めて8秒、何も文字が来なければ「聞こえなくなった」とみなす */
      if(isIOS()) micNr=setTimeout(function(){ if(!heard) deaf(); }, 8000); };
    btn.classList.add('rec');
    /* ★§2031 iPhone：聞き取りの前に短い声（「どうぞ」）を流し、言い終わってから始める＝2回目以降も文字になる（WebKit 321436 の回避） */
    if(isIOS()){ setLive('「どうぞ」の声のあとに話してください',''); cue(go); } else go();
  }catch(_){ micReset(); micFallback(); }
}

/* ---------- ★§2031 録音して、端末の中で文字にする（Whisper・ナスタPRサイトの whisper.js）----------
   鍵も通信料もいらない。文字にする部品は最初の1回だけ読み込み、あとは端末に残る。
   iPhone のホーム画面アプリ（音声認識が使えない）や、Safari が聞こえなくなったときに使う。 */
function whisperOk(){ return !!(window.NNWhisper && NNWhisper.ok); }
function ensureWhisper(cb){ if(window.NNWhisper||document.getElementById('nnAskWh')){ cb&&cb(); return; }
  var s=document.createElement('script'); s.id='nnAskWh'; s.src='./nn_whisper.js?v=2026-12-16e'; s.onload=function(){ cb&&cb(); }; s.onerror=function(){ cb&&cb(); }; document.head.appendChild(s); }
var SRDEAF='nn_ask_srdeaf_v1';   /* ★§2034 この端末のホーム画面アプリでは聞き取りが動かなかった（覚えておく・30日） */
function srDeaf(){ if(!(isIOS()&&isStandalone())) return false; var t=+(ls(SRDEAF)||0); return t>0 && Date.now()-t<30*864e5; }
function whisperRec(){
  var btn=box.querySelector('#nnAskMic'), my=++wMy, err='';
  wOn=true; btn.classList.add('rec'); setLive('マイクを準備しています…','');
  NNWhisper.record({ partial:true,   /* ★§2034 録りながら、途中の文字も出す */
    onStart:function(){ if(my===wMy) setLive('聞いています…　話し終わると自動で止まります（押しても止まります）',''); },
    onStatus:function(m){ if(my===wMy&&m) setLive(m,''); },
    onText:function(t,fin){ if(my!==wMy) return; t=String(t||'').trim(); if(!t) return;
      if(fin===false){ if(wOn) setLive('聞いています…　話し終わると自動で止まります', t, true); return; }   /* 途中の文字：その場で欄に出す */
      inEl.value=t; wOn=false; btn.classList.remove('rec','wait'); ask(t); },
    onError:function(c){ if(my!==wMy) return;
      err=(c==='not-allowed')?'マイクが使えません。設定でマイクを許可してください':c==='no-speech'?'声が聞こえませんでした。もう一度🎤を押して話してください'
        :c==='no-audio'?'マイクの音が届きませんでした。もう一度🎤を押してください':c==='whisper-failed'?'文字にできませんでした。電波の良いところで、もう一度押してください':'聞き取れませんでした。もう一度🎤を押してください'; },
    onEnd:function(){ if(my!==wMy) return; wOn=false; btn.classList.remove('rec','wait'); setLive(err||'',''); }
  });
}
function cue(go){
  var ss=window.speechSynthesis, U=window.SpeechSynthesisUtterance, done=false;
  function g(){ if(done) return; done=true; setTimeout(go,400); }
  if(!ss||!U){ g(); return; }
  try{ ss.cancel(); var u=new U('どうぞ'); u.lang='ja-JP'; u.rate=1.1; u.onend=g; u.onerror=g; ss.speak(u); }catch(_){ g(); }
  setTimeout(g,3000);
}

/* ============================================================
   ★§2036 AIで聞く（本人「有料でいこう」。Claude並みに言葉を聞き取り、意味を読み取る）
   ・声 → OpenAI の文字起こし（gpt-transcribe）。現場名・元請名を先に渡すので固有名詞に強い
   ・文 → AI（gpt-5.4-mini）が「探す条件」（JSON）にするだけ。★数字はAIに作らせない：
     件数・金額・日付は、端末の記録をその条件で数えて出す（今までの「推測しない」を守る）
   ・AIに送るのは「質問の文」と「現場の番号・名前・元請・状態」だけ。金額などの記録は送らない
   ・鍵が無い／通信できない／AIが答えない → 今までの決まりの表（answer）で答える
   ============================================================ */
var AI_MODELS={'gpt-5.4-mini':'gpt-5.4-mini（おすすめ・1回約0.3〜0.7円）','gpt-5.4-nano':'gpt-5.4-nano（安い・1回約0.1〜0.2円）'};
var AI_FALLBACK=['gpt-5.4-mini','gpt-5.4-nano','gpt-5-mini','gpt-4o-mini'];
var STT_MODELS=['gpt-transcribe','gpt-4o-transcribe','gpt-4o-mini-transcribe'];
function hasKey(){ var c=ttsCfg(); return !!(c.key && /^sk-/.test(String(c.key))); }
function useCloudTTS(){ return hasKey() && ttsCfg().tts===true; }   /* 答えの声もAIにする（別料金）は、選んだときだけ */
function cfgSet(o){ var c=ttsCfg(); for(var k in o) c[k]=o[k]; try{ localStorage.setItem(TKEY, JSON.stringify(c)); }catch(_){} }
var FKEYS=['nyukin','shime','chakko','kansei','keiyaku','shiharai','rieki','shinchoku','nin','tanka','kingaku','kouhou','maker','suryo','addr','moto','status','biko','defect','zumen','hacchu','summary'];
var STKEYS=['kou','keiyaku','mit','chosa','hikiai','kan'];
function nul(t){ return {type:[t,'null']}; }
var AI_SCHEMA={type:'object', additionalProperties:false,
  required:['kind','site','field','filters','sort','limit','text'],
  properties:{
    kind:{type:'string', enum:['site','list','other']},
    site:nul('string'), field:{type:['string','null'], enum:FKEYS.concat([null])},
    filters:{type:'object', additionalProperties:false,
      required:['status','moto','area','amount_min','amount_max','m2_min','m2_max','tanka_min','tanka_max','progress_min','progress_max','date_field','date_from','date_to','kouhou','maker'],
      properties:{ status:{type:['array','null'], items:{type:'string', enum:STKEYS}}, moto:nul('string'), area:nul('string'),
        amount_min:nul('number'), amount_max:nul('number'), m2_min:nul('number'), m2_max:nul('number'), tanka_min:nul('number'), tanka_max:nul('number'),
        progress_min:nul('number'), progress_max:nul('number'), date_field:{type:['string','null'], enum:['chakko','kansei','nyukin','keiyaku',null]},
        date_from:nul('string'), date_to:nul('string'), kouhou:nul('string'), maker:nul('string') } },
    sort:{type:['string','null'], enum:['amount_desc','amount_asc','m2_desc','m2_asc','date_asc','date_desc',null]},
    limit:nul('number'), text:{type:'string'} } };
function aiPrompt(){
  var B=buks(), t=now(), ds=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  var motos=uniq(B.map(function(b){ return b.moto||''; }).filter(Boolean));
  return ['あなたは防水工事会社のアプリ「納まりナビ」の検索係です。利用者の質問（音声を文字にしたもので、聞き違いを含むことがある）を、下の記録を探すための条件（JSON）に直します。',
    '★あなたは答えの数字を作りません。条件を作るだけです。数えるのはアプリがします。',
    '今日：'+ds,
    'kind：1つの現場のことを聞いている＝site（site に番号、field に項目）／条件に合う現場を数える・一覧＝list（filters・sort・limit）／材料の単価・発注・連絡先・その他＝other。',
    'field：nyukin入金日 shime締め chakko着工日 kansei完成予定 keiyaku契約日 shiharai支払条件 rieki利益 shinchoku進捗 nin人工 tanka請負単価 kingaku請負金額・見積金額 kouhou工法 makerメーカー suryo数量・面積 addr住所 moto元請 status状態 biko備考 defect不具合 zumen図面 hacchu発注 summary概要。',
    'filters：status（kou施工中 keiyaku契約済 mit見積済 chosa調査済 hikiai引合い kan完成済。「見積の現場」はmitとchosa）、moto（下の元請名のどれかをそのまま）、area（住所に含まれる地名。例：札幌市西区）、amount（請負金額・円）、m2（面積・平米＝屋根面積・施工面積）、tanka（平米単価・円）、progress（進捗％）、date_field と date_from/date_to（YYYY-MM-DD。今月・来月などは今日から計算）、kouhou（工法の言葉。例：ウレタン、塩ビ、アスファルト）、maker（メーカー名の一部）。使わないものは null。',
    '「以上」は min、「以下」は max、「〜くらい・前後」は ±20%。「平米」「㎡」「へいべい」は面積。聞き違いは記録の名前・言葉に合わせて直す（例：「3000回目以上の屋根面積」→ 面積3000平米以上）。',
    'sort：一番大きい・高い順なら amount_desc など。limit：「上位3件」なら3。text：質問を、聞き違いを直したきれいな日本語にしたもの。',
    '元請：'+motos.join('、'),
    '現場（番号|名前|状態|元請）：',
    B.map(function(b){ return b.code+'|'+b.name+'|'+b.st+'|'+(b.moto||''); }).join('\n')].join('\n'); }
/* AIに聞く：使える種類（モデル）を順に試し、使えたものを覚える */
function aiCall(q){
  var c=ttsCfg(), list=[c.ai||AI_FALLBACK[0]].concat(AI_FALLBACK).filter(function(m,i,a){ return a.indexOf(m)===i; });
  if(c.aiOk && list.indexOf(c.aiOk)>0 && c.aiOk!==c.ai){ list.splice(list.indexOf(c.aiOk),1); list.splice(1,0,c.aiOk); }
  var sys=aiPrompt();
  function body(m,reason){ var o={model:m, messages:[{role:'system',content:sys},{role:'user',content:q}],
      response_format:{type:'json_schema', json_schema:{name:'ask_query', strict:true, schema:AI_SCHEMA}}};
    if(reason) o.reasoning_effort='low'; return JSON.stringify(o); }
  function tryM(i, reason){
    if(i>=list.length) return Promise.reject(new Error('no-model'));
    return fetch('https://api.openai.com/v1/chat/completions',{method:'POST', headers:{'Authorization':'Bearer '+c.key,'Content-Type':'application/json'}, body:body(list[i],reason)})
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
        if(r.ok){ var tx=j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content; if(list[i]!==c.aiOk) cfgSet({aiOk:list[i]}); return JSON.parse(tx); }
        var msg=String(j&&j.error&&(j.error.code+' '+j.error.message)||r.status);
        if(r.status===401) throw new Error('key');
        if(reason && /reasoning/i.test(msg)) return tryM(i,false);                                  /* その種類は考える深さの指定を受けない */
        if(r.status===404||/model_not_found|does not exist|not supported|unsupported/i.test(msg)) return tryM(i+1,true);   /* その種類が使えない→次 */
        throw new Error(msg); }); }); }
  return tryM(0,true); }
/* 条件をきれいな日本語にする（AIがどう受け取ったかを、利用者が見て確かめられる） */
function condText(f,sort,limit){ var a=[]; f=f||{};
  if(f.status&&f.status.length) a.push(f.status.map(stName).join('・'));
  if(f.moto) a.push('元請 '+f.moto); if(f.area) a.push(f.area);
  function rng(lab,lo,hi,fmt){ if(lo!=null&&hi!=null) a.push(lab+' '+fmt(lo)+'〜'+fmt(hi)); else if(lo!=null) a.push(lab+' '+fmt(lo)+'以上'); else if(hi!=null) a.push(lab+' '+fmt(hi)+'以下'); }
  rng('請負金額',f.amount_min,f.amount_max,okuMan); rng('面積',f.m2_min,f.m2_max,function(v){ return Math.round(v).toLocaleString('ja-JP')+'㎡'; });
  rng('平米単価',f.tanka_min,f.tanka_max,function(v){ return yen(v); }); rng('進捗',f.progress_min,f.progress_max,function(v){ return v+'%'; });
  if(f.date_field&&(f.date_from||f.date_to)) a.push({chakko:'着工',kansei:'完成予定',nyukin:'入金',keiyaku:'契約'}[f.date_field]+' '+(f.date_from?jdate(f.date_from):'')+'〜'+(f.date_to?jdate(f.date_to):''));
  if(f.kouhou) a.push('工法「'+f.kouhou+'」'); if(f.maker) a.push('メーカー「'+f.maker+'」');
  var s={amount_desc:'金額の大きい順',amount_asc:'金額の小さい順',m2_desc:'面積の広い順',m2_asc:'面積の狭い順',date_asc:'日付の早い順',date_desc:'日付の遅い順'}[sort];
  if(s) a.push(s); if(limit) a.push('上位'+limit+'件');
  return a.join('・'); }
var DKEY={chakko:'cb',kansei:'fy',nyukin:'nb',keiyaku:'kb'};
/* 条件で、端末の記録を数える（★ここで数字を出す。AIは使わない） */
function aiList(f,sort,limit){
  f=f||{}; var arr=buks().slice();
  function inR(v,lo,hi){ v=+v; if(!(v===v)) return false; if(lo!=null&&v<lo) return false; if(hi!=null&&v>hi) return false; return true; }
  if(f.status&&f.status.length) arr=arr.filter(function(b){ return f.status.indexOf(b.stk)>=0; });
  if(f.moto) arr=arr.filter(function(b){ return b.moto===f.moto || norm(b.moto).indexOf(norm(f.moto))>=0; });
  if(f.area) arr=arr.filter(function(b){ return String(b.addr||'').indexOf(f.area)>=0; });
  if(f.amount_min!=null||f.amount_max!=null) arr=arr.filter(function(b){ return +b.amt>0 && inR(b.amt,f.amount_min,f.amount_max); });
  if(f.m2_min!=null||f.m2_max!=null) arr=arr.filter(function(b){ return +b.m>0 && inR(b.m,f.m2_min,f.m2_max); });
  if(f.tanka_min!=null||f.tanka_max!=null) arr=arr.filter(function(b){ return +b.tan>0 && inR(b.tan,f.tanka_min,f.tanka_max); });
  if(f.progress_min!=null||f.progress_max!=null) arr=arr.filter(function(b){ return b.p!==''&&b.p!=null && inR(b.p,f.progress_min,f.progress_max); });
  var dk=f.date_field&&DKEY[f.date_field];
  if(dk&&(f.date_from||f.date_to)) arr=arr.filter(function(b){ var v=b[dk]||(dk==='fy'?b.fb:''); return isDate(v) && (!f.date_from||v>=f.date_from) && (!f.date_to||v<=f.date_to); });
  if(f.kouhou) arr=arr.filter(function(b){ return norm(b.ko).indexOf(norm(f.kouhou))>=0; });
  if(f.maker) arr=arr.filter(function(b){ return norm(b.mk).indexOf(norm(f.maker))>=0; });
  var by=sort||(f.m2_min!=null||f.m2_max!=null?'m2_desc':(f.amount_min!=null||f.amount_max!=null?'amount_desc':(dk?'date_asc':null)));
  var dkS=dk||'cb';
  var cmp={amount_desc:function(a,b){ return (+b.amt||0)-(+a.amt||0); }, amount_asc:function(a,b){ return (+a.amt||0)-(+b.amt||0); },
    m2_desc:function(a,b){ return (+b.m||0)-(+a.m||0); }, m2_asc:function(a,b){ return (+a.m||0)-(+b.m||0); },
    date_asc:function(a,b){ return String(a[dkS]||'9')<String(b[dkS]||'9')?-1:1; }, date_desc:function(a,b){ return String(a[dkS]||'')>String(b[dkS]||'')?-1:1; }}[by];
  if(cmp) arr.sort(cmp);
  var total=arr.length; if(limit>0) arr=arr.slice(0,limit);
  return {arr:arr, total:total, by:by, dk:dk}; }
function aiAnswer(q,j){
  var B=buks(), f=j.filters||{};
  if(j.kind==='site' && j.site){
    var bk=B.filter(function(b){ return String(b.code).toUpperCase()===String(j.site).toUpperCase(); })[0];
    if(bk){ ctx.bk=bk; var fa=fieldAnswer(bk, (j.field&&FKEYS.indexOf(j.field)>=0)?j.field:'summary', j.text||q); fa.ai=true; return fa; } }
  if(j.kind==='list'){
    var r=aiList(f,j.sort,j.limit), cond=condText(f,j.sort,j.limit)||'登録している全部', arr=r.arr, L=[];
    var showM=(f.m2_min!=null||f.m2_max!=null||/^m2/.test(r.by||'')), showD=!!r.dk;
    arr.slice(0,15).forEach(function(b){ var v=[];
      if(showM) v.push(Math.round(+b.m||0).toLocaleString('ja-JP')+'㎡');
      if(showD) v.push(jdate(b[DKEY[f.date_field]]||b.fb));
      if(+b.amt>0) v.push(yen(b.amt));
      L.push(v.join('　')+'　'+b.name+'　'+b.st+(b.moto?('　'+b.moto):'')); });
    if(arr.length>15) L.push('ほか '+(arr.length-15)+'件');
    var sum=0; arr.forEach(function(b){ sum+=(+b.amt||0); }); if(arr.length>1&&sum>0) L.push('請負金額の合計 '+yen(sum));
    var nm=function(b){ return String(b.name).split(/[ 　]/)[0]; };
    var sp=!r.total?'その条件の現場は、登録にありません。'
      :(j.limit&&r.total>arr.length?'当てはまる'+r.total+'件のうち、'+arr.length+'件です。':cond.replace(/・/g,'、')+'の現場は'+r.total+'件です。')
        +arr.slice(0,3).map(function(b){ return nm(b)+(showM?'が'+Math.round(+b.m||0)+'平米':(+b.amt>0?'が'+manS(b.amt):'')); }).join('、')+(arr.length>3?'、ほか'+(arr.length-3)+'件です。':(arr.length?'です。':''));
    return {ok:r.total>0, ai:true, head:r.total?('当てはまる現場 '+r.total+'件'):'当てはまる現場はありません', sub:'条件：'+cond, lines:L, speak:sp, cands:[]};
  }
  var a=answer(j.text||q); a.ai=true; return a; }
/* 声 → 文字（OpenAI）。使える種類を順に試す */
function transcribeAI(blob,type){
  var c=ttsCfg(), ext=/mp4/.test(type)?'m4a':(/ogg/.test(type)?'ogg':'webm');
  var list=[c.stt||STT_MODELS[0]].concat(STT_MODELS).filter(function(m,i,a){ return a.indexOf(m)===i; });
  function tryM(i){ if(i>=list.length) return Promise.reject(new Error('no-model'));
    var fd=new FormData(); fd.append('file', blob, 'voice.'+ext); fd.append('model', list[i]); fd.append('language','ja'); fd.append('prompt',sttPrompt());
    return fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST', headers:{'Authorization':'Bearer '+c.key}, body:fd})
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
        if(r.ok){ if(list[i]!==c.stt) cfgSet({stt:list[i]}); return j&&j.text; }
        var msg=String(j&&j.error&&(j.error.code+' '+j.error.message)||r.status);
        if(r.status===401) throw new Error('key');
        if(r.status===404||/model_not_found|does not exist|not supported|unsupported/i.test(msg)) return tryM(i+1);
        throw new Error(msg); }); }); }
  return tryM(0); }

/* ---------- 録音して文字にする（OpenAIの鍵があるとき・iPhoneのPWAでもアプリの🎤で話せる） ----------
   getUserMedia → MediaRecorder（iPhoneは audio/mp4）。声の大きさを舞台のメーターに出し、
   話し終わって1.3秒静かになったら自動で止めて文字にする（もう一度🎤を押しても止まる） */
var recState={on:false, mr:null, stream:null, ac:null, chunks:[], tm:0, t0:0, spoke:false, quiet:0, raf:0, stopped:false};
function recMime(){ try{ var L=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
  for(var i=0;i<L.length;i++) if(window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(L[i])) return L[i]; }catch(_){} return ''; }
function startRec(){
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia) || !window.MediaRecorder){ micGuide('この端末では録音できません。'); return; }
  var st=box.querySelector('#nnAskStage'), btn=box.querySelector('#nnAskMic');
  setLive('マイクを準備しています…','');
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    var mime=recMime(), mr;
    try{ mr=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream); }catch(_){ mr=new MediaRecorder(stream); }
    recState={on:true, mr:mr, stream:stream, ac:null, chunks:[], tm:0, t0:Date.now(), spoke:false, quiet:0, raf:0, stopped:false};
    mr.ondataavailable=function(e){ if(e.data&&e.data.size) recState.chunks.push(e.data); };
    mr.onstop=function(){ finishRec(); };
    mr.start(250);
    btn.classList.add('rec'); st.classList.add('recd');
    setLive('聞いています…　話し終わると自動で止まります（押しても止まります）','');
    /* 声の大きさ＝反応が見える。静かになったら自動で止める */
    try{
      var AC=window.AudioContext||window.webkitAudioContext; var ac=new AC(); recState.ac=ac;
      var src=ac.createMediaStreamSource(stream), an=ac.createAnalyser(); an.fftSize=512; src.connect(an);
      if(ac.resume) ac.resume();
      var buf=new Float32Array(an.fftSize), fl=1;
      (function tick(){
        if(!recState.on) return;
        /* ★§2036 声の大きさは波形の強さ（RMS）で測り、まわりの静けさ（いちばん静かなとき）の3倍を「話している」とする（nn_whisper と同じ） */
        an.getFloatTimeDomainData(buf); var s2=0; for(var i=0;i<buf.length;i++) s2+=buf[i]*buf[i]; var rms=Math.sqrt(s2/buf.length);
        fl=Math.min(rms, fl*1.01+0.0001);
        var now=Date.now();
        if(rms>Math.max(0.008, fl*3)){ recState.spoke=true; recState.quiet=0; }
        else if(recState.spoke){ recState.quiet=recState.quiet||now; if(now-recState.quiet>1300){ stopRec(true); return; } }
        if(now-recState.t0>20000){ stopRec(true); return; }              /* 最長20秒 */
        if(!recState.spoke && now-recState.t0>8000){ stopRec(false); setLive('声が聞こえませんでした','もう一度🎤を押して話してください'); return; }
        recState.raf=requestAnimationFrame(tick);
      })();
    }catch(_){ recState.tm=setTimeout(function(){ stopRec(true); }, 8000); }   /* 大きさが測れない端末＝8秒で区切る */
  }).catch(function(){ micGuide('マイクの使用が許可されていません。設定でこのサイトのマイクを許可するか、'); });
}
function stopRec(send){
  if(!recState.on) return;
  recState.on=false; recState.send=!!send;
  try{ if(recState.raf) cancelAnimationFrame(recState.raf); if(recState.tm) clearTimeout(recState.tm); }catch(_){}
  try{ box.querySelector('#nnAskMic').classList.remove('rec'); box.querySelector('#nnAskStage').classList.remove('recd'); }catch(_){}
  try{ if(recState.mr && recState.mr.state!=='inactive') recState.mr.stop(); else finishRec(); }catch(_){ finishRec(); }
}
function finishRec(){
  try{ (recState.stream&&recState.stream.getTracks()||[]).forEach(function(t){ t.stop(); }); }catch(_){}
  try{ if(recState.ac) recState.ac.close(); }catch(_){}
  var chunks=recState.chunks||[]; recState.chunks=[];
  if(!recState.send){ setLive('',''); return; }
  if(!chunks.length){ setLive('声が録れませんでした。もう一度🎤を押してください',''); return; }
  var type=(recState.mr&&recState.mr.mimeType)||recMime()||'audio/mp4';
  var blob=new Blob(chunks,{type:type});
  setLive('文字にしています…','');
  transcribe(blob, type).then(function(text){
    text=String(text||'').trim();
    if(!text){ setLive('聞き取れませんでした。もう一度🎤を押して話してください',''); return; }
    inEl.value=text; setLive('聞き取りました', text, true);
    ask(text);
  }).catch(function(e){ box.querySelector('#nnAskMic').classList.remove('wait');
    setLive((e&&e.message==='key')?'AIの鍵が正しくありません（⚙で確かめてください）':'文字にできませんでした（通信）','もう一度🎤を押すか、文字で入れてください'); });
}
/* ★§2030 文字にするAIに、登録してある現場名・元請名を先に渡す（固有名詞の書き方がそろう） */
function sttPrompt(){ var B=buks(), ord={kou:0,keiyaku:1,mit:2,chosa:3,hikiai:4,kan:5}, nm=[], len=0;
  var arr=B.slice().sort(function(a,b){ return (ord[a.stk]==null?9:ord[a.stk])-(ord[b.stk]==null?9:ord[b.stk]); });
  uniq(B.map(function(b){ return String(b.moto||'').replace(/株式会社|[（(](株|有|直)[)）]/g,''); }).concat(arr.map(function(b){ return String(b.name||'').split(/[ 　]/)[0]; }))).forEach(function(w){
    if(w&&len+w.length<170){ nm.push(w); len+=w.length+1; } });
  return '防水工事の現場の質問。単位：平米、㎡、万円、件。現場名・元請名：'+nm.join('、')+'。'; }
function transcribe(blob, type){ return transcribeAI(blob, type); }   /* ★§2036 使える種類を順に試す版へ */
function transcribeOld(blob, type){
  var c=ttsCfg(), ext=/mp4/.test(type)?'m4a':(/ogg/.test(type)?'ogg':'webm');
  var fd=new FormData(); fd.append('file', blob, 'voice.'+ext); fd.append('model', c.stt||'gpt-4o-mini-transcribe'); fd.append('language','ja');
  fd.append('prompt',sttPrompt());
  return fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST', headers:{'Authorization':'Bearer '+c.key}, body:fd})
    .then(function(r){ if(!r.ok) throw new Error('stt '+r.status); return r.json(); }).then(function(j){ return j&&j.text; });
}

function open(q){
  build(); box.classList.add('on');
  ensureYomi(); ensureWhisper(function(){ var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(whisperOk() && !useCloud() && (!SR || useW || srDeaf())){ try{ NNWhisper.prepare().catch(function(){}); }catch(_){} } });
  ensureBukken(function(){ ensureYomi(function(){
    if(!bodyEl.children.length){
      renderTip();
    }
    if(q) ask(q);
  }); });
}
function close(){ stopSpeak(); micReset(); armOff(); if(recState.on) stopRec(false); if(box){ box.classList.remove('on'); box.querySelector('#nnAskSet').classList.remove('on'); setLive('',''); } }

/* ---------- どのページからも呼べる（共通ヘッダー帯に🎤を足す・2026-09-02e） ---------- */
function mountHeader(){
  try{
    /* ★2026-09-21d 上帯の「きく」はホームだけ（本人の指示「きく機能はホーム画面のみ。他は不要」）。
       他のページに戻したいときは、そのページで window.NN_ASK_MOUNT=true にする。 */
    if(window.NN_ASK_MOUNT!==true) return;
    if(document.getElementById('askBtn')||document.getElementById('askHdBtn')) return;
    var h=document.querySelector('header'); if(!h) return;
    var b=document.createElement('button');
    b.id='askHdBtn'; b.type='button'; b.className='new-btn';
    b.title='きく（声で聞く：日程・お金・単価・連絡先）'; b.setAttribute('aria-label','きく');
    b.innerHTML='<img src="./icons/btn_kiku.png?v=2026-09-24k" alt="" style="width:22px;height:22px;object-fit:contain">'; b.style.padding='9px 11px';
    b.onclick=function(){ open(); };
    h.appendChild(b);
  }catch(_){}
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mountHeader);
else mountHeader();

window.nnAskOpen=open;
window.nnAskClose=close;
window.NN_ASK={ _fixHeard:fixHeard, _whisperOk:whisperOk, _genbaWord:genbaWord, _ypick:ypick, _motoCore:motoCore, _ytok:ytok, _bestAlt:bestAlt, _sttPrompt:sttPrompt, _ensureYomi:ensureYomi, answer:answer, open:open, close:close, _norm:norm, _score:score, _chunks:chunks, _rankVoice:rankVoice, _areaOf:areaOf, _fieldIntent:fieldIntent, _amountFilter:amountFilter, _aiList:aiList, _aiAnswer:aiAnswer, _aiPrompt:aiPrompt, _condText:condText };
})();
