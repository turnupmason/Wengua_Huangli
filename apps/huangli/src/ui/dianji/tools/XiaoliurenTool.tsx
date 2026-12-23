/**
 * 推算「小六壬」：填公历日期、时刻（默认此刻），换成农历月日与时辰，掐指数六宫；结论在上，两部书原话与推算过程收起。逻辑在 domain/xiaoliuren.ts。
 */
import { useState } from 'react';
import { tidy, tidyUser } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { GONGS, MON_CN, dayCn, lunarOf, stepsSay, xiaoliuren, type Xlr } from '../../../domain/xiaoliuren';
import { Answer, Basis, More, TagTable, Todo, type Tone } from '../answer';
import { hourTag } from '../../../domain/hourSay';
import { Bad, Form, Hint, Live, ShareBar, Spend, ZHI_HOUR, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, TimeZh } from '../toolKit';
import { DateBox } from '../../DateBox';
import { CrisisHelp } from '../../CrisisHelp';
import { helpKind, isUnsure, type HelpKind } from '../../../domain/qiuzhu';

type F = { date: string; time: string; q?: string };

/** 第十轮 p25-2：写了「想问什么」的记下来，过后回来标准不准。只存这台设备；最多留 50 条。 */
type Ask = { q: string; date: string; time: string; gong: string; hit?: boolean };
const ASK_KEY = 'huangli.asks';
export function readAsks(): Ask[] {
  try {
    const l = JSON.parse(localStorage.getItem(ASK_KEY) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => x && typeof x.q === 'string' && READ[x.gong] && !helpKind(x.q)) : [];
  } catch {
    return [];
  }
}
const same = (a: Ask, b: Ask) => a.q === b.q && a.date === b.date && a.time === b.time;
export const addAsk = (l: Ask[], x: Ask) => (l.some((y) => same(x, y)) ? l : [x, ...l].slice(0, 50));
function writeAsks(l: Ask[]) {
  try { localStorage.setItem(ASK_KEY, JSON.stringify(l)); } catch { /* 存不下就只在本页显示 */ }
  return l;
}

/** 六宫的白话：一句结论、书上的比喻怎么理解，和常问的四件事（据《玉匣记》《鳌头通书》断语逐句归纳，不加书外的话）。 */
const READ: Record<string, { tone: Tone; tag: string; head: string; say: string; ban: string; zhao: string; deng: string; cai: string; todo: string }> = {
  大安: { tone: 'ji', tag: '吉', head: '安稳，事事顺', say: '书上比作「身不动」：一切安稳，按部就班就好。', ban: '能成，稳着来', zhao: '没丢远，就在家里或附近', deng: '还没出门，得再等等', cai: '有，往西南方向求', todo: '想办的事，照计划去办。' },
  留连: { tone: 'ping', tag: '平', head: '事情会拖，慢慢来', say: '书上比作「还没梳妆好」：事情没准备停当，要多等些时候。', ban: '一时办不成，别催', zhao: '往南边、东南边找，抓紧去找', deng: '还在路上，要多等些时候', cai: '来得慢，要多催', todo: '不急的事放一放，等准备好了再办。' },
  速喜: { tone: 'ji', tag: '吉', head: '喜事来得快', say: '书上比作「人就要到」：好消息近在眼前。', ban: '快，很快有好消息', zhao: '往南、西南找，路上问问人', deng: '快到了，很快有消息', cai: '往南边去求，有收获', todo: '想办的事、想联系的人，可以主动一点。' },
  赤口: { tone: 'xiong', tag: '凶', head: '留心口舌是非', say: '书上说这一宫口舌多：说话做事，多留一分心。', ban: '容易起争执，少说多听', zhao: '赶紧去找，晚了难找回', deng: '路上可能有点惊扰，打个电话问问', cai: '防为钱起口角，借钱签字先缓缓', todo: '说话缓一缓，别急着拍板。' },
  小吉: { tone: 'ji', tag: '吉', head: '和和气气，好商量', say: '书上比作「有人来报喜」：诸事和顺，还会有女性亲友带来好消息。', ban: '好商量，谈得成', zhao: '往西南边找', deng: '马上就到', cai: '买卖、交易很顺', todo: '要谈的事，和和气气地谈。' },
  空亡: { tone: 'xiong', tag: '凶', head: '时机未到，先缓一缓', say: '书上比作「音信稀」：事情还没落到实处，不必急在这一时。', ban: '眼下还不成，先等等', zhao: '一时找不着，先别急', deng: '音信少，可以主动联系', cai: '这会儿难有收获', todo: '先把材料、话都备齐，晚点再推。' },
};

export default function XiaoliurenTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('xiaoliuren', useSaved<F>() ?? { ...now, q: '' });
  const [asks, setAsks] = useState(readAsks);
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Xlr | null>(null);
  const [help, setHelp] = useState<HelpKind | null>(null);
  /** 「撑不住了」：先问是事情上的，还是人很难受（r28-新1） */
  const [unsure, setUnsure] = useState('');
  const { fail, ok, at } = useBad();
  const box = useReveal(help ?? (unsure || res));
  const run = (sure = false) => {
    // 第十一轮 r28-1：看病、受伤、不想活、被打这类事不起课；不记次数、不记进「我的占问」、没有分享
    const sos = helpKind(form.q);
    setHelp(sos);
    if (sos) {
      ok();
      setRan(form);
      return setRes(null);
    }
    setUnsure(!sure && isUnsure(form.q) ? form.q!.trim() : '');
    if (!sure && isUnsure(form.q)) {
      ok();
      setRan(form);
      return setRes(null);
    }
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '请先选一个日期。');
    }
    if (!okTime(form.time)) {
      setRes(null);
      return fail('time', '请先选时刻；小六壬按时辰起课，没有时刻算不了。');
    }
    ok();
    const l = lunarOf(form.date, form.time);
    setRan(form);
    const r = xiaoliuren(l.month, l.day, l.zhi, l.leap);
    setRes(r);
    const q = form.q?.trim();
    if (q) setAsks(writeAsks(addAsk(readAsks(), { q, date: form.date, time: form.time, gong: r.gong.name })));
  };
  useReplay(() => run());
  const g = res?.gong;
  return (
    <div className="dj-tool">
      <Form
        title="掐指一算"
        runLabel="起一课"
        onRun={() => run()}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="心里想着要问的事，选日子和时刻（默认现在），点「起一课」。"
        /* 设计复审 g5-20：子时的说明挪到时刻框下面 */
      >
        <label className="pro-wide">想问什么（选填）<Hint>写下来会记在这台设备上，过后可以回来标准不准。</Hint><input type="text" maxLength={40} placeholder="如 面试能不能过、钥匙丢哪了" value={form.q ?? ''} onChange={(e) => setForm({ ...form, q: e.target.value })} /></label>
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => setForm({ ...form, date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <Bad at={at('time')}><label>时刻<Hint>夜里 23 点以后算子时，日子仍按当天。</Hint><DateBox type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /><TimeZh t={form.time} /></label></Bad>
      </Form>
      <Live say={g ? `落在${g.name}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {help && <CrisisHelp kind={help} lead={help === 'life' || help === 'money' ? '' : '这种事别等一课：'} />}
        {unsure && <>
          <p><b>{tidyUser(`你说的「${unsure}」，是事情太多，还是人很难受？`)}</b></p>
          <CrisisHelp kind="life" lead="人很难受的：" />
          <p><button type="button" onClick={() => run(true)}>说的是事情，起一课</button></p>
        </>}
        {res && g && ran && (() => {
          const r = READ[g.name];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={r.tone}
                head={`${g.name}：${r.head}`}
                say={tidy(`${ran.q?.trim() ? `你问的是「${ran.q.trim()}」。` : ''}${r.say}`)}
                rows={[
                  ['办事', r.ban],
                  ['找东西', r.zhao],
                  ['等人', r.deng],
                  ['求财', r.cai],
                  ['起课时辰', <>{`农历${res.leap ? '闰' : ''}${MON_CN[res.month - 1]}月${dayCn(res.day)}，${res.zhi}时`}<small>{tidy(`${ZHI_HOUR[res.zhi]}，${hourTag(res.zhi)}`)}</small></>],
                ]}
              />
              <Todo items={[r.todo, ...(/往/.test(r.zhao) ? ['丢了东西，先按上面说的方向找。'] : []), tidy(['这是占问一件事，不是挑办事的时辰；几点办事好，看', <a key="t" className="dj-inline" href="#/today">今日的时辰</a>, '。']) /* 第十轮 p25-1 */, '要紧的事，照实际情况拿主意。' /* 设计复审 g5-22：从出处行挪来 */]} />
              <ShareBar tool="小六壬" path="xiaoliuren" big={`${g.name}：${r.head}`} lines={[...(ran.q?.trim() ? [`问：${ran.q.trim()}`] : []), r.say, `农历${res.leap ? '闰' : ''}${MON_CN[res.month - 1]}月${dayCn(res.day)}，${res.zhi}时起的课`]} />
              <section>
                <h3 className="dj-h">六宫一览</h3>
                <TagTable caption="六宫好坏" rows={GONGS.map((x) => ({ tone: READ[x.name].tone, tag: READ[x.name].tag, main: x.name === g.name ? `${x.name}（这一课）` : x.name, sub: READ[x.name].head, on: x.name === g.name }))} /* 设计复审 g5：这一课那一宫加底色，不用读完六行才找到 */ />
              </section>
              <More title="两部古书的原话">
                <p>{tidy(`《玉匣记》：${g.yxj}`)}</p>
                <p>{tidy(`《鳌头通书》：${g.aotou}`)}</p>
                {/* 2026-12-18：只解释这一课原话里出现的词 */}
                {((ws) => ws.length > 0 && <p>{tidy(`${ws.join('；')}。`)}</p>)(([['阴人', '「阴人」指女眷'], ['坤方', '「坤方」是西南'], ['巽上', '「巽上」是东南'], ['离方', '「离方」是南'], ['申未午', '「申未午」是西南到南一带']] as const).filter(([w]) => `${g.yxj}${g.aotou}`.includes(w)).map(([, t]) => t))}
              </More>
              <More title="怎么数出来的">
                <p>{tidy('六宫的次序是大安、留连、速喜、赤口、小吉、空亡，数到空亡再回到大安。按农历的月、日、时辰，分三步数：')}</p>
                <ol className="dj-list">
                  {stepsSay(res).map((s) => <li key={s}>{tidy(s)}</li>)}
                </ol>
                <p>{tidy(`书上还给每一宫一句比喻和五行、神名：「${g.name}」是「${g.xiang}」，属${g.shen}。`)}</p>
                <p>{tidy(`这一宫应在${g.shuAlt ?? g.shu}这几个数，可看作几天、几个月或几件事。`)}</p>
              </More>
              <Basis>{tidy('出处：《玉匣记》《鳌头通书》。') /* 设计复审 g5-22：出处行只写出处 */}</Basis>
            </>
          );
        })()}
      </div>
      {asks.length > 0 && (
        <section className="xl-asks no-print">
          <h3 className="dj-h">我的占问</h3>
          <ul>
            {asks.map((x) => {
              const mark = (hit: boolean) => setAsks(writeAsks(readAsks().map((y) => (same(x, y) ? { ...y, hit: y.hit === hit ? undefined : hit } : y))));
              return (
                <li key={`${x.date}${x.time}${x.q}`}>
                  <p><b>{x.q}</b><small>{tidy(`${Number(x.date.slice(0, 4))}年${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日，${x.gong}：${READ[x.gong].head}`)}</small></p>
                  <span role="group" aria-label={`「${x.q}」准不准`}>
                    <button type="button" aria-pressed={x.hit === true} onClick={() => mark(true)}>准</button>
                    <button type="button" aria-pressed={x.hit === false} onClick={() => mark(false)}>不准</button>
                    <button type="button" aria-label={`删掉「${x.q}」`} onClick={() => setAsks(writeAsks(readAsks().filter((y) => !same(x, y))))}>删掉</button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
