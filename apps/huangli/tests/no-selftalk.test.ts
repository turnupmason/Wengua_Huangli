/**
 * 创始人 2027-01-02：「检查所有废话，啰嗦，自言自语」。删掉后用户知道的、能做的没少，就是废话。
 * 这里把全部事项两个月的判语按核对单的样子印出来，再把按事网页逐页排出来，这几类话一句都不许有。
 */
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { EVENTS } from '../server/yuxiaji';
import { topicEvents, zeriPage } from '../server/zeri';
import { withPlace } from '../src/domain/placeOf';
import { say } from '../src/domain/say';
import { sortCautions } from '../src/ui/ProView';

const HUSK = /不加分|这里只说明|约一半日子|别处照用|不用理会|心里有个数|只作(民俗)?参考|仅供参考|不必太在意|供你参考|留意即可|已经算进|想另挑日子的|轮着排|各书排法不一|哪天同时碰上|再请懂行的人看|(，|；)(不影响等级|不降等级|没算进等级|不算票)/;
describe('不许有废话、自言自语', () => {
  it.each(['2027-03', '2027-10'])('核对单上的判语，书名后面有卷名章节 %s', (ym) => {
    const bad = new Set<string>(), bare = new Set<string>();
    for (const { id } of EVENTS) for (const d of eventMonth(ym, id, { bride: '午', groom: '卯' }).days) {
      const s = sortCautions([...d.cautions, ...(d.ziliao ?? [])]);
      for (const x of [...s.main, ...s.minnan]) {
        const t = say(x);
        if (HUSK.test(t)) bad.add(`${id} ${t}`);
        if (/《/.test(t) && withPlace(t, id) === t && !/《[^》]+》(卷|「|第.期|下卷)|荆楚岁时记/.test(t)) bare.add(`${id} ${t}`);
      }
    }
    expect([...bad]).toEqual([]);
    expect([...bare]).toEqual([]);
  }, 60_000);

  // 一个进程里全排要一分多钟，分四份跑
  it.each([0, 1, 2, 3])('按事网页逐页看 %i', (k) => {
    const bad: string[] = [], now = new Date('2027-01-02T16:00:00Z');
    for (const p of ['', 'jiaqu', ...topicEvents].filter((_, i) => i % 4 === k)) {
      const r = zeriPage(`/zeri/${p}`, false, now) as { html: string };
      const t = r.html.replace(/<(script|style)[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace('传统民俗文化，仅供参考', '');
      const m = HUSK.exec(t);
      if (m) bad.push(`${p} ${t.slice(Math.max(0, m.index - 40), m.index + 30)}`);
    }
    expect(bad).toEqual([]);
  }, 60_000);
});

describe('核对单写明卷名章节', () => {
  it('书名后面接卷次、章名；同一部书只写一次；已经写了的不重复', () => {
    const s = withPlace('《剋择讲义》说这天逢天瘟日，别的方面都好就能用', 'banjia');
    expect(s).toMatch(/^《剋择讲义》第六期「归火入宅忌例」说/);
    expect(withPlace(s, 'banjia')).toBe(s);
    expect(withPlace('这天冲属马的', 'banjia')).toBe('这天冲属马的');
  });
});
