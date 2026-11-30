# deadcss_dyn2.js の候補（JSON）に挙がった決まりだけを、本物の <style> の中から消す（2026-11-30・§1607）。
# ・選び方の比べ方は dyn2 と同じ（コメントを除き、空白を1つにまとめる）。@media などの中の決まりも消す。中身が空になった @media は消す。
# ・決まりの前にあるコメント（説明）は残す（同じ説明の下に、まだ生きている決まりが続くことがあるため）。
# ・JS の文字の中の <style> はさわらない。
# 使い方: python3 _check/_tools/deadcss_rm2.py <ページ.html> <候補.json> [出力.html]
import re,sys,json
P=sys.argv[1]; D=set(json.load(open(sys.argv[2],encoding='utf-8'))); OUT=sys.argv[3] if len(sys.argv)>3 else P
s=open(P,encoding='utf-8').read()
scr=[(m.start(),m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>',s,re.S)]
inscr=lambda i:any(a<=i<b for a,b in scr)
spans=[(m.start(1),m.end(1)) for m in re.finditer(r'<style[^>]*>(.*?)</style>',s,re.S) if not inscr(m.start())]
n=0
norm=lambda t:re.sub(r'\s+',' ',re.sub(r'/\*.*?\*/','',t,flags=re.S)).strip()
def walk(t):
    """t の中の決まりを1つずつ見て、消すものを抜いた文字を返す（@media などは中へ入る）"""
    global n
    out=[]; i=0; L=len(t)
    while i<L:
        # コメントはそのまま写す
        if t.startswith('/*',i):
            j=t.find('*/',i+2); j=L if j<0 else j+2; out.append(t[i:j]); i=j; continue
        o=t.find('{',i)
        if o<0: out.append(t[i:]); break
        # o より前にコメントがあれば、そこまでを先に写す
        c=t.find('/*',i)
        if 0<=c<o: out.append(t[i:c]); i=c; continue
        head=t[i:o]
        d=1; j=o+1
        while j<L and d:
            if t.startswith('/*',j):
                k=t.find('*/',j+2); j=L if k<0 else k+2; continue
            if t[j]=='{': d+=1
            elif t[j]=='}': d-=1
            j+=1
        body=t[o+1:j-1]; h=norm(head)
        if re.match(r'@(media|supports|container|layer)',h):
            inner=walk(body)
            if norm(inner)=='': out.append(re.match(r'\s*',head).group(0))   # 中身が空になった @media は消す
            else: out.append(head+'{'+inner+'}')
        elif not h.startswith('@') and h in D:
            n+=1; out.append(re.match(r'\s*',head).group(0))
        else: out.append(t[i:j])
        i=j
    return ''.join(out)
res=[];last=0
for a,b in spans: res.append(s[last:a]); res.append(walk(s[a:b])); last=b
res.append(s[last:]); open(OUT,'w',encoding='utf-8',newline='\n').write(''.join(res)); print('消した',n)
