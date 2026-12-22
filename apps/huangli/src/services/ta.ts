/** 「今天和 TA」记着的那个人：称呼、生日，只存本机，不发给服务器。 */
import { useEffect, useState } from 'react';

export const TA_KEY = 'huangli.ta.v1';
const EVT = 'huangli:ta';
export interface Ta { name: string; birth: string }
export const isTa = (x: unknown): x is Ta => { const v = x as Ta | null; return !!v && typeof v === 'object' && typeof v.name === 'string' && v.name.length > 0 && v.name.length <= 8 && /^\d{4}-\d{2}-\d{2}$/.test(v.birth) && !Number.isNaN(Date.parse(v.birth)); };
export const readTa = (): Ta | null => { try { const x: unknown = JSON.parse(localStorage.getItem(TA_KEY) ?? 'null'); return isTa(x) ? { name: x.name, birth: x.birth } : null; } catch { return null; } };
export function putTa(x: Ta | null): boolean {
  try { if (x) localStorage.setItem(TA_KEY, JSON.stringify(x)); else localStorage.removeItem(TA_KEY); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
export function useTa(): Ta | null {
  const [x, set] = useState(readTa);
  useEffect(() => { const on = () => set(readTa()); window.addEventListener(EVT, on); window.addEventListener('storage', on); return () => { window.removeEventListener(EVT, on); window.removeEventListener('storage', on); }; }, []);
  return x;
}
