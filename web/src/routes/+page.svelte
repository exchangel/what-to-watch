<script lang="ts">
	import { onMount } from 'svelte';
	import FilmGrid from '#lib/components/FilmGrid.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import ImportPanel from '#lib/components/ImportPanel.svelte';
	import PickReveal from '#lib/components/PickReveal.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import { getSetting, listMyFilms, setSetting } from '#lib/db.js';
	import { allGenres, applyFilters, defaultFilters, type Filters } from '#lib/filters.js';
	import type { ImportResult } from '#lib/import.js';
	import type { ExportEntry } from '#lib/letterboxd-zip.js';
	import type { ListedFilm } from '#lib/types.js';

	let films = $state<ListedFilm[] | null>(null);
	let filters = $state<Filters>(structuredClone(defaultFilters));
	let unmatched = $state<ExportEntry[]>([]);
	let picked = $state<ListedFilm | null>(null);
	let showImport = $state(false);
	let toast = $state<{ message: string; undo: () => void } | null>(null);
	let loaded = false;

	const visible = $derived(films ? applyFilters(films, filters) : []);
	const genres = $derived(films ? allGenres(films) : []);

	onMount(async () => {
		films = await listMyFilms();
		filters = { ...defaultFilters, ...(await getSetting<Filters>('filters')) };
		unmatched = (await getSetting<ExportEntry[]>('unmatched')) ?? [];
		loaded = true;
	});

	$effect(() => {
		const snapshot = $state.snapshot(filters);
		if (loaded) void setSetting('filters', snapshot);
	});

	async function onImported(result: ImportResult) {
		unmatched = result.unmatched;
		await setSetting('unmatched', $state.snapshot(unmatched));
		films = await listMyFilms();
		showImport = false;
	}

	function resetFilters() {
		const previous = $state.snapshot(filters);
		filters = structuredClone(defaultFilters);
		toast = { message: 'Filters reset', undo: () => (filters = previous) };
	}

	function pickRandom() {
		const pool = visible.length > 1 ? visible.filter((f) => f !== picked) : visible;
		picked = pool[Math.floor(Math.random() * pool.length)] ?? null;
	}
</script>

<svelte:head>
	<title>What to Watch</title>
</svelte:head>

{#if films === null}
	<p class="loading">Loading...</p>
{:else if films.length === 0 || showImport}
	<section class="intro">
		<h1>What are we watching tonight?</h1>
		<p>Bring in your Letterboxd history. It stays in this browser and is never uploaded.</p>
		<ol>
			<li>On Letterboxd, open Settings and go to the Data tab</li>
			<li>Click "Export your data" and save the ZIP</li>
			<li>Drop the ZIP below</li>
		</ol>
		<ImportPanel {onImported} />
		{#if films.length}
			<p><button class="button" onclick={() => (showImport = false)}>Back to my films</button></p>
		{/if}
	</section>
{:else}
	<div class="top">
		<h1>
			My films <span class="counter" aria-label="{visible.length} films shown">
				{String(visible.length).padStart(5, '0')}
			</span>
		</h1>
		<button class="button primary" disabled={!visible.length} onclick={pickRandom}>
			Pick one for me
		</button>
	</div>

	<FilterBar bind:filters {genres} onReset={resetFilters} />

	{#if visible.length}
		<FilmGrid films={visible} />
	{:else}
		<p class="empty">No films match these filters. Loosen one of them or reset the filters.</p>
	{/if}

	<div class="bottom">
		{#if unmatched.length}
			<details>
				<summary>
					{unmatched.length === 1 ? '1 film' : `${unmatched.length} films`} couldn't be matched
				</summary>
				<ul>
					{#each unmatched as entry (entry.name + entry.year)}
						<li>{entry.name}{entry.year ? ` (${entry.year})` : ''}</li>
					{/each}
				</ul>
			</details>
		{/if}
		<button class="button" onclick={() => (showImport = true)}>Import a newer export</button>
	</div>
{/if}

{#if picked}
	<PickReveal film={picked} onAnother={pickRandom} onClose={() => (picked = null)} />
{/if}

{#if toast}
	<Toast
		message={toast.message}
		onUndo={() => {
			toast?.undo();
			toast = null;
		}}
		onDismiss={() => (toast = null)}
	/>
{/if}

<style>
	.loading {
		font-family: var(--font-screen);
		font-size: 26px;
		color: var(--dim);
	}

	.intro {
		max-width: 620px;
	}

	.intro h1 {
		font-size: clamp(34px, 6vw, 48px);
		margin-bottom: 12px;
	}

	.intro ol {
		padding-left: 1.4em;
		margin: 18px 0 24px;
	}

	.intro li::marker {
		font-family: var(--font-screen);
		font-size: 20px;
		color: var(--phosphor);
	}

	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}

	.top h1 {
		font-size: 40px;
	}

	/* Like an old hit counter, but it counts your films. */
	.counter {
		display: inline-block;
		margin-left: 8px;
		padding: 0 6px;
		font-size: 30px;
		letter-spacing: 0.08em;
		color: var(--amber);
		background: #000;
		border: 2px inset var(--plum-light);
		text-shadow: 0 0 6px rgb(242 184 75 / 0.6);
		vertical-align: middle;
	}

	.empty {
		color: var(--dim);
	}

	.bottom {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-top: 40px;
	}

	details {
		color: var(--dim);
		font-size: 12px;
		max-width: 60ch;
	}

	summary {
		cursor: pointer;
		color: var(--text);
	}
</style>
