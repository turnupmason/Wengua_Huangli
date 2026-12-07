"""B089 卷十一 杂用类机读表自检：python -I check_j11_zayong.py <仓库根>
断言：干支合法、无重出、逐月表 12 月齐（缺月须在 que 说明）、月神 12 格、季神 4 格；
并按原文例题回验兀法、黄罗紫檀、桥梁立向、六壬上官、女命行嫁月、大杀白虎入中宫等推法。
"""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')

G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
zi = Z.index

def load(root):
    return json.load(open(os.path.join(root, 'docs', 'sources', 'data', 'B089-j11-zayong.json'), encoding='utf-8'))

def ok_list(name, xs):
    for x in xs:
        assert x in GZ, f'{name}: 非法干支 {x}'
    assert len(xs) == len(set(xs)), f'{name}: 重出 {[x for x in xs if xs.count(x) > 1]}'

def main(root):
    d = load(root)
    ys = d['yongshi']
    n_tab = 0
    for k, v in ys.items():
        for f in ('tongyong', 'tongyong2', 'tongquan', 'tianlong', 'diya', 'ji_ri', 'tugongbai', 'kaitang'):
            if f in v:
                ok_list(f'{k}.{f}', v[f]); n_tab += 1
        for f in ('yuebiao', 'ciji'):
            if f in v:
                for m, xs in v[f].items():
                    ok_list(f'{k}.{f}.{m}', xs)
        if 'yuebiao' in v:
            n_tab += 1
            ms = set(v['yuebiao']) | set(v.get('que', {}))
            assert ms == {str(i) for i in range(1, 13)}, f'{k}: 月份不齐 {sorted(ms)}'
        for a, b in v.get('qujian', []):
            assert a in GZ and b in GZ
    # 神煞表格数
    for k, v in d['shensha_yue'].items():
        assert len(v['vals']) == 12 and all(c in Z + G for c in v['vals']), k
    for k, v in d['shensha_ganzhi_yue'].items():
        assert len(v['vals']) == 12; ok_list(k, v['vals'])
    for k, v in d['shensha_ji'].items():
        assert len(v['vals']) == 4, k
    for k, v in d['shensha_ji_multi'].items():
        assert len(v['vals']) == 4, k
    for k, v in d['riji'].items():
        ok_list(k, v['vals'])
    sy = {k: ''.join(v['vals']) for k, v in d['shensha_yue'].items()}
    jian = [Z[(2 + m) % 12] for m in range(12)]
    rot = lambda off: ''.join(Z[(zi(j) + off) % 12] for j in jian)
    assert sy['建日'] == rot(0) and sy['月破'] == rot(6) and sy['闭日'] == rot(11) and sy['小耗'] == rot(5)
    assert sy['天喜'] == rot(8) and sy['生气'] == rot(10) and sy['土瘟'] == rot(2)
    assert sy['月厌'] == ''.join(Z[(10 - m) % 12] for m in range(12))
    assert sy['厌对'] == ''.join(Z[(zi(c) + 6) % 12] for c in sy['月厌'])
    assert sy['六合'] == ''.join(Z[(1 - zi(j)) % 12] for j in jian)
    for a, b in (('天罡', '河魁'),):
        assert all((zi(x) + 6) % 12 == zi(y) for x, y in zip(sy[a], sy[b]))
    # 正四废、九丑等字形
    assert len(d['changduan']['长星（原样逐月）'][0]) == 12 and len(d['changduan']['短星（原样逐月）'][0]) == 12

    dj = d['dingju']
    # 兀法：甲子生人、己卯年三月初九
    wu = dj['兀法']; H = wu['gong_huan']; li = wu['li']
    yp = (H.index('乾') + (GZ.index(li['yongnian']) - GZ.index(li['shengnian']))) % 6
    assert H[yp] == li['nianwei']
    mp = (yp - (li['yue'] - 1)) % 6            # 己卯阴年，逆行
    assert H[mp] == li['yuewei']
    assert H[(mp + li['ri'] - 1) % 6] == '巽' and H[(mp - (li['ri'] - 1)) % 6] == '坤'
    # 游神歌逐月日支
    order = '建除满平定执破危成收开闭'
    youshen = ''.join(Z[(zi(jian[m - 1]) + order.index(wu_)) % 12] for m, wu_ in ((int(k), v) for k, v in sorted(dj['游神歌']['jianchu'].items(), key=lambda x: int(x[0]))))
    assert youshen == '丑子亥戌酉申未午巳辰卯寅', youshen
    # 八天：30 日可查
    for g in ('子午卯酉月', '辰戌丑未月', '寅申巳亥月'):
        b = dj['八天'][g]; assert len(b['names']) == b['cycle']
    # 六壬：天盘 = 地 + (将 − 时)
    up = lambda jiang, shi, di: Z[(zi(di) + zi(jiang) - zi(shi)) % 12]
    assert up('亥', '寅', '巳') == '寅'                     # ¶9980 行年巳上见功曹
    assert up('辰', '未', '亥') == '申' and up('辰', '未', '子') == '酉'   # ¶9992 申酉加亥子
    # 福仓地户例：巳建加辰，除巳定申危亥开寅
    pos = lambda name: Z[(zi('辰') + order.index(name)) % 12]
    assert (pos('除'), pos('定'), pos('危'), pos('开')) == ('巳', '申', '亥', '寅')
    # 女命行嫁月：阳女 大利 b+1、b+7，小利 b+2、b+8；阴女 大利 b−1、b+5，小利 b−2、b+4（月建支→月数）
    mon = lambda z: (zi(z) - 2) % 12 + 1
    for pair, (dali, xiaoli) in dj['女命行嫁月']['dali_xiaoli'].items():
        b = zi(pair[0]); s = 1 if b % 2 == 0 else -1
        assert sorted([mon(Z[(b + s) % 12]), mon(Z[(b + s + 6) % 12])]) == sorted(dali), pair
        assert sorted([mon(Z[(b + 2 * s) % 12]), mon(Z[(b + 2 * s + 6) % 12])]) == sorted(xiaoli), pair
    # 与《协纪》卷三十六女命行嫁大利月表对照（大利、妨媒氏首子＝小利）
    XJ = {'子午': ([6, 12], [1, 7]), '丑未': ([5, 11], [4, 10]), '寅申': ([2, 8], [3, 9]), '卯酉': ([1, 7], [6, 12]), '辰戌': ([4, 10], [5, 11]), '巳亥': ([3, 9], [2, 8])}
    assert {k: tuple(v) for k, v in dj['女命行嫁月']['dali_xiaoli'].items()} == XJ
    # 大杀白虎入中宫：甲子起坎一，入中五
    dasha = [GZ[i] for i in range(60) if i % 9 == 4]
    assert sorted(dasha, key=GZ.index) == sorted(d['riji']['大杀白虎入中宫']['vals'], key=GZ.index)
    # 天狗四栏与《协纪》卷三十六天狗条（头＝月厌正位、尾＝厌对、背＝红鸾正位、腹＝天喜正位）
    XJG = {'头': '酉午卯子', '尾': '卯子酉午', '背': '子酉午卯', '腹': '午卯子酉'}
    cols = dj['天狗方']['cols_raw']
    for i, lab in enumerate(dj['天狗方']['cols_label_tuiding']):
        assert ''.join(cols[s][i] for s in '春夏秋冬') == XJG[lab], lab
    # 黄罗紫檀两例
    hl = dj['黄罗紫檀']; H12 = hl['huan12']; FG = hl['feigong']
    gong = {s: g for g, ss in hl['shan_gua'].items() for s in ss}
    star = lambda a, b: H12[(zi(b) - zi(a)) % 12]
    fly = lambda st, xiang: H12[(H12.index(st) + FG.index(gong[xiang[0]])) % 12]
    e1, e2 = hl['li']
    assert fly(star('辰', e1['yue']), '丁') == e1['yue_xing'] and star('辰', '午') == e1['nian_ru_zhong']
    assert fly(star(e1['yue'], e1['ri']), '丁') == e1['ri_xing']
    assert fly(star(e1['ri'], e1['shi']), '丁') == e1['shi_xing']
    assert fly(star(e2['nian'], e2['yue']), '坤') == e2['nian_xing']
    assert fly(star(e2['yue'], e2['ri']), '坤') == e2['yue_xing']
    assert fly(star(e2['ri'], e2['shi']), '坤') == e2['ri_xing']
    assert gong['乙'] == '坤' and len(gong) == 24
    # 桥梁立向例：午年子向金龙；三月（辰）酉日渡河
    ql = dj['桥梁立向']; Q = ql['huan12']
    base = lambda z: next(v[0] for k, v in ql['jia_dizhou'].items() if z in k)
    qstar = lambda b, z: Q[(zi(z) - zi(base(b))) % 12]
    assert qstar('午', '子') == '金龙' and qstar('辰', '酉') == '渡河'
    assert len(ql['jia_dizhou']) == 6 and len(set(''.join(ql['jia_dizhou']))) == 12
    # 谢土区间展开
    xt = sum(GZ.index(b) - GZ.index(a) + 1 for a, b in ys['谢土']['qujian'])
    assert xt == 36, xt
    # 伏断 12 支；食神禄 10 干
    assert len(dj['伏断']['zhi_xiu']) == 12 and len(dj['作灶食禄']['shishen_lu']) == 10
    # 净栏杀＝年支起建之执位
    assert dj['净栏杀等']['净栏杀_表'] == ''.join(Z[(i + 5) % 12] for i in range(12))
    for k in ('蚕官', '蚕室', '蚕命'):
        assert len(dj['蚕方'][k]) == 12
    print(f'通过：用事 {len(ys)} 项，吉日表 {n_tab} 组，月神 {len(d["shensha_yue"])} 行，定局 {len(dj)} 项；游神歌日支 {youshen}；大杀白虎 {"".join(dasha)}')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
