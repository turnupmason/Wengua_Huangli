/**
 * 「典籍」工具：六壬起课、奇门起局、八字合婚。算法在 src/domain/（liuren.ts、qimen.ts、hehun.ts），这里只管输入与显示。
 * 单独成块按需加载（含 lunar-javascript）。
 */
import { useMemo, useState } from 'react';
import { JIAZI, ZHI } from '../../domain/ganzhi';
import { hehun, type HehunResult, type HehunTables } from '../../domain/hehun';
import { liuren, liurenInputOf, type LiurenPan } from '../../domain/liuren';
import { GOD_NAME, GONG_NAME, pan, qimenGe, qimenJu } from '../../domain/qimen';
import { fetchDianjiData } from '../../services/knowledge';
import { useRemote } from '../common';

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

function DateTime({ date, time, onDate, onTime, timeLabel = '时刻' }: { date: string; time: string; onDate: (s: string) => void; onTime: (s: string) => void; timeLabel?: string }) {
  return (
    <>
      <label>
        日期（公历）
        <input type="date" value={date} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && onDate(e.target.value)} />
      </label>
      <label>
        {timeLabel}（北京时间）
        <input type="time" value={time} onChange={(e) => onTime(e.target.value)} />
      </label>
    </>
  );
}

// ---------------- 六壬 ----------------
/** 地盘固定位置：上巳午未申，左辰卯，右酉戌，下寅丑子亥。 */
const RING_POS: [string, number, number][] = [['巳', 1, 1], ['午', 1, 2], ['未', 1, 3], ['申', 1, 4], ['酉', 2, 4], ['戌', 3, 4], ['亥', 4, 4], ['子', 4, 3], ['丑', 4, 2], ['寅', 4, 1], ['卯', 3, 1], ['辰', 2, 1]];

function LiurenTool() {
  const [now] = useState(nowParts);
  const [date, setDate] = useState(now.date);
  const [time, setTime] = useState(now.time);
  const [manual, setManual] = useState(false);
  const [dayGz, setDayGz] = useState('甲子');
  const [hourZhi, setHourZhi] = useState('卯');
  const [jiang, setJiang] = useState('子');
  const [gui, setGui] = useState<'auto' | 'day' | 'night'>('auto');
  const [way, setWay] = useState<'B045' | 'B044'>('B045');
  const r = useMemo(() => {
    try {
      const inp = manual ? { dayGz, hourZhi, jiang, qi: '' } : (() => { const p = split(date, time); return liurenInputOf(p.y, p.m, p.d, p.hh, p.mm); })();
      return { inp, pan: liuren({ ...inp, night: gui === 'auto' ? undefined : gui === 'night', shehai: way }) };
    } catch {
      return null;
    }
  }, [manual, date, time, dayGz, hourZhi, jiang, gui, way]);
  return (
    <div className="dj-tool">
      <section className="pro-card">
        <h3>起课</h3>
        <div className="pro-form">
          {manual ? (
            <>
              <label>日干支<select value={dayGz} onChange={(e) => setDayGz(e.target.value)}>{JIAZI.map((g) => <option key={g}>{g}</option>)}</select></label>
              <label>占时<select value={hourZhi} onChange={(e) => setHourZhi(e.target.value)}>{[...ZHI].map((z) => <option key={z}>{z}</option>)}</select></label>
              <label>月将<select value={jiang} onChange={(e) => setJiang(e.target.value)}>{[...ZHI].map((z) => <option key={z}>{z}</option>)}</select></label>
            </>
          ) : (
            <DateTime date={date} time={time} onDate={setDate} onTime={setTime} timeLabel="占时" />
          )}
          <label>贵人<select value={gui} onChange={(e) => setGui(e.target.value as 'auto')}><option value="auto">按时（卯至申昼贵）</option><option value="day">昼贵</option><option value="night">夜贵</option></select></label>
          <label>涉害<select value={way} onChange={(e) => setWay(e.target.value as 'B045')}><option value="B045">《六壬大全》计数（默认）</option><option value="B044">《大六壬指南》孟深仲浅</option></select></label>
          <label className="pro-check pro-wide"><input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />直接输入日干支、占时、月将（对照书中例式）</label>
        </div>
      </section>
      {r ? <LiurenResult pan={r.pan} qi={r.inp.qi} /> : <p className="alm-state is-error">日期不在可推算范围内。</p>}
    </div>
  );
}

function LiurenResult({ pan: p, qi }: { pan: LiurenPan; qi: string }) {
  const zi = (z: string) => ZHI.indexOf(z);
  return (
    <>
      <section className="pro-card">
        <h3>
          {p.input.dayGz}日 {p.input.hourZhi}时 {p.input.jiang}将<small>{qi && `${qi}后 · `}{p.gui.night ? '夜' : '昼'}贵{p.gui.zhi}临{p.gui.di}，{p.gui.shun ? '顺' : '逆'}行 · 旬首{p.xun.head} 空亡{p.xun.kong.join('')} 丁神{p.xun.ding}</small>
        </h3>
        <div className="dj-lr">
          <div className="dj-ring" aria-label="天地盘：每格上为天盘与天将，下为地盘">
            {RING_POS.map(([d, row, col]) => (
              <div key={d} style={{ gridRow: row, gridColumn: col }} className={p.chuan.some((c) => c.zhi === p.tian[zi(d)]) ? 'is-chuan' : ''}>
                <b>{p.tian[zi(d)]}</b>
                <small>{p.jiangOf[zi(p.tian[zi(d)])]}</small>
                <i>{d}</i>
              </div>
            ))}
            <div className="dj-ring-c" style={{ gridRow: '2 / 4', gridColumn: '2 / 4' }}>
              <b>{p.method}</b>
              <small>天盘 · 天将 · 地盘</small>
            </div>
          </div>
          <div>
            <table className="dj-ke">
              <caption>四课（右起第一课）</caption>
              <tbody>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}>{p.jiangOf[zi(k.up)]}</td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}><b>{k.up}</b></td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i}>{k.down}</td>)}</tr>
                <tr>{[...p.ke].reverse().map((k, i) => <td key={i} className="dj-rel">{k.rel === '贼' ? '下贼上' : k.rel === '克' ? '上克下' : '—'}</td>)}</tr>
              </tbody>
            </table>
            <table className="dj-chuan">
              <caption>三传</caption>
              <thead><tr><th></th><th>遁干</th><th>支</th><th>天将</th><th>六亲</th></tr></thead>
              <tbody>
                {p.chuan.map((c, i) => (
                  <tr key={i}>
                    <th>{'初中末'[i]}传</th>
                    <td>{c.dun || '—'}</td>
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
      <section className="pro-card">
        <h3>取传经过</h3>
        <ol className="dj-steps">{p.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>
      <section className="pro-card">
        <h3>课体<small>条件能由盘面直接判定的；需行年、太岁、旺相者未判</small></h3>
        <ul className="dj-keti">
          {p.keti.map((k) => (
            <li key={k.name}>
              <b>{k.name}</b>
              <span>{k.note}</span>
              <small>{k.src}</small>
              <a href={searchLink(k.name.replace(/[（(].*$/, ''))}>查典籍（课经集、毕法赋）</a>
            </li>
          ))}
        </ul>
        <p className="dj-related">
          <a href="#/dianji/book?b=B045&d=knowledge%2Fliuren%2FB045%2F11-%E6%AF%95%E6%B3%95%E8%B5%8B.md">毕法赋一百法</a>
          <a href="#/dianji/book?b=B044">大六壬指南：天将临支象名</a>
        </p>
      </section>
    </>
  );
}

// ---------------- 奇门 ----------------
const LUOSHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];

function QimenTool() {
  const [now] = useState(nowParts);
  const [date, setDate] = useState(now.date);
  const [time, setTime] = useState(now.time);
  const [ji, setJi] = useState<'kun' | 'gen'>('kun');
  const [thr, setThr] = useState(8);
  const r = useMemo(() => {
    try {
      const p = split(date, time);
      const ju = qimenJu(p.y, p.m, p.d, p.hh, thr);
      const pn = pan(ju.yang, ju.ju, JIAZI.indexOf(ju.hourGz), ju.yang || ji === 'kun' ? 2 : 8);
      return { ju, pn, ge: qimenGe(pn, ju.dayGz, ju.hourGz) };
    } catch {
      return null;
    }
  }, [date, time, ji, thr]);
  return (
    <div className="dj-tool">
      <section className="pro-card">
        <h3>起局</h3>
        <div className="pro-form">
          <DateTime date={date} time={time} onDate={setDate} onTime={setTime} />
          <label>阴遁中五寄宫<select value={ji} onChange={(e) => setJi(e.target.value as 'kun')}><option value="kun">寄坤二（两书主说）</option><option value="gen">寄艮八（一本；汉阴居士歌例）</option></select></label>
          <label>置闰阈值<select value={thr} onChange={(e) => setThr(Number(e.target.value))}><option value={8}>超神 8 日置闰（复现 B046 康熙例）</option><option value={7}>超神 7 日（B047「符头先到七日便当作闰」）</option></select></label>
        </div>
      </section>
      {!r ? (
        <p className="alm-state is-error">日期不在可推算范围内（1901–2099）。</p>
      ) : (
        <>
          <section className="pro-card">
            <h3>
              {r.ju.yang ? '阳' : '阴'}遁{'一二三四五六七八九'[r.ju.ju - 1]}局
              <small>{r.ju.jieqi}{r.ju.run ? '（闰奇）' : ''}{r.ju.yuan}元 · 符头 {r.ju.futou}{r.ju.diff === null ? '' : r.ju.diff > 0 ? ` 超神${r.ju.diff}日` : r.ju.diff < 0 ? ` 接气${-r.ju.diff}日` : ' 正授'} · {r.ju.dayGz}日 {r.ju.hourGz}时 · 值符天{r.pn.zhifu}加{GONG_NAME[r.pn.fuAt]}，值使{r.pn.zhishi}门加{GONG_NAME[r.pn.shiAt]}</small>
            </h3>
            <div className="dj-jiugong" aria-label="九宫盘（上南下北）">
              {LUOSHU.flat().map((q) => (
                <div key={q} className={q === r.pn.fuAt ? 'is-fu' : ''}>
                  <span className="dj-gn">{GONG_NAME[q]}{q}</span>
                  {q === 5 ? (
                    <>
                      <b className="dj-gz">{r.pn.di[5]}</b>
                      <small>中五寄{r.ju.yang || ji === 'kun' ? '坤' : '艮'}</small>
                    </>
                  ) : (
                    <>
                      <small className="dj-shen">{GOD_NAME[r.pn.shen[q]]}</small>
                      <span>天{r.pn.tian[q][0]}</span>
                      <b className="dj-gz">{r.pn.tian[q][1]}</b>
                      <span className="dj-men">{r.pn.men[q]}门</span>
                      <small className="dj-di">地 {r.pn.di[q]}</small>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section className="pro-card">
            <h3>格局<small>B046 第四节、B047；只列能由盘面直接判定的</small></h3>
            {r.ge.length ? (
              <ul className="dj-keti">
                {r.ge.map((g, i) => (
                  <li key={i} className={g.ji ? 'is-ji' : 'is-xiong'}>
                    <b>{g.name}</b>
                    <span>{g.gong ? `${GONG_NAME[g.gong]}宫 · ` : ''}{g.note}</span>
                    <a href={searchLink(g.name.replace(/[（(].*$/, ''))}>查典籍</a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pro-intro">此时未见所列吉凶格。</p>
            )}
            <p className="dj-related">
              <a href="#/dianji/book?b=B046">奇门遁甲统宗</a>
              <a href="#/dianji/book?b=B047">御定奇门宝鉴</a>
              <a href="#/dianji/data?p=sources%2Fdata%2FB046-qimen-1080ju.json">1 080 盘全表</a>
            </p>
          </section>
        </>
      )}
    </div>
  );
}

// ---------------- 合婚 ----------------
function useHehunTables() {
  return useRemote<HehunTables>('hehun-tables', async () => {
    const [a, b, c] = await Promise.all(['sources/data/B080-hehun.json', 'sources/data/B080-peihun.json', 'sources/data/B050-60nv.json'].map((p) => fetchDianjiData(p)));
    return { hehun: JSON.parse(a.text), peihun: JSON.parse(b.text), nv60: JSON.parse(c.text) };
  });
}

function HehunTool() {
  const [m, setM] = useState({ date: '1990-05-01', time: '' });
  const [f, setF] = useState({ date: '1992-08-15', time: '' });
  const tables = useHehunTables();
  const res: HehunResult | null = useMemo(() => {
    if (!tables.data) return null;
    try {
      const P = (x: { date: string; time: string }) => ({ ...split(x.date, x.time || '12:00'), hh: x.time ? Number(x.time.split(':')[0]) : null });
      return hehun(P(m), P(f), tables.data);
    } catch {
      return null;
    }
  }, [m, f, tables.data]);
  return (
    <div className="dj-tool">
      <section className="pro-card">
        <h3>双方生辰<small>时辰不知可空，空则不看时柱</small></h3>
        <div className="pro-form">
          <label>男方出生日期<input type="date" value={m.date} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && setM({ ...m, date: e.target.value })} /></label>
          <label>男方出生时刻<input type="time" value={m.time} onChange={(e) => setM({ ...m, time: e.target.value })} /></label>
          <label>女方出生日期<input type="date" value={f.date} min="1901-01-01" max="2099-12-31" onChange={(e) => e.target.value && setF({ ...f, date: e.target.value })} /></label>
          <label>女方出生时刻<input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></label>
        </div>
        <p className="pro-why">生辰只在这台设备上计算，不上传。各法结论并列，不合成总分；B080 作者自己也说纳音、属相不可单用，正宗做法是两造八字合看、以用神互补为本。</p>
      </section>
      {tables.error ? (
        <p className="alm-state is-error">合婚用的数据表取不到，稍后再试。</p>
      ) : !res ? (
        <p className="alm-state">正在取合婚表…</p>
      ) : (
        <section className="pro-card">
          <h3>
            各法结论
            <small>男 {res.male.year}年（{res.male.nayin}） · 女 {res.female.year}年（{res.female.nayin}）</small>
          </h3>
          <ul className="dj-hehun">
            {res.items.map((it) => (
              <li key={it.method} className={`v-${it.verdict}`}>
                <b>{it.method}</b>
                <em>{it.verdict}</em>
                <span>{it.text}</span>
                <small>{it.src}</small>
              </li>
            ))}
          </ul>
          <p className="dj-related">
            <a href="#/dianji/book?b=B080">八字合婚整理稿</a>
            <a href="#/dianji/data?p=sources%2Fdata%2FB050-60nv.json">六十女全表</a>
            <a href="#/pick?e=jiaqu">按女命选嫁娶日（选日子 › 婚嫁）</a>
          </p>
        </section>
      )}
    </div>
  );
}

export default function Tools({ id }: { id: string }) {
  if (id === 'liuren') return <LiurenTool />;
  if (id === 'qimen') return <QimenTool />;
  return <HehunTool />;
}
