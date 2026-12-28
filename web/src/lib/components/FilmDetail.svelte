<script lang="ts">
	import type { Snippet } from 'svelte';
	import { posterUrl } from '#lib/api.js';
	import type { ListedFilm } from '#lib/types.js';
	import Scores from './Scores.svelte';
	import Summary from './Summary.svelte';

	let { film, onClose, actions }: { film: ListedFilm; onClose: () => void; actions?: Snippet } =
		$props();

	let closeButton = $state<HTMLButtonElement>();
	$effect(() => closeButton?.focus());

	const watched = $derived(
		film.watchedDate
			? new Date(film.watchedDate).toLocaleDateString(undefined, { dateStyle: 'medium' })
			: null
	);
</script>

<svelte:window onkeydown={(e: KeyboardEvent) => e.key === 'Escape' && onClose()} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={(e) => e.target === e.currentTarget && onClose()}>
	<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="detail-title">
		<div class="poster">
			{#if film.poster}
				<img src={posterUrl(film.poster, 342)} alt="" width="342" height="513" />
			{/if}
		</div>
		<div class="info">
			<h2 id="detail-title">{film.title}</h2>
			<p class="meta">
				{[film.directors.join(' & '), film.year, film.runtime && `${film.runtime}\u00a0min`]
					.filter(Boolean)
					.join(', ')}
			</p>
			{#if film.genres.length}<p class="meta">{film.genres.join(', ')}</p>{/if}
			<Summary tmdbId={film.tmdbId} />
			<Scores {film} />
			{#if film.rating || watched}
				<p class="meta">
					{#if film.rating}★{film.rating}{/if}
					{#if watched}Watched {watched}{/if}
				</p>
			{:else if film.inWatchlist}
				<p class="meta">On your watchlist</p>
			{/if}
			<p class="meta">
				<a href="https://letterboxd.com/tmdb/{film.tmdbId}/" target="_blank" rel="noopener">
					Open on Letterboxd
				</a>
			</p>
			<div class="actions">
				{@render actions?.()}
				<button class="btn ghost small" bind:this={closeButton} onclick={onClose}>Close</button>
			</div>
		</div>
	</div>
</div>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 16px;
	}
</style>
