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
			<span class="no-poster">{film.title}</span>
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
		{#if film.inWatchlist}<p class="note">On your watchlist</p>{/if}
		{#if because.length}
			<p class="note">{becauseLabel} {because.join(' and ')}</p>
		{/if}

		<div class="actions">
			<button class="button primary" onclick={onPick}>This one</button>
			<button class="button" onclick={onSkip}>Not this one</button>
			<button class="link" onclick={onNever}>Never show</button>
		</div>
	</div>
</article>

<style>
	.card,
	.info {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.info {
		flex: 1;
	}

	.poster {
		display: block;
		width: 100%;
		aspect-ratio: 2 / 3;
		padding: 0;
		background: var(--panel);
		border: 2px solid var(--plum);
		overflow: hidden;
		cursor: pointer;
	}

	.poster:hover {
		border-color: var(--plum-light);
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.no-poster {
		display: grid;
		place-items: center;
		height: 100%;
		padding: 12px;
		font-family: var(--font-screen);
		font-size: 30px;
		color: var(--dim);
	}

	h2 {
		margin: 12px 0 2px;
		font-size: 30px;
	}

	.meta,
	.note {
		margin: 0 0 4px;
		font-size: 12px;
		color: var(--dim);
	}

	.note {
		margin-top: 6px;
		font-style: italic;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 10px;
		margin-top: auto;
		padding-top: 14px;
	}

	.link {
		font: 12px var(--font-body);
		color: var(--dim);
		background: none;
		border: none;
		padding: 0;
		text-decoration: underline;
		cursor: pointer;
	}

	.link:hover {
		color: var(--phosphor);
	}

	/* On a phone three tall posters would fill several screens, so the card lies on its side. */
	@media (max-width: 760px) {
		.card {
			flex-direction: row;
			gap: 14px;
		}

		.poster {
			flex: none;
			width: 110px;
		}

		h2 {
			margin-top: 0;
			font-size: 26px;
		}
	}
</style>
