/** 「今天对你」（src/domain/forMe.ts）要的黄历等级：和今日页常看、选日子同一个接口、同一个判定（免费，生日不上传）。首页、分享图、小组件都从这里取。 */
import { isJot } from '../domain/homeSay';
import { memoOf } from '../domain/after';
import type { EventId } from '../domain/almanacShared';
import { atPlate, leftOf, notHour } from '../domain/drive';
import { FOR_ME_EVENTS, festive, forMe, forMeCard, forMeLine, saidOf, type ForMe, type Now, type Tiers } from '../domain/forMe';
import { nowClock } from '../domain/almanacShared';
import { fetchOften } from './api';
import { digest, homeNow } from './digest';
import { doneDates, isSmall, withFar, withSoon } from './homeLine';
import { goAt, readDrive } from './drive';
import { elderly, mournYear } from './family';
import { gzFor, loadStore, meBirth, type Jia, jiaDue, overdue } from './jia';
import { daysTo } from './picked';
import { dayNo } from '../domain/dayTip';
import { forName, pickDefaults, pickDefaultsFor } from './pickArgs';
import { closeTa } from './ta';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const curJia = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };

/** 从 from 起 n 天黄历那几件事的等级（按我家算）；接口一次 8 天。白天没有能用的时辰的不算吉日，和常看一样。 */
export async function forMeTiers(from: string, n: number, jia: Jia = curJia()): Promise<{ date: string; tiers: Tiers }[]> {
  const at = pickDefaultsFor(jia, nowClock().day);
  const items = FOR_ME_EVENTS.map((e) => { const a = at(e); return { e, couple: a.couple, zhu: a.zhu }; });
  const parts = await Promise.all(Array.from({ length: Math.ceil(n / 8) }, (_, i) => fetchOften(plus(from, i * 8), Math.min(8, n - i * 8), items)));
  return parts.flatMap((p) => p.days.map((d) => ({ date: d.date, tiers: Object.fromEntries(d.tiers.map((t, i) => [FOR_ME_EVENTS[i], t.none && /吉/.test(t.tier) ? '平' : t.tier])) as Partial<Record<EventId, string>> })));
}
/** birth 这位从 from 起 n 天，每天四件；那半句照家里的情况换（怀孕、没满月、要开店，和每天一句同一份）。 */
export async function forMeDays(birth: string, from: string, n: number, jia?: Jia, /** 给锁屏看的：不说待产那几句 */ noYun = false): Promise<ForMe[]> {
  const today = nowClock().day;
  await withSoon(today, Math.max(0, daysTo(from, today)) + n);
  if (daysTo(from, today) >= 40) await withFar(from); // 早早翻到忌日那天的，和临近看说的一样（盲审七 y13m-3）
  const h = homeNow(from < today ? from : today); // 补记昨天的（规律页），那天定的事也算
  const lead = meBirth(curJia());
  const due = jiaDue(curJia(), today) ?? overdue(curJia(), today)?.birth; // 过了预产期没生的，照临产说（盲审 t12m-10）
  const dr = readDrive(), runs = !!dr.on && !!dr.wd /* 只点开「常跑车的」、一天没选的不算（r03h-2） */, go = runs || !!dr.far;
  const G = (b: string) => ((gz) => (gz ? { gz } : {}))(gzFor(jia ?? curJia(), b)); // 按填的出生时刻算的属相，和选日子同一个
  const examKid = !!forName('kaoshi', curJia(), today) && !!pickDefaults('kaoshi', curJia(), today).kid; // 考试选了替哪个孩子看的
  const him = curJia(), dad = him.single ? him.sex === '男' : birth === him.birth && birth !== him.nvBirth;
  const now = (d: string): Now => ({ ...(go ? { go: true as const } : {}), rest: [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay()) || !!h.off?.(d) /* 圣诞节放假，不叫人去汇报（r17-N7） */, late: !noYun && !!h.preg?.(d) && !!due && daysTo(due, d) <= 28, preg: h.preg?.(d), pack: h.days.some((x) => x.event === 'chuxing' && x.name !== '返程' && d < x.date && daysTo(x.date, d) <= 4), yue: h.yue?.(d), dad, open: !!h.open && d < h.open, shop: !!h.shop && d >= h.shop, again: !!h.again && d < h.again, wed: h.wed, mourn: h.mourn?.(d) /* 含过世一百天以内 */, pay: h.days.some((x) => x.date === d && /付款|还款|房租|房贷|车贷|月供|信用卡|花呗/.test(x.name)), fix: ((x) => x && (x.event === 'kaoshi' && examKid ? { ...x, kid: true as const } : x))(((x) => (x ? (x.event === 'kaoshi' && d === today && nowClock().h >= 18 ? { ...x, over: true as const } : x) : ((y) => y && { ...y, eve: true as const })(h.days.find((y) => y.event === 'kaoshi' && y.date === plus(d, 1)))))(h.days.find((x) => x.date === d && !memoOf(x) && !isJot(x) /* 随手记的，四格照常按日子说（盲审四 v26m-M2） */ /* 出成绩那天不是去考试（N01-23） */) ?? ((x) => x && (isSmall(x) ? x : { ...x, over: true as const }))(doneDates(today).find((x) => x.date === d && !memoOf(x))) /* 剪完头发、穿完耳洞，出门那格不跟着变（r25e-2、05h-5） */)) });
  // 常跑车的，出门那格不劝他去不去，只说几点上路、路上留意什么（N12-4）；钟点和提醒「跑长途避开」同一份
  const cal = runs && birth === meBirth(jia ?? curJia()) ? await digest().catch(() => []) : [];
  /** 他平常走的那个钟点标着凶的：这格不说「几点上路都行」（盲审七 y25m-2）。 */
  const slow = (d: string) => ((at) => !!at && ((g) => !!g && !!notHour(at, g.xiong, g))(atPlate(at, cal.find((x) => x.d === d)?.go, cal.find((x) => x.d === plus(d, 1))?.go)))(goAt(d, dr));
  const car = runs && birth === meBirth(jia ?? curJia()) ? new Map(cal.map((x) => [x.d, leftOf(x.go?.out ?? '', 5) /* 半夜那段不写：小格放不下三段，切掉的正是夜里那段（N12f-1） */])) : undefined;
  const all = await forMeTiers(from, n, jia), rough = new Set(all.filter((x) => /凶/.test(x.tiers.chuxing ?? '')).map((x) => x.date));
  const road = (f: ForMe): ForMe => (!car ? f : rough.has(f.date) ? { ...f, items: f.items.map((x) => (x.kind === 'men' ? { ...x, word: '缓一缓' as const /* 出远门是凶，和首句同一个意思（N18-A） */, say: '定了的照走，慢一点', alt: undefined } : x)) } /* 避开几点头一句写着，不说两遍 */ : { ...f, items: f.items.map((x) => (x.kind === 'men' ? { ...x, word: x.word === '缓一缓' ? '照常' as const : x.word /* 首句已说今天出远门行不行，这格不再另给一个答案 */, say: `${car.get(f.date) ? `避开 ${car.get(f.date)}上路` : slow(f.date) ? '照点走，头一段慢一点' : '几点上路都行'}${x.word === '缓一缓' ? '，开慢一点，困了就歇' : ''}`, alt: undefined } : x)) });
  // 存了 TA 的：TA 想静一静那天，「和人」那格不叫人约饭，说的多半就是 TA（N17-B）
  const ta = birth === meBirth(jia ?? curJia()) ? closeTa() : null;
  const quiet = ta && ta.birth !== birth && !elderly(ta.name) /* 自己爸妈不说「改天再约」（r08h-3） */ ? new Set((await forMeDays(ta.birth, from, n, {})).filter((f) => f.items.find((x) => x.kind === 'ren')!.word === '缓一缓').map((f) => f.date)) : undefined;
  const shy = (f: ForMe): ForMe => (!quiet?.has(f.date) ? f : { ...f, items: f.items.map((x) => (x.kind === 'ren' && x.word === '顺' ? { ...x, not: true as const, alt: undefined, say: [`见别的朋友正好，${ta!.name}改天再约`, `别的朋友都好约，让${ta!.name}歇歇`, `约个老同学正好，${ta!.name}过两天再约`, `亲戚、老朋友都好见，今天先不约${ta!.name}`, `见见别的朋友，${ta!.name}那边不急`][dayNo(f.date) % 5] /* 一个月四回同一句（N06f-4）；不说「见谁都顺」，下一行正叫他少约这位（N17g-6） */ } : x)) });
  return all.map((x) => forMe(birth, x.date, x.tiers, { ...now(x.date), ...G(birth), ...(lead && birth !== lead ? { not: saidOf(forMe(lead, x.date, x.tiers, { ...now(x.date), ...G(lead) })) } : {}) })).filter((x): x is ForMe => !!x).map(road).map(shy).map((f) => (!h.away?.(f.date) ? f : { ...f, items: f.items.map((x) => (x.kind === 'men' && x.word === '缓一缓' ? { ...x, word: '照常' as const, say: (h.homing?.(f.date) ? ['家附近走走就好', '要出门，叫上家里人', '出门跟家里说一声', '去巷口买点吃的', '不走远，晚上回家吃'] : ['人在外面，路上慢一点', '先查好怎么走再出门', '早点回住处', '包看好，手机充满电', '人多的地方慢点走'])[dayNo(f.date) % 5] /* 回家住的不当他是游客（r08h-2）；半个月不说同一句 */, alt: undefined } : x)) })) /* 已经在外面的不劝他别出门（r25f-5） */.map((f) => festive(f, now(f.date), mournYear(f.date), !!lead && birth !== lead));
}
/** 拿手机的那位某天的图上内容；没填生日给空。怀孕、要开店这些不带进图里，发出去别人看得见；每格的词和页面上一样（r04e-1：满 100 天当天，首页「和人照常」，图上「先听着，别急着表态」），词不同的那格换一句平常话。 */
export async function forMeCardOn(date: string) {
  const jia = curJia(), birth = meBirth(jia), t = birth ? (await forMeTiers(date, 1, jia))[0] : undefined;
  const gz = gzFor(jia, birth), raw = t && ((f) => f && festive(f, {}, mournYear(date)))(forMe(birth!, date, t.tiers, gz ? { gz } : {})), page = raw && (await forMeDays(birth!, date, 1, jia))[0], usual = raw && forMe(birth!, date, t.tiers, { fix: { name: '别的' }, ...(gz ? { gz } : {}) });
  const f = raw && (page ? { ...raw, items: raw.items.map((x, i) => (page.items[i].word === x.word ? x : page.items[i].word === '缓一缓' ? page.items[i] : { ...usual!.items[i], word: page.items[i].word })) } : raw);
  return f && forMeCard(f);
}
/** 拿手机的那位某天的一句话（「今天平常见面、办事顺：约老朋友，今天正好。」）；没填生日给空串。 */
export async function forMeLineOn(date: string, day = '今天'): Promise<string> {
  const jia = curJia(), birth = meBirth(jia);
  const f = birth ? (await forMeDays(birth, date, 1, jia))[0] : undefined;
  return f ? forMeLine(f, day) : '';
}
