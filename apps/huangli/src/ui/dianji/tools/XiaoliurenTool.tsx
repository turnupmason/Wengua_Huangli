/**
 * 推算「小六壬」：填公历日期、时刻（默认此刻），换成农历月日与时辰，掐指数六宫；结论在上，两部书原话与推算过程收起。逻辑在 domain/xiaoliuren.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { GONGS, MON_CN, dayCn, lunarOf, stepsSay, xiaoliuren, type Xlr } from '../../../domain/xiaoliuren';
import { Answer, Basis, More, TagTable, Todo, type Tone } from '../answer';
import { Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { date: string; time: string };

/** 六宫的白话：整体好坏，和常问的四件事各一句（据两书断语归纳；方位两书不同的取两书都提到的）。 */
const READ: Record<string, { tone: Tone; tag: string; head: string; ban: string; zhao: string; deng: string; cai: string }> = {
  大安: { tone: 'ji', tag: '吉', head: '平安顺当', ban: '顺当，可以去办', zhao: '没走远，就在附近找', deng: '还没动身，再等等', cai: '有望' },
  留连: { tone: 'ping', tag: '平', head: '事情要拖一拖', ban: '一时办不成，急不得', zhao: '往南边、东南边慢慢找', deng: '还没回来，要多等些时候', cai: '慢，一下子难到手' },
  速喜: { tone: 'ji', tag: '吉', head: '好消息很快就来', ban: '很快有好消息', zhao: '往南边、西南边找', deng: '有音信，快到了', cai: '往南边去求有财' },
  赤口: { tone: 'xiong', tag: '凶', head: '要防口角是非', ban: '容易起争执，说话和气些', zhao: '赶快去找，晚了难找', deng: '路上可能受惊，多联系', cai: '防为钱起争执，先缓一缓' },
  小吉: { tone: 'ji', tag: '吉', head: '六宫里最吉，诸事和顺', ban: '顺，好商量', zhao: '往西南边找', deng: '马上就到', cai: '买卖顺当' },
  空亡: { tone: 'xiong', tag: '凶', head: '事情难成，别抱太大指望', ban: '难长久，别抱太大指望', zhao: '不好找', deng: '音信少，路上要小心', cai: '难有收获' },
};

export default function XiaoliurenTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('xiaoliuren', useSaved<F>() ?? now);
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Xlr | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '请先选一个日期。');
    }
    ok();
    const l = lunarOf(form.date, okTime(form.time) ? form.time : now.time);
    setRan(form);
    setRes(xiaoliuren(l.month, l.day, l.zhi, l.leap));
  };
  useReplay(run);
  const g = res?.gong;
  return (
    <div className="dj-tool">
      <Form
        title="掐指一算"
        runLabel="起一课"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="心里想着要问的事，选日子和时刻（默认现在），点「起一课」。"
        note="夜里 23 点以后算子时，日子仍按当天。"
      >
        <Bad at={at('date')}><label>日期（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => setForm({ ...form, date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label>时刻<input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
        <BadTime t={form.time} />
      </Form>
      <Live say={g ? `落在${g.name}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && g && ran && (() => {
          const r = READ[g.name];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={r.tone}
                head={`${g.name}：${r.head}`}
                say={tidy(`农历${res.leap ? '闰' : ''}${MON_CN[res.month - 1]}月${dayCn(res.day)}、${res.zhi}时（${ZHI_HOUR[res.zhi]}）起的这一课，落在「${g.name}」，是${r.tag === '平' ? '不好不坏' : r.tag === '吉' ? '吉' : '不太好'}的一宫。常问的几件事：`)}
                rows={[
                  ['办事', r.ban],
                  ['找东西', r.zhao],
                  ['等人', r.deng],
                  ['求财', r.cai],
                ]}
              />
              <Todo
                items={[
                  r.tone === 'ji' ? '想办的事、想联系的人，这会儿可以去。' : r.tone === 'ping' ? '事情不急的，先放一放，过些时候再办。' : '这会儿先别争执、别急着拍板；过两个钟头换了时辰，可以再起一课。',
                  '丢了东西，可以先按上面说的方向找找。',
                  '这是老辈人掐指的小占法，同一个时辰问什么事都落同一宫，图个心里有数；要紧的事还是看实际情况。',
                ]}
              />
              <section>
                <h3 className="dj-h">六宫一览</h3>
                <TagTable caption="六宫好坏" rows={GONGS.map((x) => ({ tone: READ[x.name].tone, tag: READ[x.name].tag, main: x.name === g.name ? `${x.name}（这一课）` : x.name, sub: READ[x.name].head }))} />
              </section>
              <More title="两部古书的原话">
                <p>{tidy(`《玉匣记》：${g.yxj}`)}</p>
                <p>{tidy(`《鳌头通书》：${g.aotou}`)}</p>
                <p>{tidy('两书大意相同，找东西、求财往哪个方向，说得不全一样；上面取两书都说到的方向。书里的「阴人」指女眷，「坤方」是西南，「巽上」是东南，「离方」是南。')}</p>
              </More>
              <More title="怎么数出来的">
                <p>{tidy('六宫的次序是大安、留连、速喜、赤口、小吉、空亡，数到空亡再回到大安。按农历的月、日、时辰，分三步数：')}</p>
                <ol className="dj-list">
                  {stepsSay(res).map((s) => <li key={s}>{tidy(s)}</li>)}
                </ol>
                <p>{tidy(`书上还给每一宫一句比喻和五行、神名：「${g.name}」是「${g.xiang}」，属${g.shen}。`)}</p>
                <p>{tidy(g.shuAlt
                  ? `书上说这一宫应在几个数（可理解为几天、几个月或几件事）：《玉匣记》印作${g.shu}，和大安、小吉相同；另一种常见的读法作${g.shuAlt}。`
                  : `书上说这一宫应在${g.shu}这几个数，可理解为几天、几个月或几件事。`)}</p>
              </More>
              <Basis>{tidy('出处：《玉匣记》《鳌头通书》。小六壬是民间的小占法，仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
