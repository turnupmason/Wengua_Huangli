/**
 * 推算「哪年哪月动工」：房子坐向（可加当家人生日）三年里逐年、逐月书上对动工起房怎么说。推算在服务器（server/donggong.ts，与选日子竖造同一套判定），
 * 会员走会员接口，免费试 1 次走试用接口。具体哪一天仍到「选日子 → 修造起房」挑。
 * 页面（创始人 2026-12-16「下面的解释排版非常差，东西非常多不知道看什么」）：先一句「最近哪几个月能动工」，再三年×十二月的标签月历（好／平／稍差／不宜），
 * 每个月的原因、三奇紫白与《永吉通书》星表都收进「展开」。
 */
import { useContext, useState, type ReactNode } from 'react';
import { tidy, Zw } from '../../tidy';
import { stays } from '../../../services/stays';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { JIAZI } from '../../../domain/ganzhi';
import { lichunYear } from '../../../domain/lichun';
import { follow } from '../../../domain/lang';
import { leadBirth, useJia, usePlace } from '../../../services/jia';
import { AlmanacLocked, fetchDonggong } from '../../../services/api';
import type { DgMonth, DgPart, DgYear, DonggongAnswer } from '../../../../server/donggong';
import { Answer, More, Todo, type Tone } from '../answer';
import { Bad, NearNote, bornGz, bornOf, ShanPick, lastShan, lastBirth, noteBirth, Hint, JIAN_HINT, jianSay, Form, Fetching, Live, Spend, TrialCtx, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, SaveBirth, ShareBar, zxJia } from '../toolKit';
import { PickLink } from '../../PickLink';
import { BirthInput } from '../../BirthInput';
import { shuExtra } from '../toolBase';
import './Donggong.css';
import './Fang.css';

/** 四维山的两个兼向（同 src/domain/pro.ts SHAN_JIAN）。 */
const SHAN_JIAN: Record<string, string[]> = { 艮: ['兼丑未', '兼寅申'], 巽: ['兼辰戌', '兼巳亥'], 坤: ['兼未丑', '兼申寅'], 乾: ['兼戌辰', '兼亥巳'] };
const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
/** 第八轮二 share#3（T11.1，F39 a）：简体写冬月、腊月（同今日页）；繁体由字表换回十一月、十二月（follow 走 fanti.ts EXACT）。 */
const monSay = (i: number) => (i === 10 ? follow('冬月') : i === 11 ? follow('腊月') : MON[i]);
const GONG_FANG: Record<string, string> = { 坎: '正北', 坤: '西南', 震: '正东', 巽: '东南', 乾: '西北', 兑: '正西', 艮: '东北', 离: '正南' };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const ymd = (d: string) => `${Number(d.slice(0, 4))}年${md(d)}`;
/** 日期尽量不在中间断行：只在标点和 <wbr /> 处换行，实在放不下（特大字号）才断开。 */
const Keep = ({ children }: { children: ReactNode }) => <span style={{ wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{children}</span>;
const Ymd = ({ d }: { d: string }) => <Keep>{Number(d.slice(0, 4))}年<Zw />{md(d)}</Keep>;
type F = { shan: string; place: string; jian: string; birth: string; year: string };

/** 月份四档：服务器给「书上看好／平／不宜」；「平」里有整月稍有不利（年克、月克、五黄等）的另标「稍差」。 */
/** 第八轮 D-0035 F33：再看逐日等级（okDays，和「选日子 › 修造起房」同一判定）：从 cut 起一天「平」以上的都没有，就是「不宜」。 */
type Lv = '好' | '平' | '稍差' | '不宜';
export const okFrom = (m: DgMonth, cut = '') => m.okDays?.find((d) => d >= cut);
export const lvOf = (m: DgMonth, y: DgYear, cut = ''): Lv => (m.okDays && !okFrom(m, cut) ? '不宜' : m.verdict === '不宜' ? '稍差' : m.verdict === '书上看好' ? '好' : m.minor.length + y.minor.length ? '稍差' : '平');
const LV_TONE: Record<Lv, Tone> = { 好: 'ji', 平: 'ping', 稍差: 'ping', 不宜: 'xiong' };
const LvTag = ({ lv, pre = '' }: { lv: Lv; pre?: string }) => <span className={`dj-t2 is-${LV_TONE[lv]}${lv === '稍差' ? ' dg-shao' : ''}`}>{pre}{lv}</span>;
/* 2026-12-17 创始人问「化解的地方在哪儿」：《协纪》卷三十三说年克修造不能制（R-YXJ-1P0-004），不再笼统说「能化解」，只说不算大忌 */
const LV_SAY: Record<Lv, string> = { 好: '有吉星照到，又没有忌', 平: '没有整月的忌，可以用', 稍差: '有小的不利，不算大忌', 不宜: '这个月不动工' };

/** 忌的条目去掉前后缀只留名字，再配一句白话。 */
const nameOf = (x: string) => x.replace(/^《剋择讲义》：/, '').replace(/^房子坐向（.山）(今年|本月)逢/, '').replace(/^本月月建.冲房子坐向.*$/, '月建冲坐向').replace(/（.*$/, '');
const PLAIN: Record<string, string> = {
  岁破: '岁破（正对着当年的太岁）',
  坐三煞: '三煞（一年里最凶的方向）',
  兼向三煞: '三煞（门偏的那一边落在一年里最凶的方向）',
  月三煞: '月三煞（这个月最凶的方向）',
  月建冲坐向: '这个月和房子的朝向正相冲',
  年克山家: '年克山家（这一年的五行克这个朝向）',
  月克山家: '这个月的五行克这个朝向',
  阴府太岁: '阴府太岁（这一年对这个朝向不利的一种讲究）',
  年家五黄到坐山: '五黄（老书说的凶星）到了房子背靠的一方',
  年家暗建到坐山: '暗建（老书说的小凶星）到了房子背靠的一方',
};
/** 括号里的白话解释同一页只说第一次（2026-12-18：「三煞（一年里最凶的方向）」原来每个月都说一遍）；seen 每次渲染新建。 */
const plain = (xs: string[], seen?: Set<string>) => [...new Set(xs.map((x) => {
  const t = PLAIN[nameOf(x)] ?? nameOf(x);
  if (!seen) return t;
  const k = t.replace(/（.*$/, '');
  if (seen.has(k)) return k;
  seen.add(k); return t;
}))].join('、');

/**
 * 2026-12-17 全站扫：每个月都把同一句书上的解释（「《铅弹子》说生旺方最吉、煞退方凶」「本命真禄马贵人到山向……」
 * 「月家三煞这里照《协纪》不选……」）再说一遍。同一页里说过的解释只留第一次；整条一样的按语只留第一次。
 */
const GLOSS = /（[^（）]*《[^（）]*）|：本命真禄马贵人到山向，《协纪辨方书》说造葬大吉/g;
function onceGloss(list: string[], seen: Set<string>, whole = false): string[] {
  return list.flatMap((x) => {
    if (whole && seen.has(x)) return [];
    if (whole) seen.add(x);
    return [x.replace(GLOSS, (g) => (seen.has(g) ? '' : (seen.add(g), g)))];
  });
}
/** 第八轮 T12：条目里服务器原话的「只提醒」不上页面（这几栏本来就分「不宜／稍差／另有一说」）。 */
export const noTip = (x: string) => x.replace(/(不动工)?只提醒：/g, '').replace(/（只提醒）|[，：]只提醒(?=[）。]|$)/g, '');
function Items({ title, list }: { title: string; list: string[] }) {
  if (!list.length) return null;
  return (
    <>
      <p>{tidy(title)}</p>
      <ul className="dj-list">{list.map((x) => { const t = noTip(x); const tail = t.match(/（[^（）]{1,6}）$/)?.[0]; /* 推算 B8：句尾「（真贵人）」不单独落行 */ return <li key={x}>{tail ? <>{tidy(t.slice(0, -tail.length))}<span className="alm-nw">{tail}</span></> : tidy(t)}</li>; })}</ul>
    </>
  );
}
function PartDetail({ p, seen }: { p: DgPart; seen: Set<string> }) {
  return (
    <div className="dg-part">
      <Items title="不宜：" list={onceGloss(p.bad, seen)} />
      <Items title="稍差：" list={onceGloss(p.minor, seen)} />
      <Items title="书上说好的：" list={onceGloss(p.good, seen)} />
      <Items title="也提到的凶星：" list={onceGloss(p.caution, seen)} />
      <Items title="另有一说：" list={onceGloss(p.notes, seen, true)} />
    </div>
  );
}
/** 兼向「兼戌辰」→ 门往哪边偏（同下拉框的说法）。 */
const jianDir = (j: string) => menXiang(SHAN_RING[(SHAN_RING.indexOf(j[2]) + 12) % 24]).dir;
/** 推算 C5：上面一段已说「逐月列了适合起房的干支日子」，每月只列日子，不再每行说「书上列了……这几天」。 */
/** 书上在一串日子后面标「吉」「次」，两串中间写「外」（另外）：照录，只加标点分开（原来「乙丑吉、外、己未」读不出哪几天吉）；「三煞」「坐三煞凶」没带「犯」字的也是整月不列日子（原来显示成「五月：三煞。」）。 */
/** 两个字都是干支字、合起来却不在六十甲子里：原表印「丑亥」（艮兼丑未二月）、「巳酉」（未山十月）、「己壬」「己申」（乾兼亥巳三月），都核过图。不当日子列，照实说（D-0047 第三轮 3）。 */
/** 有把握是哪两个字混排的才写「疑为」（本书己、巳混排）；仍不列。要不要按校正后的字列成日子，留给创始人定（D-0047 第 49 条）。 */
const YI: Record<string, string> = { 巳酉: '己酉' };
const notGz = (c: string) => /^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]{2}$/.test(c) && !JIAZI.includes(c);
export const yongjiSay = (v: string) => {
  if (/^无/.test(v)) return '没有好日子';
  if (v === '（无）') return '原表这一格只印了凶的记号，没印字，不列日子；同山安葬表同月作「犯坐三煞凶」'; // 全表只有戌山二月这一格（核过图）；不替书补字，只加一句对照（D-0047 第 49 条）
  if (/犯|冲|煞/.test(v)) return `写「${v}」，不列日子`;
  const out: string[] = [], odd: string[] = [];
  for (const t of v.split(/\s+/)) {
    const [, c = t, tag = ''] = /^(.+?)(俱?上?吉|俱?次[吉之]?)$/.exec(t) ?? [];
    if (!notGz(c)) out.push(tag ? `${c}，${tag}` : t);
    else { odd.push(c); if (tag && out.length) out[out.length - 1] += `，${tag}`; } // 「辛酉 乙酉 丁酉 巳酉次吉」：「次吉」是前面那一串的，留给前一个
  }
  const days = out.join('、').replace(/([吉次之])、/g, '$1；').replace(/(^|[、；])外、/g, (_, p: string) => `${p && '；'}另外`);
  return odd.length ? `${days}${days ? '；原表这一格还印了' : '原表这一格印作'}${odd.map((x) => `「${x}」`).join('')}，不成干支${odd.length === 1 && YI[odd[0]] ? `，疑为「${YI[odd[0]]}」` : ''}，不列` : days;
};

export default function DonggongTool() {
  const now = nowParts();
  const [jia] = useJia();
  const [sel] = usePlace(jia, 'xiuzao'); // 第八轮 P2（k7-B2）：和选日子修造起房一样，勾了「要搬进的新家」的默认新房
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank: F = { shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', jian: '', birth: leadBirth(jia) ?? lastBirth('me')?.birth ?? '', year: String(lichunYear(now.date)) /* 立春前还算上一年：从这一年看起，眼下这个月才在表里 */ };
  const [form, setForm] = useDraft<F>('donggong', useSaved<F>() ?? blank, JSON.stringify([jia.name, start, leadBirth(jia)]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const trial = useContext(TrialCtx);
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<DonggongAnswer | 'net' | 'locked' | null>(null);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const gz = form.birth ? bornGz(jia, form.birth) : undefined;
  const jians = SHAN_JIAN[form.shan];
  const run = async () => {
    const y = Number(form.year);
    const why: [string, string] | null = !form.shan ? ['shan', '先选房子大门朝向。']
      : form.birth && (form.birth < '1901-01-01' || form.birth > now.date || !bornGz(jia, form.birth)) ? ['birth', '当家人的生日请填1901年到今天之间的日子，或者空着。']
      : !Number.isInteger(y) || y < 1902 || y > 2096 ? ['year', '从哪一年看起：请填 1902 到 2096 之间的年份。']
      : null;
    if (why) {
      setRes(null);
      return fail(...why);
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(form);
    noteBirth({ birth: form.birth });
    try {
      const g = form.birth ? bornGz(jia, form.birth) : undefined;
      setRes(await fetchDonggong({ shan: form.shan, ...(form.jian ? { jian: form.jian } : {}), ...(g ? { gz: g } : {}), year: y }, !!trial));
    } catch (e) {
      setRes(e instanceof AlmanacLocked ? 'locked' : 'net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(run);
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const a = res && typeof res === 'object' ? res : null;
  const today = nowParts().date;
  const monthName = (m: DgMonth) => `${monSay(m.monthNo - 1)}${m.part ? `（${m.part}）` : ''}`;
  /** 推算 B8：月名、冬至前后和起止日子合在一个括号里（不写成「冬月（冬至前）（12月7日–12月21日）」）。 */
  const monthSpan = (m0: DgMonth, m1: DgMonth) => m0 === m1
    ? `${monSay(m0.monthNo - 1)}（${m0.part ? `${m0.part}，` : ''}${md(m0.from)}–${md(m0.to)}）`
    : `${monSay(m0.monthNo - 1)}${m0.part ?? ''}到${monSay(m1.monthNo - 1)}${m1.part ?? ''}（${md(m0.from)}–${md(m1.to)}）`;
  return (
    <div className="dj-tool">
      <Form
        lead={/* 第十一轮 r20-5：先分清做的是哪一样，只装修的人不必填这张表 */ <ul className="dj-list">
        <li>{tidy(['只装修屋里（刷墙、换地板、换门窗、装修店面）：不用看这一页，', <PickLink id="donggong" from="哪年哪月动工" told={ran ? zxJia(jia, ran.shan, ran.birth) : jia} key="z" className="dj-inline" href={`#/pick?e=zhuangxiu&m=${now.date.slice(0, 7)}`}>去挑室内装修的日子</PickLink>, '。'])}</li>
        <li>{tidy(['打地基、挖土、砌墙、修院子：', <PickLink id="donggong" from="哪年哪月动工" told={ran ? zxJia(jia, ran.shan, ran.birth) : jia} key="t" className="dj-inline" href={`#/pick?e=dongtu&m=${now.date.slice(0, 7)}`}>去挑破土动工的日子</PickLink>, '。'])}</li>
        <li>{tidy('盖整栋房子、翻建：在下面填，看哪年哪月合适。')}</li>
        </ul>}
        title="房子朝向和当家人" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="看年月"
        onRun={run}
        busy={busy}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={a && ran && [`大门朝${menXiang(ran.shan).dir}`, ran.jian && `门往${jianDir(ran.jian)}偏一点`, ran.birth && `当家人${ran.birth.slice(0, 4)}年出生`, `从${ran.year}年看起`].filter(Boolean).join('，')}
        note={`${stays('home', '生日')}；推算时只把出生年的干支、朝向和年份发给服务器。`}
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, jian: '' })}>{p.name}</button>)}
          </p>
        )}
        <ShanPick at={at('shan')} value={form.shan} onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '', jian: '' })} />
        {/* 设计复审 g5：只有大门正朝东北、东南、西南、西北时才问兼向，别的朝向不摆灰框 */}
        {jians && <label><span>{tidy('门有没有偏一点（兼向，选填）')}</span><Hint>{JIAN_HINT}</Hint>
          <select value={form.jian} onChange={(e) => set({ jian: e.target.value })}>
            <option value="">不兼，或不知道</option>
            {jians.map((j) => <option key={j} value={j}>{jianSay(menXiang(form.shan).dir, jianDir(j))}（坐{form.shan}兼{j[1]}）</option>)}
          </select>
        </label>}
        <Bad at={at('birth')}><BirthInput label="当家人的生日（选填）" value={form.birth} onChange={(v) => set({ birth: v })} extra={shuExtra(form.birth, gz)} /></Bad>
        <NearNote jia={jia} birth={form.birth} />
        <Bad at={at('year')}><label>从哪一年看起<input inputMode="numeric" maxLength={4} value={form.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, '') })} /></label></Bad>
      </Form>
      <Live say={a ? '三年逐月已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        <Fetching what="这三年的资料" busy={busy} net={res === 'net'} retry={run} />
        {res === 'net' ? null : res === 'locked' ? <p className="alm-state is-error" role="alert">{tidy("这个工具要会员才能用。")}</p> : a && ran && (() => {
          // 三年都已过去（查旧年份）时不按今天截，整段照列
          const live = a.years.some((y) => y.months.some((m) => m.to >= today));
          const cut = live ? today : '';
          const flat = a.years.flatMap((y) => y.months.map((m) => ({ y, m, lv: lvOf(m, y, cut) })));
          const up = flat.filter((x) => x.m.to >= cut);
          const count = (lv: Lv) => new Set(up.filter((x) => x.lv === lv).map((x) => x.m.monthGz + x.y.yearGz)).size;
          // 最近一段连着能用的月份：先找「好」「平」，没有再找「稍差」
          const runOf = (ok: Lv[]) => {
            const i = up.findIndex((x) => ok.includes(x.lv));
            if (i < 0) return [];
            let j = i;
            while (j + 1 < up.length && ok.includes(up[j + 1].lv)) j++;
            return up.slice(i, j + 1);
          };
          const win = runOf(['好', '平']).length ? runOf(['好', '平']) : runOf(['稍差']);
          const best = up.find((x) => x.lv === '好');
          const early = up.find((x) => x.lv === '稍差');
          // 最早能动工的那一天（逐日「平」以上）
          const w0 = win[0] && okFrom(win[0].m, cut);
          const better = w0 && ((d) => (d && d !== w0 ? d : ''))(win[0].m.goodDays?.find((d) => d >= cut)); // 头一个能用的只是「平」，同一个月里有次吉、上吉的说一句（盲审二 s28m-14）
          const w1 = win[win.length - 1]?.m.to;
          const nOk = win.reduce((n, x) => n + (x.m.okDays ?? []).filter((d) => d >= cut).length, 0);
          const shao = win[0]?.lv === '稍差';
          const seen = new Set<string>();
          // 没选兼向：服务器只提醒（「坐向没定兼向……请师傅定兼向」），不判整年不宜（和选日子、日课单同一口径）
          const jianTip = !ran.jian && a.years.some((y) => [...y.notes, ...y.months.flatMap((m) => m.notes)].some((x) => /没定兼向|定兼向/.test(x)));
          // 设计复审 g5-45：大字原只写头一天、下面第一行又从这天写起——大字写整段，下面一行只留说明
          // 第十轮 v12-N2 p18-9：有更早的「稍差」月份时，大字先说最早哪天起能动，再说最好等到哪天；p29-4：写清是「起房」
          const e0 = !shao && early && w0 ? okFrom(early.m, cut) : undefined;
          const top = e0 && w0 && e0 < w0 && better ? better : w0!; // 大字说「最好等到」的，给那个月里头一个次吉、上吉，不给只是「平」的头一天（盲审五 w28m-8）
          // 第十轮回归 N1：「起」读着像从那天以后都行；这一段只有一天就说一天，几天的写到哪天为止
          const eRun = e0 ? up.slice(up.indexOf(early!)).reduce<{ days: string[]; on: boolean }>((r, x) => (r.on && x.lv === '稍差' ? { days: [...r.days, ...(x.m.okDays ?? []).filter((d) => d >= cut)], on: true } : { ...r, on: false }), { days: [], on: true }).days : [];
          const eEnd = eRun[eRun.length - 1];
          // 大字只留最好的一个日子；早一点、差一点的在下面「等不及的」那行，整句留给发出去的
          const head = !w0 ? `${live ? '接下来' : '这'}三年都不宜动工起房` : e0 && e0 < w0 ? `最好等到${ymd(top)}动工起房` : `${live ? '最近' : '最早'}能动工${shao ? '（稍差）' : ''}：${ymd(w0)}`; // 是起房还是小修，下面第一句就说
          const full = !w0 ? `${live ? '接下来' : '这'}三年都不宜动工起房` : e0 && e0 < w0 ? `${eRun.length > 1 ? `${ymd(e0)}至${eEnd.slice(0, 4) === e0.slice(0, 4) ? md(eEnd) : ymd(eEnd)}有 ${eRun.length} 天能动工起房（稍差）` : `最近只有${ymd(e0)}能动工起房（稍差）` /* 括号不紧跟在日期后面：结果页里日期是不拆的一块，括号前补的半格在窄屏会掉到下一行行首，括号就顶不到左边线 */}；最好等${ymd(top)}` : `${live ? '最近' : '最早'}能动工起房${shao ? '（稍差）' : ''}：${ymd(w0)}${win.length > 1 || nOk > 1 ? `至${w1.slice(0, 4) === w0.slice(0, 4) ? md(w1) : ymd(w1)}${nOk <= 12 ? `，其中 ${nOk} 天合适` : ''}` : ''}`; // 2026-12-21 新用户试用：两个月里只有 4 天能用，大字却像天天都行
          const where = `${ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子'}（${dir(a.shan)}）`;
          // 推算 A1、第九轮 T3（x12-B1、x14-B2）：年份行按下面逐月的标记说——没过去的月份全是「不宜」就不说「能动」
          // 每年一句：页面年份行和分享、复制的文字用同一句
          const yearSay = (y: DgYear) => {
            const lvs = flat.filter((x) => x.y === y && x.m.to >= cut).map((x) => x.lv);
            // 报实数：原来只剩一个月、还是「稍差」的，也写「能动的只有几个月」（盲审三 t24m-10）
            const oks = [...new Map(flat.filter((x) => x.y === y && x.m.to >= cut && x.lv !== '不宜').map((x) => [x.m.monthGz, x])).values()], few = oks.length === 1 ? `只有${monthName(oks[0].m)}（${md(oks[0].m.from)}起）能动` : `能动的只有 ${oks.length} 个月`;
            return y.bad.length || (lvs.length === y.months.length && lvs.every((l) => l === '不宜')) ? '整年不宜动工' : lvs.length > 0 && lvs.every((l) => l === '不宜') ? '剩下的月份都不宜动工' : lvs.length && lvs.filter((l) => l === '不宜').length * 3 >= lvs.length * 2 ? `多半月份不宜，${few}${oks.every((x) => x.lv === '稍差') ? `，也${oks.length > 1 ? '都' : ''}稍差` : ''}` : y.minor.length ? '能动，但整年稍差' : '没有整年的大忌';
          };
          // 没有大忌的年份并成一行，不把同一句话说两三遍
          const flatYears = a.years.filter((y) => yearSay(y) === '没有整年的大忌');
          const yearsOf = (y: (typeof a.years)[number]) => (flatYears.includes(y) ? flatYears : [y]).map((x) => `${x.from.slice(0, 4)}年`).join('、');
          const yearRow = (y: DgYear): [string, ReactNode] => {
            const lvs = flat.filter((x) => x.y === y && x.m.to >= cut).map((x) => x.lv);
            const allNo = lvs.length > 0 && lvs.every((l) => l === '不宜');
            const why = y.bad.length ? `这一年这个朝向逢${plain(y.bad, seen)}${ran.jian && y.bad.every((x) => nameOf(x) === '兼向三煞') ? `；这是按你选的「门往${jianDir(ran.jian)}偏一点」算的，门不偏就不算这一条（「选日子」按「我家」填的正向看）` : ''}` : y.minor.length ? `${plain(y.minor, seen)}；不算大忌` : '';
            return [
              yearsOf(y),
              <>{yearSay(y)}<small>{tidy(y.bad.length ? why
                : allNo ? `${why ? `${why.replace(/；不算大忌$/, '') /* 结论是「都不宜动工」，不接一句「不算大忌」 */}；` : ''}逐月看没有「平」以上的日子`
                  : y.minor.length ? `${why}${lvs.filter((l) => l === '不宜').length * 2 > lvs.length ? '；不宜的月份另有整月的忌，看下面每个月' : ''}` /* 多半月份不宜，理由不能只剩「不算大忌」（盲审七 y37f-5） */ : '看下面每个月的标记')}</small></>,
            ];
          };
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={!w0 ? 'xiong' : shao ? 'ping' : 'ji'}
                head={head}
                // 第九轮 T3（x12-B1）：一个能用的月都没有时，不说「『平』月也能用」
                say={`${!better ? '' : top === better ? `${md(w0)}起就有能用的日子，${md(better)}更好。` : `同一个月里${md(better)}更好。`}说的是起房：盖起整栋、翻建。破土、竖柱、上梁各有各的日子，到「选日子」分开看。${where}${live ? '接下来的月份里' : '这三年里'}${count('好') ? '有书上看好的月份，下面标「好」' : count('平') ? '没有「好」月，「平」月也能用' : count('稍差') ? '没有「好」「平」月，「稍差」不算大忌' : '每个月都不宜动工，原因见下面各年'}。` /* 2026-12-17：不报各等几个月 */}
                rows={[
                  ...(w0 ? [[e0 && e0 < w0 ? `${ymd(w0)}起` : '这段时间', <>{win.length > 1 ? `${new Set(win.map((x) => x.m.monthGz)).size} 个月里${nOk <= 6 ? `只有 ${nOk} 天能用` : '都有能用的日子'}` : shao ? `${monthName(win[0].m)}稍差，不算大忌` : `${monthName(win[0].m)}能用`}{/* 审图 2026-12-21：「这个月」说的是最早能用的那个月，不一定是本月（本月格子标「不宜」，读着前后矛盾）；写出月名 */}<small>{tidy(`${win.length > 1 || nOk > 1 ? `到${w1.slice(0, 4) === w0.slice(0, 4) ? md(w1) : ymd(w1)}为止，` : ''}${win.length > 1 ? `${nOk <= 6 ? `逐日看「平」以上的：${win.flatMap((x) => (x.m.okDays ?? []).filter((d) => d >= cut)).map(md).join('、')}` : `逐日看有 ${nOk} 天「平」以上`}${shao ? '，但都稍差' : ''}` : `逐日看有 ${nOk} 天「平」以上，下个月${up[up.indexOf(win[0]) + 1]?.lv ?? ''}`}`)}</small></>] as [string, ReactNode]] : []),
                  ...(e0 && w0 && e0 < w0 ? [['等不及的', <><Ymd d={e0} />{eRun.length > 1 ? `到${eEnd.slice(0, 4) === e0.slice(0, 4) ? md(eEnd) : ymd(eEnd)}` : ''}（稍差）<small>{tidy(`${eRun.length > 1 ? `这一段有 ${eRun.length} 天` : '只有这一天'}；有小的不利，不算大忌`)}</small></>] as [string, ReactNode]] : []),
                  ...(best && best !== win[0] ? [['书上最看好', <><Ymd d={okFrom(best.m, cut) ?? best.m.from} />到{md(best.m.to)}<small>{tidy(`${monthName(best.m)}里，有吉星照到房子的朝向，又没有忌${((ok) => (ok && ok !== best.m.from ? `；这个月从${md(best.m.from)}算起，头一个能动工的是${md(ok)}` : ''))(okFrom(best.m, cut))}`) /* 格子里写的是这个月头一天，这里写的是头一个能动工的日子 */}</small></>] as [string, ReactNode]] : []),
                  ...a.years.filter((y) => !flatYears.includes(y) || y === flatYears[0]).map(yearRow),
                ]}
              />
              {ran && <SaveBirth me={{ birth: ran.birth, ...bornOf(jia, ran.birth) }} />}
              <Todo
                items={[
                  // 第十轮 p22-11：没有「好」「平」月时不再叫人挑「好」「平」
                  ...(jianTip ? ['没选门偏哪边（兼向），这里只按正向看。门要是往三煞那边偏，那一年就不宜动工；拿罗盘量一下，在上面点「改」选好再看。'] : []),
                  !w0 ? '这三年都先不开工；能等的，过后再来看。等不了的，到「日课单」排好日子，给师傅核对。' : count('好') + count('平') ? `盖整栋、翻建，放在下面标${(['好', '平'] as const).filter((l) => count(l)).map((l) => `「${l}」`).join('')}的月份；标「不宜」的月份不开工。` : '盖整栋、翻建放在下面标「稍差」的月份，不算大忌；标「不宜」的月份不开工。',
                  tidy(["月份定了，再看具体哪一天：", <PickLink id="donggong" from="哪年哪月动工" told={zxJia(jia, ran.shan, ran.birth)} className="dj-inline" href={`#/pick?e=xiuzao&m=${(w0 && w0 > today ? w0 : today).slice(0, 7)}${w0 ? `&d=${top}` : ''}`}>去挑修造起房的日子</PickLink>, "。"]), /* 设计复审 g5-19：链接说去做什么 */
                  ...(count('好') + count('平') && up.some((x) => x.lv === '稍差') ? [`标「稍差」的月份不算大忌，实在要用也可以；能等的，用${(['好', '平'] as const).filter((l) => count(l)).map((l) => `「${l}」`).join('')}的月份更稳。`] : []),
                ]}
              />
              {ran && <ShareBar key={`s${JSON.stringify(ran)}`} tool="哪年哪月动工" path="donggong" big={!w0 ? head : e0 && e0 < w0 ? `最好等到：${ymd(top)}` : `最近能动工${shao ? '（稍差）' : ''}：${ymd(w0)}` /* 图上大字只有两行，整句放不下会截成「…」，整句放在第一条；写成「……：日期」，图上在冒号后折行（原来「2027年4月20日能动／工（稍差）」拆在词中间） */} lines={[...(w0 && e0 && e0 < w0 ? [full] : [] /* 大字已经说全的，不再写一遍 */), `说的是起房（盖整栋、翻建），${dir(a.shan)}` /* 图上一行 21 个字：原来带「立柱上梁」折成两行，断在「大｜门朝南」；朝向最长的「大门朝东南偏东」也正好一行 */, ...a.years.filter((y) => !flatYears.includes(y) || y === flatYears[0]).map((y) => `${yearsOf(y)}：${yearSay(y)}`)]} />}
              <section className="dg-cal" aria-label="三年每个月能不能动工">
                <h3 className="dj-h">三年每个月</h3>
                <p className="dj-scope">{tidy('月份按节气分，格里的日子是这个月从公历哪天起。')}</p>
                {a.years.map((y) => {
                  const byNo = MON.map((_, i) => flat.filter((x) => x.y === y && x.m.monthNo === i + 1));
                  return (
                    <div key={y.yearGz}>
                      <h4>{tidy(`${y.from.slice(0, 4)}年（${md(y.from)}立春起）`)}</h4>
                      <ol>
                        {byNo.map((xs, i) => {
                          const past = xs.every((x) => x.m.to < cut);
                          const cur = xs.some((x) => x.m.from <= today && today <= x.m.to);
                          const lvs = [...new Set(xs.map((x) => x.lv))];
                          return (
                            <li key={i} className={past ? 'is-past' : cur ? 'is-now' : ''} aria-label={`${monSay(i)}，${md(xs[0].m.from)}起：${past ? '已过' : xs.map((x) => `${x.m.part ?? ''}${x.lv}`).join('，')}`}>
                              <b>{tidy(monSay(i))}</b>
                              <small>{tidy(md(xs[0].m.from))}</small>
                              {past ? <span className="dj-t2 is-ping">已过</span> : lvs.length > 1 ? xs.map((x) => <LvTag key={x.m.from} lv={x.lv} pre={x.m.part === '冬至前' ? '前' : '后'} />) : <LvTag lv={lvs[0]} />}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  );
                })}
                <p className="dj-scope">{tidy('「好」「平」「稍差」的月份里，至少有一天逐日看是「平」以上；「不宜」的月份一天都没有。')}</p>
                <ul className="fz-key k2">
                  {(['好', '平', '稍差', '不宜'] as Lv[]).map((lv) => <li key={lv}><LvTag lv={lv} /><span>{tidy(LV_SAY[lv])}</span></li>)}
                  {live && <li><span className="dg-key-now" aria-hidden="true" /><span>{tidy('粗框：本月') /* 设计复审 g5-46：当前月的粗框原来图例里没说 */}</span></li>}
                </ul>
              </section>
              <More title="每个月为什么这样标">
                <p>{tidy(`看的是：${where}，坐${a.shan}山（背靠${GONG_FANG[a.gong]}）、向${a.xiang}${SHAN_JIAN[a.shan] ? (ran.jian ? `，${ran.jian}` : '，没选兼向') : ''}；${a.gz ? `当家人${a.gz}年生${shuExtra(ran.birth, a.gz)}` : '没填当家人生日，不看本命'}。`)}</p>
                <p>{tidy('年、月都按节气算：一年从立春起，二月从惊蛰起……所以每个月从公历 4 号到 8 号前后开始，不是农历初一。')}</p>
                {a.years.map((y) => {
                  const ms = y.months.filter((m) => m.to >= cut);
                  if (!ms.length) return null;
                  return (
                    <div key={y.yearGz}>
                      <h4>{tidy(`${y.from.slice(0, 4)}年（${y.yearGz}年）`)}</h4>
                      <p>{tidy(y.bad.length ? `整年：不宜动工，逢${plain(y.bad, seen)}。` : y.minor.length ? `整年：${yearSay(y) === '整年不宜动工' ? '不宜动工' : '稍差'}，${plain(y.minor, seen)}。` : '整年：没有大忌。')}</p>
                      <ul className="dj-list">
                        {/* 2026-12-17 创始人：同一个原因连着几个月不再一月一行重复（「逢三煞……」列十二遍），连着的合成一行 */}
                        {ms.reduce<{ a: DgMonth; b: DgMonth; t: string }[]>((acc, m) => {
                          const lv = lvOf(m, y, cut);
                          const own = m.bad.filter((x) => !y.bad.includes(x));
                          // 第八轮 F33：整月没有忌、只是逐日看没有「平」以上的日子
                          // 推算 C5：几个月合一行时不说「这个月」；「日子本身多是凶日」只在第一次说
                          // 整年逢岁破、三煞的，每个月不宜就是因为整年那几样，不说成「日子本身多是凶日」；整年稍差的，日子是被整年那几样降了一等
                          const why = lv === '不宜' && y.bad.length ? (own.length ? `逢${plain(own, seen)}，加上整年那几样` : '只有整年那几样')
                            : lv === '不宜' && !m.bad.length ? `逐日看${m.to >= cut && m.from < cut ? '剩下的日子' : ''}没有「平」以上的日子${y.minor.length ? '（整年那几样让每天都降一等）' : '§'}，不动工`
                            : lv === '不宜' ? `逢${plain(m.bad, seen)}，不动工`
                            : lv === '稍差' ? (y.minor.length ? (m.minor.length ? `${plain(m.minor, seen)}，加上整年那几样` : '只有整年那几样') : plain(m.minor, seen)) /* 整年的上一句已说 */
                              : lv === '好' ? `有 ${m.good.length + y.good.length} 样吉星照到房子的朝向，又没有忌（下一段有细目）`
                                : '没有整月的大忌，可以用';
                          const t = `${lv}。${why}`;
                          const last = acc.at(-1);
                          if (last && last.t === t && lv !== '好') last.b = m; else acc.push({ a: m, b: m, t });
                          return acc;
                        }, []).filter((g, _k, gs) => !(gs.length === 1 && g.t.endsWith('只有整年那几样')) /* 整年同一个原因：上面「整年：」已说 */).map(({ a: m0, b: m1, t }) => (
                          <li key={m0.from}>{tidy(`${monthSpan(m0, m1)}：${t.replace('§', () => (seen.has('凶日') ? '' : (seen.add('凶日'), '（日子本身多是凶日）')) /* 用函数：没有 § 的行不该把「第一次」占掉（原来头一行不是这句时，后面再也不解释） */)}。`)}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </More>
              <More title="吉星凶星细目（给懂行的人看）">{((seen: Set<string>) => <div className="dg-detail">
                <p>{tidy('这一段照录书上列的吉星、凶星，主要给择日师傅核对。几个词：三奇是乙、丙、丁三个天干，书上说到了房子的朝向能压住凶神；紫白是九颗星，每年每月轮到各方，到房子背靠一方的是生气、旺气就好，煞气、退气就差；真禄、真马、真贵人是按当家人出生年推出的吉星；《永吉通书》月家吉星、凶星是这部书按卦列的每月星表。「也提到的凶星」「另有一说」只照录，不影响上面每个月的标记。')}</p>
                {a.years.map((y) => {
                  const ms = y.months.filter((m) => m.to >= cut);
                  if (!ms.length) return null;
                  return (
                    <div key={y.yearGz}>
                      <h4>{tidy(`${y.from.slice(0, 4)}年整年`)}</h4>
                      <PartDetail p={y} seen={seen} />
                      {ms.map((m) => (
                        <div key={m.from}>
                          <h4>{tidy(`${y.from.slice(0, 4)}年${monthSpan(m, m)}`)}</h4>
                          <PartDetail p={m} seen={seen} />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>)(new Set())}</More>
              <More title="《永吉通书》逐年逐月的说法">
                <p>{tidy('《永吉通书》给每个朝向逐年标了利、不利，又逐月列了适合起房（立柱上梁）的干支日子。具体哪天，去「选日子」挑。')}</p>
                {a.years.map((y) => {
                  const ms = y.months.filter((m) => m.to >= cut);
                  if (!ms.length) return null;
                  return (
                    <div key={y.yearGz}>
                      <h4>{tidy(`${y.from.slice(0, 4)}年${y.yongji.grade ? `：书上标「${y.yongji.grade}」` : '：书上没标利、不利'}${y.yongji.sha.length ? `${y.yongji.grade ? (y.yongji.grade === '不利' ? '，列了' : '，但也列了') : '，列了'}${y.yongji.sha.map((x) => x.replace(/剋/g, '克')).join('、')}` : ''}`)}</h4>{/* 通读 A81：标「利」又列年克，说「但也列了」；剋、克统一 */}
                      <ul className="dj-list">{ms.map((m, i) => { const prev = ms[i - 1]; const next = ms[i + 1]; if (m.yongji === null || (prev && prev.monthNo === m.monthNo && prev.yongji === m.yongji)) return null; /* 2026-12-18：冬至前后两段日子相同的合成一行 */ const same = next && next.monthNo === m.monthNo && next.yongji === m.yongji; return <li key={m.from}>{tidy(`${same ? monSay(m.monthNo - 1) : monthName(m)}：${yongjiSay(m.yongji)}。`)}</li>; })}</ul>
                    </div>
                  );
                })}
              </More>
              <More title="各书说法不一样的地方">
                <p>{tidy('月三煞《协纪辨方书》说不选，《永吉通书》说只有年三煞才要避；年克山家、阴府太岁有的书说可以化解，《协纪辨方书》却说修造逢年克不能化解；真要化解，请当地择日师傅看。尊星、帝星只《永吉通书》有，《协纪辨方书》不取。')}</p>
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
