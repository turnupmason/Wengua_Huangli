import { expect, it } from 'vitest';
import { verifiedUser } from '../server/auth';

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = `Bearer ${b64({ alg: 'ES256', kid: 'k1' })}.${b64({ sub: 'x', role: 'authenticated', exp: 9e9 })}.c2ln`;

it('取公钥网络失败时报错，不当作没登录（第三轮 M-03）', async () => {
  const down = (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;
  await expect(verifiedUser(token, 'https://offline.example', down)).rejects.toThrow();
});
it('令牌格式不对仍当作没登录', async () => {
  expect(await verifiedUser('Bearer abc', 'https://x.example')).toBeNull();
  expect(await verifiedUser('Bearer a.b.c', 'https://x.example')).toBeNull();
});
