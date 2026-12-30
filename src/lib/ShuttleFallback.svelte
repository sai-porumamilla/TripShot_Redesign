<script>
	/** @type {{failed: boolean, retry: () => void, to?: string}} */
	let { failed, retry, to } = $props();

	function trySamples() {
		const url = new URL(location.href);
		url.searchParams.set('sample', '1');
		if (to) url.searchParams.set('to', to);
		location.replace(url);
	}
</script>

<div class="fallback">
	<p role="status">
		{failed ? 'We couldn’t load shuttle data.' : 'No buses are running right now.'}
	</p>
	{#if failed}<button onclick={retry}>Try again</button>{/if}
	<button onclick={trySamples}>Try it with sample buses</button>
</div>

<style>
	.fallback {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 16px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 14px;
		background: var(--surface);
	}
	p {
		width: 100%;
	}
	button {
		min-height: 44px;
		padding: 8px 14px;
		border-radius: 12px;
		background: var(--action);
		color: var(--on-action);
		border: 1px solid var(--action);
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	button + button {
		color: var(--ink);
		border-color: var(--line-strong);
		background: var(--surface);
	}
</style>
