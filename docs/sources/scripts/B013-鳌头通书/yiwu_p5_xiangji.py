"""B013 疑误核定（卷六十二月逐日宜忌）：把象吉（B011，同系通书）十二月六十日表的「宜……」「●凶神……忌……」各条抽出，
与鳌头 B013-v6-months.json 每格的宜忌按词集相似度配对（象吉 docx 失了日干支标目，只能按内容配），再看存疑词在象吉对应条里有没有。
用法：python -X utf8 -P -E yiwu_p5_xiangji.py <象吉中.txt> <象吉下.txt> <B013-v6-months.json> <out.json>
象吉 txt 由 docx2txt.py 从《象吉通书》中、下册 docx 抽出。"""
import sys, re, json, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'data'))
from t2s_terms import t2s
ent = []
for f in sys.argv[1:3]:
    L = open(f, encoding='utf-8').read().split('\n')
    for i, l in enumerate(L):
        m = re.match(r'^\d+\t\s*[O○o0〇Ｏ]\s*宜(.*)', l)
        if not m: continue
        yi = m.group(1)
        xiong, ji = '', ''
        for k in range(i + 1, min(i + 6, len(L))):
            mm = re.match(r'^\d+\t\s*[•●]\s*(.*)', L[k])
            if mm:
                t = mm.group(1); xiong, _, ji = t.partition('忌'); break
        words = lambda s: set(w.strip(' 。.，,') for w in re.split(r'[、，,。\s]+', re.sub(r'宜?[子丑寅卯辰巳午未申酉戌亥]+时\s*吉.*', '', s)) if w.strip(' 。.'))
        ent.append({'src': f'{os.path.basename(f)}:{L[i].split(chr(9))[0]}', 'yi': words(yi), 'xiong': words(xiong), 'ji': words(ji)})
M = json.load(open(sys.argv[3], encoding='utf-8'))['months']
res = {}
for m in M:
    for gz, c in m['byGanzhi'].items():
        yi = {t2s(w) for w in c.get('yi', [])}
        best, sc = None, 0
        for e in ent:
            s = len(yi & e['yi']) / max(1, len(yi | e['yi']))
            if s > sc: best, sc = e, s
        res[f"{m['month']}{gz}"] = {'score': round(sc, 2), 'src': best['src'] if best else None,
                                   'yi': sorted(best['yi']) if best else [], 'xiong': sorted(best['xiong']) if best else [], 'ji': sorted(best['ji']) if best else []}
json.dump(res, open(sys.argv[4], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
good = sum(1 for v in res.values() if v['score'] >= 0.5)
print('象吉条', len(ent), '鳌头格', len(res), '相似度≥0.5', good)
