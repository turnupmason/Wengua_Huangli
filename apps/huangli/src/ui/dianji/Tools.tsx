/**
 * 「典籍」工具：六壬起课、奇门起局、八字合婚。算法在 src/domain/（liuren.ts、qimen.ts、hehun.ts），这里只管输入与显示。
 * 输入后点「测算」才出结果，改了输入不会马上变（创始人 2026-12-06）；结果一步一步用白话讲清楚，不照搬古籍原文。
 * 单独成块按需加载（含 lunar-javascript）。
 */
import { useState, type ReactNode } from 'react';
import { JIAZI, ZHI } from '../../domain/ganzhi';
import { hehun, type HehunResult, type HehunTables } from '../../domain/hehun';
import { JIANG_MEANING, LIUQIN_MEANING, liuren, liurenInputOf, xiangOf, type LiurenPan } from '../../domain/liuren';
import { DOOR_MEANING, GONG_DIR, GONG_NAME, GOD_NAME, STAR_MEANING, pan, qimenGe, qimenJu, type QimenGe, type QimenJu, type QimenPan } from '../../domain/qimen';
import { fetchDianjiData } from '../../services/knowledge';

const pad = (n: number) => String(n).padStart(2, '0');
function nowParts() {
  const d = new Date();
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
const split = (date: string, time: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (time || '12:00').split(':').map(Number);
  return { y, m, d, hh, mm };
};
const searchLink = (q: string) => `#/dianji/search?q=${encodeURIComponent(q)}`;
const ZHI_HOUR: Record<string, string> = { 子: '23–1 点', 丑: '1–3 点', 寅: '3–5 点', 卯: '5–7 点', 辰: '7–9 点', 巳: '9–11 点', 午: '11–13 点', 未: '13–15 点', 申: '15–17 点', 酉: '17–19 点', 戌: '19–21 点', 亥: '21–23 点' };
const ANIMALS = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

/** 输入区 + 「测算」按钮；输入变了而未重新测算时提示。 */
function Form({ title, note, children, onRun, stale, busy }: { title: string; note?: ReactNode; children: ReactNode; onRun: () => void; stale: boolean; busy?: boolean }) {
  return (
    <section className="pro-card">
      <h3>{title}</h3>
      <form
        className="pro-form"
        onSubmit={(e) => {
          e.preventDefault();
          onRun();
        }}
      >
        {children}
        <div className="dj-run pro-wide">
          <button type="submit" disabled={busy}>{busy ? '正在准备…' : '测算'}</button>
          {stale && <span>输入已改动，点「测算」看新结果</span>}
        </div>
      </form>
      {note && <p className="pro-why">{note}</p>}
    </section>
  );
}

function Explain({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pro-card dj-explain">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

// ================= 六壬 =================
/** 地盘固定位置：上巳午未申，左辰卯，右酉戌，下寅丑子亥。 */
const RING_POS: [string, number, number][] = [['巳', 1, 1], ['午', 1, 2], ['未', 1, 3], ['申', 1, 4], ['酉', 2, 4], ['戌', 3, 4], ['亥', 4, 4], ['子', 4, 3], ['丑', 4, 2], ['寅', 4, 1], ['卯', 3, 1], ['辰', 2, 1]];
const JIANG_NAME: Record<string, string> = { 亥: '登明', 戌: '河魁', 酉: '从魁', 申: '传送', 未: '小吉', 午: '胜光', 巳: '太乙', 辰: '天罡', 卯: '太冲', 寅: '功曹', 丑: '大吉', 子: '神后' };

function LiurenTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useState({ date: now.date, time: now.time, manual: false, dayGz: '甲子', hourZhi: '卯', jiang: '子', gui: 'auto' as 'auto' | 'day' | 'night', way: 'B045' as 'B045' | 'B044' });
  const [ran, setRan] = useState<typeof form | null>(null);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  let result: { pan: LiurenPan; qi: string } | null | 'bad' = null;
  if (ran) {
    try {
      const inp = ran.manual ? { dayGz: ran.dayGz, hourZhi: ran.hourZhi, jiang: ran.jiang, qi: '' } : (() => { const p = split(ran.date, ran.time); return liurenInputOf(p.y, p.m, p.d, p.hh, p.mm); })();
      result = { pan: liuren({ ...inp, night: ran.gui === 'auto' ? undefined : ran.gui === 'night', shehai: ran.way }), qi: inp.qi };
    } catch {
      result = 'bad';
    }
  }
  return (
    <div className="dj-tool">
      <Form title="起课" onRun={() => setRan(form)} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} note="六壬以占问的那一刻起课：填上日期和时刻（北京时间），点「测算」。也可以直接输入日干支、时辰和月将，对照书中的例子。">
        {form.manual ? (
          <>
            <label>日干支<select value={form.dayGz} onChange={(e) => set({ dayGz: e.target.value })}>{JIAZI.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label>占时<select value={form.hourZhi} onChange={(e) => set({ hourZhi: e.target.value })}>{[...ZHI].map((z) => <option key={z} value={z}>{z}时（{ZHI_HOUR[z]}）</option>)}</select></label>
            <label>月将<select value={form.jiang} onChange={(e) => set({ jiang: e.target.value })}>{[...ZHI].map((z) => <option key={z} value={z}>{z}（{JIANG_NAME[z]}）</option>)}</select></label>
          </>
        ) : (
          <>
            <label>日期（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
            <label>占问时刻<input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
          </>
        )}
        <label>贵人<select value={form.gui} onChange={(e) => set({ gui: e.target.value as 'auto' })}><option value="auto">按时辰自动（卯至申用昼贵）</option><option value="day">用昼贵</option><option value="night">用夜贵</option></select></label>
        <label>涉害取法<select value={form.way} onChange={(e) => set({ way: e.target.value as 'B045' })}><option value="B045">《六壬大全》数受克深浅（默认）</option><option value="B044">《大六壬指南》先孟后仲</option></select></label>
        <label className="pro-check pro-wide"><input type="checkbox" checked={form.manual} onChange={(e) => set({ manual: e.target.checked })} />直接输入日干支、占时、月将</label>
      </Form>
      {result === 'bad' ? <p className="alm-state is-error">这个日期推算不了，请换一个 1901–2099 年间的日期。</p> : result && <LiurenResult pan={result.pan} qi={result.qi} />}
    </div>
  );
}

function LiurenResult({ pan: p, qi }: { pan: LiurenPan; qi: string }) {
  const zi = (z: string) => ZHI.indexOf(z);
  const { dayGz, hourZhi, jiang } = p.input;
  const ROLE = ['初传：事情的起因、开端', '中传：事情的经过、变化', '末传：事情的结果、归宿'];
  return (
    <>
      <section className="pro-card">
        <h3>
          {dayGz}日 {hourZhi}时 · 月将{jiang}（{JIANG_NAME[jiang]}）
          <small>{p.method}课</small>
        </h3>
        <div className="dj-lr">
          <div className="dj-ring" aria-label="天地盘：每格大字为天盘，小字为天将，最下为地盘">
            {RING_POS.map(([d, row, col]) => (
              <div key={d} style={{ gridRow: row, gridColumn: col }} className={p.chuan.some((c) => c.zhi === p.tian[zi(d)]) ? 'is-chuan' : ''}>
                <b>{p.tian[zi(d)]}</b>
                <small>{p.jiangOf[zi(p.tian[zi(d)])]}</small>
                <i>{d}</i>
              </div>
            ))}
            <div className="dj-ring-c" style={{ gridRow: '2 / 4', gridColumn: '2 / 4' }}>
              <b>{p.method}</b>
              <small>大字天盘 · 小字天将 · 下为地盘</small>
            </div>
          </div>
          <div>
            <table className="dj-ke">
              <caption>四课（从右往左：第一课至第四课）</caption>
              <tbody>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}>{p.jiangOf[zi(k.up)]}</td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}><b>{k.up}</b></td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}>{k.down}</td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i} className="dj-rel">{k.rel === '贼' ? '下贼上' : k.rel === '克' ? '上克下' : '无克'}</td>)}</tr>
              </tbody>
            </table>
            <table className="dj-chuan">
              <caption>三传</caption>
              <thead><tr><th></th><th>支</th><th>天将</th><th>六亲</th></tr></thead>
              <tbody>
                {p.chuan.map((c, i) => (
                  <tr key={i}>
                    <th>{'初中末'[i]}传</th>
                    <td><b>{c.zhi}</b>{c.kong && <small className="dj-kong">空</small>}</td>
                    <td>{c.jiang}</td>
                    <td>{c.liuqin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Explain title="第一步：这一课是怎么排出来的">
        <ol className="dj-steps">
          <li>
            <b>定日、时、月将。</b>占问的这一天是 {dayGz} 日，时辰是 {hourZhi} 时（{ZHI_HOUR[hourZhi]}）。{qi ? `这时在「${qi}」之后，` : ''}月将是 {jiang}（{JIANG_NAME[jiang]}）。月将代表太阳所在的位置，每过一个中气换一次。
          </li>
          <li>
            <b>排天地盘。</b>地盘是固定的十二地支（上图每格最下面的小字）。把月将 {jiang} 放在占时 {hourZhi} 上，其余地支依次顺排，就是天盘（每格的大字）。
          </li>
          <li>
            <b>起四课。</b>日干 {dayGz[0]} 按「日干寄宫」寄在地盘上（甲寄寅、乙寄辰……），它上面的天盘字 {p.ke[0].up} 是第一课，再往上推得第二课 {p.ke[1].up}；日支 {dayGz[1]} 上面的天盘字 {p.ke[2].up} 是第三课，再往上推得第四课 {p.ke[3].up}。第一、二课代表问事的人自己，第三、四课代表对方或所问的事。
          </li>
          <li>
            <b>取三传。</b>看四课上下有没有相克：下面克上面叫「贼」，上面克下面叫「克」。按九种固定的规则（九宗门）选出第一传，再由它推出第二、三传。这一课的取法：
            <ul>{p.steps.slice(1).map((s, i) => <li key={i}>{s}</li>)}</ul>
          </li>
          <li>
            <b>布天将。</b>按日干和昼夜找到「贵人」：这一课用{p.gui.night ? '夜贵' : '昼贵'}，贵人在天盘 {p.gui.zhi} 上，{p.gui.shun ? '顺时针' : '逆时针'}排出其余十一位天将。
          </li>
        </ol>
      </Explain>

      <Explain title="第二步：三传说了什么">
        <p className="dj-lead">三传是一课的主线。初传看起因，中传看经过，末传看结果；每一传乘的天将和它与日干的关系（六亲），说明那一段是什么性质的事。</p>
        <ul className="dj-cards">
          {p.chuan.map((c, i) => {
            const x = xiangOf(c.jiang, c.zhi);
            return (
              <li key={i}>
                <b>{ROLE[i]}</b>
                <p>
                  {c.zhi}，乘<em>{c.jiang}</em>——{JIANG_MEANING[c.jiang]}。{x && `书中把${c.jiang}临${c.zhi}叫作「${x}」。`}
                </p>
                <p>
                  六亲为<em>{c.liuqin}</em>：{LIUQIN_MEANING[c.liuqin]}。{c.kong && '这一传落在旬空，书中认为所主之事多半落空或不实。'}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="dj-lead">
          书中的看法：初传凶、末传吉，事情先难后好；初传吉、末传凶，先好后坏。末传克初传，祸小；初传克末传，祸重。
          这一课三传依次为 {p.chuan.map((c) => `${c.zhi}（${c.jiang}）`).join(' → ')}。
        </p>
      </Explain>

      <Explain title="第三步：这一课属于什么课体">
        {p.keti.length ? (
          <ul className="dj-keti">
            {p.keti.map((k) => (
              <li key={k.name}>
                <b>{k.name}</b>
                <span>{k.note}</span>
                <small>{k.src}</small>
                <a href={searchLink(k.name.replace(/[（(].*$/, ''))}>在典籍里查这一课</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dj-lead">这一课没有能直接判定的特殊课体。</p>
        )}
        <p className="dj-lead">
          本旬（以 {p.xun.head} 为首的十天）里 {p.xun.kong.join('、')} 两支为「空亡」，落在空亡的传所主之事多不实；{p.xun.ding} 为「丁神」，主变动。
          需要问事人的年命、行年或当月旺衰才能判定的课体，这里没有列出。
        </p>
        <p className="dj-related">
          <a href="#/dianji/book?b=B045">《六壬大全》</a>
          <a href="#/dianji/book?b=B044">《大六壬指南》</a>
        </p>
      </Explain>
    </>
  );
}

// ================= 奇门 =================
const LUOSHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];

function QimenTool() {
  const [now] = useState(nowParts);
  const [form, setForm] = useState({ date: now.date, time: now.time, ji: 'kun' as 'kun' | 'gen', thr: 8 });
  const [ran, setRan] = useState<typeof form | null>(null);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  let r: { ju: QimenJu; pn: QimenPan; ge: QimenGe[] } | null | 'bad' = null;
  if (ran) {
    try {
      const p = split(ran.date, ran.time);
      const ju = qimenJu(p.y, p.m, p.d, p.hh, ran.thr);
      const pn = pan(ju.yang, ju.ju, JIAZI.indexOf(ju.hourGz), ju.yang || ran.ji === 'kun' ? 2 : 8);
      r = { ju, pn, ge: qimenGe(pn, ju.dayGz, ju.hourGz) };
    } catch {
      r = 'bad';
    }
  }
  return (
    <div className="dj-tool">
      <Form title="起局" onRun={() => setRan(form)} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} note="奇门按时辰起局：填上要看的日期和时刻（北京时间），点「测算」。每个时辰（两小时）一局。">
        <label>日期（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
        <label>时刻<input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <label>阴遁中五寄宫<select value={form.ji} onChange={(e) => set({ ji: e.target.value as 'kun' })}><option value="kun">寄坤二宫（多数书的说法）</option><option value="gen">寄艮八宫（另一说）</option></select></label>
        <label>置闰<select value={form.thr} onChange={(e) => set({ thr: Number(e.target.value) })}><option value={8}>超前 8 日置闰（《奇门遁甲统宗》）</option><option value={7}>超前 7 日置闰（《御定奇门宝鉴》）</option></select></label>
      </Form>
      {r === 'bad' ? <p className="alm-state is-error">这个日期推算不了，请换一个 1901–2099 年间的日期。</p> : r && <QimenResult {...r} gen={ran?.ji === 'gen'} />}
    </div>
  );
}

function QimenResult({ ju, pn, ge, gen }: { ju: QimenJu; pn: QimenPan; ge: QimenGe[]; gen: boolean }) {
  const juName = `${ju.yang ? '阳' : '阴'}遁${'一二三四五六七八九'[ju.ju - 1]}局`;
  const good = [1, 8, 3, 4, 9, 2, 7, 6].filter((q) => DOOR_MEANING[pn.men[q]]?.ji === '吉' && !ge.some((g) => g.gong === q && !g.ji));
  return (
    <>
      <section className="pro-card">
        <h3>
          {juName}
          <small>{ju.dayGz}日 {ju.hourGz}时 · {ju.jieqi}{ju.run ? '（闰）' : ''}{ju.yuan}元</small>
        </h3>
        <div className="dj-jiugong" aria-label="九宫盘（上南下北）">
          {LUOSHU.flat().map((q) => (
            <div key={q} className={q === pn.fuAt ? 'is-fu' : ''}>
              <span className="dj-gn">{GONG_NAME[q]}宫 · {GONG_DIR[q]}</span>
              {q === 5 ? (
                <>
                  <b className="dj-gz">{pn.di[5]}</b>
                  <small>中宫寄{ju.yang || !gen ? '坤' : '艮'}</small>
                </>
              ) : (
                <>
                  <small className="dj-shen">{GOD_NAME[pn.shen[q]]}</small>
                  <span>天{pn.tian[q][0]}星</span>
                  <b className="dj-gz">{pn.tian[q][1]}</b>
                  <span className="dj-men">{pn.men[q]}门</span>
                  <small className="dj-di">地盘 {pn.di[q]}</small>
                </>
              )}
            </div>
          ))}
        </div>
        <p className="pro-why">图上南下北、左东右西。每宫从上到下：八神、九星、天盘干（大字）、八门、地盘干。红框是值符所在的宫。</p>
      </section>

      <Explain title="第一步：这一局是怎么定的">
        <ol className="dj-steps">
          <li>
            <b>阴遁还是阳遁。</b>冬至以后到芒种用阳遁，夏至以后到大雪用阴遁。现在属「{ju.jieqi}」，所以用{ju.yang ? '阳遁' : '阴遁'}。
          </li>
          <li>
            <b>上中下元。</b>每个节气十五天，分上、中、下三元，每元五天。本元从 {ju.futou} 那天（称「符头」）算起，今天在{ju.yuan}元。
            {ju.run ? '这一段是「闰」：节气来得晚，书中规定在芒种或大雪之后把上一节重复一遍。' : ju.diff === null ? '' : ju.diff > 0 ? `符头比节气早 ${ju.diff} 天到（叫「超神」），书中规定仍从符头起用新节气。` : ju.diff < 0 ? `节气比符头早 ${-ju.diff} 天到（叫「接气」），书中规定等符头到了才换新节气。` : '符头和节气同一天到，叫「正授」。'}
          </li>
          <li>
            <b>局数。</b>{ju.jieqi}{ju.yuan}元用第 {ju.ju} 局，所以是「{juName}」。地盘上的戊己庚辛壬癸丁丙乙九个字，就按这个局数排进九宫。
          </li>
          <li>
            <b>值符与值使。</b>时辰 {ju.hourGz} 属于以甲开头的一旬，这一旬的领头星叫「值符」，是天{pn.zhifu}星，它被移到时干所在的{GONG_NAME[pn.fuAt]}宫（{GONG_DIR[pn.fuAt]}）；领头的门叫「值使」，是{pn.zhishi}门，它走到了{GONG_NAME[pn.shiAt]}宫（{GONG_DIR[pn.shiAt]}）。其余星、门跟着转，就成了上图。
          </li>
        </ol>
      </Explain>

      <Explain title="第二步：九个方位各主什么">
        <p className="dj-lead">奇门主要看「门」：开、休、生三门是吉门，伤、死、惊是凶门，杜、景为中平。再看星的吉凶（辅、禽、心大吉，冲、任小吉，英、柱小凶，蓬、芮大凶）。</p>
        <ul className="dj-cards">
          {[9, 2, 7, 6, 1, 8, 3, 4].map((q) => {
            const d = DOOR_MEANING[pn.men[q]];
            const s = STAR_MEANING[pn.tian[q][0][0]];
            return (
              <li key={q} className={d?.ji === '吉' ? 'is-ji' : d?.ji === '凶' ? 'is-xiong' : ''}>
                <b>{GONG_DIR[q]}（{GONG_NAME[q]}宫）</b>
                <p>
                  <em>{pn.men[q]}门</em>，{d?.ji}门：{d?.good}。
                </p>
                <p>
                  天{pn.tian[q][0][0]}星，{s?.ji}：{s?.good}。八神是{GOD_NAME[pn.shen[q]]}。
                </p>
              </li>
            );
          })}
        </ul>
        <p className="dj-lead">
          {good.length ? `这个时辰的吉方：${good.map((q) => `${GONG_DIR[q]}（${pn.men[q]}门）`).join('、')}。要出门办事、求财、见人，可以往这些方向。` : '这个时辰三吉门所在的方位都碰上了凶格，没有理想的吉方。'}
        </p>
      </Explain>

      <Explain title="第三步：盘中的格局">
        {ge.length ? (
          <ul className="dj-keti">
            {ge.map((g, i) => (
              <li key={i} className={g.ji ? 'is-ji' : 'is-xiong'}>
                <b>{g.name}</b>
                <span>{g.gong ? `${GONG_DIR[g.gong]}（${GONG_NAME[g.gong]}宫）：` : ''}{g.note}</span>
                <a href={searchLink(g.name.replace(/[（(].*$/, ''))}>在典籍里查</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dj-lead">这个时辰没有出现书中列出的吉格或凶格，是平常的一局。</p>
        )}
        <p className="dj-lead">「格局」是天盘干与地盘干、门与宫的特殊组合。吉格（如青龙返首、飞鸟跌穴）主事顺利；凶格（如大格、刑格、门迫、三奇入墓）主阻碍，那个方位就不宜用。</p>
        <p className="dj-related">
          <a href="#/dianji/book?b=B046">《奇门遁甲统宗》</a>
          <a href="#/dianji/book?b=B047">《御定奇门宝鉴》</a>
        </p>
      </Explain>
    </>
  );
}

// ================= 合婚 =================
const TABLES = ['sources/data/B080-hehun.json', 'sources/data/B080-peihun.json', 'sources/data/B050-60nv.json'];
let tablesP: Promise<HehunTables> | null = null;
const loadTables = () => {
  tablesP ??= Promise.all(TABLES.map((p) => fetchDianjiData(p))).then(([a, b, c]) => ({ hehun: JSON.parse(a.text), peihun: JSON.parse(b.text), nv60: JSON.parse(c.text) }));
  tablesP.catch(() => (tablesP = null));
  return tablesP;
};

function HehunTool() {
  const [form, setForm] = useState({ md: '1990-05-01', mt: '', fd: '1992-08-15', ft: '' });
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<HehunResult | 'bad' | 'net' | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const run = async () => {
    setBusy(true);
    setRan(form);
    try {
      const t = await loadTables();
      const P = (d: string, tm: string) => ({ ...split(d, tm || '12:00'), hh: tm ? Number(tm.split(':')[0]) : null });
      try {
        setRes(hehun(P(form.md, form.mt), P(form.fd, form.ft), t));
      } catch {
        setRes('bad');
      }
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  };
  const animal = (gz: string) => ANIMALS[ZHI.indexOf(gz[1])];
  return (
    <div className="dj-tool">
      <Form title="双方生辰" onRun={run} busy={busy} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} note="填上两人的出生日期（公历）；知道出生时刻就一起填，不知道可以空着。生辰只在这台设备上计算，不会上传。">
        <label>男方出生日期<input type="date" value={form.md} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && set({ md: e.target.value })} /></label>
        <label>男方出生时刻（可空）<input type="time" value={form.mt} onChange={(e) => set({ mt: e.target.value })} /></label>
        <label>女方出生日期<input type="date" value={form.fd} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && set({ fd: e.target.value })} /></label>
        <label>女方出生时刻（可空）<input type="time" value={form.ft} onChange={(e) => set({ ft: e.target.value })} /></label>
      </Form>
      {res === 'net' ? (
        <p className="alm-state is-error">合婚用的资料暂时取不到，稍后再试。</p>
      ) : res === 'bad' ? (
        <p className="alm-state is-error">这个日期推算不了，请换一个 1901–2099 年间的日期。</p>
      ) : (
        res && (
          <>
            <section className="pro-card">
              <h3>
                总的来看
                <small>男方 {res.male.year} 年生（属{animal(res.male.year)}） · 女方 {res.female.year} 年生（属{animal(res.female.year)}）</small>
              </h3>
              <p className="dj-lead">{res.summary}</p>
              <ul className="dj-tally">
                {res.items.filter((i) => i.verdict !== '参考').map((i) => <li key={i.method} className={`v-${i.verdict}`}>{i.method}<em>{i.verdict}</em></li>)}
              </ul>
            </section>
            {res.items.map((it) => (
              <section key={it.method} className={`pro-card dj-hehun-item v-${it.verdict}`}>
                <h3>
                  {it.method}
                  <em>{it.verdict}</em>
                </h3>
                <p className="dj-about"><span>这是什么方法</span>{it.about}</p>
                <p className="dj-res"><span>你们的结果</span>{it.text}</p>
                <small className="dj-src">出处：{it.src}</small>
              </section>
            ))}
            <p className="dj-related">
              <a href="#/dianji/book?b=B080">读《八字合婚》</a>
              <a href="#/pick?e=jiaqu">挑结婚的日子（选日子 › 婚嫁）</a>
            </p>
          </>
        )
      )}
    </div>
  );
}

export default function Tools({ id }: { id: string }) {
  if (id === 'liuren') return <LiurenTool />;
  if (id === 'qimen') return <QimenTool />;
  return <HehunTool />;
}
