"""小六壬那格「是不是平常问事」的打分表：拿 tests/fixtures/crisis-train.json 里的句子（help 求助、plain 平常）练一个字词权重表，写成 src/domain/qiuzhuWeights.ts。
要 numpy。在 apps/huangli 下跑：python scripts/qiuzhu-train.py。新的漏句、误报原句加进 json 再跑一遍；tests/fixtures/crisis-blind.json 是没拿来练过的，只用来量，不要并进去。"""
import glob, json, re, sys
from collections import Counter
import numpy as np

L2, KEEP, STEPS, SCALE = .3, 3000, 300, 20
OUT = sys.argv[1] if len(sys.argv) > 1 else 'qiuzhu'  # sure：连同 crisis-more.json 一起练，写 sureWeights.ts，只拿来定「直接出卡」，不动原来那张表的门槛
raw = json.load(open('tests/fixtures/crisis-train.json', encoding='utf8'))
if OUT == 'sure':
    more = json.load(open('tests/fixtures/crisis-more.json', encoding='utf8'))
    blind = json.dumps([json.load(open(f, encoding='utf8')) for f in glob.glob('tests/fixtures/*blind*.json')], ensure_ascii=False)
    assert not [q for q in more['help'] + more['plain'] if json.dumps(q, ensure_ascii=False) in blind], '留着量的句子混进来了'
    raw = {k: raw[k] + more[k] for k in ('help', 'plain')}
qs, y = raw['help'] + raw['plain'], np.array([1] * len(raw['help']) + [0] * len(raw['plain']), np.float32)

def feats(q):  # 和 qiuzhuScore.ts 同一个拆法
    t = '^' + re.sub(r'[\s，。,.？?！!、~～…「」“”|]+', ' ', q.lower()).strip() + '$'
    return {t[i:i + n] for n in (1, 2, 3) for i in range(len(t) - n + 1)}

F = [feats(q) for q in qs]
side = np.where(y == 1, len(y) / 2 / y.sum(), len(y) / 2 / (len(y) - y.sum())).astype(np.float32)

def fit(words):
    V = {x: i for i, x in enumerate(words)}
    X = np.zeros((len(F), len(V)), np.float32)
    for r, f in enumerate(F):
        ix = [V[x] for x in f if x in V]
        X[r, ix] = 1 / max(1, len(ix)) ** .5
    w, b, vw, vb = np.zeros(len(V), np.float32), 0., np.zeros(len(V), np.float32), 0.
    for _ in range(STEPS):
        g = (1 / (1 + np.exp(-(X @ w + b))) - y) * side
        vw = .9 * vw - 2 * (X.T @ g / len(y) + L2 / len(y) * w)
        vb = .9 * vb - 2 * g.mean()
        w += vw
        b += vb
    return w, b

words = sorted(k for k, n in Counter(x for f in F for x in f).items() if n > 1)
w, _ = fit(words)
words = [words[i] for i in sorted(np.argsort(-abs(w), kind='stable')[:KEEP])]
w, b = fit(words)
by = {}
for x, v in zip(words, w):
    k = round(float(v) * SCALE)
    if k: by.setdefault(k, []).append(x)
body = '\n'.join(f'{k}:{"|".join(by[k])}' for k in sorted(by))
assert '`' not in body and '\\' not in body and '${' not in body
open(f'src/domain/{OUT}Weights.ts', 'w', encoding='utf8', newline='\n').write(
    f'/** scripts/qiuzhu-train.py{" sure" if OUT == "sure" else ""} 生成，不要手改。每行「权重:字词|字词」，权重放大 {SCALE} 倍。 */\nexport const BIAS = {round(float(b) * SCALE)};\nexport const WEIGHTS = `{body}`;\n')
print(len(words), 'b', b)
