/**
 * 推算「文昌位与考试」：学生生日（可从「我家」孩子带入）、考试日子（可空）→ 各书文昌方位、文昌日时、科名山、土曲星、官国星。逻辑在 domain/wenchang.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { allZhis, wenchang, type Wenchang } from '../../../domain/wenchang';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { isLichunDay, LICHUN_NOTE, useJia, yearGz } from '../../../services/jia';
import { Bad, Form, Live, Spend, ZHI_HOUR, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { who: string; birth: string; time: string; exam: string };
const dirOf = (s: string) => menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir;
const zhiSay = (zs: string) => [...zs].map((z) => `${z}位（${dirOf(z)}）`).join('、');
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
        note="文昌按出生那年的年干排；各书的表有几处不同，并列写出。书上另有「魁星」要按当天日月五星值日来推，这里不算。"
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
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${who}生于${cn(ran.birth)}，出生那年年干是「${res.gan}」。`)}</p>

            <h3 className="dj-h">文昌方位</h3>
            <p className="dj-lead">{tidy('文昌是主读书、功名的吉星。书上说求学的人修整、布置文昌所在的那一方，或挑逢这个地支的日子、时辰用事，有好处。')}</p>
            <ul className="dj-list">
              {res.wenchang.map((x) => <li key={x.zhis}>{tidy(`${x.books.join('')}：${zhiSay(x.zhis)}。`)}</li>)}
            </ul>
            <p className="pro-why">{tidy(`《永宁通书》明说按本人出生年的年干排；《协纪辨方书》《鳌头通书》《永吉通书》列的是同一张表，但用来看某一年哪一方吉（按那一年的年干），《选择求真》说是「禄前四位」。${res.wenchang.length > 1 ? '这个年干各书排得不一样，并列写出。' : ''}《协纪辨方书》还说这类星属于算命家的说法，官定的历书不用。`)}</p>

            <h3 className="dj-h">文昌日、文昌时</h3>
            <p className="dj-lead">{tidy(`逢${allZhis(res).join('、')}的日子是文昌日，这几个时辰是文昌时：`)}</p>
            <ul className="dj-list">
              {allZhis(res).map((z) => <li key={z}>{tidy(`${z}时（${ZHI_HOUR[z]}）：${res.wenchang.filter((x) => x.zhis.includes(z)).flatMap((x) => x.books).join('')}。`)}</li>)}
            </ul>
            {res.exam && (
              <p className="dj-lead">{tidy(res.exam.books.length
                ? `考试那天（${cn(res.exam.date)}，${res.exam.dayGz}日）是文昌日，按${res.exam.books.join('')}。考试时间一般改不了，这只作个心里参考。`
                : `考试那天（${cn(res.exam.date)}，${res.exam.dayGz}日）不是文昌日；考试日子改不了也不要紧，书上说的文昌时可作参考。`)}</p>
            )}

            <h3 className="dj-h">科名山</h3>
            <p className="dj-lead">{tidy(`《永宁通书》说：生年年干属什么五行，同五行的山就是科名山，求功名修这一方。年干「${res.gan}」属${res.keming}，科名山是属${res.keming}的山（书上没列是哪几座山）。`)}</p>

            <h3 className="dj-h">土曲星、官国星</h3>
            <p className="dj-lead">{tidy('这两颗星《永宁通书》说也宜求功名时修方；按年、按月各排一次，所在方位每年每月都换。')}</p>
            <ul className="dj-list">
              <li>{tidy(`${res.exam ? '考试那年' : '今年'}（${res.yearZhi}年）：土曲星在${zhiSay(res.tuqu.year)}，官国星在${zhiSay(res.guanguo.year)}。`)}</li>
              <li>{tidy(`${res.exam ? '考试那个月' : '这个月'}（按节气是${res.monthZhi}月）：土曲星在${zhiSay(res.tuqu.month)}，官国星在${zhiSay(res.guanguo.month)}。`)}</li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
