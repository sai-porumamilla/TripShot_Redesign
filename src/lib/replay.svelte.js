// The closure being replayed (`?scenario=…`), kept in step with the address by the layout, so
// every link can pass it on. A link that drops it would send riders to the closed stop.

export const replay = $state({
	/** @type {import('./serviceChanges.js').ServiceChange | null} */
	change: null
});

/** `?scenario=<id>` or `&scenario=<id>` to add to a link, or nothing when no closure is replayed. */
export const replayQuery = (/** @type {'?' | '&'} */ sep) =>
	replay.change ? `${sep}scenario=${replay.change.id}` : '';
