<script lang="ts">
	import { posterUrl } from '#lib/api.js';
	import type { ListedFilm } from '#lib/types.js';
	import Scores from './Scores.svelte';

	let {
		film,
		because,
		becauseLabel = 'Because you liked',
		onOpen,
		onPick,
		onSkip,
		onNever
	}: {
		film: ListedFilm;
		because: string[];
		becauseLabel?: string;
		onOpen: () => void;
		onPick: () => void;
		onSkip: () => void;
		onNever: () => void;
	} = $props();
</script>

<article class="card">
	<button class="poster" onclick={onOpen} aria-label="About {film.title}">
		{#if film.poster}
			<img src={posterUrl(film.poster, 342)} alt="" width="342" height="513" />
		{:else}
			{film.title}
		{/if}
	</button>

	<div class="info">
		<h2>{film.title}</h2>
		<p class="meta">
			{[film.directors.join(' & '), film.year, film.runtime && `${film.runtime}\u00a0min`]
				.filter(Boolean)
				.join(', ')}
		</p>
		<Scores {film} />
		{#if film.inWatchlist}<p class="meta">On your watchlist</p>{/if}
		{#if because.length}
			<p class="meta">{becauseLabel} {because.join(' and ')}</p>
		{/if}

		<div class="actions">
			<button class="btn" onclick={onPick}>This one</button>
			<button class="btn ghost small" onclick={onSkip}>Not this one</button>
			<button class="link" onclick={onNever}>Never show</button>
		</div>
	</div>
</article>

<style>
	/* on a phone the card lies on its side, three tall posters would fill several screens */
	.card {
		display: flex;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		overflow: hidden;
	}
	.card .poster {
		flex: none;
		align-self: start;
		width: 108px;
		border-width: 0 1.5px 1.5px 0;
	}
	.info {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		padding: 12px 14px 14px;
	}
	h2 {
		margin: 0 0 4px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 10px;
		margin-top: auto;
		padding-top: 12px;
	}
	@media (min-width: 760px) {
		.card {
			flex-direction: column;
		}
		.card .poster {
			width: 100%;
			border-width: 0 0 1.5px;
		}
	}
</style>
