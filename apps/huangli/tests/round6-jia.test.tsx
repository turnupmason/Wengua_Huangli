/** 第五轮试用 B（我家）、E（分享）区「可直接改」的几处：只改显示、说法与请求里带什么，不改等级。 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { chongLine, jiBody, shareHeed, shareReasons, todayShare } from '../src/domain/share';
import { loadStore, shareFam, type Jia } from '../src/services/jia';
import { JiaCard, jiaSummary } from '../src/ui/JiaCard';
import { PickView, type PickRoute } from '../src/ui/PickView';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const putSets = (sets: Jia[], cur = 0) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets }));
const route = (r: Partial<PickRoute>): PickRoute => ({ event: 'jiaqu', month: '2027-03', date: null, bride: '', groom: '', ...r });
const bodies: string[] = [];
beforeEach(() => {
  localStorage.clear();
  bodies.length = 0;
  vi.stubGlobal('fetch', vi.fn((u: string, init?: RequestInit) => (bodies.push(`${decodeURIComponent(u)} ${String(init?.body ?? '')}`), new Promise(() => {}))));
});
afterEach(() => vi.unstubAllGlobals());

const ajie: Jia = { name: '我们俩', engaged: true, nanName: '阿杰', birth: '1990-08-20', nvName: '小唐', nvBirth: '2001-03-15', lead: '妻子' };

describe('婚嫁生肖框（B-01、B-02、B-33）', () => {
  it('以新娘为主：名字仍对男方、女方，不对调', () => {
    putSets([ajie]);
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({})} onRoute={() => {}} />);
    expect(screen.getByText('阿杰的生肖')).toBeTruthy();
    expect(screen.getByText('小唐的生肖')).toBeTruthy();
    expect((screen.getByLabelText('男方生肖') as HTMLSelectElement).value).toBe('午');
    expect((screen.getByLabelText('女方生肖') as HTMLSelectElement).value).toBe('巳');
  });
  it('订婚也能选新人生肖', () => {
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ event: 'dinghun' })} onRoute={() => {}} />);
    expect(screen.getByLabelText('女方生肖')).toBeTruthy();
  });
  it('新人生肖不带进别的事的请求（E-26）', async () => {
    putSets([{ single: true, birth: '1990-06-15', shan: '子' }]);
    localStorage.setItem('huangli.couple', JSON.stringify({ bride: '寅', groom: '辰' }));
    render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({ event: 'banjia', month: '2099-01' })} onRoute={() => {}} />);
    await waitFor(() => expect(bodies.some((b) => b.includes('"e":"banjia"'))).toBe(true));
    expect(bodies.some((b) => /"(couple|b|g)":/.test(b))).toBe(false);
  });
});

describe('链接带的另一处房子（E-25、E-13）', () => {
  it('当前这一套没有这一处：说一声，能切到有的那一套；不带自己起的地名', () => {
    putSets([{ name: '爸妈家', single: true, birth: '1960-01-01', shan: '卯' }, { name: '我们家', single: true, birth: '1990-06-15', places: [{ name: '新房', shan: '子' }] }]);
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ event: 'dongtu', month: '2027-01', date: '2027-01-05', place: '新房' })} onRoute={() => {}} />);
    expect(screen.getByText(/链接是按分享人那边一处房子的大门朝向挑的/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '切到「我家」' })).toBeTruthy();
  });
  it('没填「我家」的人：说是通用结论，不说「你的我家」', () => {
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ event: 'banjia', month: '2027-01', date: '2027-01-23', place: '新租的房' })} onRoute={() => {}} />);
    expect(screen.getByText(/下面是通用结论（不按哪一处房子算）/)).toBeTruthy();
  });
});

describe('为谁办（E-32、B-40）', () => {
  it('同一年生的两个孩子，链接带序号认得出第二个', () => {
    putSets([{ single: true, birth: '1990-06-15', kids: [{ name: '甲宝', birth: '2020-03-01' }, { name: '乙宝', birth: '2020-09-01' }] }]);
    const seen: PickRoute[] = [];
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ event: 'titou', who: '庚子2' })} onRoute={(r) => seen.push(r)} />);
    expect(screen.getByRole('button', { name: '乙宝' }).getAttribute('aria-pressed')).toBe('true');
    // 第六轮 E-20：地址里改写成「生肖＋同生肖序号」（不带出生年），旧的干支链接照认
    expect(seen.at(-1)?.who).toBe('子2');
  });
  it('考试不列不满三岁的孩子', () => {
    putSets([{ single: true, birth: '1990-06-15', kids: [{ name: '小希', birth: new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10) }] }]);
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ event: 'kaoshi' })} onRoute={() => {}} />);
    expect(screen.queryByRole('button', { name: '小希' })).toBeNull();
  });
});

describe('D51 孩子生日与会员权益', () => {
  it('免费选剃胎头，先填宝宝生日即可保存，权益区不把出生年计算当成会员专属', async () => {
    const { container } = render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({ event: 'titai' })} onRoute={() => {}} />);
    fireEvent.click(screen.getByText((_, el) => el?.className === 'alm-jia-must' && /点这里加孩子的生日/.test(el.textContent ?? '')));
    const birth = await screen.findByLabelText('宝宝的生日');
    expect(container.querySelector('.alm-jia input')).toBe(birth);
    expect(screen.getByText((_, el) => el?.tagName === 'P' && /大人的生日可以不填/.test(el.textContent ?? '')) /* 句尾不拆行的 span 把这句分成两段 */.compareDocumentPosition(birth) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const benefits = container.querySelector('.pick-benefits')!;
    expect(benefits.textContent).toContain('填好生日，就能看');
    fireEvent.change(birth, { target: { value: '2026-11-20' } });
    fireEvent.click(container.querySelector('.alm-jia-ok')!);
    expect(loadStore().sets[0].kids).toEqual([{ name: '宝宝', birth: '2026-11-20' }]);
    expect(benefits.textContent).toMatch(/逐日比较.*每个日子和孩子合不合、冲不冲.*哪个时辰好/);
    expect(benefits.textContent).not.toContain('这个月最好的那天和简单的说法免费看'); // 尚未返回首选
    expect(benefits.textContent).not.toMatch(/填好生日，就能看|按你|全年候选/);
  });
  it('会员选满月酒，填预产期后展开更多资料，保留原家庭和新孩子', async () => {
    putSets([ajie]);
    const { container } = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route({ event: 'manyue' })} onRoute={() => {}} />);
    fireEvent.click(await screen.findByText((_, el) => el?.className === 'alm-jia-must' && /点这里加孩子的生日/.test(el.textContent ?? '')));
    const birth = new Date(Date.now() + 200 * 864e5).toISOString().slice(0, 10); // 预产期最晚填到一年后；原来写「明年 1 月 15 日」，年初跑就超了
    fireEvent.change(await screen.findByLabelText('宝宝的生日'), { target: { value: birth } });
    fireEvent.click(screen.getByText(/更多资料（孩子称呼/));
    fireEvent.change(screen.getByLabelText('孩子的称呼（可不填）'), { target: { value: '小满' } });
    fireEvent.click(container.querySelector('.alm-jia-ok')!);
    expect(loadStore().sets[0]).toMatchObject({ ...ajie, pregnant: true, kids: [{ name: '小满', birth }] });
  });
  it('只有链接里的生肖时，不假设已经知道孩子生日', () => {
    const { container } = render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({ event: 'titai', who: '午' })} onRoute={() => {}} />);
    expect(container.querySelector('.pick-benefits')?.textContent).toContain('按链接里孩子的生肖，看每个日子合不合、冲不冲');
  });
});

describe('「我家」表单（B-23、B-25、B-26、B-42）', () => {
  const save = () => screen.getByRole('button', { name: '保存' }) as HTMLButtonElement;
  it('加了一个孩子什么都没填，不挡保存', () => {
    render(<JiaCard />);
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1990-06-15' } });
    fireEvent.click(screen.getByRole('button', { name: '＋ 加一个孩子' }));
    expect(save().disabled).toBe(false);
  });
  it('1901年以前的生日不能存', () => {
    render(<JiaCard />);
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1850-01-01' } });
    expect(save().disabled).toBe(true);
    expect(screen.getByText(/最早只能查到1901年/)).toBeTruthy();
  });
  it('准备结婚两人都填了，不用选以谁为主', () => {
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('button', { name: '准备结婚' }));
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1990-06-15' } });
    fireEvent.change(document.querySelector('input[name="nvBirth"]')!, { target: { value: '1992-03-01' } });
    expect(save().disabled).toBe(false);
  });
});

describe('摘要（B-07、B-09、B-20、B-21）', () => {
  const j: Jia = { single: true, birth: '1990-06-15', noHouse: true, places: [{ name: '美甲店', shan: '子', shop: true }, { name: '新房', shan: '酉' }] };
  it('只有店铺一处时写店名；另一处写坐山、标店铺', () => {
    expect(jiaSummary(j, '美甲店')).toContain('按美甲店（店铺）挑：大门朝南；另有新房大门朝东（坐酉山）');
    expect(jiaSummary({ ...j, places: [j.places![0]] }, '美甲店')).toContain('美甲店（店铺）大门朝南');
  });
  it('不看房子的事只写人', () => {
    expect(jiaSummary(j, '', true)).not.toContain('新房');
    expect(jiaSummary(j, '', true)).toContain('这件事不看房子朝向');
  });
});

describe('分享的说法（E-02、E-03、E-09、E-12、E-15、E-20、E-31）', () => {
  it('按谁算用这一套的名字', () => {
    expect(shareFam({ single: true })).toBe('我');
    expect(shareFam({ single: true, nanName: '王姐' })).toBe('王姐');
    expect(shareFam({ name: '我家' })).toBe('我家');
    expect(shareFam({ name: '张哥家' })).toBe('张哥家');
  });
  it('冲煞：点名冲到谁；家里都核过、小事不再叫人请择日师', () => {
    expect(chongLine('甲子')).toBe('这天冲属马、煞南；属马的家人当天留意即可');
    expect(chongLine('甲子', { names: ['婆婆'] })).toBe('这天冲属马、煞南；冲到婆婆（属马）：当天留意即可' /* fix15 T20；fix16 A01a：不再叠「要去的可以另挑」；第八轮 R5：不说「不主事」 */);
    expect(chongLine('甲子', { known: true })).toBe('这天冲属马、煞南');
    expect(chongLine('甲子', { small: true })).toBe('这天冲属马、煞南');
  });
  const z = (yes: string[], no: string[], why: string[] = [], xz?: AlmanacJudgedData['zonghe'] extends infer T ? T extends { xz?: infer X } ? X : never : never) =>
    ({ date: '2027-01-05', level: '吉', ganzhi: '甲子', lunarLabel: '腊月初八', reasons: [], ji: [], cautions: [], jianchu: '成', zonghe: { tier: '次吉', yes, no, why: ['综合', ...why], key: [], xz } }) as unknown as AlmanacJudgedData;
  it('「只有《X》说不宜」不说两遍；整年朝向的提醒缩成一句', () => {
    const j = z(['玉匣记', '鳌头'], ['臞仙']);
    const why = shareReasons(j);
    expect(why.some((w) => w.includes('只有《臞仙肘后神枢》说不宜'))).toBe(true);
    expect(shareHeed(j, why)).not.toContain('只有');
    const j2 = z(['玉匣记', '鳌头', '协纪'], [], [], { veto: [], minor: [], good: [], notes: ['年克山家、阴府太岁：各书不一'] } as never);
    expect(shareHeed(j2, [])).toBe('这一年房子朝向稍有不利（各书说法不一）');
  });
  it('黄道吉日改说黄道日；「很合（…（…）…）」不套括号', () => {
    const j = z(['玉匣记', '鳌头'], [], ['黄道'], { veto: [], minor: [], good: ['本命甲天乙贵人在子日'], notes: [] } as never);
    const why = shareReasons({ ...j, zonghe: { ...j.zonghe!, tier: '上吉' } }, { 甲: '我' }, true, '我');
    expect(why).toContain('这天是黄道日');
    // 第六轮 E-06、P-05：升降合成一句，不写家里人出生年的细节
    expect(why.join('；')).toContain('和我很合，所以更好；不看家里的情况时是「次吉」'); // 第八轮 T1、S2：不报升降、补通用等级（原断言「几部古书合看本是「次吉」；和我很合，升成「上吉」」）
    expect(why.join('；')).not.toMatch(/出生年的「贵人」/);
  });
  it('今日分享：神煞名和事项分开说', () => {
    const t = todayShare({ date: '2026-12-22', lunarLabel: '冬月初三', ganzhi: '甲子', huangHei: '黑道', yi: [], ji: ['月破（破日）', '祈福还愿'] }, undefined, undefined, false, undefined, { jiesu: '做冬。', jiaojie: '北京时间 5:50 交冬至' });
    // 第六轮 E-03：先说大结论，书上单列的事放后面
    expect(jiBody(t)).toBe('大事另挑日子（逢破日）；另忌祈福还愿'); // 第 33 批第 11 组：没有宜的事那天，图和字一律写这一句（原来总评没提「上班照常」的那几天漏了）
    expect(t.jiesu).toBe('做冬');
    expect(t.jieTime).toBe('北京时间 5:50 交冬至');
  });
});

// 点了「按哪一套资料看」会把资料留在 jia.ts 的页内缓存里，放最后，免得影响别的用例
describe('换套（B-02）', () => {
  it('打开别人分享的生肖后，点自己的那一套就用那一套的新人', () => {
    putSets([{ name: '我们家', single: true, birth: '1985-01-01' }, { ...ajie, name: '女儿婚事' }]);
    render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={route({ bride: '寅', groom: '子' })} onRoute={() => {}} />);
    expect((screen.getByLabelText('男方生肖') as HTMLSelectElement).value).toBe('子');
    fireEvent.click(screen.getByRole('button', { name: '女儿婚事' }));
    expect((screen.getByLabelText('男方生肖') as HTMLSelectElement).value).toBe('午');
    expect((screen.getByLabelText('女方生肖') as HTMLSelectElement).value).toBe('巳');
  });
});

describe('第九轮 D7 × 选日首屏折叠栏', () => {
  it('还没存过「我家」、整页重载前填到一半的草稿：重载后表单开着、草稿接回', async () => {
    sessionStorage.setItem('huangli.jia.draft', JSON.stringify({ cur: 0, adding: false, who: 'single', draft: { single: true, birth: '1990-05-05' } }));
    try {
      const { container } = render(<PickView entitlement="free" onRetryEntitlement={() => {}} initial={route({ event: 'banjia', month: '2099-01' })} onRoute={() => {}} />);
      await waitFor(() => expect([...container.querySelectorAll<HTMLInputElement>('.alm-jia-body input')].some((i) => i.value === '1990-05-05')).toBe(true));
      expect(container.querySelector<HTMLDetailsElement>('details.alm-jia')?.open).toBe(true);
    } finally { sessionStorage.clear(); }
  });
});
