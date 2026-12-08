/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：一家之主生日、妻子生日、房子大门朝向（内部存坐山）。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。界面只说大门朝哪边，不让用户懂「坐山」。
 * 创始人 2026-12-07：会员按事选日必须先填生日与大门朝向（更准）；直接说人——夫妻填丈夫、妻子，单身填自己。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Lunar, LunarYear } from 'lunar-javascript';
import { SHAN_RING, menXiang, zhuPlain } from '../domain/almanacShared';
import { useJia, zhuOf, type Jia } from '../services/jia';

/** 大门朝向的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => SHAN_RING[Math.round((((deg + 180) % 360) + 360) % 360 / 15) % 24];
/** 按大门朝向从北起顺时针排的选项。 */
const OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const deg = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)}°`;

export function jiaSummary(j: Jia): string {
  const z = zhuOf(j);
  return z ? zhuPlain(z, j.single) : '';
}

/** 按事选日要用的两项是否已填（大门朝向可选「还没有房子」）。 */
export const jiaReady = (j: Jia) => !!(j.birth && (j.shan || j.noHouse));

const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const DAY_CN = (d: number) => (d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${'一二三四五六七八九'[d - 21]}` : '三十');
const pad = (n: number) => String(n).padStart(2, '0');

/** 生日：公历或农历（AI 用户 u1：只记得农历生日）。农历换成公历存，服务器只收推出的生年干支。 */
function BirthInput({ label, value, onChange, required, y0 = 1980 }: { label: string; value?: string; onChange: (v: string) => void; required?: boolean; y0?: number }) {
  const [lunar, setLunar] = useState(false);
  const [ly, setLy] = useState(y0);
  const [lm, setLm] = useState(1);
  const [ld, setLd] = useState(1);
  const months = useMemo(() => LunarYear.fromYear(ly).getMonthsInYear().map((m: { getMonth: () => number; getDayCount: () => number }) => ({ m: m.getMonth(), n: m.getDayCount() })), [ly]);
  const dayCount = months.find((x: { m: number }) => x.m === lm)?.n ?? 30;
  const apply = (y: number, m: number, d: number) => {
    setLy(y);
    setLm(m);
    setLd(d);
    try {
      const s = Lunar.fromYmd(y, m, Math.min(d, 30)).getSolar();
      onChange(`${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`);
    } catch {
      /* 这个农历日不存在（如小月三十）：不改 */
    }
  };
  const thisYear = new Date().getFullYear();
  return (
    <div className="alm-jia-birth">
      <span className="alm-jia-label">{label}{required ? '（必填）' : ''}</span>
      <div className="alm-jia-cal" role="radiogroup" aria-label={`${label}按公历还是农历`}>
        <button type="button" role="radio" aria-checked={!lunar} onClick={() => setLunar(false)}>公历</button>
        <button type="button" role="radio" aria-checked={lunar} onClick={() => setLunar(true)}>农历</button>
      </div>
      {lunar ? (
        <div className="alm-jia-lunar">
          <select aria-label="农历年" value={ly} onChange={(e) => apply(Number(e.target.value), lm, ld)}>
            {Array.from({ length: thisYear - 1901 + 1 }, (_, i) => thisYear - i).map((y) => <option key={y} value={y}>{y}年</option>)}
          </select>
          <select aria-label="农历月" value={lm} onChange={(e) => apply(ly, Number(e.target.value), ld)}>
            {months.map((x: { m: number }) => <option key={x.m} value={x.m}>{x.m < 0 ? '闰' : ''}{MONTH_CN[Math.abs(x.m)]}月</option>)}
          </select>
          <select aria-label="农历日" value={ld} onChange={(e) => apply(ly, lm, Number(e.target.value))}>
            {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{DAY_CN(d)}</option>)}
          </select>
          {value && <small className="alm-jia-small">换成公历是 {value}</small>}
        </div>
      ) : (
        <input type="date" aria-label={label} value={value ?? ''} required={required} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

/** 八个大方向（大门朝向 → 坐山），先给这八个，24 个细分放在「更细」（AI 用户 u1）。 */
const EIGHT: [string, string][] = [['北', '午'], ['东北', '坤'], ['东', '酉'], ['东南', '乾'], ['南', '子'], ['西南', '艮'], ['西', '卯'], ['西北', '巽']];

function Direction({ value, onChange, allowNone, none, onNone }: { value?: string; onChange: (s: string) => void; allowNone?: boolean; none?: boolean; onNone?: (v: boolean) => void }) {
  const [input, setInput] = useState('');
  // 全角数字、全角点也认（AI 用户 u5）
  const degIn = input.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const ok = /^\d{1,3}(\.\d+)?$/.test(degIn) && Number(degIn) < 360;
  return (
    <>
      <div className="alm-jia-eight" role="radiogroup" aria-label="大门朝向">
        {EIGHT.map(([d, s]) => <button key={d} type="button" role="radio" aria-checked={!none && value === s} onClick={() => { onNone?.(false); onChange(s); }}>{d}</button>)}
        {allowNone && <button type="button" role="radio" aria-checked={!!none} className="none" onClick={() => { onNone?.(true); onChange(''); }}>还没有房子／不看房子</button>}
      </div>
      <details className="alm-jia-fine">
        <summary>更细：24 个方向，或用指南针度数</summary>
        <div className="alm-jia-compass">
          <p>站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门）：</p>
          <input inputMode="decimal" placeholder="例如 175" value={input} onChange={(e) => setInput(e.target.value)} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} onClick={() => { onNone?.(false); onChange(shanFromFacing(Number(degIn))); }}>确定</button>
          {input.trim() !== '' && !ok && <p className="alm-jia-small alm-jia-err">请填 0 到 359 之间的度数，例如 175。</p>}
          <p className="alm-jia-small">手机拿平，离开铁器、电器一米以上，读数稳定了再记。</p>
        </div>
        <label>
          <span>24 个方向</span>
          <select value={value ?? ''} onChange={(e) => { onNone?.(false); onChange(e.target.value); }}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}）</option>;
            })}
          </select>
        </label>
      </details>
      {value && !none && <p className="alm-jia-small">已选：大门朝{menXiang(value).dir}</p>}
    </>
  );
}

/** onSaved：点「保存」后通知页面（页面据此算好后浮出「已算好」）。改动先放在草稿里，点「保存」才生效（创始人 2026-12-07：动一下就更新，人不知道点没点）。 */
export function JiaCard({ need, onSaved }: { need?: boolean; onSaved?: () => void }) {
  const [jia, save] = useJia();
  const [draft, setDraft] = useState<Jia>(jia);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => setDraft(jia), [jia]);
  const set = (k: keyof Jia, v: string) => setDraft({ ...draft, [k]: v || undefined });
  const one = !!draft.single;
  const me = one ? '你' : '丈夫';
  const sum = jiaSummary(jia);
  const today = new Date().toISOString().slice(0, 10);
  const places = draft.places ?? [];
  const kids = draft.kids ?? [];
  const missing = [one && !draft.sex && '性别', !draft.birth && `${me}的生日`, !draft.shan && !draft.noHouse && '大门朝向', places.some((p) => !p.name.trim() || !p.shan) && '另一处的名称或朝向', kids.some((k) => !k.name.trim() || !k.birth) && '孩子的称呼或生日'].filter(Boolean);
  const wrong = [draft.birth && draft.birth > today && `${me}的生日晚于今天`, draft.nvBirth && draft.nvBirth > today && '妻子的生日晚于今天'].filter(Boolean);
  const dirty = JSON.stringify(draft) !== JSON.stringify(jia);
  const setPlace = (i: number, p: Partial<{ name: string; shan: string }>) => setDraft({ ...draft, places: places.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const setKid = (i: number, k: Partial<{ name: string; birth: string }>) => setDraft((d) => ({ ...d, kids: (d.kids ?? []).map((x, j) => (j === i ? { ...x, ...k } : x)) }));
  const commit = () => {
    save({ ...draft, places: places.length ? places : undefined, kids: kids.length ? kids.map((k) => ({ ...k, name: k.name.trim() })) : undefined });
    if (ref.current) ref.current.open = false;
    onSaved?.();
  };
  return (
    <details ref={ref} className={`alm-jia${need ? ' is-need' : ''}`} open={need || undefined}>
      <summary>
        <b>我家</b>
        {need ? <span className="alm-jia-must">先填生日和大门朝向，点「保存」，才能挑日子</span> : sum ? <span>{sum}（点击修改）</span> : <span className="alm-jia-empty">点击填生日和房子朝向</span>}
      </summary>
      <div className="alm-jia-body">
        <p className="alm-jia-note">按老规矩，挑日子要看两样：人的出生年，和房子的朝向。装修动土主要看房子朝向，结婚、开业、出行、搬家主要看人。生日只存在这台设备上，不上传。</p>
        <div className="alm-jia-who" role="radiogroup" aria-label="你是">
          <span className="alm-jia-label">你是</span>
          <button type="button" role="radio" aria-checked={!one} onClick={() => setDraft({ ...draft, single: undefined, sex: undefined })}>已婚</button>
          <button type="button" role="radio" aria-checked={one} onClick={() => setDraft({ ...draft, single: true, nvBirth: undefined, nvTime: undefined })}>单身</button>
        </div>
        {one && (
          <label>
            <span>性别</span>
            <select value={draft.sex ?? ''} onChange={(e) => set('sex', e.target.value)}>
              <option value="">请选择</option>
              <option value="男">男</option>
              <option value="女">女</option>
            </select>
          </label>
        )}
        <BirthInput label={`${me}的生日`} value={draft.birth} required onChange={(v) => set('birth', v)} />
        <label>
          <span>{me}的出生时刻（选填）</span>
          <input type="time" value={draft.time ?? ''} onChange={(e) => set('time', e.target.value)} />
          <small className="alm-jia-small">只有生日正好是立春那天才用得上，其他日子出生的不用填。</small>
        </label>
        {!one && <BirthInput label="妻子的生日（建议填，安床、安灶看她的出生年）" value={draft.nvBirth} onChange={(v) => set('nvBirth', v)} />}
        <span className="alm-jia-label">房子大门朝哪个方向（必填）</span>
        <Direction value={draft.shan} none={draft.noHouse} allowNone onNone={(v) => setDraft((d) => ({ ...d, noHouse: v || undefined, shan: v ? undefined : d.shan }))} onChange={(s) => setDraft((d) => ({ ...d, shan: s || undefined }))} />
        {draft.noHouse && <p className="alm-jia-small">不看房子：结婚、开业、出行等照常挑；装修动土、搬家就不按房子朝向挑了。</p>}
        <div className="alm-jia-places">
          <span className="alm-jia-label">另外的地方（选填）：店铺、新房等，各有自己的大门朝向；开业、装修时可以选按哪一处挑</span>
          {places.map((p, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="地方名称" placeholder="如：新店" value={p.name} maxLength={8} onChange={(e) => setPlace(i, { name: e.target.value })} />
              <Direction value={p.shan} onChange={(s) => setPlace(i, { shan: s })} />
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, places: places.filter((_, j) => j !== i) })}>删去这一处</button>
            </div>
          ))}
          {places.length < 3 && <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, places: [...places, { name: '', shan: '' }] })}>＋ 加一处</button>}
        </div>
        <div className="alm-jia-places">
          <span className="alm-jia-label">孩子（选填）：填了生日，起名时可以一键带入</span>
          {kids.map((k, i) => (
            <div key={i} className="alm-jia-place">
              <input aria-label="孩子的称呼" placeholder="如：大宝" value={k.name} maxLength={8} onChange={(e) => setKid(i, { name: e.target.value })} />
              <BirthInput label={`${k.name.trim() || '孩子'}的生日`} value={k.birth || undefined} y0={new Date().getFullYear()} onChange={(v) => setKid(i, { birth: v })} />
              <button type="button" className="alm-jia-clear" onClick={() => setDraft({ ...draft, kids: kids.filter((_, j) => j !== i) })}>删去这个孩子</button>
            </div>
          ))}
          {kids.length < 6 && <button type="button" className="alm-jia-add" onClick={() => setDraft({ ...draft, kids: [...kids, { name: '', birth: '' }] })}>＋ 加一个孩子</button>}
        </div>
        <div className="alm-jia-save">
          <button type="button" className="alm-jia-ok" disabled={missing.length > 0 || wrong.length > 0 || !dirty} onClick={commit}>保存</button>
          <span>{missing.length ? `还差：${missing.join('、')}` : wrong.length ? `请核对：${wrong.join('、')}` : dirty ? '改好了，点「保存」后重新挑日子' : '已保存'}</span>
        </div>
        {sum && <button type="button" className="alm-jia-clear" onClick={() => { save({}); setDraft({}); }}>清除我家资料</button>}
      </div>
    </details>
  );
}
