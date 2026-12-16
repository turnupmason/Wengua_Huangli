/**
 * 推算「出行看日子」：选日子（默认今天）、时刻与要去的方向（都可空），列《玉匣记》出行图与诸忌、鹤神、太白、日游神、日家八门。逻辑在 domain/chuxing.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { FANG8, MEN_JI, chuxing, facing, shiSay, type Chuxing, type Fang } from '../../../domain/chuxing';
import { ZHI } from '../../../domain/ganzhi';
import { Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, split, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { date: string; time: string; fang: '' | Fang };
const HH: Record<string, string> = { 黄道: '黄道日，宜出行', 黑道: '黑道日，不宜出行', 可用: '可以出行', 不当: '不宜出行' };
const zhiOfTime = (t: string) => ZHI[Math.floor((split('2000-01-01', t).hh + 1) / 2) % 12];
const inPlace = (x: string) => (x.startsWith('在') ? x : `在${x}`);
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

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
  const km = res?.kongming;
  const tb = res?.taibai;
  return (
    <div className="dj-tool">
      <Form
        title="哪天出门"
        runLabel="看出行"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选出门的日子（默认今天）；知道几点出发、往哪个方向去的，也选上，会说这个方向今天有哪些讲究。"
        note="只列古书上的说法，不改选日子里的吉凶等级；各书不全一样的，并列写出。"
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
      <Live say={km ? `这天是${km.name}日` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && km && tb && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${Number(res.date.slice(0, 4))}年${Number(res.date.slice(5, 7))}月${Number(res.date.slice(8))}日，农历${res.lunarText}，${res.dayGz}日${res.hour ? `，${res.hour}时（${ZHI_HOUR[res.hour]}）` : ''}。`)}</p>

            <h3 className="dj-h">诸葛武侯出行图：「{km.name}」日</h3>
            <p className="dj-lead">{tidy(`《玉匣记》按农历月分三张图，农历${res.lunarText.replace(/月.*$/, '月')}看${km.yuan}图，这天是「${km.name}」，${km.good ? '吉' : '不宜出门'}：${km.say}。`)}</p>
            <p className="pro-why">{tidy('《永吉通书》的作者认为诸葛出行图多不准验，没有收录；这里照《玉匣记》列出，作个参考。')}</p>

            <h3 className="dj-h">这一天出门，书上还怎么说</h3>
            <ul className="dj-list">
              <li>{tidy(`按节气这是${MON[res.monthNo - 1]}月，《玉匣记》出行诀说这个月宜在逢${[...res.jue.zhis].join('、')}的日子出门；今天是${res.dayGz[1]}日，${res.jue.hit ? '正在其中' : '不在其中'}。`)}</li>
              {res.jue.si && <li>{tidy('今天是巳日，出行诀说巳日各月都不宜出门。')}</li>}
              <li>{tidy(`今天是${res.jianchu}日，《玉匣记》逐月出行歌算${HH[res.huanghei]}。`)}</li>
              {res.shun.map((s) => <li key={s}>{tidy(`今天逢「${s}」，是四顺日，书上说出行吉。`)}</li>)}
              {res.ni.map((s) => <li key={s}>{tidy(`今天逢「${s}」，是四逆日，书上说不宜出门。`)}</li>)}
              {res.huangsha && <li>{tidy('《董公选择日要览》说今天是黄沙日，最忌出行。')}</li>}
              {res.biyu && <li>{tidy(`《碧玉经》说今天（农历${res.lunarDay === 1 ? '初一' : res.lunarDay === 8 ? '初八' : res.lunarDay === 15 ? '十五' : '月底'}）不宜往${res.biyu}去。`)}</li>}
            </ul>
            {res.ni.some((s) => /初[七八]/.test(s)) && <p className="pro-why">{tidy('《玉匣记》只写「七不往，八不归」，没说是哪几天；《造命宗镜集》写作初七、初八，这里照它。')}</p>}

            <h3 className="dj-h">各方位</h3>
            <p className="dj-lead">下面几样神煞每天换方位，书上说出门不宜迎着凶的一方走。</p>
            <ul className="dj-list">
              <li>{tidy(res.hexian.fang
                ? `鹤神在${res.hexian.fang}，出行不宜迎着这一方走（《玉匣记》《协纪辨方书》《鳌头通书》都这样排）。`
                : `鹤神上天，《玉匣记》说这天不忌；《鳌头通书》细分在天上${res.hexian.tian}方。`)}</li>
              <li>{tidy(tb.a === tb.b
                ? `太白在${tb.a}，出行、迎亲不宜迎着它（《协纪辨方书》《诹吉便览》《宿曜经》）。`
                : `今天农历${res.lunarText.replace(/^.*月/, '')}，太白的方位两说：《协纪辨方书》《诹吉便览》《宿曜经》说${inPlace(tb.a)}${tb.a === '在天' ? '，不忌' : ''}；《星历考原》引旧历说${inPlace(tb.b)}，书里自己也说「未详孰是」。`)}</li>
              <li>{tidy(res.riyou
                ? `日游神在房内${res.riyou}${res.riyou === '中' ? '间' : '边'}：《协纪辨方书》说这一处这天不宜安床、扫屋、设产房，和出门无关。`
                : '日游神出游，不在房内；《协纪辨方书》没说它游到哪一方。')}</li>
            </ul>
            <h3 className="dj-h">日家八门</h3>
            <p className="dj-lead">{tidy('《永宁通书》按日子排八门，三天一换：休、生、景、开四门所在的方向吉，伤、杜、惊、死四门所在的方向凶。')}</p>
            <div className="dj-table">
              <table>
                <caption className="sr">今天八门所在方向</caption>
                <thead><tr><th>方向</th><th>门</th><th>吉凶</th></tr></thead>
                <tbody>
                  {res.bamen.map((x) => <tr key={x.fang} aria-current={x.fang === ran.fang ? 'true' : undefined}><td>{x.fang === ran.fang ? <b>{x.fang}</b> : x.fang}</td><td>{x.men}门</td><td>{MEN_JI.has(x.men) ? '吉' : '凶'}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy('《诹吉便览》说远行走开门方向最好；景门《永宁通书》算吉门，《诹吉便览》《鳌头通书》却说出行走景门远处要防盗，两说并列。')}</p>

            <h3 className="dj-h">出行十二时吉凶方向</h3>
            <p className="dj-lead">{tidy('《玉匣记》按出门的时辰说哪个方向吉、哪个方向不宜，每天都一样。')}</p>
            <div className="dj-table">
              <table>
                <caption className="sr">十二时辰出行方向</caption>
                <thead><tr><th>时辰</th><th>方向</th></tr></thead>
                <tbody>
                  {[...ZHI].map((z) => <tr key={z} aria-current={z === res.hour ? 'true' : undefined}><td>{z === res.hour ? <b>{z}时</b> : `${z}时`}<br /><small>{ZHI_HOUR[z]}</small></td><td>{tidy(shiSay(z))}</td></tr>)}
                </tbody>
              </table>
            </div>

            {ran.fang && (
              <>
                <h3 className="dj-h">往{ran.fang}去</h3>
                <p className="dj-lead">{tidy(`今天${ran.fang}这一方，书上说到的有这几样：`)}</p>
                <ul className="dj-list">
                  {facing(res, ran.fang).map((t) => <li key={t}>{tidy(`${t}。`)}</li>)}
                </ul>
                {!res.hour && <p className="pro-why">{tidy(`填了出发时刻，会单说那个时辰往${ran.fang}去好不好。`)}</p>}
              </>
            )}
            <p className="dj-lead"><a className="dj-inline" href={`#/pick?e=chuxing&m=${res.date.slice(0, 7)}`}>要挑出行的好日子，到选日子 → 出行</a></p>
          </>
        )}
      </div>
    </div>
  );
}
