<script lang="ts">
	import { onMount } from 'svelte';
	import FilmGrid from '#lib/components/FilmGrid.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import ImportPanel from '#lib/components/ImportPanel.svelte';
	import PickReveal from '#lib/components/PickReveal.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import UsernameForm from '#lib/components/UsernameForm.svelte';
	import { combine, loadCatalog } from '#lib/catalog.js';
	import { getSetting, listMyFilms, setSetting } from '#lib/db.js';
	import {
		allGenres,
		applyFilters,
		defaultFilters,
		restoreFilters,
		type Filters
	} from '#lib/filters.js';
	import type { ImportResult } from '#lib/import.js';
	import type { ExportEntry } from '#lib/letterboxd-zip.js';
	import { ApiError } from '#lib/api.js';
	import { syncDiary, UnknownUserError, type SyncResult } from '#lib/sync.js';
	import type { CatalogFilm, ListedFilm, MyFilm } from '#lib/types.js';

	const RESYNC_AFTER_MS = 60_000;

	let myFilms = $state.raw<MyFilm[] | null>(null);
	let catalog = $state.raw<CatalogFilm[]>([]);
	let filters = $state<Filters>(structuredClone(defaultFilters));
	let unmatched = $state<ExportEntry[]>([]);
	let username = $state<string | null>(null);
	let syncStatus = $state('');
	let picked = $state<ListedFilm | null>(null);
	let showImport = $state(false);
	let toast = $state<{ message: string; undo: () => unknown } | null>(null);
	let catalogLoaded = $state(false);
	let loaded = false;
	let lastSync = 0;

	const films = $derived(myFilms ? combine(myFilms, catalog) : []);
	const visible = $derived(applyFilters(films, filters));
	const genres = $derived(allGenres(films));

	onMount(async () => {
		// The catalog is a few megabytes, so show my films first and add it when it arrives.
		const catalogLoading = loadCatalog();
		myFilms = await listMyFilms();
		filters = restoreFilters(await getSetting<Filters>('filters'));
		unmatched = (await getSetting<ExportEntry[]>('unmatched')) ?? [];
		username = (await getSetting<string>('username')) ?? null;
		loaded = true;
		catalog = await catalogLoading;
		catalogLoaded = true;
		void sync();
	});

	$effect(() => {
		const snapshot = $state.snapshot(filters);
		if (loaded) void setSetting('filters', snapshot);
	});

	async function refresh() {
		myFilms = await listMyFilms();
	}

	async function sync(): Promise<SyncResult | undefined> {
		if (!username) return;
		lastSync = Date.now();
		syncStatus = 'Checking your diary...';
		try {
			const result = await syncDiary(username, catalog);
			await refresh();
			syncStatus = `Synced with ${username}'s diary`;
			return result;
		} catch (err) {
			if (err instanceof UnknownUserError) {
				syncStatus = err.message;
			} else if (err instanceof TypeError || err instanceof ApiError) {
				// fetch throws a TypeError when the network is down.
				syncStatus = "Couldn't reach Letterboxd. Your films are still here, try again later.";
			} else {
				console.error(err);
				syncStatus = `Syncing failed: ${err instanceof Error ? err.message : String(err)}`;
			}
		}
	}

	async function saveUsername(name: string) {
		const previous = username;
		username = name;
		await setSetting('username', name);

		const result = await sync();
		if (!result) return;
		toast = {
			message: result.added ? `Added ${result.added} films from ${name}'s diary` : `Saved ${name}`,
			undo: async () => {
				username = previous;
				await setSetting('username', previous);
				await result.undo();
				await refresh();
				syncStatus = '';
			}
		};
	}

	function onFocus() {
		if (Date.now() - lastSync > RESYNC_AFTER_MS) void sync();
	}

	async function onImported(result: ImportResult) {
		unmatched = result.unmatched;
		await setSetting('unmatched', $state.snapshot(unmatched));
		await refresh();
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

<svelte:window onfocus={onFocus} />

{#if myFilms === null}
	<p class="loading">Loading...</p>
{:else if myFilms.length === 0 || showImport}
	<section class="intro">
		<h1>What are we watching tonight?</h1>
		<p>Bring in your Letterboxd history. It stays in this browser and is never uploaded.</p>

		<h2>Your username</h2>
		<p>Your latest diary entries come in right away, and new ones show up every time you visit.</p>
		<UsernameForm {username} onSave={saveUsername} />
		{#if syncStatus}<p class="status">{syncStatus}</p>{/if}

		<h2>Your full history</h2>
		<p>The diary feed only has your recent entries. For everything, including your watchlist:</p>
		<ol>
			<li>On Letterboxd, open Settings and go to the Data tab</li>
			<li>Click "Export your data" and save the ZIP</li>
			<li>Drop the ZIP below</li>
		</ol>
		<ImportPanel {onImported} />
		{#if myFilms.length}
			<p><button class="button" onclick={() => (showImport = false)}>Back to my films</button></p>
		{/if}
	</section>
{:else}
	<div class="top">
		<h1>
			{filters.list === 'discover' ? 'Not seen yet' : 'My films'}
			<span class="counter" aria-label="{visible.length} films shown">
				{String(visible.length).padStart(5, '0')}
			</span>
		</h1>
		<button class="button primary" disabled={!visible.length} onclick={pickRandom}>
			Pick one for me
		</button>
	</div>

	<FilterBar bind:filters {genres} hasCatalog={catalog.length > 0} onReset={resetFilters} />

	{#if visible.length}
		<FilmGrid films={visible} />
	{:else if filters.list === 'discover' && !catalogLoaded}
		<p class="empty">Loading the catalog...</p>
	{:else}
		<p class="empty">No films match these filters. Loosen one of them or reset the filters.</p>
	{/if}

	<div class="bottom">
		<div class="account">
			<UsernameForm {username} onSave={saveUsername} />
			{#if syncStatus}<p class="status">{syncStatus}</p>{/if}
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
		</div>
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
			void toast?.undo();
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

	.intro h2 {
		font-size: 30px;
		margin: 32px 0 6px;
	}

	.intro ol {
		padding-left: 1.4em;
		margin: 14px 0 24px;
	}

	.intro li::marker {
		font-family: var(--font-screen);
		font-size: 20px;
		color: var(--phosphor);
	}

	.status {
		color: var(--dim);
		font-size: 12px;
		margin: 8px 0 0;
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

	.account {
		display: grid;
		gap: 10px;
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
