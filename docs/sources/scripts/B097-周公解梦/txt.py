"""
B097《周公解梦》：由机读数据生成人读版与段覆盖表（不需要 docx）。
  python -X utf8 -I docs/sources/scripts/B097-周公解梦/txt.py
写：
  docs/sources/data/B097-zhougong.txt         全书逐条（门类、段号、原句、梦象｜断语｜吉凶）
  docs/sources/data/B097-zhougong-baihua.txt  断语白话表
  docs/sources/data/B097-zhougong-yiwu.txt    疑误逐条核定
  docs/sources/books/B097/fugai.md            docx 366 个有字段落逐段覆盖表（门类名／已录）
check.py 会重算这四份并比对，手改会被查出。AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json
from pathlib import Path

DOCS = Path(__file__).resolve().parents[3]
DATA = DOCS / 'sources/data'
CMD = 'python -X utf8 -I docs/sources/scripts/B097-周公解梦/txt.py'
HEAD = f'（由同名 .json 生成，勿手改；重生成：{CMD}）\nAI 录入整理；创始人 2026-12-06 授权默认审定。'
HEAD1 = HEAD.split('\n')[0]  # 原 JSON 的 note 已带审定标记时只用第一行


def load(name):
    return json.loads((DATA / name).read_text(encoding='utf-8'))


def zhougong_txt(d):
    es = d['entries']
    out = [f'B097《周公解梦》全书逐条，{len(es)} 条，{len(d["men"])} 门' + HEAD, '字段：序号　¶docx 段号　原句　｜梦象｜断语｜吉凶（吉凶按断语用字判，见 build.py）', '']
    for i, m in enumerate(d['men'], 1):
        g = [e for e in es if e['men'] == m['name']]
        out.append(f"【{i}. {m['name']}】{len(g)} 条" + (f"（{m['note']}）" if m.get('note') else f"（门类名在 ¶{m['line']}）"))
        out += [f"{es.index(e) + 1:04d}　¶{e['line']}　{e['ju']}　｜{e['xiang']}｜{e['duan']}｜{e['jx']}" for e in g]
        out.append('')
    return '\n'.join(out)


def baihua_txt(b):
    out = [f'B097《周公解梦》断语白话表，{len(b["baihua"])} 条' + HEAD1, b['note'], '决定：' + b['decision'], '格式：断语键　→　白话', '']
    out += [f'{k}　→　{v}' for k, v in b['baihua'].items()]
    return '\n'.join(out) + '\n'


def yiwu_txt(y):
    out = [f'B097《周公解梦》疑误逐条核定，{len(y["items"])} 条' + HEAD1, y['note'], '']
    for n, it in enumerate(y['items'], 1):
        out.append(f"{n:02d}. {it['ju']}（¶{it['line']}）　存疑：{it['zi']}" + (f"　校读：{it['du']}" if it['du'] else '') + f"　结论：{it['jielun']}")
        if it['lingshu']:
            out.append(f"    解梦灵书：{it['lingshu']}（PDF {it['ye']}）")
        out.append(f"    说明：{it['shuoming']}")
        out.append(f"    App 现行：{it['app']}" + (f"；建议：{it['jianyi']}" if it['jianyi'] else ''))
    return '\n'.join(out) + '\n'


def fugai_md(d):
    heads = {m['line']: m['name'] for m in d['men'][1:]}
    by = {}
    for e in d['entries']:
        by.setdefault(e['line'], []).append(e['ju'])
    n = max([*heads, *by])
    rows = [f'| ¶{i} | ' + (f'门类名 | {heads[i]} | 0 |' if i in heads else f"已录 | {'　'.join(by[i])} | {len(by[i])} |" if i in by else '漏 | | 0 |') for i in range(1, n + 1)]
    return '\n'.join([
        '# B097《周公解梦》逐段覆盖表',
        '',
        f'> 由 `docs/sources/data/B097-zhougong.json` 生成（`{CMD}`），勿手改；`check.py <docx>` 另对 docx 逐段核过。AI 录入整理；创始人 2026-12-06 授权默认审定。',
        f'> docx `word/document.xml` 共 {n + 1} 个 `<w:p>`：有字段落 {n} 个，另有文末 1 个空段（Word 文末段落标记，无字，`check.py` 核过中间无空段）；门类名 {len(heads)} 段，条目段 {len(by)} 段，共 {len(d["entries"])} 条；漏段 {n - len(heads) - len(by)}。',
        '',
        '| 段 | 状态 | 内容（条目以全角空格隔开） | 条数 |',
        '|---|---|---|---|',
        *rows,
        '',
    ])


def outputs():
    d = load('B097-zhougong.json')
    return {
        DATA / 'B097-zhougong.txt': zhougong_txt(d),
        DATA / 'B097-zhougong-baihua.txt': baihua_txt(load('B097-zhougong-baihua.json')),
        DATA / 'B097-zhougong-yiwu.txt': yiwu_txt(load('B097-zhougong-yiwu.json')),
        DOCS / 'sources/books/B097/fugai.md': fugai_md(d),
    }


if __name__ == '__main__':
    for p, t in outputs().items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(t, encoding='utf-8')
        print('写', p.relative_to(DOCS.parent), len(t.splitlines()), '行')
    # 盘点第五节的表（抄进 books/B097.md）
    for it in load('B097-zhougong-yiwu.json')['items']:
        lin = f"{it['lingshu']}（{it['ye']}）" if it['lingshu'] else '无此句'
        print(f"| {it['ju']}（¶{it['line']}） | {it['zi']} | {it['du'] or '—'} | {it['jielun']} | {lin} | {it['app']} | {it['jianyi'] or '维持'} |")
