/**
 * 推算「文昌位与考试」：学生生日（可从「我家」孩子带入）、考试日子（可空）→ 各书文昌方位、文昌日时、科名山、土曲星、官国星。逻辑在 domain/wenchang.ts。
 */
import { onlyHere } from '../../../services/stays';
import { useRef, useState, type ReactNode } from 'react';
import { tidy, tidyUser, withGo } from '../../tidy';
import { retryAll, useNetOnce } from '../../shell';
import { CompassGo } from '../../CompassGo';
import { ZhDate } from '../../JiaParts';
import type { Wenchang } from '../../../domain/wenchang';
import { Answer, More, Todo } from '../answer';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { bornKids, isLichunDay, jiaNames, meBirth, toBeijing, useJia, yearGz, type Jia } from '../../../services/jia';
import { comingDates } from '../../../services/picked';
import { fetchLeaf, fetchOften, fetchZiliao } from '../../../services/api';
import { holidayDefault } from '../../../services/holidayRegion';
import { addDays } from '../../../domain/searchDays';
import { CHONG, dayGz } from '../../../domain/ganzhi';
import { laoJi } from '../../../domain/laoJi';
import { PERIOD } from '../../../domain/hourSay';
import { Bad, Form, Live, ShareBar, Spend, lastBirth, noteBirth, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, SaveBirth, BornAt, bornOf, shiSay, useRun } from '../toolKit';
import { PickLink } from '../../PickLink';
import { BirthInput } from '../../BirthInput';
import { DateBox } from '../../DateBox';
import './Shendan.css';
import './Benming.css';
import { beijingSay, cnDate, late, yearSum } from '../toolBase';

/** 考试、面试约在上班日，和「最近哪天」（ahead.ts 的 aheadDay、soonFlat）同一条。放假表用到才下。 */
const officeDay = async () => { const { isOfficeDay, publishedHoliday } = await import('../../../domain/holidayTables'); return (d: string) => isOfficeDay(d, publishedHoliday(d, holidayDefault() || 'cn')); };

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/wenchang'));

/** 白天有没有能用的时辰：和「选日子」同一处算（server oftenOf 的 none），那边叫人另挑的，这里不推。 */
const hasHour = async (d: string) => { const [k, r] = (await fetchOften(d, 1, [{ e: 'kaoshi' }, { e: 'ruxue' }])).days[0]?.tiers ?? []; return [!k?.none, !r?.none]; };
/** 第十轮 p27-1 p35-1 p06-3：文昌日里去掉诸事不宜、以及「选日子」考试面试和入学拜师都凶的日子；只有一样不凶的写明只宜哪一样；那个时辰凶的也不叫人挑。取不到（断网）给 null。 */
type Good = { days: { date: string; use: string }[]; hour: boolean; /** 第十一轮 r22-5：上面几天都不宜考试面试的，往后找最近一天宜的（'' 一年里都没有）。 */ exam?: string; /** 约面试的头一个文昌日在两周以后的：两周里最近一个「平」的上班日（报告 14：只列 5月21日，不知道近的行不行）。 */ soon?: string };
export async function okDays(days: string[], zhi: string): Promise<Good | null> {
  try {
    const [office, ...ls] = await Promise.all([officeDay(), ...days.map((d) => fetchLeaf(d))]);
    const all = (await Promise.all(ls.filter((l) => !laoJi(l.ji) && !l.ji.includes('诸事不宜')).map(async (l) => {
      const yi = [l.tiers?.kaoshi, l.tiers?.ruxue].map((t, i) => !!t && !/凶/.test(t) && (i > 0 || office(l.date)));
      const hour = yi.includes(true) ? await hasHour(l.date) : [], [k, r] = yi.map((x, i) => x && hour[i]);
      return k || r ? [{ date: l.date, use: k && r ? '' : k ? '考试面试' : '入学拜师' }] : [];
    }))).flat();
    // 头三天；三天里没有宜考试（或入学）的，后面有就把那一天补上，两行都有日子
    const ok = all.filter((d, i) => i < 3 || (['考试面试', '入学拜师'] as const).some((u) => all.find((x) => x.use === '' || x.use === u) === d));
    const hs = await Promise.all(ok.map((d) => fetchZiliao(d.date)));
    return { days: ok, hour: ok.length > 0 && hs.every((z) => !/凶/.test(z.hours.find((h) => h.zhi === zhi)?.verdict ?? '')) };
  } catch {
    return null;
  }
}

/** 往后的文昌日里头一个宜考试面试的（和「选日子」同一份等级）；取不到给 undefined。 */
export async function examDay(days: string[]): Promise<string | undefined> {
  try {
    const office = await officeDay();
    for (const d of days.filter(office)) { // 一天天查，查到就停，多半头几个就有
      const l = await fetchLeaf(d);
      if (!laoJi(l.ji) && !l.ji.includes('诸事不宜') && l.tiers?.kaoshi && !/凶/.test(l.tiers.kaoshi) && (await hasHour(d))[0]) return d;
    }
    return '';
  } catch { return undefined; }
}

type F = { who: string; birth: string; time: string; tz?: string; exam: string };
const dirOf = (s: string) => ((d) => (d.length === 1 ? `正${d}` : d))(menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir); // 推算 C8：单字方向写「正南」，和其他几项一致
const zhiSay = (zs: string) => [...zs].map((z) => `${z}位（${dirOf(z)}）`).join('、');
const wk = (d: string) => `（周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}）`; // 孩子周几有课，家长先看这个
const md = (d: string, year: string) => `${d.startsWith(year) ? '' : d.slice(0, 4) + '年'}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

export default function WenchangTool() {
  const now = nowParts();
  const [jia] = useJia();
  const kids = bornKids(jia, now.date).filter((k) => k.birth && k.birth <= now.date);
  // 第九轮 T6（v9-B3）：「我家」里的大人也能一键带入（只有本人时原来只能手输）
  const [n0, n1] = jiaNames(jia);
  const adults = [...(jia.single ? (jia.birth || jia.nvBirth ? [{ name: n0, birth: (jia.birth || jia.nvBirth)!, time: jia.birth ? jia.time : jia.nvTime, tz: jia.birth ? jia.tz : jia.nvTz }] : []) : [
    ...(jia.birth ? [{ name: n0, birth: jia.birth, time: jia.time, tz: jia.tz }] : []),
    ...(jia.nvBirth ? [{ name: n1, birth: jia.nvBirth, time: jia.nvTime, tz: jia.nvTz }] : []),
  ])].filter((x) => x.birth <= now.date);
  const people: { name: string; birth: string; time?: string; tz?: string }[] = [...kids.map((k) => ({ name: k.name, birth: k.birth, time: k.time })), ...adults];
  const k0 = kids.length === 1 || (!kids.length && adults.length === 1) ? people[0] : undefined;
  const birth0 = k0?.birth ?? (people.length ? '' : lastBirth('kid')?.birth ?? '');
  // 从「书桌放哪边」来的（?desk=1）多半不是学生：先答书桌，生日存过的打开就出结果，考试的日子收起来（r17h-5）
  const [desk] = useState(() => new URLSearchParams(location.hash.split('?')[1] ?? '').has('desk'));
  // 定好安床那张卡点来的（desk=me）：卡上已照「你」算出哪边，直接带入（盲审三 t05m-10）
  const [me] = useState(() => (/[?&]desk=me/.test(location.hash) ? adults.find((x) => x.birth === meBirth(jia)) : undefined));
  // 选日子里定过考试的，日子带过来（N07-F、N29-8）
  const saved = useSaved<F>(), fixed = desk ? undefined : comingDates(now.date).find((x) => x.event === 'kaoshi' && !/面试|见工/.test(x.name))?.date; // 面试不当考试带进来（盲审五 w55f-4）
  const [form, setForm] = useDraft<F>('wenchang', saved ?? { who: k0?.name ?? '', birth: birth0, ...bornOf(jia, birth0), exam: '' }, JSON.stringify(kids), me ? { who: me.name, birth: me.birth, time: me.time ?? '', tz: me.tz } : !saved && fixed ? { exam: fixed } : undefined);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  /** 生年干支照表上填的时刻、出生地算（家里人的已经带进来了），和本命同一个属相 */
  const gzOf = (f: F) => yearGz(...toBeijing(f.birth, f.time, f.tz));
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Wenchang | null>(null);
  const [good, setGood] = useState<Good | null | undefined>();
  useNetOnce(good === null && Error(), 0); // 结果里说了没连上，页头那句就收着
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const latest = useRef('');
  /** 第十一轮 r23-11：三岁以下的只讲书桌，不列日子。 */
  const small = (birth: string) => birth > `${Number(now.date.slice(0, 4)) - 3}${now.date.slice(4)}`;
  const run = useRun([calc], () => {
    // 第九轮 T6（x13-T7）：和起名一样能按预产期算（文昌位只看出生那年），不再说「生日不能晚于今天」
    if (!form.birth || form.birth < '1901-01-01' || form.birth > '2099-12-31') {
      setRes(null);
      return fail('birth', !form.birth ? (desk ? '先填用这张桌子的人的生日。' : '先填学生的生日。') : `生日请选 ${RANGE_SAY}。`);
    }
    if (form.exam && (form.exam < '1901-01-01' || form.exam > '2099-12-31')) {
      setRes(null);
      return fail('exam', `考试日子请选 ${RANGE_SAY}。`);
    }
    // 第九轮 T6（z7-B5）：考试日子早于学生生日，多半填错了
    if (form.exam && form.exam < form.birth) {
      setRes(null);
      return fail('exam', '考试日子早于学生的生日，请再看一下填的日子。');
    }
    ok();
    setRan(form);
    noteBirth(form);
    const gz = gzOf(form)!;
    const r = calc.now!.wenchang(gz, now.date, form.exam || undefined);
    setRes(r);
    setGood(undefined);
    const z = calc.now!.mainZhi(r).zhi;
    // 第十轮 p22-5：文昌日正好冲考生的属相（如属虎的逢申日），和「本命与流年」里要小心的日子是同一天，一个也不列
    if (CHONG(gz[1]) === z) setGood({ days: [], hour: false });
    else if (!(small(form.birth) && !form.exam)) look(z);
  });
  /** 对照黄历；没取到的，在「挑日子」那行能重试。 */
  const look = (z: string) => {
    const key = JSON.stringify(form);
    latest.current = key;
    setGood(undefined);
    void okDays(calc.now!.nextZhiDays(z, now.date, 8), z).then(async (x) => {
      if (latest.current === key) setGood(x);
      if (!x?.days.length) return;
      const first = x.days.find((d) => d.use !== '入学拜师')?.date;
      if (first && first <= addDays(now.date, 14)) return;
      const exam = first ? undefined : await examDay(calc.now!.nextZhiDays(z, now.date, 28).slice(8));
      const d = await import('../../../services/ahead') /* 带历法库，用到再下 */.then((m) => m.soonFlat(now.date, 'kaoshi', jia)).catch(() => '');
      const soon = d && CHONG(dayGz(d)[1]) !== gzOf(form)?.[1] ? d : '';
      if (latest.current === key) setGood({ ...x, ...(first ? {} : { exam }), soon });
    });
  };
  useReplay(run, desk && !!form.birth);
  // 只有一个人、生日已经填好的，不摆一颗点了也没变化的钮
  const pickWho = people.length > 1 || (people.length === 1 && form.birth !== people[0].birth);
  const who = ran?.who || (desk ? '用桌子的人' : '学生');
  return (
    <div className="dj-tool">
      <Form
        title={desk ? '谁用这张桌子' : '学生与考试'}
        runLabel={desk ? '看放哪边' : '看文昌'}
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={ran ? `${ran.who ? `${ran.who}，` : ''}${ran.birth > now.date ? `预产期${cnDate(ran.birth)}` : yearSum(ran.birth, ran.time, ran.tz)}${ran.exam ? `，${md(ran.exam, now.date.slice(0, 4)) /* 今年的不写年份，一行放得下（06j-P2） */}考试` : ''}` : undefined}
        note={`${desk ? '书桌放哪边按用的人' : '文昌位按学生'}出生那年定，立春前出生的算上一年。${onlyHere()}`}
      >
        {pickWho && (
          // 第三十批：原是行内带冒号的细字；改成和本命「看谁」一样标签在上
          <div className="alm-place-pick sd-pick pro-wide bm-who" role="group" aria-labelledby="wc-who">
            <span id="wc-who">{desk ? '谁用这张桌子' : kids.length && !adults.length ? '哪个孩子' : '看谁'}</span>
            {people.map((k) => <button key={k.name + k.birth} type="button" aria-pressed={form.who === k.name && form.birth === k.birth} onClick={() => set({ who: k.name, birth: k.birth, time: k.time ?? '', tz: k.tz })}>{k.name}</button>)}
          </div>
        )}
        <Bad at={at('birth')}><BirthInput label={!desk ? (pickWho && !kids.length ? '考试的人的生日' : '学生生日') : pickWho ? '生日' : '用桌子的人的生日'} value={form.birth} onChange={(v) => set({ birth: v, who: '', ...bornOf(jia, v) })} /></Bad>
        <BornAt who={form.who || (desk ? '用桌子的人' : '学生')} birth={form.birth} time={form.time} tz={form.tz} set={set} />
        {(!desk || form.exam) && <Bad at={at('exam')}><label>考试日子（选填）<DateBox type="date" value={form.exam} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ exam: e.target.value })} /><ZhDate value={form.exam} /></label></Bad>}
      </Form>
      <Live say={res ? '文昌方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const m = calc.now!.mainZhi(res), bjSay = beijingSay(who, ran.birth, ran.time, ran.tz);
          const by = (book: string) => res.wenchang.find((x) => x.books.includes(book))!.zhis;
          const days = good?.days ?? [];
          const chong = CHONG(gzOf(ran)![1]) === m.zhi;
          // 去选日子按这一位算：家里的带上是谁，手填的把生日带过去
          const forW = kids.some((k) => k.birth === ran.birth) ? gzOf(ran)! : jia.single ? '' : ran.birth === jia.nvBirth ? '妻子' : ran.birth === jia.birth ? '丈夫' : '', w = forW && `&w=${encodeURIComponent(forW)}`;
          const told: Jia = forW || (jia.single && ran.birth === jia.birth) ? jia : { single: true, birth: ran.birth, time: ran.time || undefined, tz: ran.tz, nanName: who };
          const year = now.date.slice(0, 4);
          const exam = res.exam;
          const examOk = !!exam && exam.dayGz[1] === m.zhi;
          // 第三十批：考试那天逢另一说的文昌支（甲、乙年生的，《永宁通书》合说「巳午」），不说「不是文昌日」。
          // D-0047 第 3 条：各书的表按各书自己的排法用，不借——说到日子的只有《永宁》（按生年）；按当年天干排的四部是修造选方位用的，不拿来说「文昌日」
          const examAlso = !!exam && !examOk && exam.books.length > 0;
          // 第八轮 P8（n2-B2 x5-B4）：文昌时辰落在夜里（亥、子、丑、寅，21 点到早 5 点）的，直说用不上，白天按日子办
          const night = '亥子丑寅'.includes(m.zhi);
          // 第八轮 P8（k16-B3 z1-T4）：不是从「我家」点的孩子、生日在 18 年前的，是考生自己，不叫「孩子」
          const adult = !kids.some((k) => k.name === ran.who && k.birth === ran.birth) && ran.birth <= `${Number(now.date.slice(0, 4)) - 18}${now.date.slice(4)}`;
          const kidWord = adult ? '学生' : '孩子' /* 和表单「学生生日」同一个叫法 */;
          const baby = small(ran.birth) && !ran.exam;
          const examSay = exam ? `${md(exam.date, year)}${wk(exam.date)}${examOk ? '正是文昌日' : examAlso ? '也算文昌日' : '不是文昌日'}` : '';
          const dir = dirOf(m.zhi), put: ReactNode[] = [`${baby ? '以后上学了，' : ''}站在家里或${adult ? '自己' : '孩子'}房间正中，`, <CompassGo key="c" or="用手机指南针" title="罗盘" aims={[{ mark: '昌', name: '文昌位', at: m.zhi, where: dir, done: '书桌放这一边' }]}>打开罗盘</CompassGo>, `找到${dir}，书桌放在那一边。`];
          // 入学拜师和考试面试各有各的宜忌，分两行写
          const study = days.filter((d) => d.use !== '考试面试').map((d) => d.date), test = [...days.filter((d) => d.use !== '入学拜师').map((d) => d.date), ...(good?.exam ? [good.exam] : [])];
          const list = (xs: string[]) => xs.map((x, i) => md(x, (xs[i - 1] ?? year).slice(0, 4)) + wk(x)).join('、'), dates = (xs: string[]) => tidy(list(xs)); // 跨年的只头一个带年份
          const NEAR = '更早的几个文昌日，要么是休息日，要么黄历说不宜考试、面试，要么白天没有合适的时辰。';
          const pick: [string, ReactNode][] = [
            ...(baby || exam /* 几天后就考的，不推大半年后的文昌日（r06-32-6） */ ? [] : good && days.length ? [
              ['拜师、开课的日子', <>{study.length ? dates(study) : '往后三个月没有合适的'}<small>{tidy('文昌日 12 天一次，黄历说不宜的、白天没有合适时辰的已经去掉')}</small></>],
              ['约考试、面试', good.soon ? <>{tidy(md(good.soon, year) + wk(good.soon))}<small>{tidy(`最近能约的上班日：不是文昌日，黄历算「平」。${test.length ? `想等文昌日，最近合适的是${list(test)}。${NEAR}` : ''}`)}</small></> : test.length ? <>{dates(test)}{good.soon !== undefined && <small>{tidy(NEAR)}</small>}</> : !('exam' in good) ? '正在对照黄历…' : <>{good.exam === '' ? '往后近一年的文昌日都不合适' : '往后三个月没有合适的'}，<PickLink id="wenchang" from="文昌位与考试" told={told} className="dj-inline" href={`#/pick?e=kaoshi${w}`}>{withGo('到「选日子」挑')}</PickLink></>],
            ] as [string, ReactNode][] : [['拜师、开课的日子', good === undefined ? <>正在对照黄历…</> : good === null ? <>没取到，网络可能断了。<button type="button" className="dj-inline" onClick={() => { look(m.zhi); retryAll(); }}>重试</button><small>{tidy('要对照黄历，去掉不宜考试、入学的日子')}</small></> : <>{chong ? '不用挑文昌日' : '这三个月没有合适的'}<small>{tidy(chong ? `逢「${m.zhi}」的日子都冲${kidWord}的属相，哪个月都一样；报到、上课照通知的时间去` : '逢文昌的日子，黄历不是说不宜考试、入学，就是白天没有合适的时辰，不用特意挑；报到、上课照通知的时间去')}</small></>] as [string, ReactNode]]),
            // 第十轮 z7-N3：夜里的时辰用不上，不占一行（收在「各部古书怎么说」）；那几天时辰盘上凶的也不列
            ...(good?.hour && !night && !exam /* 考试几点由考场定（盲审 s14） */ ? [['挑时辰', PERIOD[m.zhi]] as [string, ReactNode]] : []),
          ];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone="ji"
                head={desk ? `${ran.who && ran.who !== '你' ? `${ran.who}的` : ''}书桌放${dir}那一边` : `${ran.who ? `${ran.who}的` : ''}文昌位：${dir}`}
                say={[...(desk ? put : [`${baby ? '以后上学了，' : ''}书桌放在${adult ? '房间' : '家里或孩子房间'}${dir}那一边。`]), `老书说文昌星管读书、考试，方位按${desk && adult ? '' : kidWord}出生那年定，罗盘上叫「${m.zhi}」位。${desk ? '挪桌子不动工，哪天都行。' : baby ? '孩子还小，先知道以后书桌放哪边就好，不用挑日子。' : ''}`]}
                rows={[
                  // 填了考试那天的，先答这一天（N29-8）
                  ...(exam && exam.date < now.date ? [['考试那天', <>{md(exam.date, year)}<small>{tidy('这天已经过了，是不是填错了？')}</small></>] as [string, ReactNode]] : exam ? [['考试那天', <>{examSay}<small>{tidy(`${examOk ? `逢「${m.zhi}」的好兆头日子` : examAlso ? `按${exam.books.join('')}的说法，逢「${exam.dayGz[1]}」也是文昌日` : '文昌日 12 天才一次，不逢也不要紧'}；考试、面试的日子改不了，照常去就好。`)} <PickLink id="wenchang" from="文昌位与考试" told={told} className="dj-inline" href={`#/pick?e=kaoshi&m=${exam.date.slice(0, 7)}&d=${exam.date}${w}` /* 不带去时辰盘：考试的钟点改不了，不给看一片「大凶」（N07e-1） */}>看那天</PickLink>{/* 第十轮 z7-N2：改不了的日子只留「照常去」，不把「凶」摆在好兆头旁边（D-0037 Q7 B 的等级到「选日子」里看） */}</small></>] as [string, ReactNode]] : []),
                  ...(desk ? [] : pick),
                ]}
              />
              {ran.birth > now.date && <p className="dj-scope">{tidy(`孩子还没出生，按预产期（${ran.birth.slice(0, 4)}年）算；${/-0[12]-/.test(ran.birth) ? '立春前后出生属相会差一年，' : ''}生了以后按真实生日再看一次。`)}</p>}
              {bjSay && <p className="dj-scope">{tidyUser(bjSay)}</p>}
              {isLichunDay(ran.birth) && !ran.time && <p className="dj-scope">{tidy(`${who}生在立春那天，属相要看几点出生，现按立春后算；点最上面的「改」，填上出生时刻会更准。`)}</p>}
              {adult && <SaveBirth me={ran} />}
              {!desk && <Todo
                items={[
                  tidy(put),
                  ...(days.length && !baby && !exam ? [tidy(`${[study.length && '拜师、第一次上课、报名', (good?.soon || test.length) && '约考试、面试'].filter(Boolean).join('、')}这类能自己定时间的事，挑上面的日子${good?.hour && '辰巳午未申'.includes(m.zhi) /* 傍晚、夜里没人收报名、面试 */ ? `，${PERIOD[m.zhi]}去办` : '，白天照常的时间去办'}。`)] : []),
                  baby ? '' : '考试、面试、上课的时间是别人定的，照常去就好。',
                  tidy(['床头朝哪、哪边别动工，', <a key="j" className="dj-inline" href="#/tuisuan/wojia">看我家九宫格</a>, '。']),
                ]}
              />}
              <ShareBar tool="文昌位与考试" path="wenchang" big={`${ran.who ? `${ran.who}的` : ''}文昌位：${dir}`} sub={`按${ran.birth.slice(0, 4)}年出生（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gzOf(ran)![1])]}）算的，别人的不一样`} /* 发出去看不出是按谁算的（盲审七 y48f-1） */ lines={[`书桌放在房间里${dir}那一边`, ...(desk ? [] : exam ? [`考试那天：${examSay}`] : days.length && !baby ? [...(study.length ? [`拜师、开课：${list(study)}`] : []), ...(good?.soon || test.length ? [`约考试、面试：${good?.soon ? md(good.soon, year) + wk(good.soon) : list(test)}`] : [])] : [])]} /> {/* 第三十批二轮：图和复制的字跟页面走——填了考试那天的只答那一天，孩子还小的不列日子，只宜一样的那天带上「宜…」 */}
              {desk && !!pick.length && <More title="开学、报名、约考试的好日子">{pick.map(([k, v]) => <div key={k}><h4>{k}</h4><p>{v}</p></div>)}</More>}
              <More title={m.others.length ? '各部古书怎么说（有一处不同）' : '各部古书怎么说'}>
                <h4>按出生那年排的</h4>
                <ul className="dj-list">
                  <li>{tidy(`《永宁通书》：${zhiSay(by('《永宁通书》'))}。书上说修屋用这一方，或用这一支的日子、时辰。`)}</li>
                  <li>{tidy(`《选择求真》：也按出生那年，取「${by('《选择求真》')}」；用的时候要把修造那年的太岁放进九宫，看它飞到哪一方，是修房子的办法，这里不排。`)}</li>
                </ul>
                {m.others.length > 0 && <p>{tidy(`《永宁通书》把甲、乙两年合在一起说「巳午」，${m.others.map((o) => zhiSay(o.zhi)).join('、')}也算文昌位，放那边也行。`)}</p>}
                <p>{tidy(`老书还说逢「${m.zhi}」的时辰（${shiSay(m.zhi)}）也是文昌时${night ? '，只是在夜里，一般用不上' : ''}。`)}</p>
                <h4>按当年排的</h4>
                <p>{tidy(`${exam ? '考试那年' : '今年'}（${res.year.gz}年）：${res.year.wenchang.map((x) => `${x.books.join('')}排在${zhiSay(x.zhis)}`).join('，')}。`)}</p>
                <p>{tidy(`这几部是按当年的天干排，修房子、动土选方位用的，每年换；书上没说拿来挑日子，和按出生那年的不是一回事。《协纪辨方书》还说这是算命的办法，官方的历书不用。`)}</p>
              </More>
              <More title="另外几种老说法（一般用不上）">
                <p>{tidy(`这几样是旧时修房子、动土时才用的：在这一方修整，说是有利功名。现在一般不必照做，了解一下就好。`)}</p>
                <h4>科名山</h4>
                <p>{tidy(`《永宁通书》：出生年天干「${res.gan}」属${res.keming}，属${res.keming}的方位就是科名山。书上没写是哪一边。`)}</p>
                <h4>土曲星、官国星</h4>
                <p>{tidy(`${exam ? '考试那年' : '今年'}土曲星在${zhiSay(res.tuqu.year)}、官国星在${zhiSay(res.guanguo.year)}；${exam ? '考试那个月' : '这个月'}土曲星在${zhiSay(res.tuqu.month)}、官国星在${zhiSay(res.guanguo.month)}。每年每月都换地方。`)}</p>
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
