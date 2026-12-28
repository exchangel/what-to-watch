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
	<p class="muted">Loading…</p>
{:else if library.myFilms.length === 0}
	<Intro />
{:else}
	<div class="top-row">
		<h1>
			{filters.list === 'discover' ? 'Not seen yet' : 'My films'}
			<span class="counter" aria-label="{visible.length} films shown">
				{visible.length}
			</span>
		</h1>
		<button class="btn" disabled={!visible.length} onclick={pickRandom}> Pick one for me </button>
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
		<p class="muted">Loading the catalog…</p>
	{:else}
		<p class="muted">No film matches these filters.</p>
	{/if}

	<div class="bottom">
		<div class="account">
			<UsernameForm
				username={library.username}
				onSave={(name: string) => library.saveUsername(name)}
			/>
			{#if library.syncStatus}<p class="muted">{library.syncStatus}</p>{/if}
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
		<a class="btn ghost small" href={resolve('/import')}>Import a newer export</a>
	</div>

	<div class="devices">
		<DeviceSync />
	</div>
{/if}

{#if picked}
	<PickReveal film={picked} onAnother={pickRandom} onClose={() => (picked = null)} />
{/if}

<style>
	.top-row,
	.bottom {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}
	.counter {
		padding: 0 8px;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--pastel);
		font-size: 0.7em;
		vertical-align: middle;
	}
	.bottom {
		align-items: start;
		margin-top: 40px;
	}
	.devices {
		margin-top: 32px;
		padding-top: 20px;
		border-top: var(--border);
	}
</style>
