"""B031 存疑 N06–N10 推算：卷五日晷影（全文行 190–196，机读表 docs/sources/data/B031-guiying.json）。
N06：易纬按冬至一丈三尺、每气损九寸六分推各气。
N07–N10：何承天、祖暅、今历三家，各以本家冬至、夏至晷长定纬度φ与黄赤交角ε（八尺表，L=80寸·tan(φ∓ε)），
按黄经每气 15° 求各气晷长，看前后对称两气中哪一个数与模型相近。只作取舍参考，不代替原文。
用法：python3 -X utf8 -P -E yiwu_part3_guiying.py <B031-guiying.json>"""
import json, math, sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))['rows']
qi = [r['气'] for r in rows]
# N06
yw = {r['气']: r['易纬_分'] for r in rows}
calc = [1300 - 96 * min(i, 24 - i) for i in range(24)]
bad = [(q, yw[q], c) for q, c in zip(qi, calc) if abs(yw[q] - c) > 0.01]
print('易纬推算不合：', bad)
assert bad == [('小暑', 240.0, 244)], bad
pairs = [(i, 24 - i) for i in range(1, 12)]
for fam in ('何承天', '祖暅', '今历'):
    v = [r[fam + '_分'] / 10 for r in rows]           # 寸
    a1, a2 = math.atan(v[0] / 80), math.atan(v[12] / 80)
    phi, eps = (a1 + a2) / 2, (a1 - a2) / 2
    model = [80 * math.tan(phi - math.asin(-math.sin(eps) * math.cos(math.radians(15 * i)))) for i in range(24)]
    print(f'{fam}: φ={math.degrees(phi):.2f}° ε={math.degrees(eps):.2f}°')
    for a, b in pairs:
        if abs(v[a] - v[b]) > 1e-9:
            print(f'  {qi[a]} {v[a]*10:.0f}分 / {qi[b]} {v[b]*10:.0f}分；模型 {model[a]*10:.0f}分；'
                  f'近者 {qi[a] if abs(v[a]-model[a]) < abs(v[b]-model[a]) else qi[b]}')

# 平气（冬至起每气 365.2422/24 日）下，日行有盈缩，前后对称两气黄经不对称，晷长本应略有差。
# 取近日点黄经约 257°（5–7 世纪）、e≈0.0175，解开普勒方程求各平气时刻日躔，再按各家 φ、ε 求晷长，
# 列「前气减后气」的应有差，与表中差比较：差同号、量级相近则不必改字；相差悬殊才是误字。
def lam_after_ws(days, peri=257.0, e=0.0175, Y=365.2422):
    # 冬至时平近点角
    def true_from_M(M):
        E = M
        for _ in range(30):
            E = M + e * math.sin(E)
        return 2 * math.atan2(math.sqrt(1 + e) * math.sin(E / 2), math.sqrt(1 - e) * math.cos(E / 2))
    # 冬至：真近点角 ν0 = 270-peri
    nu0 = math.radians(270 - peri)
    E0 = 2 * math.atan2(math.sqrt(1 - e) * math.sin(nu0 / 2), math.sqrt(1 + e) * math.cos(nu0 / 2))
    M0 = E0 - e * math.sin(E0)
    M = M0 + 2 * math.pi * days / Y
    return math.degrees(true_from_M(M)) - (270 - peri)       # 冬至后所行黄经度
print('— 平气下前后对称两气应有差（前减后，分） —')
for fam in ('何承天', '祖暅', '今历'):
    v = [r[fam + '_分'] / 10 for r in rows]
    a1, a2 = math.atan(v[0] / 80), math.atan(v[12] / 80)
    phi, eps = (a1 + a2) / 2, (a1 - a2) / 2
    L = lambda d: 800 * math.tan(phi - math.asin(-math.sin(eps) * math.cos(math.radians(d))))
    out = []
    for a, b in pairs:
        t = 365.2422 / 24 * a
        pred = L(lam_after_ws(t)) - L(-lam_after_ws(-t))
        tab = (v[a] - v[b]) * 10
        out.append(f'{qi[a]}/{qi[b]} 应差{pred:+.0f} 表差{tab:+.0f}')
    print(fam, '；'.join(out))

# 取舍：三家表绝大多数对称两气同数（表是按对称编的），不等者当有一边误。
# 以模型晷长为骨架，取该家相邻两气（前后各一气，取对称同数者）的「表值/模型值」比，线性内插到本气，得内插值，看哪一边近。
print('— 邻气比值内插取舍 —')
for fam in ('何承天', '祖暅', '今历'):
    v = [r[fam + '_分'] for r in rows]
    a1, a2 = math.atan(v[0] / 800), math.atan(v[12] / 800)
    phi, eps = (a1 + a2) / 2, (a1 - a2) / 2
    m = [800 * math.tan(phi - math.asin(-math.sin(eps) * math.cos(math.radians(15 * i)))) for i in range(24)]
    sym = lambda i: v[i] == v[(24 - i) % 24]
    for a, b in pairs:
        if v[a] == v[b]:
            continue
        lo, hi = a - 1, a + 1
        while not sym(lo): lo -= 1
        while not sym(hi): hi += 1
        r = v[lo] / m[lo] + (v[hi] / m[hi] - v[lo] / m[lo]) * (a - lo) / (hi - lo)
        est = m[a] * r
        pick = qi[a] if abs(v[a] - est) < abs(v[b] - est) else qi[b]
        print(f'{fam} {qi[a]}{v[a]:.0f}/{qi[b]}{v[b]:.0f} 内插{est:.0f}（据{qi[lo]}、{qi[hi]}）→ 近{pick}')
