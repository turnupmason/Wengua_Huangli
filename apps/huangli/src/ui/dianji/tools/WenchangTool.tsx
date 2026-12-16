/**
 * 推算「文昌位与考试」：学生生日（可从「我家」孩子带入）、考试日子（可空）→ 各书文昌方位、文昌日时、科名山、土曲星、官国星。逻辑在 domain/wenchang.ts。
 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { mainZhi, nextZhiDays, wenchang, type Wenchang } from '../../../domain/wenchang';
import { Answer, Basis, More, Todo } from '../answer';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { isLichunDay, LICHUN_NOTE, useJia, yearGz } from '../../../services/jia';
import { Bad, Form, Live, Spend, ZHI_HOUR, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { who: string; birth: string; time: string; exam: string };
const dirOf = (s: string) => menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir;
const zhiSay = (zs: string) => [...zs].map((z) => `${z}位（${dirOf(z)}）`).join('、');
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const cn = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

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
        lead="填学生的生日（「我家」里填了孩子的可以直接点），看书上说的文昌方位、文昌日和文昌时；填了考试日子，再说那天是不是文昌日。"
        note="文昌位按孩子出生那年推出；几部书说法不同的，结果里先给多数书的说法，其余收在「展开」里。"
      >
        {kids.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪个孩子：
            {kids.map((k) => <button key={k.name + k.birth} type="button" aria-pressed={form.who === k.name && form.birth === k.birth} onClick={() => set({ who: k.name, birth: k.birth, time: k.time ?? '' })}>{k.name}</button>)}
          </p>
        )}
        <Bad at={at('birth')}><label>学生生日（公历）<input type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value, who: '', time: '' })} /><ZhDate value={form.birth} /></label></Bad>
        {isLichunDay(form.birth) && !form.time && <p className="dj-lead pro-wide">{tidy(LICHUN_NOTE('这位学生'))}</p>}
        <Bad at={at('exam')}><label>考试日子（可空）<input type="date" value={form.exam} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ exam: e.target.value })} /><ZhDate value={form.exam} /></label></Bad>
      </Form>
      <Live say={res ? '文昌方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const m = mainZhi(res);
          const days = nextZhiDays(m.zhi, now.date);
          const exam = res.exam;
          const examOk = !!exam && exam.dayGz[1] === m.zhi;
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone="ji"
                head={`${who}的文昌位：${dirOf(m.zhi)}`}
                say={tidy(`老书说，文昌星管读书、考试。${cn(ran.birth)}出生的孩子，文昌在家里的${dirOf(m.zhi)}边：书桌放在这一边，图个好兆头。`)}
                rows={[
                  ['书桌放哪', <>{`${dirOf(m.zhi)}边（罗盘上的「${m.zhi}」位）`}<small>站在房子或孩子房间的正中看</small></>],
                  ['挑日子', <>{days.map((d) => md(d)).join('、')}<small>{`逢「${m.zhi}」的日子，十二天一回`}</small></>],
                  ['挑时辰', `${ZHI_HOUR[m.zhi]}（${m.zhi}时）`],
                  ...(exam ? [['考试那天', examOk ? <>{`${md(exam.date)}正是文昌日`}<small>好兆头，安心去考</small></> : <>{`${md(exam.date)}不是文昌日`}<small>考试日子改不了，不必在意，照常发挥</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(`把书桌放在家里（或孩子房间里）的${dirOf(m.zhi)}边。`),
                  tidy(`开学报到、拜师、第一次上课、报名这类能自己定时间的事，挑上面的日子，${ZHI_HOUR[m.zhi]}去办。`),
                  '考试、上课的时间是学校定的，改不了也没关系；用功才是根本。',
                ]}
              />
              <More title={m.others.length ? '各部古书怎么说（有一处不同）' : '各部古书怎么说'}>
                <ul className="dj-list">
                  {res.wenchang.map((x) => <li key={x.zhis}>{tidy(`${x.books.join('')}：${zhiSay(x.zhis)}`)}</li>)}
                </ul>
                <p>{tidy(`上面结论取多数书的说法（${m.books.length} 部）。${m.others.length ? `${m.others.map((o) => `${o.books.join('')}另说${zhiSay(o.zhi)}`).join('；')}，想周全的，这一边也可以。` : ''}按出生那年的天干「${res.gan}」排。`)}</p>
              </More>
              <More title="另外几种求功名的方位（老说法，一般用不上）">
                <p>{tidy(`这几样是旧时修房子、动土时才用的：在这一方修整，说是有利功名。现在一般不必照做，了解一下就好。`)}</p>
                <h4>科名山</h4>
                <p>{tidy(`《永宁通书》：出生年天干「${res.gan}」属${res.keming}，属${res.keming}的方位就是科名山（书上没写具体是哪几个方位）。`)}</p>
                <h4>土曲星、官国星</h4>
                <p>{tidy(`${exam ? '考试那年' : '今年'}土曲星在${zhiSay(res.tuqu.year)}、官国星在${zhiSay(res.guanguo.year)}；${exam ? '考试那个月' : '这个月'}土曲星在${zhiSay(res.tuqu.month)}、官国星在${zhiSay(res.guanguo.month)}。每年每月都换地方。`)}</p>
              </More>
              <Basis>{tidy('出处：《永宁通书》《协纪辨方书》《鳌头通书》《永吉通书》《选择求真》。这些是旧时求功名的讲究，仅作文化参考；考得好靠平时用功和考前休息好。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
