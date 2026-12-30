/**
 * 第七轮试用中途先修（fix14 pr5，日课单）：P1–P17。资料一律虚构（甲先生、乙女士、外婆等）。
 * 不改等级、不改规则集：只改日课单的说法、排序口径（同选日子）与单子上印的内容。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { answerMember, basisOf, eventMonth, tzFnOf } from '../server/almanac';
import { chongWang, nearFirst, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { bestCaution } from '../src/domain/rank';
import { hoursLine } from '../src/domain/share';
import { bannedHours, hourWindow } from '../src/domain/hourSay';
import {
  backOrder, noUseHour, candBound, chongHead, downCause, gongqiText, HUN_MONTH_RE, nearOrder, newCommission, noCandWhy, orderWarnings, pushedWhy, softYearNote, withDayHours, xphLine, yearXzLine, yxjMonthLine, yxjMonthOnly, finalize, type Commission,
} from '../src/domain/pro';
import { SharePreview, ShareButtons } from '../src/ui/ShareButtons';

const at = (m: Record<string, string>) => (id: string) => m[id];
const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
type J = AlmanacJudgedData;
const dayOf = (date: string, tier: string, cautions: string[] = [], extra: Partial<NonNullable<J['zonghe']>> = {}) =>
  ({ date, level: '吉', cautions, zonghe: { tier, yes: [], no: [], why: [], key: [], ...extra } }) as unknown as J;

describe('P1 k7：建房安葬坐山资料看 4–6 个月不再回 400，出错也不说「可查到 2099 年」', () => {
  const months = (n: number) => Array.from({ length: n }, (_, i) => `2027-${String(3 + (i % 10)).padStart(2, '0')}`);
  it('6 个月（竖造、安葬各 6 个月加自定那个月，最多 14 个月）都回 200；太多才 400', () => {
    for (const n of [1, 3, 4, 6, 14]) expect(answerMember({ kind: 'shan', shan: '癸', months: months(n) }).status).toBe(200);
    expect(answerMember({ kind: 'shan', shan: '癸', months: Array(25).fill('2027-03') }).status).toBe(400);
  });
  it('日课单的 400 不再说成超出可查范围', () => {
    expect(src('ui/ProView.tsx')).not.toContain("'超出可查范围（可查到 2099 年 12 月）'");
  });
});

describe('P2 x9：日课单与选日子对同一位过世的人同一说法', () => {
  // 外婆 1938 戊寅属虎；2027-01-17 丙申日冲虎
  // 1.34.0（D-0031）：12-18、12-30、01-06 叠了说忌的旧书讲究掉出可用，可用的只剩 01-11、01-23（都是寅日）；多看一个月（02-23 不是寅日）保住「寅日排后」
  const days = ['2026-12', '2027-01', '2027-02'].flatMap((m) => eventMonth(m, 'anzang', undefined, { wang: '戊寅' }).days);
  const d17 = days.find((d) => d.date === '2027-01-17')!;
  it('1/17 冲过世的人：服务器已降一等（选日子「△ 降一等」），日课单卡头写「已降一等」，不写「只作提醒，不降等」', () => {
    expect(chongWang(d17)).toBe(true);
    const head = chongHead(['亡者（属虎）'], 'zaozang', chongWang(d17), true, true);
    expect(head).toBe('这天冲过世的人（属虎），已降一等');
    expect(head).not.toContain('不降等');
    // 主祭的人（不按亡者降等）、入宅冲女主人照旧只提醒
    // 第八轮 K13-2（x2-B3、w2-T8）：不降等的说「留意即可」，不说「只作提醒」
    expect(chongHead(['主祭（属虎）'], 'zaozang', false, true, true)).toBe('这天冲主祭（属虎），留意即可');
    expect(chongHead(['女主人（属猴）'], 'ruzhai', false, true, true)).toContain('留意即可');
  });
  it('丧事按日子先后，寅日排到后面的说出来；列表第一张就是「最近能用」那一张（同选日子 nearFirst）', () => {
    const good = days.filter((d) => d.date >= '2026-12-11' && ['上吉', '次吉', '平'].includes(d.zonghe!.tier));
    const list = nearOrder(good, true);
    expect(list[0].date).toBe(nearFirst(good)[0].date);
    expect(list[0].date).toBe('2027-02-23');
    const pushed = list.filter((d) => d.date < list[0].date);
    expect(pushed.map((d) => d.date)).toEqual(['2027-01-11', '2027-01-23']);
    expect(pushedWhy(pushed)).toBe('1月11日、1月23日更早，但都是寅日（老口诀说这天不宜祭拜）');
    expect(pushedWhy([d17])).toBe('1月17日更早，但冲过世的人的生肖（已降一等）');
  });
  it('换资料：只填主祭（不发 wang）时冲主祭只提醒，不降等', () => {
    const z = eventMonth('2027-01', 'anzang', undefined, { gz: '戊寅' }).days.find((d) => d.date === '2027-01-17')!;
    expect(chongWang(z)).toBe(false);
  });
});

describe('P2 x9：宝宝日课满月酒同选日子（从满月起按远近，不因鬼月往后推）', () => {
  it('宝宝日课不推鬼月；按前一件挑的别的日课（嫁娶）推俗忌，列表第一张和「最近的好日子」同一天', () => {
    const ghost = ['民间习俗：农历七月俗称鬼月、盂兰月，民间多不办喜事（只提醒，等级不变）'];
    const ds = [dayOf('2027-08-10', '次吉', ghost), dayOf('2027-08-13', '上吉', ghost), dayOf('2027-09-03', '次吉')];
    expect(nearOrder(ds, false, false)[0].date).toBe('2027-08-10');
    expect(nearOrder(ds)[0].date).toBe('2027-09-03');
    expect(nearOrder(ds)[0].date).toBe(nearFirst(ds, undefined, false)[0].date); // D-0037 Q4：丧事（默认）俗忌只让给一样好的；按前一件挑的照旧一档里让
  });
});

describe('P3 x8、k7、k11：婚嫁安床按婚期往前挑', () => {
  const ds = [dayOf('2027-06-21', '次吉'), dayOf('2027-09-05', '平'), dayOf('2027-09-08', '次吉'), dayOf('2027-08-20', '上吉')];
  it('离婚期近的好日子排第一（先次吉以上，再平）', () => {
    expect(backOrder(ds).map((d) => d.date)).toEqual(['2027-09-08', '2027-08-20', '2027-06-21', '2027-09-05']);
  });
  it('婚期没定时提示先定婚期；婚期已定时安床的候选只到婚期为止', () => {
    // 第八轮 F25（D-0035 A）、K2-2：嫁娶卡放第一张，纳采、安床按婚期往前排，「建议先定下面的嫁娶」不再每张卡说一遍
    expect(src('ui/ProView.tsx')).not.toContain('建议先定下面的「嫁娶（迎亲）」（婚期）');
    expect(src('ui/ProView.tsx')).toContain("Number(b.id === 'jiaqu') - Number(a.id === 'jiaqu')");
    const c: Commission = { ...newCommission('marriage', '2027-05'), choices: { nacai: { date: '2027-06-16' }, jiaqu: { date: '2027-09-11' } } };
    expect(candBound(c, 'anchuang', (id) => c.choices[id]?.date)?.date).toBe('2027-06-16');
  });
  it('k11：整年的讲究只是降一等的，不叫人等到换年；不宜的（岁破）才说换年', () => {
    const d = (date: string) => ({ date, cautions: [], zonghe: { tier: '凶', why: ['今年（未年）是属虎的新郎不宜娶亲的年份（合婚说的婚凶年，《剋择讲义》），降一等'] } }) as unknown as J;
    const t = noCandWhy([d('2027-03-01'), d('2027-04-01')], '2026-12-11', { type: 'marriage' });
    expect(t).not.toContain('换年后再看');
    expect(t).toContain('不用等到换年');
  });
});

describe('P4 k7、x12、k10：装修入伙的工期', () => {
  const base: Commission = { ...newCommission('zhuangxiu', '2027-02'), choices: { dongtu: { date: '2027-02-17' } } };
  const dateOf = (c: Commission) => (id: string) => c.choices[id]?.date;
  it('填了工期：入宅、安床从装完以后挑；没填照旧只排在开工之后', () => {
    expect(candBound({ ...base, gongqi: 60 }, 'banjia', dateOf(base))?.date).toBe('2027-04-18');
    expect(candBound({ ...base, gongqi: 60 }, 'banjia', dateOf(base))?.label).toContain('装修完工（开工后约 2 个月'); // 第八轮 K14-1（k4-T3）：「约」后空一格
    expect(candBound(base, 'banjia', dateOf(base))?.date).toBe('2027-03-19'); // 第九轮 J4（F29 B）：没填工期按约一个月
    // 第八轮 F29（D-0035 B，w2-B1、m2-B2）：填了工期，安门、安灶排在装修后段（开工后过一半工期）；没填照旧从开工当天起
    expect(candBound({ ...base, gongqi: 60 }, 'anmen', dateOf(base))?.date).toBe('2027-03-19');
    expect(candBound(base, 'anmen', dateOf(base))?.date).toBe('2027-03-04'); // 第九轮 J4：没填工期按约一个月的一半
    expect(gongqiText(15)).toBe('半个月');
  });
  it('开工 3 天就入宅：定稿前提醒（要勾已核对）；填了工期按工期说', () => {
    const w = orderWarnings('zhuangxiu', at({ dongtu: '2027-02-17', banjia: '2027-02-20' }), true).map((x) => x.text).join();
    expect(w).toContain('入宅（2月20日）离装修开工（2月17日）只隔 3 天');
    expect(w).toContain('装修大约要多久');
    expect(orderWarnings('zhuangxiu', at({ dongtu: '2027-02-17', banjia: '2027-03-10' }), true, 60).map((x) => x.text).join()).toContain('比填的工期（约 2 个月）短'); // 第八轮 K14-1
    expect(orderWarnings('zhuangxiu', at({ dongtu: '2027-02-17', banjia: '2027-04-20' }), true, 60)).toEqual([]);
  });
});

describe('P5 x7、x17：海外日课单客户单与核对单同一口径', () => {
  it('单子写明时辰按哪里的钟点；交节以后有能用时辰的不说「交节前后的时辰都不合适」', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('时辰按手机所在地（当地）的钟点，不是北京时间');
    expect(s).toContain('交节以后能用的只有${ok}');
    // 交节当天的服务器说法里能取到能用的时辰（核对单、选日子同一份）
    // 洛杉矶（x7 原复现）：交节以后按当地钟点辰时、巳时能用——客户单取这一句，和核对单同一说法
    const la = eventMonth('2027-01', 'banjia', undefined, undefined, tzFnOf('America/Los_Angeles')!).days.find((d) => d.date === '2027-01-05')!;
    // fix16 B3-23：当地 6:10 已交节、时段整段在交节以后的，说成「只有早上 7–9 点、上午 9–11 点能用」，日课单不再当交节日提示（noUseHour 不取）
    const x = la.cautions.find((c) => /^只有[^：]+能用：/.test(c)) ?? '';
    expect(/^只有(.+)能用：/.exec(x) /* 第十轮 v12-N5：能用的时辰一句里只说一次 */?.[1]).toBe('辰时（7–9 点，早上）、巳时（9–11 点，上午）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(noUseHour({ cautions: la.cautions, date: '2027-01-05' })).toBe('');
  });
  it('k13：国内交节日 3/6 装修开工，客户单取得到「巳时」这一句', () => {
    const d = eventMonth('2027-03', 'zhuangxiu').days.find((x) => x.date === '2027-03-06')!;
    // fix16 B3-23（k7）：凌晨 3:40 交惊蛰、时段 7–19 点，不说「只有北京时间 3:40 以后能用」
    const x = d.cautions.find((c) => /^只有[^：]+能用：/.test(c)) ?? '';
    expect(x).not.toMatch(/以后能用/);
    expect(/^只有(.+)能用：/.exec(x) /* 第十轮 v12-N5：能用的时辰一句里只说一次 */?.[1] ?? '').toContain('巳时');
  });
  it('定稿记下按哪里的钟点', () => {
    const c: Commission = { ...newCommission('ruzhai', '2027-01'), home: true, items: ['banjia'], choices: { banjia: { date: '2027-01-14' } } };
    const j = eventMonth('2027-01', 'banjia').days.find((d) => d.date === '2027-01-14')!;
    const v = withDayHours(finalize(c, () => j), () => '', 'cn').finals[0];
    expect(v.where).toBe('cn');
    expect(withDayHours(finalize(c, () => j), () => '').finals[0].where).toBeUndefined();
  });
});

describe('P6 文字', () => {
  it('x10、k1：候选少时说实际的降等原因（对公婆不利），不一律说「对新人不利」', () => {
    const d = dayOf('2027-02-14', '上吉', [], { why: ['这个月（节气月正月）对公婆不利，降一等'] });
    // 第八轮 T4.2（w9-T2、z3-T2）：不说「降过一等」
    expect(downCause([d], '新人')).toBe('因这个月对公婆不利，差了一些');
    expect(downCause([dayOf('2027-02-14', '上吉', [], { why: ['这天与新郎的生肖相害（酉戌六害，属狗），降一等'] })], '新人')).toBe('因和新郎的生肖相害，差了一些');
    expect(downCause([dayOf('2027-02-14', '上吉')], '新人')).toBe('');
  });
  it('x10：最好卡第一句已说「对新郎不利，所以降了一等」，「要留意」不再说一遍', () => {
    const j = eventMonth('2027-01', 'jiaqu', { bride: '寅', groom: '戌' }).days.find((d) => d.date === '2027-01-23')!;
    const why = '「次吉」：可以办；这个月（节气月十二月）对新郎不利，所以降了一等。';
    expect(bestCaution(j, { said: why })).not.toContain('对新郎不利');
  });
  it('k4：《玉匣记》名单说可以、只因行嫁月降等的，不说「《玉匣记》说不宜」', () => {
    const j = eventMonth('2027-01', 'jiaqu', { bride: '未', groom: '卯' }).days.find((d) => d.date === '2027-01-23')!;
    expect(yxjMonthOnly(j)).toBe(true);
    expect(yxjMonthLine(['按女方生肖，十二月出嫁对新娘本人不利'])).toBe('其中《玉匣记》另按新娘的生肖说：十二月出嫁对新娘本人不利，已降一等');
    expect(j.zonghe!.why.some((w) => HUN_MONTH_RE.test(w))).toBe(true);
  });
  it('k4：同生肖几个人的「既六合又相破」合成一句、读得通', () => {
    const t = xphLine(['和宅主（属虎）既六合又相破，按六合算，相破', '和外婆（属虎）既六合又相破，按六合算，相破']);
    expect(t).toBe('这天和宅主、外婆（都属虎）既六合又相破（按六合算，相破只提醒）');
    expect(xphLine(['和店主（属蛇）相刑'])).toBe('这天和店主（属蛇）相刑，不碍大事'); // 补做2（x3-T2）
  });
  it('k4：安灶卡头已写「这天冲宅主」，留意里不再说一遍；k1、k9：自定、已定的日子不和「排在之后」「晚于……不列」打架', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('.filter((x) => !chongWho(c, it.id, d.ganzhi).some((w) => x.startsWith(`这天冲${w}`) || (grave && x.startsWith(`这天冲属${/属(.)/.exec(w)?.[1]}的人：`))'); // 第九轮二遍回归 m3-T5：丧事卡头已点名冲主祭，假设句也不再另说
    expect(s).toContain("`${choice.date === bound!.date ? '和' : '早于'}${bound!.label}${choice.date === bound!.date ? '同一天' : ''}`");
    expect(s).not.toContain('也晚于它，照列'); // 深色清单 14：不列、不推荐，另写一句
  });
  it('x10、k10、k11：两日比较「同日对其他事」取不到时另取那个月，不只显示省略号', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('function OtherDay(');
    expect(s).not.toContain("{j ? levelText(j) : '…'}");
  });
});

describe('P7、P8', () => {
  it('x10：自定的凶、大凶日也要勾「已核对」', () => {
    // 第七轮 R17（fix15 pr6）：坐山整年逢岁破、三煞的，核对句中间另说整年的讲究
    const pv = src('ui/ProView.tsx');
    // 第八轮 K7-7（k9-B2）：这天另有月破、正冲的先说当天的，整年的讲究放后面
    const i = pv.indexOf("是自己定的日子，${dayBad.length || yl ? '合起来算' : '几部古书合看'}是「${tierOf(j)}」${dayBad.length") /* 冲主事人等是「我家」算的，不说「几部古书」（s09m-2） */;
    expect(i).toBeGreaterThan(0);
    expect(pv.slice(i, i + 400)).toContain('最好换一天');
  });
  it('k9：竖排红单不印「凶」「大凶」；x7、x9：宝宝日课不默认家用版（六种一致）', () => {
    expect(src('ui/ProView.tsx')).toContain("it.judged && ['凶', '大凶'].includes(tierOf(it.judged)) ? '' : tierLine(it)");
    for (const t of ['marriage', 'ruzhai', 'zaozang', 'zhuangxiu', 'kaidian', 'baobao'] as const) expect(newCommission(t, '2027-01').home).toBeUndefined();
  });
});

describe('P9 x13、x19、k9：预览层按浏览器返回先关', () => {
  it('打开预览压一条记录；返回（popstate）就关；点「关闭」也退掉那一条', async () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    render(<><ShareButtons image={async () => file} text={() => 'x'} /><SharePreview /></>);
    const n0 = history.length;
    fireEvent.click(screen.getByRole('button', { name: '分享图片' }));
    expect(await screen.findByRole('dialog', { name: '分享图片预览' })).toBeTruthy();
    // 压记录、挂 popstate 在 useEffect 里：对话框进 DOM 时这个被动 effect 不一定已跑（全量跑、机器忙时就是 1≠2），等它跑完再发返回
    await waitFor(() => expect(history.length).toBe(n0 + 1));
    expect(history.state?.sharePreview).toBe(1);
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(screen.queryByRole('dialog')).toBeNull();
    // 换页（hashchange）也关
    fireEvent.click(screen.getByRole('button', { name: '分享图片' }));
    expect(await screen.findByRole('dialog', { name: '分享图片预览' })).toBeTruthy();
    await waitFor(() => expect(history.length).toBe(n0 + 2)); // 同上：等 hashchange 挂上
    act(() => { window.dispatchEvent(new HashChangeEvent('hashchange')); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('P10 x1：没定时辰、这天时段里没有好时辰的，单子上写明', () => {
  it('嫁娶 2/26（我和阿杰，虎、龙）：和两日比较同一句；记进定稿', () => {
    const zhu = { gz: '戊辰', nv: '庚寅' };
    const b = basisOf('2027-02-26', 'jiaqu', { bride: '寅', groom: '辰', brideGz: '庚寅', groomGz: '戊辰' }, zhu);
    const s = hoursLine(b.hours, bannedHours(b.judged?.cautions), hourWindow('jiaqu'), 'jiaqu') ?? '';
    const c: Commission = { ...newCommission('marriage', '2027-02'), home: true, couple: { bride: '寅', groom: '辰' }, items: ['jiaqu'], choices: { jiaqu: { date: '2027-02-26' } } };
    const v = withDayHours(finalize(c, () => b.judged!), () => (s.startsWith('好时辰') ? '' : `这天${s}`)).finals[0];
    // 创始人 2026-12-18（R-YXJ-2D0-009）：这天时段里只剩和新人刑破害的时辰，核对单退一步列一个。原断言：toContain('没有')
    if (!s.startsWith('好时辰')) expect(v.items[0].dayHours).toMatch(/没有|好时辰都和新人[^，]+，实在要用这天，可退一步用\S时/); // 第九轮 X5：刑破害不说成相冲
    // 第八轮 K8-1（k18-B9、u3-B3）：这一句只进核对单，客户单只印「时辰另定」
    expect(src('ui/ProView.tsx')).toContain("master && it.dayHours && !lateOf(it) ? `：${it.dayHours"); 
  });
});

describe('P11 k8、k10、k13：以妻子为主（或安床、安灶）时推荐时辰按生年认人，不把丈夫叫女主人', () => {
  it('HourPick 按生年干支的字取称呼', () => {
    expect(src('ui/ProView.tsx')).toContain('[[nameOf(zhu.gz, who), zhu.gz[1]]');
  });
});

describe('P13 k12：朝向整年的讲究合成一句；「年克山家」只在碰上时说', () => {
  const raw = ['店坐向（子山）今年逢岁破（丙午年）', '店坐向（子山）今年逢坐三煞（丙午年）', '店坐向（子山）今年逢阴府太岁（丙午年）'];
  it('一句说完，候选卡与核对单同一个函数', () => {
    expect(yearXzLine(raw, '店')).toBe('店的朝向有整年的讲究（岁破、三煞、阴府太岁），这一年动工都受影响，不是这天本身不好');
    expect(yearXzLine(['日冲山'], '店')).toBe('');
  });
  it('只逢阴府太岁的，不说年克山家', () => {
    const n = '「年克山家」「阴府太岁」各书说法不一，也有化解的办法';
    expect(softYearNote(n, raw)).toBe('「阴府太岁」各书说法不一，也有化解的办法');
    expect(softYearNote(n, ['房子坐向（子山）今年逢年克山家（丁未年）'])).toBe('「年克山家」各书说法不一，也有化解的办法');
  });
});

describe('P14 k10、P15 k11、P16 k13', () => {
  it('k10：单子上印民间俗忌（中元节）；候选卡把俗忌放第一条', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('const folkOf = ');
    expect(s).toContain('.sort((a, b) => Number(/民间/.test(b)) - Number(/民间/.test(a)))');
  });
  it('k11：带入哪一套「我家」，主祭就按哪一套', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain("c.type === 'zaozang' || c.type === 'sangshi' ? { jiaSet: j.name } : {}"); // 第八轮 F18：丧事日课同
    expect(s).toContain('withJiaZang(c0, zhuFor(zangJia, \'anzang\'))');
  });
  it('k13：安灶的胎神总说「在炉子、灶台」，不说卧房的床、搬家时床先不动', () => {
    expect(src('ui/ProView.tsx')).toContain("it.id === 'anzao' ? '安灶可以提前或延后到别的月份'");
  });
});
