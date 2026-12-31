/**
 * fix16 B2（第七轮修复后回归 regress9）：分享、落地页、免费预告、只看周末和假日、假日地区。
 * 只改说法与假日表，不改等级、不改规则集、不重做基线。每条原资料走一遍，再换资料；同一天分享文字、落地页、详情、免费预告对比。
 */
import { readFileSync } from 'node:fs';
import { rowSay, type CardOpts, type CardRow } from '../src/domain/pickCard';
import { pickSource } from './pickSource';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { basisOf, eventMonth, teaserOf } from '../server/almanac';
import { tierOf, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { caFederal, holidayLine, holidayOf, holidayShort, isGuessYear, usFederal } from '../src/domain/holidays';
import { REGIONS } from '../src/domain/holidayTables';
import { tierTrace } from '../src/domain/plain';
import { QIUYI_HOURS, clockSay, dayShareLines, heedFromCodes, heedItems, shareText, snapChongLine, tierLine, type DayShareOpts } from '../src/domain/share';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { resolve } from 'node:path';
import { whole } from './whole';
import { byText } from './textMatch';

const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => (eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
const opts = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu, x: Partial<DayShareOpts> = {}) =>
  ({ date: d, eventLabel: ev, judged: day(ev, d, couple, zhu), hours: basisOf(d, ev, couple, zhu).hours, ev, shan: zhu?.shan, couple, jiaWord: '我', single: true, fam: '我', ...x }) as DayShareOpts & { judged: AlmanacJudgedData };

describe('B2-03 加拿大联邦法定假日（《加拿大劳工法》第 166 条 10 天）', () => {
  it('2026、2027 逐日：耶稣受难日、维多利亚日（5/25 之前的周一）、劳动节、真相与和解日、感恩节、节礼日', () => {
    expect(caFederal(2026).map(([d]) => d)).toEqual(['2026-01-01', '2026-04-03', '2026-05-18', '2026-07-01', '2026-09-07', '2026-09-30', '2026-10-12', '2026-11-11', '2026-12-25', '2026-12-26']);
    expect(holidayOf('2027-05-24', 'ca')?.name).toBe('维多利亚日'); // 5/25 是周二，前一个周一
    expect(holidayOf('2027-03-26', 'ca')?.name).toBe('耶稣受难日');
    expect(holidayOf('2027-10-11', 'ca')?.name).toBe('感恩节');
    expect(holidayOf('2026-12-28', 'ca')).toBeNull(); // 逢周末前后补哪天由雇主定，不标
    expect(isGuessYear(2030, 'ca')).toBe(false);
    expect(holidayLine(holidayOf('2026-07-01', 'ca')!, 'ca')).toBe('加拿大国庆日，联邦假日');
    for (const [, n] of caFederal(2027)) expect(holidayShort({ name: n }).length).toBeLessThanOrEqual(3);
  });
  it('选日子、日课单的地区按钮与记住的值都认 ca', () => {
    expect(pickSource).toContain("['ca', '加拿大（联邦）']");
    expect(src('ui/ProView.tsx')).toContain('holidayDefault as holRegion'); // 地区由 services/holidayRegion.ts 一处认
    expect(REGIONS).toEqual(expect.arrayContaining(['us', 'ca', 'ca-on', 'ca-bc']));
  });
});

describe('B2-04 美国补假不套两层括号', () => {
  it('六月节逢周六，补假写「六月节补假」', () => {
    expect(holidayOf('2027-06-18', 'us')?.name).toBe('六月节补假');
    expect(usFederal(2027).every(([, n]) => !/）（/.test(n))).toBe(true);
    expect(holidayOf('2027-12-31', 'us')?.name).toBe('元旦补假');
  });
});

describe('B2-01、B2-02 只看周末和假日', () => {
  it('空了按标没标假日说，筛选后不再提示最吉卡还保留工作日', () => {
    const s = pickSource;
    expect(s).toContain("`这个月没有落在${wkWord}的，取消可看全部`");
    expect(s).not.toContain("'这个月没有落在周末的，取消可看全部'");
    expect(s).not.toContain('上面「${bestTag}」的${bestHid.map((d) => md(d.date)).join(\'、\')}也在内');
  });
});

describe('B2-06a、b 婚嫁落地页的降等原因、归忌', () => {
  // 1.40.0（D-0035 F01 组合 A）：太岁冲新人、归忌对婚嫁只提醒——升降一句不再说太岁冲（不发 tb）；归忌回到「婚嫁不降级」短码 gm；旧链接里的 tb 照旧能解
  it('k14：女牛男猪 5/24 太岁冲新娘只提醒——升降一句不说，不发 tb', () => {
    const o = opts('jiaqu', '2027-05-24', { bride: '丑', groom: '亥' });
    const s = dayShareLines(o);
    expect(s.heedCodes.split('.')).not.toContain('tb');
    expect(tierLine(o.judged, { jiaWord: '新人' })).not.toContain('太岁冲新娘');
    expect(heedFromCodes('tb', { bride: '丑', groom: '亥' }, '次吉')).toEqual(['这一年有老讲究说新人宜缓，讲究的先问长辈']); // 第十轮 p11-N1：太岁冲、婚凶年合成一句缓的，旧链接同
  });
  it('m5：5/22 归忌只是闽台通书的嫁娶忌，落地页写「婚嫁不降级」（和全年列表同一说法）', () => {
    const o = opts('jiaqu', '2027-05-22', { bride: '辰', groom: '卯' });
    const s = dayShareLines(o);
    expect(s.heedCodes.split('.')).toContain('gm');
    expect(o.judged.zonghe!.why.some((w) => w.includes('归忌日'))).toBe(false);
    expect(heedFromCodes('gm')).toEqual(['这天是忌远行回家的日子（归忌），婚嫁照常']); // 第八轮三 A5：不说「不降级」
  });
  it('忌月、婚凶年、相害各有短码；已是凶的不说「已降一等」', () => {
    expect(heedFromCodes('f2.kb.hg', { bride: '午', groom: '子' }, '次吉')).toEqual(['这个月不是新娘的大利月，已降一等' /* r14h-1：不写对谁不利 */, '这一年有老讲究说新人宜缓，讲究的先问长辈', '这天和新郎（属鼠）生肖相害，已降一等']);
    expect(heedFromCodes('tb0.f30', { bride: '丑' }, '凶')).toEqual(['这一年有老讲究说新人宜缓，讲究的先问长辈', '这个月不是新娘的大利月' /* r14h-1：不写对谁不利 */]);
  });
});

describe('B2-06d 落地页冲一句说出正冲是哪年生的（分享写「正冲合伙人老王…最要避开」）', () => {
  it('开业 12/18 丙寅日：庚申年生的是正冲', () => {
    // 第八轮 R12：两个正冲干支都列（今日页 tkdc 同一份），不列九十岁以上
    expect(snapChongLine('kaiye', '猴', false, '庚申')).toBe('这天冲属猴的人：庚申年（1980年）、壬申年（1992年）生的是正冲，古书说最要避开；其余属猴的当天留意即可。');
    // 不给干支、安葬、考试照旧
    expect(snapChongLine('kaiye', '猴')).toBe('这天冲属猴的人；属猴的家人当天留意即可。');
    expect(snapChongLine('kaoshi', '马', true, '甲子')).toBe('这天冲属马的人。');
  });
});

describe('B2-07 分享末行写明哪里的钟点', () => {
  afterEach(() => vi.restoreAllMocks());
  it('东八区、多伦多都不写时差（2026-12-17 创始人：都是当地时间起的）', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);
    expect(clockSay('2026-12-18')).toBe('');
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(clockSay('2026-12-18')).toBe('');
    const t = shareText(opts('chuxing', '2026-12-17'));
    expect(t).toContain('（问卦•黄历；时辰按发的人当地时间；传统民俗参考）'); // 盲审七 y58m-2：写明是哪边的时间，仍不写时差
    expect(t).not.toContain('当地钟点；');
  });
  it('选了「按北京时间排」的海外用户也不另写', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    localStorage.setItem('huangli.where', 'cn');
    expect(clockSay('2026-12-18')).toBe('');
    localStorage.removeItem('huangli.where');
  });
});

describe('B2-09 分享升降一句按先后、写到哪一等；配合说人话', () => {
  // 1.28.0（D-0024 第 2 点）：10/17《董公》细判记票后几部书合看已是「平」，换 9/11 同样先降再升的一天
  it('x7 婚嫁 9/11：先降（对公婆不利）再升回，不先「升一等」', () => {
    // x7 我家：Vivian 1996（丙子）为主、阿杰 1994（甲戌），准备结婚
    const j = day('jiaqu', '2027-09-11', { bride: '子', groom: '戌', brideGz: '丙子', groomGz: '甲戌' }, { gz: '丙子', nv: '甲戌' });
    // 1.34.0（D-0031）：这天另有 5 条说忌的旧书讲究，又降一等；仍按先后写，先降后升，最后是这天的等级
    // 第八轮 T1：不再逐级报等级（原断言「几部古书合看本是「上吉」；……降成「次吉」；……升回「上吉」；……降成「次吉」」），好的、坏的各说一次，结果一句
    expect(tierLine(j, { jiaWord: '新人' })).toBe('和新人很合，但这个月不是新娘的大利月，总的还是好一些；不看家里的情况时是「次吉」'); // 第九轮 S1（k1-B2 同型）：结论比不看家里好，不说「好坏相抵」 // 禄日不写（D-0023 第 25 点）；1.40.0（D-0035 F01 ③）旧书讲究对婚嫁不再叠加降等
  });
  it('x1 理发 12/12：空亡日带白话，写「降成「次吉」」，不再「最后是」', () => {
    const j = day('titou', '2026-12-12', undefined, { gz: '庚辰' });
    const line = tierLine(j, { jiaWord: '我', single: true });
    expect(line).toBe('这天是我出生年的空亡日（老书算小不利），所以差一些；不看家里的情况时是「上吉」'); // 第八轮 T1：空亡日说人话、不报「降成「次吉」」；S2：补通用等级（原断言「几部古书合看本是「上吉」；和我的配合：空亡日……，降成「次吉」」）
  });
  it('推回同一等级的，每条都写到哪一等，最后一条正是这天的等级（逐事扫一个月）', () => {
    for (const ev of ['banjia', 'titou', 'chuxing', 'kaiye'] as EventId[]) {
      for (const j of eventMonth('2026-12', ev, undefined, { gz: '庚辰', shan: '子' }).days as AlmanacJudgedData[]) {
        const line = tierLine(j, { jiaWord: '我', single: true });
        if (!line || !tierTrace(j).exact) continue;
        // 第八轮 T1：不逐级报等级（原断言「最后一条正是这天的等级」）；S2：说了「不看家里的情况时」的，正是去掉家里那一层的等级（落地页 v0 同一个数）
        expect(line, `${ev} ${j.date}`).not.toMatch(/最后是|降成「|升成「|升回「|最多只算「|本来算|合看本是/);
        const v0 = /不看家里的情况时是「(.+?)」/.exec(line)?.[1];
        if (v0) expect(v0, `${ev} ${j.date} ${line}`).toBe(tierTrace({ ...j, zonghe: { ...j.zonghe!, xz: undefined } }).final);
        expect(line, `${ev} ${j.date}`).toMatch(/所以更好|所以差一些|好坏相抵|总的还是好一些|所以不宜|出发可以/); // 第九轮 S1：凶、大凶说「所以不宜」
      }
    }
  });
  it('x3 求医：分享不推时辰，和详情同一句「看病的时辰听医院安排」，不说和我相刑', () => {
    const o = opts('qiuyi', '2026-12-17', undefined, { gz: '戊寅' });
    expect(shareText(o)).toContain('照定好的时间去'); // 号是别人定的（D-0042）
    const t = shareText({ ...o, own: true });
    expect(t).toContain(QIUYI_HOURS);
    expect(t).not.toMatch(/相刑，只作提醒|时辰按/);
    expect(pickSource).toMatch(/ev !== 'qiuyi'[^)]*\) { q\.set\('hs', hs\)/);
  });
  it('x5 这个月相冲：说冲谁的生肖，不说「和家里人的配合有一处小不合」', () => {
    const j = day('banjia', '2027-01-23', undefined, { gz: '辛未', nv: '癸酉', shan: '子' });
    const items = heedItems(j, [], { ev: 'banjia', owners: { 未: '丈夫', 酉: '妻子' } }).map((x) => x.text).join('；');
    expect(items).toContain('这个月冲丈夫的生肖（属羊），只提醒');
    expect(items).not.toContain('这个月相冲，只提醒');
  });
  it('k9 推荐时辰又说相害：写明「不影响推荐」', () => {
    for (const f of ['domain/share.ts', 'domain/todayShare.ts', 'domain/calendarShare.ts']) expect(src(f)).not.toContain('，只作提醒，不影响推荐`'); // 第八轮 T1.4：分享的好时辰只列时辰，不再接相害那半句（原断言要写「不影响推荐」）
  });
});

describe('B2-08 免费预告', () => {
  // 1.28.0（D-0024 第 4 点）：往亡日和我三合不再升回，12/26 成「凶」，不当最好；最好的换成 12/21（和我很合升过一等的次吉）
  it('c（y1）：搬家 12/26（往亡）三合不升回、不当最好；免费预告给最好那天的 up', () => {
    // 1.30.0（D-0026 第 1 条，R-YXJ-1T0-001）：入宅表四离「大忌勿用」，原样例 12/21（明天冬至）不能用，12/11 以后没有好日子；up 改看 2027-03
    expect(teaserOf('2026-12', 'banjia', undefined, '2026-12-11', { gz: '壬午', shan: '子' }).best).toBeUndefined();
    // 1.34.0（D-0031）：3/29 另有说忌的旧书讲究排到后面，最好的成了同样升过一等的 3/9
    expect(teaserOf('2027-03', 'banjia', undefined, undefined, { gz: '壬午', shan: '子' }).best).toMatchObject({ date: '2027-03-09', tier: '次吉', up: true });
    expect(tierOf(day('banjia', '2026-12-26', undefined, { gz: '壬午', shan: '子' }))).toBe('凶');
    expect(pickSource).toContain("是好处；${/^这个月/.test(downWhat) ? '' : '这天'}${downWhat}，是老讲究${evened ? '，好坏相抵' : ''}"); // 第九轮二遍回归 N-C：「这个月…」前不加「这天」 // 第九轮 D5（z7-B2）：只在真回到不看家里那一等时说相抵
  });
  it('a（w5）：最好那天就在周末的说一声；不在周末的，另列最近的周末好日子', () => {
    // c7a9865c 选日子重排：原来单写一句「这天正是周末。」「这个月周末没有好日子」，现在并进结论卡每行的小字和「最近的周末好日子」那一行
    const o = { today: '2026-12-25', weekend: (d: string) => [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay()) } as CardOpts, row = (date: string) => ({ day: { date, tier: '上吉' }, tags: ['最近的好日子'] }) as unknown as CardRow;
    expect(rowSay(row('2026-12-26'), o)).toContain('也是周末');
    expect(rowSay(row('2026-12-28'), o)).not.toContain('周末');
    expect(readFileSync('src/domain/pickCard.ts', 'utf8')).toContain('的周末好日子');
  });
  it('b（y3）：出行不写「你家大人」，写是哪两位', () => {
    expect(pickSource).toContain("(zhu.who?.join('、') ?? '我家大人')");
  });
  it('d（y4）：考试、理发这类只看去办的人，免费也不单独一行说冲到家里别人', () => {
    expect(src('ui/AlmanacLeaf.tsx')).toContain('const freeFam = (FOR_WHO.has(event) ? fam.filter((h) => !famOther.includes(h)) : fam)');
  });
});

// ---------------------------------------------------------------- 落地页（组件）
const route = (r: Partial<PickRoute>): PickRoute => ({ event: 'titou', month: '2026-12', date: '2026-12-12', bride: '', groom: '', ...r });
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn((u: string) => (String(u).includes('/verify') ? Promise.resolve(new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } })) : new Promise(() => {}))));
});
afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, '', '#/');
});
const open = (hash: string, r: Partial<PickRoute>) => {
  history.replaceState(null, '', hash);
  render(<StrictMode><PickView entitlement="free" onRetryEntitlement={() => {}} initial={route(r)} onRoute={vi.fn()} /></StrictMode>);
};

describe('B2-05、B2-06c、B2-10 落地页', () => {
  it('普通安床链接没有家庭信息，不推断分享人填过出生年或房子朝向', async () => {
    open('#/pick?e=anchuang&m=2026-12&d=2026-12-26&v=%E6%AC%A1%E5%90%89&s=abc', { event: 'anchuang', date: '2026-12-26' });
    expect(await screen.findByText(whole(/这是分享的人那边算好的结论。/))).toBeTruthy(); // 第八轮 S1：不说「链接没有注明是否使用了家庭资料」（原断言）
    expect(document.body.textContent).not.toContain('没有注明');
    expect(document.body.textContent).not.toContain('按自己家里的情况');
  });
  it('a（x11）：写明降了几等、什么降的，不再「因为家里的情况降了等」', async () => {
    open('#/pick?e=titou&m=2026-12&d=2026-12-12&v=%E6%AC%A1%E5%90%89&v0=%E4%B8%8A%E5%90%89&s=abc', {});
    expect(await screen.findByText(whole(/（家里人的出生年）算的，差了一些：不看家里的情况时是「上吉」。/))).toBeTruthy();
    expect(document.body.textContent).not.toContain('因为家里的情况降了等');
  });
  it('c（r6·w6）：安葬没选坐山，不说按坟的坐山算；带 fz=1 才说', async () => {
    open('#/pick?e=anzang&m=2026-12&d=2026-12-12&v=%E5%B9%B3&s=abc', { event: 'anzang' });
    expect(await screen.findByText(whole(/这是分享的人按过世的人（或主祭的人）的出生年算的。/))).toBeTruthy();
    expect(document.body.textContent).not.toContain('出生年和坟背靠的方向（坐山）算的');
  });
  it('c 带 fz=1：照旧写和坟背靠的方向', async () => {
    open('#/pick?e=anzang&m=2026-12&d=2026-12-12&v=%E5%B9%B3&fz=1&s=abc', { event: 'anzang' });
    expect(await screen.findByText(whole(/这是分享的人按过世的人（或主祭的人）的出生年和坟背靠的方向（坐山）算的/))).toBeTruthy();
  });
  it('c（x8）：订婚分享的好时辰和新娘相破，落地页也说（只作提醒，不影响推荐）', async () => {
    open('#/pick?e=dinghun&m=2027-02&d=2027-02-08&b=%E5%8D%AF&g=%E8%BE%B0&v=%E4%B8%8A%E5%90%89&hs=%E5%8D%88&h=cg.xbp&s=abc', { event: 'dinghun', month: '2027-02', date: '2027-02-08', bride: '卯', groom: '辰' });
    expect(await screen.findByText(whole('好时辰：午时（11–13 点，中午）；午时和新娘（属兔）相破，不碍事') /* 第九轮 RF5：时段词 */)).toBeTruthy();
  });
  it('d（y1）：去掉签名的链接不说成「旧版」', async () => {
    open('#/pick?e=titou&m=2026-12&d=2026-12-12&v=%E6%AC%A1%E5%90%89', {});
    expect(await screen.findByText(byText(/这个链接缺了核对用的末尾一段（可能是旧版链接，或复制时少了一截）/))).toBeTruthy();
  });
  it('B2-10（x6）：v= 空值也出分享卡，说分享内容未通过核对', async () => {
    open('#/pick?e=titou&m=2026-12&d=2026-12-12&v=&s=abc', {});
    expect(await screen.findByText(/分享内容未通过核对，暂不显示原结论/)).toBeTruthy();
    expect(screen.getByText(whole('有人分享给你的日子'))).toBeTruthy();
  });
  it('b、e、f（会员）：「为什么」一行带你这里的等级和同不同，下面不再各说一遍（源码守住，页面见 e2e 证据）', () => {
    const s = pickSource;
    expect(s).toContain('为什么（按你这里算也是「${snap.tier}」）：');
    expect(s).toContain('分享的人那边算是「${snap.tier}」：'); // 第九轮 X11（x6-T1）：原「（和分享时的…不同）」
    expect(s).toContain("!zhu && snap.base === tierOf(snapMine) ? null");
    expect(s).toContain("mineShown || !member ? '。' : '；为什么是这一天，往下看。'");
  });
});
