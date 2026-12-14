# 格局判定（时家转盘一时），供 build_data.py 统计 1 080 盘出现次数、selfcheck.py 复核。条件照 B046 卷一「奇门四十格」（段 38–42）、
# 段 22 总赋、段 207 卷十一；B047 释义与歌注所补之说另列。只收「看盘即可判」者；要日干、年月干的格（岁月日格、伏干飞干、五不遇、玉女守门）不在此。
# AI 编写；创始人 2026-12-06 授权默认审定。
import qimen_core as Q

JI3 = '开休生'
XING = {'戊': 3, '己': 2, '庚': 8, '辛': 9, '壬': 4, '癸': 4}       # 六仪击刑（B046 段 38–39、207；B047 段 94）
MENPO = {'开': (3, 4), '惊': (3, 4), '休': (9,), '生': (1,), '死': (1,), '景': (6, 7), '伤': (2, 8), '杜': (2, 8)}  # 门克宫（B047 段 88）
DUI = {1: 9, 9: 1, 2: 8, 8: 2, 3: 7, 7: 3, 4: 6, 6: 4}


def _tg(h):
    return Q.xun_of(h) if h % 10 == 0 else Q.GAN[h % 10]


def _qmg(p, door, gan, cond=lambda q: True):
    return [q for q in Q.RING if p['men'].get(q) in door and gan in p['tian'][q][1] and cond(q)]


def preds():
    yi = lambda h: Q.xun_of(h)
    return {
        '龙回首': lambda p, h: [p['fu_at']] if p['di'][p['fu_at']] == '丙' else [],
        '鸟跌穴': lambda p, h: Q.over(p, '丙', yi(h)),
        '天遁（生丙临丁）': lambda p, h: _qmg(p, '生', '丙', lambda q: p['di'][q] == '丁'),
        '天遁（生丙临戊）': lambda p, h: _qmg(p, '生', '丙', lambda q: p['di'][q] == '戊'),
        '地遁': lambda p, h: _qmg(p, '开', '乙', lambda q: p['di'][q] == '己'),
        '人遁': lambda p, h: _qmg(p, '休', '丁', lambda q: p['shen'].get(q) == '阴'),
        '云遁': lambda p, h: _qmg(p, JI3, '乙', lambda q: p['di'][q] == '辛'),
        '风遁': lambda p, h: _qmg(p, JI3, '乙', lambda q: q == 4),
        '龙遁': lambda p, h: _qmg(p, '休', '乙', lambda q: q == 1),
        '虎遁': lambda p, h: _qmg(p, '休', '乙', lambda q: q == 8 and p['di'][q] == '辛'),
        '神遁': lambda p, h: _qmg(p, '休', '乙', lambda q: p['shen'].get(q) == '天'),
        '鬼遁': lambda p, h: _qmg(p, '杜', '乙', lambda q: p['shen'].get(q) == '地'),
        '龙逃走': lambda p, h: Q.over(p, '乙', '辛'),
        '虎猖狂': lambda p, h: Q.over(p, '辛', '乙'),
        '蛇夭矫': lambda p, h: Q.over(p, '癸', '丁'),
        '雀投江': lambda p, h: Q.over(p, '丁', '癸'),
        '三奇得使（天奇加地仪）': lambda p, h: sorted(set(Q.over(p, '乙', '辛') + Q.over(p, '乙', '己') + Q.over(p, '丙', '戊') + Q.over(p, '丙', '庚') + Q.over(p, '丁', '癸') + Q.over(p, '丁', '壬'))),
        '大格': lambda p, h: Q.over(p, '庚', '癸'),
        '刑格': lambda p, h: Q.over(p, '庚', '己'),
        '小格': lambda p, h: Q.over(p, '庚', '壬'),
        '时格': lambda p, h: Q.over(p, '庚', _tg(h)) if _tg(h) != '庚' else [],
        '奇格': lambda p, h: sorted(set(Q.over(p, '庚', '乙') + Q.over(p, '庚', '丙') + Q.over(p, '庚', '丁'))),
        '伏宫': lambda p, h: Q.over(p, '庚', yi(h)) if yi(h) != '庚' else [],
        '飞宫': lambda p, h: [p['fu_at']] if p['di'][p['fu_at']] == '庚' and yi(h) != '庚' else [],
        '太白入荧': lambda p, h: Q.over(p, '庚', '丙'),
        '火入金乡': lambda p, h: Q.over(p, '丙', '庚'),
        '伏吟': lambda p, h: [p['fu_at']] if p['fu_at'] == (2 if p['fu_src'] == 5 else p['fu_src']) else [],
        '反吟': lambda p, h: [p['fu_at']] if p['fu_at'] == DUI.get(2 if p['fu_src'] == 5 else p['fu_src']) else [],
        '三奇入墓（乙坤丙乾丁艮）': lambda p, h: sorted(set([q for q in Q.stem_at(p, '乙') if q == 2] + [q for q in Q.stem_at(p, '丙') if q == 6] + [q for q in Q.stem_at(p, '丁') if q == 8])),
        '六仪击刑': lambda p, h: [p['fu_at']] if p['fu_at'] == XING[yi(h)] else [],
        '门迫（六仪受制）': lambda p, h: [q for q in Q.RING if q in MENPO.get(p['men'].get(q), ())],
        '地罗遮蔽': lambda p, h: Q.over(p, '壬', _tg(h)) if _tg(h) != '壬' else [],
        '天网四张': lambda p, h: Q.over(p, '癸', _tg(h)) if _tg(h) != '癸' else [],
        '勃格（丙临时干）': lambda p, h: Q.over(p, '丙', _tg(h)) if _tg(h) != '丙' else [],
    }


def count_all(ji=2):
    """每格在阳、阴各 540 时中出现的时数。"""
    P = preds()
    out = {k: {'阳': 0, '阴': 0} for k in P}
    for yang in (True, False):
        for ju in range(1, 10):
            for h in range(60):
                p = Q.pan(yang, ju, h, ji)
                for k, f in P.items():
                    if f(p, h):
                        out[k]['阳' if yang else '阴'] += 1
    return out
