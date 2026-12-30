import { expect, it } from 'vitest';
import { LANGSAM } from './departures.js';
import { sampleRoutes, sampleStops } from './sample.js';
import { applyServiceChange, SCENARIOS } from './serviceChanges.js';
import { planTrips, walkIsBest } from './trips.js';

it('keeps both direct rides and the University Edge transfer available throughout the loop', () => {
	const edge = [39.13972, -84.51179];
	const digital = sampleStops.find((s) => s.name === 'Digital Futures')?.loc ?? [];
	const ravine = sampleStops.find((s) => s.name === 'Ravine & Straight')?.loc ?? [];
	for (let now = 0; now < 15 * 60000; now += 10000) {
		const routes = sampleRoutes(now);
		for (const data of [
			{ routes, stops: sampleStops },
			applyServiceChange(SCENARIOS['mlk-closure'], sampleStops, routes)
		]) {
			for (const [from, to, name] of /** @type {const} */ ([
				[LANGSAM.loc, digital, 'Northeast'],
				[LANGSAM.loc, ravine, 'Southwest'],
				[edge, ravine, 'Northeast']
			])) {
				const plan = planTrips(data.routes, data.stops, from, to, now);
				expect(walkIsBest(plan)).toBe(false);
				expect(plan.shuttles[0].route.name).toBe(name);
				expect(plan.shuttles[0].change?.route.name).toBe(from === edge ? 'Southwest' : undefined);
			}
		}
	}
});

it('moves the same buses along the route between polls', () => {
	const first = sampleRoutes(0);
	const later = sampleRoutes(10000);
	for (const [i, route] of first.entries()) {
		expect(route.vehicles.length).toBeGreaterThanOrEqual(2);
		for (const [j, bus] of route.vehicles.entries()) {
			const moved = later[i].vehicles[j];
			expect(moved.name).toBe(bus.name);
			expect(moved.loc).not.toEqual(bus.loc);
		}
	}
});
