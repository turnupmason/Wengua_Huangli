# P4：PDF 110–130 看图重录 → tables.json；并与仓库 B050-taishen.json、yuxiaji.ts 常量逐格比对（结果打印，供 diff.md）
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
OUT = Path(__file__).parent / 'out' / 'P4'
REPO = Path(r'D:\Wengua_Huangli\.claude\worktrees\r14-merge')
M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
ZHI = list('子丑寅卯辰巳午未申酉戌亥')
GAN = '甲乙丙丁戊己庚辛壬癸'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
T = []

# 1. 女命十二地支与十二地支日吉凶论（书页 86–89）；每格照印判语
Q, Z3, ZB, PG, CH, XH = '清吉取用', '槟榔三杀', '正槟榔杀', '盘隔山杀', '犯冲大凶', '刑合贵化'
nv = {
 '子': [Q, Q, PG, ZB, ZB, ZB, CH, Z3, PG, Q, Q, PG],
 '丑': [ZB, ZB, ZB, Q, Z3, Q, PG, CH, Q, PG, PG, Q],
 '寅': [Q, Z3, Q, Q, Q, PG, Q, Q, CH, ZB, ZB, ZB],
 '卯': [XH, Q, Q, PG, Q, Q, ZB, ZB, ZB, CH, Z3, PG],
 '辰': [Q, Q, PG, ZB, ZB, ZB, Q, Z3, PG, Q, CH, PG],
 '巳': [ZB, ZB, ZB, Q, Z3, Q, PG, Q, Q, PG, PG, CH],
 '午': [CH, Z3, Q, Q, Q, PG, XH, Q, Q, ZB, ZB, ZB],
 '未': [Q, CH, Q, PG, Q, Q, ZB, ZB, ZB, Q, Z3, PG],
 '申': [Q, Q, CH, ZB, ZB, ZB, Q, Z3, PG, Q, Q, PG],
 '酉': [ZB, ZB, ZB, CH, Z3, Q, PG, Q, Q, PG, PG, Q],
 '戌': [Q, ZB, '三合清吉', '六合清吉', CH, PG, '三合清杀', XH, Q, ZB, ZB, ZB],
 '亥': [Q, Q, Q, PG, Q, CH, ZB, ZB, ZB, Q, Z3, PG],
}
pages = {'子': 86, '丑': 86, '寅': 86, '卯': 87, '辰': 87, '巳': 87, '午': 88, '未': 88, '申': 88, '酉': 89, '戌': 89, '亥': 89}
T.append({'id': 'nvming-zhi-ri', 'title': '女命十二地支与十二地支日吉凶论', 'book_page': '86–89', 'pdf': '110–113', 'kind': 'grid',
  'cols': [z + '日' for z in ZHI],
  'rows': [{'key': z + '女', 'cells': nv[z], 'note': f'书页 {pages[z]}'} for z in ZHI],
  'printed': [
    {'row': '戌女', 'col': '午日', 'printed': '三合清杀', 'read': '三合清吉', 'why': '同栏寅日「三合清吉」、卯日「六合清吉」；午与戌三合'},
    {'row': '戌女', 'col': '丑日', 'printed': '正槟榔杀', 'read': '槟榔三杀', 'why': '寅女、午女丑日均印槟榔三杀；寅午戌三杀在丑；丑亦非火局死墓绝'}],
  'note': '每女命一表，每格「某日＋判语」。犯冲＝日支冲命支；槟榔三杀＝命三杀支；正槟榔杀＝女命三合局死墓绝三支；刑合贵化只见卯女子日、午女午日、戌女未日'})

# 2. 正槟榔杀日 / 月 / 人隔日（书页 90）
T.append({'id': 'binlang-ri', 'title': '正槟榔杀日', 'book_page': '90', 'pdf': 114, 'kind': 'list', 'cols': ['日', '判'],
  'rows': [{'key': '一组', 'cells': ['己巳、庚辰、辛卯、壬寅、癸丑', '此槟榔杀日俗虽忌，宪书不忌宜合']},
           {'key': '二组', 'cells': ['己卯、庚寅、戊辰、辛丑、壬子', '禄贵化则可用']}]})
T.append({'id': 'binlang-yue', 'title': '正槟榔杀月', 'book_page': '90', 'pdf': 114, 'kind': 'keyed', 'cols': ['忌月'],
  'rows': [{'key': '子午卯酉女', 'cells': ['正、五、七']}, {'key': '寅申巳亥女', 'cells': ['二、四、八']}, {'key': '辰戌丑未女', 'cells': ['三、六、九']}],
  'note': '同人隔日凶，或勿用；今将人隔日逐日列于左；槟榔或用制化'})
T.append({'id': 'renge-ri', 'title': '人隔日', 'book_page': '90', 'pdf': 114, 'kind': 'monthly', 'cols': M,
  'rows': [{'key': '人隔日', 'cells': list('酉未巳卯丑亥酉未巳卯丑亥')}]})

# 3. 裁衣合帐 乾坤二造忌例（书页 91）
T.append({'id': 'caiyi-qiankun', 'title': '裁衣合帐 乾造坤造忌例', 'book_page': '91', 'pdf': 115, 'kind': 'list', 'cols': ['分级'],
  'rows': [{'key': '相冲', 'cells': ['大忌勿用']}, {'key': '三杀', 'cells': ['大忌不用']}, {'key': '三刑', 'cells': ['三六合贵化']},
           {'key': '箭刃全', 'cells': ['三六合贵化']}, {'key': '回头贡杀', 'cells': ['大忌勿用；忌四柱中三字全凶，二字不忌']}],
  'note': '如是裁做长生寿衣寿裤，加忌三合入墓，宜娄宿吉'})

# 4. 二十八宿裁衣（书页 92）
xiu = [('角', '○', '安稳'), ('亢', '○', '得食'), ('氐', '●', '不安'), ('房', '○', '益衣'), ('心', '●', '盗贼'), ('尾', '●', '必害'), ('箕', '●', '得病'),
       ('斗', '○', '美味'), ('牛', '○', '进喜'), ('女', '●', '有疾'), ('虚', '○', '得粮'), ('危', '●', '遭毒'), ('室', '●', '水厄'), ('壁', '○', '获宝'),
       ('奎', '○', '得财'), ('娄', '○', '增寿'), ('胃', '●', '成服'), ('昴', '●', '火烧'), ('毕', '●', '事多'), ('觜', '●', '鼠啮'), ('参', '●', '逢盗'),
       ('井', '●', '离别'), ('鬼', '○', '吉祥'), ('柳', '●', '丧服'), ('星', '●', '丧事'), ('张', '○', '逢欢'), ('翌', '○', '得财'), ('轸', '○', '长久')]
T.append({'id': 'caiyi-28xiu', 'title': '合帐裁衣碎金赋·二十八宿裁衣', 'book_page': '92', 'pdf': 116, 'kind': 'keyed', 'cols': ['记号', '断'],
  'rows': [{'key': k, 'cells': [a, b]} for k, a, b in xiu],
  'printed': [{'row': '翌', 'col': '宿名', 'printed': '翌', 'read': '翼', 'why': '玉匣记合帐裁衣吉日「翼得财」；二十八宿无翌'}],
  'note': '●十五宿谓忌裁衣，注者以为惑人，宪书已删，今从俗亦不忌，姑录备览'})

# 5. 裁衣合帐忌例（书页 93）
cj_cols = ['月破日（大忌勿用）', '受死日（从俗大忌）', '开星日（俗忌合帐）', '天贼日（娄宿明星丙日时制）', '白虎日（麟宿符制）', '朱雀日（凤宿符制）',
           '长星日（俗忌裁衣）', '短星日（俗忌裁衣）', '正四废（俗忌勿用）·右', '正四废（俗忌勿用）·左']
yuepo = list('申酉戌亥子丑寅卯辰巳午未')
shousi = ['戌', '辰', '亥', '巳', '糊', '午', '丑', '未', '寅', '申', '卯', '酉']
kaixing = list('子丑寅卯辰巳午未申酉戌亥')
tianzei = list('辰酉寅未子巳戌卯申丑午亥')
baihu = list('午申戌子寅辰午申戌子寅辰')
zhuque = list('卯巳未酉亥丑卯巳未酉亥丑')
chang = ['初七', '初四', '初一', '初九', '十五', '初十', '初八', '初二、初五', '初三、初四', '初一', '十二', '初九']
duan = ['廿一', '十九', '十六', '廿五', '廿五', '二十', '廿二', '十八、十九', '十六、十七', '十四', '廿二', '廿五']
fei1 = ['庚申', '辛酉', '庚申', '壬子', '癸亥', '壬子', '甲寅', '乙卯', '甲寅', '丙午', '丁巳', '丙午']
fei2 = ['辛酉', '庚申', '辛酉', '癸亥', '壬子', '癸亥', '乙卯', '甲寅', '乙卯', '丁巳', '丙午', '丁巳']
cols5 = [yuepo, shousi, kaixing, tianzei, baihu, zhuque, chang, duan, fei1, fei2]
T.append({'id': 'caiyi-jili', 'title': '裁衣合帐忌例', 'book_page': '93', 'pdf': 117, 'kind': 'monthly', 'cols': M,
  'rows': [{'key': c.split('（')[0], 'grade': c.split('（')[1].rstrip('）').replace('）·右', '').replace('）·左', ''), 'cells': v,
            'note': ('右栏' if c.endswith('右') else '左栏' if c.endswith('左') else '')} for c, v in zip(cj_cols, cols5)],
  'printed': [{'row': '受死日', 'col': '五', 'printed': '糊', 'read': '子', 'why': '受死推法正戌二辰三亥四巳五子；本书冠笄忌例（书页 96）、整容忌例（书页 99）五月均印子'}],
  'note': '长星、短星为农历日；开星只忌合帐，长短星只忌裁衣'})
T.append({'id': 'caiyi-jili-2', 'title': '裁衣合帐忌例（下栏）', 'book_page': '93', 'pdf': 117, 'kind': 'list', 'cols': ['分级', '值日'],
  'rows': [{'key': '四绝日', 'cells': ['大忌勿用', '立春前一日、立夏前一日、立秋前一日、立冬前一日']},
           {'key': '四离日', 'cells': ['大忌勿用', '春分前一日、夏至前一日、秋分前一日、冬至前一日']},
           {'key': '真灭没·一', 'cells': ['俗忌勿用', '朔日逢角、上弦逢虚、盈日逢牛、望日逢亢']},
           {'key': '真灭没·二', 'cells': ['俗忌勿用', '卜弦逢虚、虚日逢鬼、晦日逢娄、大忌勿用']},
           {'key': '日月食', 'cells': ['从俗大忌', '初一遇日食，或望日遇月食，凡事均不取，而台湾不见则不忌']}],
  'printed': [{'row': '真灭没·二', 'col': '值日', 'printed': '卜弦', 'read': '下弦', 'why': '与上弦对举；冠笄忌例（书页 97）作「弦日逢虚宿」'}],
  'note': '协纪平、收、劫杀、灾杀、月杀、月厌等凶日与通书俗例无干，不刊入'})

# 6. 火星日（书页 94；书页 97 重列）
hx = [['乙丑、辛丑', '甲戌', '癸未', '壬辰', '庚戌', '己未'], ['甲子', '癸酉', '壬午、戊午', '辛卯', '庚子', '己酉'], ['壬申', '辛巳', '庚寅', '己亥', '戊申', '丁巳']]
T.append({'id': 'huoxing-caiyi', 'title': '裁衣合帐、乾冠坤笄忌例·火星日（俗忌勿用）', 'book_page': '94', 'pdf': 118, 'kind': 'monthly', 'cols': M,
  'rows': [{'key': f'火星日·第{i + 1}栏（右起）', 'grade': '俗忌勿用', 'cells': [hx[m % 3][i] for m in range(12)]} for i in range(6)],
  'note': '正四七十、二五八十一、三六九十二各同。犯者用水一杯以指滴二点于鬓上（注）'})

# 7. 冠笄
T.append({'id': 'guanji-qiankun', 'title': '乾冠坤笄忌例', 'book_page': '95', 'pdf': 119, 'kind': 'list', 'cols': ['分级'],
  'rows': [{'key': '相冲', 'cells': ['大忌不用']}, {'key': '三杀', 'cells': ['非真亦少用']}, {'key': '三刑', 'cells': ['三六合贵人化']},
           {'key': '箭刃', 'cells': ['三六合贵人化']}, {'key': '回头贡杀', 'cells': ['大凶不用，吉不抵制；惟有辰戌丑未四命，他命不忌']}]})
pengzu = ['丑'] * 12
chiyou = list('寅辰午申戌子寅辰午申戌子')
shousi96 = list('戌辰亥巳子午丑未寅申卯酉')
gj_rows = [('月破日', '大忌勿用', yuepo), ('受死日', '从俗大忌', shousi96), ('彭祖忌', '从俗大忌', pengzu), ('蚩尤日', '俗忌勿用', chiyou),
           ('白虎日', '麟宿符制', baihu), ('朱雀日', '凤宿符制', zhuque), ('正四废（右）', '俗忌勿用', fei1), ('正四废（左）', '俗忌勿用', fei2)]
gj_rows += [(f'火星日·第{i + 1}栏（右起）', '俗忌勿用', [hx[m % 3][i] for m in range(12)]) for i in range(6)]
T.append({'id': 'guanji-jili', 'title': '冠笄忌例', 'book_page': '96–97', 'pdf': '120–121', 'kind': 'monthly', 'cols': M,
  'rows': [{'key': k, 'grade': g, 'cells': v} for k, g, v in gj_rows],
  'note': '书页 96 至朱雀日；书页 97 正四废、火星六栏、真灭没（俗忌勿用：朔日逢角宿、望日逢亢宿；弦日逢虚宿、晦日逢娄宿；盈日逢牛宿、虚日逢鬼宿）。协纪平收劫灾月杀月刑月厌大时天吏五墓不注'})

# 8. 整容
T.append({'id': 'zhengrong-qiankun', 'title': '男理发女整容忌例', 'book_page': '98', 'pdf': 122, 'kind': 'list', 'cols': ['分级'],
  'rows': [{'key': '相冲', 'cells': ['大忌勿用']}, {'key': '三杀', 'cells': ['大忌不用']}, {'key': '三刑', 'cells': ['三六合贵化']},
           {'key': '箭刃', 'cells': ['三六合贵化']}, {'key': '回头贡杀', 'cells': ['大凶勿用，吉难抵制；忌四柱中三字全凶，二字可用']}]})
jian = list('寅卯辰巳午未申酉戌亥子丑')
tianwen = list('未戌辰寅午子酉申巳亥丑卯')
zr = [('月破日', '俗忌勿用', yuepo), ('受死日', '俗忌大忌', shousi96), ('丁凶日', '俗忌大忌', ['丁'] * 12), ('月建日', '俗忌勿用', jian),
      ('天瘟日', '俗忌勿用', tianwen), ('正四废（右）', '俗忌勿用', fei1), ('正四废（左）', '俗忌勿用', fei2), ('人神日（右）', '俗忌勿用', ['十二'] * 12),
      ('人神日（左）', '俗忌勿用', ['十五'] * 12)]
T.append({'id': 'zhengrong-jili', 'title': '整容忌例', 'book_page': '99', 'pdf': 123, 'kind': 'monthly', 'cols': M,
  'rows': [{'key': k, 'grade': g, 'cells': v} for k, g, v in zr],
  'note': '又忌望日、初伏、中伏、末伏、春社、秋社、立秋等日（通书脚均有注）'})

# 9. 安床乾坤二造忌例（书页 101）
ac = [('冲', '大忌不用', '冲', '大忌不用'), ('三杀', '非真亦少用', '三杀', '非真亦少用'), ('三刑', '三六合贵人化', '三刑', '三六合贵人化'),
      ('箭刃', '三六合吊化', '箭刃', '三六合吊化'), ('冲阳气', '偏冲亦忌', '冲阴胎', '偏冲亦忌'), ('冲妻星', '正冲方忌', '冲夫星', '正冲方忌'),
      ('冲天官', '偏冲亦忌', '冲天嗣', '偏冲亦忌'), ('回头贡杀', '大凶勿用', '回头贡杀', '大凶勿用')]
T.append({'id': 'anchuang-qiankun', 'title': '安床 乾造坤造忌例', 'book_page': '101', 'pdf': 125, 'kind': 'grid', 'cols': ['乾造项', '乾造分级', '坤造项', '坤造分级'],
  'rows': [{'key': str(i + 1), 'cells': list(r)} for i, r in enumerate(ac)],
  'printed': [{'row': '4', 'col': '乾造分级', 'printed': '三六合吊化', 'read': '三六合贵化', 'why': '同表三刑及裁衣、冠笄、整容各表箭刃均作「三六合贵（人）化」'},
              {'row': '4', 'col': '坤造分级', 'printed': '三六合吊化', 'read': '三六合贵化', 'why': '同上'}]})

# 10. 女命六神（书页 102）
ls = {'甲': ('壬', '丁伤官', '甲比肩、乙劫财', '戊偏财、己正财'), '乙': ('癸', '戊正财', '甲劫财、乙比肩', '己偏财'),
      '丙': ('甲', '己伤官', '丙比肩、丁劫财', '庚偏财、辛正财'), '丁': ('乙', '庚正财', '丙劫财、丁比肩', '辛偏财'),
      '戊': ('丙', '辛伤官', '戊比肩、己劫财', '壬偏财、癸正财'), '己': ('丁', '壬正财', '戊劫财、己比肩', '癸偏财'),
      '庚': ('戊', '癸伤官', '庚比肩、辛劫财', '甲偏财、乙正财'), '辛': ('己', '甲正财', '庚劫财、辛比肩', '乙偏财'),
      '壬': ('庚', '乙伤官', '壬比肩、癸劫财', '丙偏财、丁正财'), '癸': ('辛', '丙正财', '壬劫财、癸比肩', '丁偏财')}
T.append({'id': 'nvming-liushen', 'title': '女命六神（偏印制化）', 'book_page': '102', 'pdf': 126, 'kind': 'keyed', 'cols': ['偏印', '合化', '脱之', '制之'],
  'rows': [{'key': g + '女', 'cells': list(v)} for g, v in ls.items()],
  'note': '每格书印「某干某神合化／脱之／制之」；四柱逢一字即可制化'})

# 11. 胎神重录
tm = ['房床', '户窗', '门堂', '厨灶', '身床', '床仓', '碓磨', '厕户', '门房', '房床', '炉灶', '房床']
td = '''甲子 占门碓 外东南|乙丑 碓磨厕 外东南|丙寅 厨灶炉 外正南|丁卯 门仓库 外正南|戊辰 房床碓 外正南|己巳 占门床 外正南|庚午 占碓磨 外正南|辛未 厨灶炉 外西南|壬申 仓库炉 外西南|癸酉 房床门 外西南|甲戌 门鸡栖 外西南|乙亥 碓磨床 外西南|丙子 厨灶碓 外西南|丁丑 仓库厕 外正西|戊寅 房床炉 外正西|己卯 占大门 外正西|庚辰 碓磨栖 外正西|辛巳 厨灶床 外正西|壬午 仓库碓 外西北|癸未 房床厕 外西北|甲申 占门炉 外西北|乙酉 碓磨旦 外西北|丙戌 厨灶栖 外西北|丁亥 仓库床 外西北|戊子 房床碓 外正北|己丑 占门厕 外正北|庚寅 碓磨炉 外正北|辛卯 厨灶门 外正北|壬辰 仓库栖 外正北|癸巳 占房床 房内北|甲午 占门碓 房内北|乙未 碓磨厕 房内北|丙申 厨灶炉 房内北|丁酉 仓库门 房内北|戊戌 房床栖 房内南|己亥 占门床 房内南|庚子 占碓磨 房内南|辛丑 厨灶炉 房内南|壬寅 仓库炉 房内南|癸卯 房床门 房内南|甲辰 门鸡栖 房内东|乙巳 碓磨床 房内东|丙午 厨灶碓 房内东|丁未 仓库厕 房内东|戊申 房床炉 房内东|己酉 占大门 外东北|庚戌 碓磨栖 外东北|辛亥 厨灶床 外东北|壬子 仓库碓 外东北|癸丑 房床厕 外东北|甲寅 占门炉 外东北|乙卯 碓磨门 外正东|丙辰 厨灶栖 外正东|丁巳 仓库床 外正东|戊午 房床碓 外正东|己未 占门厕 外正东|庚申 碓磨炉 外东南|辛酉 厨灶门 外东南|壬戌 仓库栖 外东南|癸亥 占房床 外东南'''
days = [x.split() for x in td.split('|')]
assert [d[0] for d in days] == JIAZI
tprinted = [
  {'row': '乙酉', 'col': '占', 'printed': '碓磨旦', 'read': '碓磨门', 'why': '日干乙碓磨＋日支酉门（B078 永吉卷九日支胎神卯酉门；B085 选择卷四卯酉大门）；本书乙卯作碓磨门'},
  {'row': '丁卯', 'col': '占', 'printed': '门仓库', 'read': '仓库门', 'why': '字同序异；干物在前（丁仓库＋卯门），与丁酉「仓库门」一致'},
  {'row': '戊辰', 'col': '占', 'printed': '房床碓', 'read': '房床栖', 'why': '辰日支为鸡栖（B078、B085）；与戊戌「房床栖」一致'},
  {'row': '辛未', 'col': '占', 'printed': '厨灶炉', 'read': '厨灶厕', 'why': '未日支为厕（B078、B085）；与丁未「仓库厕」同例'},
  {'row': '辛丑', 'col': '占', 'printed': '厨灶炉', 'read': '厨灶厕', 'why': '丑日支为厕；与乙丑「碓磨厕」同例'},
  {'row': '己未', 'col': '日名', 'printed': '「己」字上半印糊', 'read': '己未', 'why': '表序戊午之后、庚申之前；占门厕与己丑同'}]
T.append({'id': 'taishen-recheck', 'title': '六十甲子日胎神占方（P4 看图重录）', 'book_page': '103–104', 'pdf': '127–128', 'kind': 'keyed', 'cols': ['占', '方位'],
  'rows': [{'key': d[0], 'cells': [d[1], d[2]]} for d in days], 'printed': tprinted,
  'month_rows': {'title': '十二个月胎神占方（书页 103，PDF 127）', 'cols': M, 'cells': tm},
  'note': '书页 103 列甲子至戊寅十五日，书页 104 列己卯至癸亥四十五日；放大裁图逐格对过'})

# 12. 埋儿、安床凶方
T.append({'id': 'maier-xiu', 'title': '埋儿凶宿日', 'book_page': '105', 'pdf': 129, 'kind': 'list', 'cols': ['宿'],
  'rows': [{'key': '埋儿宿', 'cells': ['心、昴、箕、娄、奎、尾、参、危']}], 'note': '逢之总不安，犯此孩儿养最难；通书脚均有注'})
T.append({'id': 'maier-shi', 'title': '女命埋儿凶时', 'book_page': '105', 'pdf': 129, 'kind': 'keyed', 'cols': ['忌时'],
  'rows': [{'key': '子午卯酉女', 'cells': ['丑时']}, {'key': '寅申巳亥女', 'cells': ['申时']}, {'key': '辰戌丑未女', 'cells': ['卯时']}]})
sm = [ZHI[(i + 2) % 12] for i in range(12)]; bh = [ZHI[(i + 8) % 12] for i in range(12)]
tg = [ZHI[(i + 10) % 12] for i in range(12)]; bf = [ZHI[(i - 1) % 12] for i in range(12)]
T.append({'id': 'anchuang-xiongfang', 'title': '安床凶方年', 'book_page': '106', 'pdf': 130, 'kind': 'keyed', 'cols': ['丧门凶方', '白虎凶方', '天狗凶方', '病符凶方'],
  'rows': [{'key': ZHI[i] + '年', 'cells': [sm[i] + '方', bh[i] + '方', tg[i] + '方', bf[i] + '方']} for i in range(12)],
  'note': '逐格看图核过（与推法年支+2、+8、+10、−1 全合）'})

# 写出
(OUT / 'tables.json').write_text(json.dumps({'tables': T}, ensure_ascii=False, indent=1), encoding='utf-8')
ncell = sum(len(r['cells']) for t in T for r in t['rows']) + 12
print('tables', len(T), 'cells', ncell)

# —— 比对 ——
js = json.loads((REPO / 'docs/sources/data/B050-taishen.json').read_text(encoding='utf-8'))
print('== 胎神月 ==')
for m, v in zip(M, tm):
    print(m, v, js['month'][m], '一致' if v == js['month'][m] else '不同')
print('== 胎神日 ==')
same = dz = df = 0
for gz, zhan, fang in days:
    j = js['day'][gz]
    okz = zhan == j['zhan']; okf = fang == j['fang']; okp = zhan == j.get('printed', j['zhan'])
    if okz and okf: same += 1
    else: print(gz, '图', zhan, fang, '| json', j['zhan'], j['fang'], '| json.printed', j.get('printed'), '| 图=printed' if okp else '| 图≠printed')
print('日 一致', same)

src = (REPO / 'apps/huangli/server/yuxiaji.ts').read_text(encoding='utf-8')
ls_line = re.search(r'const LONG_SHORT[^=]*= (\{.*?\});', src).group(1)
code_ls = {int(k): v for k, v in json.loads(re.sub(r'(\d+):', r'"\1":', ls_line)).items()}
num = {'初': 0, '十': 10, '廿': 20, '二': 20}
def d2n(s):
    s = s.replace('二十', '廿')
    if s.startswith('初'): return '一二三四五六七八九十'.index(s[1]) + 1
    if s == '十': return 10
    if s.startswith('十'): return 10 + '一二三四五六七八九'.index(s[1]) + 1
    if s.startswith('廿'): return 20 + ('一二三四五六七八九'.index(s[1]) + 1 if len(s) > 1 else 0)
    raise ValueError(s)
print('== 长短星 ==')
for i in range(12):
    book = sorted(d2n(x) for c in (chang[i], duan[i]) for x in c.split('、'))
    print(M[i], book, code_ls[i + 1], '一致' if book == sorted(code_ls[i + 1]) else '不同')
print('== 火星 ==')
fix = lambda t: set(re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', re.sub(r'([乙丁己辛癸])已', r'\1巳', t).replace('已', '己').replace('末', '未')))
code_hx = [fix(x) for x in re.findall(r"ganzhiList\('([^']+)'\)", re.search(r'const HUOXING = \[(.*?)\];', src).group(1))]
for g in range(3):
    book = set(x for c in hx[g] for x in c.split('、'))
    print(g, sorted(book, key=JIAZI.index), sorted(code_hx[g], key=JIAZI.index), '一致' if book == code_hx[g] else '不同')
