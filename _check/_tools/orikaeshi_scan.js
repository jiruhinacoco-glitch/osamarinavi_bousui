/* 道具：いま開いている画面で「言葉の途中の折り返し」と「…で切れて隠れた文字」を探す関数（§1626）。page.evaluate(require(このファイル)) で使う */
module.exports=()=>{ const out=[]; const seen=new Set();
  const vis=el=>{ const cs=getComputedStyle(el); return cs.visibility!=='hidden'&&cs.display!=='none'; };
  const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
  while((n=W.nextNode())){
    const t=n.nodeValue.replace(/\s+/g,''); if(t.length<2||t.length>14) continue;
    const el=n.parentElement; if(!el||el.closest('svg,script,style,textarea,select,option')||!vis(el)) continue;
    /* 文章（説明文の段落）の中の折れは自然なので見ない：まわりの文のかたまり（ブロック）が40文字を超えるもの */
    { let blk=el; while(blk&&blk!==document.body&&/^(inline|inline-block|contents)$/.test(getComputedStyle(blk).display)&&blk.tagName!=='BUTTON') blk=blk.parentElement;
      if(blk&&blk.tagName!=='BUTTON'&&(blk.innerText||'').replace(/\s+/g,'').length>40) continue; }
    const rg=document.createRange(); rg.selectNodeContents(n); const rs=[...rg.getClientRects()].filter(q=>q.width>0.5&&q.height>0.5); if(!rs.length) continue;
    const tops=[]; rs.forEach(q=>{ if(!tops.some(y=>Math.abs(y-q.top)<q.height*0.5)) tops.push(q.top); });
    /* 折れた所の直前が空白・▶ なら「言葉の切れ目で折れた」ので良し。言葉の途中で折れたものだけを数える */
    if(tops.length>=2){ const v=n.nodeValue; let mid=0, prevTop=null, prevCh='';
      for(let i=0;i<v.length;i++){ const r1=document.createRange(); r1.setStart(n,i); r1.setEnd(n,i+1); const q=r1.getClientRects()[0]; if(!q||q.width<0.5){ prevCh=v[i]; continue; }
        if(prevTop!=null&&Math.abs(q.top-prevTop)>q.height*0.5&&!/[\s▶・／/、，,＋+）)]/.test(prevCh)&&!/[\s（(＋+]/.test(v[i])){
          /* 折れた所をふくむ「言葉」（切れ目から切れ目まで）の長さ。9文字以上の切れ目のない長い名前は、狭い表では折れても仕方がないので数えない */
          let a0=i, a1=i; while(a0>0&&!/[\s▶・／/、，,＋+）)（(]/.test(v[a0-1])) a0--; while(a1<v.length&&!/[\s▶・／/、，,＋+）)（(]/.test(v[a1])) a1++;
          if(a1-a0<=8) mid++; }
        prevTop=q.top; prevCh=v[i]; }
      if(!mid) continue; }
    if(tops.length>=2){ const k='折'+t; if(!seen.has(k)){ seen.add(k); out.push('折れ「'+t+'」'+tops.length+'行'); if(window.__oriMark) el.style.outline='2px solid red'; } } }
  /* 文字が箱からはみ出して隠れている（ボタン・見出し） */
  document.querySelectorAll('button,b,label,span,small,th,td').forEach(el=>{ if(!vis(el)) return; const cs=getComputedStyle(el); if(cs.overflow!=='hidden'&&cs.textOverflow!=='ellipsis') return;
    if(el.scrollWidth>el.clientWidth+1){ const t=(el.innerText||'').replace(/\s+/g,''); const ell=cs.textOverflow==='ellipsis';
    /* 空の箱（中で横に動かす枠）は見ない。「…」で切っているものは 12文字以下（短い見出し）だけを問題にする */
    if(t&&el.children.length<=3&&(!ell||t.length<=12)&&t.length<=20){ const k='隠'+t; if(!seen.has(k)){ seen.add(k); out.push('隠れ「'+t+'」'+el.scrollWidth+'>'+el.clientWidth); if(window.__oriMark) el.style.outline='2px solid blue'; } } } });
  /* ボタン・見出しの文字が枠の外へはみ出している（となりに重なる） */
  document.querySelectorAll('button,label,th').forEach(el=>{ if(!vis(el)) return; const r=el.getBoundingClientRect(); if(r.width<4) return; const cs=getComputedStyle(el); if(cs.overflow==='hidden') return;
    /* 文字そのもの（飾りの ✕ などは除く）が枠の外へ出ているかを、文字の範囲で測る */
    const txOut=()=>{ const R=el.getBoundingClientRect(), rg=document.createRange(); rg.selectNodeContents(el); const q=[...rg.getClientRects()].filter(x=>x.width>0.5); return q.some(x=>x.right>R.right+2||x.left<R.left-2); };
    if(el.scrollWidth>el.clientWidth+2&&el.children.length<=2&&txOut()){ const t=(el.innerText||'').replace(/\s+/g,''); if(t&&t.length<=16){ const k='溢'+t; if(!seen.has(k)){ seen.add(k); out.push('はみ出し「'+t+'」'+el.scrollWidth+'>'+el.clientWidth); if(window.__oriMark) el.style.outline='2px solid magenta'; } } } });
  return out; };
