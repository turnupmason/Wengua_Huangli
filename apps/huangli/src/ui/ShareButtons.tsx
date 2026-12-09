/**
 * 「分享图片」「复制文字」两个按钮：今日页与选日子同一套样式、同一套提示（第四轮 E-25：下载、复制后没有提示；E-27：两处样式两套）。
 * link：选日子另给「复制链接」（第五轮 E-43：只想发链接的）。
 * 第六轮 E-11：「分享图片」先出预览（电脑上点了直接下载、发之前看不到图），预览里再点「分享」或「保存图片」；手机上也可以长按图片存相册。
 */
import { useEffect, useRef, useState } from 'react';
import { follow } from '../domain/fanti';
import { deliverPng } from '../domain/shareImage';

/** disabled：要分享的内容还没取到（第五轮 M-18：断网时今日页没数据，按钮仍可按）。image：画好的 PNG 文件。 */
export function ShareButtons({ image, text, link, disabled }: { image?: () => Promise<File | null>; text: () => string | Promise<string>; link?: () => Promise<string>; disabled?: boolean }) {
  const [msg, setMsg] = useState('');
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);
  const dlg = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const flash = (s: string) => {
    setMsg(s);
    setTimeout(() => setMsg(''), 3500);
  };
  useEffect(() => {
    if (!shot) return;
    dlg.current?.focus();
    return () => URL.revokeObjectURL(shot.url);
  }, [shot]);
  const close = () => {
    setShot(null);
    opener.current?.focus();
  };
  const onImage = async () => {
    try {
      const file = await image!();
      if (!file) throw new Error('no-image');
      setShot({ file, url: URL.createObjectURL(file) });
    } catch {
      flash('没能生成图片，请稍后再试');
    }
  };
  const canShare = !!shot && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [shot.file] });
  const deliver = async () => {
    if (!shot) return;
    const r = await deliverPng(shot.file);
    // 第五轮 E-41：开店、合伙的也发，不只家人
    if (r === 'saved') flash('图片已保存（在「下载」或相册里），可以发给家人朋友');
    if (r) close();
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
      const t = await get();
      try {
        await navigator.clipboard.writeText(t);
        flash(ok);
      } catch {
        // 浏览器不让复制时，能调系统分享就调
        if (!navigator.share) throw new Error('no-share');
        await navigator.share({ title: follow('问卦•黄历'), text: t });
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') flash('没能复制：可以截图发出去');
    }
  };
  return (
    <div className="today-share">
      {image && <button type="button" ref={opener} onClick={onImage} disabled={disabled}>分享图片</button>}
      <button type="button" className={image ? 'is-plain' : ''} onClick={() => copy(text, '已复制，粘贴到聊天里就能发出去')} disabled={disabled}>复制文字</button>
      {link && <button type="button" className="is-plain" onClick={() => copy(link, '链接已复制，对方点开就是这一天')}>复制链接</button>}
      <p role="status" className={msg ? '' : 'sr'}>{msg}</p>
      {shot && (
        <div className="share-preview" role="dialog" aria-modal="true" aria-label="分享图片预览" tabIndex={-1} ref={dlg} onKeyDown={(e) => e.key === 'Escape' && close()} onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="share-preview-box">
            <img src={shot.url} alt="要分享的图片" />
            <p className="share-preview-tip">手机上也可以长按图片，存到相册再发。</p>
            <div className="share-preview-btns">
              <button type="button" onClick={deliver}>{canShare ? '分享' : '保存图片'}</button>
              <button type="button" className="is-plain" onClick={close}>关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
