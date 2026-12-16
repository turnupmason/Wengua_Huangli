/**
 * 推算「修房动土方位」：某年（立春换年）、某月，各方落了哪些年神月神；要动的一方按《协纪辨方书》卷三十三分四档，
 * 卷三十四编者按与他书不同处并列。逻辑在 domain/xiufang.ts。
 */
import { useState } from 'react';
import { Solar } from 'lunar-javascript';
import { tidy } from '../../tidy';
import { useJia, usePlace } from '../../../services/jia';
import { dayGz } from '../../../domain/ganzhi';
import { CHUYOU, GONG, GONG_DIR, GRADE_SAY, SH24, chuyouOf, dirOf, gongShans, xiufang, zhiFa, type Item, type Where, type Xiufang } from '../../../domain/xiufang';
import { Bad, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, Hint } from '../toolKit';

const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', 'XIAO_HAN', 'LI_CHUN'];
const JIE_SAY = (k: string) => ({ XIAO_HAN: '小寒', LI_CHUN: '立春' })[k] ?? k;
const ymd = (s: { toYmd: () => string }) => s.toYmd();
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 某年第 m 个节气月：从哪天到哪天（含）。 */
function monthSpan(y: number, m: number) {
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  const a = ymd(t[JIE[m - 1]]);
  const b = new Date(Date.parse(`${ymd(t[JIE[m]])}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return { a, b, jie: JIE_SAY(JIE[m - 1]) };
}
/** 今天属哪一年（立春换年）、哪个节气月。 */
function nowYm(date: string) {
  let y = Number(date.slice(0, 4));
  if (date < monthSpan(y, 1).a) y -= 1;
  const m = MON.findIndex((_, i) => date <= monthSpan(y, i + 1).b) + 1;
  return { y, m: m || 12 };
}

const shanSay = (s: string) => (s === '中' ? '中宫（屋子正中）' : `${s}山（${dirOf(s)}）`);
const gongSay = (g: string) => (g === '中' ? '中宫（屋子正中）' : `${GONG_DIR[GONG.indexOf(g as never)]}（${g}宫，${gongShans(g).join('')}三山）`);
const placeSay = (t: string, gong?: boolean) => (gong ? gongSay(t) : [...t].map(shanSay).join('、'));
const KIND: Record<Item['kind'], string> = { bu: '书上说不宜动', zhi: '有煞，书说要制化', xiao: '小煞，书说不必专门去制', ji: '吉神' };
const names = (xs: Item[]) => xs.map((i) => `${i.name}${i.yue ? '（本月）' : ''}${i.say ? `，${i.say}` : ''}`).join('、');
const short = (xs: Item[]) => {
  const out: string[] = [];
  for (const k of ['bu', 'zhi', 'xiao', 'ji'] as const) {
    const g = xs.filter((i) => i.kind === k);
    if (g.length) out.push(`${({ bu: '不宜动', zhi: '有煞', xiao: '小煞', ji: '吉' })[k]}：${g.map((i) => i.name).join('、')}`);
  }
  return out.join('；') || '无';
};
const FANG_OPTIONS: [string, string][] = [
  ...GONG.map((g, i): [string, string] => [g, `${GONG_DIR[i]}一整方（${gongShans(g).join('')}三山）`]),
  ...[...SH24].map((s): [string, string] => [s, `${s}山（偏${dirOf(s)}）`]),
  ['中', '中宫（屋子正中）'],
];
const WHERE: [Where, string][] = [['', '不分，或不知道'], ['后', '屋后（修山）'], ['前', '屋前（修向）'], ['中', '屋中（修中宫）']];

type F = { y: string; m: string; shan: string; place: string; fang: string; where: Where };

export default function XiufangTool() {
  const [now] = useState(() => nowYm(nowParts().date));
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank: F = { y: String(now.y), m: String(now.m), shan: start?.shan ?? '', place: start?.name ?? '', fang: '', where: '' };
  const [form, setForm] = useDraft<F>('xiufang', useSaved<F>() ?? blank, JSON.stringify([jia.name, start]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Xiufang | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const yNum = Number(form.y);
  const yOk = Number.isInteger(yNum) && yNum >= 1901 && yNum <= 2099;
  const run = () => {
    if (!yOk) {
      setRes(null);
      return fail('y', '年份请填 1901 到 2099 之间的公历年，如 2027。');
    }
    const fang = form.where === '中' ? '中' : form.fang;
    if (!fang) {
      setRes(null);
      return fail('fang', '先选要动工的是哪一方，再点「看方位」。');
    }
    if ((form.where === '前' || form.where === '后') && !form.shan) {
      setRes(null);
      return fail('shan', '分屋前屋后要先选房子坐山；不知道就把「在屋子哪里」选「不分」。');
    }
    ok();
    setRan(form);
    setRes(xiufang(yNum, fang, { m: form.m ? Number(form.m) : undefined, shan: form.shan || undefined, where: form.where }));
  };
  useReplay(run);
  const span = res?.m ? monthSpan(res.y, res.m) : undefined;
  const yueOnly = (xs: Item[]) => xs.filter((i) => i.yue);
  const nianOnly = (xs: Item[]) => xs.filter((i) => !i.yue);
  const isZhong = !!res && (ran?.where === '中' || ran?.fang === '中');
  const allPick = res ? [...res.picks.flatMap((p) => p.items), ...(isZhong ? res.zhong : [])] : [];
  const has = (re: RegExp) => allPick.some((i) => re.test(i.name));
  const chuyouDays = span
    ? Array.from({ length: Math.round((Date.parse(span.b) - Date.parse(span.a)) / 864e5) + 1 }, (_, i) => new Date(Date.parse(`${span.a}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10))
        .map((d) => [d, dayGz(d), chuyouOf(dayGz(d))] as const)
        .filter(([, , f]) => f)
    : [];
  const ue = res?.yue;
  const huanwei = !!ue && ['子午卯酉', '辰戌丑未', '寅申巳亥'].some((g, i) => g.includes(res.gz[1]) && [[1, 7], [8, 9], [11]][i].includes(res.m!));
  return (
    <div className="dj-tool">
      <Form
        title="要动工的方位"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="修房、动土、装修前，看这一年（这个月）房子哪一方书上说能动、哪一方不宜动。年份按立春换年。"
        note="方位以房子正中为准，用罗盘量；只列古书上的说法，各书不同的并列。要化解煞方，请当地择日先生实地看。"
      >
        <Bad at={at('y')}><label>哪一年
          <input inputMode="numeric" value={form.y} onChange={(e) => set({ y: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
        </label></Bad>
        <label>哪个月（可空）
          <select value={form.m} onChange={(e) => set({ m: e.target.value })}>
            <option value="">不看月份，只看全年</option>
            {MON.map((name, i) => {
              const s = yOk ? monthSpan(yNum, i + 1) : undefined;
              return <option key={name} value={String(i + 1)}>{s ? `${name}（${cn(s.a)}${s.jie}起）` : name}</option>;
            })}
          </select>
        </label>
        <Bad at={at('fang')}><label>要动工的方位<Hint>站在房子正中，看要动工的地方在哪个方向。只知道大概方向的，选「某某一整方」。</Hint>
          <select value={form.where === '中' ? '中' : form.fang} onChange={(e) => set({ fang: e.target.value, where: e.target.value === '中' ? '中' : form.where === '中' ? '' : form.where })}>
            <option value="">请选择</option>
            {FANG_OPTIONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label></Bad>
        {places.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name })}>{p.name}</button>)}
          </p>
        )}
        <Bad at={at('shan')}><label>房子背靠哪一方（坐山，可空）<Hint>大门的正对面就是背靠的一方，门朝南的就是坐北。填了会多看屋前、屋后的讲究。</Hint>
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '' })}>
            <option value="">不知道</option>
            {[...SH24].map((s) => <option key={s} value={s}>坐{s}山（背{dirOf(s)}）</option>)}
          </select>
        </label></Bad>
        <label>动工的地方在房子前半边还是后半边（可空）<Hint>古书说在屋后动工算「修山」，在屋前算「修向」，在正中算「修中宫」，讲究不一样。</Hint>
          <select value={form.where} onChange={(e) => set({ where: e.target.value as Where, fang: e.target.value === '中' ? '中' : form.fang === '中' ? '' : form.fang })}>
            {WHERE.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? '方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${res.y}年是${res.gz}年（从立春算起，${res.yuan}）${span ? `；${MON[res.m! - 1]}从${cn(span.a)}${span.jie}到${cn(span.b)}` : ''}。${ran.place && ran.place !== '家' ? `看的是「${ran.place}」。` : ''}`)}</p>
            <p className="dj-lead">{tidy('先说几个词：一圈分二十四份叫二十四山，每三山合成一方，叫一「宫」；屋子正中叫「中宫」。房子背靠的一方叫「坐山」，门前朝的一方叫「向」。')}</p>

            <h3 className="dj-h">要动的这一方</h3>
            <p className="dj-lead">{tidy('按《协纪辨方书》卷三十三「论修方」分四档：书上说不宜动的、有煞要制化后才可修的、没有吉凶神的「空利方」、有吉神的吉方。')}</p>
            <ul className="dj-list">
              {res.picks.map((p) => (
                <li key={p.shan}>
                  <strong>{shanSay(p.shan)}：{GRADE_SAY[p.grade]}。</strong>
                  {(['bu', 'zhi', 'xiao', 'ji'] as const).map((k) => {
                    const xs = p.items.filter((i) => i.kind === k);
                    return xs.length ? <span key={k}>{tidy(` ${KIND[k]}：${names(xs)}。`)}</span> : null;
                  })}
                </li>
              ))}
              {isZhong && res.zhongGrade && (
                <li>
                  <strong>中宫（屋子正中）：{GRADE_SAY[res.zhongGrade]}。</strong>
                  {res.zhong.length ? tidy(` 这里落了：${names(res.zhong)}。`) : ''}
                </li>
              )}
              {res.extra.map((e) => <li key={e.text}>{tidy(`${e.text}。`)}</li>)}
            </ul>
            {allPick.some((i) => i.kind === 'zhi') && (
              <>
                <p className="dj-lead">{tidy('书上说的制法（只是书上的说法）：')}</p>
                <ul className="dj-list">
                  {[...new Set(allPick.filter((i) => i.kind === 'zhi' && zhiFa(i.name)).map((i) => i.name.replace(/（.*$/, '')))].map((n) => <li key={n}>{tidy(`${n}：${zhiFa(n)}。`)}</li>)}
                </ul>
                <p className="pro-why">制化要按年、月、日、时四柱和主人生年配合，书上说法多而细，请择日先生实地看后定，不要自己照着做。</p>
              </>
            )}
            {!ran.shan && <p className="pro-why">没填坐山：屋前、屋后、屋中另有讲究（坐山逢年克、向上逢太岁等），填了坐山会一并列出。</p>}

            {(has(/戊己|大月建|小月建|丙丁独火|月游火|太岁/)) && (
              <>
                <h3 className="dj-h">书里前后说法不同</h3>
                <p className="dj-lead">{tidy('《协纪辨方书》卷三十三照录了《选择宗镜》的说法，卷三十四编者又加了按语，两处不全一样，并列如下：')}</p>
                {has(/戊己/) && <p className="pro-why">{tidy('戊己煞（都天）：《选择宗镜》说戊己方必不可修。编者按说戊己煞本是误传，不必忌。')}</p>}
                {has(/大月建/) && <p className="pro-why">{tidy(`大月建：《选择宗镜》说大月建所到一方必不可修。编者按说只有它「还位」（回到月建本宫）、带戊己或五黄、或飞入中宫时才要避${ue ? `；这个月${huanwei ? '正是还位' : '不是还位'}` : ''}。`)}</p>}
                {has(/小月建/) && <p className="pro-why">{tidy('小月建（小儿煞）：《选择宗镜》说必不可修，指家里有小孩怕犯。编者按认为这是没有根据的说法。')}</p>}
                {has(/丙丁独火|月游火/) && <p className="pro-why">{tidy('丙丁独火、月游火：《选择宗镜》说有制才可修。编者按说只有和年独火或飞大煞落在同一宫时才要紧，单独到方不必忌。')}</p>}
                {has(/太岁/) && <p className="pro-why">{tidy('太岁：《选择宗镜》说太岁方带戊己、打头火、金神时必不可修，否则要吉星同到才可修。编者按说兴造之事能缓就缓，不如不动太岁方。')}</p>}
              </>
            )}

            {res.other.length > 0 && (
              <>
                <h3 className="dj-h">其他书的说法</h3>
                <p className="dj-lead">{tidy('《永宁通书》《鳌头通书》《选择求真》《永吉通书》里同名的神，这一年（这个月）有的落在别处。只列和《协纪辨方书》不同的，并列给你看：')}</p>
                {res.other.filter((o) => o.hit).map((o) => (
                  <p key={o.book + o.name} className="pro-why">{tidy(`${o.book}：${o.name}在${placeSay(o.theirs, o.yue)}；《协纪辨方书》推在${placeSay(o.ours, o.yue)}。这一条和你要动的方位有关。`)}</p>
                ))}
                {res.other.some((o) => !o.hit) && (
                  <ul className="dj-list">
                    {res.other.filter((o) => !o.hit).map((o) => <li key={o.book + o.name}>{tidy(`${o.book}：${o.name}在${placeSay(o.theirs, o.yue)}（《协纪辨方书》在${placeSay(o.ours, o.yue)}）。`)}</li>)}
                  </ul>
                )}
                <p className="pro-why">民间通书与官修的《协纪辨方书》不合时，这里以《协纪辨方书》排四档，通书的说法只列出来供参考。</p>
              </>
            )}

            {ue && span && (
              <>
                <h3 className="dj-h">本月（{MON[res.m! - 1]}）</h3>
                <p className="dj-lead">{tidy('月家的神每个月换地方，有的按一宫（三山）走，叫「飞宫」。')}</p>
                <ul className="dj-list">
                  <li>{tidy(`吉方：天道在${ue.天道}方，天德在${shanSay(ue.天德)}，月德在${shanSay(ue.月德)}。书说这几方宜修造、宜向。`)}</li>
                  <li>{tidy(`紫白吉星：一白到${gongSay(ue.月紫白_一白)}，六白到${gongSay(ue.月紫白_六白)}，八白到${gongSay(ue.月紫白_八白)}，九紫到${gongSay(ue.月紫白_九紫)}。`)}</li>
                  <li>{tidy(`月破在${shanSay(ue.月破)}；月三煞在${[ue.劫煞, ue.灾煞, ue.月煞].map(shanSay).join('、')}。`)}</li>
                  <li>{tidy(`大月建到${gongSay(ue.大月建)}，小月建（小儿煞）到${gongSay(ue.小月建)}。`)}</li>
                  <li>{tidy(`飞天官符到${gongSay(ue.天官符)}，飞地官符到${gongSay(ue.地官符)}，飞大煞（月打头火）到${gongSay(ue.飞大煞)}。`)}</li>
                  <li>{tidy(`丙丁独火到${ue.丙丁独火.split('/').map(gongSay).join('、')}，月游火到${gongSay(ue.月游火)}。`)}</li>
                </ul>
                <p className="dj-lead">{tidy(`出游日：书说太岁以下的神煞逢下面这些日子出游，出游那一方仍忌，其余各方可以一起开工。这个月有：${chuyouDays.length ? chuyouDays.map(([d, g, f]) => `${cn(d)}${g}（游${f === '中' ? '中宫' : `${f}方`}）`).join('、') : '没有'}。`)}</p>
              </>
            )}
            {!ue && <p className="pro-why">{tidy(`出游日：书说太岁以下的神煞逢${CHUYOU.map(([f, d]) => `${d[0]}起五日游${f === '中' ? '中宫' : `${f}方`}`).join('，')}，出游那一方仍忌，其余各方可以一起开工。选了月份会列出具体日子。`)}</p>}

            <h3 className="dj-h">{res.y}年各方{ue ? '与本月' : ''}</h3>
            <p className="dj-lead">{tidy(`今年（${res.gz}年）二十四山各落了哪些神，按八方排。主要依《协纪辨方书》卷三推法，并与卷十四至十九年表对照过。`)}</p>
            <div className="dj-table">
              <table>
                <thead><tr><th>方位</th><th>今年</th>{ue && <th>本月</th>}</tr></thead>
                <tbody>
                  {res.rows.flatMap((r) => r.shans.map((s, i) => (
                    <tr key={s.shan}>
                      <td>{i === 1 ? `${r.dir}·` : ''}{s.shan}山</td>
                      <td>{short(nianOnly(s.items))}</td>
                      {ue && <td>{short(yueOnly(s.items))}</td>}
                    </tr>
                  )))}
                  <tr><td>中宫</td><td>{short(nianOnly(res.zhong))}</td>{ue && <td>{short(yueOnly(res.zhong))}</td>}</tr>
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy(`年紫白：今年一白到${gongSay(res.zibai.一白)}，六白到${gongSay(res.zibai.六白)}，八白到${gongSay(res.zibai.八白)}，九紫到${gongSay(res.zibai.九紫)}，书说这几方修造吉；五黄到${gongSay(res.zibai.五黄)}。`)}</p>
            {res.nianKe && <p className="pro-why">{tidy(res.nianKe.ke ? `坐${res.nianKe.shan}山今年逢年克山家（纳音克山运），书说开山、修山要避开或用年月日纳音去制。` : res.nianKe.dongzhi ? `坐${res.nianKe.shan}山冬至后到立春前逢年克山家。` : `坐${res.nianKe.shan}山今年不逢年克山家。`)}</p>}
          </>
        )}
      </div>
    </div>
  );
}
