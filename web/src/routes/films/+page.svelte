<script lang="ts">
	import { resolve } from '$app/paths';
	import DeviceSync from '#lib/components/DeviceSync.svelte';
	import FilmGrid from '#lib/components/FilmGrid.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import Intro from '#lib/components/Intro.svelte';
	import PickReveal from '#lib/components/PickReveal.svelte';
	import UsernameForm from '#lib/components/UsernameForm.svelte';
	import { allGenres, applyFilters } from '#lib/filters.js';
	import { library } from '#lib/library.svelte.js';
	import type { ListedFilm } from '#lib/types.js';

	const filters = $derived(library.filters);
	const visible = $derived(applyFilters(library.films, filters));
	const genres = $derived(allGenres(library.films));

	let picked = $state<ListedFilm | null>(null);

	function pickRandom() {
		const pool = visible.length > 1 ? visible.filter((f) => f !== picked) : visible;
		picked = pool[Math.floor(Math.random() * pool.length)] ?? null;
	}
</script>

<svelte:head>
	<title>My films - What to Watch</title>
</svelte:head>

{#if library.myFilms === null}
	<p class="loading">Loading...</p>
{:else if library.myFilms.length === 0}
	<Intro />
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

	<FilterBar
		bind:filters={library.filters}
		{genres}
		hasCatalog={library.catalog.length > 0}
		onReset={() => library.resetFilters()}
	/>

	{#if visible.length}
		<FilmGrid films={visible} />
	{:else if filters.list === 'discover' && !library.catalogLoaded}
		<p class="empty">Loading the catalog...</p>
	{:else}
		<p class="empty">No films match these filters. Loosen one of them or reset the filters.</p>
	{/if}

	<div class="bottom">
		<div class="account">
			<UsernameForm
				username={library.username}
				onSave={(name: string) => library.saveUsername(name)}
			/>
			{#if library.syncStatus}<p class="status">{library.syncStatus}</p>{/if}
			{#if library.unmatched.length}
				<details>
					<summary>
						{library.unmatched.length === 1 ? '1 film' : `${library.unmatched.length} films`} couldn't
						be matched
					</summary>
					<ul>
						{#each library.unmatched as entry (entry.name + entry.year)}
							<li>{entry.name}{entry.year ? ` (${entry.year})` : ''}</li>
						{/each}
					</ul>
				</details>
			{/if}
		</div>
		<a class="button" href={resolve('/import')}>Import a newer export</a>
	</div>

	<div class="devices">
		<DeviceSync />
	</div>
{/if}

{#if picked}
	<PickReveal film={picked} onAnother={pickRandom} onClose={() => (picked = null)} />
{/if}

<style>
	.loading {
		font-family: var(--font-screen);
		font-size: 26px;
		color: var(--dim);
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

	.devices {
		margin-top: 40px;
		padding-top: 24px;
		border-top: 2px dotted var(--plum);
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

	a.button {
		text-decoration: none;
	}
</style>
