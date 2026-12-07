"""B093《姓名判断术批判》五格完整表：合并 B093-81shu.json（总格、人格、地格）与 B093-sancai.json（外格、成功运、基础运）
→ docs/sources/data/B093-wuge-full.json，并自检。原分段 JSON 保留不动。

用法：先跑 make_81shu.py、sancai_p181.py，再 python -X utf8 -I build_wuge_full.py [仓库根]
每个数 1–82 一行：格数五行、总格要点（男女）、人格系列与类型、地格系列、外格分组；另附成功运 25、基础运 25、
三才拼合 125（书中无三才合判）、人格为我生克 37 条。书未列的数照实标 null，不补。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
S81 = json.loads((DATA / 'B093-81shu.json').read_text(encoding='utf-8'))
SC = json.loads((DATA / 'B093-sancai.json').read_text(encoding='utf-8'))
WX = S81['wuxing_by_last_digit']


def pick(groups, n, key):
    """书列了这个数 → 返回该组；没列但该个位系列只有一组 → 返回该组并标「按个位归」；系列分两组而书未列 → None。"""
    hit = [g for g in groups if n in g[key]]
    if hit:
        return hit[0], True
    same = [g for g in groups if all((m % 10 or 10) == (n % 10 or 10) for m in g[key])]
    return (same[0], False) if len(same) == 1 else (None, False)


def row(n):
    z = S81['numbers'][n - 1]
    assert z['数'] == n
    r, r_listed = pick(S81['renge_series'], n, 'numbers')
    d, d_listed = pick(S81['dige_series'], n, 'numbers')
    w = next((g for g in SC['waige_p184'] if n in g['nums']), None)
    return {
        '数': n,
        '格数五行': WX[str(n % 10)],
        '总格': {'倾向（整理者归纳）': z['倾向（整理者归纳）'], '男': z['总格要点·男'], '女': z['总格要点·女'], '页': z['总格页']},
        '人格': None if r is None else {
            '系列': r['series'], '类型': r['type'], '书列此数': r_listed, '基本': r['base'],
            '总格吉时': r['zong_ji'], '总格凶时': r['zong_xiong'], '页': r['page']},
        '地格': None if d is None else {
            '系列': d['series'], '书列此数': d_listed, '子女': d['zinv'], '男': d['nan'], '女': d['nv'], '页': d['page']},
        '外格': None if w is None else {'倾向（整理者归纳）': w['jx'], '要点': w['kw'], '页': f"p{w['page']}"},
    }


def build():
    rows = [row(n) for n in range(1, 83)]
    return {
        'source': {'书名': '姓名判断术批判', '著者': '碧耕耘编著', '台账': 'B093',
                   '版权': '现代著作，有版权；数与五行为事实，要点均为整理者自拟关键词，不录书中判语原文'},
        'pages': 'PDF p145–p196（书页 140–191）：五格算法 p145–p147，总格 p148–p172，人格 p172–p178，地格 p178–p183，外格 p183–p187，生克 p187–p196',
        'stroke_basis': S81['stroke_basis'],
        'wuxing_by_last_digit': WX,
        'wrap_rule': S81['wrap_rule'],
        'formula': {'天格': '单姓＝姓＋1；复姓＝姓各字和', '人格': '姓末字＋名首字', '地格': '单名＝名＋1；复名＝名各字和',
                    '外格': '单姓单名＝2；单姓复名＝名末字＋1；复姓复名＝姓首字＋名末字；复姓单名＝姓首字＋名（p183，p145 未列）',
                    '总格': '全部字笔画和', '页': 'p145、p183'},
        'note': ('书中各数不标吉凶等级；「倾向」是整理者归纳。总格判语从 3 画起（1、2 无）；82 画另有判语，与「82 同 2」规则矛盾，照书两存。'
                 '人格、地格书只列到 50 余：书未列的数，若该个位系列只有一组则按个位归入（书列此数＝false）；6、9 两系列书分两组，未列之数子类书未定，标 null。'
                 '外格书只列到 52，未列的数（含 1）标 null。书中无天格单独判语，无天人地三格合判（sancai_125 的「书中三才合判」全为 null）。'),
        'numbers': rows,
        'chenggong_tian_ren': SC['chenggong_tian_ren'],
        'jichu_ren_di': SC['jichu_ren_di'],
        'sancai_125': SC['sancai_125'],
        'renge_relations': SC['renge_relations_p193'],
    }


def check(d):
    nums = d['numbers']
    assert [x['数'] for x in nums] == list(range(1, 83)), '1–82 不齐'
    assert set(WX.values()) == set('金木水火土')
    for x in nums:
        assert x['格数五行'] in '金木水火土'
        if x['数'] >= 3:
            assert x['总格']['男'] and x['总格']['女'] and x['总格']['页'], x['数']
        if x['人格'] is not None:
            assert x['人格']['系列'] == (x['数'] % 10 or 10)
    # 书列的人格、地格、外格之数，每个都要落到唯一一组
    for key, groups in (('人格', S81['renge_series']), ('地格', S81['dige_series'])):
        for g in groups:
            for n in g['numbers']:
                assert nums[n - 1][key] and nums[n - 1][key]['书列此数'], (key, n)
    wl = [n for g in SC['waige_p184'] for n in g['nums']]
    assert len(wl) == len(set(wl)) and all(nums[n - 1]['外格'] for n in wl)
    assert sorted({x['人格']['系列'] for x in nums if x['人格']}) == list(range(1, 11))
    assert sorted({x['地格']['系列'] for x in nums if x['地格']}) == list(range(1, 11))
    assert len(d['chenggong_tian_ren']) == 25 and len(d['jichu_ren_di']) == 25 and len(d['sancai_125']) == 125
    assert len({c['pair'] for c in d['chenggong_tian_ren']}) == 25 and len({c['pair'] for c in d['jichu_ren_di']}) == 25
    assert sum(len(v) for v in d['renge_relations'].values()) == 37
    # 书例：朱元璋 人格 10（空虚型）、总格 26 土（p146、p155、p177）；史可法 外格 9（凶组，p183、p186）
    assert nums[9]['人格']['类型'] == '空虚型' and nums[25]['格数五行'] == '土' and nums[25]['总格']['页'] == 'p155'
    assert nums[8]['外格']['倾向（整理者归纳）'] == '凶'
    assert nums[55]['人格'] is None and nums[58]['地格'] is None  # 56、59：6、9 系列子类书未定
    return sum(x['人格'] is not None for x in nums), sum(x['地格'] is not None for x in nums), sum(x['外格'] is not None for x in nums)


if __name__ == '__main__':
    data = build()
    r, di, w = check(data)
    (DATA / 'B093-wuge-full.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'B093-wuge-full：1–82 共 82 行；人格有判 {r}、地格有判 {di}、外格有判 {w}（其余书未列/子类未定）；'
          '成功运 25、基础运 25、三才拼合 125、人格生克 37 → 自检通过')
