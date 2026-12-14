# B047《御定奇门宝鉴》机读表构建：只调用 build_data.py 里的 B047 部分（不写 B046 文件，避免与 B046 代理互相覆盖）。
# 用法：python3 -X utf8 -P -E b047_build.py <御定奇门宝鉴.docx>
# 输出 docs/sources/data/B047-{shiyi,xiongshi,guiren,zhanguan,hunhe,lipan,yiwu}.json。
# 对共用数据的补改都在本文件与 b047_yiwu.py 里做（不改 build_data.py、lipan_data.py、yiwu_data.py）：
#   ① lipan_data.B047 有 6 条「疑误」编号错位一号（L47-05/09/10/22/25/26），此处改正；
#   ② 例盘引文逐段核对：引文按「……」切开，每截都须在该段原文中（巳已己视同，见 Y47-37；核不上即报错），结果写入「原文核对」；
#   ③ 混合百神「加中复奇」象名按 Y47-50 另给「象名（读）」；
#   ④ 战关背向：生神死神、干游干鲁另给「表（读）」（Y47-01、02、32、37）；专征赋旬始天地重解析成上中下旬表（原解析遇句号截断，亥卯未缺下旬）。
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, copy, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_data as BD
import lipan_data
import b047_yiwu

LIPAN_YIWU_FIX = {'L47-05': 'Y47-14', 'L47-09': 'Y47-15', 'L47-10': 'Y47-16', 'L47-22': 'Y47-19', 'L47-25': 'Y47-18', 'L47-26': 'Y47-17'}
HUNHE_READ = {('丁', '丙'): ('奇中复奇', 'Y47-50')}
# 象名前后带「格为／格名／名曰／之名」等引语、或断语首字粘连的，另给纯象名（不是疑误，原文仍在「象名」「原文」）
HUNHE_NAME = {('丁', '乙'): '人遁', ('己', '丙'): '孛师', ('己', '丁'): '奇入墓', ('己', '庚'): '刑格', ('庚', '丁'): '亭亭', ('庚', '己'): '刑格',
              ('庚', '庚'): '太白', ('庚', '壬'): '蛇格', ('庚', '癸'): '大刑格', ('辛', '己'): '刑狱格', ('壬', '乙'): '小蛇'}


def lipan_items(b):
    items = copy.deepcopy(lipan_data.B047)
    for it in items:
        if it['id'] in LIPAN_YIWU_FIX:
            it['疑误'] = LIPAN_YIWU_FIX[it['id']]
    return items


def norm(s):
    # 交付本巳、已、己互混（Y47-37），核对时视为同字
    return s.replace('巳', '己').replace('已', '己')


def check_quotes(b, obj):
    for r in obj['例盘']:
        para = norm(b.p(r['段']))
        parts = [x for x in r['引'].split('……') if x]
        miss = [x for x in parts if norm(x) not in para]
        assert not miss, (r['id'], miss)
        r['原文核对'] = f'引文 {len(parts)} 截均在段 {r["段"]} 原文中（b047_build.py 逐字核）'
    return obj


def fix_zhanguan(b, z):
    zg = z['战关背向']
    sheng = {('戌' if k == '戊' else k): dict(v) for k, v in zg['生神死神']['表（原文）'].items()}
    sheng['午']['生'] = '辰'
    zg['生神死神']['表（读）'] = sheng
    zg['生神死神']['读法'] = '「戊月」作戌月（Y47-32）；午月生丑作生辰（Y47-01）；生＝月建后二位，死＝生之对冲'
    you = {k: {kk: ('乾' if vv == '干' else vv) for kk, vv in v.items()} for k, v in zg['干游干鲁']['表（原文）'].items()}
    you['辰']['鲁'] = '艮'
    zg['干游干鲁']['表（读）'] = you
    zg['干游干鲁']['读法'] = '「干」即乾（Y47-37）；辰月鲁辰作鲁艮（Y47-02）；鲁＝游之对冲'
    txt = b.q(386, '元女经云', '下旬在南。')
    tab = {}
    for grp in ['寅午戍', '巳酉丑', '申子辰', '亥卯未']:
        seg = txt[txt.index(grp):]
        seg = seg[:seg.index('下旬')] + seg[seg.index('下旬'):].split('。')[0]
        tab['寅午戌' if grp == '寅午戍' else grp] = {x: re.search(x + '[^，。]*?在(.)', seg).group(1) for x in ('上旬', '中旬', '下旬')}
    z['专征赋']['旬始天地（玄女经）'] = {'原文': txt, '表': tab, '读法': '「寅午戍」作寅午戌（Y47-52）；左天右地者胜，背天地者一以当百'}
    return z


if __name__ == '__main__':
    b = BD.Book(sys.argv[1], '御定奇门宝鉴', 'B047')
    BD.dump('B047-shiyi.json', BD.b047_shiyi(b))
    BD.dump('B047-xiongshi.json', BD.b047_xiongshi(b))
    BD.dump('B047-guiren.json', BD.b047_guiren(b))
    BD.dump('B047-zhanguan.json', fix_zhanguan(b, BD.b047_zhanguan(b)))
    hh = BD.b047_hunhe(b)
    for r in hh['格']:
        k = (r['天盘'], r['地盘'])
        if k in HUNHE_READ:
            r['象名（读）'], r['疑误'] = HUNHE_READ[k]
        elif k in HUNHE_NAME:
            assert HUNHE_NAME[k][:2] in r['象名'], k
            r['象名（读）'] = HUNHE_NAME[k]
    hh['象名（读）九九表'] = {u: {d: next(r.get('象名（读）', r['象名']) for r in hh['格'] if r['天盘'] == u and r['地盘'] == d) for d in '甲乙丙丁己庚辛壬癸'} for u in '甲乙丙丁己庚辛壬癸'}
    BD.dump('B047-hunhe.json', hh)
    BD.dump('B047-lipan.json', check_quotes(b, BD.lipan(b, lipan_items(b), 'B047《御定奇门宝鉴》', lipan_data.CLAIMS)))
    BD.dump('B047-yiwu.json', BD.yiwu(b, b047_yiwu.rows(), 'B047《御定奇门宝鉴》'))
