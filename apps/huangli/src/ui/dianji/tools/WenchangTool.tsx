/**
 * 推算「文昌位与考试」：学生生日（可从「我家」孩子带入）、考试日子（可空）→ 各书文昌方位、文昌日时、科名山、土曲星、官国星。逻辑在 domain/wenchang.ts。
 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { mainZhi, nextZhiDays, wenchang, type Wenchang } from '../../../domain/wenchang';
import { Answer, Basis, More, Todo } from '../answer';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { isLichunDay, useJia, yearGz } from '../../../services/jia';
import { Bad, Form, Live, Spend, ZHI_HOUR, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';
import { DateBox } from '../../DateBox';

type F = { who: string; birth: string; time: string; exam: string };
const dirOf = (s: string) => ((d) => (d.length === 1 ? `正${d}` : d))(menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir); // 推算 C8：单字方向写「正南」，和其他几项一致
const zhiSay = (zs: string) => [...zs].map((z) => `${z}位（${dirOf(z)}）`).join('、');
const md = (d: string, year: string) => `${d.startsWith(year) ? '' : d.slice(0, 4) + '年'}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 日期尽量不在中间断行：只在标点和 <wbr /> 处换行，实在放不下（特大字号）才断开。 */
const Keep = ({ children }: { children: ReactNode }) => <span style={{ wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{children}</span>;

export default function WenchangTool() {
  const [now] = useState(nowParts);
  const [jia] = useJia();
  const kids = (jia.kids ?? []).filter((k) => k.birth && k.birth <= now.date);
  const k0 = kids.length === 1 ? kids[0] : undefined;
  const [form, setForm] = useDraft<F>('wenchang', useSaved<F>() ?? { who: k0?.name ?? '', birth: k0?.birth ?? '', time: k0?.time ?? '', exam: '' }, JSON.stringify(kids));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Wenchang | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.birth || form.birth < '1901-01-01' || form.birth > now.date) {
      setRes(null);
      return fail('birth', !form.birth ? '请先填学生的生日。' : form.birth > now.date ? '生日不能晚于今天，请再看一下。' : `生日请选 ${RANGE_SAY}。`);
    }
    if (form.exam && (form.exam < '1901-01-01' || form.exam > '2099-12-31')) {
      setRes(null);
      return fail('exam', `考试日子请选 ${RANGE_SAY}。`);
    }
    ok();
    setRan(form);
    setRes(wenchang(yearGz(form.birth, form.time)!, now.date, form.exam || undefined));
  };
  useReplay(run);
  const who = ran?.who || '学生';
  return (
    <div className="dj-tool">
      <Form
        title="学生与考试"
        runLabel="看文昌"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="填学生的生日（「我家」里填了孩子的可以直接点），看书桌放哪一边、哪几天哪个钟点有好兆头；填了考试日子，顺便看看那天。"
        note="文昌位按学生出生那年定，立春前出生的算上一年。"
      >
        {kids.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪个孩子：
            {kids.map((k) => <button key={k.name + k.birth} type="button" aria-pressed={form.who === k.name && form.birth === k.birth} onClick={() => set({ who: k.name, birth: k.birth, time: k.time ?? '' })}>{k.name}</button>)}
          </p>
        )}
        <Bad at={at('birth')}><label>学生生日（公历）<DateBox type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value, who: '', time: '' })} /><ZhDate value={form.birth} /></label></Bad>
        <Bad at={at('exam')}><label>考试日子（选填）<DateBox type="date" value={form.exam} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ exam: e.target.value })} /><ZhDate value={form.exam} /></label></Bad>
      </Form>
      <Live say={res ? '文昌方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const m = mainZhi(res);
          const days = nextZhiDays(m.zhi, now.date);
          const year = now.date.slice(0, 4);
          const exam = res.exam;
          const examOk = !!exam && exam.dayGz[1] === m.zhi;
          // 第八轮 P8（n2-B2 x5-B4）：文昌时辰落在夜里（亥、子、丑、寅，21 点到早 5 点）的，直说用不上，白天按日子办
          const night = '亥子丑寅'.includes(m.zhi);
          // 第八轮 P8（k16-B3 z1-T4）：不是从「我家」点的孩子、生日在 18 年前的，是考生自己，不叫「孩子」
          const adult = !ran.who && ran.birth <= `${Number(now.date.slice(0, 4)) - 18}${now.date.slice(4)}`;
          const kidWord = adult ? '考生' : '孩子';
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              {isLichunDay(ran.birth) && !ran.time && <p className="dj-scope">{tidy(`${who}生在立春那天，属相要看几点出生，现按立春后算；在「我家」填上出生时刻会更准。`)}</p>}
              <Answer
                tone="ji"
                head={`${ran.who ? `${ran.who}的` : ''}文昌位：${dirOf(m.zhi)}`}
                say={tidy(`老书说文昌星管读书、考试，方位按${kidWord}出生那年定，罗盘上叫「${m.zhi}」位。`)}
                rows={[
                  ['挑日子', <><Keep>{days.map((date, i) => (i && date.slice(0, 4) === days[i - 1].slice(0, 4) ? (date.slice(5, 7) === days[i - 1].slice(5, 7) ? `${Number(date.slice(8))}日` : md(date, date.slice(0, 4))) : md(date, year))).map((x, i) => (i && days[i].slice(0, 4) !== days[i - 1].slice(0, 4) ? `；${x}` : i ? `、${x}` : x)).join('')}</Keep>{/* 设计复审 g5-34：跨年时按年份分组「12月22日；2027年1月3日、15日」，不是第一个不写年、后两个写 */}<small>{tidy(`逢「${m.zhi}」的日子，12 天一次`)}</small></>],
                  ['挑时辰', night ? <>{`${ZHI_HOUR[m.zhi]}（${m.zhi}时）`}<small>{tidy('这个时辰在夜里，一般用不上；白天按上面的日子办就行')}</small></> : `${ZHI_HOUR[m.zhi]}（${m.zhi}时）`],
                  ...(exam ? [['考试那天', examOk ? <>{`${md(exam.date, year)}正是文昌日`}<small>{tidy(`逢「${m.zhi}」的好兆头日子，安心去考`)}</small></> : <>{`${md(exam.date, year)}是平常日子`}<small>{tidy("不是文昌日也不要紧，照常发挥就好")}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(`站在家里或${adult ? '自己' : '孩子'}房间正中，用手机指南针找到${dirOf(m.zhi)}边，书桌放在那一边。`),
                  tidy(`开学报到、拜师、第一次上课、报名这类能自己定时间的事，挑上面的日子${night ? '，白天照常的时间去办' : `，${ZHI_HOUR[m.zhi]}去办`}。`),
                  '考试、上课的时间是学校定的，改不了也没关系。',
                ]}
              />
              <More title={m.others.length ? '各部古书怎么说（有一处不同）' : '各部古书怎么说'}>
                <ul className="dj-list">
                  {res.wenchang.map((x) => <li key={x.zhis}>{tidy(`${x.books.join('')}：${zhiSay(x.zhis)}`)}</li>)}
                </ul>
                {m.others.length > 0 && <p>{tidy(`${m.others.map((o) => zhiSay(o.zhi)).join('、')}也有书说是文昌位，放那边也行。`)}</p>}
              </More>
              <More title="另外几种老说法（一般用不上）">
                <p>{tidy(`这几样是旧时修房子、动土时才用的：在这一方修整，说是有利功名。现在一般不必照做，了解一下就好。`)}</p>
                <h4>科名山</h4>
                <p>{tidy(`《永宁通书》：出生年天干「${res.gan}」属${res.keming}，属${res.keming}的方位就是科名山。`)}</p>
                <h4>土曲星、官国星</h4>
                <p>{tidy(`${exam ? '考试那年' : '今年'}土曲星在${zhiSay(res.tuqu.year)}、官国星在${zhiSay(res.guanguo.year)}；${exam ? '考试那个月' : '这个月'}土曲星在${zhiSay(res.tuqu.month)}、官国星在${zhiSay(res.guanguo.month)}。每年每月都换地方。`)}</p>
              </More>
              <Basis>{tidy('出处：《永宁通书》《协纪辨方书》《鳌头通书》《永吉通书》《选择求真》。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
