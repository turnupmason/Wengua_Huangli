# 由 docs/sources/data/B088-geju.json 生成同名人读版 .txt（逐节逐条展开，不增删内容）。
# 运行（仓库根目录）：python3 -X utf8 -I "docs/sources/scripts/B088-子平真诠/make_geju_txt.py"
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[4]
src = ROOT / 'docs/sources/data/B088-geju.json'
d = json.loads(src.read_text(encoding='utf8'))
TITLE = {'source': '来源', 'pages': '页码（排印本 PDF）', 'note': '说明', 'canggan': '地支藏干', 'siku_wuxing': '四库五行', 'lu': '禄', 'lu_attest': '禄·依据',
         'yangren': '阳刃', 'yangren_attest': '阳刃·依据', 'changsheng_stages': '十二长生次序', 'changsheng_start': '十干长生起点', 'changsheng_note': '长生·说明',
         'gen_rule': '根的轻重', 'zhengge': '八正格（顺用／逆用、相神、成败、救应、取运分局）', 'zage_rule': '杂格（外格）总则', 'zage': '杂格十种',
         'zage_named_p013': '第二十一篇所举外格名', 'feige': '废格十五种', 'feige_note': '废格·说明', 'qihou': '配气候条文', 'qihou_note': '配气候·说明',
         'zixi': '子息', 'examples': '例命'}

K = {'gan': '藏干', 'attest': '依据', 'page': '页', 'pages': '页', 'note': '注', 'name': '格名', 'yueling': '月令', 'shunni': '顺逆', 'xi': '喜', 'ji': '忌',
     'xiangshen': '相神', 'cheng': '成', 'bai': '败', 'daiji': '带忌', 'jiuying': '救应', 'fenju': '取运分局', 'ju': '局', 'cond': '条件', 'yun': '运',
     'example': '例', 'example2': '例二', 'example_note': '例注', 'who': '命主', 'judge': '断', 'rule': '规则', 'heavy': '重根', 'light': '轻根', 'order': '比较',
     'yang_yin': '阴阳', 'not': '不算', 'zixing': '子星', 'stage_count': '长生位定子数', 'book': '书名', 'author': '著者', 'edition': '版本', 'ledger': '台账', 'tu': '本气（土）', 'ku': '所库', 'yuqi': '余气', 'example_weights': '示例权重（整理者设，原书无数字）'}


def flat(v):
    if isinstance(v, list):
        return '、'.join(flat(x) for x in v) if all(not isinstance(x, (dict, list)) for x in v) else None
    if isinstance(v, dict):
        return None
    return '' if v is None else str(v)


def emit(v, ind, out):
    if isinstance(v, dict):
        for k, x in v.items():
            f = flat(x)
            if f is not None:
                out.append(f'{"  " * ind}{K.get(k, k)}：{f}')
            else:
                out.append(f'{"  " * ind}{K.get(k, k)}：'); emit(x, ind + 1, out)
    elif isinstance(v, list):
        for i, x in enumerate(v, 1):
            f = flat(x)
            if f is not None:
                out.append(f'{"  " * ind}{i}. {f}')
            else:
                out.append(f'{"  " * ind}{i}.'); emit(x, ind + 1, out)
    else:
        out.append(f'{"  " * ind}{v}')


out = ['# B088《子平真诠》格局机读表人读版（机读版 B088-geju.json；生成脚本 docs/sources/scripts/B088-子平真诠/make_geju_txt.py）',
       '# AI 录入整理；创始人 2026-12-06 授权默认审定', '']
for k, v in d.items():
    out.append(f'## {TITLE.get(k, k)}')
    if k == 'examples':
        for e in v:
            out.append(f"  {e['page']}｜{e['who']}｜{e['bazi']}｜{e['ge']}｜{e['note']}" + ('' if e['test'] else '｜（不入取格自检）'))
    else:
        f = flat(v)
        out.append(f'  {f}') if f is not None else emit(v, 1, out)
    out.append('')
(ROOT / 'docs/sources/data/B088-geju.txt').write_text('\n'.join(out), encoding='utf8')
print('wrote B088-geju.txt', len(out), 'lines')
