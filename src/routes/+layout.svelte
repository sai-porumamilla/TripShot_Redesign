<script>
	import '../app.css';
	import { sampleMode, clearSamples } from '#lib/api.js';
	import favicon from '#lib/assets/favicon.png';
	import logoArrow from '#lib/assets/icons/logo-arrow.svg';
	import Icon from '#lib/Icon.svelte';
	import { here } from '#lib/here.svelte.js';
	import { day, loadDay } from '#lib/myDay.svelte.js';
	import { replay, replayQuery } from '#lib/replay.svelte.js';
	import { scenarioFrom } from '#lib/serviceChanges.js';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';

	/** @type {{children: import('svelte').Snippet}} */
	let { children } = $props();

	const NAV = /** @type {const} */ ([
		{ label: 'Now', icon: 'clock', href: resolve('/') },
		{ label: 'My trips', icon: 'bus', href: resolve('/search'), also: resolve('/trip') },
		{ label: 'Alerts', icon: 'bell', href: resolve('/alerts') },
		{ label: 'Routes', icon: 'routes', href: resolve('/routes') }
	]);
	// pages are served with a trailing slash ('/search/'); resolve() returns '/search'
	const strip = (/** @type {string} */ p) => p.replace(/\/$/, '');
	const isActive = (/** @type {{ href: string, also?: string }} */ item) =>
		[item.href, item.also].some((h) => h && strip(h) === strip(page.url.pathname));

	// read in the browser: pages are prerendered without a query
	afterNavigate(() => void (replay.change = scenarioFrom(location.search)));

	let now = $state(new Date());
	onMount(() => {
		loadDay();
		const t = setInterval(() => (now = new Date()), 5000);
		return () => clearInterval(t);
	});

	// A "Remind me" from the next-class card goes off here, so it works on any page
	let reminder = $state(/** @type {{ title: string, body: string } | null} */ (null));
	$effect(() => {
		const r = day.reminder;
		if (!r || now.getTime() < r.at) return;
		day.reminder = null;
		reminder = r;
		navigator.vibrate?.([300, 150, 300]);
		if ('Notification' in window && Notification.permission === 'granted')
			new Notification(r.title, { body: r.body });
	});
	const time = $derived(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={favicon} />
	<link rel="apple-touch-icon" href={favicon} />
</svelte:head>

<div class="app">
	<header class="topnav">
		<a class="brand" href="{resolve('/')}{replayQuery('?')}">
			<span class="logo"><img src={logoArrow} alt="" width="36" height="36" /></span>
			<span class="wordmark">TripShot</span>
		</a>
		<span class="campus">University of Cincinnati</span>
		<span class="where"><Icon name="location" />{here.real ? 'Your location' : here.name}</span>
		<span class="time">{time}</span>
	</header>

	<div class="body">
		<nav class="sidebar" aria-label="Main">
			<p class="section">Your campus</p>
			<ul>
				{#each NAV as item (item.label)}
					<li>
						<a
							class="item"
							class:active={isActive(item)}
							href="{item.href}{replayQuery('?')}"
							aria-current={isActive(item) ? 'page' : undefined}
						>
							<Icon name={item.icon} />{item.label}
						</a>
					</li>
				{/each}
			</ul>
			<div class="hours">
				<p class="section">Late night, sorted</p>
				<p class="hours-title">NightRide</p>
				<p class="hours-text">10 PM–2 AM<br />North &amp; Southwest</p>
			</div>
		</nav>

		<main>
			{#if sampleMode}
				<p class="sample">
					<strong>Sample buses. Times are made up.</strong>
					<a href="{resolve('/')}{replayQuery('?')}" data-sveltekit-reload onclick={clearSamples}
						>Back to live data</a
					>
				</p>
			{/if}
			{#if reminder}
				<p class="reminder appear" role="alert">
					<span><strong>{reminder.title}.</strong> {reminder.body}</span>
					<button onclick={() => (reminder = null)}>OK</button>
				</p>
			{/if}
			{@render children()}
		</main>
	</div>

	<nav class="bottomnav" aria-label="Main">
		{#each NAV as item (item.label)}
			<a
				class:active={isActive(item)}
				href="{item.href}{replayQuery('?')}"
				aria-current={isActive(item) ? 'page' : undefined}>{item.label}</a
			>
		{/each}
	</nav>
</div>

<style>
	/* ---------- Phone (default): bottom nav only ---------- */
	.topnav,
	.sidebar {
		display: none;
	}
	main {
		padding: 28px 18px calc(72px + var(--safe-bottom));
		max-width: 560px;
		margin: 0 auto;
	}
	.sample {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px 16px;
		background: var(--notice-bg);
		color: var(--notice-ink);
		padding: 12px 14px;
		border-radius: 12px;
		margin-bottom: 32px;
		font-size: 14px;
	}
	.sample a {
		color: inherit;
	}
	.reminder {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
		padding: 12px 14px;
		border-radius: 12px;
		background: var(--ink);
		color: var(--surface);
		font-size: 15px;
	}
	.reminder button {
		flex: none;
		padding: 6px 14px;
		border: 0;
		border-radius: 8px;
		background: var(--action);
		color: var(--on-action);
		font-weight: 700;
		cursor: pointer;
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.4);
	}
	.bottomnav {
		position: fixed;
		inset: auto 0 0 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		height: calc(48px + var(--safe-bottom));
		padding-bottom: var(--safe-bottom);
		background: var(--surface);
		border-top: 1px solid var(--line);
		font-size: 12px;
		font-weight: 700;
		line-height: 16px;
		text-align: center;
	}
	.bottomnav > * {
		display: grid;
		place-items: center;
		color: var(--muted);
		text-decoration: none;
	}
	.bottomnav .active {
		color: var(--accent);
	}

	/* ---------- Desktop ---------- */
	@media (min-width: 900px) {
		.app {
			min-height: 100vh;
			display: flex;
			flex-direction: column;
		}
		.bottomnav {
			display: none;
		}
		.topnav {
			display: grid;
			grid-template-columns: 224px 1fr auto auto;
			align-items: center;
			height: 72px;
			background: var(--surface);
			padding-right: 22px;
		}
		.brand {
			display: flex;
			align-items: center;
			gap: 12px;
			padding-left: 28px;
			color: var(--ink);
			text-decoration: none;
		}
		.logo {
			display: block;
			width: 36px;
			height: 36px;
			border-radius: 10px;
			overflow: hidden;
			background: var(--brand);
		}
		.logo img {
			display: block;
		}
		.wordmark {
			font-family: 'Inter', sans-serif;
			font-weight: 700;
			font-size: 24px;
			line-height: 30px;
		}
		.campus {
			padding-left: 40px;
			font-size: 12px;
			font-weight: 700;
			letter-spacing: 1px;
			text-transform: uppercase;
			color: var(--muted);
		}
		.where {
			display: flex;
			align-items: center;
			gap: 10px;
			font-size: 14px;
			color: var(--muted);
			margin-right: 34px;
		}
		.time {
			min-width: 100px;
			font-size: 14px;
			font-weight: 700;
		}
		.body {
			flex: 1;
			display: grid;
			grid-template-columns: 224px 1fr;
		}
		.sidebar {
			position: sticky;
			top: 0;
			height: calc(100vh - 72px);
			align-self: start;
			display: flex;
			flex-direction: column;
			background: var(--surface);
			padding: 32px 16px 64px;
		}
		.section {
			font-size: 11px;
			font-weight: 700;
			line-height: 24px;
			letter-spacing: 1px;
			text-transform: uppercase;
			color: var(--muted);
		}
		.sidebar > .section {
			padding-left: 12px;
			margin-bottom: 20px;
		}
		.sidebar ul {
			display: grid;
			gap: 12px;
		}
		.item {
			display: flex;
			align-items: center;
			gap: 14px;
			height: 48px;
			padding-left: 14px;
			border-radius: 10px;
			font-size: 16px;
			color: var(--muted);
			text-decoration: none;
		}
		.item.active {
			background: var(--nav-active);
			color: var(--accent);
			font-weight: 700;
		}
		.hours {
			margin-top: auto;
			padding: 14px 16px 20px;
			border-radius: 12px;
			background: var(--bg);
		}
		.hours-title {
			margin-top: 5px;
			font-size: 18px;
			font-weight: 700;
			line-height: 22.5px;
		}
		:global(:root[data-theme='night']) .hours {
			background: #2b2312;
			border: 1.5px solid var(--accent);
		}
		:global(:root[data-theme='night']) .hours-title {
			color: var(--accent);
		}
		.hours-text {
			margin-top: 8px;
			font-size: 14px;
			line-height: 24px;
			color: var(--muted);
		}
		main {
			max-width: 1216px;
			margin: 0;
			padding: 40px;
		}
	}
</style>
