import { pickSet, useJiaStore } from '../../services/jia';
import { useWhereSwitchNote } from '../JiaCard';
import { tidy } from '../tidy';

/** 存了几套「我家」时，在工具里也能切（第四轮 I-28：坐向只列这一套的「家」；I-51：起名切到没有孩子的那套就换不回来）。 */
export function SetPickBar() {
  const [store, update] = useJiaStore();
  const whereNote = useWhereSwitchNote(store); // D-0024 第 25 点
  if (store.sets.length < 2) return null;
  return (
    <p className="alm-place-pick pro-wide" role="group" aria-label="按哪一套资料看">
      哪一套：
      {store.sets.map((x, i) => <button key={i} type="button" aria-pressed={i === store.cur} onClick={() => update((s) => pickSet(s, i))}>{x.name}</button>)}
      {whereNote && <small className="alm-jia-small" role="status">{tidy(whereNote)}</small>}
    </p>
  );
}

