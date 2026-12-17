/**
 * 推算「出行看日子」：选日子（默认今天）、时刻与要去的方向（都可空）。结果先给一句结论（这天宜不宜出门、往哪边走更顺、几点出发），
 * 再一张八方图；《玉匣记》出行图与诸忌、鹤神、太白、日游神、日家八门、十二时都收在「展开」里。逻辑在 domain/chuxing.ts。
 */
import { useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { FANG8, MEN_JI, bestFang, chuxing, dayVerdict, facing, fangTag, goodHours, shiSay, type Chuxing, type Fang } from '../../../domain/chuxing';
import { ZHI } from '../../../domain/ganzhi';
import { Answer, Basis, More, Tag, Todo, type Tone } from '../answer';
import './Chuxing.css';
import { Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, split, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { date: string; time: string; fang: '' | Fang };
const HH: Record<string, string> = { 黄道: '黄道日，宜出行', 黑道: '黑道日，不宜出行', 可用: '可以出行', 不当: '不宜出行' };
const zhiOfTime = (t: string) => ZHI[Math.floor((split('2000-01-01', t).hh + 1) / 2) % 12];
const inPlace = (x: string) => (x.startsWith('在') ? x : `在${x}`);
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const TONE: Record<string, Tone> = { 宜: 'ji', 平: 'ping', 不宜: 'xiong' };
const DAY_SAY = { 宜: '宜出门', 平: '出门平平', 不宜: '不宜出门' };
/** 白天（卯时到戌时，早 5 点到晚 9 点）的时辰：结论里只写这些，十二时全表在「展开」里。 */
const DAYTIME = '卯辰巳午未申酉戌';
/** 结论里的时辰：每个「辰时 7–9 点」不在中间断行。 */
const hourList = (zs: string[], end = '') => zs.map((z, i) => <span key={z} className="cx-nw">{`${ZHI_HOUR[z]}（${z}时）${i < zs.length - 1 ? '、' : end}`}</span>);
/** 八方图格子里的缘由，窄屏一格只放得下四五个字。 */
const cellSay = (w: string) => w.replace('在这边', '在此').replace('这天忌往这边', '忌往这边').replace(/^(.)时忌这边$/, '$1时忌此').replace('景门，两说', '景门');
/** 方向宜不宜的缘由，白话一句（fangTag 的 why）。 */
const whySay = (w: string) =>
  w === '鹤神在这边' ? '鹤神（每天换方位的神）在这边，别迎着走'
  : w === '太白在这边' ? '太白（每天换方位的神）在这边，别迎着走'
  : w === '这天忌往这边' ? '《碧玉经》说这天别往这边去'
  : w === '景门，两说' ? '这天是景门，老书一说顺、一说远行要防盗'
  : /^.门$/.test(w) ? `这天是${w}，老书算${MEN_JI.has(w[0]) ? '顺' : '不顺'}`
  : /^.时忌这边$/.test(w) ? `${ZHI_HOUR[w[0]]}（${w[0]}时）出发，老书说不宜往这边`
  : w;

/** 八方九宫格（上北下南、左西右东，从出发的地方看）；样式借房子平面图那一套（PlanGrid 是房子二十四山，这里只要八方）。 */
const GRID: (Fang | '')[] = ['西北', '正北', '东北', '正西', '', '正东', '西南', '正南', '东南'];
function Compass({ res }: { res: Chuxing }) {
  return (
    <figure className="dj-plan9">
      <div className="dj-plan9-grid" role="table" aria-label="这天八个方向宜不宜">
        {GRID.map((f) => {
          if (!f) return <div key="c" className="dj-plan9-c" role="row"><span role="cell">你在这里</span></div>;
          const t = fangTag(res, f);
          return (
            <div key={f} role="row">
              <b role="rowheader">{tidy(f)}</b>
              <span role="cell"><Tag tone={TONE[t.v]}>{t.v}</Tag></span>
              <span>{t.why.map(cellSay).map((x, k, all) => <span key={x} className="alm-nw">{x}{k < all.length - 1 ? '、' : ''}</span>) /* 顿号跟前一项，折行不落到行首 */ /* 每一项不拆，格子里不剩「门」一个字 */}</span>
            </div>
          );
        })}
      </div>
      <figcaption>{tidy(`上北下南、左西右东，从你出发的地方看。${res.hour ? `已按${res.hour}时出发算。` : ''}「开门」「休门」这类是老书给每个方向排的「门」，三天一换：开、生、休门顺，伤、杜、惊、死门不顺，景门说法不一算平。鹤神、太白是每天换方位的神，出门别迎着走。`)}</figcaption>
    </figure>
  );
}

export default function ChuxingTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useDraft<F>('chuxing', useSaved<F>() ?? { date: now.date, time: '', fang: '' });
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Chuxing | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '请先选出门的日子。');
    }
    ok();
    setRan(form);
    setRes(chuxing(form.date, okTime(form.time) ? zhiOfTime(form.time) : undefined));
  };
  useReplay(run);
  return (
    <div className="dj-tool">
      <Form
        title="哪天出门"
        runLabel="看出行"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选出门的日子（默认今天）；知道几点出发、往哪个方向去的，也选上。"
        note="只是老黄历的说法，不改「选日子」里的吉凶等级。"
      >
        <Bad at={at('date')}><label>出门日子（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label>几点出发（可空）<input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <BadTime t={form.time} />
        <label>往哪个方向去（可空）
          <select value={form.fang} onChange={(e) => set({ fang: e.target.value as F['fang'] })}>
            <option value="">不选</option>
            {FANG8.map((f) => <option key={f} value={f}>往{f}</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? `这天${DAY_SAY[dayVerdict(res).v]}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const { v, good, bad } = dayVerdict(res);
          const best = bestFang(res);
          const bestMen = best && res.bamen.find((x) => x.fang === best)!.men;
          const fine = FANG8.filter((f) => fangTag(res, f).v !== '不宜'); // 四个凶门总在，不宜的方向至少四个
          const others = fine.filter((f) => f !== best);
          const go = ran.fang || best;
          const hours = go ? goodHours(go).filter((z) => DAYTIME.includes(z)) : [];
          const mine = ran.fang ? fangTag(res, ran.fang) : null;
          const km = res.kongming;
          const tb = res.taibai;
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={TONE[v]}
                head={`${md(res.date)}：${DAY_SAY[v]}${best && v !== '不宜' ? `，往${best}更顺` : ''}`}
                say={tidy(v === '宜' ? '旅行、出差、探亲这类能自己定日子的出门，这天是好日子。' : v === '平' ? '没有大好，也没有大忌，照常出门就好。' : '能改期的可以另挑一天；改不了也不必担心，路上多留心就好。')}
                rows={[
                  // 2026-12-17：不报「说好的 N 条、说不好的 N 条」，说是哪几条
                  ['老书怎么说', <>{res.huangsha ? '逢黄沙日' : !bad.length ? '都说好' : !good.length ? '都说不好' : '有说好的，也有说不好的'}<small>{tidy(res.huangsha ? '书上说黄沙日最忌出行' : `${good.join('，')}${good.length && bad.length ? '；但' : ''}${bad.join('，')}`)}</small></>],
                  // 2026-12-16 第三轮：顺的方向说一次，不另列一行「除了……其余都不太顺」
                  ['往哪边走', best ? <>{best}最顺<small>{tidy([bestMen === '开' ? '老书说远行往这边最好' : '这天这一边没有忌讳', others.length && `${others.join('、')}也可以`, '其余方向不太顺，能改道的尽量别往那几边'].filter(Boolean).join('；'))}</small></> : <>{fine.length ? `${fine.join('、')}可以走` : '这天没有特别顺的方向'}<small>{tidy("其余方向不太顺，能改道的尽量别往那几边")}</small></>],
                  ...(mine ? [[`往${ran.fang}去`, <><Tag tone={TONE[mine.v]}>{mine.v}</Tag><small>{tidy(mine.why.map(whySay).join('；'))}</small></>] as [string, ReactNode]] : []),
                  ['几点出发好', hours.length ? <>{hourList(hours)}<small>{tidy(mine?.v === '不宜' ? `往${go}去这天不太顺；非去不可的，这几个时辰出发老书说顺些` : `往${go}去，这几个时辰老书说顺`)}</small></> : <>没有特别好的出发时辰<small>{tidy("照方便的时间出发就好")}</small></>],
                ]}
              />
              <Todo
                items={[
                  // 2026-12-17：方向、钟点上面已说，这里只说怎么做
                  tidy(v === '不宜' ? '出远门能改期的，换一天。' : '能自己定的行程，可以排在这天。'),
                  <><a className="dj-inline" href={`#/pick?e=chuxing&m=${res.date.slice(0, 7)}`}>去选日子 › 出行</a>{tidy('，看这个月哪几天出门好。路上平安还要看天气和交通。')}</>,
                ]}
              />
              <section>
                <h3 className="dj-h">这天八个方向</h3>
                <Compass res={res} />
              </section>
              <More title="这一天各部老书的说法">
                <p>{tidy(`${Number(res.date.slice(0, 4))}年${md(res.date)}，农历${res.lunarText}，${res.dayGz}日。`)}</p>
                <h4>诸葛出行图：「{km.name}」日</h4>
                <p>{tidy(`《玉匣记》里托名诸葛亮的出行日表，按农历月分三张图，这天看${km.yuan}图，叫「${km.name}」，${km.good ? '吉' : '不宜出门'}：${km.say}。另一部书《永吉通书》认为这张图多不准。`)}</p>
                <h4>其他几样</h4>
                <ul className="dj-list">
                  <li>{tidy(`出行诀（《玉匣记》的歌诀）：按节气这是${MON[res.monthNo - 1]}月，宜在逢${[...res.jue.zhis].join('、')}的日子出门；这天是${res.dayGz[1]}日，${res.jue.hit ? '正在其中' : '不在其中'}。${res.jue.si ? '又说巳日各月都不宜出门。' : ''}`)}</li>
                  <li>{tidy(`出行黄黑道：每天轮一个「建、除、满……」字，这天是「${res.jianchu}」，《玉匣记》出行歌算${HH[res.huanghei]}。`)}</li>
                  {res.shun.map((s) => <li key={s}>{tidy(`四顺日：这天逢「${s}」，书上说出行吉。`)}</li>)}
                  {res.ni.map((s) => <li key={s}>{tidy(`四逆日：这天逢「${s}」，书上说不宜出门。`)}</li>)}
                  {res.huangsha && <li>{tidy('黄沙日：《董公选择日要览》按节气月排的一种忌日，说最忌出行。')}</li>}
                  {res.biyu && <li>{tidy(`《碧玉经》：农历${res.lunarDay === 1 ? '初一' : res.lunarDay === 8 ? '初八' : res.lunarDay === 15 ? '十五' : '月底'}不宜往${res.biyu}去。`)}</li>}
                </ul>
                <p>{tidy('结论是把这些说法合起来数：说好的比说不好的多两条以上算宜，少两条以上算不宜，其余算平；逢黄沙日就算不宜。')}</p>
              </More>
              <More title="各方向为什么宜、不宜">
                <p>{tidy('下面几样每天换方位，老书说出门不宜迎着不好的一边走。')}</p>
                <ul className="dj-list">
                  <li>{tidy(res.hexian.fang
                    ? `鹤神（民间说的一位游神）在${res.hexian.fang}，出行不宜迎着这一方走（《玉匣记》《协纪辨方书》《鳌头通书》都这样排）。`
                    : `鹤神（民间说的一位游神）这天「上天」，《玉匣记》说不忌；《鳌头通书》细分在天上${res.hexian.tian}方。`)}</li>
                  <li>{tidy(tb.a === tb.b
                    ? `太白（按农历日子轮方位的神煞，不是金星）在${tb.a}，出行、迎亲不宜迎着它（《协纪辨方书》《诹吉便览》《宿曜经》）。`
                    : `太白（按农历日子轮方位的神煞，不是金星）这天${inPlace(tb.a)}，不在八个方向上（《协纪辨方书》《诹吉便览》《宿曜经》）；另一部书《星历考原》说${inPlace(tb.b)}。`)}</li>
                </ul>
                <h4>日家八门</h4>
                <p>{tidy('《永宁通书》把八个方向配上休、生、伤、杜、景、死、惊、开八个「门」，三天一换：休、生、景、开四门的方向吉，其余四门的方向凶。《诹吉便览》说远行走开门最好；景门《永宁通书》算吉，《诹吉便览》《鳌头通书》却说出行走景门远处要防盗，所以上图算「平」。')}</p>
                <div className="dj-table">
                  <table>
                    <caption className="sr">这天八门所在方向</caption>
                    <thead><tr><th>方向</th><th>门</th><th>《永宁通书》</th></tr></thead>
                    <tbody>
                      {res.bamen.map((x) => <tr key={x.fang} aria-current={x.fang === ran.fang ? 'true' : undefined}><td>{tidy(x.fang === ran.fang ? <b>{tidy(x.fang)}</b> : x.fang)}</td><td>{tidy([x.men, "门"])}</td><td>{tidy(MEN_JI.has(x.men) ? '吉' : '凶')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
                {ran.fang && (
                  <>
                    <h4>往{ran.fang}去</h4>
                    <ul className="dj-list">{facing(res, ran.fang).map((t) => <li key={t}>{tidy(`${t}。`)}</li>)}</ul>
                  </>
                )}
                {res.riyou && <p>{tidy(`另有日游神这天在屋里${res.riyou}${res.riyou === '中' ? '间' : '边'}：《协纪辨方书》说这一处这天不宜安床、扫屋，和出门无关。`)}</p>}
              </More>
              <More title="十二个时辰出门往哪边">
                <p>{tidy('《玉匣记》按出门的时辰说哪个方向吉、哪个方向不宜，每天都一样。一个时辰两个钟头。')}</p>
                <div className="dj-table">
                  <table>
                    <caption className="sr">十二时辰出行方向</caption>
                    <thead><tr><th>时辰</th><th>方向</th></tr></thead>
                    <tbody>
                      {[...ZHI].map((z) => <tr key={z} aria-current={z === res.hour ? 'true' : undefined}><td>{z === res.hour ? <b>{tidy([z, "时"])}</b> : `${z}时`}<br /><small>{tidy(ZHI_HOUR[z])}</small></td><td>{tidy(shiSay(z))}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <Basis>{tidy('出处：《玉匣记》《协纪辨方书》《鳌头通书》《永宁通书》《诹吉便览》《董公选择日要览》《碧玉经》《宿曜经》《星历考原》《造命宗镜集》。都是旧时的讲究，仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
