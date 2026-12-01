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
			<p class="scores"><Scores {film} /></p>
			{#if film.rating || watched}
				<p class="meta">
					{#if film.rating}<span class="stars">★{film.rating}</span>{/if}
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
				<button class="button" bind:this={closeButton} onclick={onClose}>Close</button>
			</div>
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: 16px;
		overflow-y: auto;
		background: rgb(8 3 8 / 0.85);
	}

	.sheet {
		display: flex;
		gap: 24px;
		width: min(720px, 100%);
		padding: 20px;
		background: var(--panel);
		border: 2px outset var(--plum-light);
		box-shadow: 6px 6px 0 var(--night);
	}

	.poster {
		flex: none;
		width: 220px;
		aspect-ratio: 2 / 3;
		background: var(--night);
		border: 1px solid var(--plum);
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.info {
		flex: 1;
		min-width: 0;
	}

	h2 {
		font-size: clamp(32px, 6vw, 46px);
		margin-bottom: 8px;
	}

	.meta {
		margin: 0 0 4px;
		font-size: 12px;
		color: var(--dim);
	}

	.stars {
		color: var(--amber);
		margin-right: 8px;
	}

	.scores {
		margin: 8px 0;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 18px;
	}

	/* On a phone it slides up from the bottom, where the thumb is. */
	@media (max-width: 560px) {
		.backdrop {
			place-items: end stretch;
			padding: 0;
		}

		.sheet {
			flex-direction: row;
			gap: 14px;
			width: 100%;
			max-height: 90vh;
			overflow-y: auto;
			padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
			border-width: 2px 0 0;
			box-shadow: none;
			animation: slide-up 0.2s ease-out;
		}

		.poster {
			width: 100px;
			align-self: flex-start;
		}
	}

	@keyframes slide-up {
		from {
			transform: translateY(100%);
		}
	}
</style>
