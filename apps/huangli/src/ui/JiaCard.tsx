/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：一家之主生日、妻子生日、房子大门朝向（内部存坐山）。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。界面只说大门朝哪边，不让用户懂「坐山」。
 * 创始人 2026-12-07：会员按事选日必须先填生日与大门朝向（更准）；直接说人——夫妻填丈夫、妻子，单身填自己。
 */
import { useEffect, useRef, useState } from 'react';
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

/** 按事选日要用的两项是否已填。 */
export const jiaReady = (j: Jia) => !!(j.birth && j.shan);

/** onSaved：点「保存」后通知页面（页面据此算好后浮出「已算好」）。改动先放在草稿里，点「保存」才生效（创始人 2026-12-07：动一下就更新，人不知道点没点）。 */
export function JiaCard({ need, onSaved }: { need?: boolean; onSaved?: () => void }) {
  const [jia, save] = useJia();
  const [draft, setDraft] = useState<Jia>(jia);
  const [input, setInput] = useState('');
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => setDraft(jia), [jia]);
  const set = (k: keyof Jia, v: string) => setDraft({ ...draft, [k]: v || undefined });
  const one = !!draft.single;
  const me = one ? '你' : '丈夫';
  const sum = jiaSummary(jia);
  // 全角数字、全角点也认（AI 用户 u5）
  const degIn = input.trim().replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const ok = /^\d{1,3}(\.\d+)?$/.test(degIn) && Number(degIn) < 360;
  const today = new Date().toISOString().slice(0, 10);
  const missing = [one && !draft.sex && '性别', !draft.birth && `${me}的生日`, !draft.shan && '大门朝向'].filter(Boolean);
  const wrong = [draft.birth && draft.birth > today && `${me}的生日晚于今天`, draft.nvBirth && draft.nvBirth > today && '妻子的生日晚于今天'].filter(Boolean);
  const dirty = JSON.stringify(draft) !== JSON.stringify(jia);
  const commit = () => {
    save(draft);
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
        <label>
          <span>{me}的生日（必填）</span>
          <input type="date" value={draft.birth ?? ''} required onChange={(e) => set('birth', e.target.value)} />
        </label>
        <label>
          <span>{me}的出生时刻（选填）</span>
          <input type="time" value={draft.time ?? ''} onChange={(e) => set('time', e.target.value)} />
          <small className="alm-jia-small">只有生日正好是立春那天才用得上，其他日子出生的不用填。</small>
        </label>
        {!one && (
          <label>
            <span>妻子的生日（建议填）</span>
            <input type="date" value={draft.nvBirth ?? ''} onChange={(e) => set('nvBirth', e.target.value)} />
            <small className="alm-jia-small">安床、安灶按古法看妻子的出生年。</small>
          </label>
        )}
        <div className="alm-jia-compass">
          <span className="alm-jia-label">房子大门朝哪个方向（必填）</span>
          <p>站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门）：</p>
          <input inputMode="decimal" placeholder="例如 175" value={input} onChange={(e) => setInput(e.target.value)} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} onClick={() => set('shan', shanFromFacing(Number(degIn)))}>确定</button>
          {input.trim() !== '' && !ok && <p className="alm-jia-small alm-jia-err">请填 0 到 359 之间的度数，例如 175。</p>}
          <p className="alm-jia-small">手机拿平，离开铁器、电器一米以上，读数稳定了再记；用指南针默认的读数即可。</p>
        </div>
        <label>
          <span>也可以直接选</span>
          <select value={draft.shan ?? ''} onChange={(e) => set('shan', e.target.value)}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}）</option>;
            })}
          </select>
        </label>
        <div className="alm-jia-save">
          <button type="button" className="alm-jia-ok" disabled={missing.length > 0 || wrong.length > 0 || !dirty} onClick={commit}>保存</button>
          <span>{missing.length ? `还差：${missing.join('、')}` : wrong.length ? `请核对：${wrong.join('、')}` : dirty ? '改好了，点「保存」后重新挑日子' : '已保存'}</span>
        </div>
        {sum && <button type="button" className="alm-jia-clear" onClick={() => { save({}); setDraft({}); }}>清除我家资料</button>}
      </div>
    </details>
  );
}
