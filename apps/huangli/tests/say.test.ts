/** 断语最后一道（2026-12-17 创始人：说话跟真人一样，不重复、不说内部的话）。 */
import { describe, expect, it } from 'vitest';
import { dropSaid, say } from '../src/domain/say';
import { oneVoice, plainLine, plainVotes } from '../src/domain/plain';
import { tipKind, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { eventMonth } from '../server/almanac';
import { b050Note, b050Of } from '../server/b050';
import { dayFacts } from '../server/yuxiaji';

describe('断语说人话', () => {
  it('同一个开头只说一次', () => {
    expect(oneVoice('老通书说这天逢「月破日」，诸事难成；老通书说这天逢「三杀」，稍有不利')).toBe('老通书说这天逢「月破日」，诸事难成；又逢「三杀」，稍有不利');
  });
  it('去掉讲算法、凑数的话', () => {
    expect(say('老通书说这天逢「三杀」（只这一部书这么说），稍有不利')).toBe('老通书说这天逢「三杀」，稍有不利');
    expect(say('当天值日的九星「角己」是凶星，古书说办大事碰上它不吉（已算进等级，原话见「各书怎么说」）')).toBe('当天值日的九星「角己」是凶星，古书说办大事碰上它不吉');
  });
  it('几部书怎么说：不说「没有一部说可以」「其余几部没有提到」', () => {
    expect(plainVotes({ yes: [], no: ['玉匣记', '协纪辨方书', '臞仙'] })).toBe('说到的 3 部古书都说不宜');
    expect(plainVotes({ yes: ['协纪辨方书'], no: [] })).toMatch(/^只有《协纪.*》提到这件事，说可以$/);
    expect(plainVotes({ yes: ['协纪辨方书', '臞仙', '董公选择日要览'], no: ['玉匣记'] })).toBe('3 部古书说可以，只有《玉匣记》说不宜');
  });
  it('别处已说过的「老通书说这天逢……」不再单列', () => {
    const xs = [{ text: '《玉匣记》说不宜：这天是月破日（与本月相冲），诸事不宜' }, { text: '老通书说这天逢「月破日」，诸事难成' }, { text: '老通书说这天逢「天火」，稍有不利' }];
    expect(dropSaid(xs).map((x) => x.text)).toEqual([xs[0].text, xs[2].text]);
  });
  it('交节那几句说成整句：先说几点交节、以前的不能用，再说以后哪个时辰能用；交节以前犯了什么不漏半截', () => {
    expect(say('只有北京时间 8:18 以后能用：那时才交清明，交节以前的时辰按上个月算，犯二月妨本身、闭日，别用；交节以后 5–21 点里能用的只有未时（13–15 点，下午）')).toBe('北京时间 8:18 才交清明：交节以前的时辰仍属上个月，对新娘本人不利，又是闭日，别用；交节以后只有未时（13–15 点，下午）能用');
    for (const [x, y] of [['甲申日非执、危、收日', '不是执、危、收日'], ['甲申日既非黄道', '没有天德、月德，也不算「黄道」'], ['收日、黑道日（天刑', '是收日，又是黑道日（天刑）'], ['闭日、九星值角己', '是闭日，又碰上凶星「角己」']]) expect(say(`交节以前的时辰按上个月算，犯${x}，别用；交节以后的时辰也不合适`)).toBe(`交节以前的时辰仍属上个月，${y}，别用；交节以后的时辰也不合适`);
  });
  it('哪天是亥日、冬至不用老通书来说；周堂说轮到不好的一格（w25）', () => {
    for (const [x, y] of [
      ['老通书说这天逢「受死日」「亥日」（彭祖百忌「亥不嫁娶」），不宜用', '这天是亥日（彭祖百忌「亥不嫁娶」），又逢「受死日」，老通书说不宜用'],
      ['老通书说这天逢「冬至日」，稍有不利', '这天是冬至，老通书说稍有不利'],
      ['这天是闭日，又逢「卯日」「土王用事」，不宜用', '这天是闭日，又是卯日，又逢「土王用事」，不宜用'],
      ['老通书说这天逢「安门周堂的凶位」（按农历日子八天轮一回，这天轮到不好的一格），稍有不利', '老通书的「安门周堂」按农历日子八天轮一回，这天轮到不好的一格，稍有不利'],
      ['老通书说这天逢「火星日」，不宜用', '老通书说这天逢「火星日」，不宜用'],
    ]) { expect(say(x)).toBe(y); expect(say(y)).toBe(y); }
  });
  it('《剋择讲义》只提醒的几样：能化解的、另一部书说不忌的分开说（w25）', () => {
    const t = (ev: 'kaitang' | 'famu' | 'banjia', ok: (n: string[]) => boolean) => { for (let i = 0; i < 365; i++) { const b = b050Of(ev, dayFacts(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))); if (ok(b.notes)) return say(b050Note(b)[0]).replace(/，只提醒（等级不变）$/, ''); } return ''; };
    expect(t('kaitang', (n) => n.join() === '开日')).toBe('这天是开日，《剋择讲义》说忌，《玉匣记》说开池塘正宜开日');
    expect(t('famu', (n) => n.join() === '危日,正四废')).toBe('《剋择讲义》说这天逢危日，别的方面都好就能用；这天又是正四废日，书上也忌，但《协纪辨方书》说伐木不忌');
    expect(t('banjia', (n) => n.join() === '白虎日')).toBe('《剋择讲义》说这天逢白虎日，要用麒麟符化解');
    // 荒芜（只算季月）直接说这个月算不算凶（w35）
    for (let i = 0; i < 365; i++) { const f = dayFacts(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)), b = b050Of('dinghun', f); if (b.notes.includes('荒芜日')) expect(b050Note(b)[0]).toContain(`三、六、九、十二月才算凶，这个月${f.monthNo % 3 ? '不算' : '正是'}`); }
  });
  it('几条旧讲究叠着差一些的那天，留意里点了名的几条不说成没事（w45：穿井 06-03、开沟 02-21、安葬 01-06、上梁 01-05）', () => {
    let n = 0;
    for (const ev of ['chuanjing', 'kaigou', 'anzang', 'shangliang'] as const) for (const m of ['01', '02', '06']) for (const d of eventMonth(`2027-${m}`, ev).days as AlmanacJudgedData[]) {
      const why = d.zonghe?.why.find((w) => /^另有 \d+ 条旧书讲究/.test(w));
      if (!why) continue;
      n++;
      expect(say(why)).toMatch(/，叠在一起，所以差一些$/);
      for (const c of d.cautions.filter((x) => tipKind(x) === 'J' || /麒麟日|凤凰日/.test(x))) expect(say(plainLine(c)), `${ev} ${d.date}`).not.toMatch(/能化解|不算凶|能压住|照样能用|不碍事/);
    }
    expect(n).toBeGreaterThan(10);
  });
  it('「古书说」跟着它的话走，不落到后面；四离、四绝写第二天是哪个节气；忌的就是这件事不再说一遍（w57）', () => {
    expect(say(plainLine('四绝日（明日立夏）：修造所忌'))).toBe('这天是四绝日（第二天立夏），古书说不宜修造');
    expect(say('这天是重丧日（十一月癸日；古书说这天办丧事，家里还会再有丧事），古书说不宜入殓')).toBe('这天是重丧日（十一月癸日），古书说这天办丧事，家里还会再有丧事，不宜入殓');
    expect(say('这天是龙神会日（初三；古书说龙神聚会，忌行船），古书说不宜行船')).toBe('这天是龙神会日（初三），古书说龙神聚会，忌行船');
  });
});
