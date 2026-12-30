// Stops from the proxy's /stops. The buses and their timetable are fictional.
const jefferson = {
	id: 'e94aacd4-1adb-4b2e-87e4-ac7990454125',
	name: 'Jefferson & Ruther',
	loc: [39.1398789986939, -84.5126915681269]
};
const transit = {
	id: '638918eb-f271-4681-ac1b-eb0312f6c4e4',
	name: 'Transit Row',
	loc: [39.1343092626801, -84.5139537185352]
};
const digital = {
	id: '921def2e-3266-4ba1-a3fb-a3c9bbda7cef',
	name: 'Digital Futures',
	loc: [39.1339641591387, -84.4956277090285]
};
const ravine = {
	id: 'a592e04b-a37e-459a-bb88-d24c4d01cd0d',
	name: 'Ravine & Straight',
	loc: [39.1298383463986, -84.5253717403705]
};

export const sampleStops = [jefferson, transit, digital, ravine];

// Southwest leaves Transit Row a minute after Northeast arrives.
const routes = [
	{
		id: 'ne',
		name: 'Northeast',
		color: '#00843D',
		stops: [jefferson, transit, digital],
		minutes: [0, 2, 7]
	},
	{ id: 'sw', name: 'Southwest', color: '#00005C', stops: [transit, ravine], minutes: [3, 7] }
];
const lap = 15 * 60000;

/** @param {typeof routes[number]} route @param {number} now */
function vehicles({ id, stops, minutes }, now) {
	return [0, 5, 10].map((offset, i) => {
		const upcoming = stops
			.map((stop, j) => ({
				stop,
				wait: ((minutes[j] + offset) * 60000 - (now % lap) + lap) % lap
			}))
			.sort((a, b) => a.wait - b.wait);
		const first = upcoming[0];
		const last = upcoming[upcoming.length - 1];
		const remaining = first.wait / (first.wait + lap - last.wait);
		return {
			name: `${id.toUpperCase()}${i + 1}`,
			seen: new Date(now).toISOString(),
			loc: first.stop.loc.map((x, k) => x + (last.stop.loc[k] - x) * remaining),
			next: upcoming.map(({ stop, wait }) => ({
				stopId: stop.id,
				eta: new Date(now + wait).toISOString()
			}))
		};
	});
}

/** @param {number} now */
export function sampleRoutes(now) {
	return routes.map((route) => ({
		id: route.id,
		name: route.name,
		color: route.color,
		headwaySec: [300, 300],
		planned: [],
		stopIds: route.stops.map((s) => s.id),
		vehicles: vehicles(route, now)
	}));
}

/** @param {string} path */
export function sampleJSON(path, now = Date.now()) {
	if (path === '/stops') return sampleStops;
	const at = new Date(now).toISOString();
	if (path === '/live') return { at, routes: sampleRoutes(now) };
	const route = routes.find((r) => path === `/routes/${r.id}` || path === `/routes/${r.id}/live`);
	if (!route) throw new Error('Unknown sample route');
	if (path.endsWith('/live')) return { at, vehicles: vehicles(route, now) };
	const { id, name, color, stops } = route;
	return {
		id,
		name,
		color,
		stops,
		headwaySec: [300, 300],
		planned: [],
		path: stops.map((s) => s.loc)
	};
}
