/* §2035 「きく」：金額で絞った件数・見積の物件の件数・全部の件数に答える（本人の実機で「うまく聞き取れませんでした」だった質問）
   期待値は検査の中で物件一覧（NN_BUKKEN）から自分で数える（answer の中の関数は使わない）。
   使い方: node _check/ask2035.js [before] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';
const OLD=BEFORE?require('child_process').execSync('git show HEAD:nn_ask.js').toString():'';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):''));};
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({serviceWorkers:'block'});
if(BEFORE) await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:OLD}));
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8899/index.html'); await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
await p.evaluate(()=>new Promise(r=>NN_ASK._ensureYomi(r)));
const A=q=>p.evaluate(q=>{ const a=NN_ASK.answer(q); return {ok:a.ok,head:a.head,lines:a.lines||[],speak:a.speak||''}; },q);
const cnt=(lo,hi,st)=>p.evaluate(([lo,hi,st])=>NN_BUKKEN.filter(b=>+b.amt>0&&+b.amt>=lo&&+b.amt<=hi&&(!st||b.stk===st)).length,[lo,hi,st]);
const C=[
  ['30,000,000円以上の物件を教えて', 3e7, Infinity, null],
  ['3000万円以上の現場は何件', 3e7, Infinity, null],
  ['3000万円の請負金額の現場は何件ありますか', 2.4e7, 3.6e7, null],
  ['三千万円くらいの物件', 2.4e7, 3.6e7, null],
  ['1000万円台の現場', 1e7, 2e7-1, null],
  ['500万円未満の施工中の現場', 0, 5e6-1, 'kou'],
  ['1億円以下の物件は？', 0, 1e8, null],
];
for(const [q,lo,hi,st] of C){ const n=await cnt(lo,hi,st), a=await A(q);
  ok(a.ok&&new RegExp('現場 '+n+'件').test(a.head)&&new RegExp(n+'件です').test(a.speak),'「'+q+'」→ '+n+'件と答える',a.head); }
{ const a=await A('30,000,000円以上の物件を教えて'), top=await p.evaluate(()=>NN_BUKKEN.filter(b=>+b.amt>=3e7).sort((x,y)=>y.amt-x.amt).map(b=>b.name));
  ok(top.every(nm=>a.lines.some(l=>l.includes(nm))),'当てはまる現場を一覧に出す（金額の大きい順）',a.lines.slice(0,3)); }
{ const n=await p.evaluate(()=>NN_BUKKEN.filter(b=>b.stk==='mit').length);
  for(const q of ['現在の見積物件リストは何件ありますか','見積の現場は何件','見積もりの物件は？']){ const a=await A(q);
    ok(a.ok&&a.head.includes(n+'件'),'「'+q+'」→ 見積の現場 '+n+'件',a.head); } }
{ const n=await p.evaluate(()=>NN_BUKKEN.length), a=await A('物件は全部で何件');
  ok(a.ok&&a.head.includes(n+'件')&&/施工中が\d+件/.test(a.speak),'「物件は全部で何件」→ '+n+'件・状態ごとの件数を読む',a.speak); }
{ const a=await A('施工中の現場は？'); ok(/^施工中/.test(a.lines[0]||''),'施工中の一覧は施工中が先頭（並べ方の取り違えを直した）',a.lines[0]); }
{ const a=await A('サン太平の請負金額は？'); ok(/¥9,284,000/.test(a.head),'現場名つきの金額の質問は今までどおり',a.head); }
ok(!errs.length,'JSエラーなし',errs.slice(0,2));
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
