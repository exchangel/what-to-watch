<script lang="ts">
	import { posterUrl } from '#lib/api.js';
	import type { ListedFilm } from '#lib/types.js';
	import Scores from './Scores.svelte';

	let { films }: { films: ListedFilm[] } = $props();

	// Rendering thousands of posters at once is slow, so show them in pages.
	const PAGE = 60;
	let shown = $state(PAGE);
	$effect(() => {
		void films;
		shown = PAGE;
	});
</script>

<ul class="grid">
	{#each films.slice(0, shown) as film (film.tmdbId)}
		<li>
			<div class="poster">
				{#if film.poster}
					<img src={posterUrl(film.poster, 185)} alt="" loading="lazy" width="185" height="278" />
				{:else}
					<span class="no-poster">{film.title}</span>
				{/if}
			</div>
			<p class="title">{film.title}</p>
			<p class="meta">
				{[film.directors[0], film.year, film.runtime && `${film.runtime}\u00a0min`]
					.filter(Boolean)
					.join(', ')}
				{#if film.rating}<span class="stars" title="Your rating">★{film.rating}</span>{/if}
			</p>
			<Scores {film} />
		</li>
	{/each}
</ul>

{#if shown < films.length}
	<p class="more">
		<button class="button" onclick={() => (shown += PAGE)}>
			Show more ({films.length - shown} left)
		</button>
	</p>
{/if}

<style>
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 24px 16px;
	}

	.poster {
		aspect-ratio: 2 / 3;
		background: var(--panel);
		border: 1px solid var(--plum);
		overflow: hidden;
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
		padding: 8px;
		text-align: center;
		font-family: var(--font-screen);
		font-size: 22px;
		color: var(--dim);
	}

	.title {
		margin: 8px 0 0;
		font-family: var(--font-screen);
		font-size: 22px;
		line-height: 1.05;
		color: var(--text);
	}

	.meta {
		margin: 2px 0 0;
		font-size: 11px;
		color: var(--dim);
	}

	.stars {
		color: var(--amber);
		margin-left: 6px;
	}

	.more {
		text-align: center;
		margin-top: 28px;
	}

	@media (max-width: 480px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
