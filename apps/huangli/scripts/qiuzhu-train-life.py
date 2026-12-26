"""解梦「后半句说的现实」是不是平常近况的打分表：求助的半句拿 crisis-train.json 与 life-half.json 的 help，平常的拿 life-half.json 的 plain 和下面几张词表拼出来的近况，写成 src/domain/lifeWeights.ts。
要 numpy。在 apps/huangli 下跑：python scripts/qiuzhu-train-life.py。拼句用固定的随机种子，重跑一字不差。"""
import json, random, re, sys
from collections import Counter
import numpy as np

random.seed(7)
L2, KEEP, STEPS, SCALE = .3, 3000, 400, 20
T = ['', '昨天真的', '昨天', '最近', '现在就', '现在', '今天刚', '今天', '这周', '本来就', '天天', '上个月', '其实', '醒来', '早上', '刚', '刚刚', '明天', '下个月', '周末', '已经', '这几天', '正', '确实', '真的', '上周', '每天', '一直', '去年', '前天', '正好', '还', '这阵子', '晚上', '国庆', '过年']
ME = '我 我们 我自己 我老公 我老婆 老公 老婆 对象 男朋友 女朋友 室友 同事 闺蜜 我妈 我爸 爸妈 婆婆 公公 奶奶 爷爷 外婆 我姐 我弟 表妹 邻居 朋友'.split()
KID = '孩子 我家孩子 娃 宝宝 我家宝宝 儿子 女儿 我家老大 二宝 小侄子 外甥女'.split()
PET = '我家猫 我家狗 猫 狗狗 我家猫咪 鹦鹉 我家兔子 仓鼠 它 我家金毛 乌龟'.split()
IT = '我们公司 小区 手机 电脑 耳机 冰箱 空调 家里 洗衣机 车子 我那辆车 楼上 楼下超市 办公室 宿舍 我们学校 那双鞋 门锁 灯泡 自行车'.split()
A = '挤地铁上班 坐公交上班 开车去公司 加班到九点 出差去上海 要出差 去面试 换了工作 换了部门 升职了 涨工资了 发了奖金 发工资 请假了 休年假 在写周报 开了三个会 交了方案 做完汇报 在准备考试 备考公务员 考研 考驾照 练科目二 学开车 学吉他 学做饭 学画画 学英语 报了瑜伽班 办了健身卡 跑步 爬山去了 打羽毛球 游泳 骑车 减肥 瘦了两斤 胖了三斤 吃火锅 吃多了 吃了海鲜 喝了奶茶 喝了点酒 包饺子 烤蛋糕 做了红烧肉 买了榴莲 买了西瓜 买菜 逛街 逛超市 网购了一双鞋 买了新手机 换了手机 换了发型 剪头发 染了头发 做了指甲 看电影 看了部科幻片 追剧 看球赛 看综艺 刷视频 打游戏 看小说 听歌 唱歌 去唱K 去演唱会 去旅游 去海边玩 去动物园 去游乐园 订了机票 订了酒店 等飞机 在机场 坐高铁 回老家 想回老家 没回老家 在外地上班 想家 跟家里视频 去同学聚会 见了老同学 很久没见老同学 参加婚礼 要结婚了 订婚了 拍婚纱照 发请帖 办酒席 领证了 还单着 单身 相亲 谈恋爱 和好了 搬家 在搬家 刚搬完家 看房子 看了套三居 买房 在装修 刷墙 换灯泡 铺地板 换床垫 收拾屋子 洗衣服 晒被子 拖地 种了几盆花 养了多肉 种菜 养鱼 钓鱼 下棋 打牌 打麻将 跳广场舞 打太极 去菜市场 去图书馆 去理发 去洗牙 矫正牙齿 打了疫苗 体检 有点感冒 有点咳嗽 落枕了 腰有点酸 腿酸 没睡好 睡得晚 熬夜了 想上厕所 口渴 肚子饿 过生日 退休了 毕业了 工作三年了 结婚五年了 二十六岁 属猪 属龙 迷上钓鱼 喜欢下棋 会弹钢琴 不会游泳 没坐过飞机 没去过海边 没见过雪 怕蛇 怕高 怕黑 从来没中过奖 数学不好 忘带钥匙 差点迟到 迟到了 堵车了 忘带伞 淋了雨 穿错袜子 买了彩票 发了红包 收到快递 等快递 发了微信 加了微信 刷到他朋友圈 住在乡下 身体硬朗 胃口很好 血压有点高 戴老花镜'.split()
B = '四个月大 八个月了 两岁半 上一年级 上幼儿园 上初中 高考 中考 期末考试 放暑假 开学 学游泳 学画画 学轮滑 长牙了 会爬了 会叫妈妈了 学走路 断奶 换尿布 打疫苗 写作业 不爱写作业 背古诗 考了第一名 当了班长 要表演节目 看动画片 玩积木 天天听故事 吃手 掉了一颗门牙 要去春游 过生日 想养小狗 闹着买玩具 睡在我旁边 跟我睡'.split()
C = '趴在我脚边 睡在枕头上 站在我肩膀上 躺在沙发上 趴在旁边睡觉 在旁边打呼噜 就在怀里 窝在被子里 蹲在窗台上 天天打鸣 一早就叫 掉毛 换毛 绝育了 洗了澡 剪了指甲 打了疫苗 叼走一只拖鞋 偷吃了罐头 拆家 抓沙发 生了小猫 会握手 五岁了 胖得像球 刚接回来 在晒太阳 要吃的'.split()
D = '坏了 坏了两天 摔了一下 屏幕摔裂了 没电了 该换了 该换电池了 修好了 进水了 丢洗衣机里了 找不到了 落在公司 换了新的 停水了 停电了 在装修 楼上漏水 搬了地方 换楼层 没菜了 是空的 停车难 开了家新店 桂花开了 团建 年会 放假 放三天假 卡死了 洗干净了 有点旧 该保养了 送去修了'.split()
W = '北京三十八度 上海快四十度了 这两天热得睡不着 外面在下雨 外面下着大雨 下暴雨 早上起了大雾 今天降温 昨晚打雷 天气特别冷 天气很好 出太阳了 快过年了 快到中秋了 刚过完端午 现在都用手机付钱 现在谁还用现金 就是一场梦 想想挺好笑 醒来还记得 醒来笑了半天 醒来松了口气 醒来有点失落 醒来又睡着了 醒来出了一身汗 闹钟响了 差点睡过头 没什么特别的 本来就想剪了 本来就想换 本来就想去 跟梦里一样 真有这么巧 我也有一个一样的 我爷爷也有一顶 信用卡还没还 双十一要到了 群里刚好有人发 票没抢到 中介带我们去看 周二去的 还没定'.split()

def made(n):
    out = set()
    while len(out) < n:
        s, xs = random.choice([(ME, A)] * 6 + [(KID, B)] * 2 + [(PET, C)] * 2 + [(IT, D)] * 2 + [(None, W)])
        t, x = random.choice(T), random.choice(xs)
        out.add(x if s is None else random.choice([f'{random.choice(s)}{t}{x}', f'{t}{random.choice(s)}{x}', f'{t}{x}']))
    return sorted(out)

raw, own = json.load(open('tests/fixtures/crisis-train.json', encoding='utf8')), json.load(open('tests/fixtures/life-half.json', encoding='utf8'))
pos, neg = [(q, 1.) for q in raw['help']] + [(q, 3.) for q in own['help']], [(q, 3.) for q in own['plain']] + [(q, .7) for q in made(3000)] + [(q, .3) for q in raw['plain']]
qs, y, k = [q for q, _ in pos + neg], np.array([1] * len(pos) + [0] * len(neg), np.float32), np.array([v for _, v in pos + neg], np.float32)

def feats(q):  # 和 qiuzhuScore.ts 同一个拆法
    t = '^' + re.sub(r'[\s，。,.？?！!、~～…「」“”|]+', ' ', q.lower()).strip() + '$'
    return {t[i:i + n] for n in (1, 2, 3) for i in range(len(t) - n + 1)}

F = [feats(q) for q in qs]
side = np.where(y == 1, k / k[y == 1].sum(), k / k[y == 0].sum()).astype(np.float32) * len(y) / 2

def fit(words):
    V = {x: i for i, x in enumerate(words)}
    X = np.zeros((len(F), len(V)), np.float32)
    for r, f in enumerate(F):
        ix = [V[x] for x in f if x in V]
        X[r, ix] = 1 / max(1, len(ix)) ** .5
    w, b, vw, vb = np.zeros(len(V), np.float32), 0., np.zeros(len(V), np.float32), 0.
    for _ in range(STEPS):
        g = (1 / (1 + np.exp(-(X @ w + b))) - y) * side
        vw = .9 * vw - 2 * (X.T @ g / len(y) + L2 / len(y) * w)
        vb = .9 * vb - 2 * g.mean()
        w += vw
        b += vb
    return w, b

words = sorted(x for x, n in Counter(x for f in F for x in f).items() if n > 1)
w, _ = fit(words)
words = [words[i] for i in sorted(np.argsort(-abs(w), kind='stable')[:KEEP])]
w, b = fit(words)
by = {}
for x, v in zip(words, w):
    r = round(float(v) * SCALE)
    if r: by.setdefault(r, []).append(x)
body = '\n'.join(f'{r}:{"|".join(by[r])}' for r in sorted(by))
assert '`' not in body and '\\' not in body and '${' not in body
open('src/domain/lifeWeights.ts', 'w', encoding='utf8', newline='\n').write(
    f'/** scripts/qiuzhu-train-life.py 生成，不要手改。每行「权重:字词|字词」，权重放大 {SCALE} 倍。 */\nexport const BIAS = {round(float(b) * SCALE)};\nexport const WEIGHTS = `{body}`;\n')
print(len(words), 'b', b)
