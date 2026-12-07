"""B094《宝宝起名实用宝典》PDF p081–p115 机读表生成。

产出：
  docs/sources/data/B094-english.json          英文名（星座配名、昵称变化、字母数码与五行、名字密码）
  docs/sources/data/B094-p081-p115-shici-mingren.json  诗词佳句取名表（名、出处、短引）＋第 4 章名人五格例题

用法：python -X utf8 -I build_p081_p115.py [仓库根]
数据逐页看图录入（AI 录入整理；创始人 2026-12-06 授权默认审定）。书中说明文字不照抄，只录事实属性与自拟关键词。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SRC = {
    'title': '宝宝起名实用宝典', 'authors': '毛上文、温芳 编著', 'ledger': 'B094',
    'copyright': '现代著作，有版权。只录名字、字母、数字、五行等事实属性与自拟关键词；不录书中说明文字原文。'
                 '古籍诗文出处为公有领域，只留含取名用字的短句（约 15 字内）。',
}

# ---------- 英文名 ----------
# 字母对照表（p096 书 90）：数字 1–9 对应字母；各字母五行见 p088–p096（书 82–90）
LETTER_NUM = {d: s for d, s in enumerate(['AJS', 'BKT', 'CLU', 'DMV', 'ENW', 'FOX', 'PGY', 'QZH', 'RI'], 1)}
NUM_OF = {c: d for d, s in LETTER_NUM.items() for c in s}
LETTERS = [  # 字母, 书中数字, 五行（照录）, 自拟关键词, PDF 页
    ('A', 1, '土', '技巧心智高、居先领导、意志强有主见、富想象创造', 'p088'),
    ('B', 2, '水', '博爱温柔助人、感性多愁、随和非领袖、羞怯需鼓励', 'p088–p089'),
    ('C', 3, '介于金与水之间', '创意心智、口才社交、精力充沛、易分散精力', 'p088–p089'),
    ('D', 4, '土', '踏实稳重、讲效率、组织管理、渴望肯定、判断力好', 'p089'),
    ('E', 5, '土', '重逻辑好分析、多才善谈、好动爱迁移；名中 E 太多易冲动', 'p089'),
    ('F', 6, '木中带水', '有主见、负责顾家、可依靠；不善纳谏', 'p089–p090'),
    ('G', 7, '水', '决断毅力、研究型、想象丰富；防自尊自满', 'p090'),
    ('H', 8, '金中带水', '理性善言、注重细节、勤奋；需教金钱观与纪律', 'p090'),
    ('I', 9, '水', '感性创造、同情心、敏感易紧张、偏悲观', 'p090–p091'),
    ('J', 1, '水中带金', '领导倡导、坚韧好强、固执、重物质', 'p091'),
    ('K', 2, '水', '敏锐稳定、灵性助人、欣赏艺术、需朋友', 'p091'),
    ('L', 3, '金中带水', '理性正义、机智、爱艺术、组织者、需称赞', 'p091–p092'),
    ('M', 4, '土', '勤奋务实、积极主动、经理人才、善理财', 'p092'),
    ('N', 5, '水', '多才多艺、适应强、想象活跃、难下决断', 'p092'),
    ('O', 6, '水', '保守自重、意志强、内省、交友以诚、易闭锁', 'p092–p093'),
    ('P', 7, '水', '深思好学、理解抽象、意志力偏弱', 'p093'),
    ('Q', 8, '水中带金', '执行力、自行担责、商业头脑、心事内藏', 'p093'),
    ('R', 9, '水中带木', '激励他人、无私奉献、仁厚；名中 R 多更富同情心', 'p093–p094'),
    ('S', 1, '水中带金', '感性独立聪慧、双元性、固执；名中 S 太多不稳定', 'p094'),
    ('T', 2, '水中带金', '温柔敏感易紧张；单 T 需人扶持，两 T 则否，T 后可加 A 增强', 'p094'),
    ('U', 3, '金中带木', '保守、注意细节、不喜建议、艺术心灵、需舞台表现', 'p094–p095'),
    ('V', 4, '土中带水', '直觉能干、谨慎贤明、做大计划；数逢 22 成就大；防孤僻', 'p095'),
    ('W', 5, '木中带金', '多才多艺、爱自然、有正义感、爱变动', 'p095'),
    ('X', 6, '水中带金', '艺术才华、体贴、交友广、和平安定', 'p095'),
    ('Y', 7, '水', '博爱敏锐、沉默保守、忠诚；或似 E、T', 'p096'),
    ('Z', 8, '水中带金', '同情、远见、经济头脑、自律', 'p096'),
]
NUM_MEANING = {  # 「数码解读」p097（书 91），自拟关键词
    1: '决策者、创业开拓、易过分自信；宜服务业、艺术、协调组织',
    2: '乐观得人助；宜艺人、作家、设计师，须与人合作',
    3: '善管理、踏实细心；宜财务、秘书、技工、警卫',
    4: '向往自由、灵活好新、恒心不足；宜传媒、旅游、翻译、售货',
    5: '感情丰富、少争执、有艺术才能、物质欲强；宜律师、顾问、教育、医疗、厨师',
    6: '理性智慧、洞察力强；宜作家、宗教、学者、传统手工艺',
    7: '争强好胜、坚毅可成领袖；宜运动员、探险家、保险经纪',
    8: '乐于助人、博爱；首选教育福利，次导游、工程师、飞行员、船员',
    9: '理想主义、重精神、联想力强；宜文化、传播、小说家、思想家',
    10: '重物质、能立大业、须意志配合；宜政治家、社会学家、发明家、建筑师',
}
ZODIAC = [  # 星座, 性别, 名单（照书顺序）, PDF 页；p097–p099（书 91–93）
    ('水瓶', '男', 'Paul Sam Francis Lewis Stephen Andy Scott', 'p097'),
    ('水瓶', '女', 'Joyce Sally Margaret Rebecca Teresa Rita Jessica', 'p097'),
    ('双鱼', '男', 'Albert Kevin Michael Taylor Jackson Jack Jimmy Allen Martin Vincent', 'p097'),
    ('双鱼', '女', 'Elizabeth Kelly May Julie Amanda Fiona', 'p098'),
    ('白羊', '男', 'Charles Mark Bill Vincent William Joseph James Henry Gary Martin', 'p098'),
    ('白羊', '女', 'Malcolm Joan Niki Betty Linda Whitney Lily', 'p098'),
    ('金牛', '男', 'Fred Gary William Charles Michael Karl', 'p098'),
    ('金牛', '女', 'Barbara Elizabeth Helen Katharine Lee Ann Diana Fiona', 'p098'),
    ('双子', '男', 'Bob John Thomas Dean Paul Jack Brooke', 'p098'),
    ('双子', '女', 'Judy Doris Rudy Amanda Shirley Joan Tracy', 'p098'),
    ('巨蟹', '男', 'Kevin Louis John George Henry Benjamin', 'p098'),
    ('巨蟹', '女', 'Melody Helen Debbie Lisa Yvonne', 'p098'),
    ('狮子', '男', 'Robert Carl Scott Tom Eddy Kris Peter', 'p098'),
    ('狮子', '女', 'Shelly Mary Dolly Nancy Jane Barbara', 'p098'),
    ('处女', '男', 'Johnson Bruce Robert Peter Bill Joseph John', 'p098'),
    ('处女', '女', 'Shirley Emily Sophia Vivian Lillian Joy', 'p098'),
    ('天秤', '男', 'Burt Charlie Elliot George Johnson', 'p098'),
    ('天秤', '女', 'Ross Julie Gloria Carol', 'p098'),
    ('天蝎', '男', 'Richard James Charles Bruce David', 'p099'),
    ('天蝎', '女', 'Taylor Wendy Grace Vivian Caroline Samantha', 'p099'),
    ('射手', '男', 'Nick Walt John Mark Sam Davis Neil Carl Lewis Billy', 'p099'),
    ('射手', '女', 'Maria Kate Demi Sunny Wendy', 'p099'),
    ('摩羯', '男', 'Richard Howard Allen Johnny Robert Martin Jeff', 'p099'),
    ('摩羯', '女', 'Ava Christina Judy Susan Grace Alice', 'p099'),
]
FLAGS = {
    'Malcolm': '书列在白羊座女名首位，通常为男名；疑为上一行男名单末尾换行错位（p098）',
    'Howard': '摩羯座男名书作「Howard Allen」中间无顿号，按两个名字拆开（p099）',
    'Allen': '同上，由「Howard Allen」拆出（p099）',
    'Ross': '天秤座女名，通常为男名，疑为 Rose 之误（p098）',
    'Rudy': '双子座女名，通常为男名（p098）',
}
NICKNAMES = [  # (原名, 变化, 方法, PDF 页)
    *[(a, b, '保留首音节', 'p085') for a, b in [('Thomas', 'Tom'), ('Christian', 'Chris'), ('Robert', 'Rob'),
                                               ('Alexander', 'Alex'), ('Benjamin', 'Ben'), ('Edward', 'Ed')]],
    *[(a, b, '保留尾音节', 'p086') for a, b in [('Robert', 'Bert'), ('Elizabeth', 'Beth'), ('Albert', 'Bert'),
                                               ('Agness', 'Ness'), ('Isabella', 'Bella'), ('Helena', 'Lena'), ('Antony', 'Tony')]],
    *[(a, b, '保留中间音节', 'p086') for a, b in [('Elizabeth', 'Liz'), ('Augustus', 'Gus'), ('Isabella', 'Bell')]],
    *[(a, b, '加后缀或元音前加辅音', 'p086') for a, b in [('Ann', 'Annetta'), ('John', 'Johnny'), ('Peter', 'Peterkin'),
                                                       ('Lance', 'Lancelot'), ('Ann', 'Aan'), ('Edward', 'Ned'), ('Ellen', 'Nell')]],
    ('James', 'Jim', '取首音节再调换字母', 'p086'),
    *[(a, b, '调换字母', 'p086') for a, b in [('Allan', 'Allen'), ('Finlay', 'Finley'), ('Phillis', 'Phyllis'),
                                             ('Sidney', 'Sydney'), ('Derek', 'Derick'), ('Wilfred', 'Wilfrid'),
                                             ('Rosmond', 'Rosmund'), ('Valerie', 'Valery')]],
    *[(a, b, '调换字母', 'p087') for a, b in [('Marie', 'Mary'), ('Iness', 'Inez'), ('Fitts', 'Fittz'), ('Casper', 'Kasper'),
                                             ('Casmir', 'Kasmir'), ('Carl', 'Karl'), ('Alastair', 'Alasdair'),
                                             ('Constatine', 'Constandine'), ('Ifor', 'Ivor'), ('Antony', 'Anthony'),
                                             ('Tomas', 'Thomas'), ('Phillips', 'Fillips'), ('Adolph', 'Adolf'),
                                             ('Danis', 'Dannis'), ('Hen', 'Henn'), ('Bat', 'Batt'), ('Bus', 'Buss'),
                                             ('Peg', 'Pegg'), ('Rug', 'Rugg'), ('Zip', 'Zipp')]],
]
SWAP_RULES = 'a→i a→e i→y o→u e→i ie→y e→o s→z t→d f→v c→k ph→f n→nn t→tt s→ss p→pp'.split()
BUNYAN = [('Evangelist', '福音传播者'), ('Obstinate', '顽固者'), ('Pliable', '柔顺者'), ('Help', '帮助者'),
          ('Worldly Wiseman', '世间智者'), ('Legality', '守法者'), ('Simple', '单纯者'), ('Sloth', '懒惰者'),
          ('Presumption', '专横者'), ('Hypocrisy', '虚伪者'), ('Timorous', '胆怯者'), ('Prudence', '谨慎者'),
          ('Charity', '慈善者'), ('Faithful', '忠实者'), ('Arrogancy', '自大者'), ('Talkative', '多嘴者')]
COINED = ['Roseanne', 'Rosemary', 'Goodyear', 'Goodfellow', 'Heathcliff']


def name_number(name):
    """书中「名字密码」（p096 书 90）：字母换数相加，两位数逐位相加至一位；10、11 不再相加。"""
    n = sum(NUM_OF[c] for c in name.upper() if c.isalpha())
    while n >= 10 and n not in (10, 11):
        n = sum(int(d) for d in str(n))
    return n


names = {}
for sign, sex, lst, page in ZODIAC:
    for nm in lst.split():
        e = names.setdefault(nm, {'name': nm, 'gender': set(), 'zodiac': [], 'pages': set()})
        e['gender'].add(sex)
        if sign not in e['zodiac']:
            e['zodiac'].append(sign)
        e['pages'].add(page)
LKW = {l: kw for l, _, _, kw, _ in LETTERS}
english_names = []
for nm, e in names.items():
    num = name_number(nm)
    english_names.append({
        'name': nm, 'gender': '/'.join(sorted(e['gender'])), 'zodiac': e['zodiac'],
        'keywords': LKW[nm[0]],  # 书无逐名释义；按书中首字母暗示表推得
        'name_number': num, 'name_number_keywords': NUM_MEANING.get(num, '书中未给 11 的解读'),
        'pages': sorted(e['pages']), **({'flag': FLAGS[nm]} if nm in FLAGS else {}),
    })

english = {
    'source': SRC,
    'pages': 'PDF p085–p099（书 79–93）「怎样给孩子起英文名字」',
    'stroke_basis': '不适用（英文名不计笔画）；字母数字按书中「英文字母与数字对照表」（p096 书 90），字母五行照录书中各字母条',
    'note': ('书中星座名单只给名字与性别，没有逐名含义；names[].keywords 是按书中「英文名首字母暗示」推得，'
             'name_number 是按书中「名字密码」算法推得（10、11 不再化简），均非书中逐名原话。'
             '双子座一组在书中重复印两次（p098），已去重。'
             '「12 星座最适合的英文名（来自雅虎星座）」一行印在射手座与摩羯座之间（p099），书中注明名单转引自雅虎星座。'),
    'letter_table': {str(d): list(s) for d, s in LETTER_NUM.items()},
    'letters': [{'letter': l, 'number': n, 'wuxing': w, 'keywords': kw, 'page': p} for l, n, w, kw, p in LETTERS],
    'number_meanings': {str(k): v for k, v in NUM_MEANING.items()},
    'worked_example': {'name': 'Rose', 'digits': [9, 6, 1, 5], 'sum': 21, 'result': 3, 'page': 'p096'},
    'zodiac_lists': [{'zodiac': s, 'gender': g, 'names': l.split(), 'page': p} for s, g, l, p in ZODIAC],
    'names': english_names,
    'nicknames': [{'from': a, 'to': b, 'method': m, 'page': p} for a, b, m, p in NICKNAMES],
    'letter_swap_rules': SWAP_RULES,
    'common_word_names': [{'name': a, 'meaning': b, 'page': 'p087'} for a, b in BUNYAN],
    'coined_names': {'names': COINED, 'page': 'p087'},
}

# ---------- 诗词佳句取名表（p081–p085，书 75–79；本节自 p080 起，p080 条目属上一分段） ----------
SHICI = '''\
p081|海心|黄遵宪诗|精卫无穷填海心|书附：2003-06-29 温家宝在港引用
p081|知政|王充《论衡》|知政失者在草野|书附：2004-03-04 温家宝引用
p081|其高|《管子·形势解》|山不辞土，故能成其高|书附：2004-03-14 十届人大二次会议温家宝引用
p081|经国|《典论·论文》|经国之大业，不朽之盛事|
p081|仁静|《论语》|知者动，仁者静|取不相邻二字
p081|立人|《论语》|己欲立而立人|书将「立人、达人」并列一条
p081|达人|《论语》|己欲达而达人|p083 另有「达人」出《菜根谭》
p081|好古|《论语》|信而好古|
p081|梦周|《论语》|吾不复梦见周公|取不相邻二字
p081|有恒|《论语》|得见有恒者，斯可矣|
p081|任重|《论语》|任重而道远|
p081|则天|《论语》|唯天为大，唯天则之|二字倒取
p081|侃如|《论语》|与下大夫言，侃侃如也|
p081|退之|《论语》|由也兼人，故退之|
p081|复礼|《论语》|克己复礼为仁|
p081|成美|《论语》|君子成人之美|取不相邻二字
p081|必正|《论语》|必也正名乎|取不相邻二字
p081|有德|《论语》|有德者必有言|
p081|九思|《论语》|君子有九思|书引文多出「事思明、事思聪」，见疑点
p081|朋来|《论语》|有朋自远方来|取不相邻二字
p081|省身|《论语》|吾日三省吾身|取不相邻二字
p081|立本|《论语》|君子务本，本立而道生|取不相邻二字
p081|和贵|《论语》|礼之用，和为贵|取不相邻二字
p081|慎言|《论语》|敏于事而慎于言|取不相邻二字
p081|拱之|《论语》|居其所而众星拱之|
p081|志学|《论语》|吾十有五而志于学|取不相邻二字
p081|慎行|《论语》|慎行其余，则寡悔|
p081|继周|《论语》|其或继周者，虽百世可知也|
p082|从周|《论语》|郁郁乎文哉，吾从周|
p082|安仁|《论语》|仁者安仁|
p082|志仁|《论语》|苟志于仁矣，无恶也|取不相邻二字
p082|怀德|《论语》|君子怀德，小人怀土|
p082|忠恕|《论语》|夫子之道，忠恕而已矣|
p082|思齐|《论语》|见贤思齐焉|
p082|余内省|《论语》|见不贤而内省也|三字条；书引文缺「自」字（通行本「内自省」）
p082|于行|《论语》|讷于言而敏于行|
p082|德邻|《论语》|德不孤，必有邻|取不相邻二字
p082|行简|《论语》|居敬而行简|
p082|文彬|《论语》|文质彬彬，然后君子|取不相邻二字
p082|冰心|王昌龄《芙蓉楼送辛渐》|一片冰心在玉壶|书释：心如冰纯洁，喻思想高尚
p082|桂花|《感遇》|桂华秋皎洁|原句作「华」，书改「花」
p082|朝闻|《论语》|朝闻道，夕死可矣|
p082|立言|《左传·襄公二十四年》|其次有立言，虽久不废|三不朽之一
p082|学思|《论语》|学而不思则罔，思而不学则殆|取不相邻二字
p082|三省|《论语》|吾日三省吾身|
p082|致尧|诗句|致君尧舜上|
p082|浩然|《孟子》|我善养吾浩然之气|
p082|至清|古诗歌|水至清而无鱼|
p082|思行|《论语·公冶长》|季文子三思而后行|
p082|春晖|孟郊《游子吟》|谁言寸草心，报得三春晖|
p082|如人|（书未注书名）|君子之亲温如人|
p082|彦今|《诗经·郑风》|彼其之子，邦其彦今|通行本作「邦之彦兮」，「今」疑为「兮」之误
p082|乔木|《诗经·伐木》|出自幽谷，迁于乔木|
p082|积善|王永彬《围炉夜话》|积善之家必有馀庆|此句通常出《周易·坤·文言》
p082|志行|《周易·豫》|刚应而志行|
p082|习之|《论语·学而》|学而时习之|
p082|子规|杜甫《子规》|终日子规啼|
p082|子都|《孟子·告子上》|至于子都，天下莫不知其姣也|
p082|丰衍|《后汉书·任延传》|谷稼丰衍|
p082|明哲|《尚书·说命上》|知之曰明哲|
p083|逊志|《尚书·说命下》|惟学逊志，务时敏|
p083|三秋|《诗经·王风·采葛》|一日不见如三秋兮|
p083|心远|陶渊明《饮酒》|心远地自偏|
p083|善誉|吴兢《贞观政要·教戒太子诸王》|从善则有誉，改过则无咎|取不相邻二字
p083|勇智|苏轼|大勇若怯，大智若愚|取两句首实字
p083|独悟|《王文公集·拟寒山拾得》|独悟自根本|
p083|省非|（书未注出处）|避祸不如省非|
p083|拂心|《菜根谭》|心中常有拂心之事|
p083|自明|《菜根谭》|鉴不翳则自明|
p083|克明|《尚书·伊训》|居上克明，为下克忠|
p083|善志|《淮南子·主术训》|人无善志，虽勇必伤|
p083|泽积|（书未注出处）|山积而高，泽积而长|
p083|介然|《荀子·修身》|善在身，介然，必以自好也|
p083|素诚|鲍照《拟古八首》|石以坚为性，君勿轻素诚|
p083|己正|杨雄《法言·修身》|贤人好己正|「杨雄」通作「扬雄」
p083|惟静|姚崇《口箴》|惟静惟默，澄神之极|
p083|欣德|陶渊明|伊余怀人，欣德孜孜|
p083|新雨|（书未注出处）|草色新雨中|
p083|达人|《菜根谭》|达人观物外之物|与 p081「达人」同名异出处
p083|鸿飞|杜甫|鸿飞冥冥日月白|
p083|天旭|陶渊明|欢来苦夕短，已复至天旭|
p083|真淳|元好问《论诗三十首》|豪华落尽见真淳|
p083|韶华|秦观|韶华不为少年留|
p083|守逸|《菜根谭》|栖恬守逸之味，最淡亦最长|
p083|容众|《韩诗外传》|君子尊贤而容众|
p083|宁恬|王豫《蕉窗日记》|宁恬毋竞|
p083|克己|陈确《陈确集·别集·不乱说》|求仁之方，无过克己|
p083|至哲|刘嗣绾《贻友人书》|人即至哲|
p083|尚行|《渔樵对问》|尚行，则笃实之风行焉|
p083|志齐|《韩诗外传》|思齐则成，志齐则盈|
p083|忠信|《论语·卫灵公》|言忠信，行笃敬|
p084|清容|《菜根谭》|清能有容，仁能善断|取不相邻二字
p084|斯远|王永彬《围炉夜话》|品超斯远，云飞而不碍空|
p084|介福|《诗经·小雅·信南山》|报以介福，万寿无疆|
p084|辉光|《周易·大畜》|辉光日新其德|
p084|至道|《礼记·学记》|虽有至道，弗学，不知其善也|
p084|弘毅|《论语》|士不可以不弘毅|
p084|思诚|《孟子·离娄上》|思诚者，人之道也|
p084|志清|《顾子》|临深使人志清|
p084|敬守|《管子·内业》|敬守勿失，是谓成德|
p084|蒙正|《周易·蒙》|蒙以养正|取不相邻二字
p084|凯风|《诗经》|凯风自南，吹彼棘心|
p084|宇泰|《庄子·庚桑楚》|宇泰定者，发乎天光|
p084|知闲|《庄子·齐物论》|大知闲闲，小知间间|
p084|诗雪|卢梅坡|有梅无雪不精神，有雪无诗俗了人|
p084|素月|陶渊明|白日沦西河，素月出东岭|
p084|莹静|晁礼（书作）|莹无尘，素娥淡伫，静可数|取不相邻二字
p084|敬之|《孟子·离娄下》|敬人者人恒敬之|
p084|清冰|白居易|火不热真玉，蝇不点清冰|
p084|定波|聂夷中|白日无定影，清江无定波|
p084|常勤|翟灏《通俗编·地理》（书作「通俗偏」）|汝寻常勤精进|
p084|毅然|《朱舜水集》|毅然特立，有为之士也|
p084|思睿|《近思录·致知》|思曰睿|
p084|志逸|陶渊明|猛志逸四海|
p084|若飞|《木兰诗》|关山度若飞|
p084|修远|屈原|路漫漫其修远兮|
p084|卓心|王永彬《围炉夜话》|必常怀振卓心，才有生气|
p084|远闻|孟郊|离怀无近趣，清抱多远闻|
p084|明诚|古语|自明诚，谓之性；自明读，谓之教|书引文与《中庸》「自诚明，谓之性；自明诚，谓之教」不合
p084|恨水|《乌夜啼》|自是人生长恨水长东|
p084|秋鸿|苏轼诗|人似秋鸿来有信|
p084|无涯|《庄子》|吾生也有涯，而知也无涯|
p084|尽美|（书未注书名）|尽美矣，也尽善也|《论语》通行本作「又尽善也」
p084|闲云|王勃|闲云潭影日悠悠|
p085|雁秋|诗词|雁飞秋色满阑干|取不相邻二字
p085|梦远|李煜（书作宋）|闲梦远，南国正清秋|
p085|桐叶|（书未注出处）|五更桐叶最佳音|
p085|泉月|袁中道|流泉得月光|取不相邻二字
p085|江花|白居易|日出江花红胜火|
p085|荷露|白居易|荷露虽圆岂是珠|
p085|水静|《全唐诗》|水静鱼吹浪|
p085|从善|《论语·述而》|择其善者而从之|二字倒取
p085|明丽|王永彬《围炉夜话》|观朱霞悟其明丽|
p085|兰芷|（书未注出处）|兰芷满汀洲|
p085|思奋|爱国名言（司马迁）|常思奋不顾身|
p085|济世|爱国名言（周恩来）|邃密群科济世穷|
p085|前锋|爱国名言（陈毅）|汝应作前锋|
p085|书善|名言（刘向）|书犹药也，善读之可以医愚|取不相邻二字
p085|致远|名言（诸葛亮）|非宁静无以致远|
p085|明艳|名言（冰心）|惊羡它现时的明艳|现代作品，只留短句
p085|择善|佳句|择善人而交，择善书而读|'''
shici = []
for ln in SHICI.splitlines():
    p, nm, src, snip, note = ln.split('|')
    shici.append({'name': nm, 'source': src, 'phrase': snip, 'page': p, **({'note': note} if note else {})})

# ---------- 第 4 章名人五格例题（单姓双名） ----------
WUGE = [
    {'name': '龚自珍', 'page': 'p101（书 95）', 'surname': [['龚', 23]], 'given': [['自', 6], ['珍', 10]],
     'book': {'tian': 24, 'ren': 29, 'di': 16, 'zong': 39},
     'label': {'tian': '好', 'ren': '好', 'di': '好', 'zong': '好'},
     'text_wuxing': {'ren': '水'}, 'stroke_note': '书称龚繁体龔记 23 画（龍16＋共6 通计 22，存疑）；珍按玉部记 10'},
    {'name': '林则徐', 'page': 'p103（书 97）', 'surname': [['林', 8]], 'given': [['则', 9], ['徐', 10]],
     'book': {'tian': 9, 'ren': 17, 'di': 19, 'zong': 27},
     'label': {'tian': '好', 'ren': '好', 'di': '好', 'zong': '好'},
     'text_wuxing': {'ren': '金'}, 'stroke_note': '则按繁体則记 9；正文又称天格 9「中性」、地格 19「少年辛苦」，与图中「好」不一致'},
]
mingren = {
    'source': SRC,
    'pages': 'PDF p081–p085（书 75–79）诗词佳句取名；PDF p101、p103（书 95、97）名人五格',
    'stroke_basis': '书中自定：五格例题按繁体（康熙）口径，则 9（則）、珍 10（玉部）、龚 23（书称繁体龔，通计 22，存疑）',
    'note': ('诗词佳句取名一节从 PDF p080（书 74）起，本表只录本分段 p081–p085 的条目。phrase 只留含名字用字的短句；'
             '书中这些条目没有标性别。五格：天格＝姓＋1，人格＝姓＋名首字，地格＝名两字相加，总格＝三字相加；书中图示未列外格。'),
    'shici_names': shici,
    'wuge_examples': WUGE,
}

for fn, obj in (('B094-english.json', english), ('B094-p081-p115-shici-mingren.json', mingren)):
    (DATA / fn).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('写入', fn)
