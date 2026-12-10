/**
 * 「分享图片」「复制文字」两个按钮：今日页与选日子同一套样式、同一套提示（第四轮 E-25：下载、复制后没有提示；E-27：两处样式两套）。
 * link：选日子另给「复制链接」（第五轮 E-43：只想发链接的）。
 */
import { useEffect, useState } from 'react';
import { follow } from '../domain/fanti';
import { shareFile } from '../domain/shareImage';

/** disabled：要分享的内容还没取到（第五轮 M-18：断网时今日页没数据，按钮仍可按）。 */
export function ShareButtons({ image, text, link, disabled }: { image?: () => Promise<File | null>; text: () => string | Promise<string>; link?: () => Promise<string>; disabled?: boolean }) {
  const [msg, setMsg] = useState('');
  const flash = (s: string) => {
    setMsg(s);
    setTimeout(() => setMsg(''), 3500);
  };
  // 改版：先画好图、弹出预览；「发给家人」那一下直接调系统分享（iPhone 要求点按当下调用，原来等画图、签链接后再调会静默失败）
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const close = () => setFile(null);
  const onImage = async () => {
    setBusy(true);
    try {
      const f = await image!();
      if (f) setFile(f);
      else flash('没能生成图片，请稍后再试');
    } catch {
      flash('没能生成图片，请稍后再试');
    } finally {
      setBusy(false);
    }
  };
  const send = async () => {
    // 第五轮 E-41：开店、合伙的也发，不只家人
    const r = await shareFile(file!);
    if (r) close();
    if (r === 'saved') flash('图片已保存（在「下载」或相册里），可以发给家人朋友');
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
      {image && <button type="button" onClick={onImage} disabled={disabled || busy} aria-busy={busy}>{busy ? '正在生成…' : '分享图片'}</button>}
      <button type="button" className={image ? 'is-plain' : ''} onClick={() => copy(text, '已复制，粘贴到聊天里就能发出去')} disabled={disabled}>复制文字</button>
      {link && <button type="button" className="is-plain" onClick={() => copy(link, '链接已复制，对方点开就是这一天')}>复制链接</button>}
      <p role="status" className={msg ? '' : 'sr'}>{msg}</p>
      {file && url && (
        <div className="share-sheet" role="dialog" aria-modal="true" aria-label="分享图片" onKeyDown={(e) => e.key === 'Escape' && close()}>
          <button type="button" className="share-sheet-bg" aria-label="关闭" tabIndex={-1} onClick={close} />
          <div className="share-sheet-box">
            <img src={url} alt="要分享的图片" />
            <p className="share-sheet-tip">手机上也可以长按图片，存到相册</p>
            <div className="share-sheet-acts">
              <button type="button" className="is-main" onClick={send} autoFocus>发给家人朋友</button>
              <button type="button" onClick={close}>关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
