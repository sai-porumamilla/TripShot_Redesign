import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** @type {typeof import('../../proxy/src/index.js').default} */
let worker;
beforeEach(async () => {
	vi.resetModules(); // the Worker keeps its session in module scope
	worker = (await import('../../proxy/src/index.js')).default;
});
afterEach(() => vi.unstubAllGlobals());

const env = { TRIPSHOT_USER: 'u', TRIPSHOT_PASSWORD: 'p' };
const get = (/** @type {string} */ path) =>
	worker.fetch(new Request(`https://proxy.test${path}`), env);
/** A fake TripShot. `login(n)` answers the nth login; `ok(token)` says if a session still works. */
function tripshot(
	/** @type {(n: number) => Promise<void> | void} */ login = () => {},
	/** @type {(token: string) => boolean} */ ok = () => true
) {
	let logins = 0;
	vi.stubGlobal('fetch', async (/** @type {string} */ url, /** @type {any} */ init) => {
		if (url.endsWith('/v1/webLogin')) {
			const n = ++logins;
			await login(n);
			return Response.json({ token: `t${n}`, sessionId: 's', expiresIn: 86400 });
		}
		if (!ok(init.headers.authorization.slice(7))) return new Response('', { status: 401 });
		return Response.json(url.includes('/v1/stop') ? [] : { routes: [] });
	});
	return () => logins;
}

it('keeps working after a visitor leaves in the middle of the login', async () => {
	// Cloudflare drops a cancelled request, so its login never settles
	tripshot((n) => (n === 1 ? new Promise(() => {}) : undefined));
	void get('/stops');
	await new Promise((r) => setTimeout(r));
	const next = await Promise.race([get('/stops'), new Promise((r) => setTimeout(r, 200))]);
	expect(next?.status).toBe(200);
});

it('logs in once for later visitors, and again when TripShot ends the session', async () => {
	const ended = new Set();
	const logins = tripshot(undefined, (token) => !ended.has(token));
	expect((await get('/stops')).status).toBe(200);
	expect((await get('/routes')).status).toBe(200);
	expect(logins()).toBe(1);
	ended.add('t1');
	expect((await get(`/routes/${crypto.randomUUID()}`)).status).toBe(502); // fake route has no details
	expect((await get('/live')).status).toBe(200);
	expect(logins()).toBe(2);
});
