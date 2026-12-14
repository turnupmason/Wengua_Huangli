"""B013 卷六逐日表「宜、忌两栏同列一事」逐格核定：看象吉对应条（yiwu_p5_xiangji.py 配对）此事在宜还是忌。
用法：yiwu_p5_yijitong.py <B013-v6-months.json> <xj_match.json>  → 表格片段"""
import sys, json, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'data'))
from t2s_terms import t2s
M = json.load(open(sys.argv[1], encoding='utf-8'))['months']; xj = json.load(open(sys.argv[2], encoding='utf-8'))
print('| 编号 | 月 干支 | 宜忌同列 | 象吉对应条（相似度） | 类别 | 结论 |'); print('|---|---|---|---|---|---|')
n = 0
for mo in M:
    for g, c in mo['byGanzhi'].items():
        yi = c.get('yi', []); ji = c.get('ji_', [])
        both = [w for w in ji if w in yi or any(w in y or y in w for y in yi if len(y) > 1 and len(w) > 1)]
        for w in both:
            n += 1
            x = xj.get(mo['month'] + g, {}); s = t2s(w)
            iy = any(s in t for t in x.get('yi', [])); ij = any(s in t for t in x.get('ji', []))
            if w == '諸事不吉': cat, why = '录文更正', '原书此日只印「諸事不吉」，初录把「不吉」另拆入宜栏；此日无宜（duizhao 以「不吉」作全忌，票数不变）'
            elif x.get('score', 0) >= 0.5 and iy and not ij: cat, why = '改·他书', f'象吉同日宜{s}不忌；鳌头忌栏「{w}」作衍，从宜'
            elif x.get('score', 0) >= 0.5 and ij and not iy: cat, why = '改·他书', f'象吉同日忌{s}不宜；鳌头宜栏「{w}」作衍，从忌'
            else: cat, why = '两说', f'象吉对应条{"宜忌皆有" if iy and ij else "未说此事" if not (iy or ij) else "相似度不足"}，无从取舍；现行 duizhao 先判忌，鳌头票作忌'
            print(f'| Y5T-{n:02d} | {mo["month"]}{g} | {w} | {x.get("src")}（{x.get("score")}） | {cat} | {why} |')
sys.stderr.write(f'{n}\n')
