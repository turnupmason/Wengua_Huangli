/**
 * 「分享图片」「复制文字」两个按钮：今日页与选日子同一套样式、同一套提示（第四轮 E-25：下载、复制后没有提示；E-27：两处样式两套）。
 */
import { useState } from 'react';
import { follow } from '../domain/fanti';

/** disabled：要分享的内容还没取到（第五轮 M-18：断网时今日页没数据，按钮仍可按）。 */
export function ShareButtons({ image, text, disabled }: { image?: () => Promise<'shared' | 'saved' | ''>; text: () => string | Promise<string>; disabled?: boolean }) {
  const [msg, setMsg] = useState('');
  const flash = (s: string) => {
    setMsg(s);
    setTimeout(() => setMsg(''), 3500);
  };
  const onImage = async () => {
    try {
      if ((await image!()) === 'saved') flash('图片已保存（在「下载」或相册里），可以发给家人');
    } catch {
      flash('没能生成图片，请稍后再试');
    }
  };
  const onText = async () => {
    try {
      const t = await text();
      try {
        await navigator.clipboard.writeText(t);
        flash('已复制，粘贴到聊天里就能发出去');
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
      {image && <button type="button" onClick={onImage} disabled={disabled}>分享图片</button>}
      <button type="button" className={image ? 'is-plain' : ''} onClick={onText} disabled={disabled}>复制文字</button>
      <p role="status" className={msg ? '' : 'sr'}>{msg}</p>
    </div>
  );
}
