import worker from '../worker/index';

const env = { ASSETS: { fetch: async () => new Response('page') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: 'https://wengualabs.com' };

describe('Worker', () => {
  it('serves the free day leaf and treats everyone as free without accounts', async () => {
    const day = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06'), env);
    expect(day.status).toBe(200);
    expect((await day.json()).ganzhi).toBe('甲寅');
    const ent = await worker.fetch(new Request('https://x/api/entitlement'), env);
    expect(await ent.json()).toEqual({ status: 'free', signedIn: false });
    const ev = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', body: '{"kind":"event","month":"2026-12","event":"banjia"}' }), env);
    expect(ev.status).toBe(503);
  });
  it('refuses forged tokens when accounts are configured', async () => {
    const res = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', headers: { Authorization: 'Bearer a.b.c' }, body: '{}' }), { ...env, SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'k' });
    expect(res.status).toBe(401);
  });
  it('CORS only for listed origins', async () => {
    const ok = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://wengualabs.com' } }), env);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://wengualabs.com');
    const no = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://evil.example' } }), env);
    expect(no.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});
