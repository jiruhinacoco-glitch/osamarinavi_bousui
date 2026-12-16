import re,json
from pykakasi.kanji import Kanwa
K=Kanwa()
def jis(c):
    try: c.encode('shift_jis'); return True
    except: return False
kanji=[chr(i) for i in range(0x4E00,0x9FA0) if jis(chr(i))]
kanji.append('々')
HIRA=re.compile(r'^[ぁ-ゖー]+$')
out={}
for c in kanji:
    t=K.load(c)
    if not t: continue
    rs=set()
    for k,v in t.items():
        if k==c:
            for y,_ in v: rs.add(y)
        elif len(k)>=2 and k[0]==c and HIRA.match(k[1:]):   # 送り仮名つき（寒い→さむ）
            tail=k[1:]
            for y,_ in v:
                if y.endswith(tail) and len(y)>len(tail): rs.add(y[:-len(tail)])
    rs={r for r in rs if HIRA.match(r) and 1<=len(r)<=5 and r not in ('ぺえ','わう')}
    if rs: out[c]=sorted(rs,key=lambda r:(len(r),r))[:14]
# 数字（漢数字）の読みを足す
extra={'一':['いち','いっ','ひと'],'二':['に','ふた'],'三':['さん','み','みっ'],'四':['よん','し','よ','よっ'],'五':['ご','いつ'],'六':['ろく','ろっ','む'],'七':['なな','しち'],'八':['はち','はっ','や'],'九':['きゅう','く','ここの'],'十':['じゅう','じゅっ','じっ','とお'],'〇':['ぜろ','れい'],'百':['ひゃく','びゃく','ぴゃく'],'千':['せん','ぜん'],'万':['まん']}
for k,v in extra.items(): out[k]=sorted(set(out.get(k,[]))|set(v),key=lambda r:(len(r),r))
s=';'.join(c+':'+','.join(v) for c,v in out.items())
print(len(out), len(s.encode()))
for c in '寒発屯琴篠彦渡辺々':print(c,out.get(c))
open('yomi.txt','w').write(s)
