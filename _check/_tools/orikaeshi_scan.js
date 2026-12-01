/* 道具：いま開いている画面で「言葉の途中の折り返し」と「…で切れて隠れた文字」を探す関数（§1626）。page.evaluate(require(このファイル)) で使う */
module.exports=()=>{ const out=[]; const seen=new Set();
  const vis=el=>{ const cs=getComputedStyle(el); return cs.visibility!=='hidden'&&cs.display!=='none'; };
  const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
  while((n=W.nextNode())){
    const t=n.nodeValue.replace(/\s+/g,''); if(t.length<2||t.length>14) continue;
    const el=n.parentElement; if(!el||el.closest('svg,script,style,textarea,select,option')||!vis(el)) continue;
    const rg=document.createRange(); rg.selectNodeContents(n); const rs=[...rg.getClientRects()].filter(q=>q.width>0.5&&q.height>0.5); if(!rs.length) continue;
    const tops=[]; rs.forEach(q=>{ if(!tops.some(y=>Math.abs(y-q.top)<q.height*0.5)) tops.push(q.top); });
    /* 折れた所の直前が空白・▶ なら「言葉の切れ目で折れた」ので良し。言葉の途中で折れたものだけを数える */
    if(tops.length>=2){ const v=n.nodeValue; let mid=0, prevTop=null, prevCh='';
      for(let i=0;i<v.length;i++){ const r1=document.createRange(); r1.setStart(n,i); r1.setEnd(n,i+1); const q=r1.getClientRects()[0]; if(!q||q.width<0.5){ prevCh=v[i]; continue; }
        if(prevTop!=null&&Math.abs(q.top-prevTop)>q.height*0.5&&!/[\s▶・／/、，,]/.test(prevCh)&&!/\s/.test(v[i])) mid++;
        prevTop=q.top; prevCh=v[i]; }
      if(!mid) continue; }
    if(tops.length>=2){ const k='折'+t; if(!seen.has(k)){ seen.add(k); out.push('折れ「'+t+'」'+tops.length+'行'); } } }
  /* 文字が箱からはみ出して隠れている（ボタン・見出し） */
  document.querySelectorAll('button,b,label,span,small,th,td').forEach(el=>{ if(!vis(el)) return; const cs=getComputedStyle(el); if(cs.overflow!=='hidden'&&cs.textOverflow!=='ellipsis') return;
    if(el.scrollWidth>el.clientWidth+1){ const t=(el.innerText||'').replace(/\s+/g,''); if(t.length<=20){ const k='隠'+t; if(!seen.has(k)){ seen.add(k); out.push('隠れ「'+t+'」'+el.scrollWidth+'>'+el.clientWidth); } } } });
  return out; };
