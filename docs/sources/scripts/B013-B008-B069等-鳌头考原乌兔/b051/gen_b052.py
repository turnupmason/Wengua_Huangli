# 从《备急千金要方》卷二十九「太医针灸宜忌第七」抽表，输出 JSON（原字照录）。
import re, json, sys
sys.stdout.reconfigure(encoding='utf-8')
SRC, OUTDIR = sys.argv[1], sys.argv[2]
L = open(SRC, encoding='utf8').read().split('\n')
def line(n): return L[n-1].split('\t', 1)[1]
S = '　'
STAMP = 'AI 錄入整理；創始人 2026-12-06 授權默認審定。只作文化資料，不作醫療建議。'
SRCNOTE = 'B052《備急千金要方》卷二十九「太醫針灸宜忌第七」（創始人交付本 備急千金要方.docx；行號=文檔段落 1 起算）'
assert line(13091).startswith('太醫針灸宜忌')

# 月旁通
months = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
assert line(13094).split('：')[1].split(S) == months
yuebiao = []
for n in range(13095, 13102):
    name, rest = line(n).split('：', 1)
    m = re.match('(.*?)（(.*)）$', rest)
    vals = m.group(1).split(S); assert len(vals) == 12, (n, vals)
    yuebiao.append({'name': name, 'by_month': dict(zip(months, vals)), 'note': m.group(2), 'line': n})
s = line(13149); assert s.startswith('又：正月')
wu = re.findall('(正|十一|十二|[二三四五六七八九十])月(.)', s)
yuebiao.append({'name': '（無題，「又」字起）', 'by_month': {a: b for a, b in wu}, 'note': '原文無神名與吉凶注；與通行「月殺（月煞）」正丑二戌三未四辰同', 'line': 13149})
nian = line(13104).split('：')[1].split(S); tian = line(13105).split('：')[1].split(S)
assert len(nian) == len(tian) == 12
yueji = {
    'title': '《千金》太醫針灸宜忌：月忌、行年天醫、日忌', 'source': SRCNOTE, 'status': STAMP,
    'char_note': '原文「丑」多作「醜」，照錄。',
    'yue_pangtong': yuebiao,
    'yue_pangtong_note': line(13102),
    'xingnian_tianyi': {'line': 13105, 'by_year_branch': dict(zip(nian, tian))},
    'tianyi_fa': [
        {'name': '求歲天醫法', 'text': line(13107), 'line': 13107},
        {'name': '求月天醫法', 'text': line(13109), 'line': 13109},
        {'name': '推避病法', 'text': line(13111), 'line': 13111},
        {'name': '推治病法', 'text': line(13112).split('：', 1)[1], 'line': 13112}],
    'huanshi_fa': {'line': 13114, 'branches': line(13114).split('（')[0].split(S), 'note': '鬼所在喚師凶'},
    'xingnian_yiji': {'line': 13092, 'rule': '五行命人，行年在本行，則不宜對應之法（木命不宜針、火命不宜汗、土命不宜吐、金命不宜灸、水命不宜下），並不宜服本色藥', 'note': '「行年在木」等如何由行年推五行，原文未說'},
    'riji': {
        'line': 13151,
        'monthly_days': [6, 15, 18, 22, 24, '小盡日'], 'monthly_note': '療病令人長病',
        'ganzhi_lists': [
            {'days': ['戊午', '甲午'], 'note': '大忌刺出血，服藥、針灸皆凶（《千金翼》云：不出月凶）'},
            {'days': ['甲辰', '庚寅', '乙卯', '丙辰', '辛巳'], 'note': '針灸凶'},
            {'days': ['壬辰', '甲辰', '己巳', '丙午', '丁未'], 'note': '男忌針灸'},
            {'days': ['甲寅', '乙卯', '乙酉', '乙巳', '丁巳'], 'note': '女人忌針灸'},
            {'days': ['甲子', '壬子', '甲午', '丙辰', '丁巳', '辛卯', '癸卯', '乙亥'], 'note': '忌針灸',
             'waitai_names': {'甲子': '天子會', '壬子': '百王會', '甲午': '太子會', '丁巳': '王公會', '丙辰': '諸候會', '辛卯': '大夫會', '癸卯': '大人會', '乙亥': '以上都會'}}],
        'jianchu': {'line': 13152, 'text': line(13152)},
        'others': {'line': 13153, 'text': line(13153), 'parsed': '凡五辰日、五酉日、五未日，及八節（立春春分立夏夏至立秋秋分立冬冬至）前後各一日，皆凶'}},
}
# 人神
jiu = []
for n in range(13116, 13125):
    part, ages = line(n).split('：')
    jiu.append({'part': part, 'ages': re.findall('[一二三四五六七八九十]+', ages.replace(S, ' ')), 'line': n})
shier = []
for n in range(13127, 13139):
    part, ages = line(n).split('：')
    shier.append({'part': part[:-1], 'branch': part[-1], 'ages_first': ages.split(S)[0], 'ages': ages.split(S), 'line': n})
daily = re.findall('([一二三]?十?[一二三四五六七八九]?)日(.*?)(?=　|$)', line(13141))
day = []
for d, p in daily:
    if not d: continue
    m = re.match('(.*?)（(.*?)）', p)
    day.append({'day': d, 'part': (m.group(1) if m else p).rstrip('。'), 'variant': (m.group(2) if m else None)})
assert len(day) == 30, len(day)
# 30 日的「（《外臺》云：足趺上。）」在句末
day[-1]['part'] = '關元下至足心'; day[-1]['variant'] = '《外臺》云：足趺上'
shigan = dict(re.findall('(.)日(.+?)(?=　|$)', line(13143)))
t = line(13144)
gan_shi = re.findall('([甲丙戊庚壬][乙丁己辛癸])日忌(.)時(.)', t)
zhi = re.findall('([子丑寅卯辰巳午未申酉戌亥])日(.)(?:（《外臺》云：(.*?)）)?', t.split('子日目')[0][-0:] + '子日目' + t.split('子日目')[1].split('建日')[0])
jc = re.findall('([建除滿平定執破危成收開閉])日(.)時(.+?)(?:（《外臺》云：(.*?)）)?(?=　|[建除滿平定執破危成收開閉]日|上件)', t.split('子日目')[1])
assert len(zhi) == 12 and len(jc) == 12 and len(gan_shi) == 5, (len(zhi), len(jc), len(gan_shi))
shi = re.findall('([子丑寅卯辰巳午未申酉戌亥])時(.+?)(?:（(.*?)）)?(?=　|$)', line(13146))
assert len(shi) == 12
renshen = {
    'title': '《千金》人神諸表', 'source': SRCNOTE, 'status': STAMP,
    'note': '各表原文均云不可針灸或傷其處。B008《御定星歷考原》卷五人神三表與本書多處不同，對照見 docs/knowledge/yunqi/B052-千金方時日.md。',
    'xingnian_jiubu': {'line': 13116, 'rule': '按虛歲，一歲臍、二歲心……九歲足，歲移一部，九年一周', 'table': jiu},
    'shierbu': {'line': 13127, 'rule': '按虛歲，一歲心（辰）……十二歲股（巳），十二年一周；部位所配地支逆行', 'table': shier},
    'zhuri': {'line': 13141, 'rule': '農曆每月初一至三十日', 'table': day},
    'shigan': {'line': 13143, 'table': shigan},
    'shigan_jishi': {'line': 13144, 'table': [{'days': a, 'hour': h, 'part': ('闕文' if p == '（' else p)} for a, h, p in gan_shi], 'note': '庚辛日申時下原文「闕文」'},
    'shierzhi': {'line': 13144, 'table': [{'branch': a, 'part': b, 'waitai': c or None} for a, b, c in zhi]},
    'jianchu': {'line': 13144, 'table': [{'jianchu': a, 'hour': b, 'part': c, 'waitai': d or None} for a, b, c, d in jc], 'note': '「上件時不得犯其處殺人」'},
    'shierchi': {'line': 13146, 'table': [{'hour': a, 'part': b, 'variant': c or None} for a, b, c in shi]},
    'jieqi_wuzang': {'line': 13147, 'text': line(13147)},
    'wuzang_wangshi': {'line': 13148, 'text': line(13148)},
    'siji': {'line': 13150, 'table': {'春': '左脅', '秋': '右脅', '夏': '臍', '冬': '腰'}, 'note': '皆凶'},
    'jiuyi_wuke': {'line': 13090, 'text': '凡灸……皆以日正午以後，乃可下火灸之……午前平旦穀氣虛，令人癲眩，不可針灸也（卷二十九灸例第六，摘時日部分）'},
}
json.dump(yueji, open(OUTDIR + '/B052-yueji-riji.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
json.dump(renshen, open(OUTDIR + '/B052-renshen.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
#print(json.dumps(renshen['shierzhi'], ensure_ascii=False)); print(json.dumps(renshen['jianchu'], ensure_ascii=False)); print(json.dumps(renshen['shigan_jishi'], ensure_ascii=False)); print(json.dumps(renshen['shierchi'], ensure_ascii=False)); print(json.dumps(day, ensure_ascii=False)); print(shigan)
