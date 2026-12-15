"""B096《起名指南》合并表：把分在 5 份 JSON 里的「逐字、逐名」检查数据并成一份查找表，并自检。

用法：
  python -X utf8 -I merge_jiancha.py                # 生成 docs/sources/data/B096-jiancha-all.json 并自检
  python -X utf8 -I merge_jiancha.py 某姓名 [复姓字数]  # 生成后再逐字列出命中的标记（只出提示，不打分）
来源（原分段 JSON 保留不动）：
  B096-p001-p055-chongming.json（175000 人样本：男女高频 30 字、常用名、贬义字、俗字，p044–p050）
  B096-nannv.json（57 万人样本：男性双名、单名、用字前 50；男女用字倾向，p072–p080、p100–p101）
  B096-yitizi.json（第一批异体字整理表，p139–p157；1986、1988 已恢复的字不算淘汰）
  B096-jianhuazi.json（简化字总表第一表、第二表，p128–p137；只取简化字，不取 14 个简化偏旁）
  B096-baijiaxing.json（新百家姓 400 名，p119–p123）
"""
import json, pathlib, sys

DATA = pathlib.Path(__file__).resolve().parents[2] / 'data'
OUT = DATA / 'B096-jiancha-all.json'
L = lambda n: json.loads((DATA / f'B096-{n}.json').read_text(encoding='utf-8'))
C, N, Y, J, B = L('p001-p055-chongming'), L('nannv'), L('yitizi'), L('jianhuazi'), L('baijiaxing')
MF = N['male_frequency']

zi, ming = {}, {}
add = lambda d, k, tag: d.setdefault(k, []).append(tag)

for i, z in enumerate(C['top30_male_chars'], 1):
    add(zi, z, {'类': '重名·男性高频字（175000 人样本）', '名次': i, '页': 'p045'})
for i, z in enumerate(C['top30_female_chars'], 1):
    add(zi, z, {'类': '重名·女性高频字（175000 人样本）', '名次': i, '页': 'p045'})
for z in C['top6_chars_cover_10pct']:
    add(zi, z, {'类': '重名·6 个最高频人名字（覆盖 10%）', '页': 'p044'})
for i, z in enumerate(MF['top50_chars'], 1):
    add(zi, z, {'类': '重名·男性用字前 50（57 万人样本）', '名次': i, '页': 'p076'})
for z in C['derogatory_chars_in_sample']:
    add(zi, z, {'类': '字义·贬义不雅字（书举例）', '页': 'p050'})
for z in C['traditional_vulgar_chars_declining']:
    add(zi, z, {'类': '字义·传统俗字（新安县一乡 1989 年无人再用）', '页': 'p050'})
for e in N['chars']:
    add(zi, e['字'], {'类': '性别·用字倾向', '倾向': e['倾向'], '细类': e['类别'], '页': e['页']})

restored = set(Y['restored']['1986']['字']) | set(Y['restored']['1988']['字'])
for g in Y['groups']:
    for v in g['异体']:
        if v == '□':
            continue
        if v in restored:
            add(zi, v, {'类': '用字·异体字（已恢复为规范字，可用）', '正体': g['正体'], '页': f"p{g['页码']}"})
        else:
            add(zi, v, {'类': '用字·淘汰异体字', '正体': g['正体'], '页': f"p{g['页码']}",
                        '例外': '作姓可保留原字（p063、p138）'})
for e in J['entries']:
    if '偏旁' in e['表别']:
        continue
    for f in e['繁']:
        add(zi, f, {'类': '用字·繁体字（应用简化字）', '简': e['简'], '表别': e['表别'], '页': e['页']})

xing = {}
for e in B['entries']:
    if e['姓'] not in xing:
        xing[e['姓']] = {'名次': e['名次'], '页': e['页'], **({'注': e['注']} if '注' in e else {})}

for n_ in C['common_double_names']:
    add(ming, n_, {'类': '重名·常用双名（书举例）', '页': 'p045'})
for n_ in C['common_single_names']:
    add(ming, n_, {'类': '重名·常用单名（书举例）', '页': 'p045'})
for i, n_ in enumerate(MF['top50_double'], 1):
    add(ming, n_, {'类': '重名·男性双名前 50（57 万人样本）', '名次': i, '页': 'p075'})
for i, n_ in enumerate(MF['top50_single'], 1):
    add(ming, n_, {'类': '重名·男性单名前 50（57 万人样本）', '名次': i, '页': 'p075'})

D = {
    'source': {**C['source'], 'copyright': '现代著作，有版权。本表只合并书中列举的字、名、名次与国家文字规范表（事实），不录论述原文。'},
    'pages': 'PDF p044–p050、p072–p080、p100–p101、p119–p123、p128–p137、p139–p157',
    'stroke_basis': '不适用：本表不涉笔画',
    'note': '逐字、逐名查找表，供「起名检查」用。两个样本（175000 人、57 万人）排名不同，标签分开列。'
            '统计均为 1980 年代资料，异体、繁体表为 1955／1986 年规范，今用须换现行《通用规范汉字表》（2013）口径。',
    'zi': zi, 'ming': ming, 'xing': xing,
}
OUT.write_text(json.dumps(D, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')

# ---- 自检：分段表的每一项都进了合并表 ----
cnt = lambda d, k: sum(t['类'].startswith(k) for v in d.values() for t in v)
assert cnt(zi, '重名·男性高频字') == 30 and cnt(zi, '重名·女性高频字') == 30
assert cnt(zi, '重名·男性用字前 50') == 50 and cnt(zi, '重名·6 个') == 6
assert cnt(zi, '字义·贬义') == len(C['derogatory_chars_in_sample']) == 11
assert cnt(zi, '字义·传统俗字') == len(C['traditional_vulgar_chars_declining']) == 9
assert cnt(zi, '性别·') == len(N['chars']) == 182
n_var = sum(v != '□' for g in Y['groups'] for v in g['异体'])
assert cnt(zi, '用字·淘汰异体') + cnt(zi, '用字·异体字（已恢复') == n_var
assert all(t['类'] != '用字·淘汰异体字' for z in restored for t in zi.get(z, []))
assert cnt(zi, '用字·繁体') == sum(len(e['繁']) for e in J['entries'] if '偏旁' not in e['表别'])
assert not any(t['类'].startswith('用字·繁体') for t in zi['金']), '偏旁「钅〔金〕」不得混入'
assert len(xing) == B['distinct'] == 399 and xing['涂']['名次'] == 200 and '欧阳' in xing and '令狐' in xing
assert cnt(ming, '重名·常用双名') == 20 and cnt(ming, '重名·常用单名') == 20
assert cnt(ming, '重名·男性双名前 50') == 50 and cnt(ming, '重名·男性单名前 50') == 50
assert any(t['正体'] == '减' for t in zi['減'] if '正体' in t), '减〔減〕（p145，2026-12-07 看图更正）'
print(f'OK：字 {len(zi)} 个（标记 {sum(map(len, zi.values()))} 条）、名 {len(ming)} 个、姓 {len(xing)} 个 → {OUT.name}')

if len(sys.argv) > 1:
    name, fu = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1
    sur, given = name[:fu], name[fu:]
    print(f'姓「{sur}」：' + (f"新百家姓第 {xing[sur]['名次']} 位" if sur in xing else '不在新百家姓 400 名内'))
    for t in ming.get(given, []):
        print(f'名「{given}」：{t["类"]}' + (f'第 {t["名次"]} 位' if '名次' in t else '') + f'（{t["页"]}）')
    for z in name:
        for t in zi.get(z, []):
            if z in sur and t['类'] == '用字·淘汰异体字':
                print(f'「{z}」：异体字，但作姓可保留（p063、p138）')
            elif z in given or not t['类'].startswith(('重名', '性别')):
                extra = t.get('正体') or t.get('简') or t.get('倾向') or ''
                print(f'「{z}」：{t["类"]}' + (f'→{extra}' if extra else '') + f'（{t["页"]}）')
