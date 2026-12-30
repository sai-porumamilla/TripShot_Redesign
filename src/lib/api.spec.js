import { afterEach, expect, it, vi } from 'vitest';
import { getJSON } from './api.js';

afterEach(() => {
	vi.unstubAllGlobals();
});

it('recovers from a network failure and a temporary proxy error', async () => {
	const request = vi
		.fn()
		.mockRejectedValueOnce(new TypeError('Offline'))
		.mockResolvedValueOnce(new Response(null, { status: 502 }))
		.mockResolvedValueOnce(Response.json({ routes: [] }));
	vi.stubGlobal('fetch', request);
	await expect(getJSON('/live')).resolves.toEqual({ routes: [] });
});

it.each([
	[503, 3],
	[404, 1]
])('limits requests on HTTP %i', async (status, attempts) => {
	const request = vi.fn().mockResolvedValue(new Response(null, { status }));
	vi.stubGlobal('fetch', request);
	await expect(getJSON('/stops')).rejects.toThrow();
	expect(request).toHaveBeenCalledTimes(attempts);
});
