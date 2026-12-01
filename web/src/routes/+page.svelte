<script lang="ts">
	import FilmCard from '#lib/components/FilmCard.svelte';
	import FilmDetail from '#lib/components/FilmDetail.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import Intro from '#lib/components/Intro.svelte';
	import PickReveal from '#lib/components/PickReveal.svelte';
	import SeedPicker from '#lib/components/SeedPicker.svelte';
	import { allGenres, isDefault } from '#lib/filters.js';
	import { library } from '#lib/library.svelte.js';
	import { tonight } from '#lib/tonight.svelte.js';
	import type { ListedFilm } from '#lib/types.js';

	let picked = $state<ListedFilm | null>(null);
	let open = $state<ListedFilm | null>(null);

	const genres = $derived(allGenres(library.films));
	const seedTitles = $derived(library.seeds.flatMap((id) => library.byId.get(id)?.title ?? []));
	const titleOf = (id: number) => library.byId.get(id)?.title ?? '';

	$effect(() => {
		void tonight.ranked;
		tonight.update();
	});
</script>

<svelte:head>
	<title>What to Watch</title>
</svelte:head>

{#if library.myFilms === null}
	<p class="loading">Loading...</p>
{:else if library.myFilms.length === 0}
	<Intro />
{:else}
	<h1>
		{#if seedTitles.length}
			Like {seedTitles.join(', ')}
		{:else}
			Three for tonight
		{/if}
	</h1>

	<SeedPicker />

	<details class="filters" open={!isDefault(library.filters)}>
		<summary>Filters{isDefault(library.filters) ? '' : ' (on)'}</summary>
		<FilterBar
			bind:filters={library.filters}
			{genres}
			hasCatalog={library.catalog.length > 0}
			showLists={false}
			onReset={() => library.resetFilters()}
		/>
	</details>

	{#if !library.vectorsLoaded}
		<p class="loading">Tuning in...</p>
	{:else if !library.vectors}
		<p class="empty">
			Picks aren't available yet: the film catalog on this site is still being built. Your lists
			work in the meantime.
		</p>
	{:else if !library.seeds.length && !tonight.taste?.liked.length}
		<p class="empty">
			There isn't enough in your history to go on yet. Rate or like a few films on Letterboxd, or
			type a film you like above.
		</p>
	{:else if !tonight.cards.length}
		<p class="empty">No films left that match these filters. Loosen one of them or reset them.</p>
	{:else}
		<div class="cards">
			{#each tonight.cards as card, i (card.film.tmdbId)}
				<FilmCard
					film={card.film}
					because={library.seeds.length === 1 ? [] : card.because.map(titleOf).filter(Boolean)}
					becauseLabel={library.seeds.length ? 'Closest to' : undefined}
					onOpen={() => (open = card.film)}
					onPick={() => (picked = card.film)}
					onSkip={() => tonight.skip(i)}
					onNever={() => tonight.neverShow(i)}
				/>
			{/each}
		</div>

		<div class="more">
			<button class="button" onclick={() => tonight.shuffle()}>Shuffle</button>
			<button class="button" disabled={!tonight.history.length} onclick={() => tonight.previous()}>
				Previous
			</button>
		</div>
	{/if}
{/if}

{#if open}
	{@const film = open}
	<FilmDetail {film} onClose={() => (open = null)}>
		{#snippet actions()}
			<button
				class="button primary"
				onclick={() => {
					open = null;
					picked = film;
				}}
			>
				This one
			</button>
		{/snippet}
	</FilmDetail>
{/if}

{#if picked}
	<PickReveal film={picked} onClose={() => (picked = null)} />
{/if}

<style>
	h1 {
		font-size: clamp(36px, 6vw, 52px);
		margin-bottom: 14px;
	}

	.loading {
		font-family: var(--font-screen);
		font-size: 26px;
		color: var(--dim);
	}

	.empty {
		color: var(--dim);
		max-width: 60ch;
	}

	.filters {
		margin-bottom: 24px;
	}

	.filters summary {
		cursor: pointer;
		color: var(--dim);
		font-size: 12px;
		margin-bottom: 8px;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 32px 28px;
	}

	.more {
		display: flex;
		justify-content: center;
		gap: 10px;
		margin-top: 32px;
	}

	@media (max-width: 760px) {
		.cards {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
	}
</style>
