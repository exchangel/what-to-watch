<script lang="ts">
	import FilmCard from '#lib/components/FilmCard.svelte';
	import FilmDetail from '#lib/components/FilmDetail.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import Intro from '#lib/components/Intro.svelte';
	import PickReveal from '#lib/components/PickReveal.svelte';
	import SeedPicker from '#lib/components/SeedPicker.svelte';
	import { allGenres } from '#lib/filters.js';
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
	<p class="muted">Loading…</p>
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

	<FilterBar
		bind:filters={library.filters}
		{genres}
		hasCatalog={library.catalog.length > 0}
		showLists={false}
		onReset={() => library.resetFilters()}
	/>

	{#if !library.vectorsLoaded}
		<p class="muted">Finding films…</p>
	{:else if !library.vectors}
		<p class="muted">
			The film catalog is still being built, so there are no picks yet. Your lists already work.
		</p>
	{:else if !library.seeds.length && !tonight.taste?.liked.length}
		<p class="muted">
			Rate or like a few films on Letterboxd first, or type a film you like above.
		</p>
	{:else if !tonight.cards.length}
		<p class="muted">No film matches these filters.</p>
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
			<button class="btn ghost small" onclick={() => tonight.shuffle()}>Shuffle</button>
			<button
				class="btn ghost small"
				disabled={!tonight.history.length}
				onclick={() => tonight.previous()}
			>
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
				class="btn"
				onclick={() => {
					// in this order: film empties as soon as open does
					picked = film;
					open = null;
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
		margin-bottom: 16px;
	}
	.cards {
		display: grid;
		gap: 20px;
	}
	.more {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-top: 28px;
	}
	@media (min-width: 760px) {
		.cards {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 24px;
		}
	}
</style>
