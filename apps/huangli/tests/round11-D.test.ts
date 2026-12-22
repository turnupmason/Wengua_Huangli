/** 第十一轮 D 组：解梦、小六壬、推算首页、免费次数、起名、关煞。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pinyin } from 'pinyin-pro';
import { describe, expect, it } from 'vitest';
import { badSound, parsePinyin, peizi, shu81, strokesOf, twins, ziLib, type PoolZi } from '../src/domain/qiming';
import { askScore, askToReview, markAsk, readAsks, writeAsks } from '../src/domain/asks';
import { ASK_SAY, GONGS, askKindOf, lunarOf } from '../src/domain/xiaoliuren';
import { TOOL_FREE, freeTag, markToolTried, toolLeft, toolTried } from '../src/domain/dianji';
import { dreamMissed, dreamThemes, oldBooks, themeTitle } from '../src/domain/dreamPlain';
import { dreamText } from '../src/domain/dream';
import { crisisText, helpInDream, helpKind } from '../src/domain/qiuzhu';

describe('人命、身体、人身安全的事不占（r28-1）', () => {
  it.each([
    ['孩子发烧要不要去医院', 'ill'], ['宝宝烧到39度怎么办', 'ill'], ['流血不止', 'ill'], ['怀孕肚子疼要紧吗', 'ill'], ['老人摔了一跤撞到头', 'ill'], ['见红了要不要去', 'ill'], ['误食了洗洁精', 'ill'],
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
    expect(crisisText('hk', 'ill').danger).toContain('当地急救电话');
  });
  it('解梦：写的是真事才拦，梦照样解', () => {
    expect(helpInDream('孩子发烧要不要去医院')).toBe('ill');
    expect(helpInDream('活着没意思，想死')).toBe('life');
    expect(helpInDream('梦见流血要不要紧')).toBeNull();
    expect(helpInDream('掉牙流血')).toBeNull();
    expect(helpInDream('跳楼')).toBeNull();
  });
});

describe('小六壬答所问（r01-5、r06-7、r39-7、r25-2）', () => {
  it.each([['期末高数能不能过', 'exam'], ['考研初试能不能过', 'exam'], ['晚上打球会不会输', 'win'], ['他会不会主动找我', 'love'], ['要不要辞职去旅行', 'work'], ['周五 release 顺不顺', 'work'], ['周末去拍照好不好', 'trip'], ['钥匙丢哪了', 'find'], ['快递什么时候到', 'wait'], ['这笔生意做不做得成', 'money'], ['这件事能不能成', 'other']])('%s → %s', (q, k) => expect(askKindOf(q)).toBe(k));
  it('六宫每类都有话，问输赢的说得出赢面', () => {
    for (const g of GONGS) for (const k of ['exam', 'love', 'work', 'win', 'trip', 'other'] as const) expect(ASK_SAY[g.name][k].every(Boolean), `${g.name}${k}`).toBe(true);
    for (const g of GONGS) expect(ASK_SAY[g.name].win[0]).toMatch(/赢面|输面|输赢/);
  });
  it('r25-1：23 点起算明天的子时，农历也按明天', () => {
    expect(lunarOf('2026-12-22', '22:59')).toMatchObject({ day: 14, zhi: '亥' });
    expect(lunarOf('2026-12-22', '23:10')).toEqual(lunarOf('2026-12-23', '00:10'));
  });
});

describe('昨天那一课准不准（r39-2，今日页用）', () => {
  const a = (q: string, at: string, o = {}) => ({ q, date: at, time: '10:00', gong: '小吉', at, ...o });
  it('昨天起三天内、没标过的最近一课；标过、当天问的、问过不再提的不出', () => {
    const l = [a('今天的', '2026-12-22'), a('前天的', '2026-12-20'), a('昨天的', '2026-12-21'), a('太久', '2026-12-10')];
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
