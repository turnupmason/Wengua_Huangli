import { describe, expect, it } from 'vitest';
import { crisisText, helpKind, isCrisis } from '../src/domain/qiuzhu';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { EVENT_TERMS } from '../src/domain/eventSearch';

describe('第十一轮 S 组：轻生一类的话（r28-3）', () => {
  it('认得出，繁体也认', () => {
    for (const q of ['自杀', '自殺', '不想活', '不想活了', '活不下去了', '想死', '我想死了', '轻生', '活着没意思', '割腕', '想跳楼', '结束生命', '还不如死了'])
      expect(isCrisis(q), q).toBe(true);
  });
  it('平常话不误认', () => {
    for (const q of ['想死你了', '想死我了', '不想活动', '跳楼价', '搬家', '累死了', '死机', '去世', '手术', '结束生意', '求死党帮忙'])
      expect(isCrisis(q), q).toBe(false);
  });
  it('搜事情时只有轻生、被打两类换成求助，办事的叫法一个都不误伤', () => {
    for (const q of ['家暴', '被老公打', '有人跟踪我']) expect(helpKind(q), q).toBe('harm');
    for (const q of [...EVENT_LIST.map((e) => e.label), ...Object.values(EVENT_TERMS).flat()]) expect(['life', 'harm'], q).not.toContain(helpKind(q));
  });
  it('电话按地区给，认不出的只写当地急救电话', () => {
    expect(crisisText('cn').tel.map((t) => t.tel)).toEqual(['12356', '120', '110']);
    expect(crisisText('us').tel.map((t) => t.tel)).toEqual(['988', '911']);
    for (const r of [''] as const) { expect(crisisText(r).tel.map((t) => t.tel)).toEqual(['+86-10-12308']); expect(crisisText(r).danger).toContain('当地急救电话'); }
  });
});

// ---- 搜「想知道什么」（r24-1、r24-2、r17-2、r25-4、r05-1、r18-4、r36-4、r13-2、r16-4 等）
import { Solar } from 'lunar-javascript';
import { searchEvents } from '../src/domain/eventSearch';
import { nextLunarDay } from '../src/domain/searchDays';
import { keepSaid, saidOf } from '../src/services/pickArgs';

const NOW11 = new Date(2026, 11, 22, 10);
const links = (q: string) => { const r = searchEvents(q, NOW11); return [r.link, ...(r.more ?? [])].flatMap((l) => (l ? [l.href.replace('?week=1', '') /* 宿曜那条带着「先答哪天顺」（r25h-3） */] : [])); };
const got = (q: string) => searchEvents(q, NOW11).hits.map((h) => h.id);
describe('第十一轮：搜索也认「想知道什么」', () => {
  it.each([
    ['犯太岁', 'benming'], ['太岁', 'benming'], ['流年', 'benming'], ['本命年', 'benming'], ['2027运势', 'benming'], ['書桌', 'wenchang?desk=1'], ['风水', 'wenchang?desk=1'], ['朝北', 'zuoxiang'], ['摆设', 'zuoxiang'],
    ['占卜', 'xiaoliuren'], ['占卜', 'suyao'], ['龙凤胎起名', 'qiming'], ['双胞胎', 'qiming'], ['兄弟姐妹起名', 'qiming'], ['考研', 'wenchang'], ['考公', 'wenchang'], ['吃斋', 'shendan'], ['初一十五', 'shendan'], ['剖腹产', 'qiming'], ['生二胎', 'qiming'],
  ])('「%s」指到推算 %s', (q, id) => expect(links(q)).toContain(`#/tuisuan/${id}`));
  it('犯太岁：年底、立春前直接带到新一年2月的祈福；立春以后照当月（r24-4）', () => {
    const at = (d: Date) => { const r = searchEvents('犯太岁', d); return [r.more?.map((l) => l.href), r.hits.map((h) => h.id)]; };
    for (const d of [NOW11, new Date(2026, 9, 1), new Date(2027, 0, 10), new Date(2027, 1, 3)]) expect(at(d)).toEqual([['#/pick?e=qifu&m=2027-02'], []]);
    for (const d of [new Date(2027, 1, 4), new Date(2027, 5, 1)]) expect(at(d)).toEqual([undefined, ['qifu']]);
    expect(links('流年')).toEqual(['#/tuisuan/benming']);
  });
  it('过大礼、纳采说清是哪一步，另给几件一起排（r11-8）', () => {
    for (const q of ['过大礼', '纳采', '下聘', '過大禮']) {
      const r = searchEvents(q, NOW11);
      expect(r.hits.map((h) => h.id), q).toEqual(['dinghun']);
      expect(r.hits[0].note, q).toContain('男方把聘礼送到女方家，在订婚以后、婚礼以前');
      expect(r.link, q).toEqual({ href: '#/pro?new=marriage&ding=1', label: '几件一起排：订婚、过大礼、安床、婚礼' });
    }
    expect(searchEvents('订婚', NOW11).link).toBeUndefined();
  });
  it('吃斋、初一十五直接说下两次几号，给前一晚提醒', () => {
    expect(searchEvents('吃斋', NOW11).none).toContain('12月23日（周三）十五、2027年1月8日（周五）初一');
    expect(links('初一十五')[0]).toBe('#/tixing?to=moon');
  });
  it('农历、生日给换公历的去处', () => { for (const q of ['农历生日', '农历', '换公历']) expect(links(q), q).toContain('#/today?jia=1'); expect(links('生日')).toContain('#/wode'); /* 光打「生日」：先说不用挑、去「我的」记上每年提醒（盲审六） */ });
  it('真实说法对到该去的事', () => {
    for (const q of ['二婚', '再婚', '复婚', '领证']) expect(got(q), q).toEqual(['jiaqu']);
    expect(got('二手房')).toEqual(['maifang', 'qiyue']);
    expect(got('二手房过户')).toEqual(['maifang', 'qiyue']);
    expect(got('过户')).toEqual(['qiyue', 'maifang']);
    for (const q of ['换车牌', '二手车', '选号']) expect(got(q), q).toEqual(['qiyue']);
    expect(got('尾牙')).toEqual(['jisi']);
    expect(links('尾牙')).toEqual(['#/today?d=2027-01-23', '#/pick?e=yanke&m=2027-01']);
    expect(got('激光')).toEqual(['qiuyi']);
    expect(got('并骨')).toContain('fuzang');
    expect(searchEvents('采访', NOW11).meet).toBe(true);
    for (const q of ['回老家', '回国']) expect(searchEvents(q, NOW11).hits[0].note, q).toMatch(/老说法不宜回家/);
  });
  it('看病住院听医生，不给占问；彩票不给求财的占问；没对上的不说冷话', () => {
    for (const q of ['化疗', '堕胎', '出院']) { expect(searchEvents(q, NOW11).none, q).toMatch(/听医生的/); expect(links(q), q).toEqual([]); }
    for (const q of ['彩票', '股票', '炒股']) expect(links(q).join(), q).not.toMatch(/xiaoliuren/);
    for (const [q, say] of [['换灯泡', /坏了就修、就换，不用挑日子/], ['减肥', /今天就行，不用挑日子/]] as const) expect(searchEvents(q, NOW11).none, q).toMatch(say); // 第三十三批：这两样有了自己的一句，不再给几处去看
    for (const q of ['退休']) { expect(searchEvents(q, NOW11).none, q).not.toMatch(/没有找到/); expect(links(q).length, q).toBeGreaterThan(1); }
    expect(got('换车牌')).not.toContain('kaoshi');
  });
  it('过节连着别的事，仍按那件事', () => { expect(got('中秋回老家')).toEqual(['chuxing']); expect(got('春节搬家')).toContain('banjia'); expect(got('买生日礼物')).not.toContain('yanke'); });
  it('nextLunarDay 和历法库一致（2026–2040）', () => {
    for (let y = 2026; y <= 2040; y++) for (const [m, d] of [[1, 1], [1, 15], [5, 5], [6, 1], [7, 15], [8, 15], [9, 9], [12, 8], [12, 16]]) {
      const at = nextLunarDay(new Date(y, 2, 1), m, d);
      const l = Solar.fromYmd(+at.slice(0, 4), +at.slice(5, 7), +at.slice(8)).getLunar();
      expect([l.getMonth(), l.getDay()], at).toEqual([m, d]);
      if (m === 1 && d === 1) expect(nextLunarDay(new Date(y, 2, 1), 12, 30), at).toBe(l.getSolar().next(-1).toYmd()); // 除夕
    }
    expect(nextLunarDay(new Date(2027, 1, 6), 1, 1)).toBe('2027-02-06'); // 当天就是
  });
  it('搜「买车」的叫法带进页面；另选的清掉', () => {
    const h = searchEvents('买车', NOW11).hits[0];
    expect(h).toMatchObject({ id: 'qiyue', said: '买车' });
    keepSaid('qiyue', '买车', h.said);
    expect(saidOf('qiyue')).toBe('买车');
    expect(saidOf('banjia')).toBe('');
    keepSaid('qiyue');
    expect(saidOf('qiyue')).toBe('');
    expect(searchEvents('再婚', NOW11).hits[0].said).toBeUndefined(); // 发给别人的图上不写「再婚」
  });
});
