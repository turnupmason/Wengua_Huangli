/**
 * 推算「本命与流年」：一个人的生年，看某一年犯不犯太岁、值哪颗星、哪一方不宜动土（命杀）、哪几天要小心；
 * 真禄马贵人、各月两书的说法、全年忌日都收在「展开」里。
 * 全部在手机上算（domain/benming.ts），不上传。犯太岁用「我家」同一套（services/jia.ts fanTaisui、taisuiLight）。
 */
import { Fragment, useState, type ReactNode } from 'react';
import { prose, tidy, tidyUser, withGo } from '../../tidy';
import { onlyHere } from '../../../services/stays';
import { CHONG, ZHI, dayGz } from '../../../domain/ganzhi';
import { addDays } from '../../../domain/searchDays';
import type { Benming } from '../../../domain/benming';
import { comingDates } from '../../../services/picked';
import { bornKids, elderBorn, elderName, fanTaisui, gzOfYear, isLichunDay, jiaNames, taisuiLight, toBeijing, useJia, wifeLead, yearGz, type Jia } from '../../../services/jia';
import { Answer, More, Tag, Todo, type Tone } from '../answer';
import './Benming.css';
import { ANIMALS, Bad, Form, Hint, Live, ShareBar, Spend, lastBirth, noteBirth, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, SaveBirth, BornAt, bornOf, useRun } from '../toolKit';
import { PickLink } from '../../PickLink';
import { BirthInput } from '../../BirthInput';
import { shareBase } from '../../../domain/shareBase';
import { animalOf } from '../../../domain/animalOf';
import { lazyRetry } from '../../shell';
import { beijingSay, late, lichunSay, loadLunar, otherYear, yearSum } from '../toolBase';

const MonthlyCal = lazyRetry(() => import('../../MonthlyCal').then((m) => m.MonthlyCal), undefined, <></>);
late(() => MonthlyCal.preload());

const CalendarButton = lazyRetry(() => import('../../AddToCalendar').then((m) => m.CalendarButton), undefined, <></>);
late(() => CalendarButton.preload());

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([loadLunar(), import('../../../domain/benming'), import('../../../services/spring')]).then(([a, b, c]) => ({ ...a, ...b, ...c })));

type F = { who: string; birth: string; time: string; tz?: string; byear: string; sex: '' | '男' | '女'; year: string };
type Person = { name: string; birth?: string; time?: string; tz?: string; year?: number; sex?: '男' | '女' };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const shu = (gz: string) => `属${ANIMALS[ZHI.indexOf(gz[1])]}`;
const fang = (g: string) => (g === '中' ? '房子正中（中宫）' : `${calc.now!.GONG_FANG[g]}（${g}宫，${[...calc.now!.GONG_SHAN[g]].join('')}三山）`);
/** 孩子上学，不说「工作」「小人」「官司」这些（值年星那几句是照大人写的）。 */
const KID: Record<string, string> = { '有贵人，也防小人': '有人肯帮，也少和人闹别扭', '守规矩，别惹官司': '守规矩，少惹事', '说话留心，防口舌官司': '说话留心，少拌嘴', 防口舌: '少拌嘴', 少争口舌: '少拌嘴', '办手续、和人讲理占得住': '和人讲理占得住' };
/** 八十以上的老人：自己就是长辈，也不上班了。 */
const OLD: Record<string, string> = { 多关心长辈: '凡事宽心些', 防口舌: '少和人争', '说话留心，防口舌官司': '说话留心，少和人争' };
/** 展开里那句：孩子、八十以上的老人不说婚事。 */
const noWed = (s: string) => s.replace(/；(?:婚姻和合无妨|这一年办婚事的，[^。；]*)/g, '');
/** 奶奶、外公这些称呼一看就知道男女，先替他选好，能改。 */
const sexOf = (name: string): '男' | '女' | undefined => (/[奶婆妈娘母姑姨婶嫂姐妹姥]$/.test(name) ? '女' : /[爷公爸爹父叔伯舅哥弟丈]$/.test(name) ? '男' : undefined);
/** 刑、害、破太岁都说成「轻微不合」（r15-5、r36-7：「你害太岁」读着像你害了别人）。 */
const LIGHT_SAY = '和太岁轻微不合';
/** 第十轮复测 p32-N3：不好认的星名注上读音，同宿曜的宿名。 */
const starSay = (n: string) => `${n}${n.includes('罗睺') ? '（睺读 hóu）' : ''}`;
const fangShort = (g: string) => (g === '中' ? '正中' : calc.now!.GONG_FANG[g]);
const JIRI_SAY = (who: string): Record<Benming['jiri'][number]['kind'], string> => ({
  本命日: `日子的干支和${who}的生年干支一样。《永宁通书》说忌，入宅、动工、上任尽量避开。`,
  天比地冲: '天干相同、地支相冲。《永宁通书》《协纪辨方书》说忌，《永吉通书》说不必忌，介意的可避开。',
  天克地冲: `日干克${who}的生年天干、地支相冲。《永宁通书》列为本命忌日，大事都避开。`,
  '天克地冲（反）': `${who}的生年天干克日干、地支相冲，大事也避开。`,
});

/**
 * 家里八方（上北下南、左西右东）。本命这几样都按八方算（一方三山同一个说法），不用房子平面图的每方三行，
 * 一格一个标签，样式借 dj-plan9（同出行的八方图）。
 */
const GRID9 = ['乾', '坎', '艮', '兑', '中', '震', '坤', '离', '巽'];
function Plan8({ year, who, spot }: { year: number; who: string; spot: (g: string) => { tone: Tone; tag: string } | undefined }) {
  return (
    <figure className="dj-plan9 bm-plan">
      <div className="dj-plan9-grid" role="table" aria-label={`${year}年家里各方位`}>
        {GRID9.map((g) => {
          const v = spot(g);
          return (
            g === '中' ? (
              // 设计复审 g5：正中格和安灶、修房、门水同一写法（「房子正中」，下一行是标签），不用方位名的粗衬线
              <div key={g} role="row" className="dj-plan9-c"><span role="cell">房子正中{v && <><br /><Tag tone={v.tone}>{v.tag}</Tag></>}</span></div>
            ) : (
              <div key={g} role="row">
                <b role="rowheader">{tidy(calc.now!.GONG_FANG[g])}</b>
                <span role="cell">{v ? <Tag tone={v.tone}>{v.tag}</Tag> : '—'}</span>
              </div>
            )
          );
        })}
      </div>
      <figcaption>{tidy(`上北下南、左西右东，站在房子正中看。「别动土」：这一年这一边别大修、别动土。「吉星到」：老书说${who}的吉星这一年到这一边，房子朝着这一边好；要修整这一边的，先到「修房动土方位」看这一年能不能动。`)}</figcaption>
    </figure>
  );
}

/**
 * 小心的日子，从今天往后列：near 最近三次冲属相的（每 12 天一次），heavy 看的那一年里天干也冲的（一年十天上下，冲得更重）。
 * 过了的不列；看的那一年整个过完了的两样都空（盲审二 s22m-4、s24m-10、s28m-6：原来只列立春以后最重的，说成「也最近」）。
 */
export function carefulDays(gz: string, r: Pick<Benming, 'jiri' | 'from' | 'to'>, today: string): { near: string[]; heavy: string[]; /** near 里也是最重的 */ both: string[]; /** 看的那一年一共几天最重的 */ n: number; /** 其中还没到、near 里又没列的 */ left: number } {
  if (r.to < today) return { near: [], heavy: [], both: [], n: 0, left: 0 };
  const all = r.jiri.filter((j) => j.kind.startsWith('天克')).flatMap((j) => j.dates), gzs = new Set(all.map(dayGz));
  const start = r.from > addDays(today, 70) /* 12 月看明年的，照旧从今天列；再远的从那年立春列（盲审六 x60f-8） */ ? r.from : today;
  const first = Array.from({ length: 12 }, (_, i) => addDays(start, i)).find((d) => dayGz(d)[1] === CHONG(gz[1]))!;
  const near = [0, 12, 24].map((n) => addDays(first, n));
  return { near, heavy: all.filter((d) => d >= today).sort().slice(0, 3), both: near.filter((d) => gzs.has(dayGz(d))), n: all.length, left: all.filter((d) => d >= today && !near.includes(d)).length };
}

function peopleOf(j: Jia, today: string): Person[] {
  const [a, b] = jiaNames(j);
  const all: Person[] = [
    { name: a, birth: j.birth, time: j.time, tz: j.tz, sex: j.single ? j.sex : j.yet ? undefined /* 没选自己是哪一方：不替人选（盲审六 x60f-4） */ : '男' },
    ...(j.single ? [] : [{ name: b, birth: j.nvBirth, time: j.nvTime, tz: j.nvTz, sex: j.yet ? undefined : '女' as const }]),
    ...bornKids(j, today).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today).map((k) => ({ name: k.name || '孩子', birth: k.birth, time: k.time, sex: k.sex })),
    ...(j.elders ?? []).filter((e) => e.year >= 1901).map((e) => ({ name: elderName(e, j.elders!), ...(elderBorn(e) ? { birth: elderBorn(e) } : { year: e.year }), sex: sexOf(elderName(e, j.elders!)) })),
  ];
  return all.filter((p) => p.birth || p.year);
}
/** 是「我家」里已婚的那两位，或填在长辈里的（爸妈、奶奶）。 */
export const isMarried = (j: Jia, f: { who: string; birth: string; byear: string }) => (!j.single && !j.engaged && jiaNames(j).includes(f.who) && [j.birth, j.nvBirth].includes(f.birth || undefined)) || ((j.elders ?? []).some((e) => (f.birth ? elderBorn(e) === f.birth : e.year === Number(f.byear)) && elderName(e, j.elders!) === f.who));
const formOf = (p: Person | undefined, year: string): F => ({ who: p?.name ?? '', birth: p?.birth ?? '', time: p?.time ?? '', tz: p?.tz, byear: p?.year ? String(p.year) : '', sex: p?.sex ?? '', year });

export default function BenmingTool() {
  const now = nowParts();
  const [jia] = useJia();
  const people = peopleOf(jia, now.date);
  // 第八轮 P10（k21-B4）：「我家」以妻子为主的，先填妻子
  const lead = (!jia.single && wifeLead(jia) && people.find((p) => p.name === jiaNames(jia)[1] && p.birth === jia.nvBirth)) || people[0] || (lastBirth('me') && { ...lastBirth('me')!, sex: lastBirth('me')!.sex || undefined, name: '' });
  // 第十轮 p09-9 p12-10 p36-8 p30-6：12 月起这一年只剩几天，默认看明年
  const blank = formOf(lead, String(Number(now.date.slice(0, 4)) + (now.date.slice(5, 7) === '12' ? 1 : 0)));
  const saved = useSaved<F>();
  const asked = /[?&]y=(\d{4})/.exec(location.hash)?.[1]; // 从搜索「属猴今年运气」过来的，看问的那一年（盲审三 t27m-6）
  const [form, setForm] = useDraft<F>('benming', saved ?? blank, JSON.stringify([jia.name, lead]), asked ? { year: asked } : undefined);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<{ r: Benming; gz: string; one: Jia } | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  /** 立春那天生的，没填几点，属哪个还定不下来。 */
  const noHour = (f: F) => isLichunDay(f.birth) && !f.time;
  const gzNow = form.birth ? yearGz(...toBeijing(form.birth, form.time, form.tz)) : /^\d{4}$/.test(form.byear) && Number(form.byear) >= 1901 && Number(form.byear) <= Number(now.date.slice(0, 4)) /* 不收的年份不写属相（x37m-L1） */ ? gzOfYear(Number(form.byear)) : undefined;
  const run = useRun([calc], (form: F) => {
    const y = Number(form.year);
    const by = Number(form.byear);
    const why: [string, string] | null = !form.birth && !form.byear ? ['birth', '先填生日；不知道的，只填出生年也行。']
      : form.birth && (form.birth < '1901-01-01' || form.birth > now.date || !gzNow) ? ['birth', '生日请填1901年到今天之间的日子。']
      : !form.birth && (!Number.isInteger(by) || by < 1901 || by > Number(now.date.slice(0, 4))) ? ['byear', '出生年请填1901年到今年之间的年份。']
      : !Number.isInteger(y) || y < 1902 || y > 2098 ? ['year', '看哪一年：请填 1902 到 2098 之间的年份。']
      : y < Number((form.birth || form.byear).slice(0, 4)) ? ['year', '看的年份不能早于出生那一年。']
      : null;
    if (why) {
      setRes(null);
      return fail(...why);
    }
    ok();
    setRan(form);
    noteBirth(form);
    const gz = gzNow!;
    const lunarYear = form.birth ? calc.now!.Solar.fromYmd(...(form.birth.split('-').map(Number) as [number, number, number])).getLunar().getYear() : by;
    const one: Jia = form.birth ? { single: true, birth: form.birth, time: form.time || undefined, tz: form.tz || undefined, nanName: '你' } : { single: true, elders: [{ name: '你', year: by }] };
    setRes({ r: calc.now!.benming(gz, y, lunarYear, form.sex || undefined), gz, one });
  });
  useReplay(() => run(form));
  const r = res?.r;
  const who = ran?.who || '你';
  const zhi = r?.yearGz[1] ?? '';
  const heavy = res && r ? fanTaisui(res.one, zhi, now.date) : [];
  const light = res && r ? taisuiLight(res.one, zhi, now.date) : [];
  return (
    <div className="dj-tool">
      <Form
        title="生日和要看的年份" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="看本命"
        onRun={() => run(form)}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={r && ran && [ran.who && ran.who !== '你' && ran.who /* 大字写着「丈夫」，这一行也说是谁（084） */, ran.birth ? yearSum(ran.birth, ran.time, ran.tz) : `${ran.byear}年出生`, ran.sex, `看${ran.year}年`].filter(Boolean).join('，')}
        note={onlyHere()} /* 第十轮复测 p32-5：挪到按钮下面，按钮进首屏 */
      >
        {(people.length > 1 || (people.length === 1 && form.who !== people[0].name)) && (
          // 设计复审 g5-6：「看谁：」原是行内带冒号的细字，改成和别的字段一样标签在上、粗体（写法同神诞的「查什么」）
          <div className="alm-place-pick sd-pick pro-wide bm-who" role="group" aria-labelledby="bm-who">
            <span id="bm-who">看谁</span>
            {people.map((p) => <button key={p.name} type="button" aria-pressed={form.who === p.name} onClick={() => setForm(formOf(p, form.year))}>{p.name}</button>)}
          </div>
        )}
        <Bad at={at('birth')}><BirthInput label="生日" value={form.birth} onChange={(v) => set({ birth: v, who: '', ...bornOf(jia, v) })} extra={form.birth && gzNow && !noHour(form) ? `，${shu(gzNow)}${otherYear(form.birth, gzNow) ? `（${lichunSay(form.birth, gzNow, otherYear(form.birth, gzNow)!)}）` : ''}` : ''} /></Bad>
        <BornAt who={form.who || '你'} birth={form.birth} time={form.time} tz={form.tz} set={set} />
        {/* 设计复审 g5：填了生日就不再摆「只知道出生年」 */}
        {!form.birth && <details className="dj-about pro-wide" open={!!form.byear || !!at('byear') || undefined}><summary><span className="tw">{/* summary 是 flex：两块得包成一项，才在逗号后折行、不各占一格撑出去 */}<span className="alm-nw">不知道生日，</span><span className="alm-nw">只填出生年</span></span></summary><Bad at={at('byear')}><label>出生年（公历）<Hint>按这一年立春后出生算；一月、二月初出生的，属相可能要往前算一年，能填生日最好。</Hint>
          <input inputMode="numeric" maxLength={4} placeholder="如：1985" value={form.byear} onChange={(e) => set({ byear: e.target.value.replace(/\D/g, ''), who: '' })} />
          {gzNow && <small className="alm-jia-small alm-zhdate">{tidy(`即 ${gzNow}年，${shu(gzNow)}`)}</small> /* 第九轮 iOS 终版：没填不留空行 */}
        </label></Bad></details>}
        {/* 第十轮复测 p06-N5 p22-N4：性别就在按钮上面问，两个大按钮；不选也照出结果，只是值年星那行空着 */}
        <div className="dj-2col pro-wide">
          <Bad at={at('year')}><label>看哪一年<input inputMode="numeric" maxLength={4} value={form.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, '') })} /></label></Bad>
          <div className="alm-place-pick sd-pick bm-sex" role="group" aria-labelledby="bm-sex">
            <span id="bm-sex">性别</span>
            {(['男', '女'] as const).map((s) => <button key={s} type="button" aria-pressed={form.sex === s} onClick={() => set({ sex: s }) /* r24-8：再点一下不取消 */}>{s}</button>)}
          </div>
        </div>
      </Form>
      <Live say={r ? '本命与流年已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result bm-result">
        {r && res && ran && (() => {
          const ts = heavy[0]?.kind;
          const cd = carefulDays(res.gz, r, now.date), { both, n: worstN } = cd;
          // 那天定了看病、手术的不点名：手术听医院的，不叫人对着那天发慌（盲审四 v10f-3）
          const yi = new Set(comingDates('').filter((x) => x.event === 'qiuyi').map((x) => x.date)), [near, worst] = [cd.near, cd.heavy].map((l) => l.filter((d) => !yi.has(d))), soon = [...new Set([...near, ...worst])].sort(), more = worst.filter((d) => !near.includes(d));
          const far = r.from > addDays(now.date, 70); // 和 carefulDays 同一条线
          const zhenGong = new Set(r.zhen.map((z) => z.gong));
          const noDig = fangShort(r.nianDe);
          // 立春前的几天已在下一个公历年，带上年份
          const ymd = (d: string) => (d.slice(0, 4) === String(r.year) ? md(d) : `${Number(d.slice(0, 4))}年${md(d)}`);
          const oy = otherYear(ran.birth, res.gz);
          // D-0047 第 54 条：农历生年（虚岁、正月初一算属什么）照填的那个公历日查，不按出生地换北京时间；属相按立春那一刻仍是全站的口径。海外出生的说一句
          const ageNote = ran.tz ? '（农历生年照填的出生那天查，不换成北京时间）' : '';
          const alt: Jia | undefined = oy ? { single: true, elders: [{ name: '你', year: oy }] } : undefined;
          const altSay = noHour(ran) ? `${who}生在立春那天，几点出生决定${shu(yearGz(ran.birth, '00:00')!)}还是${shu(yearGz(ran.birth, '23:59')!)}；没填时刻，先按${shu(res.gz)}看。` : !alt ? '' : `${who}在${lichunSay(ran.birth, res.gz, oy!)}。这一页照老黄历按${shu(res.gz)}看；按${shu(gzOfYear(oy!))}看，这一年${fanTaisui(alt, zhi, now.date).length ? '犯太岁' : taisuiLight(alt, zhi, now.date).length ? LIGHT_SAY : '不犯太岁'}。`;
          const bjSay = beijingSay(who, ran.birth, ran.time, ran.tz), past = r.to < now.date;
          const adult = r.age === null || (r.age > 19 && r.age < 80), kid = r.age !== null && r.age <= 19;
          // 「我家」里已婚的那两位、填在长辈里的，不说「想结婚的」
          const wed = adult && !past /* 过完了的年份不劝人挑日子（盲审七 y28f-6） */ && !isMarried(jia, ran) && !(jia.single && ran.birth && ran.birth === jia.birth) /* 说了自己「一个人」的，不拿结婚当一栏（盲审七 y52m-5） */;
          // 孩子、八十以上的老人：「办婚事的」那几句不说（书上是对成年人说的；折叠里引书的原话照留）
          const life = (r.star ? calc.now!.lifeOf(r.star.name, ran.sex) : []).filter(([k]) => adult || (k !== '感情' && !(kid && k === '钱'))).map(([k, v]) => [k !== '工作' || adult ? k : kid ? '读书、和同学' : '和人来往', adult ? v : kid && KID[v] ? KID[v] : OLD[v] ?? v] as [string, string]).filter(([, v]) => v).map(([k, v]) => [k === '整年' ? '值年星' /* 和上面「太岁」是两套说法，不叫「整年」（盲审六 x28m-7） */ : k, k === '身体' ? `${v}；没有医学依据，不舒服看医生` : v] as [string, string]);
          // 第三十批：孩子、八十以上的老人不提「结婚」
          const big = wed ? '搬家、动工、结婚' : '搬家、动工';
          const bigOf = who === '你' ? big : adult ? `${who}要办的${big}` : `家里${big}`; // 孩子、老人不自己搬家动工（「小明要办的搬家」）
          // 家里的人照「我家」；手填的、只填了年份的带过去（年份按年中算，出生年一样）
          const told: Jia = ran.birth && [jia.birth, jia.nvBirth].includes(ran.birth) ? jia : { ...res.one, elders: undefined, birth: ran.birth || `${ran.byear}-07-01`, ...(ran.sex ? { sex: ran.sex } : {}) };
          const wedM = r.from.slice(0, 7) > now.date.slice(0, 7) ? r.from.slice(0, 7) : now.date.slice(0, 7);
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={ts || light.length /* 第十轮 p32-8：较轻的也不用绿边 */ ? 'ping' : 'ji'}
                head={ts === '值' ? `${r.year}年是${who}的本命年` : `${r.year}年：${who}${ts === '冲' ? '冲太岁' : light.length ? LIGHT_SAY : '不犯太岁'}`} /* 第十轮 p13-10：「值计都」没人看得懂，星名放到下面那一行 */
                say={`${ts ? '老说法里这一年做事宜稳当些，别的照常。' : light.length ? '不用怕，比本命年、冲太岁轻得多，照常过。' : '太岁这一年不用担心，照常过就好。'}`}
                rows={[
                  ['太岁', ts ? tidy(ts === '值' ? `${shu(res.gz)}的人逢${shu(r.yearGz)}年，也叫「值太岁」` : `${shu(res.gz)}和${shu(r.yearGz)}年正好相冲`) : light.length ? <>轻微不合<small>{tidy(`${shu(res.gz)}和${shu(r.yearGz)}年民间算「相${light[0].kind}」（也叫${light[0].kind}太岁），比值太岁、冲太岁轻`) /* 第八轮 P10（k22 x6）：和今日页同一说法 */}</small></> : <>不犯<small>{tidy('不值、不冲，也不刑、害、破')}</small></>],
                  ['老书说这一年' /* 身体、财运不当事实说（盲审六 x60f-3） */, r.star ? <>{life.map(([k, v]) => <span key={k} style={{ display: 'block' }}>{tidy(`${k}：${v}`)}</span>)}<small>{tidy(`这是《玉匣记》的说法，和太岁无关，看这年值年的星：${starSay(r.star.name)}（九颗星轮着值年${oy ? `；这一格按岁数排，岁数从正月初一算，虚岁 ${r.age}` : ''}）`)}</small></> : !ran.sex ? <><span className="alm-place-pick sd-pick bm-sex">{(['男', '女'] as const).map((s) => <button key={s} type="button" onClick={() => { const f = { ...ran, sex: s }; setForm(f); run(f); } /* 第十一轮 p04-N7：漏选男女的在结果里直接点，不拦（第十轮 p06-N5），也不用回到表单再算一次 */}>{s}</button>)}</span><small>{tidy('点一下，多看这一年要留意什么')}</small></> : <>书里没说<small>{tidy(r.age !== null && r.age < 11 ? '值年星从 11 岁起排' : '值年星排到 99 岁')}</small></>],
                  ...(wed ? [['想结婚的', <>可以办，挑好日子就行<small>{tidy(`${ts === '冲' ? '老说法里冲太岁的年份可以缓一缓，介意的往后放一年；' : ''}${r.star && calc.now!.WED_NOTE[r.star.name] ? `${calc.now!.WED_NOTE[r.star.name]}；` : ''}避开下面几天，`)}<PickLink id="benming" from="本命与流年" told={told} className="dj-inline" href={`#/pick?e=jiaqu&m=${wedM}`}>{withGo('去挑结婚的日子')}</PickLink></small></>] as [string, ReactNode]] : []),
                  // 第八轮 P10（z1-B5）：天克地冲正、反两种各 60 天轮一次，合在一起不是每 60 天一次
                  ['大事避开的日子', !soon.length ? `${r.year}年已经过完了` : <><span style={{ display: 'block' }}>{tidy(`${far ? '这一年头三天' : '最近的'}：${near.map((d) => `${ymd(d)}${both.includes(d) ? '（最正）' : ''}`).join('、')}`)}</span>{(!worst.length || more.length > 0) /* 上一行标过「最正」的不再列一遍（x14f-4） */ && <span style={{ display: 'block' }}>{tidy(more.length ? `${both.some((d) => d < r.from) ? '立春以后' : ''}冲得最正的${more.length < worst.length ? '还有' : ''}：${more.map(ymd).join('、')}` : `冲得最正的几天，${r.year}年的都过了`)}</span>}<small>{tidy(`每 12 天有一天冲${who}的属相；冲得最正的是连天干也冲的，${r.year}年立春起一整年有 ${worstN} 天。${bigOf}避开，平常照过；看病、手术听医院的，照常去`)}</small><CalendarButton label="这几天加到日历" says={`放进日历的是上面这 ${soon.length} 天${((sp) => `，另加一条${ymd(sp.date)}立春的：新一年犯不犯太岁`)(calc.now!.springOf(res.gz[1], calc.now!.springYear(now.date), who))}。`} name={`${who === '你' ? '' : who}小心的日子`} days={() => { const url = (d: string) => `${shareBase()}#/today?d=${d}&sx=${encodeURIComponent(res.gz[1])}${who === '你' ? '' : `&ren=${encodeURIComponent(who)}`}&from=cal`, sp = calc.now!.springOf(res.gz[1], calc.now!.springYear(now.date), who); return [...soon.map((d) => ({ title: `小心的日子：${who === '你' ? '' : adult ? who : '家里'}别办${big}`, date: d, note: `这天冲${who}（属${animalOf(res.gz)}）。`, url: url(d) })), { title: sp.title, date: sp.date, note: sp.note, morning: true as const, url: url(sp.date) }]; }} /></>],
                ]}
              />
              {bjSay && <p className="dj-scope">{tidyUser(bjSay)}</p>}
              {altSay && <p className="dj-scope">{tidyUser(altSay)}</p>}
              <SaveBirth me={ran} />
              {!past && <Todo
                items={[
                  tidy(`${big}这类大事，避开上面列的日子；哪天好，去「选日子」挑。`),
                  tidy('家里要挖地、大修的，才看下面「要动土大修的：家里哪边先别动」；租房、不装修的不用看。'),
                  ...(ts ? [tidy('犯太岁的，老习俗是年初去庙里拜太岁，求个心安。')] : r.star ? [tidy('值年星可以照老规矩点灯祈福，做法在下面。')] : []), // 设计复审 g5-21：不引用控件名「展开」
                ]}
              />}
              <ShareBar tool="本命与流年" path="benming" big={ts === '值' ? `${r.year}年是${who === '你' ? '我' : who}的本命年` : `${r.year}年：${who === '你' ? '我' : who}${ts === '冲' ? '冲太岁' : light.length ? LIGHT_SAY : '不犯太岁'}`} lines={[...life.map(([k, v]) => `${k}：${v}`), ...(soon.length ? [`大事避开的日子：${(near.length ? near : worst).map((d) => `${ymd(d)}${both.includes(d) ? '（最正）' : ''}`).join('、')}${near.length && more.length ? `，冲得最正的还有${more.map(ymd).join('、')}${cd.left > more.length ? `等 ${cd.left} 天` : ''}` : ''}` /* 从最近的列起，说清还有几天、头几天是哪天（盲审五 w48m-4、盲审六 x48m-6） */] : [])]} />
              <div className="dj-save no-print"><MonthlyCal z={res.gz[1]} who={who} born={ran} says={`往后 12 个月，每月 1 号晚上说一声：哪天冲${who}，想办事挑哪天${ran.birth ? `，都照${who === '你' ? '这个' : `${who}的`}生日算` : ''}。`} /></div>
              <More title="要动土大修的：家里哪边先别动">
                <p>{tidy([`${r.year}年${r.nianDe === '中' ? '房子正中这一处' : `家里${noDig}这一边`}别大修、别动土${r.nianDe === '中' ? '' : '；房子朝着这一边无妨'}。别的方位动工前，先到`, <a key="x" className="dj-inline" href="#/tuisuan/xiufang">修房动土方位</a>, `看这一年能不能动（这张图只看${who}的出生年）。`])}</p>
                <Plan8 year={r.year} who={who} spot={(g) => (g === r.nianDe ? { tone: 'xiong', tag: '别动土' } : zhenGong.has(g) ? { tone: 'ji', tag: '吉星到' } : undefined)} />
              </More>
              <More title="各部古书怎么说太岁、值年星">
                <p>{tidy(`${who}：${res.gz}年生，${shu(res.gz)}。${r.year}年（${r.yearGz}年）从${md(r.from)}立春起，到${Number(r.to.slice(0, 4))}年${md(r.to)}。`)}</p>
                <h4>太岁</h4>
                <p>{tidy(`${r.yearGz}年的太岁在${zhi}（${shu(r.yearGz)}），就是这一年的年支。属相和它相同叫值太岁（本命年），正相对叫冲太岁，是犯太岁里较重的；民间另说相刑、相害、相破，比这两种轻。`)}</p>
                {(heavy.length > 0 || light.length > 0) && <p>{tidy('《永吉通书》讲动土起房、下葬的选年：太岁和当家人生年相刑、相冲、相破、相害，叫「战斗太岁」，书说不宜用。平常过日子，民间多是这一年做事稳当些，拜一拜太岁，求个心安。')}</p>}
                <h4>值年星</h4>
                {r.star ? (
                  <>
                    <p>{tidy(`《玉匣记》说人从 11 岁起每年由九颗星之一「值年」，男女排法不同，九年一轮。${oy ? '书上只按岁数排，没说哪天换岁；这里照平常说的虚岁，正月初一长一岁。' : ''}${r.year}年${who}虚岁 ${r.age}${ageNote}，${ran.sex}命值「${starSay(r.star.name)}」。${/书上/.test(r.star.say) ? '' : '书上说：'}${adult ? r.star.say : noWed(r.star.say)}`)}</p>
                    {r.star.yuan && <p>{tidy(`原话：「${adult ? r.star.yuan : r.star.yuan.replace(/，婚姻嫁娶.*$/, '')}」。`) /* 孩子、八十以上的老人：说婚事的那半句不引 */}</p>}
                    <p>{tidy(`燃灯祈福的老规矩：每月农历${r.star.day}这颗星下界，用${r.star.paper}纸写牌位，点灯 ${r.star.lamps} 盏，朝${r.star.face}拜。是旧时民俗，图个心安就好。`)}</p>
                  </>
                ) : (
                  <p>{tidy(!ran.sex ? '选了性别才能排值年星（男女排法不同）。' : `${r.year}年${who}虚岁 ${r.age}${ageNote}；《玉匣记》的值年星从 11 岁排到 99 岁。`)}</p>
                )}
              </More>
              <More title="每个月别动土的方位">
                {/* 两段长文照常折行（只收标点）：引号、书名都不拆的话，右边一行长一行短（f33-23） */}
                <p>{prose(`把这一年的干支${r.yearGz}放在房子正中，按九宫的次序逐格往八方数，这叫「飞宫」，数到${who}的生年${res.gz}落在${fang(r.nianDe)}。书上说这一年这一处不宜动土修造，叫「年的」（本命的煞）。${r.nianDe === '中' ? '' /* 正中没有朝和靠 */ : '《造命宗镜集》说这一方「可向不可坐」：房子朝着它还可以，背靠它不宜；《永吉通书》说法相同。'}`)}</p>
                <p>{prose(`各月：《造命宗镜集》用这个月的干支同样数一遍，本命落的那一方这个月不宜修（比年的轻）；《永吉通书》看这个月飞到年的那一方的干支，它的五行（纳音）克${who}的生年，这个月修那一方更要避开。`)}</p>
                {r.months.some((m) => m.yongji.ke) && <p>{tidy(`${noDig}更要避开的月份（《永吉通书》）：${r.months.filter((m) => m.yongji.ke).map((m) => m.name).join('、')}。`)}</p>}
                <p>{tidy('各月别修哪边（《造命宗镜集》）：')}</p>
                <div className="dj-table is-short1">
                  <table>
                    <thead><tr><th>月份</th><th>这个月别修</th></tr></thead>
                    <tbody>
                      {r.months.map((m) => <tr key={m.gz}><td><span className="bm-m">{m.name}</span><small>{tidy([m.jie, "起"])}</small></td><td>{tidy(fangShort(m.zongjing))}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="吉星这一年、每月到哪">
                <p>{tidy(`按${who}的生年天干推出带干支的禄（福禄）、马（奔走）、贵人（贵人相助，每人有两位，各看各的），再用这一年、各月的干支放在正中飞，看落到哪一方。《协纪辨方书》说这几颗星飞到房子坐向的那一方，动土、下葬、安床、入宅都吉。`)}</p>
                <ul className="dj-list">
                  {r.zhen.map((z, i) => <li key={i}>{tidy(`${z.name}（${z.gz}）到${fang(z.gong)}。${z.gong === r.nianDe && z.gong !== '中' ? '这一年这边又是别动土的一方，以别动土为准。' : ''}`) /* 上面说别动土、这里说动土吉（盲审七 y49m-5） */}</li>)}
                </ul>
                <div className="dj-table is-short1 is-even">{/* 首列不折行：超大字下原来折成「十一／月／大雪／起」 */}
                  <table>
                    <thead><tr><th>月份</th>{r.zhen.map((z, i) => <th key={i}>{tidy(z.name)}<br /><small>{tidy(z.gz)}</small></th>)}</tr></thead>
                    <tbody>
                      {r.months.map((m) => <tr key={m.gz}><td>{m.name}<br /><small>{tidy([m.jie, "起"])}</small></td>{m.zhen.map((g, i) => <td key={i}>{tidy(fangShort(g))}</td>)}</tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="冲得最正的和本命日，全年在哪天">{/* 原来叫「全部要避开」，每 12 天一次的没列（盲审七 y49m-6） */}
                <p>{tidy(`这一年里（立春到下一年立春前），干支和${who}的生年相同或冲得最正的几种日子，每 60 天轮一次${r.jiri.some((j) => j.dates.some((d) => d < now.date)) ? '；过了的不列' : ''}。每 12 天一次冲属相的不在这里，看上面「大事避开的日子」：`)}</p>
                {/* 第三十批：原来一条里日期、名目、说明挤成一段；改成小标题＋说明＋日期，和上面「太岁、值年星」同一种写法 */}
                {r.jiri.map((j) => <Fragment key={j.kind}><h4>{tidy(`${j.gz}日（${j.kind.replace('（反）', '')}）`)}</h4><p>{tidy(JIRI_SAY(who)[j.kind])}</p><p>{tidy(((ds) => (ds.length ? `${ds.map(ymd).join('、')}。` : '这一年的都过了。'))(j.dates.filter((d) => d >= now.date)))}</p></Fragment>)}
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
