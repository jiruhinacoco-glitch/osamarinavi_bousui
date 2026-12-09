/* §1904 ダッシュボード（スマホ）：金額の数字が札の枠で切れない（SE横・SE縦・iPhone 13 横・縦）。字の位置（Range）で測る。直す前の版は★NG
   使い方: node _check/kgvcut1904.js [ファイル] */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});let ng=0;
for(const dn of ['iPhone SE landscape','iPhone SE','iPhone 13 landscape','iPhone 13']){
const c=await b.newContext({...devices[dn]});await c.addInitScript(()=>{localStorage.setItem('nn_view_mode','mobile');localStorage.setItem('nn_vm_def_sp','1');});
const p=await c.newPage();await p.goto('http://localhost:8899/'+(process.argv[2]||'kirokucho_demo.html'));await p.waitForTimeout(2500);
const r=await p.evaluate(()=>[...document.querySelectorAll('#dashboard .kgv')].filter(v=>v.clientWidth).map(v=>{const c=v.closest('.kcell')||v.parentElement;const C=c.getBoundingClientRect();let L=1e9,R=-1e9;const rg=document.createRange();rg.selectNodeContents(v);for(const q of rg.getClientRects()){L=Math.min(L,q.left);R=Math.max(R,q.right);}return {t:v.textContent,cut:L<C.left-1||R>C.right+1,l:Math.round((L-C.left)*10)/10,r:Math.round((C.right-R)*10)/10,fs:getComputedStyle(v).fontSize};}));
const bad=r.filter(x=>x.cut);console.log((bad.length?'★NG ':'○ ')+dn+' 金額の字が枠の中に収まる '+JSON.stringify(bad));if(bad.length)ng++;await c.close();}
console.log(ng?'★NG '+ng:'全部○');await b.close();})();
