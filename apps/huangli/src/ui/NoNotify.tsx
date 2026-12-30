/**
 * 手机没允许通知、日历时：那句话后面一颗「打开手机设置」，点一下到系统设置里本 App 那一页（D-0047 交主线 B3）。
 * 只在 App 里有（网页版开不了系统设置）；回来以后各页自己重查权限。样子在 app.css 的 .to-settings。
 */
import { PAD } from '../domain/products';
import { hasNativeBridge, NO_NOTIFY } from '../services/platform';
import { tidy } from './tidy';

/** chip：放在 .remind-chips 里当一颗整按钮（提醒页那块红底提示）；别处是跟在话后面的行内按钮。 */
/** 直接落到本 App 的通知那一页（iOS 16 起；再旧的落在本 App 那一页）；cal：说的是日历，落在本 App 那一页。 */
export const SettingsLink = ({ chip, cal }: { chip?: boolean; cal?: boolean }) => (hasNativeBridge()
  ? <>{chip ? null : ' ' /* 和前一句隔开用空格、不用左边距：折到行首时空格自己没了，不缩进去一截 */}<button type="button" className={chip ? undefined : 'dj-inline to-settings'} onClick={() => { location.href = cal ? 'app-settings:' : 'app-settings:notifications'; /* 壳把站外地址交给系统打开 */ }}>{PAD ? '打开设置' : '打开手机设置'}</button></>
  : null);
/** 没允许通知的那句话＋按钮。 */
export const NoNotify = () => <>{tidy(NO_NOTIFY)}<SettingsLink /></>;
