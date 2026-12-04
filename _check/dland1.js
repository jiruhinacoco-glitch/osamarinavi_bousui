// §1744 現場記録帳の詳細（スマホ横向き）：ステータスの札の字が大きすぎない／アイコン帯が低い（40px以下）・字が見えている／
// スクロールしても「工事名」の帯が中身にかぶさらない。たて向きは変えていない（アイコン帯は前のまま）
// 使い方：node _check/dland1.js [ファイル]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
const ok=(c,m)=>{if(!c)ng++;console.log((c?'○':'★NG')+' '+m);};
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 15 Pro Max landscape','iPhone 13 landscape','Galaxy S8 landscape','iPhone 15 Pro Max']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForFunction(()=>typeof props!=='undefined'&&props.length);
 await p.evaluate(()=>goProperty(props[0].id));await p.waitForFunction(()=>document.querySelector('#detail .rail .now'));await p.waitForTimeout(600);
 await p.evaluate(()=>{document.getElementById('detail').scrollTop=500;});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const d=document.getElementById('detail');
  const fs=Math.max(...[...d.querySelectorAll('.rail .rk, .rail .rk i')].map(e=>parseFloat(getComputedStyle(e).fontSize)));
  const m=d.querySelector('.dmenu').getBoundingClientRect();
  // ボタンの字が見えているか：字の箱がボタンの中に入っているか（自分で範囲を測る）
  const hid=[...d.querySelectorAll('.dmenu button')].filter(b=>{const t=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!t)return true;const rg=document.createRange();rg.selectNode(t);const R=rg.getBoundingClientRect(),B=b.getBoundingClientRect();return R.width<4||R.top<B.top-1||R.bottom>B.bottom+1||R.left<B.left-1||R.right>B.right+1;}).length;
  const st=d.querySelector('.dstk');const stk=st&&st.offsetParent?Math.round(st.getBoundingClientRect().height):0;
  return {fs,mh:Math.round(m.height),hid,stk};});
 if(/landscape/.test(dn)){
  ok(r.fs<=18,dn+' ステータスの札の字 '+r.fs+'px（18px以下・直す前は約29px）');
  ok(r.mh<=40,dn+' アイコン帯の高さ '+r.mh+'px（40px以下・直す前56px）');
  ok(!r.hid,dn+' アイコン帯の字が全部ボタンの中に見えている（はみ出し '+r.hid+'）');
  ok(!r.stk,dn+' スクロールしても工事名の帯がかぶさらない（'+r.stk+'px）');
 } else ok(r.mh>=50,dn+' たて向きのアイコン帯は前のまま（'+r.mh+'px）');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
