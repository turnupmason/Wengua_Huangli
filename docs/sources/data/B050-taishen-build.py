# 胎神占方（逐月、六十甲子逐日）机读表：从《剋择讲义注解》上册书页 103–104 的逐格录文生成 B050-taishen.json。
# 运行：python -I docs/sources/data/B050-taishen-build.py （在仓库根目录）
# 输入：docs/knowledge/zeri/B050-剋择讲义.md「十二个月胎神占方」「六十甲子日胎神占方」两表（AI 看图逐格录入）。
# 互校：每日所占之物＝日干之物＋日支之物（《选择》卷四 PDF 190「逐日胎神」干、支两表；《永吉通书》卷九书页 336–337 同法）。
#       与本书不合的行在 READ 里写明取舍，照录原印于 printed；方位只此一书，照录。
# 用途：今日页「胎神占方」一行，只作提醒，不影响任何宜忌、等级（D-0019 第 13 条）。
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MD = ROOT / 'docs/knowledge/zeri/B050-剋择讲义.md'
B085 = ROOT / 'docs/sources/data/B085-juan4-tables.jsonl'
OUT = ROOT / 'docs/sources/data/B050-taishen.json'

GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']

text = MD.read_text(encoding='utf-8')
sec = text[text.index('#### 十二个月胎神占方'):text.index('##### 坠胎之因')]

# 一、逐月
mrow = re.search(r'^\| 胎神占 \|(.+)\|$', sec, re.M).group(1).split('|')
month = dict(zip(MONTHS, [c.strip() for c in mrow]))
assert len(month) == 12

# 二、六十甲子逐日（每行左右各一日）
printed = {}
for line in sec.splitlines():
    c = [x.strip() for x in line.strip('|').split('|')]
    if len(c) == 6 and c[0][:2] in JIAZI:
        for gz, zhan, fang in (c[0:3], c[3:6]):
            printed[gz[:2]] = (zhan, fang)
assert sorted(printed, key=JIAZI.index) == JIAZI, '六十日不全'

# 三、互校：日干之物＋日支之物（《选择》卷四）
gan_wu, zhi_wu = {}, {}
for l in B085.read_text(encoding='utf-8').splitlines():
    r = json.loads(l)
    if r.get('table') == '逐日胎神（干）':
        for s in r['stems']: gan_wu[s] = r['place']
    if r.get('table') == '逐日胎神（支）':
        for b in r['branches']: zhi_wu[b] = r['place']

def compose(gz):
    g, z = gan_wu[gz[0]], zhi_wu[gz[1]]
    if set(z) <= set(g): s = g                      # 庚子 碓磨＋碓、癸巳 房床＋床
    elif set(g) <= set(z): s = z                    # 己卯 门＋大门
    elif len(g) + len(z) > 3: s = g + z[-1]          # 房床＋鸡栖 → 房床栖
    else: s = g + z
    return '占' + s if len(s) == 2 else s

# 本书与干支两表不合者的取舍（只换所占之物，方位照录本书）
READ = {
    '丁卯': ('仓库门', '本书印「门仓库」，字同序异；按日干在前，与后三十日丁酉「仓库门」一致'),
    '戊辰': ('房床栖', '本书印「房床碓」；辰日支为鸡栖，与后三十日戊戌「房床栖」一致'),
    '辛未': ('厨灶厕', '本书印「厨灶炉」；未日支为厕（《选择》《永吉》两书），与丁未「仓库厕」等同例'),
    '辛丑': ('厨灶厕', '本书印「厨灶炉」；丑日支为厕，与乙丑「碓磨厕」等同例'),
    '乙酉': ('碓磨门', '本书印「碓磨旦」；按日支酉为门（卯酉门），据 B078、B085（本书乙卯亦作碓磨门）读作碓磨门'),
}

day, diff = {}, []
for gz in JIAZI:
    zhan, fang = printed[gz]
    zhan = re.sub(r'「(.)」（.*?）', r'\1', zhan)   # 乙酉「旦」（原印；…）→ 旦
    want = compose(gz)
    if zhan != want:
        diff.append(gz)
        assert gz in READ and READ[gz][0] == want, (gz, zhan, want)
        day[gz] = {'zhan': want, 'fang': fang, 'printed': zhan, 'an': READ[gz][1]}
    else:
        day[gz] = {'zhan': zhan, 'fang': fang}
assert sorted(diff) == sorted(READ), diff

out = {
    '_source': '《剋择讲义注解》上册「十二个月胎神占方」（书页 103）、「六十甲子日胎神占方」（书页 103–104）；所占之物与《选择》卷四「逐日胎神」干、支两表互校',
    '_use': '有孕妇之家，胎神所占之处不宜修整、移动（《鳌头通书》「胎神所值處忌修整，犯損孕」）；只作提醒',
    '_review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
    '_month_rule': '只论农历月，不问节气，自初一至三十日止（《永吉通书》卷九书页 337 注）',
    'month': month,
    'day': day,
}
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
sys.stdout.reconfigure(encoding='utf-8')
print('写出', OUT.relative_to(ROOT), '；与干支两表不合', len(diff), '行：', '、'.join(diff))
