/* 劣化・下地処理：平面図の線・面・点 → 写真 → 数量 → 見積（§686）。 */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={line:['線','m','ひび割れ補修'],area:['面','㎡','下地補修'],point:['点','箇所','部分補修']};
/* ★2026-12-01a（§1616）本人「既存防水層の撤去部分・埋め戻し部分・下地調整材・平滑剤を平面図に追記できると現場が使いやすい」
   →「別の紙でOK、厚さで入れる形で1段目を作って」。種類を先に選ぶ。種類ごとに 色・拾い方・単位・標準単価・厚さ（mm）を持つ。
   単価は「標準の目安」（会社で直す）。厚さは埋め戻し・下地調整だけ（材料の量は2段目）。
   CATS＝まとまり（色）／TYPES＝種類。type が無い古い記録は 'other'（自由入力・今までどおり）。 */
const CATS={tekkyo:{n:'撤去',c:'#c62828',f:'rgba(198,40,40,.20)'},hoshu:{n:'補修',c:'#e65100',f:'rgba(239,108,0,.22)'},
  ume:{n:'埋め戻し',c:'#6d4c41',f:'rgba(121,85,72,.28)'},chosei:{n:'下地調整',c:'#546e7a',f:'rgba(96,125,139,.22)'},
  board:{n:'ボード張り',c:'#00897b',f:'rgba(0,137,123,.20)'},
  zentai:{n:'屋根全体',c:'#1565c0',f:'rgba(21,101,192,.10)'},other:{n:'その他',c:'#b64016',f:'rgba(232,118,10,.22)'}};
const TYPES={
  /* ★2026-12-01b（§1617・2段目）w＝撤去物（産廃）：g＝区分（gara＝コンクリートがら／mix＝防水層くず）・per＝1単位あたりのkg・dens＝厚さで出す比重(kg/m³)
     mat＝材料：m＝材料名・mu＝使用量（kg/㎡・厚さ1mmあたり）・pk＝1袋（缶）のkg・pu＝荷姿。どれも目安（記録ごとに使用量・荷姿を直せる） */
  bubun:{cat:'tekkyo',kind:'area',n:'既存防水 部分撤去',p:2500,w:{g:'mix',per:10}},
  osae:{cat:'tekkyo',kind:'area',n:'押えコンクリート 撤去',p:6500,t:80,w:{g:'gara',dens:2300}},
  meji:{cat:'tekkyo',kind:'line',n:'伸縮目地 撤去・充てん',p:1200,w:{g:'mix',per:0.6}},
  tanmatsu:{cat:'tekkyo',kind:'line',n:'端末・シーリング 撤去',p:600,w:{g:'mix',per:0.2}},
  fukure:{cat:'hoshu',kind:'point',n:'膨れ 切開・補修',p:3000,w:{g:'mix',per:0.5}},
  hakuri:{cat:'hoshu',kind:'area',n:'浮き・はく離部 撤去補修',p:3500,w:{g:'mix',per:6}},
  hibi:{cat:'hoshu',kind:'line',n:'ひび割れ補修（Uカット・シール）',p:1500},
  tougai:{cat:'hoshu',kind:'line',n:'凍害 天端の欠け補修',p:3000,w:{g:'gara',per:3}},
  ume:{cat:'ume',kind:'area',n:'撤去部 埋め戻し（ポリマーセメントモルタル）',p:4500,t:10,mat:{m:'埋め戻し材（ポリマーセメントモルタル）',mu:1.7,pk:25,pu:'袋',pp:4800}},
  kesson:{cat:'ume',kind:'area',n:'欠損部 埋め戻し',p:5500,t:20,mat:{m:'埋め戻し材（ポリマーセメントモルタル）',mu:1.7,pk:25,pu:'袋',pp:4800}},
  chosei:{cat:'chosei',kind:'area',n:'下地調整材',p:1200,t:2,all:1,mat:{m:'下地調整材（セメント系）',mu:1.6,pk:25,pu:'袋',pp:3600}},
  heikatsu:{cat:'chosei',kind:'area',n:'下地平滑剤',p:900,t:1,all:1,mat:{m:'下地平滑剤',mu:1.4,pk:20,pu:'缶',pp:8500}},
  /* ★2026-12-01e（§1619）本人「田島のバリボードによる改修だとどうなる？」→ 案A「下地処理の種類にバリボード張り」。
     アスファルトパネル（1m×0.9m・厚さ4mm）を接着剤で点張り・目地にテープ。数字はアプリの材料カタログ（田島のカタログをAIが読んだもの・確認前）と目安：
     板＝面積×1.05（ロス）÷0.9㎡／接着剤 レイコーセメント 0.5kg/㎡×1.1→18kg缶（記録ごとに使用量・缶の重さを直せる）／
     目地テープ バリテープC 100mm×20m＝目地の長さ（1m×0.9mを並べると 1/0.9＋1/1.0≒2.11m/㎡）×1.05→巻。単価は材工の目安。 */
  bari:{cat:'board',kind:'area',n:'バリボード張り（アスファルトパネル 4mm）',p:2800,all:1,
    bd:{board:{m:'バリボードPS',sp:'1m×0.9m・厚さ4mm',per:0.9,pu:'枚',pp:2200},adh:{m:'レイコーセメント（接着剤・点張り）',mu:0.5,pk:18,pu:'缶',pp:14000},tape:{m:'バリテープC（ジョイントテープ）',sp:'100mm×20m',jm:2.11,per:20,pu:'巻',pp:5800}}},
  senjo:{cat:'zentai',kind:'area',n:'高圧洗浄・ケレン',p:300,all:1,only:1},
  other:{cat:'other',kind:null,n:'',p:null}};
const tOf=r=>TYPES[r&&r.type]||TYPES.other, cOf=r=>CATS[tOf(r).cat];
const hasT=r=>tOf(r).t!=null;
/* ★§1617 材料の量・産廃の量（ロス＝材料1割）。産廃の区分と単価の目安（円/t・運搬処分。図面ごとに直せる＝state.repairOpt.wp） */
const LOSS=1.10, WG={gara:{n:'コンクリートがら',p:12000},mix:{n:'防水層くず（アスファルト・シートなど混合）',p:45000}};
function opt(){ const o=state.repairOpt&&typeof state.repairOpt==='object'&&!Array.isArray(state.repairOpt)?state.repairOpt:{}; const wp=o.wp&&typeof o.wp==='object'?o.wp:{};
  const out={wp:{}}; Object.keys(WG).forEach(k=>{ const v=wp[k]; out.wp[k]=(v!==null&&v!==''&&Number.isFinite(+v)&&+v>=0&&+v<=1e7)?Math.round(+v):WG[k].p; }); return out; }
/* ★§1619 材料は1つの記録から いくつでも（バリボード張り＝板・接着剤・目地テープ）。
   1つの材料＝{m:名前, kg:量, u:量の単位（kg・㎡・m）, pk:1荷姿の量（同じ単位）, pu:荷姿, sp:荷姿の説明, pp:単価, n:荷姿の数} */
function matsOf(r){ const T=tOf(r), A=quantity(r), out=[];
  if(T.mat&&r.t>0){ const M=T.mat, mu=r.mu>0?r.mu:M.mu, pk=r.pk>0?r.pk:M.pk, kg=A*r.t*mu*LOSS; out.push({m:M.m,mu,pk,pu:M.pu,pp:M.pp||0,u:'kg',sp:pk+'kg',kg,n:Math.ceil(kg/pk-1e-9)}); }
  if(T.bd&&A>0){ const B=T.bd, b=B.board, a=B.adh, t=B.tape, mu=r.mu>0?r.mu:a.mu, pk=r.pk>0?r.pk:a.pk;
    const ba=A*1.05, kg=A*mu*LOSS, tl=A*t.jm*1.05;
    out.push({m:b.m,u:'㎡',kg:ba,pk:b.per,pu:b.pu,sp:b.sp,pp:b.pp,n:Math.ceil(ba/b.per-1e-9)});
    out.push({m:a.m,mu,u:'kg',kg,pk,pu:a.pu,sp:pk+'kg',pp:a.pp,n:Math.ceil(kg/pk-1e-9)});
    out.push({m:t.m,u:'m',kg:tl,pk:t.per,pu:t.pu,sp:t.sp,pp:t.pp,n:Math.ceil(tl/t.per-1e-9)}); }
  return out; }
function matOf(r){ return matsOf(r)[0]||null; }
/* ★§1619 バリボード張りの屋根の案内：伸縮目地の撤去・埋め戻し・下地調整を省けることがある（カタログの工程例の注記）。同じ屋根にそれらの記録があれば数を添える */
function bariNote(r){ const rf=roofOf(r), n=records().filter(x=>x!==r&&roofOf(x)===rf&&['meji','ume','kesson','chosei','heikatsu'].indexOf(x.type)>=0).length;
  return 'バリボード（厚さ4mm）を張る屋根は、伸縮目地の撤去・ポリマーセメント（埋め戻し）・下地調整を省けることがあります（メーカーの仕様・工程で確かめてください）。'
    +(n?'この屋根にはそれらの記録が '+n+' 件あります。':'')+'仕上がりが4mm高くなるので、立上り（水上150mm以上）とドレンまわりを確かめてください。立上りは原則、既存防水を撤去します。'; }
const amtTxt=g=>'約'+(Math.round(g.kg*10)/10).toLocaleString()+(g.u||'kg');
const spTxt=g=>g.sp||((g.pk!=null?g.pk:'')+'kg');
function wasteOf(r){ const W=tOf(r).w; if(!W)return null; let kg=0;
  if(W.dens){ if(!(r.t>0))return null; kg=quantity(r)*r.t/1000*W.dens; } else kg=quantity(r)*W.per;
  return {g:W.g,kg}; }
const r2=n=>Math.round(n*100)/100;
/* ★§1617 産廃の t は小数1位（見積書・積算の表は数量を小数1位で出す＝表示と金額を合わせる）。0より多ければ最低0.1t */
const t1=kg=>kg>0?Math.max(0.1,Math.round(kg/100)/10):0;
/* 合計：材料（同じ材料・同じ荷姿でまとめる）と産廃（区分ごと） */
function totals(){ const mats={}, ws={};
  records().forEach(r=>{ matsOf(r).forEach(m=>{ const k=m.m+'|'+m.pk+'|'+m.pu; const g=mats[k]=mats[k]||{m:m.m,pk:m.pk,pu:m.pu,pp:m.pp,u:m.u,sp:m.sp,kg:0}; g.kg+=m.kg; });
    const w=wasteOf(r); if(w){ ws[w.g]=(ws[w.g]||0)+w.kg; } });
  const O=opt();
  return {mats:Object.keys(mats).map(k=>{ const g=mats[k]; return Object.assign(g,{kg:Math.round(g.kg*10)/10,n:Math.ceil(g.kg/g.pk-1e-9)}); }),
    waste:Object.keys(WG).filter(k=>ws[k]>0).map(k=>({g:k,name:WG[k].n,kg:Math.round(ws[k]*10)/10,t:t1(ws[k]),price:O.wp[k]}))}; }
window.nnRepairTotals=totals;
/* ★2026-12-01d（§1618・3段目）図面を保存するときに、下地処理の要約を保存の記録（nn_zumen_saves_v1 の1件）に一緒に入れる＝現場記録帳が読む
   （記録帳には図面の計算が無いので、図面・積算で数えた結果だけを渡す）。屋根ごとの行・材料・産廃 */
window.nnRepairSummary=function(){ const L=window.nnRepairList?nnRepairList():[]; if(!L.length) return null; const T=totals();
  return {v:1, at:Date.now(), rows:L.map(r=>({no:r.no,cat:r.cat,catName:r.catName,color:r.color,name:r.name,roof:r.roofName,all:r.roofAll!=null?1:0,q:r.q,u:r.u,t:r.t})),
    mats:T.mats.map(g=>({m:g.m,kg:g.kg,n:g.n,pk:g.pk,pu:g.pu,u:g.u,sp:g.sp})), waste:T.waste.map(w=>({name:w.name,kg:w.kg,t:w.t,price:w.price}))}; };
/* ★§1618 材料を発注画面へ送る：図面が物件に紐づいているときだけ。発注画面は記録帳からの一時メモ nn_from_kiroku（{to,code,name,t}）を読む作り
   （hacchu.html の §1173 の仕組み）。そこに lines（下地の材料の明細）と note を足して使い回す */
window.nnRepairToHacchu=function(){
  const T=totals(); if(!T.mats.length){ toast('発注できる下地の材料がありません（埋め戻し・下地調整に厚さを入れてください）'); return false; }
  const c=window.nnCurSave?nnCurSave():null;
  if(!c||!c.code){ toast('先に「💾 保存」でこの図面を物件（現場記録帳）に紐づけてください。発注はその物件で作ります'); return false; }
  const lines=T.mats.map(g=>({ref:null,n:g.m,sp:spTxt(g)+'／'+g.pu,u:g.pu,p:g.pp||0,q:g.n,lock:false}));
  try{ sessionStorage.setItem('nn_from_kiroku',JSON.stringify({to:'hacchu',code:String(c.code),name:String(c.bukken||c.name||''),t:Date.now(),lines,note:'下地処理の材料（図面・積算より・ロス1割込みの目安）'})); }catch(_){ toast('発注画面へ渡せませんでした'); return false; }
  if(window.nnGoPage) nnGoPage('./hacchu.html'); else location.href='./hacchu.html';
  return true;
};
const round=n=>Math.round(n*10)/10;
let mode=null, pts=[], editing=null, down=null, pointers=new Set(), multi=false;
/* ★§1624 面は「四角（対角の2点）」でも拾える（下地の範囲はほとんど四角＝4点タップは手間）。hov＝1点目のあと、マウスの位置までの四角を予告で描く。
   rectPref＝最後に選んだ形（この画面を開いている間だけ覚える） */
let hov=null, rectPref=true;
const validPt=p=>p&&typeof p.x==='number'&&typeof p.y==='number'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<1e6&&Math.abs(p.y)<1e6;
function normal(a){
  if(!Array.isArray(a))return [];
  const ids=new Set();
  return a.filter(r=>r&&typeof r.id==='string'&&/^[a-zA-Z0-9]+$/.test(r.id)&&!ids.has(r.id)&&ids.add(r.id)&&Object.prototype.hasOwnProperty.call(kinds,r.kind)&&Array.isArray(r.pts)&&r.pts.length<10000&&r.pts.every(validPt)&&r.pts.length>=(r.kind==='area'?3:r.kind==='line'?2:1)).map(r=>({
    id:r.id,kind:r.kind,pts:r.pts.map(p=>({x:p.x,y:p.y})),name:String(r.name||kinds[r.kind][2]).slice(0,80),
    type:(Object.prototype.hasOwnProperty.call(TYPES,r.type)&&(TYPES[r.type].kind==null||TYPES[r.type].kind===r.kind))?r.type:'other',
    t:(r.t!==null&&r.t!==''&&Number.isFinite(+r.t)&&+r.t>0&&+r.t<=500)?Math.round(+r.t*10)/10:null,
    roofAll:(Number.isInteger(r.roofAll)&&r.roofAll>=0)?r.roofAll:null,
    mu:(Number.isFinite(+r.mu)&&+r.mu>0&&+r.mu<=50&&r.mu!==null&&r.mu!=='')?Math.round(+r.mu*100)/100:null,
    pk:(Number.isFinite(+r.pk)&&+r.pk>0&&+r.pk<=2000&&r.pk!==null&&r.pk!=='')?Math.round(+r.pk*10)/10:null,location:String(r.location||'').slice(0,80),memo:String(r.memo||'').slice(0,500),
    price:r.price!==null&&r.price!==''&&Number.isFinite(+r.price)&&+r.price>=0&&+r.price<=1e8?Math.round(+r.price):null,
    photos:Array.isArray(r.photos)?r.photos.filter(id=>typeof id==='string'&&/^[a-zA-Z0-9]+$/.test(id)):[]
  }));
}
window.nnRepairNormalize=normal;
function records(){if(!Array.isArray(state.repairs))state.repairs=[];return state.repairs;}
function quantity(r){
  const s=+state.scaleM;
  if(!Number.isFinite(s)||s<=0)return 0;
  /* ★§1616 屋根全体の記録は、その屋根の平場（中抜きを引いた面積）＝屋根の形が変われば自動で追従 */
  if(r.roofAll!=null){ const P=state.polys[r.roofAll]; if(!P)return 0; try{ return +quantities(P,s).hira||0; }catch(_){ return 0; } }
  if(r.kind==='point')return 1;
  if(r.kind==='line')return r.pts.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-r.pts[i].x,p.y-r.pts[i].y)*s,0);
  let a=0; r.pts.forEach((p,i)=>{const q=r.pts[(i+1)%r.pts.length];a+=p.x*q.y-q.x*p.y;});
  return Math.abs(a)*s*s/2;
}
/* ★§1616 記録がどの屋根の上か（屋根全体の記録はその屋根）。代表点（面＝頂点の平均・線＝中ほどの区間の中点・点）を含む屋根。
   中抜き（塔屋の下など）の中は その屋根に入れない。重なる屋根が2つ以上なら面積の小さいほう（塔屋の屋根など上にのる側）・同じ面積なら番号の小さいほう（罠4） */
function repPt(r){ const P=r.pts; if(r.kind==='point')return P[0]; if(r.kind==='line'){ const i=Math.floor((P.length-1)/2); return {x:(P[i].x+P[i+1].x)/2,y:(P[i].y+P[i+1].y)/2}; }
  return {x:P.reduce((a,q)=>a+q.x,0)/P.length,y:P.reduce((a,q)=>a+q.y,0)/P.length}; }
function roofOf(r){
  if(r.roofAll!=null)return state.polys[r.roofAll]?r.roofAll:-1;
  const c=repPt(r); let best=-1, ba=Infinity;
  (state.polys||[]).forEach((P,i)=>{ if(!P||!Array.isArray(P.pts)||P.pts.length<3)return;
    if(!pointInPoly(P.pts,c.x,c.y))return; if((P.holes||[]).some(h=>h&&Array.isArray(h.pts)&&h.pts.length>2&&pointInPoly(h.pts,c.x,c.y)))return;
    let a=0; P.pts.forEach((p,k)=>{ const q=P.pts[(k+1)%P.pts.length]; a+=p.x*q.y-q.x*p.y; }); a=Math.abs(a);
    if(a<ba-1e-9){ ba=a; best=i; } });
  return best;
}
const roofName=i=>i>=0&&state.polys[i]?(state.polys[i].name||('屋根'+(i+1))):'屋根の外';
const tTxt=r=>hasT(r)&&r.t?('厚さ'+r.t+'mm'):'';
function rows(){return records().map((r,i)=>{ const rf=roofOf(r), ex=[roofName(rf),r.location,tTxt(r)].filter(Boolean).join('・');
  return {n:(r.type&&r.type!=='other'?cOf(r).n+' ':'補修'+(i+1)+' ')+r.name+(ex?'（'+ex+'）':''),q:round(quantity(r)),u:kinds[r.kind][1],p:r.price==null?0:r.price,repairId:r.id,unpriced:r.price==null}; })
  /* ★§1617 撤去物の運搬・処分（区分ごと・t は小数1位） */
  .concat(totals().waste.map(w=>({n:'産廃 運搬・処分（'+w.name+'）',q:w.t,u:'t',p:w.price,repairId:'waste-'+w.g,unpriced:false})));}
/* 下地処理図（別の紙・zumen の nnShitajiPDF）が使う一覧：番号・種類・色・屋根・数量・厚さ */
window.nnRepairList=function(){ return records().map((r,i)=>{ const T=tOf(r), C=cOf(r), rf=roofOf(r);
  return {no:i+1, id:r.id, kind:r.kind, pts:r.pts, roofAll:r.roofAll, type:r.type||'other', cat:T.cat, catName:C.n, color:C.c, fill:C.f, name:r.name, location:r.location, memo:r.memo,
    roof:rf, roofName:roofName(rf), q:round(quantity(r)), u:kinds[r.kind][1], t:hasT(r)?r.t:null, price:r.price, photos:photoPins(r).map(p=>(state.photos||[]).indexOf(p)+1)}; }); };
window.NN_REPAIR_CATS=CATS;
window.nnRepairRows=rows;
function save(){
  saveState();draw();
  try{localStorage.setItem(KEY,JSON.stringify(state));return true;}
  catch(e){toast('補修記録を端末に保存できません。容量を確認し、この画面を閉じる前にデータを書き出してください。');return false;}
}
function close(){const e=document.getElementById('nnRepairDialog');if(e)e.remove();editing=null;}
function shell(title){
  close();const el=document.createElement('div');el.id='nnRepairDialog';
  el.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="rp-head"><b>'+esc(title)+'</b><button type="button" data-close>閉じる</button></div><div class="rp-body"></div></section>';
  document.body.appendChild(el);el.querySelector('[data-close]').onclick=close;return el.querySelector('.rp-body');
}
function list(){
  stop();if(window.nnCond)nnCond.close();const body=shell('劣化・下地処理');
  const uOf=k=>({line:'線・m',area:'面・㎡',point:'点・か所'}[k]);
  /* ★§1625 ボタンの名前は短く（1行に収める。記録に付く名前は今までどおり長い正式な名前） */
  const SN={bubun:'既存防水 部分撤去',osae:'押えコン 撤去',meji:'伸縮目地 撤去',tanmatsu:'端末シール 撤去',fukure:'膨れ 補修',hakuri:'浮き 撤去補修',hibi:'ひび割れ補修',tougai:'凍害 天端欠け',ume:'撤去部 埋め戻し',kesson:'欠損部 埋め戻し',bari:'バリボード張り',senjo:'高圧洗浄・ケレン'};
  const sn=k=>esc(SN[k]||TYPES[k].n), u1=k=>({line:'線',area:'面',point:'点'}[k]);
  const grp=c=>'<div class="rp-cat"><b style="background:'+CATS[c].c+'">'+(c==='board'?'ボード':CATS[c].n)+'</b><div>'+Object.keys(TYPES).filter(k=>TYPES[k].cat===c).map(k=>'<button data-type="'+k+'" title="'+esc(TYPES[k].n)+'" style="border-color:'+CATS[c].c+'">'+sn(k)+(TYPES[k].only?'':'<small>'+u1(TYPES[k].kind)+'</small>')+'</button>'+(TYPES[k].all&&!TYPES[k].only?'<button data-all="'+k+'" title="'+esc(TYPES[k].n)+'（屋根全体）" style="border-color:'+CATS[c].c+'">'+sn(k)+'<small>全体</small></button>':'')).join('')+'</div></div>';
  /* ★§1625 高さを詰める（本人「余白ありすぎ・基本1画面で完結」）。説明は1行、細かい注意は「ⓘ」にたたむ */
  body.innerHTML='<p class="rp-lead">種類を選んで、平面図で場所を拾います。</p>'
    +'<div class="rp-cats">'+['tekkyo','hoshu','ume','chosei','board','zentai'].map(grp).join('')+'</div>'
    +'<div class="rp-actions"><span class="rp-free">自由な名前で：</span><button data-new="line">線 m</button><button data-new="area">面 ㎡</button><button data-new="point">点 か所</button></div>'
    +(()=>{ const T=totals(), O=opt(); if(!T.mats.length&&!T.waste.length) return '';
      return '<div class="rp-sum"><b>材料の目安（ロス1割込み）</b>'+(T.mats.length?T.mats.map(g=>'<div>'+esc(g.m)+'：'+amtTxt(g)+' → <b>'+g.n+g.pu+'</b>（'+esc(spTxt(g))+'）</div>').join(''):'<div>—</div>')
        +(T.mats.length?'<div class="rp-actions rp-hc"><button type="button" data-hacchu>📦 発注する</button></div>':'')+'<b>産廃の目安（撤去物）</b>'+(T.waste.length?T.waste.map(w=>'<div>'+esc(w.name)+'：約'+w.kg.toLocaleString()+'kg（<b>'+w.t.toFixed(1)+'t</b>）<label class="rp-wp">運搬・処分の単価（円/t）<input data-wp="'+w.g+'" type="number" inputmode="numeric" min="0" max="10000000" step="1" value="'+O.wp[w.g]+'"></label></div>').join(''):'<div>—</div>')+'</div>'; })()
    +'<details class="rp-help"><summary>ⓘ 単価・数量について</summary>単価は標準の目安です（記録ごとに直せます）。同じ場所に撤去と埋め戻しを重ねて記録できます。線・面は図面の縮尺による平面上の数量です（立面や実測値とは異なります）。面の重なり・開口部は自動控除しないため、施工範囲ごとに分けて囲んでください。</details>'
    +(records().length?'<div class="rp-list">'+records().map((r,i)=>'<button class="rp-record" data-id="'+esc(r.id)+'" style="border-left:8px solid '+cOf(r).c+'"><b>'+(i+1)+'. '+esc(cOf(r).n)+'　'+esc(r.name)+'</b><span>'+esc(roofName(roofOf(r)))+(r.location?'・'+esc(r.location):'')+(tTxt(r)?' ｜ '+tTxt(r):'')+' ｜ '+round(quantity(r)).toFixed(1)+' '+kinds[r.kind][1]+' ｜ '+(r.price==null?'単価未設定':r.price.toLocaleString()+'円/'+kinds[r.kind][1])+' ｜ 写真 '+photoPins(r).length+'件</span></button>').join('')+'</div>':'<p class="rp-note">まだ記録はありません。</p>');
  body.querySelectorAll('.rp-cat button').forEach(b=>b.classList.add('nn-tall'));   /* ★§1626 ボタンを詰める共通の部品（nn-compact）から外す（スマホで24pxに縮んでいた） */
  body.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>start(b.dataset.new));
  body.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>pickRoof(b.dataset.all));
  { const hb=body.querySelector('[data-hacchu]'); if(hb) hb.onclick=()=>{ if(window.nnRepairToHacchu(this)) close(); }; }
  body.querySelectorAll('[data-wp]').forEach(i=>i.onchange=()=>{ const v=i.value; if(v!==''&&!(Number.isInteger(+v)&&+v>=0&&+v<=1e7)){ toast('単価は0〜10,000,000円の整数で入力してください。'); return; }
    const o=opt(); o.wp[i.dataset.wp]=v===''?WG[i.dataset.wp].p:+v; state.repairOpt=o; save(); toast('産廃の単価を見積りに反映しました'); });
  body.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{ const k=b.dataset.type; if(TYPES[k].only) pickRoof(k); else start(TYPES[k].kind,null,k); });
  body.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>edit(b.dataset.id));
}
window.nnRepairOpen=list;
function stop(){mode=null;pts=[];hov=null;down=null;pointers.clear();multi=false;bar();draw();}
function start(kind,id,type){
  if(!state.polys.length){toast('先に屋根の平面図を描き、縮尺を確認してください。');return;}
  close();if(window.nnCond)nnCond.close();setTab('zu');setTool('none');
  /* 種類のボタンから面を拾うときは四角から（自由に名前を付けて拾う・描き直しは今までどおり自由な形） */
  mode={kind,id:id||null,type:type||null,rect:kind==='area'&&!!type&&!id&&rectPref};pts=[];hov=null;bar();draw();
}
/* ★§1616 新しい記録（種類の標準の名前・単価・厚さ）。屋根全体は roofAll */
function newItem(kind,type,P,roofAll){ const T=TYPES[type]||TYPES.other;
  return {id:'rp'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind,pts:P.map(p=>({...p})),type:type||'other',name:T.n||kinds[kind][2],location:'',memo:'',
    price:T.p==null?null:T.p,t:T.t==null?null:T.t,roofAll:roofAll==null?null:roofAll,photos:[]}; }
/* 屋根全体（高圧洗浄・下地調整材・平滑剤）：どの屋根かを選ぶ／全部の屋根 */
function pickRoof(type){
  if(!state.polys.length){toast('先に屋根の平面図を描いてください。');return;}
  const T=TYPES[type], body=shell(T.n+'：屋根全体');
  body.innerHTML='<p class="rp-lead">どの屋根の全体に入れますか？（面積＝平場。屋根の形を直すと自動で変わります）</p><div class="rp-actions">'
    +state.polys.map((P,i)=>'<button data-r="'+i+'">'+esc(P.name||('屋根'+(i+1)))+'</button>').join('')+(state.polys.length>1?'<button data-r="all">全部の屋根（'+state.polys.length+'つ）</button>':'')+'<button data-back>一覧へ</button></div>';
  body.querySelector('[data-back]').onclick=list;
  body.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
    const L=b.dataset.r==='all'?state.polys.map((_,i)=>i):[+b.dataset.r]; let last=null;
    L.forEach(i=>{ if(records().some(r=>r.type===type&&r.roofAll===i))return; const it=newItem('area',type,state.polys[i].pts,i); records().push(it); last=it.id; });
    save(); if(last&&L.length===1)edit(last); else { list(); toast(last?T.n+'を入れました':'もう入っています'); } });
}
window.nnRepairPickRoof=pickRoof;
function bar(){
  document.documentElement.classList.toggle('nn-repair-drawing',!!mode);
  let b=document.getElementById('nnRepairBar');
  if(!b){b=document.createElement('div');b.id='nnRepairBar';document.getElementById('canvaswrap').appendChild(b);}
  b.hidden=!mode;if(!mode)return;
  b.innerHTML='<b>'+(mode.rect?'四角で拾う：向かい合う角を2点タップ（'+pts.length+'／2）':kinds[mode.kind][0]+'で拾う：'+(mode.kind==='point'?'位置を1点タップ':pts.length+'点／順にタップ → 確定'))+'</b>'
    +(mode.kind==='area'?'<div class="rp-shape"><button data-shape="rect"'+(mode.rect?' aria-pressed="true"':'')+'>□ 四角（2点）</button><button data-shape="free"'+(mode.rect?'':' aria-pressed="true"')+'>✎ 自由な形（3点〜）</button></div>':'')
    +'<div><button data-undo>1点戻す</button>'+(mode.rect?'':'<button data-finish>確定</button>')+'<button data-cancel>取消</button></div>';
  b.querySelectorAll('[data-shape]').forEach(x=>x.onclick=()=>{ mode.rect=x.dataset.shape==='rect'; rectPref=mode.rect; pts=[]; hov=null; bar(); draw(); });
  b.querySelector('[data-undo]').disabled=!pts.length;b.querySelector('[data-undo]').onclick=()=>{pts.pop();bar();draw();};
  const fb=b.querySelector('[data-finish]'); if(fb){ fb.disabled=pts.length<(mode.kind==='area'?3:mode.kind==='line'?2:1); fb.onclick=finish; }b.querySelector('[data-cancel]').onclick=()=>{stop();list();};
}
function rect4(a,b){ return [{x:a.x,y:a.y},{x:b.x,y:a.y},{x:b.x,y:b.y},{x:a.x,y:b.y}]; }
function crosses(a,b,c,d){
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const on=(a,b,c)=>Math.abs(cross(a,b,c))<1e-9&&c.x>=Math.min(a.x,b.x)-1e-9&&c.x<=Math.max(a.x,b.x)+1e-9&&c.y>=Math.min(a.y,b.y)-1e-9&&c.y<=Math.max(a.y,b.y)+1e-9;
  return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
function finish(){
  if(!mode)return;const k=mode.kind;
  if(pts.length<(k==='area'?3:k==='line'?2:1))return;
  if(k==='area')for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    if(j===i+1||i===0&&j===pts.length-1)continue;
    if(crosses(pts[i],pts[(i+1)%pts.length],pts[j],pts[(j+1)%pts.length])){toast('線が交差・重複しています。「1点戻す」で直してから確定してください。');return;}
  }
  const item=mode.type?newItem(k,mode.type,pts):{id:mode.id||'rp'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:k,pts:pts.map(p=>({...p})),type:'other',name:kinds[k][2],location:'',memo:'',price:null,t:null,roofAll:null,photos:[]};
  if(mode.id)item.id=mode.id;
  if(round(quantity(item))<=0){toast('数量が0.1'+kinds[k][1]+'未満です。縮尺と打点を確認してください。');return;}
  const old=records().find(r=>r.id===mode.id);
  if(old){old.pts=item.pts;old.roofAll=null;}else records().push(item);
  const id=old?old.id:item.id;stop();save();edit(id);
}
function photoPins(r){return (state.photos||[]).filter(p=>r.photos.includes(p.id));}
function edit(id){
  const r=records().find(x=>x.id===id);if(!r)return;
  const body=shell((records().indexOf(r)+1)+'. '+cOf(r).n+' の記録');editing=id;
  const same=Object.keys(TYPES).filter(k=>TYPES[k].kind===r.kind&&!TYPES[k].only);
  body.innerHTML='<p class="rp-lead"><b>'+round(quantity(r)).toFixed(1)+' '+kinds[r.kind][1]+'</b>（図面から算出）　屋根：<b>'+esc(roofName(roofOf(r)))+'</b>'+(r.roofAll!=null?'（屋根全体）':'')+'</p>'
    +'<label>種類<select id="rpType">'+same.concat(TYPES[r.type]&&TYPES[r.type].only?[r.type]:[]).concat(['other']).filter((k,i,a)=>a.indexOf(k)===i).map(k=>'<option value="'+k+'"'+((r.type||'other')===k?' selected':'')+'>'+esc(k==='other'?'その他（自由）':CATS[TYPES[k].cat].n+'：'+TYPES[k].n)+'</option>').join('')+'</select></label>'
    +'<label>名称<input id="rpName" maxlength="80" value="'+esc(r.name)+'" required></label>'
    +'<label class="rp-t"'+(hasT(r)?'':' hidden')+'>'+(tOf(r).cat==='tekkyo'?'撤去厚（mm）':'厚さ（mm）')+'<input id="rpT" type="number" inputmode="decimal" min="0.1" max="500" step="0.1" value="'+(r.t==null?'':r.t)+'"></label>'
    +(tOf(r).mat?'<div class="rp-mat"><label>使用量（kg/㎡・厚さ1mm）<input id="rpMu" type="number" inputmode="decimal" min="0.01" max="50" step="0.01" placeholder="'+tOf(r).mat.mu+'" value="'+(r.mu==null?'':r.mu)+'"></label><label>1'+tOf(r).mat.pu+'の重さ（kg）<input id="rpPk" type="number" inputmode="decimal" min="0.1" max="2000" step="0.1" placeholder="'+tOf(r).mat.pk+'" value="'+(r.pk==null?'':r.pk)+'"></label></div>':'')
    /* ★§1619 バリボード張り：接着剤の使用量（kg/㎡）と1缶の重さを直せる。板・目地テープは荷姿の決まった数 */
    +(tOf(r).bd?'<div class="rp-mat"><label>接着剤の使用量（kg/㎡）<input id="rpMu" type="number" inputmode="decimal" min="0.01" max="50" step="0.01" placeholder="'+tOf(r).bd.adh.mu+'" value="'+(r.mu==null?'':r.mu)+'"></label><label>接着剤 1缶の重さ（kg）<input id="rpPk" type="number" inputmode="decimal" min="0.1" max="2000" step="0.1" placeholder="'+tOf(r).bd.adh.pk+'" value="'+(r.pk==null?'':r.pk)+'"></label></div>'
      +'<p class="rp-note rp-bari">'+esc(bariNote(r))+'</p>':'')
    +'<p class="rp-calc" id="rpCalc"></p>'
    +'<label>場所名<input id="rpLocation" maxlength="80" placeholder="例：A棟・屋上・北側" value="'+esc(r.location)+'"></label>'
    +'<label>単価（円/'+kinds[r.kind][1]+'）<input id="rpPrice" type="number" inputmode="numeric" min="0" max="100000000" step="1" placeholder="未設定（空でも数量は見積りに出ます）" value="'+(r.price==null?'':r.price)+'"></label>'
    +'<label>メモ<textarea id="rpMemo" maxlength="500" rows="2" placeholder="状態・補修方法（例：浮いているため撤去後に下地補修）">'+esc(r.memo)+'</textarea></label>'
    +'<div class="rp-actions"><button data-camera>写真を撮る</button><button data-album>写真を選ぶ</button><button data-redraw>描き直す</button><button data-delete>削除</button></div>'
    +(r.kind==='area'&&(tOf(r).cat==='tekkyo'||tOf(r).cat==='hoshu')?'<div class="rp-actions rp-chain"><span>同じ範囲に重ねる：</span><button data-chain="ume">埋め戻し</button><button data-chain="chosei">下地調整材</button><button data-chain="heikatsu">下地平滑剤</button></div>':'')
    +'<div class="rp-photos"></div>'
    /* ★§1624 保存・一覧へは下に固定（スマホでは入力欄が長く、保存のボタンが画面の外に隠れていた） */
    +'<div class="rp-foot"><button data-save>記録を保存</button><button data-list>一覧へ</button></div>';
  const update=()=>{
    const name=body.querySelector('#rpName').value.trim(), raw=body.querySelector('#rpPrice').value;
    const inp=body.querySelector('#rpPrice');
    if(!name){toast('補修・撤去の名称を入力してください。');return false;}
    if(inp.validity.badInput||raw!==''&&(!Number.isFinite(+raw)||+raw<0||+raw>1e8||!Number.isInteger(+raw))){toast('単価は0〜100,000,000円の整数で入力してください。');return false;}
    const tv=body.querySelector('#rpT').value, ty=body.querySelector('#rpType').value;
    if(TYPES[ty]&&TYPES[ty].t!=null&&!(tv!==''&&+tv>0&&+tv<=500)){toast('厚さは0.1〜500mmで入力してください。');return false;}
    const mu=body.querySelector('#rpMu'), pk=body.querySelector('#rpPk');
    if(mu&&mu.value!==''&&!(+mu.value>0&&+mu.value<=50)){toast('使用量は0.01〜50で入力してください。');return false;}
    if(pk&&pk.value!==''&&!(+pk.value>0&&+pk.value<=2000)){toast('1袋（缶）の重さは0.1〜2000kgで入力してください。');return false;}
    Object.assign(r,{type:ty,name,location:body.querySelector('#rpLocation').value.trim(),price:raw===''?null:+raw,memo:body.querySelector('#rpMemo').value,t:(TYPES[ty]&&TYPES[ty].t!=null)?Math.round(+tv*10)/10:null,
      mu:(mu&&mu.value!=='')?Math.round(+mu.value*100)/100:null, pk:(pk&&pk.value!=='')?Math.round(+pk.value*10)/10:null});return save();
  };
  /* 材料・産廃の目安を入力中にも出す（保存前の値で計算・保存はしない） */
  const calc=()=>{ const el=body.querySelector('#rpCalc'); if(!el)return; const ty=body.querySelector('#rpType').value, tv=+body.querySelector('#rpT').value;
    const mu=body.querySelector('#rpMu'), pk=body.querySelector('#rpPk');
    const tmp=Object.assign({},r,{type:ty,t:(TYPES[ty]&&TYPES[ty].t!=null&&tv>0)?tv:null,mu:mu&&+mu.value>0?+mu.value:null,pk:pk&&+pk.value>0?+pk.value:null});
    const ms=matsOf(tmp), w=wasteOf(tmp);
    el.innerHTML=ms.map(m=>'材料の目安：'+esc(m.m)+' '+amtTxt(m)+' → <b>'+m.n+m.pu+'</b><span class="nw">（'+esc(spTxt(m))+'・ロス込み）</span>').join('<br>')+(ms.length&&w?'<br>':'')+(w?'産廃の目安：'+esc(WG[w.g].n)+' 約'+(Math.round(w.kg*10)/10).toLocaleString()+'kg（'+t1(w.kg).toFixed(1)+'t）':''); };
  ['#rpT','#rpMu','#rpPk','#rpType'].forEach(q=>{ const e=body.querySelector(q); if(e){ e.addEventListener('input',calc); e.addEventListener('change',calc); } }); calc();
  /* 種類を変えたら、名前・単価・厚さを その種類の標準に（自分で直した名前はそのまま） */
  body.querySelector('#rpType').onchange=()=>{ const ty=body.querySelector('#rpType').value, T=TYPES[ty], nm=body.querySelector('#rpName');
    if(T.n&&(!nm.value.trim()||Object.keys(TYPES).some(k=>TYPES[k].n===nm.value.trim())||nm.value.trim()===kinds[r.kind][2])) nm.value=T.n;
    if(T.p!=null&&body.querySelector('#rpPrice').value==='') body.querySelector('#rpPrice').value=T.p;
    const lt=body.querySelector('.rp-t'); lt.hidden=T.t==null; if(T.t!=null&&body.querySelector('#rpT').value==='') body.querySelector('#rpT').value=T.t; };
  body.querySelectorAll('[data-chain]').forEach(b=>b.onclick=()=>{ if(!update())return;
    const it=newItem('area',b.dataset.chain,r.pts); it.location=r.location; records().push(it); save(); toast('同じ範囲に「'+TYPES[b.dataset.chain].n+'」を重ねました'); edit(it.id); });
  body.querySelector('[data-save]').onclick=()=>{if(update())toast('補修記録を保存し、見積りに反映しました');};
  body.closest('section').querySelector('[data-close]').onclick=()=>{if(update())close();};
  body.querySelector('[data-list]').onclick=()=>{if(update())list();};
  body.querySelector('[data-redraw]').onclick=()=>{if(update())start(r.kind,r.id);};
  body.querySelector('[data-delete]').onclick=()=>{
    if(!confirm('この補修記録と見積項目を削除しますか？写真ピンは図面に残ります。'))return;
    state.repairs=records().filter(x=>x.id!==id);save();list();
  };
  const addPhoto=cam=>{
    if(!update())return;
    const h=nnHistMark(), p=r.pts[0];
    const pid=nnSitePhotoPlace(p.x,p.y,true);r.photos.push(pid);save();nnHistCollapse(h);
    document.getElementById(cam?'nnSpCam':'nnSpPick').click();
  };
  body.querySelector('[data-camera]').onclick=()=>addPhoto(true);
  body.querySelector('[data-album]').onclick=()=>addPhoto(false);
  photoUI();
}
function photoUI(){
  if(!editing)return;const r=records().find(x=>x.id===editing),el=document.querySelector('#nnRepairDialog .rp-photos');if(!r||!el)return;
  const db=window.nnSitePhotoDbg?nnSitePhotoDbg().store:{};
  el.innerHTML=photoPins(r).map(p=>'<button data-photo="'+esc(p.id)+'">'+(db[p.id]?'<img alt="補修写真" src="'+esc(db[p.id].d)+'">':'写真未選択')+'<span>開く・撮り直す</span></button>').join('');
  el.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>nnSitePhotoOpen(state.photos.findIndex(p=>p.id===b.dataset.photo)));
}
function paint(){
  if(tab!=='zu')return;
  const c=document.getElementById('cv').getContext('2d');c.save();c.lineWidth=2.5;c.font='bold 12px sans-serif';c.textAlign='left';c.textBaseline='bottom';
  function shape(r,label){
    if(!r.pts.length)return;const C=r.type?cOf(r):(mode&&mode.type?CATS[TYPES[mode.type].cat]:CATS.other);c.strokeStyle=C.c;c.fillStyle=C.f;c.setLineDash(r.kind==='line'&&r.type&&tOf(r).cat==='tekkyo'?[9,5]:[]);c.beginPath();
    r.pts.forEach((p,i)=>{if(i)c.lineTo(gx2px(p.x),gy2px(p.y));else c.moveTo(gx2px(p.x),gy2px(p.y));});
    if(r.kind==='area'&&r.pts.length>2){c.closePath();c.fill();}c.stroke();
    if(r.roofAll==null)r.pts.forEach(p=>{c.beginPath();c.arc(gx2px(p.x),gy2px(p.y),r.kind==='point'?7:3,0,Math.PI*2);c.fillStyle=C.c;c.fill();c.stroke();});
    if(label){const p=r.roofAll!=null?repPt(r):r.pts[0],x=gx2px(p.x)+10,y=gy2px(p.y)-6+(r.roofAll!=null?18:0);c.fillStyle='#fff';c.fillRect(x-2,y-14,c.measureText(label).width+4,17);c.fillStyle=C.c;c.fillText(label,x,y);}
  }
  /* 屋根全体の記録は薄く塗るだけ（屋根の線と重なるので輪郭は描かない）→ 先に描いて、部分の記録を上に */
  records().filter(r=>r.roofAll!=null).forEach(r=>{ const P=state.polys[r.roofAll]; if(!P)return; c.save(); c.fillStyle=cOf(r).f; c.beginPath(); P.pts.forEach((q,k)=>{ if(k)c.lineTo(gx2px(q.x),gy2px(q.y)); else c.moveTo(gx2px(q.x),gy2px(q.y)); }); c.closePath(); c.fill(); c.restore(); });
  records().forEach((r,i)=>{ if(r.roofAll!=null){ const C=cOf(r),p=repPt(r),lb=(i+1)+'.'+r.name+' '+round(quantity(r)).toFixed(1)+'㎡'+(tTxt(r)?' '+r.t+'mm':''),x=gx2px(p.x)+10,y=gy2px(p.y)+12; c.fillStyle='#fff';c.fillRect(x-2,y-14,c.measureText(lb).width+4,17);c.fillStyle=C.c;c.fillText(lb,x,y); return; }
    shape(r,(i+1)+'.'+(r.type&&r.type!=='other'?cOf(r).n:'補修')+' '+round(quantity(r)).toFixed(1)+kinds[r.kind][1]+(tTxt(r)?' '+r.t+'mm':'')); });
  if(mode)shape({kind:mode.kind,pts:(mode.rect&&pts.length===1&&hov)?rect4(pts[0],hov):pts},'');c.restore();
}
function table(){
  const host=document.getElementById('sekisan');if(!host)return;const prev=document.getElementById('nnRepairQt');if(prev)prev.remove();
  if(!records().length)return;
  const rs=rows(),sum=rs.reduce((n,r)=>n+r.q*r.p,0),d=document.createElement('div');d.id='nnRepairQt';
  d.innerHTML='<h5>劣化・下地処理（撤去・補修・埋め戻し・下地調整）</h5><table class="qt"><tr><th>補修</th><th>数量</th><th>単価</th><th>金額</th></tr>'+rs.map(r=>'<tr><td>'+esc(r.n)+'</td><td>'+r.q.toFixed(1)+' '+r.u+'</td><td>'+(r.unpriced?'未設定':r.p.toLocaleString())+'</td><td>'+(r.unpriced?'未計上':Math.round(r.q*r.p).toLocaleString())+'</td></tr>').join('')+'</table><p>補修小計：'+Math.round(sum).toLocaleString()+'円'+(rs.some(r=>r.unpriced)?'（単価未設定あり）':'')+'</p><button type="button">補修記録を開く</button>';
  { const T=totals(); if(T.mats.length||T.waste.length){ const x=document.createElement('div'); x.className='rp-sum2';
      x.innerHTML=(T.mats.length?'<h5>下地の材料（発注の目安・ロス1割込み）</h5><table class="qt"><tr><th>材料</th><th>量</th><th>荷姿</th></tr>'+T.mats.map(g=>'<tr><td>'+esc(g.m)+'</td><td>'+amtTxt(g).replace(/^約/,'')+'</td><td>'+g.n+' '+g.pu+'<small>'+esc(spTxt(g))+'</small></td></tr>').join('')+'</table>':'')
        +(T.waste.length?'<h5>産廃（撤去物）の目安</h5><table class="qt"><tr><th>区分</th><th>量</th><th>処分費</th></tr>'+T.waste.map(w=>'<tr><td>'+esc(w.name)+'</td><td>'+w.t.toFixed(1)+' t</td><td>'+Math.round(w.t*w.price).toLocaleString()+'</td></tr>').join('')+'</table>':'');
      if(T.mats.length){ const hb=document.createElement('button'); hb.type='button'; hb.textContent='📦 この材料を発注する'; hb.onclick=()=>nnRepairToHacchu(); x.appendChild(hb); }
      d.insertBefore(x,d.querySelector('button')); } }
  d.querySelector('button').onclick=list;host.appendChild(d);
  const D=nnEstimateData(),total=D.rows.concat(D.parts).reduce((n,r)=>n+r.q*r.p,0);
  const totalEl=host.querySelector('.total .v');if(totalEl)totalEl.textContent='¥'+Math.round(total).toLocaleString();
}
window.nnRepairEvidenceHTML=function(){
  if(!records().length)return '';
  return '<h3>劣化・下地処理の数量根拠</h3><table><tr><th>記録</th><th>数量・単価</th><th>状態・補修方法／写真番号</th></tr>'+records().map((r,i)=>{
    const nums=photoPins(r).map(p=>(state.photos||[]).indexOf(p)+1);
    return '<tr><td>補修'+(i+1)+' '+esc(r.name)+'<br>'+esc(r.location)+'</td><td>'+round(quantity(r)).toFixed(1)+' '+kinds[r.kind][1]+'<br>'+(r.price==null?'単価未設定':r.price.toLocaleString()+'円/'+kinds[r.kind][1])+'</td><td>'+esc(r.memo)+(nums.length?'<br>図面の写真 '+nums.join('・'):'')+'</td></tr>';
  }).join('')+'</table>'+(()=>{ const T=totals(); return (T.mats.length?'<h3>下地の材料（目安）</h3><table><tr><th>材料</th><th>量</th><th>荷姿</th></tr>'+T.mats.map(g=>'<tr><td>'+esc(g.m)+'</td><td>'+amtTxt(g).replace(/^約/,'')+'</td><td>'+g.n+' '+g.pu+'（'+esc(spTxt(g))+'）</td></tr>').join('')+'</table>':'')
    +(T.waste.length?'<h3>産廃（撤去物）の目安</h3><table><tr><th>区分</th><th>量</th><th>運搬・処分の単価</th></tr>'+T.waste.map(w=>'<tr><td>'+esc(w.name)+'</td><td>'+w.kg.toLocaleString()+' kg（'+w.t.toFixed(1)+' t）</td><td>'+w.price.toLocaleString()+' 円/t</td></tr>').join('')+'</table>':''); })()+'<div class="note">材料＝面積×厚さ×使用量（kg/㎡・1mm）×1.1（ロス）。産廃＝撤去の面積×重さの目安（押えコンは 面積×厚さ×2.3t/㎥）。どれも目安。<br>線＝図面の各区間の長さの合計、面＝囲んだ平面の面積、点＝1箇所。数量は小数1位で計上。別記録どうしの重なり・開口部は自動控除していません。写真は図面の同番号のピンで確認できます。</div>';
};
/* ★§1618 3D：工程の表示が「① 下地」「② 既存防水」のときだけ、下地処理の場所を屋根の上に色で出す（施工後は出さない＝仕上がりを見る表示なので）。
   面＝屋根の床の高さ（勾配込み・nnDeckHFn）に沿った薄い板／線＝細い帯／点＝丸い板／番号の札。
   材質・番号の絵は使い回す（罠15：材質を捨てるとシェーダーを作り直す）。形は組み直しのたびに T.group ごと作り直される。
   当たり判定は持たせない（3Dで役物や屋根を選ぶ操作のじゃまをしない） */
const MAT3={}, SPR3={};
const OFF={zentai:.025,board:.03,chosei:.035,ume:.045,tekkyo:.055,hoshu:.065,other:.06};
function mat3(c,op){ op=op||.6; const k=c+'|'+op; return MAT3[k]||(MAT3[k]=new THREE.MeshBasicMaterial({color:new THREE.Color(c),transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide})); }
function spr3(no,c){ const k=no+'|'+c; if(SPR3[k])return SPR3[k]; const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d');
  x.fillStyle='#fff'; x.beginPath(); x.arc(32,32,28,0,Math.PI*2); x.fill(); x.lineWidth=6; x.strokeStyle=c; x.stroke(); x.fillStyle=c; x.font='bold 30px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(String(no),32,34);
  const tx=new THREE.CanvasTexture(cv); return SPR3[k]=new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}); }
function draw3D(){
  if(typeof T==='undefined'||!T||!T.group||typeof THREE==='undefined')return;
  const st=window.nnStageGet?nnStageGet():''; if(st!=='body'&&st!=='exist')return;
  const L=records(); if(!L.length)return; const s=+state.scaleM||.5;
  const G=new THREE.Group(); G.name='nnRepair3D';
  const hOf=i=>{ const P=state.polys[i]; if(!P)return ()=>0; try{ const f=window.nnDeckHFn?nnDeckHFn(P):null; return f?((x,z)=>f(x,z)):(()=>+P.lv||0); }catch(_){ return ()=>+P.lv||0; } };
  const noHit=m=>{ m.raycast=function(){}; m.renderOrder=3; return m; };
  L.forEach((r,i)=>{ const C=cOf(r), ri=roofOf(r), h=hOf(ri>=0?ri:0), off=OFF[tOf(r).cat]||.05, M=mat3(C.c, r.roofAll!=null?.2:.6);   /* 屋根全体は薄く（既存防水・下地の見た目を隠さない） */
    const at=(gx,gz)=>new THREE.Vector3(gx*s, h(gx*s,gz*s)+off, gz*s);
    if(r.kind==='area'){ const P=r.roofAll!=null&&state.polys[r.roofAll]?state.polys[r.roofAll]:null;
      const outer=(P?P.pts:r.pts).map(q=>new THREE.Vector2(q.x,q.y)), holes=P?(P.holes||[]).filter(hh=>hh&&hh.pts&&hh.pts.length>2).map(hh=>hh.pts.map(q=>new THREE.Vector2(q.x,q.y))):[];
      const all=outer.concat(...holes), tri=THREE.ShapeUtils.triangulateShape(outer,holes), pos=[];
      tri.forEach(t3=>t3.forEach(k=>{ const v=at(all[k].x,all[k].y); pos.push(v.x,v.y,v.z); }));
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); G.add(noHit(new THREE.Mesh(g,M))); }
    else if(r.kind==='line'){ for(let k=0;k+1<r.pts.length;k++){ const a=at(r.pts[k].x,r.pts[k].y), b=at(r.pts[k+1].x,r.pts[k+1].y), L2=a.distanceTo(b); if(L2<1e-3)continue;
        const m=noHit(new THREE.Mesh(new THREE.BoxGeometry(L2,.05,.16),M)); m.position.copy(a).add(b).multiplyScalar(.5); m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x); G.add(m); } }
    else { const p=at(r.pts[0].x,r.pts[0].y), m=noHit(new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.05,20),M)); m.position.copy(p); G.add(m); }
    const c=repPt(r), sp=new THREE.Sprite(spr3(i+1,C.c)), pp=at(c.x,c.y); sp.position.set(pp.x,pp.y+.6,pp.z); sp.scale.set(.7,.7,.7); noHit(sp); sp.renderOrder=5; G.add(sp);
  });
  T.group.add(G);
}
window.nnRepairDraw3D=draw3D;
function boot(){
  state.repairs=normal(state.repairs);
  try{ const b3=window.build3D; if(typeof b3==='function') window.build3D=function(){ const o=b3.apply(this,arguments); try{ draw3D(); }catch(e){} return o; }; }catch(_){}
  /* 保存のとき、下地処理の要約を一緒に入れる（現場記録帳の概要に出す） */
  try{ const sv=window.nnSaveDwgDo; if(typeof sv==='function') window.nnSaveDwgDo=function(){ const o=sv.apply(this,arguments);
    try{ const S=JSON.parse(localStorage.getItem('nn_zumen_saves_v1')||'[]'), c=window.nnCurSave?nnCurSave():null; const it=Array.isArray(S)&&c?S.find(x=>x&&x.id===c.id):null;
      if(it){ const sm=window.nnRepairSummary(); if(sm) it.shitaji=sm; else delete it.shitaji; localStorage.setItem('nn_zumen_saves_v1',JSON.stringify(S)); } }catch(_){}
    return o; }; }catch(_){}
  if(state.repairOpt!=null) state.repairOpt=opt();
  const css=document.createElement('style');css.textContent=`
  #nnRepairDialog{position:fixed;inset:0;z-index:10020;background:#0007;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;}
  #nnRepairDialog section{width:560px;max-width:100%;max-height:90%;display:flex;flex-direction:column;background:var(--paper,#f3efdd);border:3px solid var(--green-deep);color:var(--ink);box-sizing:border-box;}
  #nnRepairDialog .rp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;background:var(--green-deep);color:white;flex:none;}
  #nnRepairDialog .rp-body{overflow:auto;padding:12px;font-size:14px;min-height:0;}
  #nnRepairDialog p{margin:6px 0 12px;line-height:1.6;} #nnRepairDialog label{display:block;margin:8px 0;font-weight:800;}
  #nnRepairDialog input,#nnRepairDialog textarea{display:block;box-sizing:border-box;width:100%;font:inherit;font-size:16px;padding:8px;border:1px solid var(--green-deep);background:white;color:var(--ink);}
  #nnRepairDialog textarea{min-height:70px;} #nnRepairDialog button,#nnRepairBar button,#nnRepairQt button{font:inherit;padding:8px;border:2px solid var(--green-deep);background:#fff;color:var(--ink);box-shadow:0 2px 0 #124a28;cursor:pointer;min-height:36px;}
  #nnRepairDialog .rp-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;} #nnRepairDialog .rp-note{font-size:12px;color:var(--ink-sub);}
  #nnRepairDialog .rp-record{display:block;width:100%;text-align:left;margin:8px 0;overflow-wrap:anywhere;} #nnRepairDialog .rp-record span{display:block;font-size:12px;margin-top:5px;}
  #nnRepairDialog .rp-photos{display:flex;flex-wrap:wrap;gap:8px;} #nnRepairDialog .rp-photos button{width:110px;font-size:11px;} #nnRepairDialog .rp-photos img{width:100%;height:70px;object-fit:cover;} #nnRepairDialog .rp-photos span{display:block;}
  #nnRepairBar{position:absolute;bottom:66px;left:50%;transform:translateX(-50%);max-width:92%;z-index:30;background:#ffe000;border:2px solid var(--green-deep);padding:8px;color:var(--ink);text-align:center;font-size:13px;}
  #nnRepairBar[hidden]{display:none;} #nnRepairBar div{display:flex;gap:6px;margin-top:6px;justify-content:center;} #nnRepairBar button{white-space:nowrap;} #nnRepairBar button:disabled{opacity:.45;}
  #nnRepairQt{margin-top:10px;} #nnRepairQt td{overflow-wrap:anywhere;}
  /* ★§1626 本人「2行になっているのを全部直して」。数字・見出しの列は折らない（12.0／㎡・78,00／0 と折れていた）。名前の列だけが残りの幅で折れる */
  #nnRepairQt th,#nnRepairQt td:not(:first-child){white-space:nowrap;overflow-wrap:normal;} #nnRepairQt td:first-child{width:100%;}
  #nnRepairQt th,#nnRepairQt td{padding:3px 5px;} #nnRepairQt td small{display:block;font-size:10px;color:var(--ink-sub);white-space:nowrap;}
  #nnRepairDialog select{display:block;box-sizing:border-box;width:100%;font:inherit;font-size:16px;padding:8px;border:1px solid var(--green-deep);background:white;color:var(--ink);}
  #nnRepairDialog .rp-cat{display:flex;gap:8px;align-items:flex-start;margin:6px 0;} #nnRepairDialog .rp-cat>b{flex:none;width:64px;text-align:center;color:#fff;padding:6px 2px;font-size:13px;}
  #nnRepairDialog .rp-cat>div{display:flex;flex-wrap:wrap;gap:6px;flex:1;} #nnRepairDialog .rp-cat button{border-left-width:6px;text-align:left;font-size:13px;padding:5px 8px;min-height:32px;}
  #nnRepairDialog .rp-cat button small{display:block;font-size:10px;color:var(--ink-sub);} #nnRepairDialog .rp-free{font-size:12px;align-self:center;}
  #nnRepairDialog .rp-chain{align-items:center;background:#fff7e6;padding:6px;} #nnRepairDialog .rp-chain span{font-size:12px;font-weight:800;}
  #nnRepairDialog label[hidden]{display:none;}
  #nnRepairDialog .rp-foot{position:sticky;bottom:-12px;margin:12px -12px -12px;padding:8px 12px;background:var(--paper,#f3efdd);border-top:2px solid var(--green-deep);display:flex;gap:8px;z-index:2;}
  #nnRepairDialog .rp-foot [data-save]{flex:1;background:var(--green-deep);color:#fff;font-weight:800;}
  #nnRepairBar .rp-shape button[aria-pressed="true"]{background:var(--green-deep);color:#fff;font-weight:800;}
  #nnRepairDialog .rp-sum{background:#fff;border:2px solid var(--green-deep);padding:8px;margin:10px 0;font-size:13px;} #nnRepairDialog .rp-sum>b{display:block;margin:4px 0;}
  #nnRepairDialog .rp-wp{display:flex;align-items:center;gap:6px;font-size:12px;margin:4px 0 6px;} #nnRepairDialog .rp-wp input{width:110px;display:inline-block;font-size:14px;padding:4px;}
  #nnRepairDialog .rp-mat{display:flex;gap:8px;} #nnRepairDialog .rp-mat label{flex:1;} #nnRepairDialog .rp-calc{font-size:13px;background:#eef6ff;padding:6px;border-left:4px solid #546e7a;}
  #nnRepairDialog .rp-calc:empty{display:none;}
  html.nn-repair-drawing #nnMatQty,html.nn-repair-drawing #nnRoofTbl{visibility:hidden;}
  html[data-nnphone="1"] #nnRepairDialog section{width:90%;} html[data-nnphone="1"] #nnRepairDialog .rp-body{font-size:16px;}
  /* ★§1625 高さを詰める：基本1画面で完結（スクロールさせない）。文字の上下・行と行の間・ボタンの中の余白を小さく。入力欄は「見出しを左・欄を右」の1行に */
  #nnRepairDialog{padding:8px;} #nnRepairDialog section{max-height:96%;}
  #nnRepairDialog .rp-head{padding:3px 8px;} #nnRepairDialog .rp-head button{padding:2px 10px;min-height:28px;}
  #nnRepairDialog .rp-body{padding:6px 10px;font-size:13px;line-height:1.3;}
  #nnRepairDialog p{margin:2px 0 4px;line-height:1.3;} #nnRepairDialog .rp-note{font-size:11px;margin:2px 0;}
  #nnRepairDialog button{padding:3px 8px;min-height:30px;line-height:1.2;}
  #nnRepairDialog .rp-actions{gap:5px;margin:4px 0;}
  #nnRepairDialog .rp-cat{gap:5px;margin:3px 0;align-items:stretch;} #nnRepairDialog .rp-cat>b{width:58px;padding:0 2px;font-size:12px;display:flex;align-items:center;justify-content:center;line-height:1.15;}
  #nnRepairDialog .rp-cat>div{gap:3px 4px;} #nnRepairDialog .rp-cat button{padding:2px 6px;min-height:28px;font-size:13px;border-left-width:5px;}
  #nnRepairDialog .rp-cat button small{display:inline;margin-left:5px;font-size:10px;}
  #nnRepairDialog .rp-help{font-size:11px;color:var(--ink-sub);margin:2px 0;} #nnRepairDialog .rp-help summary{cursor:pointer;}
  #nnRepairDialog .rp-record{margin:3px 0;padding:3px 8px;} #nnRepairDialog .rp-record span{font-size:11px;margin-top:1px;}
  #nnRepairDialog .rp-sum{padding:4px 8px;margin:4px 0;font-size:12px;} #nnRepairDialog .rp-sum>b{margin:1px 0;} #nnRepairDialog .rp-wp{margin:1px 0 2px;}
  #nnRepairDialog label{display:grid;grid-template-columns:7.2em 1fr;align-items:center;gap:6px;margin:3px 0;font-size:13px;}
  #nnRepairDialog input,#nnRepairDialog select,#nnRepairDialog textarea{padding:3px 6px;}
  #nnRepairDialog textarea{min-height:0;height:44px;line-height:1.25;}
  #nnRepairDialog .rp-mat{gap:6px;} #nnRepairDialog .rp-mat label{display:block;font-size:11px;margin:2px 0;}
  #nnRepairDialog .rp-wp{display:flex;}
  #nnRepairDialog .rp-calc{font-size:12px;padding:3px 6px;margin:3px 0;}
  #nnRepairDialog .rp-chain{padding:3px 6px;}
  #nnRepairDialog .rp-photos{gap:5px;} #nnRepairDialog .rp-photos button{width:92px;} #nnRepairDialog .rp-photos img{height:54px;}
  #nnRepairDialog .rp-foot{bottom:-6px;margin:6px -10px -6px;padding:5px 10px;} #nnRepairDialog .rp-foot button{min-height:34px;}
  #nnRepairBar{padding:5px 8px;} #nnRepairBar div{margin-top:4px;} #nnRepairBar button{padding:3px 8px;min-height:30px;}
  #nnRepairDialog .rp-sum{position:relative;} #nnRepairDialog .rp-hc{position:absolute;top:2px;right:4px;margin:0;} #nnRepairDialog .rp-hc button{min-height:26px;padding:1px 8px;} #nnRepairDialog .rp-sum>b:first-child{min-height:28px;line-height:28px;margin:0;}
  #nnRepairDialog .rp-record b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;} #nnRepairDialog .rp-lead{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  html[data-nnphone="1"] #nnRepairDialog section{width:96%;} html[data-nnphone="1"] #nnRepairDialog .rp-body{font-size:14px;}
  html[data-nnphone="1"] #nnRepairDialog .rp-cat>div{display:grid;grid-template-columns:1fr 1fr;} html[data-nnphone="1"] #nnRepairDialog .rp-cat button{font-size:13px;min-height:32px;padding:2px 4px;white-space:nowrap;overflow:hidden;}
  html[data-nnphone="1"] #nnRepairDialog .rp-cat button small{margin-left:3px;font-size:9px;} html[data-nnphone="1"] #nnRepairDialog .rp-cat button{font-size:12px !important;padding:3px 3px !important;min-height:28px !important;}
  #nnRepairDialog .rp-sum b{white-space:nowrap;} #nnRepairDialog .nw{white-space:nowrap;} html[data-nnphone="1"] #nnRepairDialog .rp-cat>b{font-size:11px;}
  /* ★§1626 本人「埋め戻しがなぜか2行」。見出し（撤去・埋め戻し・下地調整・ボード張り…）は折らずに1行。見出しの列は いちばん長い見出しの幅にそろえる */
  #nnRepairDialog .rp-cats{display:grid;grid-template-columns:max-content 1fr;gap:2px 5px;} #nnRepairDialog .rp-cat{display:contents;}
  #nnRepairDialog .rp-cat>b{width:auto;white-space:nowrap;padding:0 6px;}
  html[data-nnphone="1"] #nnRepairDialog button{min-height:34px;}
  `;document.head.appendChild(css);
  const d=window.draw;window.draw=function(){const out=d.apply(this,arguments);paint();return out;};
  const calc=window.recalc;window.recalc=function(){const out=calc.apply(this,arguments);table();photoUI();return out;};
  const est=window.nnEstimateData;window.nnEstimateData=function(){const out=est.apply(this,arguments);out.rows=out.rows.concat(rows());return out;};
  const toolFn=window.setTool;window.setTool=function(){if(mode)stop();return toolFn.apply(this,arguments);};
  const tabFn=window.setTab;window.setTab=function(){if(mode)stop();return tabFn.apply(this,arguments);};
  if(window.nnCond)nnCond.add({id:'repair',label:'劣化・下地処理',when:()=>tab==='zu',panel:el=>{
    el.innerHTML='<h5>劣化・下地処理</h5><p>線・面・点で拾い、写真と見積りにつなげます。</p><button type="button" class="spm">補修記録を開く（'+records().length+'件）</button>';el.querySelector('button').onclick=list;
  }});
  const canvas=document.getElementById('cv');
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,e=>{
    if(!mode||tab!=='zu'||e.target!==canvas&&!pointers.has(e.pointerId))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(type==='pointerdown'){
      pointers.add(e.pointerId);if(pointers.size>1){multi=true;down=null;return;}
      down={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch(_){}
    }
    if(type==='pointercancel'){pointers.delete(e.pointerId);down=null;if(!pointers.size)multi=false;return;}
    if(type==='pointermove'&&mode.rect&&pts.length===1&&!pointers.size){ const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*(canvas.width/devicePixelRatio)/r.width,y=(e.clientY-r.top)*(canvas.height/devicePixelRatio)/r.height;
      hov={x:(x-ox)/cellPx,y:(y-oy)/cellPx}; draw(); return; }
    if(type!=='pointerup')return;
    pointers.delete(e.pointerId);const p=down;down=null;const skip=multi;if(!pointers.size)multi=false;
    if(skip||!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>12)return;
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*(canvas.width/devicePixelRatio)/r.width,y=(e.clientY-r.top)*(canvas.height/devicePixelRatio)/r.height;
    const g={x:(x-ox)/cellPx,y:(y-oy)/cellPx};if(!validPt(g))return;
    if(pts.length&&Math.hypot(g.x-pts[pts.length-1].x,g.y-pts[pts.length-1].y)<1e-6)return;
    if(mode.rect){ if(pts.length===1){ const a=pts[0];
        if(Math.abs(g.x-a.x)<0.05||Math.abs(g.y-a.y)<0.05){ toast('四角の2点目は、1点目から斜めの位置（向かい合う角）をタップしてください。'); return; }
        const q=rect4(a,g); if(!q.every(validPt)){ toast('四角の角が図面の外に出ます。'); return; }
        pts=q; hov=null; finish(); return; }
      pts=[g]; hov=null; bar(); draw(); return; }
    pts.push(g);bar();draw();if(mode.kind==='point')finish();
  },{capture:true,passive:false});
  document.addEventListener('keydown',e=>{if(mode&&e.key==='Escape'){e.preventDefault();stop();}});
  if(window.nnCond)nnCond.render();recalc();draw();
}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',boot);else boot();
})();
