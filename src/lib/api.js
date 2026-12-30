// Read-only TripShot data via our Cloudflare Worker (see proxy/ and CLAUDE.md).
export const PROXY = 'https://tripshot-proxy.tripshot-proxy.workers.dev';

/** @param {string} path e.g. "/live" */
export async function getJSON(path) {
	for (let attempt = 0; ; attempt++) {
		if (attempt) await new Promise((resolve) => setTimeout(resolve, 250));
		let res;
		try {
			res = await fetch(PROXY + path);
		} catch (error) {
			if (attempt === 2) throw error;
			continue;
		}
		if (res.ok) return res.json();
		if (res.status < 500 || attempt === 2) throw new Error(`${path}: ${res.status}`);
	}
}
