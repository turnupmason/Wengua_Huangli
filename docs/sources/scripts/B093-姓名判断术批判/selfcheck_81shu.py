"""B093 81 数表自检 + 五格算法用书中例题回验（PDF p145–p148、p172、p178）。

用法：python -X utf8 -I selfcheck_81shu.py [仓库根]
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
d = json.loads((ROOT / 'docs/sources/data/B093-81shu.json').read_text(encoding='utf-8'))
WX = d['wuxing_by_last_digit']


def wuge(surname, given):
    """书 p145 五格算法。surname/given：各字繁体笔画列表（已按书中偏旁还原）。"""
    s, g = list(surname), list(given)
    tian = s[0] + 1 if len(s) == 1 else sum(s)
    ren = s[-1] + g[0]
    di = g[0] + 1 if len(g) == 1 else sum(g)
    if len(s) == 1 and len(g) == 1:
        wai = 2
    elif len(s) == 1:
        wai = g[-1] + 1
    elif len(g) > 1:
        wai = s[0] + g[-1]
    else:
        wai = None  # 复姓单名：书未规定
    zong = sum(s) + sum(g)
    return dict(天格=tian, 人格=ren, 地格=di, 外格=wai, 总格=zong)


def wx(n):
    return WX[str(n % 10)]


def lookup(n):
    return n - 80 if n > 81 else n  # 书 p171–p172：超过 81 减 80


# 书中例题（笔画照书）
r = wuge([6], [4, 16])  # 朱元璋 p146
assert r == dict(天格=7, 人格=10, 地格=20, 外格=17, 总格=26), r
assert [wx(r[k]) for k in ('天格', '人格', '地格', '外格', '总格')] == ['金', '水', '水', '金', '土']
r = wuge([5, 10], [9, 6])  # 司馬相如 p146
assert r == dict(天格=15, 人格=19, 地格=15, 外格=11, 总格=30), r
assert [wx(r[k]) for k in ('天格', '人格', '地格', '外格', '总格')] == ['土', '水', '土', '木', '水']
assert wuge([4], [8, 7])['总格'] == 19  # 王政君 p148（政照书 8 画）
assert wuge([8], [9])['人格'] == 17  # 岳飛 p172
assert wuge([5], [5, 9])['人格'] == 10  # 史可法 p172
assert wuge([6], [13])['地格'] == 14  # 朱溫 p178
assert wuge([5], [8, 8])['地格'] == 16  # 白居易 p178
assert wuge([5, 10], [22, 11])['地格'] == 33  # 司馬穰苴 p178
assert wuge([4], [5])['外格'] == 2  # 单姓单名外格一律 2
assert lookup(93) == 13 and lookup(81) == 81 and lookup(82) == 2

# 表完整性
nums = d['numbers']
assert [x['数'] for x in nums][:81] == list(range(1, 82)), '1–81 不齐'
for x in nums:
    assert isinstance(x['数'], int) and x['数'] > 0
    assert x['倾向（整理者归纳）'] in (None, '偏吉', '偏凶', '吉凶参半')
    if 3 <= x['数'] <= 82:
        assert x['总格要点·男'] and x['总格要点·女'] and x['总格页'], x['数']
assert set(WX.values()) == set('金木水火土') and len(WX) == 10
listed = [n for s in d['renge_series'] for n in s['numbers']]
assert len(listed) == len(set(listed)), '人格系列重复列数'
assert sorted({s['series'] for s in d['renge_series']}) == list(range(1, 11)), '人格系列不齐'
assert sorted({s['series'] for s in d['dige_series']}) == list(range(1, 11)), '地格系列不齐'
dl = [n for s in d['dige_series'] for n in s['numbers']]
assert len(dl) == len(set(dl)), '地格系列重复列数'
for s in d['dige_series']:
    assert s['zinv'] and s['nan'] and s['nv'] and s['page'], s
for s in d['renge_series'] + d['dige_series']:
    assert all((n % 10 or 10) == s['series'] for n in s['numbers']), s
print('B093 81 数自检通过：', len(nums), '条；五格例题 9 组回验通过')
