import { describe, expect, it } from 'vitest';
import { eventMonth, suiPoOf, teaserOf } from '../server/almanac';
import { TU_WANG, isTuWang } from '../server/yuxiaji';
import { compareZonghe, tierOf, type EventId } from '../src/domain/almanacShared';
import { zeriPage } from '../server/zeri';
import { SAMPLES } from '../src/domain/sampleSheet';

const first = (ev: EventId, m: string) => [...eventMonth(m, ev).days].sort(compareZonghe)[0];
/** 官网第二十五轮盲审：同级里先给没忌讳的；逢上的写明，等级不变。 */
describe('同级排后：岁破、土王用事', () => {
  it('同级里有不逢岁破的，不先写逢岁破的', () => {
    for (const [ev, m] of [['xiuchu', '2027-02'], ['zhuangxiu', '2027-06'], ['zuoce', '2027-06'], ['chuhuo', '2027-10']] as [EventId, string][]) expect(suiPoOf(ev, first(ev, m).date), `${ev} ${m}`).toBe(false);
  });
  it('《协纪》点名忌的事，逢土王用事都说一声、同级排后，不改等级', () => {
    for (const ev of Object.keys(TU_WANG) as EventId[]) for (const d of eventMonth('2027-01', ev).days) {
      expect(!!d.cautions.some((c) => c.includes(`《协纪辨方书》说忌${TU_WANG[ev]}`)), `${ev} ${d.date}`).toBe(isTuWang(d.date));
      expect(!!d.zonghe!.back?.some((x) => x.startsWith('土王用事')), `${ev} ${d.date}`).toBe(isTuWang(d.date));
    }
    expect(tierOf(eventMonth('2027-01', 'zaizhong').days.find((d) => d.date === '2027-01-29')!)).toBe('上吉');
  });
  it('没单独立规则的事不带', () => expect(eventMonth('2027-01', 'chuxing').days.some((d) => d.cautions.some((c) => c.includes('土王用事')))).toBe(false));
  it('事项页规则写明岁破', () => expect(zeriPage('/zeri/xiuchu', false, new Date('2026-12-31T04:00:00Z')).html).not.toContain('清明、过年和民间忌讳'));
});

describe('第二十五轮：头几位问到的', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('两人属相相冲：结婚、领证、订婚页都答，目录搜得到', () => {
    for (const p of ['jiaqu', 'lingzheng/2027-02', 'dinghun']) expect(html(p), p).toContain('id="chong"');
    expect(html('')).toContain('兔鸡相冲');
  });
  it('订婚全年表每行写冲谁', () => expect(html('dinghun').match(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g)!.length).toBeGreaterThanOrEqual(11));
  it('拆旧和室内装修分得清；元旦约不到人的给上班日', () => {
    expect(html('chaiwu')).toContain('href="/huangli/zeri/zhuangxiu">室内装修</a>');
    expect(html('chaiwu')).toMatch(/约不到人的看/);
  });
});

describe('第二十五轮：目录搜得到、先后说得清', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  const keys = (href: string) => new RegExp(`<li data-k="([^"]*)"[^>]*><a href="${href}"`).exec(html(''))![1].split(' ');
  it('各行各业常说的词落到该去的那件', () => {
    for (const [ev, ws] of [['kaoshi', ['教师编', '教师招聘', '特岗']], ['qiyue', ['三方协议', '租厂房', '设备']], ['anji', ['买设备', '买机器']], ['banjia', ['搬工厂', '搬仓库']], ['kaiye', ['投产', '新厂开业']], ['titai', ['理胎发']]] as [string, string[]][]) for (const w of ws) expect(keys(`/huangli/zeri/${ev}`), `${ev} ${w}`).toContain(w);
  });
  it('回国过年指到专页，想问一件事指到小六壬', () => {
    for (const w of ['回国过年', '过年回家', '过年机票']) expect(keys('/huangli/zeri/chunjie-chuxing'), w).toContain(w);
    for (const w of ['算卦', '占卜', '小六壬']) expect(keys('/huangli/app/#/tuisuan/xiaoliuren'), w).toContain(w);
    expect(html('chunjie-chuxing')).toContain('想赶年夜饭的'); expect(html('maifang')).toContain('看<a href="/huangli/zeri/qiyue">签约交易</a>');
  });
  it('月份那一栏不塞年份，免得压到右边的字（第二十六轮盲审）', () => {
    for (const e of ['banjia', 'titou', 'chubin']) for (const [, lab] of html(e).matchAll(/<b class="lab">([\s\S]*?)<\/b>/g)) expect(lab.replace(/<span class="yy">.*?<\/span>/, '').replace(/<[^>]+>/g, '').length, lab).toBeLessThanOrEqual(4);
  });
  it('不合适的生肖合成一句写', () => expect(html('lingzheng/2027-03')).not.toMatch(/的女方、属/));
  it('正月剃头同级排后，写明有这个说法', () => {
    const d = eventMonth('2027-03', 'titai').days.find((x) => x.date === '2027-03-06')!;
    expect(d.zonghe!.back).toContain('正月（民间有正月不剃头的说法）'); expect(first('titai', '2027-03').date).not.toBe(d.date);
  });
  it('请客的周末让开赤口日，丧事照远近', () => expect(teaserOf('2027-02', 'bairi', undefined, '2026-12-31').weekend?.date).toBe('2027-02-21'));
  it('开工五天逐天写等级', () => expect(html('kaigong')).toMatch(/单按择日书看：初[四五六七八、初]+是「(大凶|凶)」/));
});

describe('第二十六轮', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('写了赤口日的页，说清赤口是什么、算没算进等级', () => {
    for (const p of ['yanke', 'manyue', 'bairi']) expect(html(p), p).toContain('等级已经降了一等');
  });
  it('宴客、拍照有全年一览，搜散伙饭找得到', () => {
    for (const p of ['yanke', 'xiezhen']) expect(html(p), p).toContain('全年一览');
    expect(html('')).toContain('散伙饭');
  });
  it('生肖格换了一天的，写明上面那天也是同一等', () => {
    expect(html('jiaqu/2027-10').replace(/<[^>]+>/g, '')).toMatch(/新娘属猪[^新]*10月30日周六也是平/);
    expect(html('jiaqu/2027-12').replace(/<[^>]+>/g, '')).toMatch(/新娘属龙[^新]*12月16日周四也是平/);
  });
  it('比较要会员、两天各查一次等级免费，都写清', () => { expect(html('jiaqu')).toContain('挑日子、比较、定稿要会员'); expect(html('jiaqu')).toContain('家里给了日子，免费查等级'); });
});

describe('第二十七轮', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('全年一览每行写冲谁，考试除外', () => {
    for (const p of ['anchuang', 'zhuangxiu', 'manyue', 'yanke']) { const y = html(p).split('id="year"')[1]; expect((y.match(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g) ?? []).length, p).toBeGreaterThanOrEqual(9); expect(y, p).toContain('换一天'); }
    expect(html('kaoshi').split('id="year"')[1].split('</section>')[0]).not.toMatch(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/);
  });
  it('一次排好的几张单，都能先看样单', () => { for (const [p, k] of [['jiaqu', 'marriage'], ['anchuang', 'marriage'], ['zhuangxiu', 'zhuangxiu'], ['kaiye', 'kaidian'], ['manyue', 'baobao'], ['chubin', 'sangshi']]) { expect(html(p), p).toContain(`#/pro?sample=${k}`); expect(Object.keys(SAMPLES), k).toContain(k); } });
  it('搜送日子、请期，指到结婚、订婚', () => {
    for (const w of ['送日子', '请期']) for (const p of ['jiaqu', 'dinghun']) expect(new RegExp(`<li data-k="([^"]*)"[^>]*><a href="/huangli/zeri/${p}"`).exec(html(''))![1].split(' '), `${p} ${w}`).toContain(w);
  });
});
describe('第二十七轮：做牙、土地公、试用取消', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('祭祀、祈福写出下两个做牙的日子，腊月十六写尾牙', () => { for (const p of ['jisi', 'qifu']) expect(html(p).replace(/<[^>]+>/g, ''), p).toMatch(/拜初二、十六做牙的，1月9日、1月23日（尾牙），也能前一晚提醒/); });
  it('搜土地公先指到祭祀和提醒', () => { const dir = html(''); for (const h of ['/huangli/zeri/jisi', '/huangli/app/#/tixing\\?to=moon']) expect(new RegExp(`<li data-k="([^"]*)"[^>]*><a href="${h}"`).exec(dir)![1].split(' '), h).toContain('土地公'); });
});
