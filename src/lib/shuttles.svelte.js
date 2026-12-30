import { onMount } from 'svelte';
import { getJSON } from './api.js';
import { replay } from './replay.svelte.js';
import { applyServiceChange } from './serviceChanges.js';

export function shuttles() {
	let stops = $state(/** @type {import('./serviceChanges.js').Stop[]} */ ([]));
	let routes = $state(/** @type {any[] | null} */ (null));
	let failed = $state(false);
	let loading = false;
	let now = $state(Date.now());

	async function load() {
		if (loading) return;
		loading = true;
		try {
			const [places, live] = await Promise.all([
				stops.length ? stops : getJSON('/stops'),
				getJSON('/live')
			]);
			stops = places;
			routes = live.routes;
			failed = !stops.length;
		} catch {
			failed = true;
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		load();
		const poll = setInterval(load, 10000);
		const tick = setInterval(() => (now = Date.now()), 5000);
		return () => (clearInterval(poll), clearInterval(tick));
	});

	const data = $derived(
		!failed && routes
			? replay.change
				? applyServiceChange(replay.change, stops, routes)
				: { stops, routes, closed: null }
			: null
	);
	return {
		get now() {
			return now;
		},
		get stops() {
			return stops;
		},
		get data() {
			return data;
		},
		get failed() {
			return failed;
		},
		get empty() {
			return data && !data.routes.some((route) => route.vehicles.length);
		},
		retry() {
			failed = false;
			routes = null;
			load();
		}
	};
}
