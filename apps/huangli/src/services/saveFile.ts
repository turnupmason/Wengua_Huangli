/** 把一份文件交给用户存下来。 */
import { animalOf as animal } from '../domain/animalOf';
import { hasNativeBridge, inChat } from './platform';


/** 改版：表单标题拆成两层——问题本身墨色，括号里的说明另起一行小字（原来整句一样灰，读不出要填什么）。 */

/** 导出的文件存到本机（不上传；日课单导出委托、「我家」导出共用）。 */
/** 分享那一下取消了、没存成，给 false。 */
export async function saveFile(text: string, name: string): Promise<boolean> {
  // iPhone App 的网页内核不认 a.download（点了没反应），主屏幕图标打开的网页也不稳：改用系统分享，可「存储到文件」
  const file = new File([text], name, { type: 'application/json' });
  if ((hasNativeBridge() || (navigator as { standalone?: boolean }).standalone || inChat()) && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).then(() => true, () => false);
  if (inChat()) return (window.dispatchEvent(new CustomEvent('huangli:said', { detail: '没能存下来：在聊天软件里打开的网页存不了文件。要长久记的，换到手机浏览器里用' })), false);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
