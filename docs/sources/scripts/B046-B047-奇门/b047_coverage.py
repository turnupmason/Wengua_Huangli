# B047 逐段覆盖表（STANDARD S2）：docx 471 段逐段标部分、小节、状态、去向（知识库节号＋引用该段的机读表），核总数、漏段 0。
# 用法：python3 -X utf8 -P -E b047_coverage.py <御定奇门宝鉴.docx>   → 写 docs/sources/data/B047-duan.json（.txt 由 b047_txt.py 出）
# 段号口径同 extract.py（正文 <w:p> 次序，1 起，空段也计）。AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, json, re, glob
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_data as BD

KB = 'docs/knowledge/qimen/B047-御定奇门宝鉴.md'
# 部分：(起段, 止段, 名, 知识库节)
PARTS = [(1, 11, '卷首目录', '覆盖清单'), (12, 22, '奇门源流', '一、十.1'), (23, 27, '遁甲总论', '一'), (28, 38, '凡例', '十.2'),
         (39, 164, '释义四十四则', '二'), (165, 274, '注释烟波钓叟歌', '三、四、十.3'), (275, 378, '遁甲隐公歌（原注）', '五、九.10、十.4'),
         (379, 380, '汉阴居士歌', '五'), (381, 382, '神机赋', '五'), (383, 384, '指迷赋摘', '五'), (385, 386, '专征赋摘', '五、九.11'),
         (387, 470, '混合百神', '六、十.5'), (471, 471, '（文末空段）', '—')]
# 释义各则在知识库「九、逐条补录」另有展开的
SHIYI_MORE = {'辨三氏奇门': '九.1', '释直符直使': '九.2', '释虚中合宫': '九.3', '释三甲': '九.4', '释天网': '九.5', '释天将阴阳干支所属': '九.6',
              '释气应': '九.7', '释庚丙同刑异破': '九.8', '释出军运筹': '九.9', '释止宿闭戊': '九.9', '释八卦分八节': '一'}


HEADS = set(range(1, 13)) | {23, 28, 39, 165, 275, 379, 381, 383, 385, 387}   # 卷首目录与各篇篇名


def cited(root):
    """各 B047-*.json 中「段」字段引到的段号 → 文件名集合。"""
    out = {}
    for f in sorted(glob.glob(os.path.join(root, 'docs/sources/data/B047-*.json'))):
        name = os.path.basename(f)
        if name == 'B047-duan.json':
            continue
        def walk(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k == '段':
                        nums = v if isinstance(v, list) else [v]
                        if isinstance(v, list) and len(v) == 2 and k == '段' and v[1] - v[0] > 1 and name in ('B047-shiyi.json', 'B047-hunhe.json'):
                            nums = range(v[0], v[1] + 1)
                        for n in nums:
                            if isinstance(n, int) and n > 0:
                                out.setdefault(n, set()).add(name)
                    else:
                        walk(v)
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        walk(json.load(open(f, encoding='utf-8')))
    return out


def main():
    b = BD.Book(sys.argv[1], '御定奇门宝鉴', 'B047')
    root = BD.ROOT
    shiyi = json.load(open(os.path.join(root, 'docs/sources/data/B047-shiyi.json'), encoding='utf-8'))['释义']
    ze = {}
    for r in shiyi:
        for n in range(r['段'][0], r['段'][1] + 1):
            ze[n] = (r['序'], r['则'])
    cite = cited(root)
    rows = []
    for n, t in enumerate(b.t, 1):
        part = next(p for p in PARTS if p[0] <= n <= p[1])
        sec = part[3]
        sub = ''
        if n in ze:
            sub = f'释义 {ze[n][0]}「{ze[n][1]}」'
            sec = f'二#{ze[n][0]}' + (('、' + SHIYI_MORE[ze[n][1]]) if ze[n][1] in SHIYI_MORE else '')
        elif part[2] == '混合百神' and 389 <= n <= 469:
            m = re.match(r'\s*六(.)(?:加|交)(.)', t)
            sub = f'六{m.group(1)}加{"辛" if m.group(2) == "卒" else m.group(2)}'
        state = '空段' if not t.strip() else ('标题' if (n in HEADS or re.fullmatch(r'\s*【.+】\s*', t)) else '已录')
        rows.append({'段': n, '字数': len(t), '部分': part[2], '小节': sub, '状态': state,
                     '去向': ('—' if state == '空段' else f'{KB} {sec}'), '机读表': sorted(cite.get(n, []))})
    assert len(rows) == b.meta['paras'] == 471
    tally = {}
    for r in rows:
        tally[r['状态']] = tally.get(r['状态'], 0) + 1
    miss = [r['段'] for r in rows if r['状态'] == '已录' and r['去向'] == '—']
    assert not miss
    parts = [{'部分': p[2], '段': [p[0], p[1]], '段数': p[1] - p[0] + 1, '字数': sum(r['字数'] for r in rows if p[0] <= r['段'] <= p[1]), '知识库': p[3]} for p in PARTS]
    assert sum(p['段数'] for p in parts) == 471
    obj = {'说明': 'B047《御定奇门宝鉴》逐段覆盖表（STANDARD S2）：交付本 docx 471 段逐段登记部分、小节（释义则名／混合百神格名）、状态与去向；'
                 '「机读表」为在「段」字段引到本段的 data/B047-*.json。状态：已录＝正文已读并收入知识库（及机读表）；标题＝篇名／则名；空段＝无文字。',
           '来源': b.src(), '段数': len(rows), '状态计数': tally, '漏段': miss, '字数合计': sum(r['字数'] for r in rows), '分部': parts, '逐段': rows, '状态': BD.STATUS}
    BD.dump('B047-duan.json', obj)
    print(json.dumps({'段数': len(rows), '状态计数': tally, '漏段': len(miss), '字数': obj['字数合计'],
                      '有机读表引用的段': sum(1 for r in rows if r['机读表'])}, ensure_ascii=False))


if __name__ == '__main__':
    main()
