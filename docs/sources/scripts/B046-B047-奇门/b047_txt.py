# B047 机读 JSON → 同名 .txt 人读版。通用展开借用 b046_txt.walk；逐段覆盖表一段一行，混合百神另排 9×9 象名表。
# 用法：python3 -X utf8 -P -E b047_txt.py   （处理 docs/sources/data/B047-*.json 全部）
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, json, glob
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from b046_txt import walk

DATA = os.path.abspath(os.path.join(HERE, '..', '..', 'data'))
NINE = '甲乙丙丁己庚辛壬癸'


def render(path):
    d = json.load(open(path, encoding='utf-8'))
    base = os.path.basename(path)
    out = [f'# {base[:-5]}（人读版；机读版 {base}）', '# AI 录入整理；创始人 2026-12-06 授权默认审定；生成脚本 docs/sources/scripts/B046-B047-奇门/b047_txt.py', '']
    if base == 'B047-duan.json':
        walk({k: v for k, v in d.items() if k != '逐段'}, 0, out)
        out += ['', '逐段（段｜字数｜部分｜小节｜状态｜去向｜机读表）：']
        out += [f"{r['段']}｜{r['字数']}｜{r['部分']}｜{r['小节'] or '—'}｜{r['状态']}｜{r['去向']}｜{'、'.join(r['机读表']) or '—'}" for r in d['逐段']]
    elif base == 'B047-hunhe.json':
        g = d['象名（读）九九表']
        out += ['象名九九表（行＝天盘干，列＝地盘干；六甲即六戊；象名按「象名（读）」）：', '天＼地｜' + '｜'.join(NINE)]
        out += [f'{u}｜' + '｜'.join(g[u][x] for x in NINE) for u in NINE]
        out.append('')
        walk({k: v for k, v in d.items() if k not in ('象名九九表', '象名（读）九九表')}, 0, out)
    else:
        walk(d, 0, out)
    with open(path[:-5] + '.txt', 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')
    return len(out)


if __name__ == '__main__':
    for p in sorted(glob.glob(os.path.join(DATA, 'B047-*.json'))):
        print('wrote', os.path.basename(p)[:-5] + '.txt', render(p), '行')
