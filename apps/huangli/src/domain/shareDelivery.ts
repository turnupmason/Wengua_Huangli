import { follow } from './lang';
import { inChat } from '../services/platform';

/** 能分享文件就调系统分享（shared；取消给空），否则下载 PNG（saved，要提示一声，第四轮 E-25）。 */
export async function deliverPng(file: File): Promise<'shared' | 'saved' | 'fail' | ''> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: follow('问卦•黄历') });
      return 'shared';
    } catch (e) {
      return (e as Error)?.name === 'AbortError' ? '' : 'fail'; // 取消不算失败
    }
  }
  if (inChat()) return 'fail';
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return 'saved';
  } catch {
    return 'fail';
  }
}
/** 复制写好的话，回给按钮下面那句。要在点的那一下里直接调，先等别的 iPhone 会拦。 */
export const copySay = async (words: string, ok = '已复制，粘贴到聊天里就能发'): Promise<string> =>
  `${(await navigator.clipboard?.writeText(follow(words)).then(() => true, () => false)) ? ok : '没能复制，请照着发'}：「${words}」`;
/** 写进剪贴板：写成了给空，浏览器不让写就把内容还回来（让人手选）；内容没准备好照抛。live：中途换了别的就不写。Safari 要在点的那一下里写，不能先等签名链接。 */
export async function putWords(get: () => string | Promise<string>, live = () => true): Promise<string> {
  const value = Promise.resolve(get());
  let clipboard: Clipboard | undefined;
  try { clipboard = navigator.clipboard; } catch { /* 受限页面仍允许手动复制 */ }
  if (typeof ClipboardItem !== 'undefined' && clipboard?.write) {
    const blob = value.then((t) => new Blob([t], { type: 'text/plain' }));
    // 浏览器可能拒绝构造或写入，根本不读取传进去的 Promise。
    void blob.catch(() => {});
    try {
      await clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
      return '';
    } catch { /* 复用同一份内容尝试纯文本写入 */ }
  }
  const content = await value;
  // 剪贴板被拒绝与网络无关。保留可手选的内容，不自动调起系统分享。
  return live() && clipboard?.writeText ? clipboard.writeText(content).then(() => '', () => content) : content;
}
/** 写好的一句话交给系统分享，同时复制好：微信不收光是字的分享，得粘贴。取消了，下面那句也留着。 */
export function sendWords(words: string): Promise<string> {
  const said = copySay(words);
  void navigator.share?.({ text: follow(words) }).catch(() => {});
  return said;
}
/**
 * 全站的分享图都先出预览（第六轮回归 E-11：合婚、解梦、起名、日课单图点了直接下载）：画好后交给页面上的预览层（ShareButtons.tsx SharePreview），
 * 在预览里再点「分享」或「存成图片」。页面上没有预览层时（单测）照旧直接分享或下载。
 */
export const PREVIEW_EVENT = 'huangli:share-image';
/** 第十轮 p38-6：这张图另有 3:4 短版的（长图 → 短版）。第十一轮 r38-3：预览先出短版，要长的点「换长图」。 */
export const shortOf = new WeakMap<File, File>();
/** 图上不带二维码（N13-5：直播间、短视频放码怕被当引流，得自己裁）；选过就记在这台设备上。 */
const NO_QR = 'huangli.noqr';
export const noQr = () => { try { return localStorage.getItem(NO_QR) === '1'; } catch { return false; } };
export const setNoQr = (off: boolean) => { try { if (off) localStorage.setItem(NO_QR, '1'); else localStorage.removeItem(NO_QR); } catch { /* 记不下：下次还带码 */ } };
/** 印了码的图怎么重画（预览里换带码、不带码用）。 */
export const redrawOf = new WeakMap<File, () => Promise<File | null>>();
/** 今日图同一份话的几个样子（撕页、大字、节日当月）：叫什么、画第几个、长图。预览里左右翻着挑，挑过的记在这台设备上，下次先出它。 */
export interface Looks { names: string[]; /** 先出第几个；不给照上回挑的 */ at?: number; draw: (i: number) => Promise<File | null>; long?: () => Promise<File | null> }
export const looksOf = new WeakMap<File, Looks>();
const LOOK = 'huangli.sharelook';
export const lookAt = () => { try { return Number(localStorage.getItem(LOOK)) || 0; } catch { return 0; } };
export const setLook = (i: number) => { try { localStorage.setItem(LOOK, String(i)); } catch { /* 记不下：下次还从撕页开始 */ } };
/** 同一张图换个内容重画，按钮叫什么：今日图「换一句」（N13g-3）；顺不顺的月图「带上我写的」（r35h）。 */
export const nextOf = new WeakMap<File, { say: string; go: () => Promise<File | null> }>();
/** 配这张图的一段话（日课单「发给客人」，N39）：预览里照着说。 */
export const tipOf = new WeakMap<File, string>();
/** 同一份内容的文字版：预览里「复制文字」用。 */
export const wordsOf = new WeakMap<File, () => string | Promise<string>>();
/** 图上说了什么，念给读屏的人听：哪件事、哪天、印上写的、那几条。 */
export const saidOf = new WeakMap<File, string>();
let previewReady = false;
export const setPreviewReady = (on: boolean) => { previewReady = on; };
/** 预览：把画好的图交给预览层。 */
export const showPreview = (file: File) => (previewReady ? (window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: file })), 'shown' as const) : deliverPng(file));
