# B051 自检：六元正纪逐年表互核。
# 1) B051-liuyuan-huashu.json（段 409–468 三十组年）：年干推中运太少与五行、年支推司天在泉；
#    不及之年胜复、灾宫按中运；中运化数合段 470「太過者其數成，不及者其數生，土常以生也」；
#    与 B051-yunqi-60.json 的 dayun/sitian/zaiquan/xieqihua/zhenghua_text 逐年互核。
# 2) B051-liuyuan-nianbiao.json（段 335–405）：同样推司天、中运、在泉，五步运与 yunqi-60 wubuyun_text 互核。
# 用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B051-黄帝内经素问/check_liuyuan_huashu.py
import json, os, sys
D = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
ld = lambda n: json.load(open(os.path.join(D, n), encoding='utf8'))
Y = {r['ganzhi']: r for r in ld('B051-yunqi-60.json')['years']}
HS, NB = ld('B051-liuyuan-huashu.json')['rows'], ld('B051-liuyuan-nianbiao.json')['rows']
YUN = dict(zip('甲乙丙丁戊己庚辛壬癸', '土金水木火土金水木火'))
YIN = dict(zip('木火土金水', '角徵宮商羽'))
TAI = lambda g: '太' if g in '甲丙戊庚壬' else '少'
SI = {'子': '少陰火', '午': '少陰火', '丑': '太陰土', '未': '太陰土', '寅': '少陽相火', '申': '少陽相火',
      '卯': '陽明金', '酉': '陽明金', '辰': '太陽水', '戌': '太陽水', '巳': '厥陰木', '亥': '厥陰木'}
ZQ = {'子': '陽明金', '午': '陽明金', '丑': '太陽水', '未': '太陽水', '寅': '厥陰木', '申': '厥陰木',
      '卯': '少陰火', '酉': '少陰火', '辰': '太陰土', '戌': '太陰土', '巳': '少陽相火', '亥': '少陽相火'}
SHENGFU = {'木': '清化熱化', '火': '寒化雨化', '土': '風化清化', '金': '熱化寒化', '水': '雨化風化'}
ZAI = {'木': '三', '火': '九', '土': '五', '金': '七', '水': '一'}
NUM = {'木': ('八', '三'), '火': ('七', '二'), '土': ('五', '五'), '金': ('九', '四'), '水': ('六', '一')}
HUA = {'風': '木', '熱': '火', '火': '火', '濕': '土', '雨': '土', '清': '金', '燥': '金', '寒': '水'}
CN = dict(zip('一二三四五六七八九', range(1, 10)))
bad = []
def ok(c, msg):
    if not c: bad.append(msg)
seen = set()
for r in HS:
    for gz in r['年']:
        g, z = gz
        seen.add(gz); wx = YUN[g]; t = TAI(g)
        ok(r['中（運）'] == t + YIN[wx] + wx + '運', f'{gz} 中運 {r["中（運）"]}')
        ok(r['上（司天）'] == SI[z], f'{gz} 司天 {r["上（司天）"]}')
        ok(r['下（在泉）'] == ZQ[z], f'{gz} 在泉 {r["下（在泉）"]}')
        y = Y[gz]
        ok(y['dayun']['yin'] == t + YIN[wx] and y['dayun']['wuxing'] == wx, f'{gz} yunqi-60 dayun')
        ok(y['sitian'][:2] == SI[z][:2] and y['zaiquan'][:2] == ZQ[z][:2], f'{gz} yunqi-60 司天在泉')
        ok(y['zhenghua_text'] == r['正化'], f'{gz} 正化 {r["正化"]} ≠ yunqi-60 {y["zhenghua_text"]}')
        if t == '少':
            ok(r['邪氣化（勝復同）'] == SHENGFU[wx] and r['災宮'] == ZAI[wx], f'{gz} 勝復災宮')
            ok(y['xieqihua'] == {'shengfu': SHENGFU[wx], 'zaigong': CN[ZAI[wx]]}, f'{gz} yunqi-60 xieqihua')
        else:
            ok(not r['邪氣化（勝復同）'] and not r['災宮'] and y['xieqihua'] is None, f'{gz} 太過不應有勝復')
        want = NUM[wx][0 if t == '太' else 1]
        ok(any(HUA[h[0]] == wx and h[-1] == want for h in r['正化']), f'{gz} 中運化數應為 {want}')
ok(len(seen) == 60, f'化數表年數 {len(seen)}')
# 上下藥食宜：少陰、少陽在上在下均鹹寒，陽明司天苦小溫，厥陰司天辛涼（原文三十組一律）
for r in HS:
    if r['上（司天）'] in ('少陰火', '少陽相火'): ok(r['藥食宜上'] == '鹹寒', f'{r["年"]} 上藥食')
    if r['上（司天）'] == '陽明金': ok(r['藥食宜上'] == '苦小溫', f'{r["年"]} 上藥食')
    if r['上（司天）'] == '厥陰木': ok(r['藥食宜上'] == '辛涼', f'{r["年"]} 上藥食')
    if r['下（在泉）'] in ('少陰火', '少陽相火'): ok(r['藥食宜下'] == '鹹寒', f'{r["年"]} 下藥食')
seen = set(); wbdiff = []
for r in NB:
    sit = '厥陰' if r['司天'] == '厥明' else r['司天']  # 段 398「厥明」為誤字
    for gz in r['年']:
        g, z = gz; seen.add(gz); wx = YUN[g]
        ok(r['中運'] == TAI(g) + YIN[wx], f'{gz} 年表中運')
        ok(sit == SI[z][:2] and r['在泉'] == ZQ[z][:2], f'{gz} 年表司天在泉')
        if Y[gz]['wubuyun_text'].split() != r['五步運'].split(): wbdiff.append(gz)
        ok(bool(r['勝復同']) == (TAI(g) == '少'), f'{gz} 年表勝復')
        ok(bool(r['其化']) == (TAI(g) == '太'), f'{gz} 年表其化')
ok(len(seen) == 60, f'年表年數 {len(seen)}')
ok(not wbdiff, f'五步運與 yunqi-60 不同：{wbdiff}')
# 主運：角起羽終、太少相間；以中運太少為錨
for r in NB:
    steps = [s.split('（')[0] for s in r['五步運'].split()]
    ok(steps[0] == r['中運'], f'{r["年"]} 客運初運應為中運')
    order = [s[1] for s in steps]
    k = order.index('角'); zhu = steps[k:] + steps[:k]
    ok([s[1] for s in zhu] == list('角徵宮商羽'), f'{r["年"]} 主運次序')
    ok(all(zhu[i][0] != zhu[i + 1][0] for i in range(4)), f'{r["年"]} 太少相間')
    ok('（終）' in r['五步運'], f'{r["年"]} 標終')
    if '（初' not in r['五步運']: print(f'提示：{r["年"]} 五步運未標「（初）」（段 {r["段"][-1]}，見疑誤表）')
for b in bad: print('不合：', b)
print(f'化數表 {len(HS)} 組、年表 {len(NB)} 組，不合 {len(bad)}')
sys.exit(1 if bad else 0)
