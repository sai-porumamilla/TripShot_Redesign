import { sampleJSON } from './sample.js';

// Read-only TripShot data via our Cloudflare Worker (see proxy/ and CLAUDE.md).
export const PROXY = 'https://tripshot-proxy.tripshot-proxy.workers.dev';

function useSamples() {
	if (typeof window === 'undefined') return false;
	const requested = new URLSearchParams(location.search).get('sample') === '1';
	try {
		if (requested) sessionStorage.setItem('sample', '1');
		return requested || sessionStorage.getItem('sample') === '1';
	} catch {
		return requested;
	}
}

export const sampleMode = useSamples();
export const feedLabel = sampleMode ? 'Sample' : 'Live';

export function clearSamples() {
	try {
		sessionStorage.removeItem('sample');
	} catch {
		// Storage blocked: the link drops the query parameter.
	}
}

/** @param {string} path e.g. "/live" */
export async function getJSON(path) {
	if (sampleMode) return sampleJSON(path);
	for (let attempt = 0; ; attempt++) {
		if (attempt) await new Promise((resolve) => setTimeout(resolve, 250));
		let res;
		try {
			res = await fetch(PROXY + path, { signal: AbortSignal.timeout(8000) });
		} catch (error) {
			if (attempt === 2) throw error;
			continue;
		}
		if (res.ok) return res.json();
		if (res.status < 500 || attempt === 2) throw new Error(`${path}: ${res.status}`);
	}
}
