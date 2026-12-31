/**
 * 推算「宿曜本命宿」：按农历生日推《宿曜经》本命宿；结论先说这一天对本人宜做、不宜做什么，填了对方再说一句两人合不合；
 * 三九秘宿表、经书两卷原话、推法收起。逻辑在 domain/suyao.ts。
 */
import { onlyHere } from '../../../services/stays';
import { useEffect, useState, type ReactNode } from 'react';
import { sqMarks, sqPad, sqPiece, tidy, tuck } from '../../tidy';
import { ZhDate } from '../../JiaParts';
import { BirthInput } from '../../BirthInput';
import { readFamily } from '../../../services/family';
import { exName, people } from '../../../services/ta';
import { askSide, bornKids, elderBorn, jiaNames, meBirth, putBirth, useJia } from '../../../services/jia';
import { CHONG, dayGz } from '../../../domain/ganzhi';
import { daySay } from '../../../domain/suyaoDay';
import { useOften } from '../../useOften';
import { useRemote } from '../../shell';
import { atHome } from '../../../domain/duo';
import { cnDate, late } from '../toolBase';
import { nowClock, type EventId } from '../../../domain/almanacShared';
import type { MyLeaf } from './SuyaoLeaf';
import type { DayFor, Person } from '../../../domain/suyao';
import { Answer, More, TagTable, Todo, type Tone } from '../answer';
import { Bad, NearNote, bornGz, bornOf, Form, Live, ShareBar, Spend, friendLink, lastBirth, linkDay, noteBirth, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, SaveBirth, SaveTa, minor, minorSay, useRun } from '../toolKit';
import { PickLink } from '../../PickLink';
import { DateBox } from '../../DateBox';
import './Benming.css';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/suyao'));

const leafPart = late(() => import('./SuyaoLeaf'));

type F = { a: string; b: string; day: string };
type Res = { a: Person; b?: Person; day: DayFor; dayB?: DayFor; week: DayFor[] };
const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31';
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']; // 第八轮 T11：农历月同今日页叫冬月、腊月
const WEEK = '日一二三四五六';
const cn = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 「今天、12月26日、30日」：接着的同一个月只写一次月份。 */
const dayList = (xs: string[], today: string) => xs.map((d, i) => (d === today ? '今天' : i && xs[i - 1] !== today && xs[i - 1].slice(0, 7) === d.slice(0, 7) ? `${Number(d.slice(8))}日` : md(d))).join('、');
/** 上次一起看的那个人（只记生日，存在本机）。 */
const LAST = 'huangli.suyao.last';
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const ROW = ['荣', '衰', '安', '危', '成', '坏', '友', '亲'];
const GOOD = (s: string) => (s === calc.now!.JIAO_JING ? '荣、安、成、友、亲' : '荣、成、友、亲');

/**
 * 这一天落在本人哪一位的白话（据经文卷上、卷下归纳）。两卷相反的「业」照实说两处相反（D-0038 第 9 条），和今日页「给你的一句」同一句；两说都在「经书原话」里。
 * 命、胎、危、坏另加卷下「又一说」的不宜出行、剃头、裁衣、剪指甲。
 */
const POS: Record<string, { tone: Tone; yi: string; bu: string }> = {
  命: { tone: 'xiong', yi: '照常过日子、休息', bu: '办大事、出远门、理发、做新衣服、剪指甲' },
  胎: { tone: 'xiong', yi: '照常过日子、休息', bu: '办大事、出远门、理发、做新衣服、剪指甲' },
  业: { tone: 'ping', yi: '照常过，不用特别挑', bu: '没有特别要避的' },
  荣: { tone: 'ji', yi: '新工作报到、拜见长辈领导、递交材料、谈生意、穿新衣服', bu: '没有特别要避的' },
  衰: { tone: 'xiong', yi: '看病、调养身体', bu: '出远门、搬家、谈生意、做新衣服、理发、剪指甲' },
  危: { tone: 'ping', yi: '交朋友、谈婚事、聚会请客', bu: '出远门、搬家、谈生意、做新衣服、理发、剪指甲' },
  坏: { tone: 'xiong', yi: '没有特别宜的', bu: '出远门、搬家、谈生意、谈婚事、做新衣服、理发、剪指甲' }, // 第三十批：卷上「衰危壞…剃頭剪甲」、卷下又一说都有剪指甲，原来漏了
  安: { tone: 'ji', yi: '收拾屋子、搬家入住、修整房子、安放新床', bu: '没有特别要避的' },
  成: { tone: 'ji', yi: '学习、拜师、看病配药', bu: '没有特别要避的' },
  友: { tone: 'ji', yi: '交朋友、谈婚事、聚会请客', bu: '没有特别要避的' },
  亲: { tone: 'ji', yi: '交朋友、谈婚事、聚会请客', bu: '没有特别要避的' },
};
/** 第十轮 p03-8：不好认的宿名注上读音。 */
const PIN: Record<string, string> = { 亢: 'kàng', 氐: 'dī', 箕: 'jī', 奎: 'kuí', 娄: 'lóu', 胃: 'wèi', 昴: 'mǎo', 毕: 'bì', 觜: 'zī', 参: 'shēn', 轸: 'zhěn', 翼: 'yì' };
const xiuSay = (x: string) => `${x}宿${PIN[x] ? `（${x}读 ${PIN[x]}）` : ''}`;
/** 大字里的宿名：「参宿」不拆；后面注读音的括号折到行首时要顶到左边线——括号前补的半格收进「参宿」那一块（tidy 的 tuck），不然半格跟着括号掉到下一行（line-start 连结果页查出）。 */
const xiuHead = (x: string) => { const pin = xiuSay(x).slice(2), sm = sqMarks(pin, true); return tuck([<span key="x" className="alm-nw">{x}宿</span>, ...(pin ? [sqPad(sm, 0), <span key="p" className="alm-nw">{sqPiece(pin, 0, sm, true)}</span>] : [])]); };
/**
 * 第十一轮（r01-2、r02-1 等 12 条）：同一件事黄历已有等级的，以黄历为准。宿曜说宜的，黄历这天也吉才留（和今日页「给你的一句」同一个过滤）；
 * 宿曜说不宜的，黄历这天也凶才列（「平」的可以考虑，也不列，D-0040「一处一个说法」）。选日子里没有的事（交朋友、见长辈、穿新衣服）照经书说。
 */
const PLAIN_ID: [RegExp, EventId[]][] = [
  [/报到/, ['shangren']], [/递交材料/, ['shangshu']], [/谈生意/, ['qiyue']], [/搬家/, ['banjia']], [/修整房子/, ['xiuzao']], [/安放新床/, ['anchuang']],
  [/谈婚事/, ['dinghun']], [/聚会请客/, ['yanke']], [/拜师/, ['ruxue']], [/看病/, ['qiuyi']], [/出远门/, ['chuxing']], [/做新衣服/, ['caiyi']], [/理发|剪指甲/, ['titou']],
  [/办大事/, ['banjia', 'qiyue', 'dinghun', 'chuxing']],
];
const PLAIN_EV = [...new Set(PLAIN_ID.flatMap(([, ids]) => ids))];
type TierAt = (id: EventId) => string | undefined;
export function settle(pos: string, tier: TierAt, kid = false): { yi: string; bu: string } {
  /** 黄历里这件事是不是这样的等级；选日子里没有的事给 undefined。 */
  const has = (x: string, re: RegExp) => PLAIN_ID.find(([r]) => r.test(x))?.[1].some((id) => re.test(tier(id) ?? ''));
  const p = POS[pos];
  const keep = (t: string, ok: (x: string) => boolean, none: string) => (/^(没有|照常)/.test(t) ? t : t.split('、').filter((x) => ok(x) && !(kid && x === '谈婚事') /* 孩子的不提婚事 */).join('、') || none);
  return { yi: keep(p.yi, (x) => has(x, /吉/) !== false, '照常过日子'), bu: keep(p.bu, (x) => has(x, /吉|平/) !== true, '没有特别要避的') };
}
/** 十三岁以下的孩子：谈生意、谈婚事、搬家这些大人的事不列（iPhone 实拍 App-22）。 */
const ADULT = /报到|递交|谈生意|谈婚事|搬家|修整房子|安放新床|办大事|见长辈领导/;
const forKid = (p: { yi: string; bu: string }) => {
  const cut = (t: string, none: string) => t.split('、').filter((x) => !ADULT.test(x)).join('、') || none;
  return { yi: cut(p.yi, '照常过日子'), bu: cut(p.bu, '没有特别要避的') };
};
/** 「今天宿曜怎么说」头一句（suyaoDay.ts daySay）里换了个说法的几样。 */
const SAID: [RegExp, RegExp][] = [[/收拾/, /收拾/], [/搬家/, /搬家/], [/安放/, /安床/], [/交朋友/, /朋友|聊聊|亲友/], [/聚会/, /聚会/], [/学习/, /学东西/], [/拜师/, /拜师/], [/谈生意/, /谈生意/], [/递交/, /递交/], [/调养/, /调养/]];
const TAG: Record<Tone, string> = { ji: '宜', xiong: '不宜', ping: '平' }; // 设计复审 g5：成对用「宜／不宜」
const SPECIAL_SAY: Record<string, string> = { 甘露日: '又逢「甘露日」，经里说宜学道、礼佛', 金刚峰日: '又逢「金刚峰日」，经里说宜做刚猛的事', 罗刹日: '又逢「罗刹日」，经里说少办大事，真要办的看选日子' };

/** 闰月经书没说怎么取（B056 卷上 P5–P7、卷下 P20、P22 推法全文都没有；docs/sources/books/B056.md S6-37），这里按所闰的那个月算——照实告诉人（D-0047 第 6 条）。 */
const LEAP_SAY = '经书没说闰月怎么算，这里按所闰的那个月算';
/** 本命宿怎么推的一句。 */
function howSay(p: Person) {
  const n = p.d - 15;
  return `农历${MON[p.m - 1]}月十五日是${calc.now!.WANG[p.m - 1]}宿，${n === 0 ? '生日正是十五' : `生日在十五日${n < 0 ? `前 ${-n} 天，往前倒数 ${-n}` : `后 ${n} 天，往后数 ${n}`} 宿`}，得${p.xiu}宿。${p.leap ? `生在闰月：${LEAP_SAY}。` : ''}`;
}

function DayPart({ f, who, again = false }: { f: DayFor; who: string; again?: boolean }) {
  return (
    <>
      <p>{tidy(again ? `从${who}的本命宿数过来，这天落在「${f.pos.name}」位：` : `这天是${f.xiu}宿，从${who}的本命宿数过来落在「${f.pos.name}」位，经里按这一位说宜忌：`)}</p>
      <ul className="dj-list">
        {f.shang && <li>{tidy(`卷上：${f.shang}`)}</li>}
        <li>{tidy(`卷下：${f.xia}`)}</li>
        {f.also && <li>{tidy('卷下又一说：命、胎、危、坏这几位的日子，不宜出行、剃头、裁衣、剪指甲。')}</li>}
      </ul>
      {f.pos.name === '业' && <p>{tidy('两卷说法相反，结论就不偏哪一边，照常过；另一部书《选择》和卷上一样。')}</p>}
    </>
  );
}

export default function SuyaoTool() {
  const [jia] = useJia();
  const now = nowParts();
  // 今日页「给你的一句」带来那一天（?d=；两人都有一句时，第二位加 &p=nv），过来直接出那天的结果
  // 搜「这一周哪天对你顺」过来的（?week=1）：存过生日的打开就出结果，先答哪天顺（r25h-3）
  const [week] = useState(() => new URLSearchParams(location.hash.split('?')[1] ?? '').has('week'));
  const [linked] = useState(() => linkDay() || (week ? now.date : ''));
  const [who] = useState(() => new URLSearchParams(location.hash.split('?')[1] ?? '').get('p'));
  // 上次选的那个人先带上；从「我家」「TA」里删掉了的、前任不带
  const [lastB] = useState(() => { try { const x = localStorage.getItem(LAST); return people(jia, now.date).some(([n, b]) => b === x && !/^(前|ex$)/i.test(n)) ? x! : ''; } catch { return ''; } });
  const [form, setForm] = useDraft<F>('suyao', useSaved<F>() ?? { a: askSide(jia) ? '' /* 第十轮 p11-11：家里两个大人、没说自己是哪一位的，不替人认定，点一下「看谁」 */ : meBirth(jia) ?? lastBirth('me')?.birth ?? '', b: lastB, day: now.date }, jia.name, linked ? { a: (who === 'nv' ? jia.nvBirth : meBirth(jia) ?? (week ? lastBirth('me')?.birth : '')) ?? '', b: week ? lastB : '', day: linked } : undefined, { day: now.date });
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  // 第十轮 p01-5 p03-2：每天都把黄历这天怎么说写在标题下（第九轮 T6 只在诸事不宜时写）
  // 第十轮复测 p16-N3：等级按我家算，和今日页、选日子同一处
  const [leaf, setLeaf] = useState<MyLeaf | null>(null);
  const [, drawn] = useState(0);
  useEffect(() => { if (res && !leafPart.now) void leafPart.get().then(() => drawn((n) => n + 1), () => {}); }, [res]);
  // 自己的生日还没存的，也按这个生日对黄历：原来点了「保存」，同一天的话就变了样（盲审四 v14f-5）
  const mine = ran && !jia.birth && !jia.nvBirth ? putBirth(jia, { birth: ran.a }) : undefined;
  const weekTiers = useOften(ran?.day ?? '', res && ran ? PLAIN_EV : [], 8, mine);
  const taName = ran?.b ? people(jia, now.date).find(([, b]) => b === ran.b)?.[0] ?? '' : '';
  // 有一方没满 18 岁、又不都是家里人：和合婚同一句提醒，不列哪天适合见面（盲审五 w14f-5）。存成 TA 的不算家里人
  const kids18 = ran?.b ? ([['本人', ran.a], ['对方', ran.b]] as const).filter(([, b]) => minor(b)) : [];
  const home = [jia.birth, jia.nvBirth, ...(jia.kids ?? []).map((k) => k.birth), ...(jia.elders ?? []).map(elderBorn), ...readFamily().filter((x) => x.kind === 'birth').map((x) => x.from)];
  const young = !!ran && !!kids18.length && [ran.a, ran.b].some((b) => !home.includes(b));
  const meetKey = res && ran?.b && !young && ran.day >= now.date && ran.day <= addDay(now.date, 60) ? `suyao:${ran.a}:${ran.b}:${taName}:${ran.day}` : null;
  const meet = useRemote(meetKey, () => leafPart.get().then((m) => m.meetDays(ran!.a, ran!.b, taName, ran!.day, mine ?? jia)));
  const { fail, ok: clear, at } = useBad();
  const box = useReveal(res);
  const [friend] = useState(() => { const x = friendLink()?.get('xiu') ?? ''; return /^[角亢氐房心尾箕斗女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸]$/.test(x) ? x : ''; });
  const [nan, nv] = jiaNames(jia);
  const fam: [string, string][] = [
    ...(jia.birth ? [[nan, jia.birth] as [string, string]] : []),
    ...(!jia.single && jia.nvBirth ? [[nv, jia.nvBirth] as [string, string]] : []),
    ...bornKids(jia, now.date).filter((k) => k.birth && k.birth <= now.date).map((k) => [k.name, k.birth] as [string, string]),
  ];
  const run = useRun([calc, leafPart], () => {
    const bad = (k: string, msg: string) => {
      setRes(null);
      fail(k, msg);
    };
    if (!ok(form.a)) return bad('a', form.a ? `生日请选 ${RANGE_SAY}。` : '先填本人的生日。');
    if (form.b && !ok(form.b)) return bad('b', `对方的生日请选 ${RANGE_SAY}，不看两人可以空着。`);
    if (!ok(form.day)) return bad('day', form.day ? `日期请选 ${RANGE_SAY}。` : '请选一个要看的日子。');
    // 第三十批：生日填到今天以后的多半是年份点错了，原来照出结果、还问要不要存进「我家」
    if (form.a > now.date) return bad('a', '本人的生日在今天以后，请再看一下年份。');
    if (form.b > now.date) return bad('b', '对方的生日在今天以后，请再看一下年份；不看两人可以空着。');
    clear();
    setRan(form);
    noteBirth({ birth: form.a });
    try { if (form.b) localStorage.setItem(LAST, form.b); else localStorage.removeItem(LAST); } catch { /* 存不下：下次再选 */ }
    const a = calc.now!.personOf(form.a);
    const b = form.b ? calc.now!.personOf(form.b) : undefined;
    const days = Array.from({ length: 7 }, (_, i) => addDay(form.day, i)).filter(ok), week = days.map((d) => calc.now!.dayFor(a.xiu, d));
    setRes({ a, b, day: calc.now!.dayFor(a.xiu, form.day), dayB: b && calc.now!.dayFor(b.xiu, form.day), week });
  });
  useReplay(run, !!linked && !!form.a);
  // 推算 B7：「清空对方」和对方那一行家人按钮放在同一行，不另起一段留大空
  const famRow = (k: 'a' | 'b') => (k === 'b' || fam.length > 1 || (fam.length === 1 && fam[0][1] !== form.a) /* 只有自己、已经填好的，不摆一颗点了没变化的钮 */) && (
    // 设计复审 g5-36：原用分享按钮的样式、上下各空约 30px——改小号胶囊，紧贴上面的生日框
    <p className="dj-chips pro-wide">{tidy([...(k === 'a' ? fam : [...fam, ...people(jia, now.date).filter(([, d]) => !fam.some((x) => x[1] === d))].filter((_, i, all) => i !== all.findIndex((x) => x[1] === form.a)) /* 第三十批：「对方」那排不再摆本人自己（原来有一颗「你的生日」）；两口子同一天生的只去掉一颗 */).map(([n, d]) => <button key={n + d} type="button" onClick={() => set({ [k]: d })}>{n}的生日</button>) , k === 'b' && <button key="clear" type="button" disabled={!form.b} onClick={() => set({ b: '' })}>清空对方</button>].filter(Boolean))}</p>
  );
  return (
    <div className="dj-tool">
      {friend && !res && <Answer head={<>朋友的本命宿是{xiuHead(friend)}</>} say={`${calc.now ? `经书说：${calc.now.XING[friend].replace(/。$/, '')}。` : ''}在下面填你的生日，看看你是哪一宿。`} />}
      <Form
        title="生日和要看的日子" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="看本命宿"
        sum={res && ran && `${cnDate(ran.a)}生${ran.b ? `，对方${cnDate(ran.b)}生` : ''}，看${cnDate(ran.day).slice(ran.day.slice(0, 4) === now.date.slice(0, 4) ? 5 : 0)}`}
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        note={onlyHere()}
      >
        {fam.length > 1 ? <div className="alm-place-pick sd-pick pro-wide bm-who" role="group" aria-labelledby="sy-who">{/* 和本命、文昌「看谁」一样放在生日上面 */}
          <span id="sy-who">看谁</span>
          {fam.map(([n, d]) => <button key={n + d} type="button" aria-pressed={form.a === d} onClick={() => set({ a: d })}>{n}</button>)}
        </div> : famRow('a')}
        <Bad at={at('a')}><BirthInput label="本人生日" value={form.a} onChange={(v) => set({ a: v })} /* 设计复审 g5-35：别的推算都不标「必填」，没填时点「看本命宿」会提示 */ /></Bad>
        {/* 第十轮复测 p32-5：看一个人的最多，对方那一格收起来，按钮靠上 */}
        <details className="dj-about pro-wide" open={!!form.b || !!at('b') || undefined}><summary><span className="tw">{tidy('再看和另一个人合不合（选填）') /* 320 宽＋超大字时「（选填）」折到下一行：过 tidy，行首的开括号才顶到左边线；summary 是 flex，包成一项 */}</span></summary>
        <Bad at={at('b')}><BirthInput label="对方生日" /* 设计复审 g5-35：标签只写「选填」，何时填在表单导语里已说 */ value={form.b} onChange={(v) => set({ b: v })} /></Bad>
        {famRow('b')}
        </details>
        <Bad at={at('day')}><label>要看的日子（公历）<DateBox type="date" value={form.day} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ day: e.target.value })} /><ZhDate value={form.day} /></label></Bad>
      </Form>
      {/* 第十一轮 r38-2：朋友分享来的，先看朋友是哪一宿；地址里只带宿名，不带生日，看这一眼不扣次数 */}
      {res && ran && leafPart.now && <leafPart.now.SuyaoLeaf date={ran.day} more={PLAIN_EV} who={mine} onLeaf={setLeaf} />}
      <Live say={res ? `本命宿是${res.a.xiu}宿` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const d = res.day;
          const tierOf = (k: number): TierAt => (id) => (k === 0 ? leaf?.tiers?.[id] : undefined) ?? weekTiers.tierOn(id, k)?.tier;
          const age = Number(now.date.slice(0, 4)) - Number(ran.a.slice(0, 4)), kid = age < 13;
          const settled = (pos: string, k: number) => ((s) => (kid ? forKid(s) : s))(settle(pos, tierOf(k), age < 18));
          const p = settled(d.pos.name, 0);
          const xing = `${kid ? '长大以后' : ''}${calc.now!.XING[res.a.xiu]}`, tip = kid ? '' : calc.now!.XING_TIP[res.a.xiu] ?? ''; // 「有产业、爱到处走」说的是大人
          const todaySay = daySay(d.pos.name, (id) => (!kid || id === 'ruxue' || id === 'yanke') && /吉/.test(tierOf(0)(id) ?? ''));
          const mineName = fam.find(([m, b]) => b === ran.a && m !== '你')?.[0] ?? '我'; // 选了新娘的，图上不写「我」（盲审五 w48m-5）
          const wait = weekTiers.loading || meet.loading;
          // 第三十批：断网又没存过时，下面列的只是经书的说法，不能再说「和黄历对过」
          const off = weekTiers.failed;
          const when = d.date === now.date ? '今天' : md(d.date);
          const rel = res.b && calc.now!.relation(res.a.xiu, res.b.xiu);
          // 对方是另一半、家里人的，不说交朋友的话；里头有孩子、长辈的，也不提结婚
          const kin = !!res.b && people(jia, now.date).some(([n, b]) => b === ran.b && !exName(n));
          const blood = [...(jia.kids ?? []).map((k) => k.birth), ...readFamily().map((x) => x.kind === 'birth' && x.from)], wed = !kids18.length /* 下面说「等成年以后再看」，这里不叫去合婚（盲审七 y14f-6） */ && ![ran.a, ran.b].some((x) => blood.includes(x));
          // 冲本人的那天和首页同一个判断：首页写着「这天冲你，大事另挑日子」，这里不能还算「对你顺」（r25h-1）
          const hit = CHONG(bornGz(jia, ran.a)?.[1] ?? ''), hits = (x: string) => dayGz(x)[1] === hit;
          const chongSay = POS[d.pos.name].tone === 'ji' && hits(d.date) ? `可黄历说${when === '今天' ? '今天' : '这天'}冲你，要紧的事别放${when === '今天' ? '今天' : '这天'}。` : '';
          /** 上面那句已经说了的几样（收拾屋子、会朋友），小字不再说一遍。 */
          const extra = /^(照常|没有)/.test(p.yi) ? (todaySay.includes('照常') ? [] : [p.yi]) : p.yi.split('、').filter((x) => !SAID.some(([a, b]) => a.test(x) && b.test(todaySay)));
          const extraSay = extra.length ? `${/^(照常|没有)/.test(p.yi) ? '' : extra.length < p.yi.split('、').length ? '也宜' : '宜'}${extra.join('、')}` : '';
          const tail = wait ? '宜不宜：正在对照黄历…' : `${[extraSay, p.bu.startsWith('没有') ? '' : `不宜${p.bu}`].filter(Boolean).join('；').replace(/.$/, '$&。')}${chongSay}${d.special ? `${SPECIAL_SAY[d.special.name]}。` : ''}${off ? '没连上网，还没和黄历对过。' : ''}`;
          const rows: [ReactNode, ReactNode][] = [
            // 来看星宿的先看星宿，黄历的结论收在最后（38-8）；和黄历说反的已经滤掉，不会两个说法（D-0040）。说法、宜、不宜原是三行，说的是同一件事，并成一行
            [`${when === '今天' ? '今天' : '这天'}宿曜怎么说`, <>{todaySay}{tail && <small>{tidy(tail)}</small>}</>],
            ['黄历怎么说', leaf && leaf.date === d.date && leafPart.now ? tidy(leafPart.now.huangliSay(leaf, leafPart.now.homeNow(now.date), d.date === now.date ? nowClock().h : 0)) : '办事以黄历为准。'],
          ];
          // 第十轮 p05-3 p22-6 p24-6：第一行就说这是看做朋友，不是婚配，免得和合婚打架
          const two = res.b && rel && { h: rel.jing ? '合得来' : '平常，多体谅', say: <>{tidy(`这里讲的是平日${kin ? '相处' : '来往'}${wed ? '；结婚合不合，' : '。'}`)}{wed && <span className="alm-nw">以<a className="dj-inline" href="#/tuisuan/hehun">八字合婚</a>为准。</span>}</> };
          // 对方是哪一宿、互相落在哪一位，单列在「你的本命宿」下面，不堆在大字里
          const taRow: [ReactNode, ReactNode][] = res.b && rel ? [['对方的本命宿', <>{xiuHead(res.b.xiu)}<small>{tidy(`《宿曜经》说这一宿的人${calc.now!.XING[res.b.xiu]}。`)}</small></>], ['互相怎么看', <small>{tidy(calc.now!.jiaoSay(rel, kin))}</small>]] : [];
          if (two && week) rows.unshift(['你们两人', <>{two.h}<small>{two.say}</small></>]);
          const mineSay = `《宿曜经》说这一宿的人${xing}；按农历生日（${res.a.text}）定，不会换${res.a.leap ? `；${LEAP_SAY}` : ''}。`;
          const mineRow: [ReactNode, ReactNode] = ['你的本命宿', <>{res.a.xiu}宿<small>{tidy(mineSay)}</small></>];
          // 一周七天各落在哪一位、和黄历对过以后的宜忌：下面的一周表和「可以这样用」用同一份
          const wk = res.week.map((x, k) => {
            const q = { ...POS[x.pos.name], ...settled(x.pos.name, k) };
            if (q.tone === 'ji' && hits(x.date)) return { x, q: { ...q, tone: 'ping' as Tone }, chong: true };
            if (q.tone === 'xiong' && q.bu.startsWith('没有')) Object.assign(q, { tone: 'ping' }); // 经里不宜的几件黄历都说好
            return { x, q, chong: false };
          });
          // 「可以这样用」（D-0047 第 45 条追加）：经里荣、安、成、友、亲这几位的日子各有所宜，命、胎、衰、坏这几位不宜办事（POS，卷上卷下归纳）；
          // 落到这一周：哪几天顺、最近一天宜什么，哪几天缓、不宜什么。和黄历说反的已经滤掉；两卷相反的「业」、黄历把宜的都滤掉的不算顺。
          const dn = (date: string) => (date === now.date ? '今天' : md(date));
          const no = wk.find((y) => y.chong), noSay = no ? `${dn(no.x.date)}宿曜说顺，可黄历说冲你，要紧的事别放${no.x.date === now.date ? '今天' : '那天'}。` : '';
          const shun = wk.filter(({ x, q }) => q.tone === 'ji' && x.pos.name !== '业' && !/^(照常|没有)/.test(q.yi)), slow = wk.filter(({ q }) => q.tone === 'xiong');
          // 看两个人的，另说哪天见面合适（iPhone 实拍 App-21）
          const both = meet.dataKey === meetKey ? meet.data : null, go = atHome(taName) ? '一起出门' : '见面';
          // 见面合适、宿曜又说缓的那几天，和见面并成一句，不在下面再叫人缓（盲审五 w37m-4）
          const dual = slow.filter(({ x }) => both?.includes(x.date)), huan = slow.filter((y) => !dual.includes(y));
          const dualSay = dual[0] && `宿曜说${dayList(dual.map(({ x }) => x.date), now.date)}不宜的只是${dual[0].q.bu}${dual.length > 1 ? '这类事，哪天哪几样列在下面' : ''}，不碍${go}`;
          const near = shun[0] && `${shun[0].x.date === now.date || shun.length === 1 ? '' : '最近的'}${dn(shun[0].x.date)}宜${shun[0].q.yi}`;
          const first = week && !off; // 问的是哪天顺：大字先答，下面「可以这样用」不再说一遍
          const todo = wait ? (first ? [] : ['这一周哪天顺、哪天要缓：正在对照黄历…']) : off ? [] : [
            !both ? '' : both.length ? `这一周你们两人${go}合适的日子：${dayList(both, now.date)}。${dualSay ? `${dualSay}。` : ''}` : `这一周没有特别合适${go}的日子，想${go === '见面' ? '见照常见' : '去照常去'}。`,
            first ? '' : shun.length === 1 ? `这一周对你顺的日子是${dn(shun[0].x.date)}，宜${shun[0].q.yi}，想办的可以挑这天。` : shun.length ? `这一周对你顺的日子：${dayList(shun.map(({ x }) => x.date), now.date)}${near && shun[0].x.date !== d.date /* 上面「今天宿曜怎么说」刚说过 */ ? `；${near}` : ''}。` : '',
            first ? '' : noSay,
            huan.length === 1 ? `${dn(huan[0].x.date)}要缓一缓：书上说不宜${huan[0].q.bu}；已经定好的照常去，不用怕。` : huan.length ? `要缓一缓的日子：${dayList(huan.map(({ x }) => x.date), now.date)}；${huan[0].x.date === now.date ? '' : '最近的'}${dn(huan[0].x.date)}书上说不宜${huan[0].q.bu}。已经定好的照常去，不用怕。` : '',
            !first && !no && !shun.length && !slow.length ? '这一周没有特别顺、也没有特别要缓的日子，照常过就好。' : '',
          ];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={!first && rel?.jing && !young ? 'ji' : undefined}
                // 第十一轮 r22-3、r20-12：先答「我是什么宿、什么性情」；大字不说这天好坏，免得和黄历对着说。搜「哪天对你顺」来的先答哪天（已和黄历对过）
                head={first ? (wait ? '这一周哪天对你顺' : shun.length ? `这一周对你顺：${dayList(shun.map(({ x }) => x.date), now.date)}` : '这一周没有特别顺的日子') : two ? `你们两人：${two.h}` /* 填了对方的，问的就是合不合 */ : <>本命宿：{xiuHead(res.a.xiu)}</>}
                say={first ? (wait ? '正在对照黄历…' : `${near ? `${near}。` : '照常过就好。'}${noSay}`) : two ? two.say : `《宿曜经》说${res.a.xiu}宿的人${xing}。${tip ? `${tip}。` : ''}本命宿按农历生日（${res.a.text}）定，不会换${res.a.leap ? `；${LEAP_SAY}` : ''}。性情是书里说的，看看就好。`}
                rows={first || two ? [mineRow, ...taRow, ...rows] : rows}
              />
              {young && <p className="dj-scope">{tidy(minorSay(kids18.length > 1 ? '两个人都' : kids18[0][0], '哪天适合见面，'))}</p>}
              {ran.b ? <SaveTa me={{ birth: ran.a }} ta={{ birth: ran.b }} call="TA" /> : <SaveBirth me={{ birth: ran.a, ...bornOf(jia, ran.a) }} />}
              <Todo items={[...todo, <>理发、搬家、签约、出远门这些能选日子的事，以<PickLink id="suyao" from="宿曜本命宿" told={mine ?? jia} className="dj-inline" href="#/pick">选日子</PickLink>为准；宿曜多一个参考就好。</>]} />
              <ShareBar tool="宿曜本命宿" path={mineName === '我' ? `suyao?from=1&xiu=${encodeURIComponent(res.a.xiu)}` : 'suyao'} big={`${mineName}的本命宿是${res.a.xiu}宿`} lines={[`经书说：${xing}`, first && shun.length ? `这一周对${mineName}顺：${dayList(shun.map(({ x }) => x.date), '')}` : `${d.date.slice(0, 4) === now.date.slice(0, 4) ? '' : `${Number(d.date.slice(0, 4))}年`}${md(d.date)}：${todaySay.replace(/。$/, '')}` /* 收的人可能第二天才看，写日期不写「今天」（N25g-1）；不在今年的带年份，离了这一页看不出是哪年的 1 月 5 日 */, ...(res.b && rel ? [`两人平日${kin ? '相处' : '来往'}：${rel.jing ? '合得来' : '平常，多体谅'}`] : []), '宿曜是唐代佛经里的一套，办事以黄历为准']} />
              <section>
                <h3 className="dj-h"><span className="alm-nw">{`${md(res.week[0].date)}起一周，`}</span><span className="alm-nw">宿曜说宜不宜</span></h3>
                <TagTable caption="接下来七天，宿曜说宜不宜" rows={wk.map(({ x, q, chong }) => {
                  return { tone: q.tone, tag: TAG[q.tone], main: tidy(`${md(x.date)}（周${WEEK[x.week]}）`), sub: tidy(chong ? '宿曜说顺，可黄历说冲你，要紧的事别放这天' : x.pos.name === '业' ? daySay('业', () => false).replace(/。$/, '') : q.tone === 'xiong' ? `不宜${q.bu}` : q.tone === 'ping' /* 第十轮 p16-12：标「平」的把不宜的也写上，看得出和「宜」差在哪 */ ? (q.bu.startsWith('没有') ? q.yi.replace(/^(?!照常)/, '宜') : `${q.yi.replace(/^(?!照常)/, '宜')}；不宜${q.bu}`) : q.yi.replace(/^(?!照常)/, '宜')) };
                })} />
                {off && <p className="dj-scope">{tidy('没连上网，上面只是经书的说法，还没和黄历对过；要办这些事，以选日子为准。')}<button type="button" className="dj-inline" onClick={weekTiers.retry}>重试</button></p>}
              </section>
              <More title={`《宿曜经》的原话（${when}）`}>
                <p>{tidy(`${cn(d.date)}，农历${d.text}，${calc.now!.yaoOf(d.week)}（七曜就是星期，${calc.now!.yaoOf(d.week)}是星期${WEEK[d.week]}）。${d.leap ? `这天在闰月，${LEAP_SAY}。` : ''}`)}</p>
                <DayPart f={d} who="本人" />
                {res.dayB && <DayPart f={res.dayB} who="对方" again />}
                {d.special && <p>{tidy(`${calc.now!.yaoOf(d.week)}遇${d.xiu}宿，是「${d.special.name}」。${d.special.say}`)}</p>}
              </More>
              {res.b && rel && (
                <More title="两部古书怎么说合不合">
                  <p>{tidy(`对方生于${cn(res.b.date)}，农历${res.b.text}，本命宿是${res.b.xiu}宿${res.b.leap ? `（${LEAP_SAY}）` : ''}。从本人的本命宿往后数，对方落在「${rel.bInA.name}」位；反过来，本人落在对方的「${rel.aInB.name}」位。`)}</p>
                  {res.a.xiu === res.b.xiu && <p>{tidy('你们俩是同一宿，互为「命」位。')}</p>}
                  <ul className="dj-list">
                    <li>{tidy(`《宿曜经》：两人互相落在${GOOD(calc.now!.JIAO_JING)}这几位的，可以结交${rel.jing ? '。你们两边都在这几位。' : '；你们不是两边都在这几位。'}`)}</li>
                    <li>{tidy(`《选择》只算${GOOD(calc.now!.JIAO_XUANZE)}${rel.xuanze === rel.jing ? '，结论一样。' : rel.xuanze ? '。按它，你们两边都在这几位。' : '；按它，你们不是两边都在这几位。'}`)}</li>
                  </ul>
                  <p>{tidy(kin ? '书里这一节讲的是交朋友；一家人处得好不好，还是看平日。' : '这里讲的是交朋友合不合，不是婚配；两人怎样相处，还是看平日的为人。')}</p>
                </More>
              )}
              <More title="你的二十七宿排位表（三九秘宿）">
                <p>{tidy('从本命宿起，往下数二十七个宿，每九个一组，叫一九、二九、三九。每组第一位分别叫命、业、胎，后面八位依次叫荣、衰、安、危、成、坏、友、亲。某天的宿落在哪一位，就按这一位看宜忌。')}</p>
                <div className="dj-table is-compact">{/* 一格一个字的对照表：用现成的窄屏排法（四列等分、居中），超大字 320 宽也四列全露出来 */}
                  <table>
                    <thead><tr><th>位</th><th>一九</th><th>二九</th><th>三九</th></tr></thead>
                    <tbody>
                      {(() => {
                        const sj = calc.now!.sanjiu(res.a.xiu);
                        return [<tr key="head"><td className="is-short">{/* 原来写「命／业／胎」五个字、格里再带「（命）」：超大字下首列折成三行，「三九」那列被挤出屏外。改成首列「第一位」，命、业、胎各写在自己那格的宿名下面 */}第一位</td>{([[0, '命'], [9, '业'], [18, '胎']] as const).map(([i, n]) => <td key={n}>{sj[i].xiu}<span className="dj-cell-src">{n}</span></td>)}</tr>,
                          ...ROW.map((n, i) => <tr key={n}><td>{tidy(n)}</td><td>{tidy(sj[i + 1].xiu)}</td><td>{tidy(sj[i + 10].xiu)}</td><td>{tidy(sj[i + 19].xiu)}</td></tr>)];
                      })()}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="本命宿怎么推出来的">
                <p>{tidy(`古人把月亮在天上走一圈经过的星群分成若干段，每段叫一「宿」；《宿曜经》用二十七宿。本人生于${cn(res.a.date)}，农历${res.a.text}。${howSay(res.a)}`)}</p>
                {/* D-0047 第 54 条：按填的公历日查农历，不换北京时间，不加开关 */}
                <p>{tidy('本命宿只看出生的日子，不看几点。在国外出生的，也照填的这一天查农历，不换成北京时间：家里记的农历生日，就是出生那天黄历上的日子。')}</p>
                <NearNote jia={jia} birth={ran.a} />
                <p>{tidy(`黄历上这天的值日宿是${d.xiu28}宿，那是二十八宿按天轮值的另一套；《宿曜经》按农历月日推，这天是${d.xiu}宿${d.xiu28 === d.xiu ? '，两边碰巧相同' : ''}。两套不要混看。`)}</p>
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
