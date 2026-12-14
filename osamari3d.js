/* ★2026-12-14d §2010 納まりを3Dで決める（試作）。
   本人「仕様登録の段階で、ドレン周り・立上り・出入隅のラップ幅や増し張りの有無を先に決めておけたら強い。
   A-1 の3D見本のように、いろんな角度から見ながら 100mm／120mm／突きつけ、増し張りあり／なし を直感的に決めたい」
   → 札で選ぶと3Dの形がその場で変わり、指で回して確かめる。決めた値は仕様（sp.osm）に入る。
   ・模型は納まりナビが独自に作った説明用（メーカーの絵・決まりは入れていない）。入れる値はお客さんが決める。
   ・厚みは見やすいように実物より厚く描いている。シート系の見本（塗膜は形だけ参考）。
   ・試作の範囲：平場の継ぎ目／立上りの張り掛け／入隅・出隅の増し張り／ドレンの増し張り。数量への反映はまだ（§2010）。
   使い方：NN_OSM.open(いまの値, 決定したときに呼ぶ関数)／NN_OSM.summary(値)／NN_OSM.DEF（はじめの値） */
(function(){
'use strict';
const DEF={lap:100,lapE:100,kake:150,lapST:100,lapLT:100,iri:200,de:200,drain:500};
/* ★§2013 部位（札）ごとに、決める項目（f）を1つ以上持つ。0＝なし（ラップは突きつけ）。
   サイドラップ＝長手の辺どうしの重ね（となりの列との重ね）／エンドラップ＝短手の辺の重ね（巻の切れ目）。平場と立上りで別々に持つ。 */
const mmS=v=>v?v+'mm':'突きつけ';
const PARTS=[
 {k:'hira', ic:'lap', tab:'平場', H:'平場のラップ', D:'平場のシートの重ね幅を、サイドとエンドで選んでください。',
  f:[{k:'lap', lb:'サイドラップ', sub:'長手の辺どうしの重ね', opt:[[0,'突きつけ'],[50,'50'],[100,'100'],[120,'120'],[150,'150']], say:v=>'サイド'+mmS(v)},
     {k:'lapE',lb:'エンドラップ', sub:'短手の辺（巻の切れ目）の重ね', opt:[[0,'突きつけ'],[100,'100'],[120,'120'],[150,'150'],[200,'200']], say:v=>'エンド'+mmS(v)}]},
 {k:'tachi',ic:'kake',tab:'立上り', H:'立上りの張り掛けとラップ', D:'立上りのシートの、平場への張り掛けと、重ね幅を選んでください。',
  f:[{k:'kake', lb:'張り掛け', sub:'平場へ張り掛ける長さ', opt:[[100,'100'],[150,'150'],[200,'200']], say:v=>'張り掛け'+v+'mm'},
     {k:'lapST',lb:'サイドラップ', sub:'となりのシートとの重ね', opt:[[50,'50'],[100,'100'],[120,'120'],[150,'150']], say:v=>'サイド'+mmS(v)},
     {k:'lapLT',lb:'エンドラップ', sub:'上へ継ぎ足すときの重ね', opt:[[100,'100'],[120,'120'],[150,'150'],[200,'200']], say:v=>'エンド'+mmS(v)}]},
 {k:'iri',  ic:'iri',  tab:'入隅', H:'入隅の増し張り', D:'入隅（床と立上りの角）に増し張りを入れるか、入れるなら幅を選んでください。',
  f:[{k:'iri', lb:'増し張り', sub:'角を中心にした幅', opt:[[0,'入れない'],[100,'幅100'],[200,'幅200'],[300,'幅300']], say:v=>v?'増し張り'+v+'mm':'増し張りなし'}]},
 {k:'de',   ic:'de',   tab:'出隅', H:'出隅の増し張り', D:'出隅（立上りの上の角）に増し張りを入れるか、入れるなら幅を選んでください。',
  f:[{k:'de', lb:'増し張り', sub:'角を中心にした幅', opt:[[0,'入れない'],[100,'幅100'],[200,'幅200'],[300,'幅300']], say:v=>v?'増し張り'+v+'mm':'増し張りなし'}]},
 {k:'drain',ic:'drain',tab:'ドレン', H:'ドレンまわりの増し張り', D:'ドレンのまわりに増し張りを入れるか、入れるなら大きさを選んでください。',
  f:[{k:'drain', lb:'増し張り', sub:'四角の1辺', opt:[[0,'入れない'],[300,'300角'],[400,'400角'],[500,'500角']], say:v=>v?'増し張り'+v+'角':'増し張りなし'}]}];
const FIELDS=[].concat(...PARTS.map(p=>p.f));
/* ★§2011 選択肢に無い値（作り方に手で入れた 130 など）もそのまま持つ */
function norm(o){ const r=Object.assign({},DEF); if(o&&typeof o==='object') for(const f of FIELDS){ const v=Number(o[f.k]); if(o[f.k]!=null&&isFinite(v)&&v>=0) r[f.k]=Math.round(v); } return r; }
/* 一覧用：[札の名前, 文, 絵記号の名前] */
function summary(o,na){ if(!o||typeof o!=='object') return []; const v=norm(o); na=na||{};
  return PARTS.map(p=>{ const L=p.f.filter(f=>!na[f.k]).map(f=>f.say(v[f.k])); return [p.tab, L.length?L.join('・'):'—（対象の工程なし）', p.ic]; }); }

/* ★§2012 部位ごとの絵記号（本人「文字だけでなく絵の記号を。視認性は入力するしないに直結する」）。納まりナビが独自にかいた断面の記号。
   灰＝下地（床・立上り）／濃い線＝防水のシート／オレンジ＝その部位で決めるところ。ドレンだけ真上から見た絵。 */
const IC_C='#aeb4b0', IC_S='#2c3431', IC_O='#ff7a00';
const ICON={
 lap:`<path d="M2 20h28v6H2z" fill="${IC_C}"/><path d="M2 18.5h17" stroke="${IC_S}" stroke-width="3"/><path d="M12 15h18" stroke="${IC_S}" stroke-width="3"/><path d="M12 15h7" stroke="${IC_O}" stroke-width="3.4"/><path d="M12 9v3M19 9v3M12 10.5h7" stroke="${IC_O}" stroke-width="1.6" fill="none"/>`,
 kake:`<path d="M2 22h28v5H2zM2 4h7v18H2z" fill="${IC_C}"/><path d="M2 20.5h28" stroke="${IC_S}" stroke-width="3"/><path d="M10.5 3v15.5" stroke="${IC_S}" stroke-width="3"/><path d="M9 17.5h13" stroke="${IC_O}" stroke-width="3.4"/><path d="M12 12v3M22 12v3M12 13.5h10" stroke="${IC_O}" stroke-width="1.6" fill="none"/>`,
 iri:`<path d="M2 22h28v5H2zM2 4h7v18H2z" fill="${IC_C}"/><path d="M11 9v11.5h11" stroke="${IC_O}" stroke-width="4" fill="none" stroke-linejoin="miter"/><circle cx="20" cy="9" r="1.6" fill="${IC_O}"/>`,
 de:`<path d="M2 27h28v-4H16V9H2z" fill="${IC_C}"/><path d="M6 7.5h11.5V18" stroke="${IC_O}" stroke-width="4" fill="none" stroke-linejoin="miter"/><path d="M17.5 18v3.5H30" stroke="${IC_S}" stroke-width="3" fill="none"/>`,
 drain:`<rect x="2" y="3" width="28" height="26" fill="${IC_C}"/><rect x="7" y="7" width="18" height="18" fill="${IC_O}"/><circle cx="16" cy="16" r="5.2" fill="#fff" stroke="${IC_S}" stroke-width="2"/><circle cx="16" cy="16" r="2" fill="${IC_S}"/>`};
function icon(k,px){ return ICON[k]?`<svg class="osmIc" viewBox="0 0 32 32" width="${px||24}" height="${px||24}" aria-hidden="true" style="flex:none;display:block">${ICON[k]}</svg>`:''; }

const CSS=`
#nnOsm{display:none;}
#nnOsm.open{display:block; position:fixed; inset:0; z-index:9100; background:rgba(0,0,0,.5);
  font-family:"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Yu Gothic UI",Meiryo,system-ui,sans-serif; -webkit-text-size-adjust:100%;}
#nnOsm *{box-sizing:border-box;}
#nnOsm .oM{position:absolute; left:12px; right:12px; top:calc(22px + env(safe-area-inset-top,0px)); bottom:calc(26px + env(safe-area-inset-bottom,0px));
  max-width:760px; margin:0 auto; display:flex; flex-direction:column; color:#fff; overflow:hidden;
  background:linear-gradient(rgb(23,83,48) 0%,rgb(24,79,47) 30%,rgb(29,65,44) 55%,rgb(33,52,41) 78%,rgb(37,41,39) 100%); border:3px solid #000; border-radius:12px;}
#nnOsm h3{flex:none; display:flex; align-items:center; height:40px; margin:0; padding:0 46px 0 12px; background:rgb(84,186,114); box-shadow:0 3px 0 rgb(9,118,55);
  font-size:21px; font-weight:900; letter-spacing:1px; color:#fff; position:relative; z-index:1;
  text-shadow:1.5px 0 0 #606261,-1.5px 0 0 #606261,0 1.5px 0 #606261,0 -1.5px 0 #606261,1.1px 1.1px 0 #606261,-1.1px 1.1px 0 #606261,1.1px -1.1px 0 #606261,-1.1px -1.1px 0 #606261,0 3px 0 #3e403f;}
#nnOsm h3 small{font-size:11px; margin-left:8px; text-shadow:none; color:#0d4a24; letter-spacing:0;}
#nnOsm .x{position:absolute; right:9px; top:5px; width:30px; height:30px; border:0; border-radius:7px; background:rgba(0,0,0,.45); color:#fff; font:900 15px Arial,sans-serif; cursor:pointer; z-index:2;}
#nnOsm .oV{position:relative; flex:1 1 auto; min-height:150px; background:#cfdde8; border-bottom:2px solid rgb(255,208,0); overflow:hidden;}
#nnOsm .oV canvas{position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; cursor:grab;}
#nnOsm .oV .msg{position:absolute; inset:0; display:flex; align-items:center; justify-content:center; padding:16px; text-align:center; color:#234; font-size:13px; font-weight:800;}
#nnOsm .oV .hint{position:absolute; left:6px; bottom:5px; padding:1px 7px; background:rgba(0,0,0,.55); color:#fff; font-size:10px; font-weight:800; pointer-events:none;}
#nnOsm .oV .vb{position:absolute; right:6px; top:6px; display:flex; flex-direction:column; gap:5px;}
#nnOsm .oV .vb button{height:26px; padding:0 9px; border:1px solid rgb(7,26,14); border-radius:6px; background:linear-gradient(#fff,#d9d9d9); box-shadow:0 2px 0 rgb(7,26,14);
  color:#111; font:900 11.5px "Zen Kaku Gothic New",sans-serif; cursor:pointer; white-space:nowrap;}
#nnOsm .oV .vb button.on{background:linear-gradient(rgb(255,242,122),rgb(255,194,31));}
#nnOsm .oV .al{position:absolute; right:6px; bottom:5px; display:flex; align-items:center; gap:5px; padding:2px 7px; background:rgba(0,0,0,.6); color:#fff; font-size:10.5px; font-weight:800; border-radius:3px;}
#nnOsm .oV .al input{width:96px; height:22px; margin:0; accent-color:#ffd94d; touch-action:pan-x;}
#nnOsm .oC{flex:none; padding:6px 8px 4px;}
#nnOsm .tabs{display:flex; gap:4px; margin-bottom:5px;}
#nnOsm .tabs button{flex:1 1 0; min-width:0; height:62px; padding:3px 2px 1px; border:1px solid rgb(7,26,14); border-radius:6px 6px 0 0; background:linear-gradient(#e9efe9,#b9c6bb); cursor:pointer;
  color:rgb(15,74,42); font:900 12.5px "Zen Kaku Gothic New",sans-serif; line-height:1.15; display:flex; flex-direction:column; align-items:center; justify-content:center;}
#nnOsm .tabs button small{font-size:9px; font-weight:800; color:#3d5546; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;}
#nnOsm .tabs button.on{background:linear-gradient(rgb(255,242,122),rgb(255,194,31)); color:rgb(58,38,0); box-shadow:inset 0 -3px 0 rgb(224,120,0);}
#nnOsm .tabs button.on small{color:rgb(90,42,0);}
#nnOsm .win{background:rgb(14,58,34); border:2px solid rgb(255,208,0); box-shadow:0 0 0 1.5px rgb(7,26,14),0 3px 0 1.5px rgb(7,26,14);}
#nnOsm .hd{display:flex; align-items:center; gap:8px; height:25px; padding-right:8px;
  background:repeating-linear-gradient(-55deg,rgba(255,255,255,.07) 0 12px,transparent 12px 24px),linear-gradient(rgb(53,172,99),rgb(35,136,76));}
#nnOsm .tag{display:block; height:24px; padding:4px 18px 4px 9px; font-size:12px; font-weight:900; line-height:16px; color:rgb(90,42,0); white-space:nowrap;
  background:linear-gradient(rgb(255,242,122) 0%,rgb(255,208,0) 50%,rgb(255,174,0) 100%); clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%);}
#nnOsm .H{font-size:15px; font-weight:900; white-space:nowrap;
  text-shadow:1.5px 0 0 #071a0e,-1.5px 0 0 #071a0e,0 1.5px 0 #071a0e,0 -1.5px 0 #071a0e,1px 1px 0 #071a0e,-1px 1px 0 #071a0e,1px -1px 0 #071a0e,-1px -1px 0 #071a0e,0 3px 0 #071a0e;}
#nnOsm .D{background:#000; padding:2px 8px; font-size:10.5px; font-weight:800; line-height:14px;}
#nnOsm .bd{padding:8px 8px 6px; background:linear-gradient(rgb(19,74,44),rgb(14,58,34));}
#nnOsm .frow{display:grid; grid-template-columns:104px 1fr; gap:6px; align-items:center; padding:3px 0 5px; border-bottom:1px dashed rgba(255,255,255,.22);}
#nnOsm .frow:last-of-type{border-bottom:0;}
#nnOsm .frow.cur .fl{background:linear-gradient(rgb(255,242,122),rgb(255,194,31)); color:rgb(58,38,0);}
#nnOsm .fl{display:block; width:100%; text-align:left; border:1px solid rgb(7,26,14); border-radius:4px; background:rgb(217,236,217); color:rgb(15,74,42); padding:2px 5px; cursor:pointer; font:900 12px "Zen Kaku Gothic New",sans-serif; line-height:1.2;}
#nnOsm .fl small{display:block; font-size:8.5px; font-weight:800; opacity:.85; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
#nnOsm .ops{display:flex; flex-wrap:wrap; gap:6px 7px; padding-left:4px;}
#nnOsm .ops button{height:30px; min-width:40px; padding:2px 9px; border:1px solid rgb(7,26,14); border-radius:6px; transform:skewX(-14deg);
  background:linear-gradient(#fff,rgb(197,230,184)); box-shadow:0 3px 0 rgb(7,26,14); color:rgb(15,74,42); font:900 13px "Zen Kaku Gothic New",sans-serif; cursor:pointer; white-space:nowrap;}
#nnOsm .ops button.on{background:linear-gradient(rgb(255,242,122),rgb(255,194,31)); color:rgb(58,38,0); box-shadow:0 3px 0 rgb(7,26,14),0 0 0 2px #fff;}
#nnOsm .note{margin-top:7px; font-size:10px; font-weight:700; color:rgb(217,245,223); line-height:1.4;}
#nnOsm .ft{flex:none; display:flex; align-items:center; gap:8px; height:44px; padding:0 10px; background:linear-gradient(rgb(26,26,26),#000); border-top:1px solid #fff;}
#nnOsm .ft button{height:28px; border:1px solid rgb(7,26,14); border-radius:9px; cursor:pointer; font:900 14px "Zen Kaku Gothic New",sans-serif; margin-top:3px;}
#nnOsm .ft .pv{padding:0 12px; background:linear-gradient(#fff,rgb(201,201,201)); color:#111; box-shadow:0 0 0 1px #fff,0 3px 0 1px #555;}
#nnOsm .ft .nx{margin-left:auto; padding:0 18px; font-size:16px; color:#fff; background:linear-gradient(rgb(255,143,122) 0%,rgb(238,59,43) 50%,rgb(191,27,18) 100%);
  box-shadow:0 0 0 1px #fff,0 3px 0 1px rgb(107,12,8); text-shadow:0 2px 0 rgb(107,12,8);}
#nnOsm .ft button:active{transform:translateY(2px); box-shadow:0 0 0 1px #fff;}
`;
/* ★§2019 本人「ズームできて、透明化できて、透明の具合も変えられるように」→ ＋拡大／－縮小 のボタンと、透け具合のつまみ（alpha＝見え具合 0.05〜1。小さいほど透ける） */
let alpha=.25;
let root=null, V=null, tab='hira', cur='lap', onSave=null, three=null, loading=null, see=false, NA={};
function loadThree(){
 if(window.THREE) return Promise.resolve();
 if(loading) return loading;
 loading=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='./vendor/three.min.js'; s.onload=res;
   s.onerror=()=>{ s.remove(); loading=null; rej(new Error('3Dの部品を読み込めませんでした。通信を確かめて開き直してください。')); }; document.head.appendChild(s); });
 return loading;
}
function ensureRoot(){
 if(root) return root;
 const st=document.createElement('style'); st.id='nn-osm-css'; st.textContent=CSS; document.head.appendChild(st);
 root=document.createElement('div'); root.id='nnOsm'; root.setAttribute('role','dialog'); root.setAttribute('aria-label','納まりを3Dで決める'); document.body.appendChild(root);
 root.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
   if(t.dataset.x||t.dataset.cancel){ close(); return; }
   if(t.dataset.dm){ dmode=t.dataset.dm; if(three){ three.focus(dmode,true); } drawDemoUi(); return; }
   if(t.dataset.tab){ tab=t.dataset.tab; const P=PARTS.find(p=>p.k===tab); cur=(P.f.find(f=>!NA[f.k])||P.f[0]).k; drawUi(); three&&three.focus(cur,true); return; }
   if(t.dataset.v!=null){ const was=cur; cur=t.dataset.f; V[cur]=Number(t.dataset.v); drawUi(); if(three){ if(was!==cur) three.focus(cur,true); else three.rebuild(); } return; }
   if(t.dataset.look){ cur=t.dataset.look; drawUi(); three&&three.focus(cur,true); return; }
   if(t.dataset.see){ see=!see; t.classList.toggle('on',see); three&&three.rebuild(); return; }
   if(t.dataset.zm){ three&&three.zoom(t.dataset.zm==='in'?1/1.3:1.3); return; }
   if(t.dataset.all){ if(three&&three.model&&dinfo&&!onSave&&root.querySelector('[data-dm]')){ three.focus(dmode==='all'?'all':'all',true); return; } three&&three.focus('all',true); return; }
   if(t.dataset.ok){ const f=onSave, v=Object.assign({},V); for(const k in NA) v[k]=null; close(); if(typeof f==='function') f(v); return; }
 });
 document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&root.classList.contains('open')) close(); });
 addEventListener('resize',()=>{ if(root.classList.contains('open')){ fitZoom(); three&&three.resize(); } });
 /* ★§2020 窓は固定：窓の上で指を動かしても、うしろのページが動かない（透け具合のつまみだけ通す。3Dは自分で指を受けている） */
 root.addEventListener('touchmove',e=>{ if(e.target.closest&&e.target.closest('input[type=range]')) return; if(e.cancelable) e.preventDefault(); },{passive:false});
 /* 透け具合のつまみ：動かしている間もその場で変わる。納まりの窓では、透かしていなければ「防水層を透かす」も入れる（動かしたのに何も変わらない、を防ぐ） */
 root.addEventListener('input',e=>{ const t=e.target; if(!t.dataset||!t.dataset.al) return; alpha=Math.max(.05,Math.min(1,1-(+t.value)/100));
   const sb=root.querySelector('[data-see]'); if(sb&&!see&&alpha<1){ see=true; sb.classList.add('on'); } three&&three.rebuild(); });
 return root;
}
/* 幅980を縮めて見せるページ（仕様・材料など）では、窓だけ元の大きさに戻す */
function fitZoom(){ const de=document.documentElement, ph=de.getAttribute('data-nnphone')==='1';
 const portrait=matchMedia('(orientation: portrait)').matches, dev=portrait?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);
 const k=ph&&dev>0?de.clientWidth/dev:1; root.style.zoom=k>1.05?k.toFixed(4):''; }
function drawUi(){
 const P=PARTS.find(p=>p.k===tab), unit=f=>(f.k==='drain'?'角':'mm');
 const short=p=>{ const L=p.f.filter(f=>!NA[f.k]).map(f=>V[f.k]||'×'); return L.length?L.join('/'):'—'; };
 const row=f=>NA[f.k]?`<div class="frow"><span class="fl" style="opacity:.6">${f.lb}<small>${f.sub}</small></span><div class="note" style="margin:0">対象の工程がありません</div></div>`
   :`<div class="frow${f.k===cur?' cur':''}"><button type="button" class="fl" data-look="${f.k}" title="3Dでこの場所を見る">${f.lb}<small>${f.sub}</small></button>
     <div class="ops">${(f.opt.some(x=>x[0]===V[f.k])?f.opt:f.opt.concat([[V[f.k],V[f.k]+unit(f)+'（いま）']])).map(([v,lb])=>`<button type="button" data-f="${f.k}" data-v="${v}" class="${V[f.k]===v?'on':''}">${lb}</button>`).join('')}</div></div>`;
 const naAll=P.f.every(f=>NA[f.k]);
 root.querySelector('.oC').innerHTML=`<div class="tabs">${PARTS.map(p=>`<button type="button" data-tab="${p.k}" class="${p.k===tab?'on':''}">${icon(p.ic,26)}${p.tab}<small>${short(p)}</small></button>`).join('')}</div>
  <div class="win"><div class="hd"><span class="tag">${P.tab}</span><div class="H">${P.H}</div><span style="margin-left:auto;background:#fff;border:1px solid #071a0e;padding:0 1px">${icon(P.ic,22)}</span></div><div class="D">${P.D}</div>
  <div class="bd">${naAll?`<div class="note" style="font-size:12px;margin:0 0 4px">${NA[P.f[0].k]}</div>`:P.f.map(row).join('')}
  <div class="note">※値は自社の施工のやり方やメーカーの施工要領書を見て自社で決めてください（単位mm）。模型は説明用で、厚みは実物より厚く描いています。</div></div></div>`;
}
function open(value,cb,opt){
 ensureRoot(); V=norm(value); onSave=cb; NA=(opt&&opt.na)||{}; cur=(FIELDS.find(f=>!NA[f.k])||FIELDS[0]).k; tab=PARTS.find(p=>p.f.some(f=>f.k===cur)).k; see=false;
 root.innerHTML=`<div class="oM" data-nodrag="1"><h3>納まりを決める<small>3Dで見ながら選ぶ</small></h3><button type="button" class="x" data-x="1" title="閉じる">✕</button>
  <div class="oV"><div class="msg">3Dを読み込み中…</div><div class="vb"><button type="button" data-all="1">全体を見る</button><button type="button" data-zm="in" title="拡大">＋ 拡大</button><button type="button" data-zm="out" title="縮小">－ 縮小</button><button type="button" data-see="1">防水層を透かす</button></div><label class="al" title="右へ動かすほど透けます">透け具合<input type="range" min="0" max="95" step="5" value="${Math.round((1-alpha)*100)}" data-al="1"></label><div class="hint">指1本：回す／指2本：拡大・移動</div></div>
  <div class="oC"></div>
  <div class="ft"><button type="button" class="pv" data-cancel="1">やめる</button><button type="button" class="nx" data-ok="1">この納まりで決定 ▶︎</button></div></div>`;
 fitZoom(); drawUi(); root.classList.add('open');
 loadThree().then(()=>{ if(!root.classList.contains('open')) return; three=build(root.querySelector('.oV')); })
  .catch(e=>{ const m=root.querySelector('.oV .msg'); if(m) m.textContent=e.message; });
}
function close(){ if(!root) return; three&&three.dispose(); three=null; root.classList.remove('open'); root.innerHTML=''; onSave=null; }

/* ================= 3D ================= */
function build(view){
 const T=window.THREE, phone=document.documentElement.getAttribute('data-nnphone')==='1';
 const msg=view.querySelector('.msg'); if(msg) msg.remove();
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false}); if('outputColorSpace' in renderer) renderer.outputColorSpace=T.SRGBColorSpace;
 const canvas=renderer.domElement; view.prepend(canvas);
 const scene=new T.Scene(); scene.background=new T.Color(0xcfdde8);
 scene.add(new T.HemisphereLight(0xffffff,0x8a7a66,1.15));
 const sun=new T.DirectionalLight(0xffffff,1.9); sun.position.set(1.5,4,3); scene.add(sun);
 const camera=new T.PerspectiveCamera(42,1,.02,40), target=new T.Vector3();
 let theta=1.15, phi=.95, dist=3.6, frame=0, dead=false, anim=null;
 const model=new T.Group(); scene.add(model);
 const mats={}, texs=[];
 const M=(k,color,o)=>mats[k]||(mats[k]=new T.MeshStandardMaterial(Object.assign({color,roughness:.9,metalness:0},o||{})));
 const conc=M('conc',0xb9bab6), steel=M('steel',0x7b8380,{roughness:.45,metalness:.5}), hole=M('hole',0x1c1f1e);
 /* 寸法（m）：床は x -1.2〜1.2・z -0.8〜1.0、立上りは奥（z -1.0〜-0.8・高さ0.4）。厚み t は実物より厚く描く */
 const X0=-1.2,X1=1.2,ZW=-.8,ZF=1.0,HT=.4,WT=.2,t=.007, DX=.55,DZ=-.15, ZS=.32, XE=.1, XU=.2, XJ=.72, YJ=.11;
 const CUT1=-.72, CUT2=-.26;   /* 切り欠き：左から 増し張りだけ → 平場のシート → 立上りのシート と段々に見せる */
 function box(x0,x1,y0,y1,z0,z1,mat,ro){ const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),mat); m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); if(ro) m.renderOrder=ro; model.add(m); return m; }
 /* 床に置く板（ドレンの穴あき）。形は (x, -z) でかいて、厚みを上へ */
 function slab(x0,x1,z0,z1,y0,th,mat,holeR){ const s=new T.Shape(); s.moveTo(x0,-z0); s.lineTo(x1,-z0); s.lineTo(x1,-z1); s.lineTo(x0,-z1); s.closePath();
   if(holeR&&DX>x0&&DX<x1&&DZ>z0&&DZ<z1){ const h=new T.Path(); h.absarc(DX,-DZ,holeR,0,Math.PI*2,true); s.holes.push(h); }
   const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:24}); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,mat); m.position.y=y0; model.add(m); return m; }
 function label(text,x,y,z,big){ const c=document.createElement('canvas'), g=c.getContext('2d'); const fs=44; g.font='900 '+fs+'px "Zen Kaku Gothic New",sans-serif';
   const w=Math.ceil(g.measureText(text).width)+36; c.width=w; c.height=64; g.font='900 '+fs+'px "Zen Kaku Gothic New",sans-serif';
   g.fillStyle='#ffe600'; g.strokeStyle='#071a0e'; g.lineWidth=5; g.fillRect(2,2,w-4,60); g.strokeRect(2,2,w-4,60);
   g.fillStyle='#3a2600'; g.textBaseline='middle'; g.textAlign='center'; g.fillText(text,w/2,34);
   const tx=new T.CanvasTexture(c); if('colorSpace' in tx) tx.colorSpace=T.SRGBColorSpace; texs.push(tx);
   const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true})); const h=(big?.085:.07); sp.scale.set(h*w/64,h,1); sp.position.set(x,y,z); sp.renderOrder=50; model.add(sp); return sp; }
 function clear(){ model.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.isSprite){ o.material.map&&o.material.map.dispose(); o.material.dispose(); } }); model.clear(); texs.length=0; }
 function rebuild(){
  clear();
  const v=V, lap=v.lap/1000, lapE=v.lapE/1000, kake=v.kake/1000, lapST=v.lapST/1000, lapLT=Math.min(v.lapLT/1000,HT-YJ-.02), iri=v.iri/2000, de=v.de/2000, dr=v.drain/2000;
  /* 透かす：増し張り（入隅・出隅・ドレン）を見ているときは上のシートを自動で薄く。ボタンでも切り替え */
  const thin=see||cur==='iri'||cur==='de'||cur==='drain', op=thin?alpha:1;
  const sheetA=M('sheetA',0x4a5250), sheetB=M('sheetB',0x7d8783), sheetU=M('sheetU',0x2f3634), sheetB2=M('sheetB2',0x9aa39f), sheetU2=M('sheetU2',0x565f5c);
  for(const m of [sheetA,sheetB,sheetU,sheetB2,sheetU2]){ m.transparent=thin; m.opacity=op; m.depthWrite=!thin; m.needsUpdate=true; }
  const mashi=k=>M('mashi_'+(cur===k?'on':'off'),cur===k?0xff8a1f:0xc98a4a,cur===k?{emissive:0x7a2c00,emissiveIntensity:.35}:null);
  const zone=M('zone',0xffe600,{transparent:true,opacity:.6,emissive:0xffc400,emissiveIntensity:.5,depthWrite:false});
  /* 下地（床・立上り）とドレン */
  slab(X0,X1,ZW-WT,ZF,-.2,.2,conc,.045);
  box(X0,X1,0,HT,ZW-WT,ZW,conc);
  const fl=new T.Mesh(new T.RingGeometry(.045,.1,32),steel); fl.rotation.x=-Math.PI/2; fl.position.set(DX,.0015,DZ); model.add(fl);
  const hl=new T.Mesh(new T.CircleGeometry(.045,24),hole); hl.rotation.x=-Math.PI/2; hl.position.set(DX,-.06,DZ); model.add(hl);
  /* 増し張り（いちばん下の層） */
  if(dr>0) slab(DX-dr,DX+dr,DZ-dr,DZ+dr,.002,t,mashi('drain'),.045);
  if(iri>0){ box(X0,X1,.002,.002+t,ZW,ZW+iri,mashi('iri')); box(X0,X1,.002,iri,ZW,ZW+t,mashi('iri')); }
  if(de>0){ box(X0,X1,HT-de,HT+t,ZW,ZW+t,mashi('de')); box(X0,X1,HT,HT+t,ZW-Math.min(de,WT),ZW+t,mashi('de')); }
  /* 平場のシート（長手は x 方向）。奥＝A（先に張る列）、手前＝B（となりの列。A にサイドラップで重なる）。
     B は途中（x=XE）で巻が切れて、B2 が B1 にエンドラップで重なる */
  const y1=.002+t+.001, y2=y1+t+.0005, y3=y2+t+.0005, g=.012;
  slab(CUT1,X1,ZW+t,ZS+lap,y1,t,sheetA,.045);
  const Bp=(x0,x1,dy,mat)=>{ if(x1-x0<1e-4) return; if(lap>0){ box(x0,x1,y2+dy,y2+t+dy,ZS,ZS+lap+g,mat); box(x0,x1,y1+dy,y1+t+dy,ZS+lap+g,ZF,mat); } else box(x0,x1,y1+dy,y1+t+dy,ZS+.004,ZF,mat); };
  if(lapE>0){ Bp(CUT1,XE+lapE,0,sheetB); Bp(XE,XE+lapE+g,t+.0005,sheetB2); Bp(XE+lapE+g,X1,0,sheetB2); }
  else { Bp(CUT1,XE-.002,0,sheetB); Bp(XE+.002,X1,0,sheetB2); }
  if(cur==='lap'){ if(lap>0) box(CUT1,X1,y3+t,y3+t+.002,ZS,ZS+lap,zone,5); else box(CUT1,X1,y1+t,y1+t+.002,ZS-.012,ZS+.016,zone,5); }
  if(cur==='lapE'){ if(lapE>0) box(XE,XE+lapE,y3+t,y3+t+.002,ZS,ZF,zone,5); else box(XE-.014,XE+.014,y2+t,y2+t+.002,ZS,ZF,zone,5); }
  /* 立上りのシート（平場へ張り掛け・立上り・天端）。U1 と U2 はとなりどうし（サイドラップ）。右のほう（XJ〜）は、上へ継ぎ足した形（エンドラップ）を見せる */
  const zu=ZW+t+.001, d1=t+.0005, yT=HT+t+.001;
  const Up=(x0,x1,dz,mat,split)=>{ if(x1-x0<1e-4) return; box(x0,x1,y2+dz,y2+t+dz,zu,ZW+kake,mat);
    if(split){ box(x0,x1,y2,YJ+lapLT,zu,zu+t,mat); box(x0,x1,YJ,yT+t+d1,zu+d1,zu+d1+t,sheetU2); box(x0,x1,yT+d1,yT+t+d1,ZW-.1,zu+d1+t,sheetU2); }
    else { box(x0,x1,y2+dz,yT+t+dz,zu+dz,zu+dz+t,mat); box(x0,x1,yT+dz,yT+t+dz,ZW-.1,zu+dz+t,mat); } };
  Up(CUT2,XU+lapST,0,sheetU,false); Up(XU,XU+lapST+g,d1,sheetU2,false); Up(XU+lapST+g,XJ,0,sheetU2,false); Up(XJ,X1,0,sheetU,true);
  if(cur==='kake') box(CUT2,X1,y3+t,y3+t+.002,zu+t,ZW+kake,zone,5);
  if(cur==='lapST') box(XU,XU+lapST,y3,yT+t,zu+d1+t,zu+d1+t+.002,zone,5);
  if(cur==='lapLT') box(XJ,X1,YJ,YJ+lapLT,zu+d1+t,zu+d1+t+.002,zone,5);
  /* 寸法の札（いま選んでいる部位だけ） */
  if(cur==='lap') label(v.lap?'サイドラップ '+v.lap+'mm':'サイド：突きつけ',CUT1+.3,.09,ZS+lap/2,true);
  if(cur==='lapE') label(v.lapE?'エンドラップ '+v.lapE+'mm':'エンド：突きつけ',XE+lapE/2,.17,ZS+.35,true);
  if(cur==='lapST') label('立上りサイドラップ '+v.lapST+'mm',XU+lapST/2,HT+.07,ZW+.05,true);
  if(cur==='lapLT') label('立上りエンドラップ '+v.lapLT+'mm',(XJ+X1)/2-.08,HT+.07,ZW+.05,true);
  if(cur==='kake') label('張り掛け '+v.kake+'mm',CUT2+.32,.2,ZW+kake/2+.05,true);
  if(cur==='iri') label(v.iri?'入隅の増し張り 幅'+v.iri+'mm':'入隅の増し張り なし',-.95,.26,ZW+.12,true);
  if(cur==='de') label(v.de?'出隅の増し張り 幅'+v.de+'mm':'出隅の増し張り なし',-.95,HT+.2,ZW,true);
  if(cur==='drain') label(v.drain?'ドレンの増し張り '+v.drain+'角':'ドレンの増し張り なし',DX,.26,DZ,true);
  render();
 }
 const VIEW={ all:[0,.1,0,3.7,1.15,.95], lap:[CUT1+.12,.0,ZS+.06,.95,2.25,1.12], kake:[CUT2+.14,.06,ZW+.12,1.0,2.2,1.08],   /* 切り口の側から低めに見る（重なりの段差が見える） */
   iri:[-.95,.05,ZW+.08,1.15,1.0,.95], de:[-.95,HT,ZW,1.15,1.0,.85], drain:[DX,0,DZ,1.25,1.3,.6],
   lapE:[XE+.05,0,ZS+.4,1.15,1.05,.95], lapST:[XU+.06,.27,ZW+.05,1.15,1.45,1.2], lapLT:[(XJ+X1)/2,.27,ZW+.05,1.15,1.7,1.2] };
 function focus(k,smooth){ const p=VIEW[k]||VIEW.all; if(k!=='all') rebuild();
   const to={tx:p[0],ty:p[1],tz:p[2],d:p[3],th:p[4],ph:p[5]}, from={tx:target.x,ty:target.y,tz:target.z,d:dist,th:theta,ph:phi};
   cancelAnimationFrame(anim); if(!smooth){ apply(to); return; }
   const t0=performance.now(); (function step(now){ const u=Math.min(1,(now-t0)/320), e=u*(2-u), mix={}; for(const key in to) mix[key]=from[key]+(to[key]-from[key])*e; apply(mix); if(u<1&&!dead) anim=requestAnimationFrame(step); })(t0); }
 function apply(s){ target.set(s.tx,s.ty,s.tz); dist=s.d; theta=s.th; phi=s.ph; render(); }
 function render(){ if(dead||frame) return; frame=requestAnimationFrame(()=>{ frame=0; if(dead) return;
   camera.position.set(target.x+dist*Math.sin(phi)*Math.cos(theta), target.y+dist*Math.cos(phi), target.z+dist*Math.sin(phi)*Math.sin(theta)); camera.lookAt(target); renderer.render(scene,camera); }); }
 function resize(){ const w=view.clientWidth,h=view.clientHeight; if(!w||!h) return; renderer.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.6:2)); renderer.setSize(w,h,false);
   camera.aspect=w/h; camera.fov=w/h<1.2?50:42; camera.updateProjectionMatrix(); render(); }
 /* 指1本＝回す／指2本＝拡大と移動／ホイール＝拡大 */
 const pts=new Map(); let pinch=null;
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{ e.preventDefault(); cancelAnimationFrame(anim); try{canvas.setPointerCapture(e.pointerId);}catch(_){} pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); pinch=null; });
 canvas.addEventListener('pointermove',e=>{ const last=pts.get(e.pointerId); if(!last) return; e.preventDefault(); const now={x:e.clientX,y:e.clientY}; pts.set(e.pointerId,now);
   const k=(canvas.getBoundingClientRect().width/(view.clientWidth||1))||1;   /* 縮めて見せているページでは指の動きが大きく出るので割り戻す */
   if(pts.size>=2){ const [a,b]=[...pts.values()], d=Math.hypot(a.x-b.x,a.y-b.y), mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
     if(pinch&&pinch.d>8&&d>8){ dist=Math.max(.35,Math.min(9,dist*pinch.d/d)); const dx=(mx-pinch.mx)/k, dy=(my-pinch.my)/k, s=dist*.0016;
       /* 2本指で動かした分だけ、見ている点を画面の左右・上下へずらす */
       target.x+=Math.sin(theta)*dx*s; target.z-=Math.cos(theta)*dx*s; target.y+=dy*s; }
     pinch={d,mx,my}; }
   else{ theta+=(now.x-last.x)/k*.008; phi=Math.max(.12,Math.min(1.52,phi-(now.y-last.y)/k*.006)); }
   render(); });
 const up=e=>{ pts.delete(e.pointerId); pinch=null; };
 canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up); canvas.addEventListener('lostpointercapture',up);
 canvas.addEventListener('wheel',e=>{ e.preventDefault(); dist=Math.max(.35,Math.min(9,dist*(e.deltaY>0?1.12:1/1.12))); render(); },{passive:false});
 const ro=new ResizeObserver(resize); ro.observe(view);
 resize(); rebuild(); apply({tx:0,ty:.1,tz:0,d:3.7,th:1.15,ph:.95}); focus(cur,true);
 return { rebuild, resize, focus, zoom(f){ cancelAnimationFrame(anim); dist=Math.max(.35,Math.min(9,dist*f)); render(); },
   dispose(){ dead=true; cancelAnimationFrame(frame); cancelAnimationFrame(anim); ro.disconnect(); clear(); for(const k in mats) mats[k].dispose(); renderer.dispose(); canvas.remove(); },
   get state(){ return {theta,phi,dist,alpha,see,target:target.toArray(),meshes:model.children.length}; }, model };
}

/* ================= ★§2015 複雑な形の数え方を3Dで見せる見本 =================
   本人「言葉では伝わりにくい。複雑な形の3Dモデルで、全体と、部分のラップ幅を、部分的に透明にして、いろんな角度から見せたほうが分かりやすい」
   → 六角形の屋根（斜めの辺2つ）＋段つきの立上り1辺＋ハト小屋＋ドレン2つ の見本。数え方の3種類（§2014）を色で分けて切り替える。
     ①平らな面＝灰（1列ずつ並べる。サイド・エンドのラップを黄色で）②帯の面＝青（辺の長さ×展開した長さ）③点もの＝オレンジ（個数×1個あたり）
   ラップ・張り掛け・増し張りは、その仕様でいま決めてある値（V）で描き、数もその値で数える。寸法は実物どおり（厚みだけ厚く）。 */
const DM=[{k:'all',tab:'全体',H:'どんな形も3種類に分けて数えます',D:'灰＝平らな面／青＝帯の面／オレンジ＝点もの。下の札で1種類ずつ見られます。'},
 {k:'flat',tab:'①平らな面',H:'平場：1列ずつ並べて数える',D:'何角形でも同じ。列の間隔＝シート幅−サイドラップ。巻の切れ目ごとにエンドラップ。'},
 {k:'band',tab:'②帯の面',H:'立上り：辺の長さ×展開した長さ',D:'展開した長さ＝高さ＋天端＋張り掛け。段つき・斜めは、上がりと出を足します。'},
 {k:'point',tab:'③点もの',H:'役物：個数×1個あたり',D:'ドレンのまわりの増し張りなど。数は図面に置いた部品から数えます。'}];
let dmode='all', dinfo=null, DOPT={};
/* opt＝{sw:シートの幅m, sl:巻の長さm, chidori:巻の切れ目を1列おきにずらす（既定 true）}。仕様の値を渡す */
function openDemo(value,opt){
 DOPT=opt||{}; ensureRoot(); V=norm(value); onSave=null; NA={}; dmode='all'; see=false;
 root.innerHTML=`<div class="oM" data-nodrag="1"><h3>複雑な形の数え方<small>3Dの見本</small></h3><button type="button" class="x" data-x="1" title="閉じる">✕</button>
  <div class="oV"><div class="msg">3Dを読み込み中…</div><div class="vb"><button type="button" data-all="1">全体を見る</button><button type="button" data-zm="in" title="拡大">＋ 拡大</button><button type="button" data-zm="out" title="縮小">－ 縮小</button></div><label class="al" title="右へ動かすほど透けます">透け具合<input type="range" min="0" max="95" step="5" value="${Math.round((1-alpha)*100)}" data-al="1"></label><div class="hint">指1本：回す／指2本：拡大</div></div>
  <div class="oC"></div>
  <div class="ft"><button type="button" class="pv" data-cancel="1">閉じる</button></div></div>`;
 fitZoom(); drawDemoUi(); root.classList.add('open');
 loadThree().then(()=>{ if(!root.classList.contains('open')) return; three=buildDemo(root.querySelector('.oV')); drawDemoUi(); })
  .catch(e=>{ const m=root.querySelector('.oV .msg'); if(m) m.textContent=e.message; });
}
function drawDemoUi(){
 const P=DM.find(p=>p.k===dmode), I=dinfo, f1=x=>(Math.round(x*10)/10).toLocaleString('ja-JP');
 const rows=!I?[]:dmode==='flat'?[['面積',f1(I.area)+'㎡（多角形の面積−ハト小屋）'],['列',I.rows+'列（'+I.sw+'m幅−サイド'+V.lap+'mm＝'+f1((I.sw-V.lap/1000)*1000)+'mmごと）'],['枚数',I.pieces+'枚（巻'+I.sl+'m・切れ目'+I.ends+'か所にエンド'+V.lapE+'mm）']]
   :dmode==='band'?[['ふつうの立上り',f1(I.Lp)+'m ×（高さ0.4＋天端0.15＋張り掛け'+V.kake/1000+'）'],['段つきの立上り',f1(I.Ls)+'m ×（上がり0.25＋出0.2＋上がり0.25＋張り掛け'+V.kake/1000+'）'],['ハト小屋のまわり',f1(I.Lh)+'m ×（高さ0.3＋張り掛け'+V.kake/1000+'）'],['合計',f1(I.bandA)+'㎡・'+I.bandN+'枚（サイド'+V.lapST+'mmで辺ごとに切り上げ）']]
   :dmode==='point'?[['ドレン',I.drains+'か所 × '+(V.drain?V.drain+'角＝'+f1(I.drains*V.drain*V.drain/1e6*10)/10+'㎡':'増し張りなし')],['入隅の増し張り',V.iri?f1(I.Lall)+'m × 幅'+V.iri+'mm':'なし'],['出隅の増し張り',V.de?f1(I.Lp)+'m × 幅'+V.de+'mm（天端のある辺だけ）':'なし']]
   :[['①平らな面','平場 '+f1(I.area)+'㎡・'+I.pieces+'枚'],['②帯の面','立上り '+f1(I.bandA)+'㎡・'+I.bandN+'枚'],['③点もの','ドレン '+I.drains+'か所']];
 root.querySelector('.oC').innerHTML=`<div class="tabs">${DM.map(p=>`<button type="button" data-dm="${p.k}" class="${p.k===dmode?'on':''}" style="height:40px;font-size:12px">${p.tab}</button>`).join('')}</div>
  <div class="win"><div class="hd"><span class="tag">${P.tab}</span><div class="H" style="font-size:13.5px">${P.H}</div></div><div class="D">${P.D}</div>
  <div class="bd">${rows.map(([a,b])=>`<div class="frow" style="grid-template-columns:96px 1fr"><span class="fl" style="cursor:default">${a}</span><div style="font-size:12px;font-weight:800;line-height:1.35">${b}</div></div>`).join('')}
  <div class="note">※この見本の形での数え方です。ラップ・張り掛け・増し張りは、この仕様でいま決めてある値です。厚みは見やすいよう厚く描いています。</div></div></div>`;
}
function buildDemo(view){
 const T=window.THREE, phone=document.documentElement.getAttribute('data-nnphone')==='1';
 const msg=view.querySelector('.msg'); if(msg) msg.remove();
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false}); if('outputColorSpace' in renderer) renderer.outputColorSpace=T.SRGBColorSpace;
 const canvas=renderer.domElement; view.prepend(canvas);
 const scene=new T.Scene(); scene.background=new T.Color(0xcfdde8);
 scene.add(new T.HemisphereLight(0xffffff,0x8a7a66,1.15)); const sun=new T.DirectionalLight(0xffffff,1.8); sun.position.set(6,14,10); scene.add(sun);
 const camera=new T.PerspectiveCamera(42,1,.1,160), target=new T.Vector3();
 let theta=1.15, phi=.8, dist=22, frame=0, dead=false, anim=null;
 const model=new T.Group(); scene.add(model); const mats=[];
 const mk=(color,o)=>{ const m=new T.MeshStandardMaterial(Object.assign({color,roughness:.9,metalness:0,side:T.DoubleSide},o||{})); mats.push(m); return m; };
 /* 見本の形（m）。x,z の平面。六角形：下の辺と右上が斜め */
 const P=[[0,0],[11,0],[14,4],[14,9],[5,9],[0,6]], STEP=3, HUT=[6,3.5,8,5], DR=[[2.5,2],[11.5,6.5]], H=.4, WT=.15;
 const cen=[P.reduce((a,p)=>a+p[0],0)/P.length,P.reduce((a,p)=>a+p[1],0)/P.length];
 const E=P.map((a,i)=>{ const b=P[(i+1)%P.length], L=Math.hypot(b[0]-a[0],b[1]-a[1]); let n=[-(b[1]-a[1])/L,(b[0]-a[0])/L]; if(n[0]*(cen[0]-a[0])+n[1]*(cen[1]-a[1])<0) n=[-n[0],-n[1]]; return {a,b,L,n,step:i===STEP}; });
 const HE=[[HUT[0],HUT[1],HUT[2],HUT[1]],[HUT[2],HUT[1],HUT[2],HUT[3]],[HUT[2],HUT[3],HUT[0],HUT[3]],[HUT[0],HUT[3],HUT[0],HUT[1]]].map(q=>{ const a=[q[0],q[1]],b=[q[2],q[3]],L=Math.hypot(b[0]-a[0],b[1]-a[1]), hc=[(HUT[0]+HUT[2])/2,(HUT[1]+HUT[3])/2]; let n=[-(b[1]-a[1])/L,(b[0]-a[0])/L]; if(n[0]*(hc[0]-a[0])+n[1]*(hc[1]-a[1])>0) n=[-n[0],-n[1]]; return {a,b,L,n,hut:1}; });
 const clip=(poly,ax,val,ge)=>{ const out=[]; for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length], ip=ge?p[ax]>=val:p[ax]<=val, iq=ge?q[ax]>=val:q[ax]<=val;
   if(ip) out.push(p); if(ip!==iq){ const u=(val-p[ax])/(q[ax]-p[ax]); out.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]); } } return out; };
 const rect=(poly,x0,x1,z0,z1)=>clip(clip(clip(clip(poly,1,z0,true),1,z1,false),0,x0,true),0,x1,false);
 function flat(pts,y,th,mat,ro){ if(pts.length<3) return; const s=new T.Shape(); pts.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1])); s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,mat); m.position.y=y; if(ro) m.renderOrder=ro; model.add(m); }
 function quad(A,B,C,D,mat,ro){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([].concat(A,B,C,A,C,D),3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); if(ro) m.renderOrder=ro; model.add(m); }
 const pt=(e,t,d,y)=>[e.a[0]+(e.b[0]-e.a[0])*t+e.n[0]*d, y, e.a[1]+(e.b[1]-e.a[1])*t+e.n[1]*d];
 function label(text,x,y,z,sc){ const c=document.createElement('canvas'), g=c.getContext('2d'); g.font='900 44px "Zen Kaku Gothic New",sans-serif'; const w=Math.ceil(g.measureText(text).width)+36; c.width=w; c.height=64; g.font='900 44px "Zen Kaku Gothic New",sans-serif';
   g.fillStyle='#ffe600'; g.strokeStyle='#071a0e'; g.lineWidth=5; g.fillRect(2,2,w-4,60); g.strokeRect(2,2,w-4,60); g.fillStyle='#3a2600'; g.textBaseline='middle'; g.textAlign='center'; g.fillText(text,w/2,34);
   const tx=new T.CanvasTexture(c); if('colorSpace' in tx) tx.colorSpace=T.SRGBColorSpace; const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true})); const h=sc||.55; sp.scale.set(h*w/64,h,1); sp.position.set(x,y,z); sp.renderOrder=50; model.add(sp); }
 function clear(){ model.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.isSprite){ o.material.map&&o.material.map.dispose(); o.material.dispose(); } }); model.clear(); mats.splice(0).forEach(m=>m.dispose()); }
 function rebuild(){
  clear(); const v=V, sw=(DOPT.sw>0?+DOPT.sw:1), sl=(DOPT.sl>0?+DOPT.sl:10), chid=(DOPT.chidori!==false), lap=v.lap/1000, lapE=v.lapE/1000, kake=v.kake/1000, lapST=v.lapST/1000;
  const on=k=>dmode==='all'||dmode===k, tr=k=>on(k)?{}:{transparent:true,opacity:alpha,depthWrite:false};
  const conc=mk(0xb9bab6), F=[mk(0x566260,tr('flat')),mk(0x7f8a86,tr('flat'))], B=[mk(0x2a6ea8,tr('band')),mk(0x4f97d1,tr('band'))], Pm=mk(0xff8a1f,Object.assign({emissive:0x7a2c00,emissiveIntensity:.3},tr('point')));
  const zone=mk(0xffe600,{transparent:true,opacity:.75,emissive:0xffc400,emissiveIntensity:.5,depthWrite:false});
  /* 下地：床・立上り・ハト小屋・ドレン */
  flat(P,-.25,.25,conc);
  E.forEach(e=>{ const box=(d0,d1,h)=>{ const m=new T.Mesh(new T.BoxGeometry(e.L+.3,h,d1-d0),conc); const mid=pt(e,.5,(d0+d1)/2,h/2); m.position.set(mid[0],mid[1],mid[2]); m.rotation.y=-Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]); model.add(m); };
    if(e.step){ box(-WT,.2,.25); box(-WT,0,.5); } else box(-WT,0,H); });
  { const m=new T.Mesh(new T.BoxGeometry(HUT[2]-HUT[0],1,HUT[3]-HUT[1]),conc); m.position.set((HUT[0]+HUT[2])/2,.5,(HUT[1]+HUT[3])/2); model.add(m); }
  DR.forEach(d=>{ const c=new T.Mesh(new T.CylinderGeometry(.09,.09,.02,20),mk(0x1c1f1e)); c.position.set(d[0],.075,d[1]); c.renderOrder=6; model.add(c); });
  /* ③点もの：ドレンの増し張り（四角）・入隅の増し張り（辺に沿う帯）は、いちばん下の層 */
  if(v.drain>0){ const r=v.drain/2000; DR.forEach(d=>flat([[d[0]-r,d[1]-r],[d[0]+r,d[1]-r],[d[0]+r,d[1]+r],[d[0]-r,d[1]+r]],dmode==='point'?.075:.012,.01,Pm,4)); }
  if(v.iri>0&&dmode==='point'){ const w2=v.iri/2000; E.forEach(e=>{ const d0=e.step?.2:0; quad(pt(e,0,d0,.08),pt(e,1,d0,.08),pt(e,1,d0+w2,.08),pt(e,0,d0+w2,.08),Pm,4); quad(pt(e,0,d0+.012,.02),pt(e,1,d0+.012,.02),pt(e,1,d0+.012,w2),pt(e,0,d0+.012,w2),Pm,4); }); }
  /* ①平らな面：z の向きに 1列ずつ（列の間隔＝幅−サイドラップ）。
     ★§2018 数え方は図面・積算の割付（wari）と同じにしてある：列のまん中の高さ（yc）で形を切って長さを出す／中抜き（ハト小屋）で列が分かれる／
       列の中は巻の長さごとに切ってエンドラップで重ねる（split＝splitPieces と同じ）／1列おきに最初の1枚を半分にする（千鳥）。
       `_check/kazoe3.js` が、この見本の数と図面・積算の数を同じ形で突き合わせる。絵は列の本当の形（斜めの辺で切れた形）で描く */
  const eff=Math.max(sw-lap,.05), zMin=0, zMax=9, EPS=1e-4; let rows=0, pieces=0, ends=0, lab1=null, lab2=null;
  const split=(L,roll,eL,first)=>{ roll=Math.max(.5,+roll||10); eL=Math.min(Math.max(0,+eL||0),roll*.9); const f=Math.min(first||roll,roll); if(L<=f+1e-9) return [[0,L]];
    const adv=Math.max(roll-eL,.5), out=[[0,f]]; let st=f-eL, n=0; while(st<L-1e-9&&n<4000){ const en=Math.min(st+roll,L); out.push([st,en]); if(en>=L-1e-9) break; st+=adv; n++; } return out; };
  const scan=yc=>{ const xs=[]; P.forEach((a,i)=>{ const b=P[(i+1)%P.length]; if((a[1]>yc)!==(b[1]>yc)) xs.push(a[0]+(b[0]-a[0])*(yc-a[1])/(b[1]-a[1])); }); if(xs.length<2) return [];
    const xa=Math.min(...xs), xb=Math.max(...xs); return (yc>HUT[1]&&yc<HUT[3]&&HUT[0]>xa&&HUT[2]<xb)?[[xa,HUT[0]],[HUT[2],xb]]:[[xa,xb]]; };
  for(let bi=0,z=zMin; z<zMax-EPS; bi++,z+=eff){ const yc=Math.min(z+eff/2,zMax-EPS)+1e-6, segs=scan(yc).filter(sg=>sg[1]-sg[0]>EPS); if(!segs.length) continue; rows++;
    const z1=Math.min(z+sw,zMax), strip=rect(P,-1,30,z,z1), y=.02+(bi%2)*.012, fl=(chid&&bi%2===1)?sl/2:sl; let n=0;
    segs.forEach((sg,si)=>{ const pcs=split(sg[1]-sg[0],sl,lapE,fl); pcs.forEach((pc,pi)=>{ pieces++;
        const xl=(pi===0)?(si===0?-1:sg[0]):sg[0]+pc[0], xr=(pi===pcs.length-1)?(si===segs.length-1?30:sg[1]):sg[0]+pc[1];
        flat(rect(strip,xl,xr,-1,30),y+(n%2)*.006,.01,F[(bi+n)%2]); n++;
        if(pi>0){ ends++; if(dmode==='flat'&&lapE>0){ flat(rect(strip,sg[0]+pc[0],sg[0]+pc[0]+lapE,-1,30),y+.03,.004,zone,5); if(!lab2&&bi>=3) lab2=[sg[0]+pc[0]+lapE/2,z+sw/2]; } } }); });
    if(bi>0&&dmode==='flat'&&lap>0){ flat(rect(P,-1,30,z,z+lap),y+.03,.004,zone,5); if(!lab1&&bi>=2) lab1=[segs[0][0]+2.2,z+lap/2]; } }
  if(dmode==='flat'){ if(lab1) label('サイドラップ '+v.lap+'mm',lab1[0],.9,lab1[1],1.05); if(lab2) label('エンドラップ '+v.lapE+'mm',lab2[0],.9,lab2[1],1.05); }
  /* ②帯の面：辺ごとに、幅−立上りサイドラップ の間隔で1枚ずつ。段つきは 上がり→出→上がり の順に折って張る */
  let bandN=0, bandA=0, Lp=0, Ls=0, Lh=0;
  const band=(e)=>{ const dev=e.hut?.3:(e.step?.7:H+WT), ef=Math.max(sw-lapST,.05), np=Math.ceil(e.L/ef-1e-9); bandN+=np; bandA+=e.L*(dev+kake); if(e.hut) Lh+=e.L; else if(e.step) Ls+=e.L; else Lp+=e.L;
    for(let i=0;i<np;i++){ const t0=i*ef/e.L, t1=Math.min(1,(i*ef+sw)/e.L), m=B[i%2], o=.012+(i%2)*.006, yf=.05+(i%2)*.006;
      const seg=(d0,y0,d1,y1)=>quad(pt(e,t0,d0+o,y0),pt(e,t1,d0+o,y0),pt(e,t1,d1+o,y1),pt(e,t0,d1+o,y1),m,3);
      if(e.step){ quad(pt(e,t0,.2+kake,yf),pt(e,t1,.2+kake,yf),pt(e,t1,.2,yf),pt(e,t0,.2,yf),m,3); seg(.2,yf,.2,.25+o); seg(.2,.25+o,0,.25+o); seg(0,.25+o,0,.5+o); }
      else if(e.hut){ quad(pt(e,t0,kake,yf),pt(e,t1,kake,yf),pt(e,t1,0,yf),pt(e,t0,0,yf),m,3); seg(0,yf,0,.3); }
      else { quad(pt(e,t0,kake,yf),pt(e,t1,kake,yf),pt(e,t1,0,yf),pt(e,t0,0,yf),m,3); seg(0,yf,0,H+o); quad(pt(e,t0,o,H+o),pt(e,t1,o,H+o),pt(e,t1,-WT,H+o),pt(e,t0,-WT,H+o),m,3); }
      if(i>0&&dmode==='band'&&lapST>0){ const t2=Math.min(1,(i*ef+lapST)/e.L), top=e.hut?.3:(e.step?.25:H); quad(pt(e,t0,(e.step?.2:0)+.03,yf),pt(e,t2,(e.step?.2:0)+.03,yf),pt(e,t2,(e.step?.2:0)+.03,top),pt(e,t0,(e.step?.2:0)+.03,top),zone,5); } } };
  E.forEach(band); HE.forEach(band);
  if(dmode==='band'){ const e=E[STEP]; const q=pt(e,.5,.1,1.25); label('段つき：上がり＋出を足す',q[0],q[1],q[2],.45); const e2=E[1], q2=pt(e2,.5,.3,1.15); label('斜めの辺も 長さ×展開した長さ',q2[0],q2[1],q2[2],.45); }
  if(dmode==='point'){ label('ドレン：個数×1個あたり',DR[0][0],.8,DR[0][1]); }
  /* 面積（靴ひもの式）−ハト小屋 */
  let A=0; P.forEach((p,i)=>{ const q=P[(i+1)%P.length]; A+=p[0]*q[1]-q[0]*p[1]; }); A=Math.abs(A/2)-(HUT[2]-HUT[0])*(HUT[3]-HUT[1]);
  dinfo={area:A,rows,pieces,ends,sw,sl,bandN,bandA,Lp,Ls,Lh,Lall:Lp+Ls,drains:DR.length};
  render();
 }
 const VIEW={all:[7,0,4.5,22,1.15,.8], flat:[6,0,4.5,17,1.35,.5], band:[10.5,.3,8.3,6.2,1.0,1.05], point:[3.2,0,2.4,7,1.2,.7]};
 function apply(s){ target.set(s.tx,s.ty,s.tz); dist=s.d; theta=s.th; phi=s.ph; render(); }
 function focus(k,smooth){ const p=VIEW[k]||VIEW.all; rebuild(); const to={tx:p[0],ty:p[1],tz:p[2],d:p[3],th:p[4],ph:p[5]}, from={tx:target.x,ty:target.y,tz:target.z,d:dist,th:theta,ph:phi};
   cancelAnimationFrame(anim); if(!smooth){ apply(to); return; } const t0=performance.now(); (function step(now){ const u=Math.min(1,(now-t0)/350), e=u*(2-u), mix={}; for(const key in to) mix[key]=from[key]+(to[key]-from[key])*e; apply(mix); if(u<1&&!dead) anim=requestAnimationFrame(step); })(t0); }
 function render(){ if(dead||frame) return; frame=requestAnimationFrame(()=>{ frame=0; if(dead) return; camera.position.set(target.x+dist*Math.sin(phi)*Math.cos(theta),target.y+dist*Math.cos(phi),target.z+dist*Math.sin(phi)*Math.sin(theta)); camera.lookAt(target); renderer.render(scene,camera); }); }
 function resize(){ const w=view.clientWidth,h=view.clientHeight; if(!w||!h) return; renderer.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.6:2)); renderer.setSize(w,h,false); camera.aspect=w/h; camera.fov=w/h<1.2?50:42; camera.updateProjectionMatrix(); render(); }
 const pts=new Map(); let pinch=null;
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{ e.preventDefault(); cancelAnimationFrame(anim); try{canvas.setPointerCapture(e.pointerId);}catch(_){} pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); pinch=null; });
 canvas.addEventListener('pointermove',e=>{ const last=pts.get(e.pointerId); if(!last) return; e.preventDefault(); const now={x:e.clientX,y:e.clientY}; pts.set(e.pointerId,now); const k=(canvas.getBoundingClientRect().width/(view.clientWidth||1))||1;
   if(pts.size>=2){ const [a,b]=[...pts.values()], d=Math.hypot(a.x-b.x,a.y-b.y); if(pinch&&pinch>8&&d>8) dist=Math.max(1.5,Math.min(45,dist*pinch/d)); pinch=d; }
   else{ theta+=(now.x-last.x)/k*.008; phi=Math.max(.12,Math.min(1.5,phi-(now.y-last.y)/k*.006)); } render(); });
 const up=e=>{ pts.delete(e.pointerId); pinch=null; }; canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up); canvas.addEventListener('lostpointercapture',up);
 canvas.addEventListener('wheel',e=>{ e.preventDefault(); dist=Math.max(1.5,Math.min(45,dist*(e.deltaY>0?1.12:1/1.12))); render(); },{passive:false});
 const ro=new ResizeObserver(resize); ro.observe(view); resize(); rebuild(); apply({tx:7,ty:0,tz:4.5,d:22,th:1.15,ph:.8});
 return { rebuild, resize, focus, zoom(f){ cancelAnimationFrame(anim); dist=Math.max(1.5,Math.min(45,dist*f)); render(); }, dispose(){ dead=true; cancelAnimationFrame(frame); cancelAnimationFrame(anim); ro.disconnect(); clear(); renderer.dispose(); canvas.remove(); },
   get state(){ return {theta,phi,dist,alpha,meshes:model.children.length,info:dinfo}; }, model };
}
window.NN_OSM={open,openDemo,close,summary,norm,DEF,PARTS,icon,get _three(){return three;}};
})();
