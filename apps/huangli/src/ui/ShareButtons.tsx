/**
 * 「分享图片」「复制文字」两个按钮：今日页与选日子同一套样式、同一套提示（第四轮 E-25：下载、复制后没有提示；E-27：两处样式两套）。
 * link：选日子另给「复制链接」（第五轮 E-43：只想发链接的）。
 * 第六轮 E-11：「分享图片」先出预览（电脑上点了直接下载、发之前看不到图），预览里再点「分享」或「保存图片」；手机上也可以长按图片存相册。
 * 第六轮回归 E-11：预览层 SharePreview 挂在 App 上，全站的分享图（选日子、今日、合婚、解梦、起名、日课单图）都走它。
 */
import { useEffect, useRef, useState } from 'react';
import { PREVIEW_EVENT, deliverPng, setPreviewReady, showPreview } from '../domain/shareDelivery';
import { tidy } from './tidy';

/** 全站一个分享图预览层（App 里挂一次）。 */
export function SharePreview() {
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);
  const [msg, setMsg] = useState('');
  const dlg = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const file = (e as CustomEvent<File>).detail;
      back.current = document.activeElement;
      setMsg('');
      setShot({ file, url: URL.createObjectURL(file) });
    };
    window.addEventListener(PREVIEW_EVENT, on);
    setPreviewReady(true);
    return () => (window.removeEventListener(PREVIEW_EVENT, on), setPreviewReady(false));
  }, []);
  useEffect(() => {
    if (!shot) return;
    dlg.current?.focus();
    document.documentElement.classList.add('preview-open');
    return () => {
      document.documentElement.classList.remove('preview-open');
      URL.revokeObjectURL(shot.url);
    };
  }, [shot]);
  const shut = () => {
    setShot(null);
    (back.current as HTMLElement | null)?.focus?.();
  };
  // 第七轮 x13、x19、k9：浏览器「返回」（iPhone 右滑）先关预览，不留在下一页上挡住按钮；换页（hashchange）也关。
  // 打开时压一条同地址的记录（不发 hashchange，页面不重建），返回就只退掉这一条。
  const open = !!shot;
  useEffect(() => {
    if (!open) return;
    history.pushState({ ...(history.state ?? {}), sharePreview: 1 }, '', location.href);
    window.addEventListener('popstate', shut);
    window.addEventListener('hashchange', shut);
    return () => (window.removeEventListener('popstate', shut), window.removeEventListener('hashchange', shut));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // 点「关闭」：先关，再退掉打开时压的那一条（不然要多按一次返回）
  // 第九轮 D6（m3-B7、n2-B2、n3-B1、n4-B2、y2-B4）：back 是异步的——关掉后马上改地址打开另一天，晚到的 back 把新地址退回原来那天（还滚到原来的位置）。
  // 退之前记下地址；退回来时如果中间已经换过地址，就照换过的那个打开（replace，不多压一条）
  const close = () => {
    shut();
    if (!history.state?.sharePreview) return;
    const at = location.href;
    let wanted = '';
    // 用事件里的 newURL（换地址和退回的先后不一定，事件到的时候 location 可能已被退回）
    const onHash = (e: HashChangeEvent) => { if (e.newURL !== at) wanted = e.newURL; };
    const done = () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('popstate', onPop); clearTimeout(t); };
    const onPop = () => setTimeout(() => { done(); if (!wanted) return; if (location.href !== wanted) location.replace(wanted); for (const ms of [60, 300]) setTimeout(() => { if (location.href === wanted) window.scrollTo({ top: 0, behavior: 'instant' }); }, ms); /* 新打开的那天从顶上看（退回时恢复的是原来那天的位置） */ }, 80);
    const t = setTimeout(done, 3000);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onPop);
    history.back();
  };
  const canShare = !!shot && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [shot.file] });
  const deliver = async () => {
    if (!shot) return;
    const r = await deliverPng(shot.file);
    if (r === 'shared') return close();
    // u2：浏览器拦下下载时页面查不到，不说「已保存」，只说交给了浏览器、没看到怎么办；预览留着好长按或右键存
    if (r === 'saved') setMsg('图片已存到「下载」里；没找到的话，长按或右键点上面的图片保存');
    if (r === 'fail') setMsg('没能保存：请长按或右键点上面的图片存下来');
  };
  if (!shot) return null;
  return (
    <div className="share-preview" role="dialog" aria-modal="true" aria-label="分享图片预览" tabIndex={-1} ref={dlg} onKeyDown={e => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      const buttons = e.currentTarget.querySelectorAll('button');
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (e.target === e.currentTarget || e.target === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="share-preview-box">
        <img src={shot.url} alt="要分享的图片" />
        <p className="share-preview-tip" role="status">{tidy(msg || '手机上也可以长按图片，存到相册再发。')}</p>
        <div className="share-preview-btns">
          <button type="button" onClick={deliver}>{canShare ? '分享' : '保存图片'}</button>
          <button type="button" className="is-plain" onClick={close}>关闭</button>
        </div>
      </div>
    </div>
  );
}

/** disabled：要分享的内容还没取到（第五轮 M-18：断网时今日页没数据，按钮仍可按）。image：画好的 PNG 文件。 */
export function ShareButtons({ image, text, link, disabled }: { image?: () => Promise<File | null>; text: () => string | Promise<string>; link?: () => Promise<string>; disabled?: boolean }) {
  // 同一句提示再次出现，也从这次操作重新计时。
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const flash = (text: string) => setNotice({ text });
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  // 画图要等字体，按钮先写「正在生成…」，免得以为没点上
  const [busy, setBusy] = useState(false);
  const onImage = async () => {
    setBusy(true);
    try {
      const file = await image!();
      if (!file) throw new Error('no-image');
      // 没有预览层时（单测）直接分享或下载；下载了不说「已保存」（u2）
      const r = await showPreview(file);
      if (r === 'saved') flash('图片已存到「下载」里');
      if (r === 'fail') flash('没能保存图片，请稍后再试');
    } catch {
      flash('没能生成图片，请稍后再试');
    } finally {
      setBusy(false);
    }
  };
  const copy = async (get: () => string | Promise<string>, ok: string) => {
    try {
      // 内容要等网络（签名链接）时，iPhone Safari 只认点按当下交给剪贴板的 ClipboardItem（内容可以是 Promise）
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'text/plain': Promise.resolve(get()).then((t) => new Blob([t], { type: 'text/plain' })) })]);
          return flash(ok);
        } catch {
          /* 不支持 Promise 内容的浏览器：照旧写文字 */
        }
      }
      await navigator.clipboard.writeText(await get());
      flash(ok);
    } catch {
      flash('没能复制，请连上网再点一次。');
    }
  };
  return (
    <div className="today-share">
      {image && <button type="button" onClick={onImage} disabled={disabled || busy} aria-busy={busy}>{busy ? '正在生成…' : '分享图片'}</button>}
      <button type="button" className={image ? 'is-plain' : ''} onClick={() => copy(text, '已复制，粘贴到聊天里就能发出去')} disabled={disabled}>复制文字</button>
      {link && <button type="button" className="is-plain" onClick={() => copy(link, '链接已复制，对方点开就是这一天')}>复制链接</button>}
      <p role="status" className={notice ? '' : 'sr'}>{tidy(notice?.text)}</p>
    </div>
  );
}
