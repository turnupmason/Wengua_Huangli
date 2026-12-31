/** @vitest-environment jsdom
 * 第十二次外人盲测：选日子 182 句进错 13 句，全是「像」出来的。进一件事要有真凭据；进不去的照平常事答；定死日子的习俗直接说哪天。 */
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { hasNeed, NEED } from '../src/domain/eventNeeds';
import { ALIAS, answered, dayTask, gloomy, searchEvents, type EventSearch } from '../src/domain/eventSearch';
import { sayDo } from '../src/domain/sayDo';
import SearchMore from '../src/ui/SearchMore';

const now = new Date('2026-12-27T12:00:00');
const go = (q: string) => searchEvents(q, now);
const id = (q: string) => { const r = go(q); return r.none || !r.hits.length ? '' : r.hits[0].id; };

describe('进一件事要有真凭据', () => {
  it('每件事都有自己的必要词，事名过得了自己那一关', () => {
    const ids = EVENT_LIST;
    expect(ids.filter((e) => !NEED[e.id])).toEqual([]);
    expect(ids.filter((e) => !hasNeed(e.id, e.label))).toEqual([]);
    expect(ALIAS.flatMap((a) => a.words).length).toBeGreaterThan(1000);
  });
  it.each(['新买的沙发2号送到', '换个大门锁 要看日子不', '收银台想换个位置 有日子讲究吗', '海运寄行李回国 年前寄', '宝宝第一次剪指甲要挑日子吗', '想弄个鱼缸养鱼 下周日', '微信头像想换一个转转运 啥时候换', '过年那几天狗子送去寄养', '换新被子 年前换'])('%s：打分说像也不进，照平常事答', (q) => {
    const r = go(q);
    expect(r.hits).toEqual([]); expect(r.also ?? []).toEqual([]);
    expect(r.none).toMatch(/照平常事看|不用挑日子/); expect(r.none).not.toMatch(/可能是/);
    expect(r.extra?.days?.length).toBeGreaterThan(0);
  });
  it('有凭据的照进', () => {
    expect(['想剪短好多头发 礼拜三得闲', '结昏 明年3月或4月', '下周末想搬家 哪天好', '主梁吊装', '哥哥跟我把老房子分了', '换辆新能源 哪天去提'].map(id)).toEqual(['titou', 'jiaqu', 'banjia', 'shangliang', 'fenjia', 'qiyue']);
  });
  it('相反的不进：离职是辞职，不是入职', () => {
    for (const q of ['想提离职 年终奖发完 二月份哪天提', '辞工', '想辞了现在的活儿 哪天跟老板说']) expect(go(q).hits[0], q).toMatchObject({ id: 'shangren', said: '辞职' });
    expect(id('下月去新公司入职')).toBe('shangren'); expect(go('下月去新公司入职').hits[0].said).not.toBe('辞职');
  });
  it('方向相反、只沾着边的不进', () => {
    for (const [q, not] of [['跟前男友要回之前借他的两万', 'jiechu'], ['还朋友钱 选个日子', 'shoucai'], ['去医院看看刚生完的姐妹', 'qiuyi'], ['见男方父母 初三', 'chuxing'], ['找房东要押金', 'qiyue'], ['想把阳台那堆花盆清掉 这周哪天', 'zaihua'], ['想换手机号', 'qiyue'], ['周三晚上约了保洁上门', 'banjia'], ['猫要生了', 'namao'], ['婆婆住院了 哪天去看她', 'qiuyi'], ['给员工发年终奖 哪天发', 'shangren'], ['刷碗', 'nibi'], ['奶奶去世三周年', 'chubin'], ['退婚纱', 'caiyi'], ['把胡子留起来', 'titou'], ['给走了的爷爷过冥寿', 'yanke'], ['老师让家长去学校一趟 周四', 'ruxue'], ['清明不能回去 在这边烧点纸', 'chuxing'], ['厂里新到一台车床 啥时候开机', 'kaiye'], ['元旦走还是2号走 去佛州', 'qifu']]) expect(id(q), q).not.toBe(not);
    expect(['催他还钱', '借钱给表弟 哪天给', '元旦走还是2号走 去佛州', '公司抽奖年会', '退租 月底跟房东交接', '提前给自己选块墓地', '开荒保洁', '朋友家的狗生了 抱一只', '电影开机', '妈妈住院 哪天好', '想提离职 年终奖发完 二月份哪天提'].map(id)).toEqual(['shoucai', 'jiechu', 'chuxing', 'yanke', 'qiyue', 'qiyue' /* 买墓地看签约那天，原来推「做寿材」（盲审五 w11m-1） */, 'banjia', 'naquan', 'kaiye', '' /* 住院听医生的，不荐日子（盲审六 x56m、x60f） */, 'shangren']);
  });
  it('听着像出了事的，不进哪件事，也不说「照办就好」', () => {
    for (const q of ['公司的钱我拿去赌了 哪天去自首', '催收的说今天不还就去我爸单位闹', '今天阳光很好 适合告别', '能不能有个日子让一切都停下', '我还配有明天吗', '跟谁都说我挺好的其实一点都不好', '堵车堵到想哭']) { const r = go(q); expect(r.hits, q).toEqual([]); expect(r.none, q).not.toContain('照平常事看'); expect(dayTask(q), q).toBe(false); }
  });
  it('已经给了答案的不再说「没找到」；拿不准的、求助的不放行，号码照旧留着', () => {
    const ok = (q: string) => answered(q, go(q));
    for (const q of ['果园打农药', '刷碗', '请师父来家里念经']) expect(ok(q), q).toBe(true);
    for (const q of ['要不要把宠物先安顿好再说', '被网友迷奸 报警有用吗', '他今天回来会不会又那样', '这周末还是下周末跟大家说再会', '晚上要不要把门顶住', '奶奶买菜出去四个钟头了 平时半小时就回 会没事吗']) expect(ok(q), q).toBe(false);
  });
  it('看病、丧事旁边不挂别的事', () => {
    for (const q of ['试管移植 1月20号前后', '流产手术 下周', '下周三给爷爷下葬']) { const r = go(q); expect(r.also ?? [], q).toEqual([]); expect(r.hits.map((h) => h.id).join(), q).not.toMatch(/zaizhong|zaihua|banjia|chuxing/); }
    expect(go('预产期四月五号 想提前一周剖').none).toContain('医生给的几天都可以');
    expect(go('移植胚胎 二月二').none).toContain('听医生的'); expect(go('去吊唁哪天合适').none).not.toContain('照平常事看');
  });
});

describe('照平常事答', () => {
  it('说了哪天的答那天；没说的答今天，再给最近的', () => {
    expect(go('新买的沙发2号送到').extra).toMatchObject({ days: ['2027-01-02'], hour: true });
    const x = go('换个大门锁 要看日子不').extra!; expect(x.near).toBe(true); expect(x.days![0]).toBe('2026-12-27');
  });
  it('猫狗没了、挖鱼池不当成出了事；人的事照旧', () => {
    expect(gloomy('仓鼠没了 想明天埋在楼下')).toBe(false); expect(gloomy('想在院里挖个小鱼池 三月')).toBe(false);
    for (const q of ['狗狗走了我也不想活了', '猫死了我也想死']) expect(dayTask(q), q).toBe(false);
  });
  const draw = async (extra: NonNullable<EventSearch['extra']>) => {
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => { const url = new URL(u, 'http://test'); const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => null }, { supabaseUrl: '', supabaseKey: '' } as never); return new Response(JSON.stringify(res.body), { status: res.status }); });
    const { container: c } = render(<SearchMore {...extra} />);
    await waitFor(() => expect(c.querySelector('p')).not.toBeNull(), { timeout: 30000 });
    return c.textContent!.replace(/[\s\u200b\u2060]/g, '');
  };
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  it('一天的带钟点；全不宜、没有顺的，前后不打架', async () => {
    expect(await draw({ days: ['2027-01-02'], say: '2号', hour: true })).toMatch(/^2号是1月2日（周六）：.*照办.*钟点挑/); cleanup();
    const s = await draw({ days: ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'], say: '下周' });
    expect(s).not.toContain('哪天都平常'); if (/没有特别顺的/.test(s) && /大事不宜/.test(s)) expect(s).toContain('别的日子'); cleanup();
    expect(await draw({ days: ['2027-01-02', '2027-01-03'], say: '', pick: true })).toMatch(/1月2日.*1月3日/);
  });
});

it('定死日子的习俗直接说哪天，不荐日子', () => {
  for (const [q, has] of [['年夜饭订在哪天', '2027年2月5日'], ['初五迎财神几点放炮', '正月初五'], ['给领导拜年 初几去合适', '初三以后'], ['年初二回娘家', '正月初二'], ['拆圣诞树 元旦以后', '1月6日']]) { const r = go(q); expect(r.hits, q).toEqual([]); expect(r.none, q).toContain(has); }
  expect(id('初五开业')).toBe('kaiye'); expect(id('除夕前搬家')).toBe('banjia');
});
it('当伴娘问冲不冲自己，直接答', () => {
  expect(go('闺蜜5月2号结婚让我当伴娘 我属虎有没有冲').none).toContain('不冲属虎的');
  expect(go('闺蜜5月2号结婚让我当伴娘 我属猪有没有冲').none).toContain('正好冲你');
  expect(id('5月2号结婚 我属虎')).toBe('jiaqu');
});
it('事名接在「可以、能、适合」后面读得通', () => {
  expect([['yanke', '周岁'], ['yanke', '剧本杀'], ['jisi', '头七'], ['chuxing', '迪士尼'], ['qiuyi', '核磁'], ['yanke', '唱歌'], ['banjia', '搬办公室']].map(([e, w]) => sayDo(e as never, w))).toEqual(['办周岁', '玩剧本杀', '做头七', '去迪士尼', '做核磁', '唱歌', '搬办公室']);
});
