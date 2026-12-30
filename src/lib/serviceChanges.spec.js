import { describe, it, expect } from 'vitest';
import {
	applyDelay,
	applyServiceChange,
	delayFrom,
	scenarioFrom,
	SCENARIOS
} from './serviceChanges.js';
import { departures, LANGSAM } from './departures.js';
import { planTrips } from './trips.js';

const transitRow = { id: 'TR', name: 'Transit Row', loc: [39.13431, -84.51395] };
const mainGate = { id: 'MG', name: 'University Main Gate', loc: [39.1318, -84.5173] };
const now = Date.parse('2026-11-13T15:00:00Z');
const at = (/** @type {number} */ min) => new Date(now + min * 60000).toISOString();
const change = SCENARIOS['mlk-closure'];

describe('service changes', () => {
	it('moves boarding from the closed stop to the temporary stop at the same times', () => {
		const routes = [
			{
				id: 'sw',
				name: 'Southwest',
				color: '#00005C',
				stopIds: ['tr', 'mg'],
				vehicles: [
					{
						next: [
							{ stopId: 'TR', eta: at(8) },
							{ stopId: 'MG', eta: at(12) }
						]
					}
				]
			}
		];
		const out = applyServiceChange(change, [transitRow, mainGate], routes);
		expect(out.closed?.name).toBe('Transit Row');
		expect(out.stops.map((s) => s.name)).toEqual([
			'Jefferson Ave (temporary)',
			'University Main Gate'
		]);
		expect(out.routes[0].stopIds).toEqual(['temp-jefferson-ave', 'mg']);
		expect(out.routes[0].vehicles[0].next[0]).toEqual({ stopId: 'temp-jefferson-ave', eta: at(8) });
		// departures now send you to Jefferson Ave, not the closed Transit Row
		const [d] = departures(out.routes, out.stops, LANGSAM.loc, now);
		expect([d.stop.name, d.minutes]).toEqual(['Jefferson Ave (temporary)', 8]);
	});

	it('plans a searched trip from the temporary stop, not the closed one', () => {
		const digitalFutures = { id: 'DF', name: 'Digital Futures', loc: [39.1337, -84.494] };
		const next = [
			{ stopId: 'TR', eta: at(8) },
			{ stopId: 'DF', eta: at(13) }
		];
		const routes = [{ id: 'ne', name: 'Northeast', color: '#00843D', vehicles: [{ next }] }];
		const out = applyServiceChange(change, [transitRow, digitalFutures], routes);
		const plan = planTrips(out.routes, out.stops, LANGSAM.loc, digitalFutures.loc, now);
		expect(plan.shuttles[0].board.name).toBe('Jefferson Ave (temporary)');
	});

	it('leaves data alone when the closed stop is not in it, and reads the scenario from the URL', () => {
		const routes = [{ vehicles: [{ next: [{ stopId: 'MG' }] }] }];
		const out = applyServiceChange(change, [mainGate], routes);
		expect(out.closed).toBe(null);
		expect(out.routes).toBe(routes);
		expect(scenarioFrom('?scenario=mlk-closure')?.id).toBe('mlk-closure');
		expect(scenarioFrom('?scenario=nope')).toBe(null);
		expect(scenarioFrom('')).toBe(null);
	});

	it('replays a delay by pushing every ETA back, read from ?delay=', () => {
		const vehicles = [{ name: '3016', next: [{ stopId: 'TR', eta: at(4) }] }];
		const late = applyDelay(vehicles, delayFrom('?delay=calhoun')?.minutes ?? 0);
		expect(late[0]).toEqual({ name: '3016', next: [{ stopId: 'TR', eta: at(9) }] });
		expect(vehicles[0].next[0].eta).toBe(at(4)); // live data left untouched
		expect(delayFrom('?delay=nope')).toBe(null);
	});
});
