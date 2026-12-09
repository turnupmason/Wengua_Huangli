/** 第四轮试用 H（今日页）、L（视觉无障碍）、M（出错弱网离线）区：可直接改的几处小逻辑。 */
import { explainChongSha, gzBirthYears, gzYearOf } from '../src/domain/leafExplain';
import { LEAF_EVENT, OLD_NAME, leafSummary, leafTags, taishenOnly, yiOrder } from '../src/domain/plain';
import { chongFamily, expecting } from '../src/services/jia';
import { relDay } from '../src/ui/TodayView';
import { leafOf, monthCells } from '../server/almanac';
import { jiesuOf } from '../server/today-extra';

describe('H 今日页', () => {
  it('H-15：冲煞换算公历出生年与虚岁（按立春分年）', () => {
    expect(gzBirthYears('庚戌', 2026)).toEqual([{ year: 1970, age: 57 }]);
    expect(gzBirthYears('丙午', 2026)).toEqual([{ year: 2026, age: 1 }, { year: 1966, age: 61 }]);
    expect(gzYearOf('2027-01-20', '丙午')).toBe(2026);
    expect(gzYearOf('2027-03-01', '丁未')).toBe(2027);
    expect(explainChongSha('狗', '庚戌', '北', 2026)).toContain('公历 1970 年出生、今年虚岁 57');
  });
  it('H-02：这天冲到家里谁；生年干支相同是正冲；还没出生的孩子不算，算孕妇（H-29）', () => {
    const jia = { birth: '1970-06-01', nvBirth: '1993-06-01', nanName: '老公', kids: [{ name: '小宝', birth: '2019-06-01' }, { name: '', birth: '2099-10-01' }] };
    expect(chongFamily(jia, '庚戌', '2026-12-08')).toMatchObject([{ name: '老公', zheng: true }]);
    expect(chongFamily(jia, '甲戌', '2026-12-08')).toMatchObject([{ name: '老公', zheng: false }]);
    expect(chongFamily(jia, '己亥', '2026-12-08')).toMatchObject([{ name: '小宝', zheng: true }]);
    expect(chongFamily(jia, '癸酉', '2026-12-08')).toMatchObject([{ name: '妻子', zheng: true }]);
    expect(chongFamily({ single: true, birth: '1970-06-01' }, '庚戌', '2026-12-08')).toMatchObject([{ name: '你', zheng: true }]);
    // D-0021 第 23 点：只认「家有孕妇」勾选，不再按预产期推
    expect(expecting(jia)).toBe(false);
    expect(expecting({ ...jia, pregnant: true })).toBe(true);
  });
  it('H-03：黑道日总评分开大事和平常干活', () => {
    expect(leafSummary('黑道', [], []).text).toContain('平常干活、出门、买卖照常');
  });
  it('H-08：建除标签不再点具体的事（执日不说「收账」）', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '执' })[1].text).toBe('执日 · 守成');
    expect(leafTags({ huangHei: '黄道', jianchu: '收' })[1].text).not.toContain('收账');
  });
  it('H-10：宜忌按常用排，理发剃头排在前头，农牧在后', () => {
    const o = yiOrder(['买猪', '收蜂割蜜', '理发剃头', '安葬', '出行远行']);
    expect(o.slice(0, 2)).toEqual(['出行远行', '理发剃头']);
    expect(o.indexOf('买猪')).toBeGreaterThan(o.indexOf('安葬'));
  });
  it('H-25：忌里的神煞名不算一件事；H-14：老叫法', () => {
    expect(LEAF_EVENT.has('月破（破日）')).toBe(false);
    expect(LEAF_EVENT.has('诸事不宜')).toBe(false);
    expect(LEAF_EVENT.has('嫁娶')).toBe(true);
    expect(LEAF_EVENT.has('理发剃头')).toBe(true);
    expect(OLD_NAME['订婚定亲']).toBe('纳采');
  });
  it('H-30：胎神一行去掉「家里没有孕妇不用管」', () => {
    expect(taishenOnly('这天在门口一带、屋外东南方；这个月在床。家里没有孕妇不用管。')).toBe('这天在门口一带、屋外东南方；这个月在床。');
  });
  it('H-23：今天、明天、昨天', () => {
    expect([relDay('2026-12-09', '2026-12-08'), relDay('2026-12-08', '2026-12-08'), relDay('2026-12-07', '2026-12-08'), relDay('2026-12-20', '2026-12-08')]).toEqual(['明天', '今天', '昨天', '']);
    expect(relDay('2027-01-01', '2026-12-31')).toBe('明天');
  });
  it('H-18：农历七月十五撕页、月历标「中元」', () => {
    expect(leafOf('2027-08-16').festival).toBe('中元');
    expect(monthCells('2027-08').find((c) => c.date === '2027-08-16')).toMatchObject({ sub: '中元', subKind: 'fest' });
    expect(leafOf('2027-08-15').festival).toBe('');
  });
  it('H-26：正月初五「破五」、初九「拜天公」、元宵写南洋「十五暝」', () => {
    expect(jiesuOf('2027-02-10')[0]).toEqual(['破五', expect.stringContaining('财神')]);
    expect(jiesuOf('2027-02-14')[0]).toEqual(['拜天公', expect.stringContaining('福建')]);
    expect(jiesuOf('2027-02-20')[0][1]).toContain('Chap Goh Mei');
  });
});

describe('M 断网', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });
  it('M-06：选日子结果存在本机，断网时还能看；不是会员（403）不给旧的', async () => {
    const answer = { days: [{ date: '2031-03-02' }] };
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(answer), { status: 200 })));
    const api = await import('../src/services/api');
    expect(await api.fetchEvent('2031-03', 'banjia')).toEqual(answer);
    const kept = JSON.parse(localStorage.getItem('huangli.event.v1')!);
    expect(Object.values(kept)).toEqual([answer]);
    // 断网：内存里没有的那一次，拿本机存的
    localStorage.setItem('huangli.event.v1', JSON.stringify({ [Object.keys(kept)[0].replace('2031-03', '2031-06')]: answer }));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(await api.fetchEvent('2031-06', 'banjia')).toEqual(answer);
    // 不是会员了：不给旧的
    localStorage.setItem('huangli.event.v1', JSON.stringify({ [Object.keys(kept)[0].replace('2031-03', '2031-07')]: answer }));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 403 })));
    await expect(api.fetchEvent('2031-07', 'banjia')).rejects.toBeInstanceOf(api.AlmanacLocked);
    api.forgetMemberAlmanac();
    expect(localStorage.getItem('huangli.event.v1')).toBeNull();
  });
  it('M-01：断网提示以句号结束，不和「重试」粘成「再试重试」', async () => {
    const { errText } = await import('../src/services/api');
    vi.stubGlobal('navigator', { onLine: false });
    expect(errText(new Error('x'), '黄历')).toBe('网络断了，黄历暂时打不开；连上网会自动再试。');
  });
});
