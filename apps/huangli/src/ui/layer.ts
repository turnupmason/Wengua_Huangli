/**
 * 弹层（账号页、分享预览、罗盘）打开时压一条同地址的历史记录：浏览器「返回」（iPhone 右滑）先关弹层，不退回上一页。
 * 弹层开着时，底下那页会自己改地址（数据到了补上选中的那天、过了零点换到今天），退回来的那条却还是旧地址、旧位置，
 * 会被当成换页：整页重建、跳到旧位置。这里认出「刚从弹层退回同一页」，把现在的地址写回去，页面不动。
 */
let on = false; // 最上面那条是弹层压的
let landed = false; // 刚从弹层退回它底下那条
let going = ''; // 自己退的那一下还没到（后退是异步的）；存着退之前的地址
let next: (() => void) | undefined; // 等它到了再压的下一条
let shut: (() => void) | undefined;

if (typeof window !== 'undefined') window.addEventListener('popstate', () => {
  landed = on && !!history.state?.under;
  on = false;
  const mine = going, close = shut, then = next;
  going = ''; shut = next = undefined;
  if (!mine) return close?.();
  if (landed && location.href !== mine) history.replaceState(history.state, '', mine);
  then?.();
});

/** onBack：浏览器「返回」退掉这一条时叫它关。刚关就又开的，等上一条退完再压，免得晚到的后退把新开的关掉。 */
export function pushLayer(mark: string, onBack?: () => void) {
  if (going) { next = () => pushLayer(mark, onBack); return; }
  try {
    history.replaceState({ ...(history.state ?? {}), y: Math.round(scrollY), under: 1 }, '');
    history.pushState({ ...history.state, under: undefined, [mark]: 1 }, '', location.href);
    on = true;
    shut = onBack;
  } catch { /* Safari 限制写历史的频率：弹层照开，只是「返回」不先关它 */ }
}

/** 点「关闭」：退掉压的那一条。then：退完再做的（滚到别处要等退完，不然又被拉回原处）；没压上的当场做。 */
export function popLayer(then?: () => void) {
  next = then;
  if (going) return;
  if (!on) { next = undefined; return then?.(); }
  going = location.href;
  history.back();
}

/** 地址变了先问一声：是从弹层退回同一页，就把地址写回来，返回 true，不当换页。 */
export function samePage(e: HashChangeEvent) {
  const same = landed && (on || !!history.state?.under);
  landed = false;
  if (!same) { on = false; return false; }
  if (!on && location.href !== e.oldURL) history.replaceState(history.state, '', e.oldURL);
  e.stopImmediatePropagation();
  return true;
}
