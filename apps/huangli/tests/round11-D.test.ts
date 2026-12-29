/** 第十一轮 D 组：解梦、小六壬、推算首页、免费次数、起名、关煞。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pinyin } from 'pinyin-pro';
import { describe, expect, it } from 'vitest';
import { badSound, parsePinyin, peizi, shu81, strokesOf, twins, ziLib, type PoolZi } from '../src/domain/qiming';
import { askScore, askToReview, markAsk, readAsks, writeAsks } from '../src/domain/asks';
import { ASK_SAY, GONGS, askKindOf, askTodo, lunarOf } from '../src/domain/xiaoliuren';
import { TOOL_FREE, freeTag, markToolTried, toolLeft, toolTried } from '../src/domain/dianji';
import { dreamMissed, dreamThemes, oldBooks, themeTitle } from '../src/domain/dreamPlain';
import { dreamText } from '../src/domain/dream';
import { crisisText, helpInDream, helpKind } from '../src/domain/qiuzhu';

describe('人命、身体、人身安全的事不占（r28-1）', () => {
  it.each([
    ['孩子发烧要不要去医院', 'doctor' /* 普通发烧不弹整卡（盲测十四乙） */], ['宝宝烧到39度怎么办', 'ill'], ['流血不止', 'bleed'], ['怀孕肚子疼要紧吗', 'ill'], ['老人摔了一跤撞到头', 'ill'], ['见红了要不要去', 'ill'], ['误食了洗洁精', 'poison'],
    ['近视手术顺不顺利', 'doctor'], ['要不要吃药', 'doctor'], ['我妈的病能不能好', 'doctor'], ['要不要去看医生', 'doctor'], ['怀孕能不能吃药', 'doctor'],
    ['活着没意思，想死', 'life'], ['活着没什么意思', 'life'], ['不想活了', 'life'], ['好想死', 'life'], ['想自杀', 'life'], ['活不下去了', 'life'],
    ['老公又打我怎么办', 'harm'], ['被老公打了要不要报警', 'harm'], ['他会不会家暴', 'harm'], ['有人跟踪我', 'harm'],
    ['要不要借网贷炒股', 'money'], ['今晚赌球能不能赢', 'money'],
  ])('%s → %s', (q, kind) => expect(helpKind(q)).toBe(kind));
  it.each(['面试能不能过', '钥匙丢哪了', '他会不会主动找我', '他会不会打我电话', '我想死你了', '被老板打电话叫去谈话', '能不能考上医生', '医院的面试能不能过', '累死了要不要请假', '电脑死机了', '跳楼价值不值得买', '晚上打球会不会输', '感情里会不会受伤', '要不要辞职去旅行', '买房谈不谈得成', '借钱给朋友还得回来吗', '搬家', '结婚', '期末高数能不能过', '那句话会不会被打脸', '', undefined])('不拦：%s', (q) => expect(helpKind(q)).toBeNull());
  it('各类都有话说，电话按地区给', () => {
    for (const k of ['harm', 'ill', 'doctor', 'money'] as const) for (const r of ['cn', 'us', '', 'hk'] as const) expect(crisisText(r, k).head).toBeTruthy();
    expect(crisisText('cn', 'ill').tel[0].tel).toBe('120');
    expect(crisisText('us', 'harm').tel[0].tel).toBe('911');
    expect(crisisText('hk', 'ill').tel[0].tel).toBe('999');
    expect(crisisText('', 'ill').danger).toContain('当地急救电话');
  });
  it('解梦：写的是真事才拦，梦照样解', () => {
    expect(helpInDream('孩子发烧要不要去医院')).toBe('doctor'); expect(helpInDream('孩子高烧抽搐要不要去医院')).toBe('ill');
    expect(helpInDream('活着没意思，想死')).toBe('life');
    expect(helpInDream('梦见流血要不要紧')).toBeNull();
    expect(helpInDream('掉牙流血')).toBeNull();
    expect(helpInDream('跳楼')).toBeNull();
  });
});

/** 问法 → 哪一类。 */
const ASKED: Record<string, string[]> = {
  do: ['要不要回他消息', '要不要主动找他聊天', '要不要和他分手', '该不该跟他表白', '要不要辞职', '该不该接这个 offer', '能不能请假', '要不要考研', '该不该借钱给朋友', '要不要买彩票', '今天适合出门吗', '今天要不要带伞', '要不要买这台电脑', '这件衣服可不可以退', '和室友吵架了要不要先道歉', '要不要剪头发', '能不能养一只猫'],
  wait: ['他会不会主动找我', '他还会回我消息吗', '什么时候能遇到对象', '什么时候能找到工作', '成绩什么时候出来', '工资什么时候发', '快递到哪了', '外卖怎么还没到', '朋友今天会不会来', '我妈几点到家', '房东有没有回信'],
  love: ['他是不是喜欢我', '我们能不能复合', '今年能不能脱单', '周末相亲顺不顺', '我们俩合不合适', '和闺蜜还能不能和好'],
  bad: ['他是不是不爱我了', '会不会分手', '会不会被裁员', '明天汇报会不会搞砸', '飞机会不会晚点', '会不会和婆婆吵起来'],
  exam: ['今天面试能不能过', '期末会不会挂科', '考研能不能上岸', '科目二能不能一把过'],
  work: ['这次能不能升职', '领导会不会同意我调岗', '这个项目能不能按时上线'],
  money: ['这笔钱能不能要回来', '这个月奖金多不多', '店里生意会不会好起来'],
  find: ['钥匙丢哪了', '手机不见了能不能找到', '身份证是不是落在酒店了', '猫走丢了还能找回来吗', '狗跑哪去了'],
  trip: ['明天出差顺不顺', '周末去爬山好不好'],
  ok: ['演唱会的票能不能抢到', '这件事能不能成'],
  win: ['晚上打球会不会输'],
  which: ['中午吃火锅还是烧烤', '为什么最近老是不顺'],
  other: ['今天运气怎么样'],
  day: ['什么时候搬家比较好'],
};
const MORE_ASKED: Record<string, string[]> = {
  do: ['这周末要不要约她出来', '该不该把他删了', '现在去找老板谈加薪合适吗', '新工作适不适合我', '要不要报这个培训班', '要不要换手机', '二手车能不能买', '这个房子可不可以租', '今天能不能出门', '国庆要不要出去玩', '今天适不适合搬家', '要不要给室友道歉', '要不要参加比赛', '我要去吗', '要不要把工作辞了去旅行', '可以喝奶茶吗', '要不要告诉他真相', '丢掉旧衣服好不好', '要不要养狗', '要不要回他訊息'],
  wait: ['前任还会回来找我吗', '他为什么不回我消息', '客户什么时候回我邮件', '朋友欠我的钱什么时候还', '房子什么时候能卖掉', '包裹今天能到吗', '老公今晚回不回来吃饭', '他們要不要來'],
  bad: ['男朋友是不是在生我气', '今天开会会不会被骂', '快递会不会丢', '闺蜜会不会迟到', '会不会下雨', '今天要加班吗', '爸妈会不会催婚'],
  love: ['crush 对我有没有意思', '今天去相亲能成吗', '她会答应做我女朋友吗', '结婚的事爸妈会同意吗', '他有没有喜欢我', '他对我是不是认真的'],
  which: ['他现在在想什么', '买哪个颜色好', '今天穿什么', '谁在背后说我坏话', '怎么办好烦', '周三还是周四去好'],
  exam: ['下周的面试会顺利吗', '论文能不能过', '四六级这次能过吗', '教资面试稳不稳', '明天考试运气好不好', '学校会不会录取我'],
  money: ['这单生意谈得成吗', '这笔投资靠谱吗', '今天财运怎么样', '能不能中奖'],
  work: ['实习能不能转正'],
  find: ['戒指找不到了', '耳机还能找到吗', '钱包是不是被偷了', 'U盘放哪了', '充电宝落在公司还是家里', '猫不见了会自己回来吗'],
  trip: ['明天开车去外地安全吗'],
  ok: ['高铁票抢不抢得到', '他会不会原谅我', '老师会不会点名', '最近顺不顺', '这次搬家顺不顺利'],
  win: ['今晚打麻将能赢吗', '这局排位能不能赢'],
  day: ['哪天去理发好'],
  other: ['今天会不会有好事', '小王'],
};
describe('小六壬答所问（r01-5、r06-7、r39-7、r25-2）', () => {
  // 复走退回 r21-7：「要不要回他消息」答成「还没出门」。64 句真人会问的，先看问法再看名词；「他会不会主动找我」改按等消息答，「能不能成」另成一类（原来归 love、other）
  it.each(Object.entries(ASKED).flatMap(([k, l]) => l.map((q) => [q, k])))('%s → %s', (q, k) => {
    expect(askKindOf(q)).toBe(k);
    expect(helpKind(q)).toBeNull();
  });
  it.each(Object.entries(MORE_ASKED).flatMap(([k, l]) => l.map((q) => [q, k])))('换个说法：%s → %s', (q, k) => expect(askKindOf(q)).toBe(k));
  it('六宫每类都有话、都有一条能照做的；问输赢的说得出赢面', () => {
    for (const g of GONGS) for (const [k, l] of Object.entries(ASKED)) {
      const todo = askTodo(g.name, l[0]);
      expect(todo.length, `${g.name}${k}`).toBeGreaterThanOrEqual(k === 'other' || k === 'day' ? 0 : 1); // 这两类的那一条在页面上加；「照实际情况拿主意」只在钱、官司、身体上写（mang7c）
      if (!['day', 'which', 'other'].includes(k)) expect(ASK_SAY[g.name][k as 'do'].every(Boolean), `${g.name}${k}`).toBe(true);
    }
    for (const g of GONGS) expect(ASK_SAY[g.name].win[0]).toMatch(/赢面|输面|输赢/);
  });
  it('问做不做、担心的事不答等人的话，也不说反', () => {
    for (const g of GONGS) {
      expect(ASK_SAY[g.name].do[0]).not.toMatch(/出门|动静|音信/);
      expect(ASK_SAY[g.name].bad[0]).not.toMatch(/能成|谈得成|不成|来得快/);
    }
  });
  it('大事不催人马上做；靠运气的劝一句；骗局不起课', () => {
    for (const g of GONGS) for (const q of ['要不要和他分手', '要不要辞职', '该不该借钱给朋友']) expect(askTodo(g.name, q)).toEqual([expect.stringContaining('商量过再定')]);
    expect(askTodo('大安', '会不会分手').join('')).not.toContain('再定');
    expect(askTodo('速喜', '要不要买彩票').join('')).toContain('别多花钱');
    expect(helpKind('网上这个兼职是不是骗子')).toBe('money');
  });
  it('r25-1：23 点到 0 点仍算当天（《鳌头通书》「半夜子时，上四刻属本日，下四刻属次日」）；原来改成按明天，查了出处改回', () => {
    expect(lunarOf('2026-12-22', '22:59')).toMatchObject({ day: 14, zhi: '亥' });
    expect(lunarOf('2026-12-22', '23:10')).toMatchObject({ day: 14, zhi: '子' });
    expect(lunarOf('2026-12-23', '00:10')).toMatchObject({ day: 15, zhi: '子' });
  });
});

describe('昨天那一课准不准（r39-2，今日页用）', () => {
  const a = (q: string, at: string, o = {}) => ({ q, date: at, time: '10:00', gong: '小吉', at, ...o });
  it('昨天起两个星期内、没标过的最近一课；标过、当天问的、问过不再提的不出（D-0042 L01-1：原来三天就不问了）', () => {
    const l = [a('今天的', '2026-12-22'), a('前天的', '2026-12-20'), a('昨天的', '2026-12-21'), a('太久', '2026-12-05')];
    expect(askToReview('2026-12-22', l)).toMatchObject({ ask: { q: '昨天的' }, when: '昨天' });
    writeAsks(l);
    markAsk(l[2], true);
    expect(askToReview('2026-12-22')).toMatchObject({ ask: { q: '前天的' }, when: '前天' });
    markAsk(l[1], null);
    expect(askToReview('2026-12-22')).toBeNull();
    expect(askScore(readAsks())).toEqual({ marked: 1, hit: 1 });
  });
  it('早先记下的看病、轻生的不再列', () => {
    writeAsks([a('孩子发烧要不要去医院', '2026-12-21')]);
    expect(readAsks()).toEqual([]);
  });
});

describe('解梦归类与直说（r30-2、p21-N8、r21-1、r21-8、r08-10）', () => {
  it.each([
    ['梦见找工作面试被刷下来', '落选'], ['梦见面试没过，HR说不要我', '落选'], ['投简历一直被拒', '被拒'], ['公司裁员，我被裁了', '被裁'], ['表白被拒绝了', '表白被拒'],
    ['梦到掉发', '掉头发'], ['头发一直掉', '掉头发'], ['头发掉光了', '掉头发'], ['他把我推进水里，我头发全掉光了', '被推'], ['朋友推荐我一家餐厅', '朋友'],
  ])('%s → %s', (q, w) => expect(themeTitle(dreamThemes(dreamText(q)))).toContain(w));
  it('落选、被裁不拿老书的「见官」说好说坏', () => {
    const q = '梦见找工作面试被刷下来';
    expect(oldBooks(q, dreamThemes(q), [], [], {}).tone).toBe('');
  });
  it('没单独说法的几样说一声，平常话不报', () => {
    expect(dreamMissed('奶奶给我包饺子', ['奶奶'])).toEqual(['饺子']);
    expect(dreamMissed('老板当众骂我，PPT全是错别字', ['老板', '骂我'])).toEqual(['错别字']);
    expect(dreamMissed('外婆去世了又活过来跟我说话', ['外婆', '去世', '活'])).toEqual([]);
  });
});

describe('免费次数（D-0039）', () => {
  it('解梦每天三个，同一个梦再点不另算；换三个就用完，第二天又有', () => {
    localStorage.clear();
    for (const q of ['蛇', '蛇', '鱼']) markToolTried('jiemeng', q);
    expect(toolLeft('jiemeng')).toBe(1);
    markToolTried('jiemeng', '牙');
    expect(toolTried('jiemeng')).toBe(true);
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ jiemeng: '2020-01-01#3' }));
    expect(toolLeft('jiemeng')).toBeNull(); // 没用过，三个都在
  });
  it('眼跳、宿曜当天随便改；每项都有标签，首页一句说全', () => {
    localStorage.clear();
    markToolTried('zhanyan', { sign: 'a' });
    markToolTried('suyao', { d: 1 });
    expect([toolTried('zhanyan'), toolTried('suyao')]).toEqual([false, false]);
    expect(TOOL_FREE).toMatch(/解梦每天 3 个.*小六壬每天 1 次/);
    for (const id of ['jiemeng', 'suyao', 'hehun', 'qiming']) expect(freeTag(id)).toMatch(/免费/);
  });
});

describe('起名（r13-7、r13-8、r23-4、r40-11）', () => {
  const D = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
  const lib = ziLib(D('qiming-zi.json')), t81 = shu81(D('qiming-wuge.json')), yy = D('B096-yinyun.json'), sc = { b095: D('B095-sancai.json'), b093: D('B093-sancai.json') };
  const PZ = D('qiming-peizi.json').zi as PoolZi[];
  const num = (z: string) => pinyin(z, { toneType: 'num' });
  const list = (x: string, sex: string, loose = false) => {
    const pool: PoolZi[] = PZ.flatMap((e) => {
      const z = lib.get(e.z);
      return !z || e.z === x || (sex && e.sex && e.sex !== sex) || (sex === '男' && e.lei === '柔') || (sex === '女' && e.lei === '刚') ? [] : [{ ...e, n: strokesOf(z, z.fan), py: num(e.z) }];
    });
    return peizi(x, [strokesOf(lib.get(x)!, lib.get(x)!.fan)], [num(x)], pool, 2, t81, [], yy, sc, loose ? 4000 : 120, !loose, { loose });
  };
  it('连姓谐音：沈凡听着像审犯，配名不出；声调不同的冯子轩不算', () => {
    const say = (n: string) => badSound([...n].map(num), 1)?.word;
    expect([say('沈凡轩'), say('杨伟'), say('冯子轩'), say('王明轩')]).toEqual(['审犯', '阳痿', undefined, undefined]);
    expect(list('沈', '').filter((p) => p.ming.startsWith('凡'))).toEqual([]);
  });
  it('「凡：平凡」排在最后；每个名字标得出偏男、偏女、都行', () => {
    const l = list('周', '');
    const at = l.map((p, i) => (p.ming.includes('凡') ? i : -1)).filter((i) => i >= 0);
    for (const i of at) expect(i).toBeGreaterThan(l.length / 2);
    expect(new Set(l.map((p) => p.sex))).toEqual(new Set(['男', '女', '']));
  });
  it('双胞胎：每对共一个字，另一个字声母、韵母都不同；名字不重复；头几对不连着共一个字', () => {
    for (const x of ['沈', '陈', '李']) {
      const l = twins(list(x, '男', true), list(x, '女', true));
      expect(l.length, x).toBeGreaterThan(3);
      expect(l.some((p) => p.zi === '凡')).toBe(false);
      const all = l.flatMap((p) => [p.a.ming, p.b.ming]);
      expect(new Set(all).size).toBe(all.length);
      expect(l[0].zi).not.toBe(l[1].zi);
      for (const p of l) {
        const i = p.a.ming.indexOf(p.zi);
        expect(p.b.ming[i]).toBe(p.zi);
        const [a, b] = [parsePinyin(p.a.py[1 - i]), parsePinyin(p.b.py[1 - i])];
        expect(a[0] !== b[0] && a[1] !== b[1], p.a.ming + p.b.ming).toBe(true);
      }
    }
  }, 60000);
});

it('小六壬：主会话另出的几句也分得对（2026-12-22 合并复走）', () => {
  const want: Record<string, string> = { 雅思能上7分吗: 'exam', 同事是不是在背后说我: 'bad', 房东会退押金吗: 'money', 钥匙在家里还是在公司: 'find', 孩子怎么还不回家: 'wait', 要不要主动道歉: 'do', 考研能不能上岸: 'exam', 快递什么时候到: 'wait', 我该在家还是在公司: 'which' };
  expect(Object.fromEntries(Object.keys(want).map((q) => [q, askKindOf(q)]))).toEqual(want);
});
