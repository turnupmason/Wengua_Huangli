/** 家里廿三还是廿四送灶（N15-5）：选一次就记住，首页、提醒、过年安排、我们家的一年只留那一天；再点一下取消。 */
import { readRemind, saveRemind, useRemind } from '../services/remind';
import { tidy } from './tidy';
import './remind.css';

export function ZaoPick() {
  const { zao } = useRemind();
  return (
    <>
      <p className="remind-note">{tidy('家里哪天送灶？北方多在廿三，南方多在廿四。选了只说那一天。')}</p>
      <div className="remind-chips" role="group" aria-label="家里哪天送灶">{(['23', '24'] as const).map((z) => <button key={z} type="button" aria-pressed={zao === z} onClick={() => saveRemind({ ...readRemind(), zao: zao === z ? undefined : z })}>{z === '23' ? '廿三' : '廿四'}</button>)}</div>
    </>
  );
}
