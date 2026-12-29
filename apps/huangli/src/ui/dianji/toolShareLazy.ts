/** 推算结果的「分享图片」「复制文字」。画图那一份（toolShare.ts，两百多 KB）等这一页先出来再在后台下；点的时候多半已经好了，没好就等它。 */
import type * as Share from './toolShare';

let got: typeof Share | undefined, going: Promise<typeof Share> | undefined;
export const readyShare = () => going ??= import('./toolShare').then((m) => (got = m), (e: unknown) => { going = undefined; throw e; });
/** 手机上复制、分享要紧跟着手指那一下，已经下好的不再绕一圈。 */
const run = <T>(f: (m: typeof Share) => Promise<T>): Promise<T> => (got ? f(got) : readyShare().then(f));
export const shareCard = (x: Share.ToolCard): Promise<unknown> => run((m) => Promise.resolve(m.shareCard(x))).catch(() => { window.dispatchEvent(new CustomEvent('huangli:said', { detail: '没画出来：网断了或太慢。连上网再点一次。' })); });
export const copyWords = (s: string, box = true): Promise<string> => run((m) => m.copyWords(s, box)).catch(() => '没能复制，请稍后再试。');
