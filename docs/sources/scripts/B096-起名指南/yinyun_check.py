"""B096《起名指南》第十二章「姓名中的语音学」等 —— 姓名读音检查（只出提示，不打分）。

用法：
  python -X utf8 -I yinyun_check.py                         # 跑书中例子自检
  python -X utf8 -I yinyun_check.py 张湘江 zhang1 xiang1 jiang1 [--fu 2] [--gender 男|女]
拼音用数字调（1–4，轻声 5），按本调，不计变调。--fu 为姓的字数（复姓填 2）。
规则出处（PDF 页）：声调 p082–p083；声母 p083–p085；末字响亮 p085–p087；谐音 p087–p088；
叠名/单名重名 p081、「小」字头 p047–p048、常见姓配常用名 p076；男女有别 p067–p080（只提示，p070 作者说不可太绝对）。
"""
import json, pathlib, re, sys

DATA = pathlib.Path(__file__).resolve().parents[2] / 'data'
YY = json.loads((DATA / 'B096-yinyun.json').read_text(encoding='utf-8'))
NV = json.loads((DATA / 'B096-nannv.json').read_text(encoding='utf-8'))

INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's']
GNAME = {'zero': '零声母', 'zhchsh-zcs': 'zh ch sh／z c s'}
GROUP = {i: g for g, lst in YY['initial_groups'].items() for i in lst}  # f、r 书表未列，不归组
YW = {'yi': 'i', 'ya': 'ia', 'ye': 'ie', 'yao': 'iao', 'you': 'iou', 'yan': 'ian', 'yin': 'in', 'yang': 'iang',
      'ying': 'ing', 'yong': 'iong', 'yu': 'ü', 'yue': 'üe', 'yuan': 'üan', 'yun': 'ün', 'wu': 'u', 'wa': 'ua',
      'wo': 'uo', 'wai': 'uai', 'wei': 'uei', 'wan': 'uan', 'wen': 'uen', 'wang': 'uang', 'weng': 'ueng'}
RANK = {f: g['rank'] for g in YY['loud_finals'] for f in g['finals']}
BAD = YY['homophone_bad']
# 书 p076 点名的常见姓；p119 起「新百家姓」前列与之一致
COMMON_SURNAMES = set('王李张刘陈杨周黄赵')
MALE = NV['male_frequency']


def parse(syl):
    """'zhang1' -> (声母, 韵母(规范式), 声调)。"""
    m = re.fullmatch(r'([a-zü]+?)([1-5])', syl.lower().replace('v', 'ü'))
    assert m, f'拼音须带数字调：{syl}'
    s, tone = m.group(1), int(m.group(2))
    if s in YW or s[:1] in 'yw':
        return '', YW.get(s, s), tone
    ini = next((i for i in INITIALS if s.startswith(i)), '')
    fin = s[len(ini):]
    if ini in ('j', 'q', 'x') and fin.startswith('u'):
        fin = 'ü' + fin[1:]
    fin = {'ui': 'uei', 'un': 'uen', 'iu': 'iou'}.get(fin, fin)
    return ini, fin, tone


def rhyme_core(fin):
    """去掉介音 i/u/ü，看韵腹＋韵尾是否相近（张湘江：ang/iang/iang）。"""
    return fin[1:] if len(fin) > 1 and fin[0] in 'iuü' else fin


def check(hanzi, syls, fu=1, gender=None):
    P = [parse(s) for s in syls]
    assert len(P) == len(hanzi), '字数与拼音数不符'
    tones = [t for _, _, t in P]
    out = []
    # 1 声调（p082–p083）
    if len(set(tones)) == 1:
        same_rhyme = len({rhyme_core(f) for _, f, _ in P}) == 1
        out.append('声调：全名同调（平调型），读来费力单调' + ('；韵母又相同或相近，更拗口' if same_rhyme else ''))
    elif any(a == b for a, b in zip(tones[fu - 1:], tones[fu:])):  # 复姓内部两字是定的，不算
        out.append('声调：有相邻两字同调（部分抑扬型），尚可；最好三字异调或一、三同调')
    if fu == 2 and tones[0] == tones[1] and len(P) > 2 and tones[2] == tones[1]:
        out.append('声调：复姓两字同调，名的第一个字不要再与姓同调（p083）')
    # 2 声母（p083–p085）
    grp = [GROUP.get(i) for i, _, _ in P]
    for a in range(fu - 1, len(P) - 1):  # 复姓内部两字不算
        if grp[a] and grp[a] == grp[a + 1]:
            lvl = '韵母也相同，像绕口令' if P[a][1] == P[a + 1][1] else '韵母不同，稍好'
            out.append(f'声母：「{hanzi[a]}{hanzi[a + 1]}」声母同属 {GNAME.get(grp[a], grp[a])} 组，读来费力（{lvl}）')
    inis = {i for i, _, _ in P}
    if {'n', 'l'} <= inis:
        out.append('声母：同时用 n 与 l，不如只用其一（方言 n/l 不分）')
    if inis & {'zh', 'ch', 'sh'} and inis & {'z', 'c', 's'}:
        out.append('声母：翘舌 zh/ch/sh 与平舌 z/c/s 混用，不如只用一组')
    # 3 末字响亮（p085–p087）
    _, fin, t = P[-1]
    r = RANK.get(fin, 1)
    if r <= 1:
        out.append(f'末字：韵母 {fin} 不属书列响亮韵母，名字不够响亮')
    if t == 3:
        out.append('末字：上声（曲折调）响亮程度稍差')
    # 4 谐音（p087–p088）：只能对照词表
    if hanzi in BAD:
        out.append(f'谐音：易联想到「{BAD[hanzi]}」（贬义）')
    # 5 重名（p076、p081）
    given = hanzi[fu:]
    if len(given) == 2 and given[0] == given[1]:
        out.append('重名：叠名实际仍是单名，重名率高')
    elif len(given) == 1:
        out.append('重名：单名重名率高，宜多起双名')
    if len(given) > 1 and given[0] == '小':
        out.append('稳定性：「小」字开头适合作小名，不宜作大名（p047–p048）')
    if hanzi[:fu] in COMMON_SURNAMES and (given in MALE['top50_double'] or given in MALE['top50_single']):
        out.append(f'重名：常见姓配高频名「{given}」，最好回避')
    # 6 男女有别（p067–p080；只提示）
    if gender in ('男', '女'):
        other = '女' if gender == '男' else '男'
        hit = sorted({e['字'] for e in NV['chars'] if e['字'] in given and e['倾向'] == other})
        if hit:
            out.append(f'性别：{"、".join(hit)} 书中列为{other}名常用字（仅供参考，不可太绝对）')
    return out


def _selftest():
    def has(h, s):
        return any(s in x for x in h)
    h = check('张湘江', ['zhang1', 'xiang1', 'jiang1']); assert has(h, '平调型') and has(h, '更拗口'), h
    h = check('杨天丽', ['yang2', 'tian1', 'li4']); assert not has(h, '声调'), h
    h = check('东方闻樱', ['dong1', 'fang1', 'wen2', 'ying1'], fu=2); assert not has(h, '复姓') and not has(h, '声调'), h
    assert has(check('东方晶', ['dong1', 'fang1', 'jing1'], fu=2), '复姓')
    assert has(check('白宝平', ['bai2', 'bao3', 'ping2']), 'bpm 组')
    assert has(check('包宝茅', ['bao1', 'bao3', 'mao2']), '像绕口令')
    assert has(check('南乃兰', ['nan2', 'nai3', 'lan2']), 'n 与 l')
    assert not has(check('兰丽莲', ['lan2', 'li4', 'lian2']), 'n 与 l')
    assert has(check('孙存春', ['sun1', 'cun2', 'chun1']), '翘舌')
    assert not has(check('詹占山', ['zhan1', 'zhan4', 'shan1']), '翘舌')
    assert has(check('于刚', ['yu2', 'gang1']), '鱼缸')
    assert has(check('王建国', ['wang2', 'jian4', 'guo2']), '高频名')
    assert has(check('李莉莉', ['li3', 'li4', 'li4']), '叠名')
    assert has(check('李小娟', ['li3', 'xiao3', 'juan1']), '「小」字开头')
    assert has(check('某满', ['mou3', 'man3']), '上声') and not has(check('某漫', ['mou3', 'man4']), '上声')
    assert RANK['ang'] > RANK['an'] > RANK['en'] and RANK['ang'] > RANK['eng'] > RANK['en']
    print('自检通过：书中例子 15 组')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        _selftest()
    else:
        fu = int(a[a.index('--fu') + 1]) if '--fu' in a else 1
        g = a[a.index('--gender') + 1] if '--gender' in a else None
        pos = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] not in ('--fu', '--gender'))]
        for line in check(pos[0], pos[1:], fu, g) or ['未见书中所列问题']:
            print('-', line)
